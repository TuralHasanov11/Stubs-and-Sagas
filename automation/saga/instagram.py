"""Instagram Reels through the Graph API with Facebook Login: the only login that takes a video straight from this PC."""
from __future__ import annotations

from pathlib import Path
from typing import Any

import requests

from .config import Config
from .http import ApiError, call


class Instagram:
    def __init__(self, config: Config) -> None:
        self._base = f"https://graph.facebook.com/{config.graph_version}"
        self._user = config.instagram_user_id
        self._token = config.instagram_token

    def _call(self, method: str, path: str, what: str, **kw: Any) -> dict[str, Any]:
        headers = {"Authorization": f"Bearer {self._token}"}  # never in the address, so it cannot end up in a log
        with requests.Session() as session:
            return call(session, method, f"{self._base}/{path}", what=what, headers=headers, **kw).json()

    def create(self, video: Path, caption: str, cover_url: str | None, cover_ms: int) -> str:
        """Makes a container and uploads the video into it. Nothing is visible yet."""
        fields = {"media_type": "REELS", "upload_type": "resumable", "caption": caption, "share_to_feed": "true"}
        fields |= {"cover_url": cover_url} if cover_url else {"thumb_offset": str(cover_ms)}
        made = self._call("POST", f"{self._user}/media", "Instagram container", data=fields)
        headers = {"Authorization": f"OAuth {self._token}", "offset": "0", "file_size": str(video.stat().st_size)}
        with requests.Session() as session, video.open("rb") as stream:
            call(session, "POST", made["uri"], what="Instagram upload", data=stream, headers=headers, timeout=1800)
        return made["id"]

    def status(self, container: str) -> str:
        """IN_PROGRESS, FINISHED, PUBLISHED, ERROR or EXPIRED."""
        return self._call("GET", container, "Instagram status", params={"fields": "status_code"})["status_code"]

    def publish(self, container: str) -> str:
        return self._call("POST", f"{self._user}/media_publish", "Instagram publish", data={"creation_id": container})["id"]

    def newest(self) -> dict[str, str]:
        """The newest post, used when a container turns out to be published already."""
        items = self._call("GET", f"{self._user}/media", "Reading Instagram", params={"fields": "id,permalink,caption", "limit": "1"})
        if not items.get("data"):
            raise ApiError("Instagram shows no posts")
        return items["data"][0]

    def link(self, media_id: str) -> str:
        return self._call("GET", media_id, "Reading Instagram", params={"fields": "permalink"}).get("permalink", "")

    def account(self) -> str:
        return self._call("GET", self._user, "Reading Instagram", params={"fields": "username"})["username"]
