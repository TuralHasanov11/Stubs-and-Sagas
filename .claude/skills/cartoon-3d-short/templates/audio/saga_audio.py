# TEMPLATE (Saga style): soundtrack made from code, taken from the Thor test. Copy it with dsp.py, instruments.py and
# sfx_gen.py to out/<name>/audio/, then change SRC, SEC (the music sections) and cues() (the sound effects).
# Standard mix: music -10 LU under the voice with a -3 dB speech duck, effects at their naive level -6 dB, voice gain only.
# Beat times come from beats.json (scripts/beats.mjs reads them out of the picture's own stage.ts), words from timing.ts.
from __future__ import annotations

import json
import math
import os
import re
import time
from collections.abc import Callable
from typing import Any

import instruments as I
import numpy as np
import scipy.ndimage as _ndimage
import scipy.signal as _signal
import sfx_gen as G
from dsp import (
    SR,
    Audio,
    bp,
    colored,
    convolve_st,
    dbg,
    fades,
    hp,
    integrated,
    lp,
    lra,
    make_ir,
    modal,
    momentary_max,
    ns,
    pan,
    place,
    read_wav,
    rng,
    st,
    true_peak,
    write_wav,
)
from numpy.random import Generator

# scipy ships without type information
ndimage: Any = _ndimage
signal: Any = _signal

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)                       # out/egypt
PROJ = os.path.dirname(os.path.dirname(ROOT))      # project root
SRC = os.path.join(PROJ, "src", "videos", "thor_test")
FPS = 30
TARGET_LUFS, CEIL_DBTP = -15.0, -1.2
SFX_DB, DUCK_DB, MUSIC_LU = -6.0, -3.0, -10.0
F = I.m2f

# ---- words and shots, read from the picture's own sources
_tim = open(os.path.join(SRC, "timing.ts"), encoding="utf-8").read()
assert "PLACEHOLDER" not in _tim, "timing.ts is still the placeholder: align the final voice first"
WORDS = [json.loads(m) for m in re.findall(r"^\s*(\{.*\}),?\s*$", _tim, re.M)]
VOICE_END = float(re.findall(r"VOICE_END = ([\d.]+)", _tim)[0])
B = json.load(open(os.path.join(HERE, "beats.json"), encoding="utf-8"))
TOTAL = B["total"]                                 # = stage.ts TOTAL
DUR = TOTAL / FPS
N = ns(DUR)
_norm = lambda w: re.sub(r"^'+|'+$", "", re.sub(r"[^a-z0-9']", "", w.lower()))


def T(phrase: str, nth: int = 1):
    """start time of the nth occurrence of a word sequence"""
    ws = [_norm(x) for x in phrase.split() if _norm(x)]
    seen = 0
    for i in range(len(WORDS) - len(ws) + 1):
        if all(_norm(WORDS[i + k]["w"]) == ws[k] for k in range(len(ws))):
            seen += 1
            if seen == nth:
                return float(WORDS[i]["s"])
    raise KeyError(phrase)


def TE(phrase: str, nth: int = 1):
    ws = [_norm(x) for x in phrase.split() if _norm(x)]
    seen = 0
    for i in range(len(WORDS) - len(ws) + 1):
        if all(_norm(WORDS[i + k]["w"]) == ws[k] for k in range(len(ws))):
            seen += 1
            if seen == nth:
                return float(WORDS[i + len(ws) - 1]["e"])
    raise KeyError(phrase)


def log(*a: object):
    print(f"[{time.strftime('%H:%M:%S')}]", *a, flush=True)


# =================================================================== score
BPM = 100.0
BEAT = 60.0 / BPM
CH = {"Dm": (50, [0, 3, 7]), "Em": (52, [0, 3, 7]), "F": (53, [0, 4, 7]), "G": (55, [0, 4, 7]), "C": (48, [0, 4, 7]),
      "Am": (57, [0, 3, 7]), "Bb": (46, [0, 4, 7]), "A": (45, [0, 4, 7]), "Gm": (55, [0, 3, 7]), "Eb": (51, [0, 4, 7])}
# sections: (name, start, end, style, progression (one chord per bar), level trim dB)
SEC = [
    ("giant", 0.0, B["cutDuel"], "dark", ["Dm", "A"], 0.0),
    ("charge", B["cutDuel"], B["land"], "saga", ["Dm", "Eb"], 1.0),
    ("standoff", B["land"], B["windup"], "dark", ["Dm", "A"], 0.0),
    ("throws", B["windup"], B["clash"], "saga", ["Dm", "Eb", "Gm", "A"], 1.0),
    ("after_clash", B["clash"], B["chase"], "sneak", ["Dm", "Eb"], -0.5),
    ("chase", B["chase"], B["crack"], "fury", [], 0.0),
    ("headless", B["crack"], B["crash"], "sneak", ["Gm", "A"], 0.0),
    ("gods", B["crash"], B["enter"], "bouncy", ["F", "C", "Dm", "C"], -0.5),
    ("baby", B["enter"], B["toss"], "box", ["F", "Bb"], -0.5),
    ("throwaway", B["toss"], DUR, "heroic", ["F"], 0.5),
]


def chord_notes(name: str, octave: int = 0):
    root, q = CH[name]
    return [root + 12 * octave + i for i in q]


def render_music():
    out = np.zeros((2, N))
    R = rng(7)
    rr = lambda: rng(int(R.integers(1 << 30)))
    hall = make_ir(1.8, 7, hf=0.6)
    lvl = np.zeros(N)
    for _name, a, b, style, prog, trim in SEC:
        lvl[ns(a): ns(b)] = trim
        bar = 4 * BEAT
        nb = max(1, int(round((b - a) / bar))) if prog else 0
        t0 = a
        if style in ("dark", "saga"):
            for k in range(nb + 1):
                c = prog[k % len(prog)]
                ta = t0 + k * bar
                if ta >= b - 0.3:
                    break
                d = min(bar + 0.6, b - ta + 0.4)
                place(out, I.pad([F(n) for n in chord_notes(c, -1)], d, 0.5, rr(), att=0.4, rel=0.6, warm=700), ta, 0.55)
                place(out, st(I.timpani(F(chord_notes(c)[0] - 12), 0.75, rr())), ta, 0.8)
                if style == "saga":
                    # war-horn call over the drone on bars 1 and 3
                    if k % 2 == 0:
                        place(out, st(I.brass(F(chord_notes(c)[0]), bar * 0.45, 0.7, rr(), kind="horn")), ta, 0.45)
                        place(out, st(I.brass(F(chord_notes(c)[2]), bar * 0.35, 0.65, rr(), kind="horn")), ta + 2 * BEAT, 0.4)
                    for j in range(4):
                        place(out, st(I.timpani(F(chord_notes(c)[0] - 12), 0.35 + 0.1 * (j == 0), rr(), dur=0.8)), ta + j * BEAT, 0.4)
                else:
                    place(out, st(I.pluck(F(chord_notes(c)[0] - 12), 0.6, rr(), dur=1.2, bright=0.3)), ta + 2 * BEAT, 0.6)
        elif style in ("bouncy", "sneak", "box", "heroic"):
            for k in range(nb + 1):
                c = prog[k % len(prog)]
                ta = t0 + k * bar
                if ta >= b - 0.05:
                    break
                notes = chord_notes(c)
                for j in range(8):
                    t = ta + j * BEAT / 2
                    if t >= b - 0.05:
                        break
                    if style == "sneak":
                        if j % 2 == 0:
                            place(out, pan(I.pluck(F(notes[0] - 12 + (7 if j == 4 else 0)), 0.55, rr(), dur=0.35, bright=0.25), -0.2), t, 0.9)
                        if j in (3, 7):
                            place(out, pan(I.pluck(F(notes[1] + 12), 0.35, rr(), dur=0.25, bright=0.5), 0.35), t, 0.6)
                    else:
                        arp = [notes[0], notes[1], notes[2], notes[1] + 12, notes[2], notes[1], notes[0] + 12, notes[2]]
                        if j % 2 == 0:
                            place(out, pan(I.pluck(F(notes[0] - 12), 0.6, rr(), dur=0.5, bright=0.3), -0.25), t, 0.75 if j % 4 == 0 else 0.5)
                        inst = I.musicbox if style == "box" else I.pluck
                        place(out, pan(inst(F(arp[j] + 12), 0.55, rr(), dur=0.6), 0.3 if j % 2 else -0.1), t, 0.45)
                if style in ("bouncy", "box") and k % 2 == 1:
                    mel = [notes[2] + 12, notes[1] + 12, notes[0] + 12, notes[1] + 12]
                    for j, m in enumerate(mel):
                        t = ta + j * BEAT
                        if t < b - 0.2:
                            place(out, pan(I.glock(F(m + 12), 0.45, rr(), dur=1.0), 0.15), t, 0.35)
                if style == "heroic":
                    place(out, st(I.brass(F(notes[0]), bar * 0.9, 0.8, rr(), kind="horn")), ta, 0.5)
                    place(out, st(I.timpani(F(notes[0] - 12), 0.8, rr())), ta, 0.7)
                    place(out, st(I.timpani(F(notes[0] - 12), 0.5, rr(), dur=0.8)), ta + 2 * BEAT, 0.5)
                if style == "box":
                    place(out, I.pad([F(n) for n in chord_notes(c)], bar + 0.4, 0.35, rr(), att=0.5, rel=0.6, warm=1200), ta, 0.25)
        elif style == "fury":
            for t, v in I.snare_roll(a + 0.05, b - 0.3, 0.3, 0.9, rr()):
                place(out, st(I.timpani(F(43), v * 0.5, rr(), dur=0.5)), t, 0.35)
            place(out, st(I.brass(F(43), 1.0, 0.9, rr(), kind="horn")), a + 0.02, 0.6)
            place(out, st(I.cymbal(0.7, rr())), b - 0.05, 0.4)
    place(out, st(I.cymbal(0.6, rng(3))), B["clash"], 0.45)   # hammer meets whetstone
    wet = convolve_st(out.mean(0), hall)[:, :N] * 0.18
    out = out + wet
    return out * dbg(lvl)[None, :]


# =================================================================== SFX
class Cue:
    def __init__(self, t: float, name: str, desc: str, gen: Callable[[], Audio], naive: float, kind: str = "event", p: float = 0.0):
        self.t, self.name, self.desc, self.gen, self.naive, self.kind, self.p = t, name, desc, gen, naive, kind, p
        self.applied = naive + (SFX_DB if kind == "event" else 0.0)


def mixl(*xs: Audio):
    """sum sounds of different lengths (each starts at 0), padded to the longest"""
    parts = [np.asarray(x, float) for x in xs]
    y = np.zeros(max(len(x) for x in parts))
    for x in parts: y[: len(x)] += x
    return y


def whinny(r: Generator, dur: float = 0.95, f0: float = 820):
    """horse whinny: a high voiced squeal with fast vibrato falling into a nasal flutter"""
    n = ns(dur)
    tv = np.arange(n) / SR
    u = tv / dur
    f = f0 * (1.0 + 0.25 * np.sin(np.pi * np.minimum(1, u * 2.2)) - 0.55 * u) * (1 + 0.06 * np.sin(2 * np.pi * 17 * tv))
    ph = np.cumsum(2 * np.pi * f / SR)
    x = np.asarray(sum(np.sin(k * ph) / k ** 1.2 for k in range(1, 7)))
    x = bp(x, 400, 4200) + 0.2 * bp(colored(n, r, 0), 1500, 5000)
    env = np.minimum(1, tv / 0.04) * (1 - u) ** 0.7 * (0.7 + 0.3 * np.sin(2 * np.pi * 11 * tv))
    return fades(x * env, 0.005, 0.08)


def snort(r: Generator):
    n = ns(0.45)
    tv = np.arange(n) / SR
    return fades(bp(colored(n, r, 0.6), 250, 1800) * np.exp(-tv / 0.12) * (0.6 + 0.4 * np.sin(2 * np.pi * 30 * tv)), 0.005, 0.05)


def hooves(dur: float, r: Generator, rate: float = 4.5, gallop: bool = False):
    n = ns(dur)
    x = np.zeros(n)
    t, k = 0.0, 0
    while t < dur - 0.1:
        c = modal(0.12, [(r.uniform(700, 900), 1.0, 0.015), (r.uniform(1500, 1900), 0.5, 0.008), (260, 0.4, 0.03)], r)
        i = ns(t)
        x[i:i + len(c)] += c[: n - i] * r.uniform(0.6, 1.0)
        step = 1.0 / rate
        t += step * (0.35 if gallop and k % 3 != 2 else 1.0) if gallop else step * r.uniform(0.9, 1.1)
        k += 1
    return x


def thud(r: Generator, f: float = 70, dur: float = 0.6):
    n = ns(dur)
    tv = np.arange(n) / SR
    return mixl(modal(dur, [(f, 1.0, 0.18), (f * 2.3, 0.4, 0.06)], r), lp(colored(n, r, 1.5), 500) * np.exp(-tv / 0.05) * 0.8)


def bonk(r: Generator, big: float = 1.0):
    x = G.hammer_hit(r, big)
    k = thud(r, 60, 0.8) * big
    n = max(len(x), len(k))
    y = np.zeros(n)
    y[: len(x)] += x
    y[: len(k)] += k
    return y


def thunder(r: Generator, dur: float = 2.4):
    n = ns(dur)
    tv = np.arange(n) / SR
    crack = hp(colored(n, r, 0), 1500) * np.exp(-tv / 0.03)
    rumble = lp(colored(n, r, 2), 220) * (np.minimum(1, tv / 0.05) * np.exp(-tv / 0.7)) * 3
    return fades(crack * 1.2 + rumble, 0.0, 0.2)


def shimmer(r: Generator, up: bool = True, notes: int = 6, f0: float = 84):
    x = np.zeros(ns(1.4))
    for k in range(notes):
        m = f0 + (k * 3 if up else -k * 3)
        g = I.glock(F(m), 0.5 - 0.04 * k, r, dur=1.0)
        i = ns(k * 0.05)
        x[i:i + len(g)] += g[: len(x) - i]
    return x


def growl(r: Generator, dur: float = 1.2, f0: float = 70):
    n = ns(dur)
    tv = np.arange(n) / SR
    am = 0.6 + 0.4 * np.sin(2 * np.pi * 22 * tv)
    x = lp(colored(n, r, 1.5), 500) * am + 0.6 * np.sin(np.cumsum(2 * np.pi * (f0 - 15 * tv / dur) / SR)) * am
    env = np.minimum(1, tv / 0.1) * np.exp(-np.maximum(0, tv - 0.7) * 5)
    return fades(x * env, 0.01, 0.1)


def horn_call(r: Generator):
    a = I.brass(F(50), 1.0, 0.85, r, kind="horn")
    b = I.brass(F(57), 1.3, 0.9, r, kind="horn")
    x = np.zeros(ns(2.5))
    x[: len(a)] += a[: len(x)]
    i = ns(0.9)
    x[i:i + len(b)] += b[: len(x) - i]
    return x


def heart_ding(r: Generator):
    return mixl(I.musicbox(F(88), 0.6, r, dur=1.0), np.pad(I.musicbox(F(93), 0.5, r, dur=1.0), (ns(0.12), 0)))


def stone_drop(r: Generator):
    return mixl(thud(r, 90, 0.5), 0.3 * G.rattle(0.4, r, 40, heavy=True))


def bed_day(dur: float, r: Generator):
    x = G.breeze(dur, r, 1.0, 0.15, 850)
    x = x + pan(G.bird_chirps(dur, r, 0.4, "sparrow") * 0.08, 0.5) + pan(G.bird_chirps(dur, r, 0.25, "sparrow") * 0.05, -0.6)
    return fades(x, 0.3, 0.4)


def bed_night(dur: float, r: Generator):
    return fades(G.breeze(dur, r, 0.8, 0.12, 600) + st(G.crickets(dur, r, 2) * 0.12), 0.3, 0.4)


def bed_wind(dur: float, r: Generator):
    return fades(G.breeze(dur, r, 1.5, 0.35, 700), 0.3, 0.4)


def steps_seq(make: Callable[[], Audio], n: int, gap: float, dur: float):
    """n copies of make(), one every gap seconds, laid into a buffer exactly dur seconds long."""
    out = np.zeros(ns(dur))
    for k in range(n):
        x = np.asarray(make(), float); i = ns(k * gap)
        m = min(len(x), len(out) - i)
        if m > 0: out[i:i + m] += x[:m]
    return out


def bed_room(dur: float, r: Generator):
    """quiet study interior: a soft room hum and a far breeze through the window"""
    return fades(G.breeze(dur, r, 0.5, 0.08, 500), 0.3, 0.4)


def fire_crackle(dur: float, r: Generator):
    return fades(G.rattle(dur, r, 9, heavy=False) * 0.6 + lp(colored(ns(dur), r, 1.5), 400) * 0.25, 0.2, 0.3)


def lid_rattle(dur: float, r: Generator):
    """the clay lid knocking on the jar's rim"""
    return steps_seq(lambda: thud(r, r.uniform(240, 300), 0.12) * 0.6, int(dur / 0.07), 0.07, dur)


def clay_knock(r: Generator, f: float = 260):
    return mixl(thud(r, f, 0.25), 0.4 * G.clink(r, f * 5.5, 0.1, 0.4))


def scrape(r: Generator, dur: float = 0.5):
    n = ns(dur)
    tv = np.arange(n) / SR
    return fades(bp(colored(n, r, 0.8), 500, 3000) * (0.5 + 0.5 * np.sin(np.pi * tv / dur)), 0.02, 0.08)


def squish(r: Generator):
    n = ns(0.35)
    tv = np.arange(n) / SR
    return fades(lp(colored(n, r, 1.0), 900) * np.exp(-tv / 0.08) + 0.3 * G.bubbles(0.35, r, 25)[:n], 0.005, 0.05)


def swarm_buzz(dur: float, r: Generator):
    """the plagues pour out: a chattering, buzzing cloud (no voices: Zeus took them)"""
    n = ns(dur)
    tv = np.arange(n) / SR
    x = np.asarray(sum(np.sin(np.cumsum(2 * np.pi * (r.uniform(140, 260) * (1 + 0.08 * np.sin(2 * np.pi * r.uniform(5, 11) * tv))) / SR)) for _ in range(6)))
    x = bp(np.sign(x) * np.abs(x) ** 0.5, 300, 3000) * 0.4 + 0.3 * bp(colored(n, r, 0.5), 800, 4000)
    env = np.minimum(1, tv / 0.3) * np.minimum(1, (dur - tv) / 0.6)
    return fades(x * env, 0.01, 0.2)


def quill(r: Generator, dur: float = 1.4):
    """quill scratching on paper: short bright bursts"""
    return steps_seq(lambda: hp(colored(ns(0.09), r, 0.2), 2500) * np.hanning(ns(0.09)), int(dur / 0.13), 0.13, dur)


def bed_rain(dur: float, r: Generator, level: float = 1.0):
    """steady rain: dense soft ticks plus a hissing wash"""
    n = ns(dur)
    x = bp(colored(n, r, 0.3), 1200, 9000) * 0.5 + G.rattle(dur, r, 140, heavy=False)[:n] * 0.25
    return fades(st(x) * level + G.breeze(dur, r, 1.2, 0.3, 700) * 0.6, 0.4, 0.5)


def bed_sea(dur: float, r: Generator):
    return fades(G.water_bed(dur, r, 1.0, 0.6), 0.4, 0.5)


def creak_wood(r: Generator, dur: float = 1.0):
    return G.creak(dur, r, 90, 140)


def dolphin_click(r: Generator):
    return steps_seq(lambda: hp(colored(ns(0.012), r, 0.0), 3000) * 3, 10, 0.03, 0.4)


def bleat(r: Generator):
    n = ns(0.7)
    tv = np.arange(n) / SR
    f = 330 * (1 + 0.08 * np.sin(2 * np.pi * 7 * tv))
    x = np.asarray(sum(np.sin(k * np.cumsum(2 * np.pi * f / SR)) / k for k in range(1, 6)))
    return fades(bp(x, 300, 3500) * (0.6 + 0.4 * np.sin(2 * np.pi * 14 * tv)) * np.minimum(1, tv / 0.05) * np.exp(-tv / 0.5), 0.01, 0.1)


def howl(r: Generator, dur: float = 1.4):
    n = ns(dur)
    tv = np.arange(n) / SR
    u = tv / dur
    f = 380 + 260 * np.sin(np.pi * np.minimum(1, u * 1.4))
    x = np.asarray(sum(np.sin(k * np.cumsum(2 * np.pi * f / SR)) / k ** 1.5 for k in range(1, 5)))
    return fades(bp(x, 250, 3000) * np.minimum(1, tv / 0.15) * (1 - u) ** 0.5, 0.02, 0.2)


def sneeze(r: Generator, pitch: float = 1.0):
    """cartoon sneeze: a hard burst of breath (tsch) over a short falling voiced 'oo'"""
    n = ns(0.75)
    tv = np.arange(n) / SR
    air = bp(colored(n, r, 0.2), 900, 7000) * np.minimum(1, tv / 0.008) * np.exp(-tv / 0.13)
    f = (210 - 110 * np.minimum(1, tv / 0.3)) * pitch
    v = np.asarray(sum(np.sin(k * np.cumsum(2 * np.pi * f / SR)) / k for k in range(1, 9)))
    v = bp(v, 200, 1500) * np.minimum(1, np.maximum(0, tv - 0.05) / 0.03) * np.exp(-np.maximum(0, tv - 0.12) / 0.09)
    return fades(air * 1.6 + 0.5 * v + lp(colored(n, r, 1.5), 300) * np.exp(-tv / 0.06), 0.002, 0.1)


def spit(r: Generator):
    """ptoo: lip pop, short hiss, tiny drops"""
    n = ns(0.5)
    tv = np.arange(n) / SR
    pop = np.sin(2 * np.pi * (320 - 500 * np.minimum(tv, 0.3)) * tv) * np.exp(-tv / 0.03)
    return mixl(pop * 1.2, bp(colored(n, r, 0.1), 1500, 8000) * np.exp(-tv / 0.07) * 0.9, G.bubbles(0.45, r, 30) * 0.5)


def hiss(r: Generator, dur: float = 0.9):
    n = ns(dur)
    tv = np.arange(n) / SR
    return fades(hp(colored(n, r, 0.0), 3500) * np.minimum(1, tv / 0.08) * (1 - tv / dur) ** 0.6 * (0.8 + 0.2 * np.sin(2 * np.pi * 9 * tv)), 0.01, 0.1)


def horn_blast(r: Generator):
    return I.brass(F(38), 0.9, 0.9, r, kind="horn")


def cues():
    C = []
    R = rng(2026)
    rr = lambda: rng(int(R.integers(1 << 30)))
    add = C.append
    for a, b, kind, lv, d in [(0, B["cutDuel"], "wind", -33, "evening on the heath"), (B["cutDuel"], B["crash"], "wind", -28, "storm wind"),
                              (B["crash"], DUR, "day", -33, "morning after")]:
        fn = {"day": bed_day, "wind": bed_wind}[kind]
        add(Cue(a, f"bed_{kind}", d, (lambda fn=fn, dd=b - a + 0.3, r=rr(): fn(dd, r)), lv, "bed"))
    add(Cue(0, "bed_fire", "fire bowls", lambda r=rr(): fire_crackle(B["crash"], r), -30, "bed"))
    E = lambda t, name, desc, g, naive, p=0.0: add(Cue(t, name, desc, g, naive, "event", p))
    two = lambda r, m1, m2, gap=0.22: mixl(I.pluck(F(m1), 0.5, r, dur=0.4), np.pad(I.pluck(F(m2), 0.5, r, dur=0.5), (ns(gap), 0)))
    breaks = lambda r, d=1.6: mixl(thud(r, 55, 1.0) * 1.3, G.rattle(d, r, 45, heavy=True) * np.linspace(1, 0, ns(d)) ** 1.5, stone_drop(r))
    for k, t in enumerate(B["knocks"]):
        E(t - 0.01, f"knock_{k}", "he knocks on his stone head", lambda r=rr(): mixl(stone_drop(r), clay_knock(r, 420)), -5, -0.1)
    E(B["roar"], "roar", "the giant roars his name", lambda r=rr(): growl(r, 1.3, 62), -3)
    E(B["cutDuel"], "thunder_in", "lightning opens the duel", lambda r=rr(): thunder(r, 2.2), -3)
    n = int((B["land"] - 0.52 - B["cutDuel"]) / 0.185)
    E(B["cutDuel"] + 0.05, "run", "Thor runs", lambda r=rr(): steps_seq(lambda: thud(r, 95, 0.2), n, 0.185, n * 0.185 + 0.2), -9, -0.3)
    E(B["cutDuel"] + 1.05, "thunder_far", "second strike, further off", lambda r=rr(): thunder(r, 1.8), -11, 0.4)
    E(B["land"] - 0.55, "leap", "the leap", lambda r=rr(): G.whoosh(0.6, r, 0.8, 300, 2200), -7)
    E(B["land"] - 0.01, "landing", "hammer into the ground, with thunder", lambda r=rr(): mixl(bonk(r, 1.2), thunder(r, 2.0), breaks(r, 0.9) * 0.6), 1)
    E(B["giantAnswers"] + 0.1, "answer", "the giant roars back", lambda r=rr(): growl(r, 1.1, 70), -4, 0.3)
    E(B["giantAnswers"] + 0.35, "thunder_back", "lightning behind the giant", lambda r=rr(): thunder(r, 1.6), -8, 0.3)
    E(B["windup"] - 0.35, "wind_up", "arm goes back", lambda r=rr(): G.creak(0.45, r, 70, 120), -13, -0.2)
    E(B["strike"] - 0.03, "throw_hammer", "the hammer leaves", lambda r=rr(): G.whoosh(0.75, r, 0.2, 400, 3600), -3, -0.1)
    E(B["giantWinds"], "heave_stone", "the whetstone goes up", lambda r=rr(): mixl(scrape(r, 0.6), growl(r, 0.6, 90) * 0.5), -9, 0.2)
    E(B["giantThrows"] - 0.02, "throw_stone", "the whetstone leaves", lambda r=rr(): mixl(G.whoosh(0.8, r, 0.2, 200, 1600), growl(r, 0.4, 95) * 0.5), -3, 0.2)
    dd = B["clash"] - B["giantThrows"] - 0.7
    E(B["giantThrows"] + 0.7, "spin", "both weapons spin through the air", lambda r=rr(): steps_seq(lambda: G.whoosh(0.24, r, 0.5, 300, 1500), int(dd / 0.2), 0.2, dd), -11)
    E(B["clash"] - 0.45, "suck", "air rushes in before the hit", lambda r=rr(): G.whoosh(0.45, r, 0.95, 500, 4000), -8)
    E(B["clash"], "clash", "hammer breaks the whetstone", lambda r=rr(): mixl(bonk(r, 1.5), G.clink(r, 900, 0.6, 1.0), breaks(r), thunder(r, 1.5) * 0.7), 3)
    E(B["chase"], "go_on", "the hammer flies on", lambda r=rr(): G.whoosh(B["crack"] - B["chase"], r, 0.92, 300, 3800), -5, -0.1)
    E(B["chase"] + 0.35, "uh_oh", "the giant understands", lambda r=rr(): two(r, 70, 64, 0.2), -8, 0.2)
    E(B["crack"], "crack", "the stone head breaks", lambda r=rr(): mixl(bonk(r, 1.6), breaks(r, 1.8) * 1.2), 3)
    E(B["pat"], "pat", "two hands look for a head", lambda r=rr(): steps_seq(lambda: thud(r, 170, 0.12), 5, 0.24, 1.3), -10, 0.2)
    E(B["shard"] - 0.4, "shard_fly", "a splinter flies", lambda r=rr(): G.whoosh(0.4, r, 0.9, 900, 5000), -9, 0.1)
    E(B["shard"], "shard_hit", "and sticks", lambda r=rr(): mixl(G.clink(r, 1500, 0.3, 1.0), thud(r, 120, 0.3), I.glock(F(91), 0.4, r, dur=0.9) * 0.6), -2, -0.1)
    E(B["topple"], "creak", "the giant tips over", lambda r=rr(): G.creak(0.6, r, 60, 150), -7, 0.1)
    E(B["crash"] - 0.02, "crash", "and lands", lambda r=rr(): mixl(thud(r, 38, 1.4) * 2.2, breaks(r, 1.2)), 3)
    for k, t in enumerate(B["heaves"]):
        E(t, f"heave_{k}", "the gods pull", lambda r=rr(), k=k: mixl(G.oof(r), np.pad(G.creak(0.35, r, 80 + 15 * k, 130), (ns(0.05), 0)) * 0.6), -7, 0.2 * (-1) ** k)
    E(B["slip"] + 0.24, "sit", "Odin sits down hard", lambda r=rr(): mixl(thud(r, 85, 0.4), I.pluck(F(52), 0.5, r, dur=0.5)), -5, -0.2)
    m = int((B["grip"] - 0.35 - B["enter"]) / 0.19)
    E(B["enter"], "bare_feet", "small bare feet", lambda r=rr(): steps_seq(lambda: thud(r, 260, 0.08), m, 0.19, m * 0.19 + 0.1), -13, -0.2)
    E(B["grip"], "grip", "one hand on the boot", lambda r=rr(): thud(r, 190, 0.15), -11)
    E(B["liftUp"], "lift", "up it goes", lambda r=rr(): shimmer(r, True, 6, 77), -6)
    E(B["toss"] - 0.02, "toss", "thrown away", lambda r=rr(): G.whoosh(0.9, r, 0.12, 300, 2600), -3, 0.1)
    E(B["thud"], "far_thud", "lands far away", lambda r=rr(): mixl(thud(r, 48, 0.9), G.rattle(0.5, r, 25, heavy=True) * 0.3), -3, 0.3)
    E(B["thud"] + 0.3, "ding", "he is pleased", lambda r=rr(): I.glock(F(89), 0.6, r, dur=0.7), -7)
    return C


def opening_cues(C: list[Cue]):
    """the opening shows a later story moment early, so that moment's effects are heard early too, cut off where it ends"""
    a, d = B.get("openFrom"), B.get("openLen")
    if a is None or d is None:
        return []
    early = lambda c: lambda: fades(np.asarray(c.gen(), float)[..., : ns(d - (c.t - a))], 0.0, 0.05)
    return [Cue(c.t - a, c.name + "_opening", c.desc + " (opening)", early(c), c.naive, c.kind, c.p)
            for c in C if c.kind == "event" and a <= c.t < a + d - 0.1]


def render_sfx(v_ref: float):
    C = cues()
    C += opening_cues(C)
    out = np.zeros((2, N))
    hall = make_ir(1.2, 11, hf=0.7)
    send = np.zeros((2, N))
    for c in C:
        x = np.asarray(c.gen(), float)
        s = st(x) if x.ndim == 1 and c.p == 0 else (pan(x, c.p) if x.ndim == 1 else x)
        if s.shape[1] < ns(0.45):
            s = np.pad(s, ((0, 0), (0, ns(0.45) - s.shape[1])))
        L = integrated(s) if c.kind == "bed" else momentary_max(s)
        g = dbg(v_ref + c.applied - L) if np.isfinite(L) else 0.0
        place(out, s * g, max(0.0, c.t))
        if c.kind == "event":
            place(send, s * g * 0.15, max(0.0, c.t))
        c.measured = L
    wet = convolve_st(send.mean(0), hall)[:, :N]
    return out + wet, C


# =================================================================== mix
def speech_spans(merge: float = 0.3):
    sp = []
    for w in WORDS:
        s, e = float(w["s"]), float(w["e"])
        if sp and s - sp[-1][1] < merge:
            sp[-1][1] = max(sp[-1][1], e)
        else:
            sp.append([s, e])
    return sp


def duck_curve(depth: float = DUCK_DB, pre: float = 0.08, post: float = 0.12):
    d = np.zeros(N)
    for s, e in speech_spans():
        d[max(0, ns(s - pre)): ns(e + post)] = depth
    return ndimage.uniform_filter1d(d, ns(0.25), mode="nearest")


def limiter(x: Audio, ceil_db: float = CEIL_DBTP, look: float = 0.003, rel: float = 0.08):
    ceil = dbg(ceil_db)
    up = signal.resample_poly(x, 4, 1, axis=1)
    pk = np.abs(up).max(0).reshape(-1, 4).max(1)[: x.shape[1]]
    need = np.minimum(1.0, ceil / np.maximum(pk, 1e-9))
    la = ns(look)
    need = ndimage.minimum_filter1d(need, 2 * la + 1, mode="nearest")
    g = np.empty_like(need)
    a = 1 - math.exp(-1 / (rel * SR))
    e = 1.0
    for i in range(len(need)):
        e = need[i] if need[i] < e else e + (need[i] - e) * a
        g[i] = e
    g = ndimage.uniform_filter1d(g, la, mode="nearest")
    g = np.minimum(g, need)
    return x * g[None, :], g


def main():
    t0 = time.time()
    v, sr = read_wav(os.path.join(ROOT, "voice", "voice.wav"))
    assert sr == SR
    vm = v[0] if v.shape[0] == 1 else v.mean(0)
    vv = np.zeros(N)
    vv[: min(N, len(vm))] = vm[:N]
    V = st(vv)
    v_ref = integrated(V)
    log(f"voice {v_ref:.2f} LUFS, {len(vm) / SR:.2f} s, timeline {DUR:.3f} s")
    m = render_music()
    m = m * dbg(duck_curve())[None, :]
    curve = np.zeros(N)
    for name, a, b, *_r, trim in SEC:
        seg = slice(ns(a), ns(b))
        Lm, Lv = integrated(m[:, seg]), integrated(V[:, seg])
        if not np.isfinite(Lv):
            Lv = v_ref
        curve[seg] = (Lv + MUSIC_LU - Lm) if np.isfinite(Lm) else 0.0
    curve = ndimage.uniform_filter1d(curve, ns(0.3), mode="nearest")
    m = m * dbg(curve)[None, :]
    end = ns(DUR - 0.25)
    m[:, end:] *= np.linspace(1, 0, N - end)[None, :]
    log("music done")
    s, C = render_sfx(v_ref)
    log("sfx done")
    mix0 = V + m + s
    G_ = TARGET_LUFS - integrated(mix0)
    y, g = mix0, np.ones(N)
    for _ in range(6):
        y, g = limiter(mix0 * dbg(G_))
        L = integrated(y)
        if abs(L - TARGET_LUFS) < 0.03:
            break
        G_ += TARGET_LUFS - L
    y = fades(y, 0.0, 0.05)
    write_wav(os.path.join(HERE, "mix.wav"), y)
    write_wav(os.path.join(HERE, "stem_voice.wav"), V * dbg(G_))
    write_wav(os.path.join(HERE, "stem_music.wav"), m * dbg(G_))
    write_wav(os.path.join(HERE, "stem_sfx.wav"), s * dbg(G_))
    I_, TP, LR = integrated(y), true_peak(y), lra(y)
    vI, mI, sI = integrated(V * dbg(G_)), integrated(m * dbg(G_)), integrated(s * dbg(G_))
    log(f"master {I_:.2f} LUFS, TP {TP:.2f} dBTP, LRA {LR:.1f}, gain {G_:+.2f} dB; voice {vI:.1f} music {mI:.1f} sfx {sI:.1f}; "
        f"max GR {-20 * np.log10(g.min()):.2f} dB; {N / SR:.3f} s")
    with open(os.path.join(HERE, "cues.md"), "w", encoding="utf-8") as f:
        w = lambda s_="": f.write(s_ + "\n")
        w("# Thor against Hrungnir (private test): sound cues")
        w()
        w(f"Length {DUR:.3f} s ({TOTAL} frames at 30 fps), 48 kHz stereo 24-bit. Master {I_:.1f} LUFS integrated, "
          f"true peak {TP:.1f} dBTP, LRA {LR:.1f} LU. Stems at mix gain: voice {vI:.1f}, music {mI:.1f}, sfx {sI:.1f} LUFS.")
        w(f"Standard mix: music {MUSIC_LU:+.0f} LU under the voice per section with a {DUCK_DB:+.0f} dB speech duck; "
          f"SFX events at naive level {SFX_DB:+.0f} dB; beds unreduced; voice gain only ({G_:+.2f} dB, same on every stem).")
        w()
        w("## Music map (original, D minor / dorian, 100 bpm)")
        for name, a, b, style, prog, trim in SEC:
            w(f"- {a:7.2f}-{b:7.2f} s  **{name}** ({style}) {' '.join(prog)} trim {trim:+.1f} dB")
        w()
        w("## SFX cues")
        w("| t (s) | frame | cue | kind | naive LU | applied LU | what |")
        w("|---|---|---|---|---|---|---|")
        for c in sorted(C, key=lambda c: c.t):
            w(f"| {c.t:.2f} | {round(c.t * FPS)} | {c.name} | {c.kind} | {c.naive:+.0f} | {c.applied:+.0f} | {c.desc} |")
    log(f"done in {time.time() - t0:.0f} s")


if __name__ == "__main__":
    main()
