"""Put the Saga Minutes "Like and Subscribe" scene at the end of a finished video, and prove it is there.

  add    <video> <out.mp4>    append the outro (size, frame rate and loudness matched to the video), then check
  check  <video>              exit code 1 when the outro is missing or the video is too long for a Short

Run it last, after `caption_video.py check` has passed on the story. Needs ffmpeg, numpy and nothing else.
The scene itself is templates/outro/outro.mp4 in the cartoon-3d-short skill (4.4 s); --outro points to another file.
"""
from __future__ import annotations

import argparse
import json
import re
import subprocess
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
OUTROS = [HERE.parent / "outro/outro.mp4", HERE.parent / ".claude/skills/cartoon-3d-short/templates/outro/outro.mp4"]
SHORTS_LIMIT = 180.0
W, H = 90, 160


def probe(path: str | Path):
    data = json.loads(subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries",
         "stream=codec_type,width,height,r_frame_rate,nb_frames,color_space,color_range,pix_fmt:format=duration",
         "-of", "json", str(path)], capture_output=True, text=True, check=True).stdout)
    v = next(s for s in data["streams"] if s["codec_type"] == "video")
    if not any(s["codec_type"] == "audio" for s in data["streams"]):
        raise SystemExit(f"{path} has no sound track; mux the final mix first.")
    num, den = map(int, v["r_frame_rate"].split("/"))
    return v, num / den, int(v["nb_frames"]), float(data["format"]["duration"])


def loudness(path: str | Path):
    err = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(path), "-map", "0:a:0", "-af", "ebur128", "-f", "null", "-"],
                         capture_output=True, text=True, encoding="utf8", errors="replace").stderr
    return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", err)[-1])


def tail(path: str | Path, seconds: float, fps: float):
    """the last `seconds` of a video as small grey frames"""
    raw = subprocess.run(["ffmpeg", "-v", "error", "-sseof", f"-{seconds + 1:.3f}", "-i", str(path), "-map", "0:v:0", "-vf",
                          f"fps={fps},scale={W}:{H}:flags=area:out_range=pc,format=gray", "-f", "rawvideo", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, H, W).astype(np.float32)


def check(video: str | Path, outro: str | Path):
    _, fps, _, duration = probe(video)
    length = probe(outro)[3]
    a, b = tail(video, length, fps), tail(outro, length, fps)
    n = min(len(a), len(b), round(length * fps))
    diff = np.abs(a[-n:] - b[-n:]).mean(axis=(1, 2))
    same = float((diff < 6).mean())
    print(f"OUTRO {same * 100:.0f}% of its {n} frames found at the end (mean difference {diff.mean():.1f}/255); video {duration:.1f} s")
    ok = same > 0.9
    if not ok:
        print("FAIL: the Like and Subscribe scene is missing; add it with `add_outro.py add`.")
    if duration >= SHORTS_LIMIT:
        ok = False
        print(f"FAIL: {duration:.1f} s is over the 3-minute Shorts limit.")
    if ok:
        print("PASS")
    return ok


def add(video: str | Path, out: str | Path, outro: str | Path, crf: int):
    v, _, _, duration = probe(video)
    length = probe(outro)[3]
    if duration + length >= SHORTS_LIMIT:
        raise SystemExit(f"{duration:.1f} s + {length:.1f} s outro is over the 3-minute Shorts limit: shorten the story first.")
    gain = float(np.clip(loudness(video) - loudness(outro), -8, 4))
    rng, space = v.get("color_range", "tv"), v.get("color_space", "unknown")
    matrix = {"bt470bg": "bt601", "smpte170m": "bt601", "bt709": "bt709"}.get(space)
    conv = f":out_range={rng}" + (f":out_color_matrix={matrix}" if matrix else "")
    fmt = f"fps={v['r_frame_rate']},setsar=1,format={v['pix_fmt']}"
    graph = (f"[0:v:0]{fmt}[v0];[1:v:0]scale={v['width']}:{v['height']}:flags=lanczos{conv},{fmt}[v1];"
             f"[0:a:0]aresample=48000,aformat=channel_layouts=stereo,apad=whole_dur={duration:.6f}[a0];"
             f"[1:a:0]aresample=48000,aformat=channel_layouts=stereo,volume={gain:.2f}dB[a1];"
             "[v0][a0][v1][a1]concat=n=2:v=1:a=1[v][a]")
    cmd = ["ffmpeg", "-y", "-v", "error", "-i", str(video), "-i", str(outro), "-filter_complex", graph, "-map", "[v]", "-map", "[a]",
           "-c:v", "libx264", "-preset", "medium", "-crf", str(crf), "-color_range", rng]
    if matrix:
        cmd += ["-colorspace", space]
    subprocess.run(cmd + ["-c:a", "aac", "-b:a", "320k", "-movflags", "+faststart", str(out)], check=True)
    print(f"Added the outro: {duration:.1f} s -> {probe(out)[3]:.1f} s, outro level {gain:+.1f} dB")


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("mode", choices=["add", "check"])
    p.add_argument("video")
    p.add_argument("out", nargs="?")
    p.add_argument("--outro")
    p.add_argument("--crf", type=int, default=15)
    a = p.parse_args()
    outro = Path(a.outro) if a.outro else next((o for o in OUTROS if o.exists()), None)
    if outro is None or not outro.exists():
        raise SystemExit("outro.mp4 not found; pass --outro <path>.")
    target = a.video
    if a.mode == "add":
        if not a.out or Path(a.out).resolve() == Path(a.video).resolve():
            p.error("add needs a new output file")
        add(a.video, a.out, outro, a.crf)
        target = a.out
    raise SystemExit(0 if check(target, outro) else 1)


if __name__ == "__main__":
    main()
