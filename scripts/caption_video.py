"""Word-by-word captions for a finished video: time the words, burn them in, and prove they are there.

  align  <video|audio> <script.json> <timing.ts|timing.json>   time every script word from the sound itself
  burn   <video> <script.json> <out.mp4>                       align on the video's OWN sound, draw the captions, check
  check  <video> <script.json>                                 exit code 1 when captions are missing (delivery gate)

The words shown are the script's `text`; the words listened for are its `say` spelling when there is one. Timing always
comes from the sound of the file that is given, never from an older words.json, so a voice that was trimmed or re-cut
after recording still gets captions in sync.

Look (same as templates/bridge/Captions.tsx): one word at a time, white heavy sans, thin black outline, centred, text
centre at 70 % of the height, hard swaps. Words shorter than 6 frames join the next one (3 words at most). Punctuation
off except apostrophes, hyphens and question marks.

Needs ffmpeg and a Python with torch, torchaudio, numpy and Pillow (the voice-cloning .venv has them all). The first
run downloads a 360 MB speech model; set TORCH_HOME to choose where it goes. Nothing is uploaded.
"""
from __future__ import annotations

import argparse
import io
import json
import re
import subprocess
import sys
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image, ImageDraw, ImageFont

SR = 16000
CENTRE, SIZE, OUTLINE = 0.70, 84 / 1920, 3.2 / 1920   # fractions of the frame height
FONT_CANDIDATES = ["public/caption.ttf", "public/prometheus/caption.ttf", "C:/Windows/Fonts/ariblk.ttf",
                   "/System/Library/Fonts/Supplemental/Arial Black.ttf"]
LOW_SCORE = 0.35      # a whole sentence below this is probably not spoken in the file


# ---------------------------------------------------------------- words and timing
def clean(word: str):
    return re.sub(r"[^A-Za-z0-9'’?-]", "", word).strip("-")


def letters(word: str):
    return re.sub(r"[^A-Z']", "", word.upper().replace("’", "'")).strip("'")


def script_words(path: str | Path):
    """[(shown word, segment index, letters to listen for)]; a `say` respelling is mapped onto the word it replaces."""
    import difflib
    out = []
    for si, seg in enumerate(json.loads(Path(path).read_text(encoding="utf8"))["segments"]):
        shown = [t for t in seg["text"].split() if clean(t)]
        said = [t for t in (seg.get("say") or seg["text"]).split() if clean(t)]
        heard = [""] * len(shown)
        match = difflib.SequenceMatcher(a=[letters(t) for t in shown], b=[letters(t) for t in said], autojunk=False)
        for _, i0, i1, j0, j1 in match.get_opcodes():
            if i1 - i0 == j1 - j0:
                for k in range(i1 - i0):
                    heard[i0 + k] = letters(said[j0 + k])
            elif i1 - i0 == 1:
                heard[i0] = "".join(letters(t) for t in said[j0:j1])
            else:
                for i in range(i0, i1):
                    heard[i] = letters(shown[i])
        for token, h in zip(shown, heard):
            if re.search(r"\d", token) and not h:
                raise SystemExit(f'Segment {si + 1}: write the number "{token}" in words in `say`, so it can be timed.')
            out.append((token, si, h or letters(token)))
    return out


def load_audio(path: str | Path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-map", "0:a:0", "-ac", "1", "-ar", str(SR),
                          "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()


def align(path: str | Path, script_path: str | Path):
    """Force-align the script to the sound. Returns [{w, seg, s, e, score}]."""
    import torch
    from torchaudio.functional import forced_align, merge_tokens
    from torchaudio.pipelines import WAV2VEC2_ASR_BASE_960H as bundle
    words = script_words(script_path)
    audio = torch.from_numpy(load_audio(path))
    model, labels = bundle.get_model().eval(), bundle.get_labels()
    index = {c: i for i, c in enumerate(labels)}
    hop, win, pad = 320, 20 * SR, 2 * SR        # 20 s windows with 2 s of context keep memory small
    pieces = []
    with torch.inference_mode():
        for start in range(0, len(audio), win):
            a, b = max(0, start - pad), min(len(audio), start + win + pad)
            chunk = audio[a:b]
            if len(chunk) < 400:
                break
            em = torch.log_softmax(model(chunk[None])[0], -1)[0]
            first = (start - a) // hop
            pieces.append(em[first:first + win // hop] if b < len(audio) else em[first:])
            if b == len(audio) and start + win >= len(audio):
                break
    emission = torch.cat(pieces)[None]
    targets, owner = [index["|"]], [-1]
    for i, (_, _, h) in enumerate(words):
        for c in h:
            targets.append(index[c]); owner.append(i)
        targets.append(index["|"]); owner.append(-1)
    path_ids, scores = forced_align(emission, torch.tensor([targets]), blank=0)
    spans = merge_tokens(path_ids[0], scores[0].exp())
    out = []
    for i, (token, si, _) in enumerate(words):
        mine = [s for s, o in zip(spans, owner) if o == i]
        score = sum(s.score * (s.end - s.start) for s in mine) / sum(s.end - s.start for s in mine)
        out.append({"w": token, "seg": si, "s": round(mine[0].start * hop / SR, 3),
                    "e": round(mine[-1].end * hop / SR, 3), "score": round(float(score), 3)})
    return out, len(audio) / SR


def report(words: list[dict[str, Any]], duration: float):
    """Print the sentence table; return the sentences the aligner could not really hear."""
    weak = []
    for si in sorted({w["seg"] for w in words}):
        part = [w for w in words if w["seg"] == si]
        score = float(np.mean([w["score"] for w in part]))
        flag = "  <-- LISTEN: may not be spoken here" if score < LOW_SCORE else ""
        if flag:
            weak.append(si + 1)
        print(f"{part[0]['s']:7.2f}-{part[-1]['e']:6.2f}  score {score:.2f}  {' '.join(w['w'] for w in part)}{flag}")
    print(f"{len(words)} words, sound {duration:.2f} s")
    return weak


def groups(words: list[dict[str, Any]], fps: float, voice_end: float):
    """The same grouping rule as Captions.tsx: [(text, first frame, end frame)]."""
    ws = [(clean(w["w"]), round(w["s"] * fps), round(w["e"] * fps)) for w in words]
    out, cur, start = [], [], 0
    for i, (text, a, e) in enumerate(ws):
        nxt = ws[i + 1][1] if i + 1 < len(ws) else None
        if not cur:
            start = a
        cur.append(text)
        if not ((nxt if nxt is not None else e) - a < 6 and nxt is not None and len(cur) < 3):
            out.append([" ".join(cur), start, 0]); cur = []
    for i, g in enumerate(out):
        g[2] = out[i + 1][1] if i + 1 < len(out) else round(voice_end * fps)
    return out


def write_timing(words: list[dict[str, Any]], out_path: str | Path):
    end = words[-1]["e"] + 0.25
    rows = [{k: w[k] for k in ("w", "seg", "s", "e")} for w in words]
    if str(out_path).endswith(".json"):
        Path(out_path).write_text(json.dumps({"words": rows, "end": end}, indent=1), encoding="utf8")
        return
    body = "".join(f"  {json.dumps(r)},\n" for r in rows)
    Path(out_path).write_text(
        "// Generated by scripts/caption_video.py align from the final voice. Do not edit by hand.\n"
        "// w = the script's word (caption text), seg = script.json segment, s/e = start/end in seconds.\n"
        "export type SWord = { w: string; seg: number; s: number; e: number };\n"
        f"export const SW: SWord[] = [\n{body}];\nexport const VOICE_END = {end:.3f};\n", encoding="utf8")


# ---------------------------------------------------------------- drawing
def find_font(explicit: str | None):
    for p in [explicit] if explicit else FONT_CANDIDATES:
        if Path(p).exists():
            return p
    raise SystemExit("Caption font not found. Run from the project root or pass --font <heavy sans .ttf>.")


def probe(path: str | Path):
    data = json.loads(subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "stream=codec_type,width,height,r_frame_rate,nb_frames,color_space,color_range",
         "-of", "json", str(path)], capture_output=True, text=True, check=True).stdout)
    v = next(s for s in data["streams"] if s["codec_type"] == "video")
    num, den = map(int, v["r_frame_rate"].split("/"))
    return v, num / den, int(v["nb_frames"])


def strip_box(H: int):
    """(top, height) of the band the captions live in, on even rows."""
    h = int(SIZE * H * 2) // 2 * 2
    return int(CENTRE * H - h / 2) // 2 * 2, h


def _masks(text: str, W: int, H: int, font_path: str) -> tuple[Image.Image, Image.Image]:
    """The letters, and the letters with their outline, as two grey bands."""
    top, h = strip_box(H)
    size, stroke = SIZE * H, max(1, round(OUTLINE * H))
    font = ImageFont.truetype(font_path, size)
    if font.getlength(text) > 0.92 * W:                       # very long words shrink to fit instead of being cut
        font = ImageFont.truetype(font_path, size * 0.92 * W / font.getlength(text))
    at = (W / 2, CENTRE * H - top)
    fill, full = Image.new("L", (W, h)), Image.new("L", (W, h))
    ImageDraw.Draw(fill).text(at, text, font=font, anchor="mm", fill=255)
    ImageDraw.Draw(full).text(at, text, font=font, anchor="mm", fill=255, stroke_width=stroke, stroke_fill=255)
    return fill, full


def draw(text: str, W: int, H: int, font_path: str) -> Image.Image:
    """One caption as an RGBA band."""
    fill, full = _masks(text, W, H, font_path)
    return Image.merge("RGBA", (fill, fill, fill, full))


def letter_and_edge(text: str, W: int, H: int, font_path: str) -> tuple[np.ndarray, np.ndarray]:
    """Where the letters are, and where only their outline is."""
    fill, full = _masks(text, W, H, font_path)
    f, o = np.asarray(fill), np.asarray(full)
    return f > 250, (o > 250) & (f < 5)


def burn(video: str | Path, caps: list[tuple[str, int, int]], out: str | Path, font_path: str, crf: int):
    v, _, n = probe(video)
    W, H = v["width"], v["height"]
    top, h = strip_box(H)
    cmd = ["ffmpeg", "-y", "-v", "error", "-i", str(video),
           "-f", "rawvideo", "-pix_fmt", "rgba", "-s", f"{W}x{h}", "-framerate", v["r_frame_rate"], "-i", "-",
           "-filter_complex", f"[0:v][1:v]overlay=0:{top}:format=yuv420[v]", "-map", "[v]", "-map", "0:a:0",
           "-c:v", "libx264", "-preset", "medium", "-crf", str(crf), "-pix_fmt", v.get("pix_fmt", "yuv420p"),
           "-c:a", "copy", "-movflags", "+faststart"]
    for flag, key in (("-colorspace", "color_space"), ("-color_range", "color_range")):
        if v.get(key, "unknown") != "unknown":
            cmd += [flag, v[key]]
    blank = bytes(W * h * 4)
    proc = subprocess.Popen(cmd + [str(out)], stdin=subprocess.PIPE)
    assert proc.stdin
    i, band, band_i = 0, blank, None
    for f in range(n):
        while i < len(caps) and f >= caps[i][2]:
            i += 1
        want = i if i < len(caps) and f >= caps[i][1] else None
        if want != band_i:
            band, band_i = (blank if want is None else draw(caps[want][0], W, H, font_path).tobytes()), want
        proc.stdin.write(band)
    proc.stdin.close()
    if proc.wait():
        raise SystemExit("ffmpeg failed while burning the captions.")


# ---------------------------------------------------------------- the gate
def check(video: str | Path, caps: list[tuple[str, int, int]], font_path: str):
    """Look for every caption's exact letter shape at its middle frame (small shifts allowed)."""
    v, _, n = probe(video)
    W, H = v["width"], v["height"]
    top, h = strip_box(H)
    wanted = {}
    for k, (_, a, b) in enumerate(caps):
        wanted.setdefault(min((a + b) // 2, n - 1), []).append(k)
    proc = subprocess.Popen(["ffmpeg", "-v", "error", "-i", str(video), "-vf", f"crop={W}:{h}:0:{top}",
                             "-f", "rawvideo", "-pix_fmt", "gray", "-"], stdout=subprocess.PIPE)
    assert proc.stdout
    lost, missing, reach, step = set(), [], round(0.006 * H), max(1, round(H / 1920))
    for f in range(n):
        raw = proc.stdout.read(W * h)
        if len(raw) < W * h:
            break
        for k in wanted.pop(f, []):
            g = np.frombuffer(raw, np.uint8).reshape(h, W)
            letter, edge = letter_and_edge(caps[k][0], W, H, font_path)
            (ly, lx), (ey, ex) = np.nonzero(letter), np.nonzero(edge)
            best = 0.0
            for dy in range(-reach, reach + 1, step):
                for dx in range(-reach, reach + 1, step):
                    take = lambda y, x: g[np.clip(y + dy, 0, h - 1), np.clip(x + dx, 0, W - 1)]
                    best = max(best, min((take(ly, lx) > 200).mean(), (take(ey, ex) < 90).mean()))
            if best < 0.6:
                missing.append((caps[k][0], f, round(float(best), 2))); lost.add(k)
    proc.stdout.close(); proc.wait()
    for f, ks in wanted.items():
        missing += [(caps[k][0], f, 0.0) for k in ks]; lost.update(ks)
    gap = longest = 0
    for k in range(len(caps)):
        gap = gap + 1 if k in lost else 0
        longest = max(longest, gap)
    print(f"CAPTIONS {len(caps) - len(missing)}/{len(caps)} found on screen, longest run missing {longest}")
    for text, f, score in missing[:12]:
        print(f'  missing "{text}" at frame {f} (match {score})')
    # A captioned video timed by another tool groups a few words differently (Prometheus: 79 % found, runs of 3), while
    # an uncaptioned one finds 0 %. So judge the share found and the longest hole, not single words.
    ok = len(missing) <= 0.25 * len(caps) and longest <= 5
    print("PASS" if ok else "FAIL: do not deliver this video; add captions with `caption_video.py burn`.")
    return ok


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("mode", choices=["align", "burn", "check"])
    p.add_argument("media")
    p.add_argument("script")
    p.add_argument("out", nargs="?")
    p.add_argument("--font")
    p.add_argument("--crf", type=int, default=16)
    p.add_argument("--force", action="store_true", help="burn even when a sentence could not be heard clearly")
    a = p.parse_args()
    if isinstance(sys.stdout, io.TextIOWrapper):
        sys.stdout.reconfigure(encoding="utf-8")
    if a.mode != "check" and not a.out:
        p.error(f"{a.mode} needs an output path")
    if a.out and Path(a.out).resolve() == Path(a.media).resolve():
        p.error("the output must be a new file")
    words, duration = align(a.media, a.script)
    weak = report(words, duration)
    if weak and a.mode == "burn" and not a.force:
        raise SystemExit(f"Sentences {weak} do not match the sound. Fix script.json, or pass --force after listening.")
    if a.mode == "align":
        write_timing(words, a.out)
        return
    font = find_font(a.font)
    _, fps, n = probe(a.media)
    caps = groups(words, fps, min(words[-1]["e"] + 0.25, n / fps))
    target = a.media
    if a.mode == "burn":
        burn(a.media, caps, a.out, font, a.crf)
        target = a.out
    if not check(target, caps, font):
        raise SystemExit(1)


if __name__ == "__main__":
    main()
