// Timeline of the Egypt short. Every cut and camera key is anchored to a phrase of the narration (timing.ts =
// the script's words with their times in the final voice.wav), so the picture follows the voice exactly.
// Camera grammar from the bridge template: hard cuts on big reframes, smootherstep glides 18-40 f, every hold creeps
// (push-in 0.15-0.35 %/f, ~0.6 %/f on punch words), 4-5 deg rolls on emphasis, impact kicks that flip sign each frame.
import { SW, VOICE_END } from "./timing";
import { LightName } from "./lights";

export const FPS = 30;
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

// ---------------- word anchors ----------------
const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9']/g, "").replace(/^'+|'+$/g, "");
/** index of the first word of the n-th occurrence of a phrase in the script */
export const wordIx = (phrase: string, nth = 1) => {
  const p = phrase.split(/\s+/).map(norm).filter(Boolean);
  let seen = 0;
  for (let i = 0; i + p.length <= SW.length; i++) {
    if (p.every((w, k) => norm(SW[i + k].w) === w) && ++seen === nth) return i;
  }
  throw new Error(`story.ts: phrase not found in the narration: "${phrase}" #${nth}`);
};
/** start time (s) of a phrase, and its frame */
export const T = (phrase: string, nth = 1) => SW[wordIx(phrase, nth)].s;
export const F = (phrase: string, nth = 1) => Math.round(T(phrase, nth) * FPS);
/** end time of the last word of a phrase */
export const TE = (phrase: string, nth = 1) => { const i = wordIx(phrase, nth), n = phrase.split(/\s+/).filter((w) => norm(w)).length; return SW[i + n - 1].e; };

export const TOTAL = Math.ceil((VOICE_END + 1.0) * FPS);

// ---------------- sets (world origins, 2 km apart so no camera ever sees two of them) ----------------
export const SET = {
  nun: [0, 0, 0] as V3,           // the dark water before creation, surface y = 0; the mound's flat top is y = MOUND
  egypt: [2000, 0, 0] as V3,      // Giza: sand, three pyramids to the north (+z), a strip of green and the Nile
  heaven: [0, 0, 2000] as V3,     // a floor of cloud with a throne; at night the gambling table stands here
  wall: [2000, 0, 2000] as V3,    // the calendar wall: 15 x 24 = 360 day tiles, five more above them
};
export const MOUND = 1.5;
// ---------------- shots ----------------
export type ShotDef = { id: number; a: number; b: number; light: LightName; sunAz?: number; sunEl?: number };
/** shot starts: a cut lands 2 frames before its word (reactions lead the word by 0-3 f) */
const START: [number, LightName, string | null][] = [
  [1, "nun", null],
  [2, "nun", "And you began as"],
  [3, "nun", "At first"],
  [4, "nun", "Then a god named"],
  [5, "nun", "But he had nowhere"],
  [6, "nun", "So a mound rose"],
  [7, "day", "The tips of"],
  [8, "nun", "Atum was completely"],
  [9, "nun", "So he sneezed out"],
  [10, "nun", "Then he spat"],
  [11, "nun", "The kids promptly"],
  [12, "nun", "So Atum took out"],
  [13, "nun", "and sent it to"],
  [14, "nun", "Luckily"],
  [15, "nun", "Unluckily"],
  [16, "nun", "The old eye"],
  [17, "nun", "So he turned it"],
  [18, "nun", "and wore it on"],
  [19, "nun", "Then Atum cried"],
  [20, "nun", "Nobody is sure"],
  [21, "nun", "But his tears"],
  [22, "day", "Shu and Tefnut had"],
  [23, "day", "Geb the earth"],
  [24, "day", "and Nut the sky"],
  [25, "day", "They loved each"],
  [26, "day", "there was no room"],
  [27, "day", "So their father"],
  [28, "day", "and held up"],
  [29, "day", "But Nut was"],
  [30, "day", "and the sun god"],
  [31, "day", "He cursed her"],
  [32, "day", "she could not give"],
  [33, "day", "Back then"],
  [34, "night", "So Thoth"],
  [35, "night", "He gambled with"],
  [36, "night", "He won a little"],
  [37, "night", "until he had five"],
  [38, "day", "Those days"],
  [39, "day", "So the curse"],
  [40, "day", "Nut had one baby"],
  [41, "day", "Osiris"],
  [42, "day", "And that's why"],
  [43, "night", "Because the Moon"],
];
export const SHOTS: ShotDef[] = START.map(([id, light, ph], i) => {
  const a = ph ? Math.max(0, F(ph) - 2) : 0;
  const next = START[i + 1];
  const b = next ? Math.max(0, F(next[2]!) - 2) : TOTAL;
  return { id, a, b, light };
});
for (const i of [29, 30, 31, 39, 40, 41]) { SHOTS[i - 1].sunAz = 120; SHOTS[i - 1].sunEl = 42; }
for (const i of [32, 33, 38]) { SHOTS[i - 1].sunAz = 130; SHOTS[i - 1].sunEl = 40; }
SHOTS[41].sunAz = 140; SHOTS[41].sunEl = 34;
/** crossfades at time / place changes, a white flash after the hook */
export const XFADE: Record<number, number> = { 7: 10, 8: 10, 22: 14, 29: 10, 34: 12, 38: 10, 42: 10, 43: 10 };
export const FLASH_AT = SHOTS[2].a;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mixC = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mixC(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
/** push-in factor since f0 (subject grows ~rate per frame; punch raises it with 8 f soft edges for n frames) */
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
/** a framing relative to a set origin, pushing in from frame f0 */
const fr = (o: V3, pos: V3, look: V3, f0: number, rate = 0.0025, rest: Partial<Cam> = {}, punch = 0, n = 35) =>
  (f: number) => dolly(add(o, pos), add(o, look), pushK(f, f0, rate, punch, n), rest);
const S = (i: number) => SHOTS[i - 1].a;
const { nun: NU, egypt: EG, heaven: HV, wall: CW } = SET;

/** first frame of a baby's name in shot 41 */
export const BABIES = ["Osiris", "Horus the Elder", "Set", "Isis", "Nephthys"] as const;
export const BABY_X = [2.0, 1.0, 0, -1.0, -2.0];
const M = MOUND;
// Aim rule (vertical 9:16, captions at 64-76 % of the height): look ~0.3 m below the eyes so faces sit in the upper
// middle. Cameras look +z, so +x is screen LEFT.
const CAMS: Record<number, Key[]> = {
  // 1 hook: Atum on his mound in the dark, about to sneeze; punch on "sneeze"
  1: [{ f: 0, s: fr(NU, [0.5, M + 2.0, -4.6], [-0.1, M + 1.62, 0], 0, 0.0022, { fov: 44, roll: 0.02 }) },
    { f: F("a sneeze") - 10, dur: 14, s: fr(NU, [0.05, M + 1.95, -4.3], [-0.38, M + 1.62, 0], F("a sneeze") - 10, 0.002, { fov: 44, roll: -0.05 }, 0.006, 25) }],
  // 2 a teardrop lands between his feet and blinks at us
  2: [{ f: S(2), s: fr(NU, [0.1, M + 0.85, -4.3], [0, M + 0.34, -1.2], S(2), 0.003, { fov: 40 }, 0.007, 30) }],
  // 3 only dark, endless water
  3: [{ f: S(3), s: fr(NU, [60, 1.7, -10], [60, 1.1, 6], S(3), 0.002, { fov: 48 }) }],
  // 4 Atum bursts out of the water; "impressive": he agrees
  4: [{ f: S(4), s: fr(NU, [60.5, 1.7, -6.2], [60, 0.75, 0], S(4), 0.0025, { fov: 44 }) },
    { f: F("Which is impressive") - 4, dur: 16, s: fr(NU, [59.8, 1.35, -4.0], [60, 0.68, 0], F("Which is impressive") - 4, 0.0025, { fov: 42, roll: 0.045 }) }],
  // 5 nowhere to stand: treading water
  5: [{ f: S(5), s: fr(NU, [59.7, 1.2, -4.4], [60, 0.3, 0], S(5), 0.0028, { fov: 42, roll: -0.03 }) }],
  // 6 the mound lifts him out
  6: [{ f: S(6), s: fr(NU, [2.6, 1.9, -12.5], [0, 1.5, 0], S(6), 0.0025, { fov: 44 }, 0.005, 30) }],
  // 7 Giza: up the great pyramid to its golden tip
  7: [{ f: S(7), s: fr(EG, [5.0, 1.9, -20], [1.6, 6.2, 20], S(7), 0.0012, { fov: 50 }) },
    { f: F("the pyramids") - 4, dur: 30, s: fr(EG, [5.0, 3.4, -14], [0.6, 12.6, 34], F("the pyramids") - 4, 0.0018, { fov: 40, roll: -0.03 }) }],
  // 8 alone: tiny on the mound
  8: [{ f: S(8), s: (f: number) => { const k = Math.exp((f - S(8)) * 0.0028); return { pos: [4.0 * k, 4.4 * k, -15 * k] as V3, look: [0, 1.7, 0] as V3, fov: 44, roll: 0 }; } }],
  // 9 the sneeze that made Shu
  9: [{ f: S(9), s: fr(NU, [0.1, M + 1.8, -5.9], [0, M + 1.25, 0], S(9), 0.002, { fov: 46 }) },
    { f: F("Shu the air") - 4, dur: 14, s: fr(NU, [-0.5, M + 1.45, -4.0], [-0.55, M + 0.98, 0], F("Shu the air") - 4, 0.0025, { fov: 42, roll: 0.035 }) }],
  // 10 the spit that made Tefnut
  10: [{ f: S(10), s: fr(NU, [-0.1, M + 1.8, -5.9], [0, M + 1.25, 0], S(10), 0.002, { fov: 46 }) },
    { f: F("Tefnut the moisture") - 4, dur: 14, s: fr(NU, [0.5, M + 1.45, -4.0], [0.55, M + 0.98, 0], F("Tefnut the moisture") - 4, 0.0025, { fov: 42, roll: -0.035 }) }],
  // 11 two small gods adrift in the dark
  11: [{ f: S(11), s: fr(NU, [60, 2.0, -7.6], [60, 0.55, 0], S(11), -0.0018, { fov: 44, roll: 0.02 }) }],
  // 12 Atum takes his eye out
  12: [{ f: S(12), s: fr(NU, [-0.2, M + 1.95, -3.9], [-0.18, M + 1.55, 0], S(12), 0.0028, { fov: 42, roll: 0.03 }, 0.006, 25) }],
  // 13 the eye marches over the water with a lantern
  13: [{ f: S(13), s: (f: number) => { const x = 61.4 - 0.026 * (f - S(13)); return { pos: [x - 0.7, 1.5, -5.2] as V3, look: [x - 0.35, 0.72, 0] as V3, fov: 42, roll: 0 }; } }],
  // 14 luckily: both kids home
  14: [{ f: S(14), s: fr(NU, [0.2, M + 1.4, -5.9], [0, M + 0.7, 0], S(14), 0.0026, { fov: 44 }) }],
  // 15 unluckily: he already has a new one
  15: [{ f: S(15), s: fr(NU, [0.4, M + 1.7, -5.6], [0.1, M + 1.2, 0.3], S(15), 0.0022, { fov: 44 }) },
    { f: F("a new one") - 6, dur: 14, s: fr(NU, [0.05, M + 1.95, -5.2], [0.02, M + 1.4, 1.0], F("a new one") - 6, 0.0025, { fov: 40, roll: 0.045 }) }],
  // 16 the old eye is furious
  16: [{ f: S(16), s: fr(NU, [0.15, M + 0.95, -3.6], [0, M + 0.62, 0], S(16), 0.004, { fov: 42, roll: -0.05 }, 0.008, 30) }],
  // 17 it becomes a cobra
  17: [{ f: S(17), s: fr(NU, [0.2, M + 1.3, -4.6], [0, M + 0.72, 0], S(17), 0.003, { fov: 42 }) }],
  // 18 worn on his forehead
  18: [{ f: S(18), s: fr(NU, [0.1, M + 2.15, -3.5], [0, M + 1.78, 0], S(18), 0.003, { fov: 42, roll: 0.03 }) }],
  // 19 Atum cries
  19: [{ f: S(19), s: fr(NU, [-0.3, M + 2.05, -3.8], [0, M + 1.6, 0], S(19), 0.0032, { fov: 42, roll: -0.03 }, 0.006, 25) }],
  // 20 nobody is sure why: the kids shrug
  20: [{ f: S(20), s: fr(NU, [0, M + 1.3, -4.4], [0, M + 0.85, 0], S(20), 0.0026, { fov: 47 }) }],
  // 21 tears land and stand up as people
  21: [{ f: S(21), s: fr(NU, [0.4, M + 2.6, -7.4], [0, M + 1.05, 0.6], S(21), 0.0024, { fov: 44 }) }],
  // 22 daylight: the family portrait
  22: [{ f: S(22), s: fr(EG, [0.2, 1.7, -6.2], [0, 0.98, 0], S(22), 0.0026, { fov: 44 }) }],
  // 23 Geb, 24 Nut
  23: [{ f: S(23), s: fr(EG, [0.3, 1.75, -3.9], [0, 1.42, 0], S(23), 0.0032, { fov: 44, roll: 0.035 }) }],
  24: [{ f: S(24), s: fr(EG, [-0.3, 1.55, -3.9], [0, 1.28, 0], S(24), 0.0032, { fov: 44, roll: -0.035 }) }],
  // 25 in love
  25: [{ f: S(25), s: fr(EG, [0, 1.7, -4.6], [0, 1.3, 0], S(25), 0.0028, { fov: 42 }) }],
  // 26 no room: a human squashed in the middle
  26: [{ f: S(26), s: fr(EG, [0, 1.5, -4.4], [0, 1.18, 0], S(26), 0.003, { fov: 42, roll: 0.045 }, 0.007, 25) }],
  // 27-28 Shu pushes the sky up
  27: [{ f: S(27), s: fr(EG, [0.8, 1.5, -10.2], [0, 0.75, 0], S(27), 0.0016, { fov: 44 }) }],
  28: [{ f: S(28), s: fr(EG, [-0.4, 1.3, -11.2], [0, 0.95, 0], S(28), 0.0018, { fov: 46 }, 0.005, 30) }],
  // 29 Nut is pregnant
  29: [{ f: S(29), s: fr(HV, [0.4, 1.5, -4.3], [0, 1.12, 0], S(29), 0.0028, { fov: 42 }) }],
  // 30 the sun god is not happy
  30: [{ f: S(30), s: fr(HV, [-0.2, 1.7, -4.0], [0, 1.62, 0], S(30), 0.0034, { fov: 44, roll: -0.04 }) }],
  // 31 the curse
  31: [{ f: S(31), s: fr(HV, [0, 1.75, -6.0], [0, 1.3, 0], S(31), 0.0028, { fov: 46, roll: 0.03 }, 0.007, 25) }],
  // 32 every day of the year crossed out
  32: [{ f: S(32), s: fr(CW, [0.5, 1.9, -7.0], [0, 1.75, 1], S(32), 0.0018, { fov: 48 }) }],
  // 33 the whole year
  33: [{ f: S(33), s: fr(CW, [-1.6, 4.0, -9.6], [0, 4.0, 3], S(33), 0.0016, { fov: 48, roll: -0.02 }) }],
  // 34 Thoth, god of wisdom
  34: [{ f: S(34), s: fr(HV, [0.3, 1.7, -4.4], [-0.05, 1.32, 0], S(34), 0.0026, { fov: 42 }) },
    { f: F("a loophole") - 6, dur: 16, s: fr(HV, [0.1, 1.6, -3.3], [-0.1, 1.36, 0], F("a loophole") - 6, 0.0025, { fov: 42, roll: 0.045 }) }],
  // 35 the game
  35: [{ f: S(35), s: fr(HV, [0.5, 2.3, -5.0], [0, 1.08, 2.0], S(35), 0.0024, { fov: 46 }) }],
  // 36 the Moon loses light, round after round
  36: [{ f: S(36), s: fr(HV, [-0.2, 1.9, -4.0], [-0.1, 1.2, 2.0], S(36), 0.0022, { fov: 46 }) },
    { f: F("again and again") - 6, dur: 18, s: fr(HV, [-1.0, 1.75, -2.4], [-0.84, 1.36, 2.0], F("again and again") - 6, 0.0025, { fov: 44, roll: -0.03 }) }],
  // 37 five extra days
  37: [{ f: S(37), s: fr(HV, [0.9, 1.7, -2.9], [0.78, 1.5, 2.0], S(37), 0.0028, { fov: 46, roll: 0.03 }) }],
  // 38 five new tiles above the calendar
  38: [{ f: S(38), s: fr(CW, [0.2, 6.6, -7.8], [0, 7.0, 3], S(38), 0.002, { fov: 52 }) }],
  // 39 the curse does not count
  39: [{ f: S(39), s: fr(HV, [0, 1.75, -5.4], [0, 1.4, 0], S(39), 0.003, { fov: 46, roll: -0.04 }, 0.006, 25) }],
  // 40 Nut, delighted
  40: [{ f: S(40), s: fr(HV, [-0.3, 1.5, -4.0], [0, 1.15, 0], S(40), 0.003, { fov: 42, roll: 0.025 }) }],
  // 41 the five, one name at a time
  41: BABIES.map((n, i) => ({ f: i ? F(n) - 5 : S(41), dur: 9, s: fr(HV, [BABY_X[i] + 0.1, 1.05, -2.9], [BABY_X[i], 0.74, 0], i ? F(n) - 5 : S(41), 0.003, { fov: 42, roll: i % 2 ? 0.03 : -0.03 }) })),
  // 42 three hundred and sixty-five
  42: [{ f: S(42), s: fr(CW, [0.4, 1.7, -8.8], [0, 1.35, 0], S(42), 0.0018, { fov: 44 }) },
    { f: F("sixty-five days") - 8, dur: 24, s: fr(CW, [0.4, 5.0, -8.4], [0, 6.4, 3], F("sixty-five days") - 8, 0.002, { fov: 46, roll: 0.025 }) }],
  // 43 the last slice of Moon pushes one more piece
  43: [{ f: S(43), s: fr(HV, [0.2, 2.0, -4.4], [0, 1.15, 2.0], S(43), 0.0022, { fov: 46 }) },
    { f: F("stop gambling") - 6, dur: 20, s: fr(HV, [-1.0, 1.75, -2.2], [-0.86, 1.4, 2.0], F("stop gambling") - 6, 0.0022, { fov: 44, roll: -0.035 }) }],
};

// ---------------- impact kicks: flip sign every frame, decay over 7 f ----------------
const KICK_PH: [string, number, number][] = [
  ["a sneeze", 1, 1.0], ["Atum created", 1, 0.8], ["a mound", 1, 0.8], ["sneezed out", 1, 1.0], ["spat out", 1, 0.7], ["was furious", 1, 0.8], ["a cobra", 1, 0.7],
  ["pushed them", 1, 0.8], ["cursed her", 1, 1.0], ["give birth on", 1, 0.5], ["count", 1, 0.5],
];
const KICKS: [number, number][] = KICK_PH.map(([w, n, g]) => [T(w, n), g]);
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f), a = kickAt(f / FPS);
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};

// ---------------- lens: depth of field per beat ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
const at = (o: V3, p: V3) => () => add(o, p);
const HY = M + 1.8;
export const DOF: Dof[] = [
  { f: 0, cInf: 9, focus: at(NU, [0, HY, 0]) }, { f: S(2), cInf: 13, focus: at(NU, [0, M + 0.4, -1.2]) }, { f: S(3), cInf: 0 },
  { f: S(4), cInf: 7, focus: at(NU, [60, 1, 0]) }, { f: S(5), cInf: 10, focus: at(NU, [60, 0.6, 0]) }, { f: S(6), cInf: 0 }, { f: S(9), cInf: 6, focus: at(NU, [0, HY, 0]) },
  { f: S(11), cInf: 0 }, { f: S(12), cInf: 12, focus: at(NU, [0, HY, 0]) }, { f: S(13), cInf: 9, focus: (f) => [61.4 - 0.026 * (f - S(13)), 0.8, 0] },
  { f: S(14), cInf: 8, focus: at(NU, [0, M + 0.8, 0]) }, { f: S(15), cInf: 5, focus: at(NU, [0, M + 1.2, 0.4]) }, { f: F("a new one") - 6, dur: 14, cInf: 11, focus: at(NU, [-0.6, HY, 1.0]) },
  { f: S(16), cInf: 13, focus: at(NU, [0, M + 0.8, 0]) }, { f: S(17), cInf: 9, focus: at(NU, [0, M + 0.8, 0]) }, { f: S(18), cInf: 13, focus: at(NU, [0, HY, 0]) },
  { f: S(20), cInf: 11, focus: at(NU, [0, M + 0.9, 0]) }, { f: S(21), cInf: 0 }, { f: S(22), cInf: 6, focus: at(EG, [0, 1.2, 0]) },
  { f: S(23), cInf: 13, focus: at(EG, [0, 1.4, 0]) }, { f: S(27), cInf: 0 }, { f: S(29), cInf: 11, focus: at(HV, [0, 1.3, 0]) },
  { f: S(31), cInf: 5, focus: at(HV, [0, 1.4, 0]) }, { f: S(32), cInf: 0 }, { f: S(34), cInf: 12, focus: at(HV, [0, 1.4, 0]) },
  { f: S(35), cInf: 6, focus: at(HV, [0, 1.4, 2.0]) }, { f: S(37), cInf: 9, focus: at(HV, [0.6, 1.5, 2.0]) }, { f: S(38), cInf: 0 },
  { f: S(39), cInf: 10, focus: at(HV, [0, 1.5, 0]) }, { f: S(41), cInf: 13, focus: at(HV, [0, 0.8, 0]) }, { f: S(42), cInf: 0 }, { f: S(43), cInf: 8, focus: at(HV, [0, 1.4, 2.0]) },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
