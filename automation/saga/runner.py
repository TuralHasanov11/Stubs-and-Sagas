"""One background process that runs the workflow of every open video and listens to Telegram.

Only one may run: Telegram gives each answer to a single listener. It stops by itself when no video is open.
"""
from __future__ import annotations

import asyncio
import contextlib
import logging
import os
import shutil
import subprocess
import sys
import threading
import time
from collections.abc import Callable, Coroutine
from pathlib import Path
from typing import Any

from . import sheet as st
from .config import AUTOMATION
from .http import ApiError
from .jobs import Job
from .schedule import from_iso, spoken
from .telegram import Chat, Desk, buttons
from .workflow import ApprovalRequest, Decision, Deps, TimeReached, WaitUntil, build, checkpoints, drive_link

log = logging.getLogger("saga")
STEP_NAMES = {"store": "saving to Google Drive", "record": "writing the spreadsheet", "approval": "handling your answer",
              "schedule": "choosing the date", "youtube": "YouTube", "wait": "waiting for the publish time",
              "instagram": "Instagram", "finish": "the final check"}


class Runner:
    def __init__(self, deps: Deps, state: Path, bot: Chat, chat: str, tick: float = 5) -> None:
        self.d, self.state, self.bot, self.chat, self.tick = deps, state, bot, chat, tick
        self.tasks: dict[str, asyncio.Task[None]] = {}
        self.waiting: set[str] = set()  # jobs that are paused, so a retry may interrupt them
        self.job_lock = threading.Lock()
        self.desk = Desk(bot, chat, state, self.decide, self.is_open)

    # --- Telegram answers -------------------------------------------------------------------------------------------

    def is_open(self, key: str) -> bool:
        try:
            job = self.d.jobs.load(key)
        except OSError:
            return False
        return job.state == "active" and job.decision is None and "asking" in job.progress

    def decide(self, key: str, decision: dict[str, Any]) -> str:
        job = self.change(key, lambda j: setattr(j, "decision", decision))
        name = job.metadata["topic"]
        return {"approve": f"👍 Approved: “{name}”. I am booking it now.",
                "fix": f"📝 Saved for “{name}”. Claude fixes it in the next daily session and sends you the new version.",
                "reject": f"🗑 “{name}” is rejected and will not be published."}[decision["kind"]]

    def change(self, key: str, edit: Callable[[Job], Any]) -> Job:
        """Reads, edits and saves in one go: Telegram answers arrive on another thread."""
        with self.job_lock:
            job = self.d.jobs.load(key)
            edit(job)
            self.d.jobs.save(job)
            return job

    async def listen(self) -> None:
        while True:
            try:
                await asyncio.to_thread(self.desk.poll)
            except ApiError as e:
                log.warning("%s", e)
                await asyncio.sleep(30 if e.status == 409 else 10)

    # --- what the workflow waits for --------------------------------------------------------------------------------

    async def answer(self, request: Any) -> Any:
        if isinstance(request, ApprovalRequest):
            job = self.d.jobs.load(request.key)
            if job.decision is None and "asked" not in job.progress:
                # Open for answers before it is sent: the owner can be faster than our next line.
                self.change(job.key, lambda j: j.progress.update(asking=True))
                message = await asyncio.to_thread(self.ask, job)
                self.change(job.key, lambda j: j.progress.update(asked=message))
            while (job := self.d.jobs.load(request.key)).decision is None:
                await asyncio.sleep(self.tick)
            return Decision(**job.decision)
        if isinstance(request, WaitUntil):
            moment = from_iso(request.moment)
            # Short naps against the wall clock: one long sleep would be late after the PC slept.
            while (left := (moment - self.d.now()).total_seconds()) > 0:
                await asyncio.sleep(min(left, self.tick * 6))
            return TimeReached(request.moment)
        raise TypeError(f"unknown request {type(request).__name__}")

    def ask(self, job: Job) -> int:
        meta = job.metadata
        seconds = self.d.probe(Path(job.video)) or 0
        slot = self.d.slot(self.d.now(), st.booked_slots(self.d.sheet.rows(), except_id=job.id))
        titles = "\n".join(f"{n}. {t['en']}" for n, t in enumerate(meta["titles"], 1))
        version = f", version {job.version}" if job.version > 1 else ""
        caption = (f"🎬 {meta['topic']} ({int(seconds) // 60}:{int(seconds) % 60:02d}{version})\n\nWatch: {drive_link(job)}\n\n"
                   f"{titles}\n\nIf you approve now, it goes public on {spoken(slot)}.")
        text = f"YouTube description:\n{meta['descriptions']['en']}\n\nInstagram caption:\n{meta['igCaption']}"
        self.bot.send(self.chat, text)
        return self.bot.send_photo(self.chat, Path(job.thumbnail), caption, buttons(job.key))

    # --- running the workflows --------------------------------------------------------------------------------------

    async def run_job(self, key: str) -> None:
        job = self.d.jobs.load(key)
        folder = self.state / "checkpoints" / job.run_name
        storage = checkpoints(folder)
        workflow = build(self.d, storage, job.run_name)
        step = "store"
        try:
            saved = await storage.get_latest(workflow_name=job.run_name)
            start: dict[str, Any] = {"checkpoint_id": saved.checkpoint_id} if saved else {"message": key}
            while True:
                requests: list[tuple[str, Any]] = []
                async for event in workflow.run(stream=True, **start):
                    if event.type == "executor_invoked":
                        step = event.executor_id or step
                        log.info("%s: %s", job.id, step)
                    elif event.type == "request_info":
                        requests.append((event.request_id, event.data))
                if not requests:
                    break
                self.waiting.add(key)
                answers: dict[str, Any] = {}
                for request_id, data in requests:
                    answers[request_id] = await self.answer(data)
                self.waiting.discard(key)
                start = {"responses": answers}
            job = self.d.jobs.load(key)
            row = st.find(await asyncio.to_thread(self.d.sheet.rows), job.id) or {}
            job.state = "failed" if row.get("status") == st.FAILED else "done"
            self.d.jobs.save(job)
            shutil.rmtree(folder, ignore_errors=True)
            log.info("%s: finished, status %s", job.id, row.get("status"))
        except Exception as e:  # noqa: BLE001 - one broken video must not stop the others
            log.exception("%s failed at %s", job.id, step)
            job = self.d.jobs.load(key)
            job.state = "failed"
            self.d.jobs.save(job)
            where = STEP_NAMES.get(step, step)
            with contextlib.suppress(Exception):
                await asyncio.to_thread(self.d.sheet.update, job.id, {"status": st.FAILED, "error": f"{where}: {e}"})
            self.d.notify(f"❌ “{job.metadata['topic']}” stopped at {where}: {e}\nTo try again, tell Claude: retry {job.id}")
        finally:
            self.waiting.discard(key)

    async def retry(self, key: str) -> None:
        task = self.tasks.get(key)
        if task and not task.done():
            if key not in self.waiting:
                return  # in the middle of an upload: look again at the next tick
            task.cancel()
            with contextlib.suppress(asyncio.CancelledError):
                await task
        job = self.d.jobs.load(key)
        shutil.rmtree(self.state / "checkpoints" / job.run_name, ignore_errors=True)
        job.state, job.attempt = "active", job.attempt + 1
        self.d.jobs.save(job)
        self.d.jobs.clear_retry(key)

    async def serve(self) -> None:
        """Runs until every video is finished."""
        listener = asyncio.create_task(self.listen())
        try:
            while True:
                for key in self.d.jobs.take_retries():
                    await self.retry(key)
                active = self.d.jobs.active()
                for job in active:
                    task = self.tasks.get(job.key)
                    if task is None or task.done():
                        self.tasks[job.key] = asyncio.create_task(self.run_job(job.key))
                if not active and all(t.done() for t in self.tasks.values()):
                    return
                await asyncio.sleep(self.tick)
        finally:
            listener.cancel()
            for task in self.tasks.values():
                task.cancel()
            await asyncio.gather(listener, *self.tasks.values(), return_exceptions=True)


class Lock:
    """Held by the running process; Windows frees it when that process ends, however it ends."""

    def __init__(self, state: Path) -> None:
        state.mkdir(parents=True, exist_ok=True)
        self._path = state / "runner.lock"
        self._file: Any = None

    def take(self) -> bool:
        self._file = self._path.open("a+b")
        try:
            _lock(self._file)
            return True
        except OSError:
            self._file.close()
            return False

    def free(self) -> None:
        self._file.close()


if sys.platform == "win32":
    import msvcrt

    def _lock(file: Any) -> None:
        file.seek(0)
        msvcrt.locking(file.fileno(), msvcrt.LK_NBLCK, 1)
else:
    import fcntl

    def _lock(file: Any) -> None:
        fcntl.flock(file, fcntl.LOCK_EX | fcntl.LOCK_NB)


def run_until_idle(state: Path, serve: Callable[[], Coroutine[Any, Any, None]], wait: float = 15) -> bool:
    """Runs the one runner of this folder. Returns False when another one is already at work."""
    lock, end = Lock(state), time.monotonic() + wait
    while not lock.take():
        if time.monotonic() > end:
            return False
        time.sleep(0.5)
    try:
        asyncio.run(serve())
    finally:
        lock.free()
    return True


def start_in_background(practice: bool) -> None:
    """Starts the runner outside the Claude session, so closing the session does not stop it."""
    command = [sys.executable, "-m", "saga", *(["--practice"] if practice else []), "run"]
    options: dict[str, Any] = {"cwd": AUTOMATION, "stdin": subprocess.DEVNULL, "stdout": subprocess.DEVNULL,
                               "stderr": subprocess.DEVNULL, "close_fds": True, "env": {**os.environ, "PYTHONUTF8": "1"}}
    if sys.platform != "win32":
        subprocess.Popen(command, start_new_session=True, **options)
        return
    flags = subprocess.CREATE_NO_WINDOW | subprocess.CREATE_NEW_PROCESS_GROUP
    try:
        subprocess.Popen(command, creationflags=flags | subprocess.CREATE_BREAKAWAY_FROM_JOB, **options)
    except OSError:  # the session does not allow leaving its group
        subprocess.Popen(command, creationflags=flags, **options)


def is_running(state: Path) -> bool:
    lock = Lock(state)
    if lock.take():
        lock.free()
        return False
    return True


def probe(video: Path) -> float | None:
    try:
        out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(video)],
                             capture_output=True, text=True, timeout=60, check=True).stdout
        return float(out.strip())
    except (OSError, ValueError, subprocess.SubprocessError):
        return None


def shrink(video: Path) -> Path:
    """Instagram takes at most 300 MB: makes a 1080x1920 copy in the state folder."""
    target = AUTOMATION / "state" / f"{video.parent.name}-{video.stem}-instagram.mp4"
    try:
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(video), "-vf", "scale=1080:1920:flags=lanczos", "-c:v", "libx264",
                        "-crf", "18", "-maxrate", "12M", "-bufsize", "24M", "-c:a", "copy", "-movflags", "+faststart", str(target)],
                       check=True, capture_output=True, timeout=3600)
    except (OSError, subprocess.SubprocessError) as e:
        raise ApiError(f"Making the smaller Instagram copy failed ({type(e).__name__})") from None
    return target
