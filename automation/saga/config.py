"""Settings from automation/.env (12-factor: config lives in the environment, never in code)."""
from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

from dotenv import load_dotenv, set_key

AUTOMATION = Path(__file__).resolve().parent.parent
ENV_FILE = AUTOMATION / ".env"


class ConfigError(RuntimeError):
    """A setting is missing or wrong."""


@dataclass(frozen=True)
class Config:
    practice: bool
    state: Path
    google_client_id: str = ""
    google_client_secret: str = ""
    google_refresh_token: str = ""
    sheet_id: str = ""
    drive_folder_id: str = ""
    telegram_token: str = ""
    telegram_chat_id: str = ""
    instagram_user_id: str = ""
    instagram_token: str = ""
    graph_version: str = "v27.0"

    @property
    def instagram_on(self) -> bool:
        return bool(self.instagram_user_id and self.instagram_token)

    def secrets(self) -> list[str]:
        values = [self.google_client_secret, self.google_refresh_token, self.telegram_token, self.instagram_token]
        return [v for v in values if v]

    def missing(self) -> list[str]:
        """Settings a run cannot work without. Instagram is optional."""
        need = {"TELEGRAM_BOT_TOKEN": self.telegram_token, "TELEGRAM_CHAT_ID": self.telegram_chat_id}
        if not self.practice:
            need |= {
                "GOOGLE_CLIENT_ID": self.google_client_id,
                "GOOGLE_CLIENT_SECRET": self.google_client_secret,
                "GOOGLE_REFRESH_TOKEN": self.google_refresh_token,
                "SHEET_ID": self.sheet_id,
                "DRIVE_FOLDER_ID": self.drive_folder_id,
            }
        return [name for name, value in need.items() if not value]


def load(practice: bool = False) -> Config:
    load_dotenv(ENV_FILE, override=True)

    def env(name: str) -> str:
        return os.environ.get(name, "").strip()

    return Config(
        practice=practice,
        state=AUTOMATION / "state" / ("practice" if practice else "live"),
        google_client_id=env("GOOGLE_CLIENT_ID"),
        google_client_secret=env("GOOGLE_CLIENT_SECRET"),
        google_refresh_token=env("GOOGLE_REFRESH_TOKEN"),
        sheet_id=env("SHEET_ID"),
        drive_folder_id=env("DRIVE_FOLDER_ID"),
        telegram_token=env("TELEGRAM_BOT_TOKEN"),
        telegram_chat_id=env("TELEGRAM_CHAT_ID"),
        instagram_user_id=env("INSTAGRAM_USER_ID"),
        instagram_token=env("INSTAGRAM_ACCESS_TOKEN"),
        graph_version=env("INSTAGRAM_GRAPH_VERSION") or "v27.0",
    )


def save_env(name: str, value: str) -> None:
    """Writes one line of automation/.env and keeps the others."""
    ENV_FILE.touch(exist_ok=True)
    set_key(ENV_FILE, name, value, quote_mode="never")
