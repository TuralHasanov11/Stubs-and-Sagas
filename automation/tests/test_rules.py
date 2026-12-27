"""Rules without a workflow: dates, metadata, statuses, spreadsheet cells."""
from __future__ import annotations

from datetime import UTC, datetime
from typing import Any

import pytest
from conftest import metadata
from saga import sheet as st
from saga.google_api import column_letter
from saga.metadata import check
from saga.schedule import next_slot, to_iso


def at(text: str) -> datetime:
    return datetime.fromisoformat(text).replace(tzinfo=UTC)


@pytest.mark.parametrize(("now", "booked", "slot"), [
    ("2026-12-28 21:00", [], "2026-12-29T18:00:00Z"),  # empty sheet: the next 19:00 (18:00 UTC in winter)
    ("2026-12-29 10:00", [], "2026-12-29T18:00:00Z"),  # approved in the morning: the same evening
    ("2026-12-29 17:00", [], "2026-12-29T18:00:00Z"),  # exactly one hour before still works
    ("2026-12-29 17:01", [], "2026-12-30T18:00:00Z"),  # less than one hour: tomorrow
    ("2026-12-28 21:00", ["2026-12-29 18:00"], "2026-12-30T18:00:00Z"),  # the day after the last booked one
    ("2026-12-28 21:00", ["2026-12-31 18:00", "2026-12-29 18:00"], "2027-01-01T18:00:00Z"),
    ("2026-12-28 21:00", ["2026-12-01 18:00"], "2026-12-29T18:00:00Z"),  # missed days are not filled in the past
    ("2027-03-27 21:00", [], "2027-03-28T17:00:00Z"),  # summer time starts: still 19:00 in Berlin
    ("2027-10-30 21:00", [], "2027-10-31T18:00:00Z"),  # and ends
])  # fmt: skip
def test_next_slot(now: str, booked: list[str], slot: str) -> None:
    assert to_iso(next_slot(at(now), [at(b) for b in booked])) == slot


def test_good_metadata_passes() -> None:
    assert check(metadata()) == ([], [])


@pytest.mark.parametrize(("change", "error"), [
    ({"slug": "Bad Slug"}, "slug must be"), ({"topic": " "}, "topic is empty"), ({"titles": []}, "exactly 3"),
    ({"igCaption": "x" * 2201}, "over 2200"), ({"igCaption": "#a " * 31}, "more than 30 hashtags"),
    ({"tags": ["a,b"]}, "contains a comma"), ({"tags": ["x" * 501]}, "add up to 501"), ({"thumbnailMs": -1}, "thumbnailMs"),
    ({"descriptions": {**metadata()["descriptions"], "ru": "Instagram: [INSTAGRAM LINK]"}}, "description (ru) still has a link"),
    ({"descriptions": {**metadata()["descriptions"], "ru": "Я" * 2501}}, "over 5000 bytes"),
    ({"titles": [{**metadata()["titles"][0], "de": "x" * 101}, *metadata()["titles"][1:]]}, "title 1 (de) is over 100"),
])  # fmt: skip
def test_bad_metadata_is_named(change: dict[str, Any], error: str) -> None:
    errors, _ = check({**metadata(), **change})
    assert any(error in e for e in errors), errors


def test_a_video_already_being_fixed_comes_first_then_the_oldest() -> None:
    rows = [{"id": "new", "status": st.NEEDS_FIX, "created_at": "2026-12-30"}, {"id": "old", "status": st.NEEDS_FIX, "created_at": "2026-12-28"},
            {"id": "live", "status": st.PUBLISHED, "created_at": "2026-12-01"}]
    assert st.next_fix(rows) == rows[1]
    half = {"id": "half", "status": st.FIXING, "created_at": "2026-12-31"}
    assert st.next_fix([*rows, half]) == half
    assert st.next_fix(rows[2:]) is None


def test_only_videos_that_go_out_hold_a_date() -> None:
    day = {"scheduled_at": "2026-12-29T18:00:00Z"}
    rows = [{"id": "a", "status": st.SCHEDULED, **day}, {"id": "b", "status": st.NEEDS_FIX, **day}, {"id": "c", "status": st.REJECTED, **day},
            {"id": "d", "status": st.FAILED, "youtube_status": "failed", **day}, {"id": "e", "status": st.FAILED, "youtube_status": "published", **day}]
    assert len(st.booked_slots(rows)) == 2
    assert len(st.booked_slots(rows, except_id="a")) == 1


def test_sheet_letters_go_past_z() -> None:
    assert [column_letter(i) for i in (0, 25, 26, 51, 52)] == ["A", "Z", "AA", "AZ", "BA"]
