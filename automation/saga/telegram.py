"""The owner's side of the workflow: approval buttons, fix notes and messages, in one private Telegram chat."""
from __future__ import annotations

import json
import os
import secrets
import time
from collections.abc import Callable
from pathlib import Path
from typing import Any, Protocol, cast

import requests

from .http import ApiError, call
from .jobs import read_json, write_json

CAPTION, MESSAGE = 1024, 4096


class Bot:
    """The few Bot API calls we need."""

    def __init__(self, token: str) -> None:
        self._base = f"{os.environ.get('TELEGRAM_API', 'https://api.telegram.org')}/bot{token}"  # TELEGRAM_API: tests only

    def _call(self, name: str, timeout: float = 30, retry: bool = False, files: Any = None, **fields: Any) -> Any:
        data = {k: json.dumps(v) if isinstance(v, (dict, list)) else v for k, v in fields.items()}
        with requests.Session() as session:
            return call(session, "POST", f"{self._base}/{name}", what="Telegram", retry=retry, timeout=timeout,
                        data=data, files=files).json()["result"]

    def send(self, chat: str, text: str, **extra: Any) -> int:
        return self._call("sendMessage", retry=True, chat_id=chat, text=text[:MESSAGE],
                          link_preview_options={"is_disabled": True}, **extra)["message_id"]

    def send_photo(self, chat: str, photo: Path, caption: str, buttons: list[list[dict[str, str]]]) -> int:
        files = {"photo": (photo.name, photo.read_bytes(), "image/jpeg")}
        return self._call("sendPhoto", retry=True, timeout=120, files=files, chat_id=chat, caption=caption[:CAPTION],
                          reply_markup={"inline_keyboard": buttons})["message_id"]

    def updates(self, offset: int, wait: int = 25) -> list[dict[str, Any]]:
        data = {"offset": offset, "timeout": wait, "limit": 50, "allowed_updates": json.dumps(["message", "callback_query"])}
        with requests.Session() as session:
            return call(session, "POST", f"{self._base}/getUpdates", what="Telegram", retry=False,
                        timeout=wait + 15, data=data).json()["result"]

    def toast(self, query_id: str, text: str) -> None:
        self._call("answerCallbackQuery", callback_query_id=query_id, text=text)

    def drop_buttons(self, chat: str, message_id: int) -> None:
        self._call("editMessageReplyMarkup", chat_id=chat, message_id=message_id, reply_markup={"inline_keyboard": []})

    def name(self) -> str:
        return self._call("getMe", retry=True)["username"]


class Chat(Protocol):
    """What the rest of the program needs from Telegram; the tests bring their own."""

    def send(self, chat: str, text: str, **extra: Any) -> int: ...
    def send_photo(self, chat: str, photo: Path, caption: str, buttons: list[list[dict[str, str]]]) -> int: ...
    def updates(self, offset: int, wait: int = 25) -> list[dict[str, Any]]: ...
    def toast(self, query_id: str, text: str) -> None: ...
    def drop_buttons(self, chat: str, message_id: int) -> None: ...


class Desk:
    """Turns Telegram updates into decisions. Knows nothing about uploads.

    `decide(key, decision)` stores the decision on disk and returns the text to answer with. Only after that is the
    update marked as read, so a crash in between makes Telegram send it again instead of losing it.
    """

    def __init__(self, bot: Chat, chat: str, state: Path, decide: Callable[[str, dict[str, Any]], str],
                 is_open: Callable[[str], bool]) -> None:
        self._bot, self._chat, self._file = bot, str(chat), state / "telegram.json"
        self._decide, self._is_open = decide, is_open
        saved: dict[str, Any] = read_json(self._file) if self._file.exists() else {}
        self.offset: int = saved.get("offset", 0)
        self._prompts: dict[str, str] = saved.get("prompts", {})  # our question's message id -> job key

    def poll(self, wait: int = 25) -> None:
        for update in self._bot.updates(self.offset, wait):
            self._handle(update)
            self.offset = update["update_id"] + 1
            write_json(self._file, {"offset": self.offset, "prompts": self._prompts})

    def _handle(self, update: dict[str, Any]) -> None:
        query: dict[str, Any] | None = update.get("callback_query")
        message: dict[str, Any] | None = update.get("message")
        shown = cast(dict[str, Any], query.get("message") or {}) if query else message or {}
        chat = cast(dict[str, Any], shown.get("chat") or {})
        sender = cast(dict[str, Any], (query or message or {}).get("from") or {})
        # Only the owner, in the private chat: there the chat id and the sender id are the same number.
        if str(chat.get("id")) != self._chat or str(sender.get("id")) != self._chat:
            return
        if query:
            self._button(query)
        elif message:
            self._text(message)

    def _button(self, query: dict[str, Any]) -> None:
        key, _, action = str(query.get("data", "")).partition(":")
        if not self._is_open(key):
            self._quietly(self._bot.toast, query["id"], "This one is already answered.")
            return
        self._quietly(self._bot.toast, query["id"], "OK")
        if action == "fix":
            prompt = self._bot.send(self._chat, "What should be fixed? Write everything in one message, as a reply to this one.",
                                    reply_markup={"force_reply": True, "input_field_placeholder": "What should change?"})
            self._prompts[str(prompt)] = key
            return
        decision = {"kind": "reject"} if action == "no" else {"kind": "approve", "title": int(action)}
        self._finish(key, decision, query["message"]["message_id"])

    def _text(self, message: dict[str, Any]) -> None:
        prompts = {m: k for m, k in self._prompts.items() if self._is_open(k)}
        self._prompts = prompts
        answered = str(cast(dict[str, Any], message.get("reply_to_message") or {}).get("message_id", ""))
        waiting = set(prompts.values())
        key = prompts.get(answered) or (next(iter(waiting)) if len(waiting) == 1 else None)
        if key is None:
            if waiting:
                self._bot.send(self._chat, "Several videos wait for a note. Please reply directly to the question of the right one.")
            return
        notes = str(message.get("text") or message.get("caption") or "").strip()
        if not notes or notes.startswith("/"):
            self._bot.send(self._chat, "I can only save written text. Please write what should be fixed.")
            return
        self._finish(key, {"kind": "fix", "notes": notes}, None)

    def _finish(self, key: str, decision: dict[str, Any], message_id: int | None) -> None:
        answer = self._decide(key, decision)
        self._prompts = {m: k for m, k in self._prompts.items() if k != key}
        if message_id:
            self._quietly(self._bot.drop_buttons, self._chat, message_id)
        self._quietly(self._bot.send, self._chat, answer)

    @staticmethod
    def _quietly(action: Callable[..., Any], *args: Any) -> None:
        """Cosmetic calls (old buttons can no longer be answered) must not stop a decision."""
        try:
            action(*args)
        except ApiError:
            pass


def buttons(key: str) -> list[list[dict[str, str]]]:
    def one(text: str, action: str) -> dict[str, str]:
        return {"text": text, "callback_data": f"{key}:{action}"}

    return [[one(f"✅ Title {n}", str(n)) for n in (1, 2, 3)], [one("✏️ Needs changes", "fix"), one("🗑 Reject", "no")]]


def link_chat(bot: Bot, show: Callable[[str], None], seconds: int = 300) -> str:
    """Finds the owner's chat id: only the person who sees this terminal knows the code."""
    code = secrets.token_hex(3)
    show(f"In Telegram, open @{bot.name()}, press Start, and send this code: {code}")
    offset, end = 0, time.monotonic() + seconds
    while time.monotonic() < end:
        for update in bot.updates(offset, 20):
            offset = update["update_id"] + 1
            message = cast(dict[str, Any], update.get("message") or {})
            chat = cast(dict[str, Any], message.get("chat") or {})
            if str(message.get("text", "")).strip() == code and chat.get("type") == "private":
                bot.updates(offset, 0)
                return str(chat["id"])
    raise ApiError("No code arrived in 5 minutes. Run the command again.")
