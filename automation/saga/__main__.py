"""Commands. Run from automation/:  .venv/Scripts/python -m saga <command>  (see README.md)."""
from __future__ import annotations

import argparse
import io
import json
import logging
import sys
from collections.abc import Callable
from datetime import UTC, datetime
from logging.handlers import RotatingFileHandler
from pathlib import Path

from . import config as cfg
from . import google_api, metadata, practice, runner
from . import sheet as st
from .http import ApiError
from .instagram import Instagram
from .jobs import Job, JobStore
from .schedule import ZONE, to_iso
from .telegram import Bot, link_chat
from .workflow import Deps

THUMBNAIL_MAX = 2 * 1000 * 1000


class Refused(RuntimeError):
    """The command cannot do this; the text says why."""


def open_sheet(c: cfg.Config) -> st.Sheet:
    if c.practice:
        return practice.FakeSheet(c.state / "sheet.json")
    return google_api.GoogleSheet(google_api.Google(c), c.sheet_id)


def utc_now() -> datetime:
    return datetime.now(UTC)


def make_deps(c: cfg.Config, notify: Callable[[str], None]) -> Deps:
    jobs = JobStore(c.state)
    if c.practice:
        return Deps(jobs=jobs, sheet=open_sheet(c), drive=practice.FakeDrive(), youtube=practice.FakeYouTube(),
                    instagram=practice.FakeInstagram(), notify=notify, now=utc_now, slot=practice.soon, probe=runner.probe)
    google = google_api.Google(c)
    return Deps(jobs=jobs, sheet=google_api.GoogleSheet(google, c.sheet_id), drive=google_api.Drive(google, c.drive_folder_id),
                youtube=google_api.YouTube(google), instagram=Instagram(c) if c.instagram_on else None,
                notify=notify, now=utc_now, probe=runner.probe, shrink=runner.shrink)


def need(c: cfg.Config) -> None:
    if missing := c.missing():
        raise Refused(f"Missing in automation/.env: {', '.join(missing)}. See automation/README.md, First-time setup.")


def cmd_check(c: cfg.Config, a: argparse.Namespace) -> int:
    errors, warnings = metadata.check(read_json(a.metadata))
    for text in warnings:
        print(f"WARN  {text}")
    for text in errors:
        print(f"ERROR {text}")
    print("FAIL" if errors else "PASS")
    return 1 if errors else 0


def cmd_submit(c: cfg.Config, a: argparse.Namespace) -> int:
    need(c)
    try:
        meta = metadata.parse(read_json(a.metadata))
    except ValueError as e:
        raise Refused(str(e)) from None
    video, image = a.video.resolve(), a.thumbnail.resolve()
    check_files(video, image)
    now, jobs, rows = datetime.now(UTC), JobStore(c.state), open_sheet(c).rows()
    if a.fix:
        row = st.find(rows, a.fix)
        if row is None or row["status"] not in (st.NEEDS_FIX, st.FIXING):
            raise Refused(f"{a.fix} is not waiting for a fix (status: {row['status'] if row else 'no such row'}).")
        if row["slug"] != meta["slug"]:
            raise Refused(f"The slug must stay {row['slug']} for a fixed version.")
        video_id, version, created = a.fix, int(row.get("version") or 1) + 1, row["created_at"]
    else:
        video_id = f"{now.astimezone(ZONE):%Y-%m-%d}-{meta['slug']}"
        version, created = 1, to_iso(now)
        if row := st.find(rows, video_id):
            raise Refused(f"{video_id} is already in the spreadsheet with status {row['status']}.")
    job = Job(video_id, version, str(video), str(image), meta, created)
    if any(j.key == job.key for j in jobs.all()):
        print(f"{video_id} version {version} was already handed over. Nothing new was made.")
    else:
        jobs.save(job)
        print(f"Handed over: {video_id}, version {version}. The approval request arrives in Telegram after the upload.")
    runner.start_in_background(c.practice)
    return 0


def check_files(video: Path, image: Path) -> None:
    if video.suffix.lower() != ".mp4" or not video.is_file():
        raise Refused(f"No mp4 at {video}")
    if "PRIVATE" in video.name.upper():
        raise Refused(f"{video.name} is marked private and must never be published.")
    if image.suffix.lower() not in (".jpg", ".jpeg") or not image.is_file():
        raise Refused(f"No jpg at {image}")
    if image.read_bytes()[:3] != b"\xff\xd8\xff" or image.stat().st_size > THUMBNAIL_MAX:
        raise Refused("The thumbnail must be a real JPEG of at most 2 MB.")


def cmd_next(c: cfg.Config, a: argparse.Namespace) -> int:
    """For the daily session: which video has to be fixed first? Prints JSON."""
    row = st.next_fix(open_sheet(c).rows())
    keep = ("id", "slug", "topic", "status", "version", "fix_notes", "local_path", "drive_link")
    print(json.dumps({"fix": {k: row.get(k, "") for k in keep} if row else None}, ensure_ascii=False, indent=1))
    return 0


def cmd_fixing(c: cfg.Config, a: argparse.Namespace) -> int:
    sheet = open_sheet(c)
    row = st.find(sheet.rows(), a.id)
    if row is None or row["status"] not in (st.NEEDS_FIX, st.FIXING):
        raise Refused(f"{a.id} is not waiting for a fix (status: {row['status'] if row else 'no such row'}).")
    sheet.update(a.id, {"status": st.FIXING})
    print(f"{a.id} is now marked as being fixed.")
    return 0


def cmd_resume(c: cfg.Config, a: argparse.Namespace) -> int:
    """Continues open videos after a restart of the PC. Safe to run at any time."""
    count = len(JobStore(c.state).active())
    if not count:
        print("No open videos.")
    elif runner.is_running(c.state):
        print(f"{count} open video(s). The workflow is already running.")
    else:
        need(c)
        runner.start_in_background(c.practice)
        print(f"{count} open video(s). The workflow was not running, so I started it.")
    return 0


def cmd_retry(c: cfg.Config, a: argparse.Namespace) -> int:
    need(c)
    jobs = JobStore(c.state)
    job = jobs.latest(a.id)
    if job is None:
        raise Refused(f"There is no video {a.id} on this PC.")
    broken = job.state == "failed" or job.progress.get("youtube_error") or job.progress.get("instagram_error")
    if not broken:
        raise Refused(f"{a.id} has not failed (state: {job.state}).")
    jobs.ask_retry(job.key)
    runner.start_in_background(c.practice)
    print(f"Trying {a.id} again. Only the missing parts are done.")
    return 0


def cmd_status(c: cfg.Config, a: argparse.Namespace) -> int:
    print(f"Workflow running: {'yes' if runner.is_running(c.state) else 'no'}")
    for row in open_sheet(c).rows():
        parts = [row.get("id", ""), f"v{row.get('version') or 1}", row.get("status", ""), row.get("scheduled_at", ""), row.get("error", "")]
        print("  ".join(p for p in parts if p))
    return 0


def cmd_run(c: cfg.Config, a: argparse.Namespace) -> int:
    need(c)
    c.state.mkdir(parents=True, exist_ok=True)
    handler = RotatingFileHandler(c.state / "runner.log", maxBytes=1_000_000, backupCount=3, encoding="utf-8")
    handler.setFormatter(HideSecrets(c.secrets()))
    logging.basicConfig(level=logging.WARNING, handlers=[handler])
    logging.getLogger("saga").setLevel(logging.INFO)
    bot = Bot(c.telegram_token)

    def notify(text: str) -> None:
        try:
            bot.send(c.telegram_chat_id, text)
        except ApiError as e:  # a message that cannot be sent must not stop a video
            logging.getLogger("saga").warning("message not sent: %s", e)

    async def serve() -> None:
        await runner.Runner(make_deps(c, notify), c.state, bot, c.telegram_chat_id).serve()

    if not runner.run_until_idle(c.state, serve):
        print("The workflow is already running.")
    return 0


class HideSecrets(logging.Formatter):
    def __init__(self, secrets: list[str]) -> None:
        super().__init__("%(asctime)s %(levelname)s %(message)s")
        self._secrets = secrets

    def format(self, record: logging.LogRecord) -> str:
        text = super().format(record)
        for secret in self._secrets:
            text = text.replace(secret, "***")
        return text


def cmd_setup(c: cfg.Config, a: argparse.Namespace) -> int:
    if a.what == "google":
        cfg.save_env("GOOGLE_REFRESH_TOKEN", google_api.sign_in(c))
        print("Signed in to Google. Saved to automation/.env.")
        c = cfg.load()
        if not (c.sheet_id and c.drive_folder_id):
            sheet_id, folder = google_api.create_storage(google_api.Google(c))
            cfg.save_env("SHEET_ID", sheet_id)
            cfg.save_env("DRIVE_FOLDER_ID", folder)
            print('Made the spreadsheet and the Drive folder, both called "Saga Minutes videos".')
            c = cfg.load()
        added = google_api.GoogleSheet(google_api.Google(c), c.sheet_id).ensure_columns()
        print(f"Spreadsheet ready. New columns: {', '.join(added) or 'none'}")
    else:
        if not c.telegram_token:
            raise Refused("Put TELEGRAM_BOT_TOKEN (from @BotFather) in automation/.env first.")
        cfg.save_env("TELEGRAM_CHAT_ID", link_chat(Bot(c.telegram_token), lambda text: print(text, flush=True)))
        print("Telegram is linked. Saved to automation/.env.")
    return 0


def cmd_doctor(c: cfg.Config, a: argparse.Namespace) -> int:
    """Tests every connection by reading only; changes nothing."""
    google = google_api.Google(c)
    checks: list[tuple[str, bool, Callable[[], str]]] = [
        ("Telegram", bool(c.telegram_token and c.telegram_chat_id), lambda: f"bot @{Bot(c.telegram_token).name()}"),
        ("Google Sheet", bool(c.google_refresh_token and c.sheet_id), lambda: google.call(
            "GET", f"{google_api.SHEETS}/{c.sheet_id}", what="Sheet", params={"fields": "properties.title"}).json()["properties"]["title"]),
        ("Google Drive", bool(c.google_refresh_token and c.drive_folder_id), lambda: google.call(
            "GET", f"{google_api.DRIVE}/{c.drive_folder_id}", what="Drive", params={"fields": "name"}).json()["name"]),
        ("YouTube", bool(c.google_refresh_token), lambda: google.call(
            "GET", f"{google_api.YOUTUBE}/channels", what="YouTube", params={"part": "snippet", "mine": "true"}).json()["items"][0]["snippet"]["title"]),
        ("Instagram", c.instagram_on, lambda: Instagram(c).account()),
    ]
    good = True
    for name, configured, test in checks:
        if not configured:
            print(f"--    {name}: not set up")
            good = good and name == "Instagram"
            continue
        try:
            print(f"OK    {name}: {test()}")
        except (ApiError, cfg.ConfigError, KeyError, IndexError) as e:
            good = False
            print(f"ERROR {name}: {e if isinstance(e, (ApiError, cfg.ConfigError)) else 'no account found'}")
    return 0 if good else 1


def read_json(path: Path) -> object:
    try:
        return json.loads(path.read_text(encoding="utf-8-sig"))
    except (OSError, ValueError) as e:
        raise Refused(f"Cannot read {path}: {e}") from None


def main(argv: list[str] | None = None) -> int:
    p = argparse.ArgumentParser(prog="saga", description="Stores, asks for approval, and publishes Saga Minutes videos.")
    p.add_argument("--practice", action="store_true", help="real Telegram messages, but nothing is uploaded or published")
    sub = p.add_subparsers(dest="command", required=True)

    def add(name: str, run: Callable[[cfg.Config, argparse.Namespace], int], text: str) -> argparse.ArgumentParser:
        q = sub.add_parser(name, help=text)
        q.set_defaults(run=run)
        return q

    add("check", cmd_check, "check metadata.json").add_argument("metadata", type=Path)
    q = add("submit", cmd_submit, "hand over a finished video")
    q.add_argument("video", type=Path)
    q.add_argument("thumbnail", type=Path)
    q.add_argument("metadata", type=Path)
    q.add_argument("--fix", metavar="ID", help="this is the fixed version of that video")
    add("next", cmd_next, "which video needs a fix first (JSON)")
    add("fixing", cmd_fixing, "mark a video as being fixed").add_argument("id")
    add("resume", cmd_resume, "continue open videos after a restart")
    add("retry", cmd_retry, "try the failed part of a video again").add_argument("id")
    add("status", cmd_status, "list all videos")
    add("doctor", cmd_doctor, "test all connections")
    add("run", cmd_run, "the background workflow (started by the other commands)")
    add("setup", cmd_setup, "sign in once").add_argument("what", choices=["google", "telegram"])
    a = p.parse_args(argv)
    try:
        return a.run(cfg.load(a.practice), a)
    except (Refused, ApiError, cfg.ConfigError) as e:
        print(f"ERROR {e}")
        return 1


if __name__ == "__main__":
    for stream in (sys.stdout, sys.stderr):
        if isinstance(stream, io.TextIOWrapper):
            stream.reconfigure(encoding="utf-8")
    sys.exit(main())
