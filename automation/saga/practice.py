"""Stand-ins for Google, YouTube and Instagram. Used by practice runs (real Telegram, nothing uploaded) and by the tests."""
from __future__ import annotations

import threading
from collections.abc import Iterable
from datetime import datetime, timedelta
from pathlib import Path
from typing import Any

from .http import ApiError
from .jobs import read_json, write_json
from .sheet import Row, find


class FakeSheet:
    """Keeps the rows in a JSON file, so they survive a restart like the real sheet."""

    def __init__(self, file: Path) -> None:
        self._file = file
        self._lock = threading.RLock()  # several videos write at the same time

    def rows(self) -> list[Row]:
        return read_json(self._file) if self._file.exists() else []

    def update(self, video_id: str, values: Row) -> None:
        with self._lock:
            rows = self.rows()
            row = find(rows, video_id)
            if row is None:
                raise ApiError(f"The spreadsheet has no row for {video_id}")
            row.update(values)
            write_json(self._file, rows)

    def upsert(self, video_id: str, values: Row) -> None:
        with self._lock:
            rows = self.rows()
            if find(rows, video_id):
                return self.update(video_id, values)
            write_json(self._file, [*rows, {"id": video_id, **values}])


class FakeDrive:
    def __init__(self) -> None:
        self.uploads: list[str] = []
        self.public: set[str] = set()

    def upload(self, file: Path, name: str, mime: str) -> str:
        if name not in self.uploads:
            self.uploads.append(name)
        return f"PRACTICE-{name}"

    def share(self, file_id: str) -> str:
        self.public.add(file_id)
        return f"https://example.invalid/{file_id}"

    def unshare(self, file_id: str) -> None:
        self.public.discard(file_id)


class FakeYouTube:
    def __init__(self) -> None:
        self.started: list[dict[str, Any]] = []
        self.finished: list[str] = []
        self.thumbnails: list[str] = []

    def start(self, body: dict[str, Any], video: Path) -> str:
        self.started.append(body)
        return f"session-{len(self.started)}"

    def finish(self, uri: str, video: Path) -> str:
        self.finished.append(uri)
        return f"PRACTICE-{uri}"

    def find_recent(self, title: str) -> str | None:
        return None

    def state(self, video_id: str) -> dict[str, str]:
        return {"privacy": "public", "upload": "processed", "reason": "", "processing": "succeeded"}

    def set_thumbnail(self, video_id: str, image: Path) -> None:
        self.thumbnails.append(video_id)


class FakeInstagram:
    def __init__(self) -> None:
        self.covers: list[str | None] = []
        self.published: list[str] = []

    def create(self, video: Path, caption: str, cover_url: str | None, cover_ms: int) -> str:
        self.covers.append(cover_url)
        return f"container-{len(self.covers)}"

    def status(self, container: str) -> str:
        return "PUBLISHED" if container in self.published else "FINISHED"

    def publish(self, container: str) -> str:
        self.published.append(container)
        return f"PRACTICE-{container}"

    def newest(self) -> dict[str, str]:
        return {"id": f"PRACTICE-{self.published[-1]}"}

    def link(self, media_id: str) -> str:
        return f"https://example.invalid/{media_id}"


def soon(now: datetime, booked: Iterable[datetime]) -> datetime:
    """Practice videos 'go public' two minutes after the approval instead of at 19:00."""
    return (now + timedelta(minutes=2)).replace(microsecond=0)
