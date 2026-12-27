"""The upload text of one video: out/<slug>/metadata.json, written by the video session."""
from __future__ import annotations

import re
from typing import Any, TypeGuard, cast

LANGUAGES = ("en", "de", "ru", "tr")
SLUG = re.compile(r"[a-z0-9]+(?:-[a-z0-9]+)*")
PLACEHOLDER = re.compile(r"\[[A-Z][A-Z ]*LINK\]")

# Platform limits (YouTube Data API, Instagram Graph API). 55 is the channel's own rule and only a warning.
TITLE, TITLE_WANTED, DESCRIPTION_BYTES, TAGS_TOTAL, CAPTION, HASHTAGS = 100, 55, 5000, 500, 2200, 30


def check(raw: object) -> tuple[list[str], list[str]]:
    """Returns (errors, warnings)."""
    errors: list[str] = []
    warnings: list[str] = []
    if not isinstance(raw, dict):
        return ["metadata is not a JSON object"], warnings
    meta = cast(dict[str, object], raw)
    slug = meta.get("slug")
    if not (isinstance(slug, str) and SLUG.fullmatch(slug)):
        errors.append("slug must be lower-case words joined by dashes")
    if not _text(meta.get("topic")):
        errors.append("topic is empty")

    titles = _list(meta.get("titles"))
    if titles is None or len(titles) != 3:
        errors.append("titles must hold exactly 3 entries")
    else:
        for number, title in enumerate(titles, 1):
            for lang in LANGUAGES:
                where = f"title {number} ({lang})"
                value = _dict(title).get(lang)
                if not _text(value):
                    errors.append(f"{where} is empty")
                    continue
                if len(value.strip()) > TITLE:
                    errors.append(f"{where} is over {TITLE} characters")
                elif len(value.strip()) > TITLE_WANTED:
                    warnings.append(f"{where} is over {TITLE_WANTED} characters")
                if re.search(r"[<>]", value):
                    errors.append(f"{where} contains < or >, which YouTube rejects")

    descriptions = _dict(meta.get("descriptions"))
    for lang in LANGUAGES:
        where = f"description ({lang})"
        value = descriptions.get(lang)
        if not _text(value):
            errors.append(f"{where} is empty")
            continue
        if len(value.encode()) > DESCRIPTION_BYTES:
            errors.append(f"{where} is over {DESCRIPTION_BYTES} bytes")
        if re.search(r"[<>]", value):
            errors.append(f"{where} contains < or >, which YouTube rejects")
        if PLACEHOLDER.search(value):
            errors.append(f"{where} still has a link placeholder such as [INSTAGRAM LINK]")

    caption = meta.get("igCaption")
    if not _text(caption):
        errors.append("igCaption is empty")
    else:
        if len(caption) > CAPTION:
            errors.append(f"igCaption is over {CAPTION} characters")
        if len(re.findall(r"#\w+", caption)) > HASHTAGS:
            errors.append(f"igCaption has more than {HASHTAGS} hashtags")
        if PLACEHOLDER.search(caption):
            errors.append("igCaption still has a link placeholder")

    raw_tags = _list(meta.get("tags"))
    tags = [t for t in raw_tags or [] if _text(t)]
    if raw_tags is None or len(tags) != len(raw_tags):
        errors.append("tags must be a list of non-empty strings")
    else:
        if any("," in t for t in tags):
            errors.append("a tag contains a comma")
        # YouTube counts a tag with a space as if it had quotes, plus a separator between tags.
        total = sum(len(t) + (2 if " " in t else 0) for t in tags) + max(0, len(tags) - 1)
        if total > TAGS_TOTAL:
            errors.append(f"tags add up to {total} characters; YouTube allows {TAGS_TOTAL}")

    offset = meta.get("thumbnailMs", 0)
    if not isinstance(offset, int) or isinstance(offset, bool) or offset < 0:
        errors.append("thumbnailMs must be a whole number of milliseconds")
    return errors, warnings


def _text(value: object) -> TypeGuard[str]:
    return isinstance(value, str) and bool(value.strip())


def _dict(value: object) -> dict[str, object]:
    return cast(dict[str, object], value) if isinstance(value, dict) else {}


def _list(value: object) -> list[object] | None:
    return cast(list[object], value) if isinstance(value, list) else None


def parse(raw: object) -> dict[str, Any]:
    """The checked metadata, or a ValueError that names every problem."""
    if errors := check(raw)[0]:
        raise ValueError("metadata.json is not valid:\n- " + "\n- ".join(errors))
    return cast(dict[str, Any], raw)
