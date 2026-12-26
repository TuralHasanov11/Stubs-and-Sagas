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
  study: [70, 0, -80] as V3,
};
/** Pandora's jar (pithos) in the yard of Epimetheus's house: centre on the ground, mouth at y = 1.76 */
export const JAR: V3 = [-33, 0, 59.4];
// ---------------- shots ----------------
export type ShotDef = { id: number; a: number; b: number; light: LightName; sunAz?: number; sunEl?: number; moon?: V3 };
/** shot starts: a cut lands 2 frames before its word (reactions lead the word by 0-3 f) */
const START: [number, LightName, string | null][] = [
  [1, "day", null],
  [2, "day", "Remember Prometheus"],
  [3, "day", "Zeus wanted"],
  [4, "day", "So he ordered"],
  [5, "day", "and shape"],
  [6, "day", "Athena taught"],
  [7, "day", "Aphrodite gave"],
  [8, "day", "And Hermes"],
  [9, "day", "Every god"],
  [10, "day", "Zeus had another"],
  [11, "day", "Prometheus had warned"],
  [12, "day", "Epimetheus accepted"],
  [13, "day", "Back then"],
  [14, "day", "And in the house"],
  [15, "day", "Pandora lifted"],
  [16, "day", "The oldest version"],
  [17, "day", "Out flew"],
  [18, "day", "and they still"],
  [19, "day", "Diseases arrive"],
  [20, "day", "Luckily"],
  [21, "day", "Unluckily"],
  [22, "day", "Is that"],
  [23, "day", "So where"],
  [24, "day", "More than"],
  [25, "day", "And the jar"],
  [26, "day", "The mistake"],
  [27, "day", "So technically"],
  [28, "day", "And we've been"],
];
export const SHOTS: ShotDef[] = START.map(([id, light, ph], i) => {
  const a = ph ? Math.max(0, F(ph) - 2) : 0;
  const next = START[i + 1];
  const b = next ? Math.max(0, F(next[2]!) - 2) : TOTAL;
  return { id, a, b, light };
});
// interiors (forge, study) are lit from their open front; the hook is backlit gold
for (const i of [1, 3, 4, 5, 21, 23, 24, 25]) { SHOTS[i].sunAz = 150; SHOTS[i].sunEl = 40; }
SHOTS[0].sunAz = 60; SHOTS[0].sunEl = 30;
SHOTS[12].sunAz = 60; SHOTS[12].sunEl = 35;
SHOTS[27].sunAz = 60; SHOTS[27].sunEl = 30;
/** crossfades at time / place changes, a white flash after the hook */
export const XFADE: Record<number, number> = { 13: 10, 14: 8, 18: 8, 22: 8, 24: 10, 27: 8 };
export const FLASH_AT = SHOTS[1].a;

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
const { forge: FO, feast: FE, house: HO, camp: CA, study: ST } = SET;

// Aim rule (vertical 9:16, captions at 64-76 % of the height): look ~0.15-0.3 m below the eyes so faces sit in the upper
// middle. Cameras look +z, so +x is screen LEFT. Jar (pithos) at house-local (-3, 0, -0.6), mouth at y 1.76.
const CAMS: Record<number, Key[]> = {
  // 1 hook (golden): low on the great jar, its lid rattling; Pandora beside it; punch on "lid"
  1: [
    { f: 0, s: fr(HO, [-2.1, 1.0, -6.4], [-2.5, 1.3, -0.8], 0, 0.0025, { fov: 46, roll: -0.03 }) },
    { f: F("lid") - 6, dur: 14, s: fr(HO, [-2.5, 1.5, -4.0], [-2.7, 1.55, -0.7], F("lid") - 6, 0.002, { fov: 42, roll: 0.04 }, 0.006, 25) },
  ],
  // 2 the forge: Prometheus sneaks off with the fire
  2: [{ f: S(2), s: fr(FO, [0.2, 1.7, -4.8], [-1.3, 1.3, 2.2], S(2), 0.0022, { fov: 46 }) }],
  // 3 Zeus on his throne, furious
  3: [{ f: S(3), s: fr(FE, [0.4, 1.8, 0.2], [0, 1.45, 3.85], S(3), 0.003, { fov: 40, roll: 0.04 }, 0.006, 30) }],
  // 4 Zeus orders Hephaestus; "mix earth": closer on the clay
  4: [
    { f: S(4), s: fr(FO, [0.85, 1.85, -4.6], [0.85, 1.35, 1.0], S(4), 0.0022, { fov: 46 }) },
    { f: F("mix earth") - 2, cut: true, s: fr(FO, [1.6, 1.75, -1.9], [1.55, 1.3, 0.9], F("mix earth") - 2, 0.0028, { fov: 40, roll: -0.03 }) },
  ],
  // 5 the clay woman on the bench comes to life on "young woman"
  5: [{ f: S(5), s: fr(FO, [0.9, 1.7, -2.6], [0.9, 1.3, 2.0], S(5), 0.0025, { fov: 42 }) },
    { f: F("young woman") - 6, dur: 16, s: fr(FO, [0.7, 1.65, -1.6], [0.6, 1.4, 2.0], F("young woman") - 6, 0.002, { fov: 40, roll: 0.035 }, 0.005, 25) }],
  // 6 Athena at the loom with Pandora
  6: [{ f: S(6), s: fr(FO, [5.1, 1.85, -5.6], [5.1, 1.4, 0.2], S(6), 0.0025, { fov: 48 }) }],
  // 7 Aphrodite showers her with grace (Olympus terrace)
  7: [{ f: S(7), s: fr(FE, [0, 1.85, -9.0], [0, 1.4, -3.0], S(7), 0.0025, { fov: 46 }) },
    { f: F("grace") - 8, dur: 18, s: fr(FE, [0.2, 1.8, -7.6], [0.3, 1.45, -3.0], F("grace") - 8, 0.002, { fov: 42, roll: -0.03 }) }],
  // 8 Hermes whispers; "deceitful": closer on Pandora's new grin
  8: [
    { f: S(8), s: fr(FE, [0.1, 1.85, -9.0], [0.0, 1.4, -3.2], S(8), 0.0025, { fov: 46 }) },
    { f: F("deceitful") - 2, cut: true, s: fr(FE, [0.7, 1.8, -5.6], [0.6, 1.2, -3.2], F("deceitful") - 2, 0.0025, { fov: 38, roll: 0.04 }, 0.006, 25) },
  ],
  // 9 every god in a row; "Pandora": push in on her, crowned
  9: [
    { f: S(9), s: fr(FE, [0, 2.3, -13.5], [0, 1.4, -3.0], S(9), 0.002, { fov: 46 }) },
    { f: F("Pandora") - 10, dur: 26, s: fr(FE, [0, 1.8, -6.6], [0, 1.45, -3.2], F("Pandora") - 10, 0.0022, { fov: 40, roll: -0.03 }) },
  ],
  // 10 Zeus, a CU from the other side, punch on "beautiful evil"
  10: [{ f: S(10), s: fr(FE, [-0.9, 1.75, 1.0], [0, 1.45, 4.0], S(10), 0.0028, { fov: 40 }) },
    { f: F("beautiful evil") - 2, cut: true, s: fr(FE, [-0.4, 1.75, 1.9], [0, 1.5, 4.0], F("beautiful evil") - 2, 0.002, { fov: 38, roll: 0.045 }, 0.007, 25) }],
  // 11 the warning at Epimetheus's door
  11: [{ f: S(11), s: fr(HO, [0, 1.85, -7.8], [0, 1.4, -0.5], S(11), 0.0025, { fov: 46 }) },
    { f: F("never to accept") - 8, dur: 20, s: fr(HO, [0, 1.85, -6.2], [0, 1.5, -0.5], F("never to accept") - 8, 0.002, { fov: 42, roll: 0.035 }) }],
  // 12 he accepts her; "later": a sweat drop
  12: [{ f: S(12), s: fr(HO, [0.4, 1.65, -6.0], [0.35, 1.3, 0.2], S(12), 0.0025, { fov: 44 }) }],
  // 13 golden age (golden light): the humans lounging at their camp
  13: [{ f: S(13), s: fr(CA, [-3.4, 1.7, -6.4], [0, 0.9, 1.0], S(13), 0.002, { fov: 46 }) }],
  // 14 the great jar: low reveal
  14: [{ f: S(14), s: fr(HO, [-1.6, 0.55, -5.0], [-3.0, 1.35, -0.6], S(14), 0.0025, { fov: 48, roll: 0.03 }) }],
  // 15 Pandora lifts the lid
  15: [{ f: S(15), s: fr(HO, [-1.0, 1.75, -5.2], [-2.4, 1.35, -0.8], S(15), 0.0025, { fov: 44 }) }],
  // 16 Pandora CU: no reason given
  16: [{ f: S(16), s: fr(HO, [-1.5, 1.85, -3.6], [-1.9, 1.2, -1.25], S(16), 0.003, { fov: 40 }) },
    { f: F("Only that") - 8, dur: 18, s: fr(HO, [-1.6, 1.85, -3.0], [-1.95, 1.22, -1.25], F("Only that") - 8, 0.002, { fov: 38, roll: -0.035 }) }],
  // 17 the plagues stream out of the jar
  17: [{ f: S(17), s: fr(HO, [-1.6, 2.0, -7.4], [-2.6, 1.55, -0.6], S(17), 0.0015, { fov: 52, roll: -0.03 }, 0.006, 30) }],
  // 18 and they still wander among us: the humans' camp, now sick
  18: [{ f: S(18), s: fr(CA, [-2.0, 1.8, -7.6], [0.1, 1.1, 1.0], S(18), 0.0025, { fov: 54 }) }],
  // 19 a plague sneaks up silently behind a man
  19: [{ f: S(19), s: fr(CA, [-1.0, 1.6, -2.6], [-1.3, 1.4, 1.0], S(19), 0.003, { fov: 40 }) },
    { f: F("took away") - 8, dur: 18, s: fr(CA, [-1.1, 1.6, -1.9], [-1.3, 1.45, 1.0], F("took away") - 8, 0.002, { fov: 38, roll: 0.035 }) }],
  // 20 Luckily: the lid slams back on
  20: [{ f: S(20), s: fr(HO, [-1.6, 1.8, -4.8], [-2.35, 1.3, -0.8], S(20), 0.0025, { fov: 44 }) },
    { f: F("back on") - 2, cut: true, s: fr(HO, [-2.4, 1.95, -2.8], [-2.95, 1.6, -0.6], F("back on") - 2, 0.002, { fov: 42, roll: -0.045 }, 0.007, 25) }],
  // 21 Unluckily: Hope peeks out under the rim
  21: [{ f: S(21), s: fr(HO, [-2.9, 2.2, -3.2], [-3.0, 1.75, -1.0], S(21), 0.003, { fov: 40 }) },
    { f: F("Hope") - 8, dur: 16, s: fr(HO, [-2.95, 2.1, -2.5], [-3.0, 1.8, -1.0], F("Hope") - 8, 0.002, { fov: 38, roll: 0.035 }, 0.006, 25) }],
  // 22 two scholars argue (the study)
  22: [{ f: S(22), s: fr(ST, [0, 1.85, -5.8], [0, 1.4, 0.4], S(22), 0.0025, { fov: 46 }) },
    { f: F("Scholars") - 2, cut: true, s: fr(ST, [0.3, 1.8, -4.4], [0, 1.45, 0.4], F("Scholars") - 2, 0.0025, { fov: 42, roll: -0.035 }) }],
  // 23 Pandora by her jar: so where did the box come from?
  23: [{ f: S(23), s: fr(HO, [-1.7, 1.75, -4.2], [-2.3, 1.45, -0.9], S(23), 0.0028, { fov: 42, roll: 0.03 }) }],
  // 24 Erasmus at his desk (1508)
  24: [{ f: S(24), s: fr(ST, [0.8, 2.05, -2.4], [0.1, 1.6, 2.4], S(24), 0.0022, { fov: 46 }) },
    { f: F("in Latin") - 10, dur: 22, s: fr(ST, [0.6, 2.0, -1.8], [0.0, 1.65, 2.4], F("in Latin") - 10, 0.002, { fov: 40, roll: -0.03 }) }],
  // 25 insert: the sheet, jar -> box
  25: [{ f: S(25), s: fr(ST, [0.0, 2.1, -0.9], [0.0, 1.5, 1.45], S(25), 0.003, { fov: 40 }) }],
  // 26 the mistake stuck: Erasmus pleased
  26: [{ f: S(26), s: fr(ST, [0.3, 2.0, -0.6], [0.0, 1.5, 2.45], S(26), 0.003, { fov: 40, roll: 0.035 }, 0.006, 25) }],
  // 27 Pandora, her great jar, and the tiny box
  27: [{ f: S(27), s: fr(HO, [-1.7, 1.85, -5.8], [-2.4, 0.95, -0.8], S(27), 0.0022, { fov: 46 }) },
    { f: F("Pandora opened") - 2, cut: true, s: fr(HO, [-1.4, 1.8, -4.8], [-2.15, 1.25, -1.0], F("Pandora opened") - 2, 0.0025, { fov: 42, roll: -0.035 }) }],
  // 28 end (golden): pull back on the jar and the little box
  28: [{ f: S(28), s: fr(HO, [-1.6, 1.9, -6.6], [-2.4, 0.95, -0.8], S(28), 0.0015, { fov: 48 }) }],
};

// ---------------- impact kicks: flip sign every frame, decay over 7 f ----------------
const KICK_PH: [string, number, number][] = [
  ["lid", 1, 0.8], ["beautiful evil", 1, 0.8], ["lifted", 1, 0.6], ["Out flew", 1, 1.0], ["back on", 1, 1.0],
  ["became a box", 1, 0.6], ["stuck", 1, 0.5],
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
  { f: 0, cInf: 8, focus: at(HO, [-2.9, 1.4, -0.6]) },
  { f: F("lid") - 6, dur: 14, cInf: 12, focus: at(HO, [-2.95, 1.6, -0.7]) },
  { f: S(2), cInf: 6, focus: at(FO, [-1.0, 1.6, 1.2]) },
  { f: S(3), cInf: 14, focus: at(FE, [0, 1.6, 3.85]) },
  { f: S(4), cInf: 6, focus: at(FO, [0.9, 1.7, 1.8]) },
  { f: F("mix earth") - 2, cInf: 13, focus: at(FO, [1.4, 1.4, 2.5]) },
  { f: S(5), cInf: 11, focus: at(FO, [0.8, 1.5, 2.0]) },
  { f: S(6), cInf: 8, focus: at(FO, [5.1, 1.6, 0.2]) },
  { f: S(7), cInf: 8, focus: at(FE, [-1.0, 1.6, -3.0]) },
  { f: S(8), cInf: 9, focus: at(FE, [0, 1.65, -3.2]) },
  { f: F("deceitful") - 2, cInf: 13, focus: at(FE, [0.6, 1.65, -3.2]) },
  { f: S(9), cInf: 0 },
  { f: F("Pandora") - 10, dur: 26, cInf: 11, focus: at(FE, [0, 1.6, -3.2]) },
  { f: S(10), cInf: 14, focus: at(FE, [0, 1.6, 4.0]) },
  { f: S(11), cInf: 8, focus: at(HO, [0, 1.6, -0.5]) },
  { f: S(12), cInf: 8, focus: at(HO, [0.4, 1.5, 0.2]) },
  { f: S(13), cInf: 0 },
  { f: S(14), cInf: 6, focus: at(HO, [-3.0, 1.2, -0.6]) },
  { f: S(15), cInf: 8, focus: at(HO, [-2.3, 1.5, -1.0]) },
  { f: S(16), cInf: 13, focus: at(HO, [-1.95, 1.65, -1.25]) },
  { f: S(17), cInf: 4, focus: at(HO, [-2.8, 2.0, -0.6]) },
  { f: S(18), cInf: 0 },
  { f: S(19), cInf: 12, focus: at(CA, [-1.3, 1.5, 1.0]) },
  { f: S(20), cInf: 8, focus: at(HO, [-2.5, 1.6, -0.8]) },
  { f: F("back on") - 2, cInf: 12, focus: at(HO, [-2.95, 1.7, -0.6]) },
  { f: S(21), cInf: 14, focus: at(HO, [-3.0, 1.85, -0.9]) },
  { f: S(22), cInf: 8, focus: at(ST, [0, 1.6, 0.3]) },
  { f: S(23), cInf: 12, focus: at(HO, [-2.0, 1.6, -1.0]) },
  { f: S(24), cInf: 8, focus: at(ST, [0, 1.6, 2.3]) },
  { f: S(25), cInf: 10, focus: at(ST, [0, 1.25, 1.45]) },
  { f: S(26), cInf: 13, focus: at(ST, [0, 1.65, 2.4]) },
  { f: S(27), cInf: 6, focus: at(HO, [-2.4, 1.3, -0.8]) },
  { f: S(28), cInf: 0 },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
