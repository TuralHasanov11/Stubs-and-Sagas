"""Publishing time: one video a day at 19:00 Berlin."""
from __future__ import annotations

from collections.abc import Iterable
from datetime import UTC, datetime, time, timedelta
from zoneinfo import ZoneInfo

ZONE = ZoneInfo("Europe/Berlin")
PUBLISH_AT = time(19, 0)
NOTICE = timedelta(hours=1)


def next_slot(now: datetime, booked: Iterable[datetime]) -> datetime:
    """The day after the last booked video at 19:00, or the next 19:00 at least an hour away. UTC."""
    day = now.astimezone(ZONE).date()
    latest = max(booked, default=None)
    if latest is not None:
        day = max(day, latest.astimezone(ZONE).date() + timedelta(days=1))
    # Built from the local date each time, so 19:00 stays 19:00 when the clocks change.
    while (slot := datetime.combine(day, PUBLISH_AT, ZONE)) < now + NOTICE:
        day += timedelta(days=1)
    return slot.astimezone(UTC)


def to_iso(moment: datetime) -> str:
    return moment.astimezone(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")


def from_iso(text: str) -> datetime:
    return datetime.fromisoformat(text.replace("Z", "+00:00"))


def spoken(moment: datetime) -> str:
    """For messages: Tue 29 Dec, 19:00 (Berlin)."""
    return moment.astimezone(ZONE).strftime("%a %d %b, %H:%M") + " (Berlin)"
