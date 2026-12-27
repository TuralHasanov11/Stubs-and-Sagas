"""Shared HTTP helpers: clear errors without secrets, careful retries, resumable uploads (Drive and YouTube)."""
from __future__ import annotations

import time
from collections.abc import Callable
from pathlib import Path
from typing import Any, cast

import requests

CHUNK = 16 * 1024 * 1024  # Google wants multiples of 256 KB
RETRY_STATUS = {429, 500, 502, 503, 504}
PAUSES = (2, 8, 30, 60)


class ApiError(RuntimeError):
    def __init__(self, message: str, status: int = 0) -> None:
        super().__init__(message)
        self.status = status


class SessionLost(ApiError):
    """Google no longer knows this upload session."""


def call(session: requests.Session, method: str, url: str, *, what: str, retry: bool | None = None,
         ok: tuple[int, ...] = (), timeout: float = 60, sleep: Callable[[float], None] = time.sleep, **kw: Any) -> requests.Response:
    """One request. Only repeats when a repeat is harmless (GET, PUT, PATCH, DELETE, or retry=True)."""
    repeat = retry if retry is not None else method in ("GET", "PUT", "PATCH", "DELETE")
    pauses = list(PAUSES) if repeat else []
    while True:
        try:
            res = session.request(method, url, timeout=timeout, **kw)
        except (requests.ConnectionError, requests.Timeout) as e:
            if not pauses:
                # The library's own text can contain the address with a token in it, so it is not passed on.
                raise ApiError(f"{what}: no connection ({type(e).__name__})") from None
        else:
            if res.ok or res.status_code in ok:
                return res
            if res.status_code not in RETRY_STATUS or not pauses:
                raise ApiError(f"{what}: {_reason(res)}", res.status_code)
        sleep(pauses.pop(0))


def _reason(res: requests.Response) -> str:
    try:
        raw: object = res.json()
    except ValueError:
        return f"HTTP {res.status_code}"
    body = cast(dict[str, object], raw) if isinstance(raw, dict) else {}
    err = body.get("error")
    if isinstance(err, dict):
        details = cast(dict[str, object], err)
        text = details.get("error_user_msg") or details.get("message") or ""
    else:
        text = body.get("error_description") or body.get("description") or err or ""
    return f"HTTP {res.status_code} {str(text)[:300]}".strip()


def start_upload(session: requests.Session, url: str, body: dict[str, Any], file: Path, mime: str, what: str) -> str:
    """Opens a resumable session. Nothing exists yet after this call, so repeating it is harmless."""
    headers = {"X-Upload-Content-Length": str(file.stat().st_size), "X-Upload-Content-Type": mime}
    return call(session, "POST", url, what=what, retry=True, json=body, headers=headers).headers["Location"]


def finish_upload(session: requests.Session, uri: str, file: Path, mime: str, what: str,
                  sleep: Callable[[float], None] = time.sleep) -> dict[str, Any]:
    """Sends the file, continuing where an earlier try stopped. A finished session returns its result again."""
    size = file.stat().st_size
    failures = 0
    offset: int | None = None  # None: ask Google how much it has
    with file.open("rb") as stream:
        while True:
            if offset is None:
                headers, data = {"Content-Range": f"bytes */{size}"}, b""
            else:
                stream.seek(offset)
                data = stream.read(CHUNK)
                headers = {"Content-Range": f"bytes {offset}-{offset + len(data) - 1}/{size}", "Content-Type": mime}
            try:
                res = session.request("PUT", uri, headers=headers, data=data, timeout=300, allow_redirects=False)
                status = res.status_code
            except (requests.ConnectionError, requests.Timeout):
                res, status = None, 0
            if res is not None and status in (200, 201):
                return res.json()
            if res is not None and status == 308:
                got = res.headers.get("Range")
                before, offset = offset, int(got.rsplit("-", 1)[1]) + 1 if got else 0
                if before is None or offset > before:
                    failures = 0
                    continue
            elif status in (404, 410):
                raise SessionLost(f"{what}: the upload session expired", status)
            elif res is not None and status not in RETRY_STATUS:
                raise ApiError(f"{what}: {_reason(res)}", status)
            else:
                offset = None
            if failures >= len(PAUSES):
                raise ApiError(f"{what}: the upload kept failing (last answer: {status or 'no connection'})", status)
            sleep(PAUSES[failures])
            failures += 1
