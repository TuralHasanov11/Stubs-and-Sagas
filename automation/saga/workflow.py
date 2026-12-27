"""The publishing workflow (Microsoft Agent Framework).

store -> record -> approval -> schedule -> youtube -> wait -> instagram -> finish

`approval` and `wait` pause the workflow with ctx.request_info. A paused workflow is saved as a checkpoint file, so it
continues after a restart. Every step can run twice without doing its work twice: what was already made is in
job.progress. Only plain strings and the small types below travel through the workflow; the data lives in the job file.
"""
from __future__ import annotations

import asyncio
import contextlib
from collections.abc import Awaitable, Callable
from dataclasses import dataclass, field
from datetime import datetime, timedelta
from pathlib import Path
from typing import Any

from agent_framework import (
    CheckpointStorage,
    Executor,
    FileCheckpointStorage,
    Workflow,
    WorkflowBuilder,
    WorkflowContext,
    handler,
    response_handler,
)
from typing_extensions import Never

from . import sheet as st
from .http import ApiError, SessionLost
from .jobs import Job, JobStore
from .metadata import LANGUAGES
from .platforms import DriveApi, InstagramApi, YouTubeApi
from .schedule import from_iso, next_slot, spoken, to_iso

FILM_AND_ANIMATION = "1"
INSTAGRAM_MAX = 300 * 1000 * 1000


@dataclass
class ApprovalRequest:
    key: str


@dataclass
class Decision:
    kind: str  # approve, fix, reject
    title: int = 0
    notes: str = ""


@dataclass
class WaitUntil:
    key: str
    moment: str


@dataclass
class TimeReached:
    moment: str


CHECKPOINT_TYPES = [f"{__name__}:{t.__name__}" for t in (ApprovalRequest, Decision, WaitUntil, TimeReached)]


def checkpoints(folder: Path) -> FileCheckpointStorage:
    return FileCheckpointStorage(folder, allowed_checkpoint_types=CHECKPOINT_TYPES)


def _no_length(_: Path) -> float | None:
    return None


def _same_file(video: Path) -> Path:
    return video


@dataclass
class Deps:
    """Everything the steps talk to. Tests and practice runs pass stand-ins."""

    jobs: JobStore
    sheet: st.Sheet
    drive: DriveApi
    youtube: YouTubeApi
    instagram: InstagramApi | None  # None: Instagram is not set up, YouTube runs alone
    notify: Callable[[str], None]
    now: Callable[[], datetime]
    sleep: Callable[[float], Awaitable[None]] = asyncio.sleep
    slot: Callable[[datetime, list[datetime]], datetime] = next_slot
    probe: Callable[[Path], float | None] = _no_length
    shrink: Callable[[Path], Path] = _same_file
    slot_lock: asyncio.Lock = field(default_factory=asyncio.Lock)


class Step(Executor):
    def __init__(self, id: str, deps: Deps) -> None:
        super().__init__(id=id)
        self.d = deps

    def job(self, key: str) -> Job:
        return self.d.jobs.load(key)

    def remember(self, job: Job, **progress: Any) -> None:
        job.progress.update(progress)
        self.d.jobs.save(job)

    async def row(self, job: Job, **values: Any) -> None:
        await asyncio.to_thread(self.d.sheet.update, job.id, {k: str(v) for k, v in values.items()})


class Store(Step):
    """Uploads the video and its thumbnail to Google Drive."""

    @handler
    async def run(self, key: str, ctx: WorkflowContext[str]) -> None:
        job = self.job(key)
        name = f"{job.id}-v{job.version}"
        if "drive_file_id" not in job.progress:
            file_id = await asyncio.to_thread(self.d.drive.upload, Path(job.video), f"{name}.mp4", "video/mp4")
            self.remember(job, drive_file_id=file_id)
        if "thumbnail_id" not in job.progress:
            image_id = await asyncio.to_thread(self.d.drive.upload, Path(job.thumbnail), f"{name}.jpg", "image/jpeg")
            self.remember(job, thumbnail_id=image_id)
        await ctx.send_message(key)


class Record(Step):
    """Adds the row, or updates it when this is a fixed version."""

    @handler
    async def run(self, key: str, ctx: WorkflowContext[str]) -> None:
        job = self.job(key)
        if not job.decision:
            video = Path(job.video)
            seconds = await asyncio.to_thread(self.d.probe, video)
            meta = job.metadata
            values = {
                "created_at": job.created_at, "slug": meta["slug"], "topic": meta["topic"], **title_cells(meta, 1),
                "ig_caption": meta["igCaption"].strip(), "tags": ",".join(t.strip() for t in meta["tags"]),
                "duration_s": f"{seconds:.1f}" if seconds else "", "file_size_bytes": str(video.stat().st_size),
                "drive_file_id": job.progress["drive_file_id"], "drive_link": drive_link(job),
                "thumbnail_id": job.progress["thumbnail_id"], "local_path": str(video), "version": str(job.version),
                "status": st.PENDING, "scheduled_at": "", "error": "", "youtube_status": "", "instagram_status": "",
            }  # fmt: skip
            await asyncio.to_thread(self.d.sheet.upsert, job.id, values)
        await ctx.send_message(key)


class Approval(Step):
    """Pauses until the owner answers in Telegram."""

    @handler
    async def run(self, key: str, ctx: WorkflowContext[str, str]) -> None:
        job = self.job(key)
        if job.decision:  # a retry after a failure: the owner already said yes
            await self.act(job, ctx)
        else:
            await ctx.request_info(ApprovalRequest(key), Decision)

    @response_handler
    async def answered(self, request: ApprovalRequest, answer: Decision, ctx: WorkflowContext[str, str]) -> None:
        job = self.job(request.key)
        job.decision = {"kind": answer.kind, "title": answer.title, "notes": answer.notes}
        self.d.jobs.save(job)
        await self.act(job, ctx)

    async def act(self, job: Job, ctx: WorkflowContext[str, str]) -> None:
        decision = job.decision or {}
        if decision["kind"] == "approve":
            await self.row(job, status=st.APPROVED, error="", **title_cells(job.metadata, decision["title"]))
            await ctx.send_message(job.key)
        elif decision["kind"] == "fix":
            row = st.find(await asyncio.to_thread(self.d.sheet.rows), job.id) or {}
            note = f"[version {job.version}] {decision['notes']}"
            earlier = row.get("fix_notes", "")
            notes = earlier if note in earlier else f"{earlier}\n{note}".strip()
            await self.row(job, status=st.NEEDS_FIX, fix_notes=notes)
            await ctx.yield_output(st.NEEDS_FIX)
        else:
            await self.row(job, status=st.REJECTED)
            await ctx.yield_output(st.REJECTED)


async def book_slot(d: Deps, job: Job) -> datetime:
    """Gives the video its date. Keeps the date it has, unless that is too close to still book YouTube."""
    async with d.slot_lock:  # two videos approved together must not get the same day
        rows = await asyncio.to_thread(d.sheet.rows)
        old = job.progress.get("slot")
        placed = "youtube_id" in job.progress or "instagram_id" in job.progress
        if old and (placed or from_iso(old) > d.now() + timedelta(minutes=15)):
            slot = from_iso(old)
        else:
            slot = d.slot(d.now(), st.booked_slots(rows, except_id=job.id))
        job.progress["slot"] = to_iso(slot)
        d.jobs.save(job)
        await asyncio.to_thread(d.sheet.update, job.id, {"status": st.SCHEDULED, "scheduled_at": to_iso(slot)})
        return slot


class Schedule(Step):
    @handler
    async def run(self, key: str, ctx: WorkflowContext[str]) -> None:
        await book_slot(self.d, self.job(key))
        await ctx.send_message(key)


class BookYouTube(Step):
    """Uploads the video as private with its publish time; YouTube makes it public by itself, even when the PC is off."""

    @handler
    async def run(self, key: str, ctx: WorkflowContext[str]) -> None:
        job = self.job(key)
        job.progress.pop("youtube_error", None)
        try:
            if "youtube_id" not in job.progress:
                await self.upload(job)
                await self.row(job, youtube_id=job.progress["youtube_id"], youtube_status="scheduled")
            await self.thumbnail(job)
            if not job.progress.get("booked_told"):
                slot = spoken(from_iso(job.progress["slot"]))
                also = " Instagram follows at the same time." if self.d.instagram else " Instagram is not set up, so it is skipped."
                self.d.notify(f"📅 Booked: “{title(job)}” goes public on {slot}.{also}\nhttps://youtu.be/{job.progress['youtube_id']}")
                self.remember(job, booked_told=True)
        except Exception as e:  # noqa: BLE001 - one platform failing must not stop the other
            self.remember(job, youtube_error=str(e))
            await self.row(job, youtube_status="failed", error=f"YouTube: {e}")
            self.d.notify(f"⚠️ YouTube failed for “{title(job)}”: {e}\nInstagram continues." if self.d.instagram
                          else f"⚠️ YouTube failed for “{title(job)}”: {e}")
        await ctx.send_message(key)

    async def upload(self, job: Job) -> None:
        video = Path(job.video)
        uri = job.progress.get("youtube_session")
        if uri:  # an earlier try was cut off
            try:
                self.remember(job, youtube_id=await asyncio.to_thread(self.d.youtube.finish, uri, video))
                return
            except SessionLost:
                found = await asyncio.to_thread(self.d.youtube.find_recent, title(job))
                if found:
                    self.remember(job, youtube_id=found)
                    return
        slot = await book_slot(self.d, job)
        uri = await asyncio.to_thread(self.d.youtube.start, youtube_body(job, slot), video)
        self.remember(job, youtube_session=uri)
        self.remember(job, youtube_id=await asyncio.to_thread(self.d.youtube.finish, uri, video))

    async def thumbnail(self, job: Job) -> None:
        """YouTube drops a Short's thumbnail that arrives before processing is done, so wait for that first."""
        if job.progress.get("youtube_thumbnail"):
            return
        video_id, reason = job.progress["youtube_id"], "YouTube was still processing the video after 30 minutes"
        for _ in range(60):
            state = await asyncio.to_thread(self.d.youtube.state, video_id)
            if state["upload"] in ("rejected", "failed", "deleted") or state["processing"] in ("failed", "terminated"):
                raise ApiError(f"YouTube did not accept the video ({state['reason'] or state['upload']})")
            if state["processing"] == "succeeded":
                try:
                    await asyncio.to_thread(self.d.youtube.set_thumbnail, video_id, Path(job.thumbnail))
                    self.remember(job, youtube_thumbnail="set")
                    return
                except ApiError as e:
                    reason = str(e)
                    break
            await self.d.sleep(30)
        self.remember(job, youtube_thumbnail="refused")
        self.d.notify(f"🖼 YouTube did not take the thumbnail of “{title(job)}” ({reason}). The video is booked anyway. "
                      f"You can add the picture by hand in YouTube Studio: {job.thumbnail}")


class Wait(Step):
    """Pauses until the publish time."""

    @handler
    async def run(self, key: str, ctx: WorkflowContext[str]) -> None:
        job = self.job(key)
        if self.d.instagram is None and job.progress.get("youtube_error"):
            await ctx.send_message(key)  # nothing left to wait for
            return
        if self.d.instagram and "instagram_id" not in job.progress:
            await self.row(job, instagram_status="waiting")
        await ctx.request_info(WaitUntil(key, job.progress["slot"]), TimeReached)

    @response_handler
    async def reached(self, request: WaitUntil, answer: TimeReached, ctx: WorkflowContext[str, str]) -> None:
        job = self.job(request.key)
        row = st.find(await asyncio.to_thread(self.d.sheet.rows), job.id) or {}
        if row.get("status") == st.REJECTED:  # the owner cancelled it in the spreadsheet after approving
            await ctx.yield_output(st.REJECTED)
            return
        await ctx.send_message(request.key)


class PostInstagram(Step):
    @handler
    async def run(self, key: str, ctx: WorkflowContext[str]) -> None:
        job = self.job(key)
        job.progress.pop("instagram_error", None)
        if self.d.instagram is None:
            await self.row(job, instagram_status="off")
        elif "instagram_id" not in job.progress:
            try:
                await self.post(job, self.d.instagram)
                await self.row(job, instagram_id=job.progress["instagram_id"], instagram_status="published")
            except Exception as e:  # noqa: BLE001 - reported in Finish; YouTube is already booked
                self.remember(job, instagram_error=str(e))
                await self.row(job, instagram_status="failed")
        await ctx.send_message(key)

    async def post(self, job: Job, instagram: InstagramApi) -> None:
        old = job.progress.get("instagram_container")
        if old:  # an earlier try was cut off: find out how far it got
            status = await asyncio.to_thread(instagram.status, old)
            if status == "PUBLISHED":
                self.remember(job, instagram_id=(await asyncio.to_thread(instagram.newest))["id"])
                return
            if status in ("FINISHED", "IN_PROGRESS") and await self.ready(old, instagram):
                self.remember(job, instagram_id=await asyncio.to_thread(instagram.publish, old))
                return
        video = Path(job.video)
        if video.stat().st_size > INSTAGRAM_MAX:
            video = await asyncio.to_thread(self.d.shrink, video)
        image = job.progress["thumbnail_id"]
        try:
            container = await self.container(job, instagram, video, await asyncio.to_thread(self.d.drive.share, image))
            if container is None:
                container = await self.container(job, instagram, video, None)
                self.d.notify(f"🖼 Instagram could not read the thumbnail of “{title(job)}”, so it shows a frame of the video.")
        finally:
            await self.make_private(image)
        if container is None:
            raise ApiError("Instagram could not process the video")
        self.remember(job, instagram_id=await asyncio.to_thread(instagram.publish, container))

    async def make_private(self, image: str) -> None:
        try:
            await asyncio.to_thread(self.d.drive.unshare, image)
        except ApiError as e:
            self.d.notify(f"⚠️ A thumbnail is still public on Google Drive ({e}). Set it to Restricted: https://drive.google.com/file/d/{image}/view")

    async def container(self, job: Job, instagram: InstagramApi, video: Path, cover: str | None) -> str | None:
        """A container that is ready to publish, or None when Instagram refused it."""
        caption, frame = job.metadata["igCaption"].strip(), int(job.metadata.get("thumbnailMs", 0))
        try:
            made = await asyncio.to_thread(instagram.create, video, caption, cover, frame)
        except ApiError:
            if cover:
                return None  # try once more without the cover
            raise
        self.remember(job, instagram_container=made)
        return made if await self.ready(made, instagram) else None

    async def ready(self, container: str, instagram: InstagramApi) -> bool:
        for _ in range(40):
            status = await asyncio.to_thread(instagram.status, container)
            if status == "FINISHED":
                return True
            if status in ("ERROR", "EXPIRED"):
                return False
            await self.d.sleep(15)
        raise ApiError("Instagram was still processing the video after 10 minutes")


class Finish(Step):
    """Checks that the video is really public, sets the final status and reports."""

    @handler
    async def run(self, key: str, ctx: WorkflowContext[Never, str]) -> None:
        job = self.job(key)
        problems: list[str] = []
        links: list[str] = []
        if job.progress.get("youtube_error"):
            problems.append(f"YouTube: {job.progress['youtube_error']}")
        elif error := await self.check_youtube(job):
            problems.append(f"YouTube: {error}")
            await self.row(job, youtube_status="failed")
        else:
            links.append(f"YouTube: https://youtube.com/shorts/{job.progress['youtube_id']}")
            await self.row(job, youtube_status="published")
        if job.progress.get("instagram_error"):
            problems.append(f"Instagram: {job.progress['instagram_error']}")
        elif self.d.instagram:
            with contextlib.suppress(ApiError):
                links.append(f"Instagram: {await asyncio.to_thread(self.d.instagram.link, job.progress['instagram_id'])}")
        status = st.FAILED if problems else st.PUBLISHED
        await self.row(job, status=status, error="; ".join(problems))
        found = "\n".join(links)
        if problems:
            self.d.notify(f"❌ “{title(job)}” was not published everywhere.\n" + "\n".join(problems) +
                          f"\n{found}\nTo try only the missing part again, tell Claude: retry {job.id}")
        else:
            self.d.notify(f"🎉 Live now: “{title(job)}”\n{found}")
        await ctx.yield_output(status)

    async def check_youtube(self, job: Job) -> str | None:
        privacy = ""
        for _ in range(20):
            try:
                privacy = (await asyncio.to_thread(self.d.youtube.state, job.progress["youtube_id"]))["privacy"]
            except ApiError as e:
                return str(e)
            if privacy == "public":
                return None
            await self.d.sleep(30)
        return f"the video is still {privacy} 10 minutes after its publish time"


def build(deps: Deps, storage: CheckpointStorage, name: str) -> Workflow:
    steps = [Store("store", deps), Record("record", deps), Approval("approval", deps), Schedule("schedule", deps),
             BookYouTube("youtube", deps), Wait("wait", deps), PostInstagram("instagram", deps), Finish("finish", deps)]
    # The name groups the checkpoints of one run; the default name would change at every start.
    return WorkflowBuilder(name=name, start_executor=steps[0], checkpoint_storage=storage,
                           output_from=[steps[2], steps[5], steps[7]]).add_chain(steps).build()


def title(job: Job) -> str:
    return job.metadata["titles"][((job.decision or {}).get("title") or 1) - 1]["en"].strip()


def drive_link(job: Job) -> str:
    return f"https://drive.google.com/file/d/{job.progress['drive_file_id']}/view"


def title_cells(meta: dict[str, Any], number: int) -> dict[str, str]:
    chosen = meta["titles"][number - 1]
    return {f"{part}_{lang}": source[lang].strip() for lang in LANGUAGES
            for part, source in (("title", chosen), ("desc", meta["descriptions"]))}


def youtube_body(job: Job, slot: datetime) -> dict[str, Any]:
    cells = title_cells(job.metadata, (job.decision or {"title": 1})["title"])
    return {
        "snippet": {"title": cells["title_en"], "description": cells["desc_en"], "categoryId": FILM_AND_ANIMATION,
                    "tags": [t.strip() for t in job.metadata["tags"]], "defaultLanguage": "en", "defaultAudioLanguage": "en"},
        "status": {"privacyStatus": "private", "publishAt": to_iso(slot), "selfDeclaredMadeForKids": False},
        "localizations": {lang: {"title": cells[f"title_{lang}"], "description": cells[f"desc_{lang}"]}
                          for lang in LANGUAGES if lang != "en"},
    }
