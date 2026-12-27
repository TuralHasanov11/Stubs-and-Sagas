"""Google Drive, Google Sheets and YouTube over their REST APIs."""
from __future__ import annotations

import threading
from pathlib import Path
from typing import Any, cast

from google.auth.exceptions import GoogleAuthError
from google.auth.transport.requests import AuthorizedSession
from google.oauth2.credentials import Credentials

from .config import Config, ConfigError
from .http import ApiError, call, finish_upload, start_upload
from .sheet import COLUMNS, TAB, Row

# drive.file: only files this app made. youtube: upload, schedule, set thumbnails and read the state of our videos.
SCOPES = [
    "https://www.googleapis.com/auth/drive.file",
    "https://www.googleapis.com/auth/spreadsheets",
    "https://www.googleapis.com/auth/youtube",
]
DRIVE = "https://www.googleapis.com/drive/v3/files"
DRIVE_UPLOAD = "https://www.googleapis.com/upload/drive/v3/files"
SHEETS = "https://sheets.googleapis.com/v4/spreadsheets"
YOUTUBE = "https://www.googleapis.com/youtube/v3"
YOUTUBE_UPLOAD = "https://www.googleapis.com/upload/youtube/v3"


class Google:
    """Signed-in sessions, one per thread (requests sessions are not thread-safe)."""

    def __init__(self, config: Config) -> None:
        self._config = config
        self._local = threading.local()

    @property
    def session(self) -> AuthorizedSession:
        if not hasattr(self._local, "session"):
            c = self._config
            self._local.session = AuthorizedSession(Credentials(
                None, refresh_token=c.google_refresh_token, token_uri="https://oauth2.googleapis.com/token",
                client_id=c.google_client_id, client_secret=c.google_client_secret))
        return self._local.session

    def call(self, method: str, url: str, **kw: Any) -> Any:
        try:
            return call(self.session, method, url, **kw)
        except GoogleAuthError as e:
            raise ConfigError(f"Google sign-in failed ({type(e).__name__}). Run: saga setup google") from None


def sign_in(config: Config) -> str:
    """Opens the browser once and returns the refresh token. The library checks `state` and uses PKCE."""
    from google_auth_oauthlib.flow import InstalledAppFlow

    if not (config.google_client_id and config.google_client_secret):
        raise ConfigError("Put GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in automation/.env first.")
    client = {"client_id": config.google_client_id, "client_secret": config.google_client_secret,
              "auth_uri": "https://accounts.google.com/o/oauth2/auth", "token_uri": "https://oauth2.googleapis.com/token"}
    # this library has no type information, so its two results are named here
    flow: Any = cast(Any, InstalledAppFlow).from_client_config({"installed": client}, SCOPES, autogenerate_code_verifier=True)
    creds: Any = flow.run_local_server(host="127.0.0.1", port=0, access_type="offline", prompt="consent", timeout_seconds=600)
    if not creds.refresh_token:
        raise ConfigError("Google sent no refresh token. Remove the app at myaccount.google.com/permissions and try again.")
    granted = cast(list[str], getattr(creds, "granted_scopes", None) or SCOPES)
    missing = set(SCOPES) - set(granted)
    if missing:
        raise ConfigError("Some permissions were not ticked on the Google page. Run it again and tick all of them.")
    return str(creds.refresh_token)


class Drive:
    def __init__(self, google: Google, folder: str) -> None:
        self._g, self._folder = google, folder

    def upload(self, file: Path, name: str, mime: str) -> str:
        """Returns the file id. A file with this name from an earlier try is reused, not uploaded again."""
        safe = name.replace("\\", "\\\\").replace("'", "\\'")
        found = self._g.call("GET", DRIVE, what="Google Drive search", params={
            "q": f"name = '{safe}' and '{self._folder}' in parents and trashed = false", "fields": "files(id,size)"}).json()
        for hit in found.get("files", []):
            if int(hit.get("size", 0)) == file.stat().st_size:
                return hit["id"]
        body = {"name": name, "parents": [self._folder], "mimeType": mime}
        uri = start_upload(self._g.session, f"{DRIVE_UPLOAD}?uploadType=resumable&fields=id", body, file, mime, "Google Drive upload")
        return finish_upload(self._g.session, uri, file, mime, "Google Drive upload")["id"]

    def share(self, file_id: str) -> str:
        """Makes one file readable by anyone with the link and returns a direct image address."""
        self._g.call("POST", f"{DRIVE}/{file_id}/permissions", what="Sharing the thumbnail", retry=True,
                     json={"type": "anyone", "role": "reader"})
        return f"https://lh3.googleusercontent.com/d/{file_id}=w1080"

    def unshare(self, file_id: str) -> None:
        self._g.call("DELETE", f"{DRIVE}/{file_id}/permissions/anyoneWithLink", what="Making the thumbnail private", ok=(404,))


class GoogleSheet:
    def __init__(self, google: Google, sheet_id: str) -> None:
        self._g, self._url = google, f"{SHEETS}/{sheet_id}"
        self._ready = False

    def _read(self) -> tuple[list[str], list[Row]]:
        if not self._ready:
            self.ensure_columns()
        values = self._g.call("GET", f"{self._url}/values/{TAB}", what="Reading the spreadsheet",
                              params={"valueRenderOption": "UNFORMATTED_VALUE"}).json().get("values", [])
        header = [str(h) for h in values[0]]
        return header, [dict(zip(header, [str(c) for c in r] + [""] * len(header))) for r in values[1:]]

    def ensure_columns(self) -> list[str]:
        """Adds missing columns on the right. Never moves or removes one."""
        info = self._g.call("GET", self._url, what="Opening the spreadsheet",
                            params={"fields": "sheets.properties(sheetId,title,gridProperties.columnCount)"}).json()
        tab = next((s["properties"] for s in info["sheets"] if s["properties"]["title"] == TAB), None)
        if tab is None:
            raise ConfigError(f'The spreadsheet has no tab called "{TAB}".')
        first = self._g.call("GET", f"{self._url}/values/{TAB}!1:1", what="Reading the header").json().get("values", [[]])
        header = [str(h) for h in first[0]] if first else []
        missing = [c for c in COLUMNS if c not in header]
        if missing:
            short = len(header) + len(missing) - tab["gridProperties"]["columnCount"]
            if short > 0:
                grow = {"appendDimension": {"sheetId": tab["sheetId"], "dimension": "COLUMNS", "length": short}}
                self._g.call("POST", f"{self._url}:batchUpdate", what="Adding columns", json={"requests": [grow]})
            self._write([(f"{TAB}!{column_letter(len(header))}1", missing)])
        self._ready = True
        return missing

    def _write(self, cells: list[tuple[str, list[str]]]) -> None:
        # RAW: text stays text, so a title or note that starts with "=" never becomes a formula.
        data = [{"range": where, "values": [values]} for where, values in cells]
        self._g.call("POST", f"{self._url}/values:batchUpdate", what="Updating the spreadsheet", retry=True,
                     json={"valueInputOption": "RAW", "data": data})

    def rows(self) -> list[Row]:
        return self._read()[1]

    def update(self, video_id: str, values: Row) -> None:
        header, rows = self._read()
        for number, row in enumerate(rows, 2):
            if row.get("id") == video_id:
                self._write([(f"{TAB}!{column_letter(header.index(k))}{number}", [str(v)]) for k, v in values.items()])
                return
        raise ApiError(f"The spreadsheet has no row for {video_id}")

    def upsert(self, video_id: str, values: Row) -> None:
        header, rows = self._read()
        if any(r.get("id") == video_id for r in rows):
            return self.update(video_id, values)
        row = {"id": video_id, **values}
        self._g.call("POST", f"{self._url}/values/{TAB}!A1:append", what="Adding the spreadsheet row",
                     params={"valueInputOption": "RAW", "insertDataOption": "INSERT_ROWS"},
                     json={"values": [[str(row.get(h, "")) for h in header]]})


def column_letter(index: int) -> str:
    text = ""
    index += 1
    while index:
        index, rest = divmod(index - 1, 26)
        text = chr(65 + rest) + text
    return text


class YouTube:
    def __init__(self, google: Google) -> None:
        self._g = google

    def start(self, body: dict[str, Any], video: Path) -> str:
        url = f"{YOUTUBE_UPLOAD}/videos?uploadType=resumable&part=snippet%2Cstatus%2Clocalizations&notifySubscribers=true"
        return start_upload(self._g.session, url, body, video, "video/mp4", "YouTube upload")

    def finish(self, uri: str, video: Path) -> str:
        return finish_upload(self._g.session, uri, video, "video/mp4", "YouTube upload")["id"]

    def find_recent(self, title: str) -> str | None:
        """Looks for a video with this title among the newest uploads (after an upload session was lost)."""
        channel = self._get("channels", part="contentDetails", mine="true")["items"][0]
        uploads = channel["contentDetails"]["relatedPlaylists"]["uploads"]
        recent = self._get("playlistItems", part="snippet", playlistId=uploads, maxResults="10").get("items", [])
        return next((i["snippet"]["resourceId"]["videoId"] for i in recent if i["snippet"]["title"] == title), None)

    def state(self, video_id: str) -> dict[str, str]:
        items = self._get("videos", part="status,processingDetails", id=video_id).get("items", [])
        if not items:
            raise ApiError("YouTube no longer has this video")
        status = items[0]["status"]
        return {"privacy": status.get("privacyStatus", ""), "upload": status.get("uploadStatus", ""),
                "reason": status.get("rejectionReason") or status.get("failureReason") or "",
                "processing": items[0].get("processingDetails", {}).get("processingStatus", "")}

    def set_thumbnail(self, video_id: str, image: Path) -> None:
        self._g.call("POST", f"{YOUTUBE_UPLOAD}/thumbnails/set", what="YouTube thumbnail", retry=True, params={"videoId": video_id},
                     data=image.read_bytes(), headers={"Content-Type": "image/jpeg"})

    def _get(self, path: str, **params: str) -> dict[str, Any]:
        return self._g.call("GET", f"{YOUTUBE}/{path}", what="Reading YouTube", params=params).json()


def create_storage(google: Google) -> tuple[str, str]:
    """First setup only: makes the Drive folder and the spreadsheet. Returns (sheet id, folder id)."""
    folder = google.call("POST", DRIVE, what="Creating the Drive folder", params={"fields": "id"},
                         json={"name": "Saga Minutes videos", "mimeType": "application/vnd.google-apps.folder"}).json()["id"]
    sheet = google.call("POST", SHEETS, what="Creating the spreadsheet", params={"fields": "spreadsheetId"}, json={
        "properties": {"title": "Saga Minutes videos", "timeZone": "Europe/Berlin"},
        "sheets": [{"properties": {"title": TAB, "gridProperties": {"frozenRowCount": 1, "columnCount": 40}}}]}).json()
    return sheet["spreadsheetId"], folder
