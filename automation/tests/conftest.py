from __future__ import annotations

import asyncio
from collections.abc import AsyncIterator, Callable
from dataclasses import dataclass, field
from datetime import UTC, datetime, timedelta
from pathlib import Path
from typing import Any

import pytest
from saga import sheet as st
from saga.jobs import Job, JobStore
from saga.practice import FakeDrive, FakeInstagram, FakeSheet, FakeYouTube
from saga.runner import Runner
from saga.workflow import Deps

CHAT = "42"
LANGS = ("en", "de", "ru", "tr")


def metadata(slug: str = "egypt", topic: str = "Egypt") -> dict[str, Any]:
    return {
        "slug": slug, "topic": topic,
        "titles": [{lang: f"{slug} title {n} {lang}" for lang in LANGS} for n in (1, 2, 3)],
        "descriptions": {lang: f"About {slug} {lang}" for lang in LANGS},
        "igCaption": "Caption #myth", "tags": ["myth", "ancient egypt"], "thumbnailMs": 1500,
    }  # fmt: skip


class FakeBot:
    """A Telegram chat: `inbox` holds what the owner sends, `sent` what the bot says."""

    def __init__(self) -> None:
        self.inbox: list[dict[str, Any]] = []
        self.sent: list[str] = []
        self.requests: list[tuple[int, str, list[Any]]] = []
        self._id = 100

    def _next(self) -> int:
        self._id += 1
        return self._id

    def send(self, chat: str, text: str, **extra: Any) -> int:
        self.sent.append(text)
        return self._next()

    def send_photo(self, chat: str, photo: Path, caption: str, buttons: list[Any]) -> int:
        number = self._next()
        self.requests.append((number, caption, buttons))
        return number

    def updates(self, offset: int, wait: int = 25) -> list[dict[str, Any]]:
        return [u for u in self.inbox if u["update_id"] >= offset]

    def toast(self, query_id: str, text: str) -> None: ...
    def drop_buttons(self, chat: str, message_id: int) -> None: ...

    # what the owner does
    def _add(self, **update: Any) -> None:
        self.inbox.append({"update_id": len(self.inbox) + 1, **update})

    def press(self, action: str, request: int = -1, user: str = CHAT) -> None:
        number, _, rows = self.requests[request]
        data = next(b["callback_data"] for row in rows for b in row if b["callback_data"].endswith(f":{action}"))
        self._add(callback_query={"id": "q", "data": data, "from": {"id": int(user)},
                                  "message": {"message_id": number, "chat": {"id": int(user)}}})

    def write(self, text: str, reply_to: int | None = None, user: str = CHAT) -> None:
        message: dict[str, Any] = {"text": text, "from": {"id": int(user)}, "chat": {"id": int(user)}}
        if reply_to:
            message["reply_to_message"] = {"message_id": reply_to}
        self._add(message=message)


@dataclass
class World:
    """Everything around the workflow, able to 'restart the PC' while files, sheet and platforms stay."""

    root: Path
    now: datetime = datetime(2026, 12, 28, 21, 0, tzinfo=UTC)
    bot: FakeBot = field(default_factory=FakeBot)
    drive: FakeDrive = field(default_factory=FakeDrive)
    youtube: FakeYouTube = field(default_factory=FakeYouTube)
    instagram: FakeInstagram | None = field(default_factory=FakeInstagram)
    notes: list[str] = field(default_factory=list[str])
    task: asyncio.Task[None] | None = None

    def __post_init__(self) -> None:
        self.sheet = FakeSheet(self.root / "sheet.json")
        self.jobs = JobStore(self.root / "state")
        for name in ("video.mp4", "thumb.jpg"):
            (self.root / name).write_bytes(b"data")

    def submit(self, slug: str = "egypt", version: int = 1, day: str = "2026-12-28") -> Job:
        created = f"{day}T20:00:0{version}Z" if version == 1 else f"{day}T20:00:01Z"
        job = Job(f"{day}-{slug}", version, str(self.root / "video.mp4"), str(self.root / "thumb.jpg"), metadata(slug, slug.title()), created)
        self.jobs.save(job)
        return job

    def boot(self) -> None:
        async def nap(_: float) -> None:
            await asyncio.sleep(0)

        deps = Deps(jobs=self.jobs, sheet=self.sheet, drive=self.drive, youtube=self.youtube, instagram=self.instagram,
                    notify=self.notes.append, now=lambda: self.now, sleep=nap, probe=lambda _: 120.7)
        self.runner = Runner(deps, self.root / "state", self.bot, CHAT, tick=0.01)
        self.task = asyncio.create_task(self.runner.serve())

    async def shutdown(self) -> None:
        if self.task:
            self.task.cancel()
            await asyncio.gather(self.task, return_exceptions=True)

    async def until(self, test: Callable[[], object], what: str = "") -> None:
        for _ in range(1500):
            if test():
                return
            if self.task and self.task.done() and (error := self.task.exception()):
                raise error
            await asyncio.sleep(0.01)
        raise AssertionError(f"never happened: {what}; rows={self.sheet.rows()} notes={self.notes}")

    async def finished(self) -> None:
        """Waits until the background process ends by itself."""
        assert self.task
        await self.task

    @property
    def insta(self) -> FakeInstagram:
        assert self.instagram
        return self.instagram

    async def status(self, video_id: str, wanted: str) -> dict[str, str]:
        await self.until(lambda: (st.find(self.sheet.rows(), video_id) or {}).get("status") == wanted, f"{video_id} -> {wanted}")
        return st.find(self.sheet.rows(), video_id) or {}

    async def asked(self, count: int = 1) -> None:
        await self.until(lambda: len(self.bot.requests) >= count, "approval request")

    def later(self, **delta: float) -> None:
        self.now += timedelta(**delta)


@pytest.fixture
async def world(tmp_path: Path) -> AsyncIterator[World]:
    w = World(tmp_path)
    yield w
    await w.shutdown()
