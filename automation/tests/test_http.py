"""The resumable upload against a small local server that behaves like Google's."""
from __future__ import annotations

import threading
from collections.abc import Iterator
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path

import pytest
import requests
from saga import http


class Google(BaseHTTPRequestHandler):
    stored = b""
    drop_next = 0
    gone = False

    def do_PUT(self) -> None:
        cls = type(self)
        body = self.rfile.read(int(self.headers.get("Content-Length", 0)))
        span, total = self.headers["Content-Range"].removeprefix("bytes ").split("/")
        if cls.gone:
            return self.reply(404)
        if body and cls.drop_next:  # keeps half of the piece, then answers with an error
            cls.drop_next -= 1
            cls.stored += body[: len(body) // 2]
            return self.reply(503)
        if body:
            assert int(span.split("-")[0]) == len(cls.stored), "gap or overlap"
            cls.stored += body
        if len(cls.stored) == int(total):
            return self.reply(200, b'{"id": "done"}')
        self.reply(308, headers={"Range": f"bytes=0-{len(cls.stored) - 1}"} if cls.stored else {})

    def reply(self, code: int, body: bytes = b"", headers: dict[str, str] | None = None) -> None:
        self.send_response(code)
        for k, v in {**(headers or {}), "Content-Length": str(len(body))}.items():
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, format: str, *args: object) -> None: ...


Server = tuple[type[Google], str]


@pytest.fixture
def google() -> Iterator[Server]:
    class Fresh(Google):
        """Its own counters for every test."""

    kind = Fresh
    server = HTTPServer(("127.0.0.1", 0), kind)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    yield kind, f"http://127.0.0.1:{server.server_port}/session"
    server.shutdown()
    server.server_close()


@pytest.mark.parametrize("drops", [0, 2])
def test_upload_arrives_whole_even_when_cut_off(google: Server, tmp_path: Path, monkeypatch: pytest.MonkeyPatch, drops: int) -> None:
    kind, url = google
    monkeypatch.setattr(http, "CHUNK", 1000)
    kind.drop_next = drops
    file = tmp_path / "v.mp4"
    file.write_bytes(bytes(range(256)) * 20)
    done = http.finish_upload(requests.Session(), url, file, "video/mp4", "test", sleep=lambda _: None)
    assert done == {"id": "done"} and kind.stored == file.read_bytes()
    # asking a finished session again returns the same video instead of making a second one
    assert http.finish_upload(requests.Session(), url, file, "video/mp4", "test") == {"id": "done"}


def test_expired_session_is_told_apart(google: Server, tmp_path: Path) -> None:
    kind, url = google
    kind.gone = True
    file = tmp_path / "v.mp4"
    file.write_bytes(b"x")
    with pytest.raises(http.SessionLost):
        http.finish_upload(requests.Session(), url, file, "video/mp4", "test")


def test_errors_never_show_the_address_with_its_token() -> None:
    with pytest.raises(http.ApiError) as e:
        http.call(requests.Session(), "POST", "http://127.0.0.1:9/botSECRET/send", what="Telegram")
    assert "SECRET" not in str(e.value) and e.value.__cause__ is None
