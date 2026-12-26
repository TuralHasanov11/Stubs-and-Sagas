// Timeline of the Deucalion short. Every cut and camera key is anchored to a phrase of the narration (timing.ts =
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
  town: [0, 0, 0] as V3,
  hall: [-90, 0.5, 0] as V3, // floor top
  sky: [90, 60, 0] as V3,    // cloud floor
  crag: [0, 40, -160] as V3, // ledge top
  mount: [0, 6, 240] as V3,  // summit plateau top
};
/** flood heights (world y): town roofs just out, olive tops just out, the sea around Parnassus */
export const WATER = { town: 2.45, grove: 2.1, mount: 4.5 };
// ---------------- shots ----------------
export type ShotDef = { id: number; a: number; b: number; light: LightName; sunAz?: number; sunEl?: number; moon?: V3 };
/** shot starts: a cut lands 2 frames before its word (reactions lead the word by 0-3 f) */
const START: [number, LightName, string | null][] = [
  [1, "storm", null],
  [2, "storm", "The only survivors"],
  [3, "day", "After Pandora opened"],
  [4, "day", "Really bad"],
  [5, "day", "So Zeus came down"],
  [6, "day", "King Lycaon wanted"],
  [7, "day", "So he killed"],
  [8, "day", "Zeus blasted"],
  [9, "day", "and turned him"],
  [10, "day", "Then he decided"],
  [11, "day", "He thought about fire"],
  [12, "day", "So he chose water"],
  [13, "storm", "He let loose"],
  [14, "storm", "and Poseidon opened"],
  [15, "storm", "Dolphins swam"],
  [16, "storm", "Sheep swam"],
  [17, "golden", "But Prometheus had given"],
  [18, "golden", "build a chest"],
  [19, "storm", "So Deucalion and his wife"],
  [20, "night", "nine days and nine nights"],
  [21, "day", "Until they bumped"],
  [22, "day", "Luckily"],
  [23, "day", "Unluckily"],
  [24, "day", "So they asked"],
  [25, "day", "She said"],
  [26, "day", "Pyrrha refused"],
  [27, "day", "Then Deucalion figured"],
  [28, "day", "Her bones are"],
  [29, "day", "Every stone he threw"],
  [30, "day", "Every stone she threw"],
  [31, "day", "Ovid says"],
  [32, "golden", "Their first son"],
  [33, "golden", "And the Greeks called"],
  [34, "day", "So Zeus wiped out"],
  [35, "day", "the grandson of"],
];
export const SHOTS: ShotDef[] = START.map(([id, light, ph], i) => {
  const a = ph ? Math.max(0, F(ph) - 2) : 0;
  const next = START[i + 1];
  const b = next ? Math.max(0, F(next[2]!) - 2) : TOTAL;
  return { id, a, b, light };
});
// the cloud throne and the crag are lit from high front; the flashback is a low warm side light
for (const i of [9, 10, 11, 33]) { SHOTS[i].sunAz = 120; SHOTS[i].sunEl = 40; }
SHOTS[34].sunAz = 110; SHOTS[34].sunEl = 35;
for (const i of [16, 17, 31, 32]) { SHOTS[i].sunAz = 140; SHOTS[i].sunEl = 22; }
SHOTS[19].moon = [-0.35, 0.42, 0.85];
/** crossfades at time / place changes, a white flash after the hook */
export const XFADE: Record<number, number> = { 10: 8, 13: 8, 17: 10, 19: 10, 20: 14, 21: 14, 32: 10, 34: 8 };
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
const { town: TW, hall: HA, sky: SK, crag: CR, mount: MT } = SET;
const W = WATER;
/** the open sea away from Parnassus (chest adrift) */
export const SEA: V3 = [40, 0, 300];

// Aim rule (vertical 9:16, captions at 64-76 % of the height): look ~0.15-0.3 m below the eyes so faces sit in the upper
// middle. Cameras mostly look +z, so +x is screen LEFT.
const CAMS: Record<number, Key[]> = {
  // 1 hook (storm): low over the flooded town, roofs poking out, the chest drifting through; punch on "drowned"
  1: [{ f: 0, s: fr(TW, [3.0, W.town + 0.9, -9.5], [0.2, W.town + 0.9, 6], 0, 0.002, { fov: 48, roll: -0.03 }, 0.006, 30) }],
  // 2 closer on the chest: the two survivors peek out
  2: [{ f: S(2), s: fr(TW, [2.2, W.town + 1.6, -3.4], [1.3, W.town + 0.85, 2.0], S(2), 0.0025, { fov: 42 }) },
    { f: F("Pandora's daughter") - 8, dur: 18, s: fr(TW, [1.9, W.town + 1.55, -2.6], [1.1, W.town + 0.9, 2.0], F("Pandora's daughter") - 8, 0.002, { fov: 40, roll: 0.035 }) }],
  // 3 the plaza: people quarrelling, plague clouds drifting overhead
  3: [{ f: S(3), s: fr(TW, [-1.5, 2.0, -3.4], [-1.9, 1.35, 2.8], S(3), 0.0022, { fov: 46 }) }],
  // 4 really bad: a thief snatches a jar
  4: [{ f: S(4), s: fr(TW, [0.9, 1.8, -2.6], [0.6, 1.4, 2.4], S(4), 0.0025, { fov: 42, roll: 0.04 }, 0.006, 25) }],
  // 5 Zeus in disguise walks into town
  5: [{ f: S(5), s: fr(TW, [-0.5, 1.85, -6.5], [0.4, 1.45, 1.5], S(5), 0.0022, { fov: 44 }) },
    { f: F("for himself") - 8, dur: 20, s: fr(TW, [-0.2, 1.85, -4.6], [0.0, 1.5, 1.2], F("for himself") - 8, 0.002, { fov: 42, roll: -0.03 }) }],
  // 6 Lycaon's hall: the king on his throne eyes his guest
  6: [{ f: S(6), s: fr(HA, [-1.6, 1.95, -3.6], [-0.2, 1.45, 3.4], S(6), 0.0025, { fov: 46 }) },
    { f: F("really a god") - 8, dur: 18, s: fr(HA, [-0.9, 1.85, -1.2], [-0.1, 1.55, 4.2], F("really a god") - 8, 0.002, { fov: 40, roll: 0.035 }) }],
  // 7 the covered platter; "dinner": Zeus's face drops
  7: [{ f: S(7), s: fr(HA, [0.45, 2.0, -5.4], [0.45, 1.35, 1.0], S(7), 0.0025, { fov: 46 }) },
    { f: F("for dinner") - 2, cut: true, s: fr(HA, [1.3, 1.75, -2.2], [1.15, 1.5, 0.35], F("for dinner") - 2, 0.0025, { fov: 40, roll: -0.04 }, 0.006, 25) }],
  // 8 the reveal: Zeus throws off the hood, bolts rain on the hall
  8: [{ f: S(8), s: fr(HA, [0.3, 2.0, -6.4], [0.3, 1.7, 2.2], S(8), 0.0015, { fov: 50, roll: 0.03 }, 0.006, 30) }],
  // 9 Lycaon becomes a wolf
  9: [{ f: S(9), s: fr(HA, [-1.0, 1.5, -5.4], [-0.9, 1.0, -0.6], S(9), 0.003, { fov: 42 }) },
    { f: F("a wolf") - 6, dur: 14, s: fr(HA, [-0.9, 1.3, -4.4], [-0.8, 0.45, -0.6], F("a wolf") - 6, 0.002, { fov: 40, roll: 0.04 }, 0.006, 25) }],
  // 10 Zeus on his cloud throne: the human race has to go
  10: [{ f: S(10), s: fr(SK, [0.3, 1.8, -1.6], [0, 1.35, 4.4], S(10), 0.0028, { fov: 42, roll: 0.03 }, 0.006, 30) }],
  // 11 fire? the sky starts to smoke
  11: [{ f: S(11), s: fr(SK, [0, 2.0, -3.4], [0, 1.8, 3.6], S(11), 0.002, { fov: 48 }) },
    { f: F("ablaze") - 8, dur: 18, s: fr(SK, [0.2, 2.0, -2.4], [0, 1.9, 3.6], F("ablaze") - 8, 0.002, { fov: 44, roll: -0.04 }, 0.006, 25) }],
  // 12 so he chose water: the rain cloud in his hand
  12: [{ f: S(12), s: fr(SK, [-0.5, 1.85, -1.3], [0, 1.6, 3.6], S(12), 0.003, { fov: 40, roll: 0.04 }, 0.007, 25) }],
  // 13 the south wind blows over the town, rain, water in the streets
  13: [{ f: S(13), s: fr(TW, [1.5, 2.6, -11.5], [-0.5, 2.6, 4.0], S(13), 0.0018, { fov: 50 }) }],
  // 14 Poseidon on the riverbank: the river bursts
  14: [{ f: S(14), s: fr(TW, [2.4, 1.6, -21.0], [4.2, 1.35, -28.0], S(14), 0.0022, { fov: 46 }) },
    { f: F("every river") - 6, dur: 16, s: fr(TW, [2.7, 1.6, -22.2], [4.2, 1.4, -28.0], F("every river") - 6, 0.002, { fov: 44, roll: 0.04 }, 0.006, 25) }],
  // 15 dolphins leap through the olive tops
  15: [{ f: S(15), s: fr(TW, [-21.0, W.grove + 0.9, -13.0], [-23.0, W.grove + 0.8, -5.5], S(15), 0.002, { fov: 50 }) }],
  // 16 a sheep and a wolf paddle side by side
  16: [{ f: S(16), s: fr(TW, [0.0, W.town + 0.85, -2.6], [-0.05, W.town + 0.45, 2.2], S(16), 0.0025, { fov: 42, roll: -0.03 }) }],
  // 17 flashback (golden): Prometheus advises his son at his door
  17: [{ f: S(17), s: fr(TW, [-7.6, 1.8, 2.8], [-8.7, 1.4, 8.2], S(17), 0.0025, { fov: 44 }) },
    { f: F("one piece") - 8, dur: 20, s: fr(TW, [-8.2, 1.8, 4.2], [-8.9, 1.45, 8.2], F("one piece") - 8, 0.002, { fov: 42, roll: 0.035 }) }],
  // 18 build a chest: hammering
  18: [{ f: S(18), s: fr(TW, [-8.4, 2.1, -0.6], [-8.8, 1.05, 6.8], S(18), 0.0025, { fov: 48, roll: -0.03 }, 0.006, 25) }],
  // 19 adrift (storm): the chest on the open flood
  19: [{ f: S(19), s: fr(SEA, [1.4, W.mount + 1.25, -3.2], [0, W.mount + 1.0, 1.5], S(19), 0.0025, { fov: 42 }) },
    { f: F("Pyrrha") - 8, dur: 18, s: fr(SEA, [0.9, W.mount + 1.25, -2.4], [-0.1, W.mount + 1.0, 1.5], F("Pyrrha") - 8, 0.002, { fov: 40, roll: 0.035 }) }],
  // 20 nine days and nights: wide, the moon over the water
  20: [{ f: S(20), s: fr(SEA, [3.2, W.mount + 2.2, -9.0], [0, W.mount + 1.5, 1.5], S(20), 0.0015, { fov: 46 }) }],
  // 21 the chest bumps into Parnassus
  21: [{ f: S(21), s: fr(MT, [3.0, 0.6, -15.0], [-1.0, -0.4, -7.0], S(21), 0.002, { fov: 46 }) }],
  // 22 luckily: the two climb out, alive
  22: [{ f: S(22), s: fr(MT, [-0.6, 1.8, -11.6], [-0.62, 1.25, -6.5], S(22), 0.0028, { fov: 44 }) }],
  // 23 unluckily: pull up and out, nobody else anywhere
  23: [{ f: S(23), s: (f: number) => { const u = glide((f - S(23)) / 70); return { pos: add(MT, [-0.5 + 6 * u, 3 + 13 * u, -12 - 12 * u]), look: add(MT, [-0.6, 0.6, -5.8]), fov: 46 + 6 * u, roll: 0 }; } }],
  // 24 the temple of Themis; the goddess appears
  24: [{ f: S(24), s: fr(MT, [0.3, 2.0, -0.8], [0, 2.1, 8.0], S(24), 0.0022, { fov: 46 }) },
    { f: F("Themis") - 6, dur: 22, s: fr(MT, [0.2, 2.2, 1.6], [0, 2.0, 5.9], F("Themis") - 6, 0.002, { fov: 44, roll: 0.03 }) }],
  // 25 Themis speaks; "throw the bones": cut to the veiled couple
  25: [{ f: S(25), s: fr(MT, [0.3, 2.3, 2.6], [0.05, 2.05, 5.9], S(25), 0.0025, { fov: 42 }) },
    { f: F("throw the bones") - 2, cut: true, s: fr(MT, [0.0, 1.85, -0.9], [0.0, 1.3, 4.6], F("throw the bones") - 2, 0.003, { fov: 42, roll: 0.04 }, 0.006, 25) }],
  // 26 Pyrrha refuses
  26: [{ f: S(26), s: fr(MT, [0.5, 1.8, 0.9], [0.7, 1.35, 4.6], S(26), 0.003, { fov: 40, roll: -0.035 }) }],
  // 27 Deucalion's idea; "Earth": he points at the ground
  27: [{ f: S(27), s: fr(MT, [-0.5, 1.8, 0.9], [-0.75, 1.35, 4.6], S(27), 0.003, { fov: 40 }) },
    { f: F("the Earth") - 8, dur: 18, s: fr(MT, [-0.4, 1.75, 0.4], [-0.7, 1.05, 4.6], F("the Earth") - 8, 0.002, { fov: 44, roll: 0.035 }) }],
  // 28 her bones are the stones: he holds one up
  28: [{ f: S(28), s: fr(MT, [-0.35, 1.85, 1.0], [-0.55, 1.45, 4.6], S(28), 0.003, { fov: 40, roll: -0.04 }, 0.007, 25) }],
  // 29 / 30 over-the-shoulder throws: each stone pops up as a person
  29: [{ f: S(29), s: fr(MT, [-5.6, 1.7, -0.6], [-1.0, 1.15, 0.6], S(29), 0.0022, { fov: 46 }) }],
  30: [{ f: S(30), s: fr(MT, [5.6, 1.7, -0.6], [1.0, 1.15, 0.6], S(30), 0.0022, { fov: 46 }) }],
  // 31 a crowd of stone people; "rock": one knocks on his own head
  31: [{ f: S(31), s: fr(MT, [0.2, 1.9, -6.0], [0, 1.25, 0.0], S(31), 0.002, { fov: 48 }) },
    { f: F("We're made") - 2, cut: true, s: fr(MT, [-0.6, 1.8, -2.2], [-0.5, 1.5, 0.4], F("We're made") - 2, 0.0025, { fov: 40, roll: 0.04 }, 0.006, 25) }],
  // 32 golden: the town rebuilt, Deucalion, Pyrrha and baby Hellen
  32: [{ f: S(32), s: fr(TW, [0.2, 1.5, -4.0], [0.15, 0.8, 2.3], S(32), 0.0025, { fov: 44 }) }],
  // 33 the Hellenes cheer
  33: [{ f: S(33), s: fr(TW, [0, 2.2, -8.6], [0, 1.45, 3.0], S(33), 0.002, { fov: 48 }) },
    { f: F("Hellenes") - 8, dur: 20, s: fr(TW, [0, 2.0, -6.8], [0, 1.5, 3.0], F("Hellenes") - 8, 0.002, { fov: 46, roll: -0.03 }) }],
  // 34 Zeus on his cloud: facepalm
  34: [{ f: S(34), s: fr(SK, [-0.3, 2.0, -0.8], [0, 1.65, 3.6], S(34), 0.003, { fov: 40, roll: 0.03 }) }],
  // 35 end: Prometheus, chained on his crag, grins
  35: [{ f: S(35), s: fr(CR, [1.4, 2.3, -4.6], [0, 1.7, 1.0], S(35), 0.0022, { fov: 46 }) },
    { f: F("stole his fire") - 8, dur: 20, s: fr(CR, [0.3, 1.9, -2.4], [0, 1.65, 1.0], F("stole his fire") - 8, 0.0015, { fov: 42, roll: -0.03 }) }],
};

// ---------------- impact kicks: flip sign every frame, decay over 7 f ----------------
const KICK_PH: [string, number, number][] = [
  ["drowned", 1, 0.8], ["Really bad", 1, 0.6], ["thunderbolts", 1, 1.0], ["a wolf", 1, 0.7], ["ablaze", 1, 0.6],
  ["every river", 1, 0.8], ["bumped", 1, 1.0], ["We're made", 1, 0.5],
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
  { f: 0, cInf: 0 },
  { f: S(2), cInf: 12, focus: at(TW, [0, W.town + 1.1, 2.0]) },
  { f: S(3), cInf: 8, focus: at(TW, [-1.9, 1.6, 2.8]) },
  { f: S(4), cInf: 13, focus: at(TW, [0.6, 1.6, 2.2]) },
  { f: S(5), cInf: 7, focus: at(TW, [0.3, 1.6, 1.0]) },
  { f: S(6), cInf: 8, focus: at(HA, [0, 1.9, 4.4]) },
  { f: F("really a god") - 8, dur: 18, cInf: 12, focus: at(HA, [0, 2.0, 4.4]) },
  { f: S(7), cInf: 8, focus: at(HA, [0.3, 1.6, 0.9]) },
  { f: F("for dinner") - 2, cInf: 13, focus: at(HA, [1.15, 1.7, 0.35]) },
  { f: S(8), cInf: 0 },
  { f: S(9), cInf: 10, focus: at(HA, [-0.6, 1.0, -0.6]) },
  { f: S(10), cInf: 14, focus: at(SK, [0, 1.75, 4.4]) },
  { f: S(11), cInf: 8, focus: at(SK, [0, 1.8, 3.6]) },
  { f: S(12), cInf: 13, focus: at(SK, [0, 1.75, 3.6]) },
  { f: S(13), cInf: 0 },
  { f: S(14), cInf: 9, focus: at(TW, [4.2, 2.3, -27.6]) },
  { f: S(15), cInf: 0 },
  { f: S(16), cInf: 12, focus: at(TW, [0, W.town + 0.4, 1.8]) },
  { f: S(17), cInf: 9, focus: at(TW, [-8.8, 1.6, 8.1]) },
  { f: S(18), cInf: 7, focus: at(TW, [-8.6, 1.2, 6.8]) },
  { f: S(19), cInf: 12, focus: at(SEA, [0, W.mount + 1.1, 1.5]) },
  { f: S(20), cInf: 0 },
  { f: S(21), cInf: 5, focus: at(MT, [-0.8, -0.8, -8.6]) },
  { f: S(22), cInf: 10, focus: at(MT, [-0.6, 1.5, -6.6]) },
  { f: S(23), cInf: 0 },
  { f: S(24), cInf: 6, focus: at(MT, [0, 1.6, 5.0]) },
  { f: F("Themis") - 6, dur: 22, cInf: 10, focus: at(MT, [0, 2.3, 5.9]) },
  { f: S(25), cInf: 13, focus: at(MT, [0, 2.3, 5.9]) },
  { f: F("throw the bones") - 2, cInf: 12, focus: at(MT, [0, 1.6, 4.6]) },
  { f: S(26), cInf: 13, focus: at(MT, [0.75, 1.6, 4.6]) },
  { f: S(27), cInf: 13, focus: at(MT, [-0.8, 1.65, 4.6]) },
  { f: S(28), cInf: 14, focus: at(MT, [-0.8, 1.6, 4.6]) },
  { f: S(29), cInf: 6, focus: at(MT, [-1.0, 1.3, 0.6]) },
  { f: S(30), cInf: 6, focus: at(MT, [1.0, 1.3, 0.6]) },
  { f: S(31), cInf: 0 },
  { f: F("We're made") - 2, cInf: 12, focus: at(MT, [-0.5, 1.6, 0.4]) },
  { f: S(32), cInf: 11, focus: at(TW, [0.2, 1.3, 2.4]) },
  { f: S(33), cInf: 0 },
  { f: S(34), cInf: 14, focus: at(SK, [0, 1.9, 3.6]) },
  { f: S(35), cInf: 8, focus: at(CR, [0, 1.75, 1.0]) },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
