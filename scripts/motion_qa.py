# Motion check for a finished short: how much of the video is almost still, how often the camera moves, how often
# something moves on its own, and how many hard cuts there are. Runs next to the caption and outro checks.
#
#   py -3.12 scripts/motion_qa.py <video.mp4> [--seconds N] [--json out.json]
#
# --seconds N looks at the first N seconds only (use it to leave the 4.4 s outro out).
# Method: every frame is shrunk to 144 x 256 (caption band ignored). 16-pixel blocks are matched against the previous
# frame; one smooth camera move (shift + zoom + roll) is fitted to the block moves, and blocks that disagree with it
# are "separate movement". Targets come from the study in out/shorts-upgrade/PROPOSAL.md: they are a guide to look at
# weak spots, not proof of a good video. The video is cut into slices that are measured side by side; each slice starts
# one frame early, so the numbers are the same as in one long pass (about 20 s per minute of video).
from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys
from concurrent.futures import ProcessPoolExecutor

import numpy as np

W, H, R, B, FPS = 144, 256, 6, 16, 30
TARGETS = {"still": 20.0, "camera": 45.0, "separate": 55.0}


def frames(path: str, start: int, count: int):
    # a hair early, so rounding can never skip or double the first frame of a slice
    cmd = ["ffmpeg", "-v", "error", "-threads", "2"] + (["-ss", f"{(start - 0.05) / FPS:.5f}"] if start else []) + [
        "-i", path, "-frames:v", str(count), "-vf", f"fps={FPS},scale={W}:{H}:flags=area", "-pix_fmt", "rgb24", "-f", "rawvideo", "-"]
    p = subprocess.Popen(cmd, stdout=subprocess.PIPE)
    assert p.stdout
    n = W * H * 3
    while True:
        b = p.stdout.read(n)
        if len(b) < n:
            break
        yield np.frombuffer(b, np.uint8).reshape(H, W, 3).astype(np.float32) / 255
    if p.wait():
        raise SystemExit(f"ffmpeg could not read {path}")


def measure_slice(job: tuple[str, int, int, int]):
    path, start, count, warm = job
    by, bx = H // B, W // B
    keep = np.ones((by, bx), bool)
    keep[int(0.62 * by): int(0.8 * by)] = False          # caption band
    keep[0] = keep[-1] = False
    keep[:, 0] = keep[:, -1] = False
    X, Y = np.meshgrid((np.arange(bx) + 0.5) * B - W / 2, (np.arange(by) + 0.5) * B - H / 2)
    shifts = np.array([(dy, dx) for dy in range(-R, R + 1) for dx in range(-R, R + 1)], np.float32)
    prev = ph = None
    rows = []
    for f in frames(path, start, count):
        g = f @ np.array([0.2126, 0.7152, 0.0722], np.float32)
        hist = np.concatenate([np.histogram(f[..., c], 16, (0, 1))[0] for c in range(3)]) / (W * H)
        r = {"lum": float(g.mean())}
        if prev is not None and ph is not None:
            r["diff"] = float(np.abs(g - prev).mean())
            r["hist"] = float(np.abs(hist - ph).sum())
            r["change"] = float(np.abs(g - prev).reshape(by, B, bx, B).mean((1, 3))[keep].mean())
            pad = np.pad(prev, R, mode="edge")
            cost = np.empty((len(shifts), by, bx), np.float32)
            for i, (dy, dx) in enumerate(shifts.astype(int)):
                d = np.abs(g - pad[R + dy: R + dy + H, R + dx: R + dx + W]).reshape(by, B, bx, B).mean((1, 3))
                cost[i] = d + 0.0003 * (abs(dy) + abs(dx))
            v = -shifts[cost.argmin(0)]
            m = keep & (g.reshape(by, B, bx, B).std((1, 3)) > 0.03)
            if m.sum() > 12:
                A = np.stack([np.ones(m.sum()), X[m], Y[m]], 1)
                w = e = np.ones(m.sum())
                cx = cy = np.zeros(3)
                for _ in range(8):
                    cy = np.linalg.lstsq(A * w[:, None], v[m][:, 0] * w, rcond=None)[0]
                    cx = np.linalg.lstsq(A * w[:, None], v[m][:, 1] * w, rcond=None)[0]
                    e = np.hypot(v[m][:, 0] - A @ cy, v[m][:, 1] - A @ cx)
                    w = 1 / np.maximum(0.3, e) ** 0.5
                r["cam"] = float(np.hypot(cy[0], cx[0])) * 720 / W
                r["loc"] = float((e > 1.0).mean())
        rows.append(r)
        prev, ph = g, hist
    return rows[warm:]


def measure(path: str, seconds: float | None = None):
    out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=duration", "-of", "csv=p=0", path],
                         capture_output=True, text=True, check=True).stdout
    length = float(out.strip().split(",")[0])
    total = round(min(seconds or length, length) * FPS)
    k = max(1, min(4, (os.cpu_count() or 2) - 1, total // 300))
    edge = [round(i * total / k) for i in range(k + 1)]
    jobs = [(path, max(0, a - 1), b - max(0, a - 1), 1 if a else 0) for a, b in zip(edge, edge[1:])]
    if k == 1:
        return measure_slice(jobs[0])
    with ProcessPoolExecutor(k) as pool:
        rows = [r for part in pool.map(measure_slice, jobs) for r in part]
    if len(rows) != total:
        raise SystemExit(f"Read {len(rows)} of {total} frames: is the video {FPS} frames per second?")
    return rows


def summary(rows: list[dict[str, float]]):
    if len(rows) < 30:
        raise SystemExit("The video is shorter than one second: nothing to measure.")
    col = lambda k: np.array([r.get(k, 0.0) for r in rows])
    hist, diff, change = col("hist"), col("diff"), col("change")
    cut = [i for i in range(1, len(rows)) if hist[i] > 0.35 and diff[i] > 0.09 and hist[i] > 3 * np.median(hist[max(1, i - 6): i + 7])]
    cuts = [x for j, x in enumerate(cut) if j == 0 or x - cut[j - 1] > 5]
    ok = np.ones(len(rows), bool)
    ok[0] = False
    for x in cuts:
        ok[max(0, x - 1): x + 2] = False
    level = np.convolve(change * ok, np.ones(15) / 15, "same")      # half-second average of picture change
    still = level < 0.006
    spans, a = [], None
    for i, s in enumerate(list(still) + [False]):
        if s and a is None:
            a = i
        elif not s and a is not None:
            if i - a >= 30:
                spans.append((a, i - 1))
            a = None
    return {"frames": len(rows), "seconds": round(len(rows) / FPS, 2), "cuts": cuts,
            "still": round(100 * float(still.mean()), 1), "camera": round(100 * float((col("cam")[ok] > 1).mean()), 1),
            "separate": round(100 * float((col("loc")[ok] > 0.05).mean()), 1), "brightness": round(float(np.median(col("lum"))), 2),
            "still_spans": spans}


def main():
    ap = argparse.ArgumentParser(description="Motion check for a finished short")
    ap.add_argument("video")
    ap.add_argument("--seconds", type=float)
    ap.add_argument("--json")
    a = ap.parse_args()
    s = summary(measure(a.video, a.seconds))
    print(f"MOTION {s['seconds']} s: almost still {s['still']} % (target under {TARGETS['still']:.0f}), camera moving {s['camera']} % "
          f"(target over {TARGETS['camera']:.0f}), separate movement {s['separate']} % (target over {TARGETS['separate']:.0f}), "
          f"hard cuts {len(s['cuts'])}, brightness {s['brightness']}")
    for x, y in s["still_spans"]:
        print(f"  almost still for {(y - x + 1) / FPS:.1f} s at {x / FPS:.1f}-{y / FPS:.1f} s (frames {x}-{y})")
    bad = [k for k, over in (("still", s["still"] > TARGETS["still"]), ("camera", s["camera"] < TARGETS["camera"]),
                             ("separate", s["separate"] < TARGETS["separate"])) if over]
    print("PASS" if not bad else "LOOK AGAIN: " + ", ".join(bad))
    if a.json:
        with open(a.json, "w", encoding="utf-8") as f:
            json.dump(s, f, indent=1)
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
