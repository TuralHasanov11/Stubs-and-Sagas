"""Sound for the "Like and Subscribe" outro: narrator line + own synthesized SFX and fanfare (numpy/scipy only).

Usage: py -3.12 outro_audio.py <out.wav>      (reads voice.wav next to this file; times match Outro.tsx)
"""
from __future__ import annotations

import sys
from collections.abc import Sequence
from pathlib import Path

import numpy as np
from scipy import signal
from scipy.ndimage import maximum_filter1d, uniform_filter1d

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "audio"))
sys.dont_write_bytecode = True
from dsp import Audio, SR, convolve_st, dbg, fades, hp, integrated, lp, make_ir, momentary_max, norm_to, ns, pan, place, read_wav, rng, tt, true_peak, write_wav  # noqa: E402
import instruments as I  # noqa: E402
import sfx_gen as S  # noqa: E402

FPS, FRAMES = 30, 132
LIKE, SUB, NAME, VOICE = 25 / FPS, 43 / FPS, 86 / FPS, 0.70
N = ns(FRAMES / FPS)
r = rng(11)
voice, sfx, music = (np.zeros((2, N)) for _ in range(3))


def fx(x: Audio, t: float, lufs: float, p: float = 0.0):
    x = pan(x, p) if np.ndim(x) == 1 else x
    place(sfx, norm_to(np.pad(x, ((0, 0), (0, max(0, ns(0.45) - x.shape[1])))), lufs), t)


def zap():
    """lightning: bright crackle, then a short rolling thump"""
    t = tt(1.1)
    nz = r.standard_normal(len(t))
    crack = hp(nz, 1500) * np.exp(-t / 0.05) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 55 * t + 6 * np.sin(40 * t))))
    return fades(crack + 2.2 * lp(nz, 220, 2) * np.exp(-t / 0.3), 0.0005, 0.2)


# voice
v, sr = read_wav(str(HERE / "voice.wav"))
assert sr == SR
place(voice, norm_to(v[:1], -14.5), VOICE)

# effects: entrance, hammer flight + hit, bolt flight + strike, bell, cheer
fx(S.whoosh(0.5, r, 0.12), 0.0, -24)
for i in range(4):
    fx(S.push_thump(r), 0.10 + i * 0.066, -29, -0.6 + 0.4 * i)
fx(S.whoosh(0.4, r, 0.24, 500, 2600), LIKE - 0.27, -23, -0.3)
fx(S.hammer_hit(r, 1.0), LIKE, -17, -0.2)
fx(S.whoosh(0.4, r, 0.24, 900, 4200), SUB - 0.27, -23, 0.3)
fx(zap(), SUB, -17.5, 0.1)
for k, t in enumerate((0.10, 0.27, 0.44)):
    fx(I.glock(2093.0, 0.8 - 0.15 * k, r, 1.2), SUB + t, -25 - 2 * k, 0.1)
for k in range(9):
    fx(S.hurrah(r, r.uniform(120, 210), r.uniform(0.95, 1.12)), 3.42 + r.uniform(0, 0.18), -29, r.uniform(-0.8, 0.8))


# fanfare in C major: pick-up, a chord on each button, the final chord on the channel name
def chord(notes: Sequence[int], t: float, dur: float, vel: float, kind: str = "stab"):
    for k, m in enumerate(notes):
        place(music, pan(I.brass(I.m2f(m), dur, vel, r, kind), -0.5 + k / max(1, len(notes) - 1)), t, 0.22)


for k, m in enumerate((67, 72, 76)):
    chord([m - 12, m], 0.05 + k * 0.13, 0.11, 0.6)
chord([48, 60, 64, 67], LIKE, 0.30, 0.8)
chord([53, 60, 65, 69], SUB, 0.42, 0.85)
for k, m in enumerate((67, 69, 71)):
    chord([m - 12, m], 2.06 + k * 0.265, 0.2, 0.6)
chord([36, 48, 60, 64, 67, 72], NAME, 1.15, 0.85, "horn")
for t, m in ((0.05, 43), (LIKE, 36), (SUB, 41), (NAME, 36)):
    place(music, I.timpani(I.m2f(m + 12), 0.8, r), t, 0.5)
for t, vel in I.snare_roll(2.0, NAME, 0.15, 0.5, r):
    place(music, I.snare(vel, r, buzz=True), t, 0.25)
place(music, I.cymbal(0.6, r, 1.5), NAME, 0.35)
for k, m in enumerate((84, 88, 91, 96)):
    place(music, I.glock(I.m2f(m), 0.6, r), NAME + 0.06 + k * 0.1, 0.3)
music = norm_to(music, -22, "integrated")

# duck the music under the voice, light shared room, level, peak limit
a = np.exp(-1 / (0.06 * SR))
env = np.asarray(signal.lfilter([1 - a], [1, -a], np.abs(voice[0])))
music *= 1 - 0.5 * np.clip(env / 0.06, 0, 1)
mix = voice + sfx + music + convolve_st(sfx + 0.8 * music, make_ir(0.8, 5)) * dbg(-20)
mix *= dbg(-15 - integrated(mix))
for _ in range(4):
    if true_peak(mix) < -1:
        break
    g = np.minimum(1, dbg(-2) / np.maximum(maximum_filter1d(np.abs(mix).max(0), ns(0.006)), 1e-9))
    mix *= uniform_filter1d(g, ns(0.003))
mix = np.stack([fades(c, 0.002, 0.12) for c in mix])
write_wav(sys.argv[1], mix)
print(f"{mix.shape[1] / SR:.3f} s, {integrated(mix):.1f} LUFS, true peak {true_peak(mix):.1f} dB, "
      f"voice max {momentary_max(voice):.1f}, sfx {momentary_max(sfx):.1f}, music {momentary_max(music):.1f}")
