"""The whole workflow with the real Agent Framework and stand-ins for the platforms."""
from __future__ import annotations

import threading
from collections.abc import Callable
from typing import Any

from conftest import World
from saga import sheet as st
from saga.http import ApiError, SessionLost

EGYPT = "2026-12-28-egypt"


def failing(error: Exception) -> Callable[..., Any]:
    def fail(*_: object) -> Any:
        raise error

    return fail


async def approve(world: World, title: str = "1") -> None:
    world.submit()
    world.boot()
    await world.asked()
    world.bot.press(title)
    await world.status(EGYPT, st.SCHEDULED)
    await world.until(lambda: any("Booked" in n for n in world.notes), "booked message")


async def test_approved_video_goes_out_on_both_platforms(world: World) -> None:
    await approve(world, "2")
    row = await world.status(EGYPT, st.SCHEDULED)
    assert row["scheduled_at"] == "2026-12-29T18:00:00Z"
    assert row["title_en"] == "egypt title 2 en" and row["title_ru"] == "egypt title 2 ru"
    body = world.youtube.started[0]
    assert body["snippet"]["title"] == "egypt title 2 en"
    assert body["status"]["privacyStatus"] == "private" and body["status"]["publishAt"] == "2026-12-29T18:00:00Z"
    assert set(body["localizations"]) == {"de", "ru", "tr"}
    await world.until(lambda: len(world.youtube.thumbnails) == 1, "thumbnail")
    assert world.insta.published == []  # not before its time

    world.later(hours=21, minutes=1)
    row = await world.status(EGYPT, st.PUBLISHED)
    assert row["youtube_status"] == row["instagram_status"] == "published" and row["youtube_id"] and row["instagram_id"]
    assert world.insta.covers == [f"https://example.invalid/PRACTICE-{EGYPT}-v1.jpg"]
    assert world.drive.public == set()  # the thumbnail is private again
    await world.finished()  # the process ends by itself
    assert "Live now" in world.notes[-1]


async def test_needs_changes_saves_the_note_and_the_fixed_version_goes_through(world: World) -> None:
    world.submit()
    world.boot()
    await world.asked()
    world.bot.press("fix")
    await world.until(lambda: any("What should be fixed" in s for s in world.bot.sent), "question")
    world.bot.write("=The cobra is too small\nand the end is too fast")
    row = await world.status(EGYPT, st.NEEDS_FIX)
    assert row["fix_notes"] == "[version 1] =The cobra is too small\nand the end is too fast"
    assert world.youtube.started == [] and row["scheduled_at"] == ""
    await world.finished()

    world.submit(version=2)
    world.boot()
    await world.asked(2)
    row = await world.status(EGYPT, st.PENDING)
    assert row["version"] == "2" and "cobra" in row["fix_notes"] and len(world.sheet.rows()) == 1
    assert "version 2" in world.bot.requests[1][1]
    world.bot.press("fix")
    await world.until(lambda: sum("What should be fixed" in s for s in world.bot.sent) == 2, "second question")
    world.bot.write("Louder thunder")
    row = await world.status(EGYPT, st.NEEDS_FIX)
    assert row["fix_notes"].count("[version") == 2  # the first note is kept


async def test_old_buttons_do_nothing_after_an_answer(world: World) -> None:
    world.submit()
    world.boot()
    await world.asked()
    world.bot.press("no")
    await world.status(EGYPT, st.REJECTED)
    world.bot.press("1")
    await world.finished()
    assert world.sheet.rows()[0]["status"] == st.REJECTED and world.youtube.started == []


async def test_strangers_are_ignored(world: World) -> None:
    world.submit()
    world.boot()
    await world.asked()
    world.bot.press("1", user="666")
    world.bot.press("fix", user="666")
    world.bot.write("publish it", user="666")
    seen = len(world.bot.inbox)
    await world.until(lambda: world.runner.desk.offset == seen + 1, "updates read")
    assert world.sheet.rows()[0]["status"] == st.PENDING


async def test_two_videos_get_two_days_and_notes_reach_the_right_one(world: World) -> None:
    for slug in ("egypt", "norse", "pandora"):
        world.submit(slug)
    world.boot()
    await world.asked(3)
    which = {next(s for s in ("egypt", "norse", "pandora") if s in c): i for i, (_, c, _) in enumerate(world.bot.requests)}
    world.bot.press("1", which["egypt"])
    world.bot.press("1", which["norse"])
    world.bot.press("fix", which["pandora"])
    rows = [await world.status(f"2026-12-28-{s}", st.SCHEDULED) for s in ("egypt", "norse")]
    assert {r["scheduled_at"] for r in rows} == {"2026-12-29T18:00:00Z", "2026-12-30T18:00:00Z"}
    await world.until(lambda: any("What should be fixed" in s for s in world.bot.sent), "question")
    world.bot.write("Slower")
    assert "Slower" in (await world.status("2026-12-28-pandora", st.NEEDS_FIX))["fix_notes"]


async def test_restart_while_waiting_for_approval_does_not_ask_twice(world: World) -> None:
    world.submit()
    world.boot()
    await world.asked()
    await world.until(lambda: "asked" in world.jobs.all()[0].progress and world.runner.waiting, "paused")
    await world.shutdown()
    world.bot.press("3")  # answered while the PC is off
    world.boot()
    await world.status(EGYPT, st.SCHEDULED)
    assert len(world.bot.requests) == 1 and len(world.drive.uploads) == 2


async def test_restart_before_publish_time_posts_late_but_once(world: World) -> None:
    await approve(world)
    await world.until(lambda: world.sheet.rows()[0]["instagram_status"] == "waiting" and world.runner.waiting, "waiting")
    await world.shutdown()
    world.later(days=2)
    world.boot()
    await world.status(EGYPT, st.PUBLISHED)
    assert len(world.youtube.started) == 1 and len(world.insta.published) == 1


async def test_cut_off_youtube_upload_is_continued_not_repeated(world: World) -> None:
    world.submit()
    real = world.youtube.finish
    unplugged = threading.Event()

    def stuck(uri: str, video: object) -> str:
        unplugged.wait(10)
        raise ApiError("the old process is gone")

    world.youtube.finish = stuck
    world.boot()
    await world.asked()
    world.bot.press("1")
    await world.until(lambda: world.jobs.all()[0].progress.get("youtube_session"), "upload started")
    await world.shutdown()  # the PC goes off in the middle of the upload
    unplugged.set()
    world.youtube.finish = real
    world.boot()
    await world.until(lambda: world.jobs.all()[0].progress.get("youtube_id"), "upload finished")
    assert len(world.youtube.started) == 1 and world.youtube.finished == ["session-1"]


async def test_lost_session_looks_for_the_video_before_uploading_again(world: World) -> None:
    job = world.submit()
    job.progress = {"youtube_session": "session-old"}
    world.jobs.save(job)
    world.youtube.finish = failing(SessionLost("gone", 404))
    world.youtube.find_recent = lambda title: "abc" if title == "egypt title 1 en" else None
    world.boot()
    await world.asked()
    world.bot.press("1")
    await world.until(lambda: world.jobs.all()[0].progress.get("youtube_id") == "abc", "found")
    assert world.youtube.started == []


async def test_cut_off_instagram_post_is_not_posted_twice(world: World) -> None:
    await approve(world)
    publish = world.insta.publish

    def posted_but_no_answer(container: str) -> str:
        publish(container)
        raise ApiError("no connection")

    world.insta.publish = posted_but_no_answer
    world.later(days=1)
    row = await world.status(EGYPT, st.FAILED)
    assert row["youtube_status"] == "published" and row["instagram_status"] == "failed" and "Instagram: no connection" in row["error"]
    await world.finished()
    world.insta.publish = publish
    world.jobs.ask_retry(world.jobs.all()[0].key)
    world.boot()
    row = await world.status(EGYPT, st.PUBLISHED)
    assert world.insta.published == ["container-1"] and len(world.youtube.started) == 1 and row["error"] == ""


async def test_youtube_failure_does_not_stop_instagram_and_retry_adds_youtube(world: World) -> None:
    start = world.youtube.start
    world.youtube.start = failing(ApiError("quota is used up"))
    world.submit()
    world.boot()
    await world.asked()
    world.bot.press("1")
    await world.until(lambda: any("YouTube failed" in n for n in world.notes), "warning")
    world.later(days=1)
    row = await world.status(EGYPT, st.FAILED)
    assert row["instagram_status"] == "published" and "quota is used up" in row["error"]
    await world.finished()
    world.youtube.start = start
    world.jobs.ask_retry(world.jobs.all()[0].key)
    world.boot()
    await world.status(EGYPT, st.PUBLISHED)
    assert len(world.insta.published) == 1 and len(world.youtube.started) == 1 and len(world.bot.requests) == 1


async def test_failed_drive_upload_is_reported_and_can_be_retried(world: World) -> None:
    upload = world.drive.upload
    world.drive.upload = failing(ApiError("Google Drive upload: no connection"))
    world.submit()
    world.boot()
    await world.finished()
    assert "stopped at saving to Google Drive" in world.notes[-1]
    world.drive.upload = upload
    world.jobs.ask_retry(world.jobs.all()[0].key)
    world.boot()
    await world.asked()


async def test_refused_thumbnails_do_not_stop_the_video(world: World) -> None:
    world.youtube.set_thumbnail = failing(ApiError("HTTP 403"))
    world.insta.status = lambda container: "ERROR" if container == "container-1" else "FINISHED"  # cannot read the cover address
    await approve(world)
    world.later(days=1)
    await world.status(EGYPT, st.PUBLISHED)
    assert world.insta.covers[1] is None and world.insta.published == ["container-2"]
    assert any("YouTube did not take" in n for n in world.notes) and any("Instagram could not read" in n for n in world.notes)


async def test_thumbnail_waits_for_youtube_processing(world: World) -> None:
    states = iter(["processing", "processing", "succeeded"])
    world.youtube.state = lambda video_id: {"privacy": "public", "upload": "uploaded", "reason": "", "processing": next(states, "succeeded")}
    await approve(world)
    assert next(states, None) is None and len(world.youtube.thumbnails) == 1


async def test_youtube_alone_when_instagram_is_not_set_up(world: World) -> None:
    world.instagram = None
    await approve(world)
    world.later(days=1)
    row = await world.status(EGYPT, st.PUBLISHED)
    assert row["instagram_status"] == "off"


async def test_cancelled_in_the_sheet_is_not_posted_to_instagram(world: World) -> None:
    await approve(world)
    await world.until(lambda: world.sheet.rows()[0]["instagram_status"] == "waiting", "waiting")
    world.sheet.update(EGYPT, {"status": st.REJECTED})
    world.later(days=1)
    await world.finished()
    assert world.insta.published == []
