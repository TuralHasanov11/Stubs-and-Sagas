// Timeline of the Prometheus short. Every cut and camera key is anchored to a phrase of the narration (timing.ts =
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

// ---------------- sets (world origins) ----------------
export const SET = {
  valley: [0, 0, 0] as V3,
  meadow: [-34, 0, 0] as V3,
  camp: [28, 0, -2] as V3,
  forge: [90, 0.4, 0] as V3, // floor top
  feast: [-90, 0.5, 0] as V3, // floor top
  crag: [0, 40, -160] as V3, // ledge top
  house: [-30, 0, 60] as V3,
};
/** where Prometheus stands on the crag (back to the rock face) */
export const CHAINED: V3 = [0, 40, -159.35];

// ---------------- shots ----------------
export type ShotDef = { id: number; a: number; b: number; light: LightName; sunAz?: number; sunEl?: number; moon?: V3 };
/** shot starts: a cut lands 2 frames before its word (reactions lead the word by 0-3 f) */
const START: [number, LightName, string | null, number?][] = [
  [1, "golden", null],
  [2, "golden", "Every single day"],
  [3, "day", "Prometheus, whose name"],
  [4, "day", "took earth"],
  [5, "day", "and shaped"],
  [6, "day", "He made them"],
  [7, "day", "His brother"],
  [8, "day", "had one job"],
  [9, "day", "Claws for some"],
  [10, "day", "Then he got"],
  [11, "day", "Naked"],
  [12, "day", "Luckily"],
  [13, "day", "He stole fire"],
  [14, "day", "Then came a feast"],
  [15, "day", "In one pile"],
  [16, "day", "In the other"],
  [17, "day", "Zeus picked"],
  [18, "day", "That's why"],
  [19, "day", "Zeus was furious"],
  [20, "golden", "and took fire"],
  [21, "night", "So Prometheus stole"],
  [22, "day", "This time"],
  [23, "day", "Every day, an eagle"],
  [24, "night", "Every night"],
  [25, "day", "Until Heracles"],
  [26, "day", "But Zeus had"],
  [27, "day", "Prometheus had warned"],
  [28, "day", "Epimetheus accepted"],
  [29, "day", "Afterthought. Again"],
];
export const SHOTS: ShotDef[] = START.map(([id, light, ph], i) => {
  const a = ph ? Math.max(0, F(ph) - 2) : 0;
  const next = START[i + 1];
  const b = next ? Math.max(0, F(next[2]!) - 2) : TOTAL;
  return { id, a, b, light };
});
// per-shot sun tweaks: the crag hook is backlit (golden default), the forge is lit from the open front
SHOTS[12].sunAz = 150; SHOTS[12].sunEl = 40;
SHOTS[19].sunAz = 110; SHOTS[19].sunEl = 14;
SHOTS[20].moon = [0.45, 0.42, 0.8];
SHOTS[23].moon = [-0.35, 0.5, 0.8];
for (const i of [26, 27, 28]) { SHOTS[i].sunAz = 140; SHOTS[i].sunEl = 40; }
/** crossfades at time / place changes, a white flash after the hook */
export const XFADE: Record<number, number> = { 20: 8, 21: 8, 22: 8, 24: 10, 25: 10, 26: 8 };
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
const { valley: VA, meadow: ME, camp: CA, forge: FO, feast: FE, crag: CR, house: HO } = SET;
const C0: V3 = [0, 0, 0.65]; // crag: Prometheus relative to the ledge origin (0, 40, -160) + this

const CAMS: Record<number, Key[]> = {
  // 1 hook: low wide of the chained Titan against the low sun, the eagle arrives; closer on "liver eaten"
  1: [
    { f: 0, s: fr(CR, [5.5, 1.2, -11], [0, 2.1, 0.6], 0, 0.0028, { fov: 44, roll: -0.03 }) },
    { f: F("liver") - 12, dur: 26, s: fr(CR, [1.6, 2.0, -5.2], [0, 1.95, 0.65], F("liver") - 12, 0.0022, { fov: 38, roll: 0.035 }) },
  ],
  2: [{ f: S(2), s: fr(CR, [0.75, 2.0, -3.4], [0.1, 1.55, 0.65], S(2), 0.003, { fov: 36 }, 0.006, 30) }],
  // 3 valley establishing -> MS on "Forethought"
  3: [
    { f: S(3), s: fr(VA, [-6, 3.4, -7], [0.4, 1.4, 5], S(3), 0.002, { fov: 46 }) },
    { f: F("Forethought") - 12, dur: 26, s: fr(VA, [-1.6, 2.1, -0.8], [0.1, 1.7, 4.2], F("Forethought") - 12, 0.002, { fov: 38, roll: -0.035 }) },
  ],
  // 4 low by the clay pit; "water": insert of the jar
  4: [
    { f: S(4), s: fr(VA, [4.4, 1.25, 0.4], [1.4, 1.05, 5.0], S(4), 0.0028, { fov: 40 }) },
    { f: F("water") - 2, cut: true, s: fr(VA, [4.4, 1.1, 2.0], [3.2, 0.55, 4.4], F("water") - 2, 0.0035, { fov: 36, roll: 0.03 }) },
  ],
  // 5 the row of clay men; roll on "gods"
  5: [
    { f: S(5), s: fr(VA, [-1.4, 1.7, -2.2], [-1.6, 1.15, 5], S(5), 0.0025, { fov: 42 }) },
    { f: F("gods") - 10, dur: 22, s: fr(VA, [-1.0, 1.6, -1.2], [-1.6, 1.2, 5], F("gods") - 10, 0.002, { fov: 40, roll: 0.04 }) },
  ],
  // 6 worm's-eye: they stand up; tilt up to the sky on "sky"
  6: [
    { f: S(6), s: fr(VA, [-1.2, 0.35, 0.4], [-1.5, 2.0, 5], S(6), 0.002, { fov: 48 }) },
    { f: F("sky") - 16, dur: 34, s: (f) => ({ pos: add(VA, [-1.2, 0.3, 0.2]), look: add(VA, [-1.5, 9 + 0.02 * (f - F("sky")), 9]), fov: 50, roll: -0.03 }) },
  ],
  // 7 Epimetheus MS, punch on "Afterthought"
  7: [
    { f: S(7), s: fr(ME, [1.0, 1.65, -4.6], [0, 1.55, 0.2], S(7), 0.0025, { fov: 38 }) },
    { f: F("Afterthought") - 2, cut: true, s: fr(ME, [0.5, 1.7, -2.6], [0, 1.65, 0.2], F("Afterthought") - 2, 0.002, { fov: 36, roll: 0.04 }, 0.006, 30) },
  ],
  // 8 the meadow wide: the queue of animals
  8: [{ f: S(8), s: fr(ME, [6.5, 2.4, -8.5], [4.5, 1.0, 1.8], S(8), 0.002, { fov: 46 }) }],
  // 9 inserts: claws (lion), fur (sheep)
  9: [
    { f: S(9), s: fr(ME, [3.0, 0.9, -1.6], [3.0, 0.75, 2.0], S(9), 0.003, { fov: 38 }) },
    { f: F("Fur") - 2, cut: true, s: fr(ME, [5.6, 0.95, -1.4], [5.5, 0.75, 2.4], F("Fur") - 2, 0.003, { fov: 38, roll: -0.03 }) },
  ],
  // 10 he turns to the humans; "And the gifts were gone": the empty sack
  10: [
    { f: S(10), s: fr(ME, [-1.2, 1.8, -6.6], [-1.4, 1.2, 1.0], S(10), 0.0022, { fov: 48 }) },
    { f: F("And the gifts") - 2, cut: true, s: fr(ME, [0.6, 1.8, -2.4], [0, 1.75, 0.2], F("And the gifts") - 2, 0.002, { fov: 38, roll: -0.035 }, 0.006, 30) },
  ],
  // 11 one framing per word
  11: [
    { f: S(11), s: fr(ME, [-2.2, 1.45, -1.4], [-2.4, 1.3, 1.6], S(11), 0.003, { fov: 38 }) },
    { f: F("Barefoot") - 2, cut: true, s: fr(ME, [-2.5, 0.4, -0.5], [-2.4, 0.2, 1.6], F("Barefoot") - 2, 0.003, { fov: 38, roll: 0.03 }) },
    { f: F("No bed") - 2, cut: true, s: fr(ME, [-0.6, 2.2, -4.6], [-2.4, 0.6, 1.5], F("No bed") - 2, 0.0025, { fov: 46 }) },
    { f: F("No weapons") - 2, cut: true, s: fr(ME, [-2.2, 1.5, -1.1], [-2.4, 1.3, 1.6], F("No weapons") - 2, 0.002, { fov: 38, roll: -0.04 }, 0.006, 30) },
  ],
  // 12 Prometheus CU: a plan; roll on "Unluckily"
  12: [
    { f: S(12), s: fr(VA, [0.5, 1.95, 0.4], [0, 1.75, 4.2], S(12), 0.0025, { fov: 38 }) },
    { f: F("Unluckily") - 10, dur: 22, s: fr(VA, [0.3, 1.95, 1.4], [0, 1.78, 4.2], F("Unluckily") - 10, 0.002, { fov: 36, roll: 0.045 }) },
  ],
  // 13 the forge: Prometheus sneaks out with fire; glide to the sleeping Hephaestus, then Athena
  13: [
    { f: S(13), s: fr(FO, [0.2, 1.7, -4.8], [-1.3, 1.3, 2.2], S(13), 0.0022, { fov: 46 }) },
    { f: F("Hephaestus") - 12, dur: 24, s: fr(FO, [1.6, 1.5, -1.0], [2.4, 1.0, 2.6], F("Hephaestus") - 12, 0.0025, { fov: 40 }) },
    { f: F("Athena") - 10, dur: 22, s: fr(FO, [3.6, 1.6, -1.6], [5.0, 1.45, 1.4], F("Athena") - 10, 0.0025, { fov: 40, roll: 0.03 }) },
  ],
  // 14 Mecone wide; "carved": Prometheus with the knife by the ox
  14: [
    { f: S(14), s: fr(FE, [6, 4.2, -12], [0, 1.4, 2], S(14), 0.002, { fov: 46 }) },
    { f: F("carved") - 2, cut: true, s: fr(FE, [3.0, 1.9, -8.6], [2.9, 1.2, -2.4], F("carved") - 2, 0.0025, { fov: 44, roll: -0.03 }) },
  ],
  // 15 / 16 the two piles; punch on "ugly" / "shiny"
  15: [{ f: S(15), s: fr(FE, [-1.2, 1.35, -4.0], [-1.2, 0.95, -1.4], S(15), 0.0022, { fov: 38 }) },
    { f: F("ugly") - 8, dur: 18, s: fr(FE, [-1.2, 1.25, -3.1], [-1.2, 0.95, -1.4], F("ugly") - 8, 0.002, { fov: 38, roll: 0.035 }) }],
  16: [{ f: S(16), s: fr(FE, [1.2, 1.35, -4.0], [1.2, 0.95, -1.4], S(16), 0.0022, { fov: 38 }) },
    { f: F("shiny fat") - 8, dur: 18, s: fr(FE, [1.2, 1.25, -3.1], [1.2, 0.95, -1.4], F("shiny fat") - 8, 0.002, { fov: 38, roll: -0.035 }) }],
  // 17 Zeus points at the shiny pile; Prometheus smirks at the edge
  17: [{ f: S(17), s: fr(FE, [1.6, 2.0, -5.6], [0.2, 1.7, -0.6], S(17), 0.003, { fov: 42 }, 0.006, 30) }],
  // 18 the humans' camp: an altar burning bones, then the humans with the meat
  18: [
    { f: S(18), s: fr(CA, [-3.2, 1.9, -6.0], [1.0, 1.0, 0.6], S(18), 0.002, { fov: 44 }) },
    { f: F("kept the meat") - 12, dur: 26, s: fr(CA, [-1.0, 1.55, -4.2], [-0.5, 1.35, 1.0], F("kept the meat") - 12, 0.0025, { fov: 40 }) },
  ],
  // 19 Zeus furious on his throne
  19: [{ f: S(19), s: fr(FE, [0.4, 1.8, 0.2], [0, 1.58, 3.85], S(19), 0.003, { fov: 40, roll: 0.04 }, 0.007, 30) }],
  // 20 dusk: a bolt puts the campfire out
  20: [{ f: S(20), s: fr(CA, [-1.8, 1.6, -5.6], [0, 0.9, 0.4], S(20), 0.0025, { fov: 44 }) }],
  // 21 night: Prometheus sneaks in with the glowing fennel stalk; insert of the stalk on "fennel"
  21: [
    { f: S(21), s: fr(CA, [-4.0, 1.7, -6.2], [-1.6, 1.6, 0.2], S(21), 0.0022, { fov: 44 }) },
    { f: F("fennel") - 2, cut: true, s: fr(CA, [-1.4, 2.7, -2.3], [-1.85, 2.9, -0.4], F("fennel") - 2, 0.0025, { fov: 38, roll: 0.03 }) },
  ],
  // 22 chains clamp shut; "Mount Caucasus": aerial of the pinnacle above the clouds
  22: [
    { f: S(22), s: fr(CR, [1.4, 2.0, -4.6], [0, 1.9, 0.65], S(22), 0.003, { fov: 40 }) },
    { f: F("Mount Caucasus") - 2, cut: true, s: fr(CR, [34, 12, -42], [0, -1, 0], F("Mount Caucasus") - 2, 0.0018, { fov: 44 }) },
  ],
  // 23 the eagle at work
  23: [{ f: S(23), s: fr(CR, [3.2, 2.5, -5.8], [0.3, 2.0, 0.65], S(23), 0.0025, { fov: 42 }) },
    { f: F("liver", 2) - 8, dur: 20, s: fr(CR, [1.4, 2.2, -3.6], [0.2, 1.95, 0.65], F("liver", 2) - 8, 0.002, { fov: 38, roll: -0.035 }) }],
  // 24 night: the liver grows back
  24: [{ f: S(24), s: fr(CR, [-0.9, 2.0, -3.8], [0, 1.85, 0.65], S(24), 0.003, { fov: 40 }) }],
  // 25 Heracles: wide with the archer, closer on "free"
  25: [
    { f: S(25), s: fr(CR, [0.9, 1.9, -9.2], [1.1, 1.55, -1.0], S(25), 0.0022, { fov: 48 }) },
    { f: F("set him free") - 10, dur: 24, s: fr(CR, [-1.0, 2.0, -4.4], [0.2, 1.9, 0.4], F("set him free") - 10, 0.002, { fov: 40, roll: 0.035 }) },
  ],
  // 26 Zeus presents Pandora; glide to her on "Pandora"
  26: [
    { f: S(26), s: fr(FE, [-0.6, 2.0, -7.2], [-0.6, 1.5, 0.7], S(26), 0.0022, { fov: 46 }) },
    { f: F("Pandora") - 12, dur: 26, s: fr(FE, [-0.9, 1.75, -3.6], [-0.9, 1.32, 0.6], F("Pandora") - 12, 0.0022, { fov: 38, roll: -0.03 }) },
  ],
  // 27 the warning at Epimetheus's door
  27: [{ f: S(27), s: fr(HO, [0, 1.85, -7.8], [0, 1.45, -0.5], S(27), 0.0025, { fov: 46 }) },
    { f: F("never accept") - 8, dur: 20, s: fr(HO, [0, 1.85, -6.2], [0, 1.55, -0.5], F("never accept") - 8, 0.002, { fov: 42, roll: 0.035 }) }],
  // 28 he accepts her anyway
  28: [{ f: S(28), s: fr(HO, [0.4, 1.65, -6.0], [0.35, 1.35, 0.2], S(28), 0.0025, { fov: 44 }) }],
  // 29 "Afterthought. Again.": slow push on Epimetheus, the jar in his arms
  29: [{ f: S(29), s: fr(HO, [1.3, 1.6, -3.0], [1.2, 1.3, 0.3], S(29), 0.0028, { fov: 38 }, 0.005, 30) },
    { f: F("Again", 2) - 4, dur: 30, s: fr(HO, [1.25, 1.55, -2.2], [1.2, 1.32, 0.3], F("Again", 2) - 4, 0.002, { fov: 36, roll: 0.04 }) }],
};

// ---------------- impact kicks: flip sign every frame, decay over 7 f ----------------
const KICK_PH: [string, number, number][] = [
  ["eaten", 1, 1.0], ["single", 1, 0.6], ["day", 1, 0.7],
  ["Naked", 1, 0.5], ["Barefoot", 1, 0.5], ["No bed", 1, 0.5], ["No weapons", 1, 0.6],
  ["furious", 1, 0.8], ["away", 1, 1.2],
  ["chained", 1, 1.0], ["ate", 1, 0.7], ["liver", 2, 0.8],
  ["killed", 1, 1.0],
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
export const DOF: Dof[] = [
  { f: 0, cInf: 10, focus: at(CR, [0, 1.95, 0.65]) },
  { f: F("liver") - 12, dur: 26, cInf: 14, focus: at(CR, [0, 1.95, 0.65]) },
  { f: S(3), cInf: 0 }, // valley establishing
  { f: F("Forethought") - 12, dur: 26, cInf: 12, focus: at(VA, [0, 2.15, 4.2]) },
  { f: S(4), cInf: 10, focus: at(VA, [1.4, 1.05, 4.6]) },
  { f: F("water") - 2, cInf: 14, focus: at(VA, [3.2, 0.55, 4.4]) },
  { f: S(5), cInf: 8, focus: at(VA, [-1.6, 1.2, 5]) },
  { f: S(6), cInf: 0 },
  { f: S(7), cInf: 12, focus: at(ME, [0, 1.6, 0.2]) },
  { f: S(8), cInf: 0 },
  { f: S(9), cInf: 14, focus: at(ME, [3.0, 0.75, 2.0]) },
  { f: F("Fur") - 2, cInf: 14, focus: at(ME, [5.5, 0.75, 2.4]) },
  { f: S(10), cInf: 6, focus: at(ME, [-1.4, 1.3, 1.0]) },
  { f: F("And the gifts") - 2, cInf: 13, focus: at(ME, [0, 1.65, 0.2]) },
  { f: S(11), cInf: 12, focus: at(ME, [-2.4, 1.35, 1.6]) },
  { f: F("No bed") - 2, cInf: 0 },
  { f: F("No weapons") - 2, cInf: 12, focus: at(ME, [-2.35, 1.4, 1.6]) },
  { f: S(12), cInf: 14, focus: at(VA, [0, 1.85, 4.2]) },
  { f: S(13), cInf: 6, focus: at(FO, [-1.3, 1.3, 1.0]) },
  { f: S(14), cInf: 0 },
  { f: F("carved") - 2, cInf: 8, focus: at(FE, [2.8, 1.5, -2.4]) },
  { f: S(15), cInf: 14, focus: at(FE, [-1.2, 0.95, -1.4]) },
  { f: S(16), cInf: 14, focus: at(FE, [1.2, 0.95, -1.4]) },
  { f: S(17), cInf: 10, focus: at(FE, [0.2, 1.7, -0.6]) },
  { f: S(18), cInf: 0 },
  { f: F("kept the meat") - 12, dur: 26, cInf: 10, focus: at(CA, [-0.5, 1.35, 1.0]) },
  { f: S(19), cInf: 14, focus: at(FE, [0, 1.6, 3.85]) },
  { f: S(20), cInf: 6, focus: at(CA, [0, 0.9, 0.4]) },
  { f: S(21), cInf: 6, focus: at(CA, [-1.6, 1.6, 0.0]) },
  { f: F("fennel") - 2, cInf: 14, focus: at(CA, [-1.85, 2.9, -0.4]) },
  { f: S(22), cInf: 12, focus: at(CR, [0, 1.9, 0.65]) },
  { f: F("Mount Caucasus") - 2, cInf: 0 },
  { f: S(23), cInf: 10, focus: at(CR, [0.3, 2.0, 0.65]) },
  { f: S(24), cInf: 12, focus: at(CR, [0, 1.85, 0.65]) },
  { f: S(25), cInf: 5 },
  { f: F("set him free") - 10, dur: 24, cInf: 10, focus: at(CR, [0.2, 1.9, 0.5]) },
  { f: S(26), cInf: 8, focus: at(FE, [0, 1.6, 0.7]) },
  { f: F("Pandora") - 12, dur: 26, cInf: 12, focus: at(FE, [-0.9, 1.45, 0.6]) },
  { f: S(27), cInf: 8, focus: at(HO, [0, 1.6, -0.5]) },
  { f: S(28), cInf: 8, focus: at(HO, [0.4, 1.45, 0.4]) },
  { f: S(29), cInf: 13, focus: at(HO, [1.2, 1.44, 0.3]) },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
export { C0 };
