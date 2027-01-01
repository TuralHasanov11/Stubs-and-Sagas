# Opening check for a short: does the first moment grab at once, with picture, sound, voice and caption together?
#
#   py -3.12 scripts/opening_check.py <video.mp4> <sheet.jpg> [--words raw.json|timing.ts --name "Zeus"]
#
# Measures the first seconds and prints PASS or LOOK AGAIN:
#   picture   the very first frame is a real picture (not black, white or empty)
#   moving    something already moves in the first half second
#   sound     effects can be heard from the first half second (skipped when the file has no sound)
#   voice     with --words: the first word is spoken within 0.4 s, so voice and captions start at once (owner's rule, 2026-12-30)
#   name      with --name: the character's name is spoken and captioned by 0.6 s, so it is read in the first second (owner's rule, 2027-01-01)
# It also writes a sheet of the first 3 seconds at phone size. The script cannot judge whether the strange part is clear:
# somebody has to look at the sheet and say, without reading the script, what is happening and why it is odd.
from __future__ import annotations

import argparse
import json
import re
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

FPS, W, H, SECONDS, SR = 30, 360, 640, 3, 16000
SHEET_AT = (0.0, 0.3, 0.7, 1.2, 1.9, 2.9)
FIRST_WORD = 0.4
NAME_BY = 0.6


def pictures(video: str):
    cmd = ["ffmpeg", "-v", "error", "-t", str(SECONDS), "-i", video, "-map", "0:v:0", "-vf",
           f"fps={FPS},scale={W}:{H}:flags=area", "-pix_fmt", "rgb24", "-f", "rawvideo", "-"]
    raw = subprocess.run(cmd, capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3)


def loudness(video: str):
    """RMS level of the first half second in dBFS, or None when the file has no sound track."""
    has = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "a", "-show_entries", "stream=index", "-of", "csv=p=0", video],
                         capture_output=True, text=True, check=True).stdout.strip()
    if not has:
        return None
    raw = subprocess.run(["ffmpeg", "-v", "error", "-t", "0.5", "-i", video, "-map", "0:a:0", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32)
    return 20 * float(np.log10(max(1e-6, float(np.sqrt(np.mean(x**2)))))) if len(x) else -120.0


def word_times(path: str) -> list[dict]:
    text = Path(path).read_text(encoding="utf-8")
    rows = [json.loads(m) for m in re.findall(r"^\s*(\{.*\}),?\s*$", text, re.M)] if path.endswith(".ts") else json.loads(text)
    rows = rows["words"] if isinstance(rows, dict) else rows
    return sorted(rows, key=lambda w: float(w["s"]))


def plain(word: str) -> str:
    """Lower case, letters and digits only, without a possessive ending, so that "Zeus's" and "Zeus," both match "Zeus"."""
    return re.sub(r"[\W_]+", "", re.sub(r"['\u2019]s?\W*$", "", word.casefold()))


def name_time(words: list[dict], name: str) -> float | None:
    """Start of the first place where the whole name is said, or None."""
    want = [p for p in map(plain, name.split()) if p]
    said = [(p, float(w["s"])) for w in words if (p := plain(w["w"]))]
    for i in range(len(said) - len(want) + 1):
        if [p for p, _ in said[i:i + len(want)]] == want:
            return said[i][1]
    return None


def main():
    ap = argparse.ArgumentParser(description="Does the first moment grab at once?")
    ap.add_argument("video")
    ap.add_argument("sheet")
    ap.add_argument("--words", help="word times: raw.json or timing.ts")
    ap.add_argument("--name", help="the character named in the opening line; needs --words")
    a = ap.parse_args()
    if a.name is not None and not a.words:
        ap.error("--name needs --words")
    if a.name is not None and not any(map(plain, a.name.split())):
        ap.error("--name is empty")
    f = pictures(a.video)
    if len(f) < FPS:
        raise SystemExit("The video is shorter than one second: nothing to check.")
    grey = f.astype(np.float32).mean(-1) / 255
    light, contrast = float(grey[0].mean()), float(grey[0].std())
    move = float(np.abs(np.diff(grey[:FPS // 2 + 1], axis=0)).mean())
    level = loudness(a.video)
    bad = []
    if not 0.06 < light < 0.94 or contrast < 0.06:
        bad.append("picture")
    if move < 0.006:                      # the same "almost still" limit as motion_qa.py
        bad.append("moving")
    if level is not None and level < -40:
        bad.append("sound")
    line = f"OPENING first frame light {light:.2f}, contrast {contrast:.2f}; movement {move:.4f}; "
    line += "no sound track" if level is None else f"sound {level:.0f} dB"
    if a.words:
        words = word_times(a.words)
        s = float(words[0]["s"])
        line += f"; first word at {s:.2f} s"
        if s > FIRST_WORD:
            bad.append("voice starts too late")
        if a.name is None:
            line += "; NAME NOT CHECKED (add --name)"
        else:
            at = name_time(words, a.name)
            line += f'; name "{a.name}" ' + ("never said" if at is None else f"at {at:.2f} s")
            if at is None or at > NAME_BY:
                bad.append("name")
    print(line)
    print("PASS" if not bad else "LOOK AGAIN: " + ", ".join(bad))
    shots = [min(len(f) - 1, round(t * FPS)) for t in SHEET_AT]
    sheet = Image.new("RGB", (W * len(shots), H + 22), "white")
    draw = ImageDraw.Draw(sheet)
    for i, k in enumerate(shots):
        sheet.paste(Image.fromarray(f[k]), (i * W, 22))
        draw.text((i * W + 6, 5), f"{k / FPS:.1f} s", fill="black")
    Path(a.sheet).parent.mkdir(parents=True, exist_ok=True)
    sheet.save(a.sheet, quality=88)
    print(f"Now look at {a.sheet}: is it clear, without words, who is there and what is strange?")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
