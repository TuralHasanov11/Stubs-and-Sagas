"""One submitted version of a video, kept as a JSON file on this PC so a restart loses nothing."""
from __future__ import annotations

import hashlib
import json
import os
import threading
import time
from collections.abc import Callable
from dataclasses import asdict, dataclass, field
from pathlib import Path
from typing import Any


def _patient(action: Callable[[], Any]) -> Any:
    """Windows refuses a file for a moment while another thread or a virus scanner holds it."""
    for attempt in range(8):
        try:
            return action()
        except PermissionError:
            if attempt == 7:
                raise
            time.sleep(0.01 * 2**attempt)


def read_json(path: Path) -> Any:
    return json.loads(_patient(lambda: path.read_text(encoding="utf-8")))


def write_json(path: Path, data: Any) -> None:
    """Whole file or nothing: a crash halfway leaves the old file."""
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(f".{os.getpid()}-{threading.get_ident()}.tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
    _patient(lambda: os.replace(tmp, path))


@dataclass
class Job:
    id: str
    version: int
    video: str
    thumbnail: str
    metadata: dict[str, Any]
    created_at: str
    state: str = "active"  # active, done, failed
    attempt: int = 1
    decision: dict[str, Any] | None = None  # {"kind": "approve"|"fix"|"reject", "title": n, "notes": text}
    progress: dict[str, Any] = field(default_factory=dict[str, Any])  # ids of things already made, to never make them twice

    @property
    def key(self) -> str:
        """Short name: fits in a Telegram button and a folder name."""
        return hashlib.sha256(f"{self.id}/v{self.version}".encode()).hexdigest()[:12]

    @property
    def run_name(self) -> str:
        return f"{self.key}-{self.attempt}"


class JobStore:
    def __init__(self, state: Path) -> None:
        self.folder = state / "jobs"
        self.folder.mkdir(parents=True, exist_ok=True)

    def save(self, job: Job) -> None:
        write_json(self.folder / f"{job.key}.json", asdict(job))

    def load(self, key: str) -> Job:
        return Job(**read_json(self.folder / f"{key}.json"))

    def all(self) -> list[Job]:
        jobs = [self.load(p.stem) for p in self.folder.glob("*.json")]
        return sorted(jobs, key=lambda j: (j.created_at, j.version))

    def active(self) -> list[Job]:
        return [j for j in self.all() if j.state == "active"]

    def latest(self, video_id: str) -> Job | None:
        return max((j for j in self.all() if j.id == video_id), key=lambda j: j.version, default=None)

    def ask_retry(self, key: str) -> None:
        (self.folder / f"{key}.retry").touch()

    def take_retries(self) -> list[str]:
        keys = [p.stem for p in self.folder.glob("*.retry")]
        return keys

    def clear_retry(self, key: str) -> None:
        (self.folder / f"{key}.retry").unlink(missing_ok=True)
