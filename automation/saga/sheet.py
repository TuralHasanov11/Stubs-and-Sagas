"""The spreadsheet row of a video. The workflow and the daily Claude task both rely on `status`."""
from __future__ import annotations

from datetime import datetime
from typing import Protocol

from .schedule import from_iso

TAB = "videos"
COLUMNS = (
    "id", "created_at", "slug", "topic",
    "title_en", "desc_en", "title_de", "desc_de", "title_ru", "desc_ru", "title_tr", "desc_tr",
    "ig_caption", "tags", "duration_s", "file_size_bytes", "drive_file_id",
    "status", "scheduled_at", "youtube_id", "instagram_id", "error",
    "version", "fix_notes", "thumbnail_id", "youtube_status", "instagram_status", "drive_link", "local_path",
)  # fmt: skip

PENDING, NEEDS_FIX, FIXING = "pending_approval", "needs_fix", "fixing"
APPROVED, SCHEDULED, PUBLISHED = "approved", "scheduled", "published"
REJECTED, FAILED = "rejected", "failed"

Row = dict[str, str]


class Sheet(Protocol):
    def rows(self) -> list[Row]: ...
    def update(self, video_id: str, values: Row) -> None: ...
    def upsert(self, video_id: str, values: Row) -> None: ...


def find(rows: list[Row], video_id: str) -> Row | None:
    return next((r for r in rows if r.get("id") == video_id), None)


def booked_slots(rows: list[Row], except_id: str = "") -> list[datetime]:
    """Dates that are taken. A row that will not be published on any platform frees its date."""
    taken: list[datetime] = []
    for row in rows:
        if row.get("id") == except_id or not row.get("scheduled_at"):
            continue
        on_platform = {row.get("youtube_status"), row.get("instagram_status")} & {"scheduled", "published", "waiting"}
        if row.get("status") in (SCHEDULED, PUBLISHED) or (row.get("status") == FAILED and on_platform):
            taken.append(from_iso(row["scheduled_at"]))
    return taken


def next_fix(rows: list[Row]) -> Row | None:
    """The video the daily task works on first: one already being fixed, then the oldest waiting one."""
    waiting = [r for r in rows if r.get("status") in (FIXING, NEEDS_FIX)]
    return min(waiting, key=lambda r: (r["status"] != FIXING, r.get("created_at", "")), default=None)
