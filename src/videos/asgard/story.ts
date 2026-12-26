// Timeline of "The Fortification of Asgard". Every cut and camera key is anchored to a phrase of the narration
// (timing.ts = the script's words with their times in the final voice.wav), so the picture follows the voice exactly.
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
export const T = (phrase: string, nth = 1) => SW[wordIx(phrase, nth)].s;
export const F = (phrase: string, nth = 1) => Math.round(T(phrase, nth) * FPS);
export const TE = (phrase: string, nth = 1) => { const i = wordIx(phrase, nth), n = phrase.split(/\s+/).filter((w) => norm(w)).length; return SW[i + n - 1].e; };

export const TOTAL = Math.ceil((VOICE_END + 1.0) * FPS);

// ---------------- sets ----------------
export type SetName = "asgard" | "jotun" | "east" | "forest" | "meadow";
/** Asgard: the ring wall's centre and radius; the gate gap faces -z (at z = -WALL_R) */
export const WALL_C: V3 = [0, 0, 0];
export const WALL_R = 24;
export const GATE_HALF = 0.075; // half-angle of the gate gap (radians): ~3.6 m opening
export const GATE: V3 = [0, 0, -WALL_R];
/** the council place in front of the hall */
export const COUNCIL: V3 = [0, 0, -3];

// ---------------- shots ----------------
export type ShotDef = { id: number; a: number; b: number; light: LightName; set: SetName; sunAz?: number; sunEl?: number; moon?: V3 };
const START: [number, LightName, SetName, string | null][] = [
  [1, "golden", "asgard", null],
  [2, "day", "asgard", "Asgard, home"],
  [3, "day", "jotun", "and the giants"],
  [4, "day", "asgard", "Then a stranger"],
  [5, "day", "asgard", "His price"],
  [6, "day", "asgard", "The gods made"],
  [7, "day", "asgard", "One winter"],
  [8, "day", "asgard", "The builder agreed"],
  [9, "day", "asgard", "And Loki said"],
  [10, "day", "asgard", "The builder also"],
  [11, "day", "east", "Thor was away"],
  [12, "night", "asgard", "Then the work"],
  [13, "day", "asgard", "It did half"],
  [14, "golden", "asgard", "Three days before"],
  [15, "day", "asgard", "Now the gods"],
  [16, "day", "asgard", "Everyone looked"],
  [17, "day", "asgard", "Fix it"],
  [18, "night", "forest", "That night"],
  [19, "night", "forest", "Svadilfari ran"],
  [20, "golden", "asgard", "Luckily, the gate"],
  [21, "golden", "asgard", "Unluckily for"],
  [22, "day", "asgard", "So the gods called"],
  [23, "day", "asgard", "Thor came home#3"],
  [24, "day", "asgard", "And paid the builder"],
  [25, "day", "asgard", "It's the oldest"],
  [26, "day", "meadow", "As for that mare"],
  [27, "golden", "meadow", "Sleipnir. The best"],
  [28, "day", "meadow", "Because the mare"],
  [29, "day", "meadow", "His plan saved"],
];
const FS = (ph: string) => { const [w, n] = ph.split("#"); return F(w, n ? Number(n) : 1); };
export const SHOTS: ShotDef[] = START.map(([id, light, set, ph], i) => {
  const a = ph ? Math.max(0, FS(ph) - 2) : 0;
  const next = START[i + 1];
  const b = next ? Math.max(0, FS(next[3]!) - 2) : TOTAL;
  return { id, a, b, light, set };
});
// per-shot sun tweaks: golden gate shots backlit from the east, night moons placed off the faces
SHOTS[0].sunAz = 20; SHOTS[0].sunEl = 9;
SHOTS[11].moon = [0.4, 0.45, 0.8];
SHOTS[17].moon = [-0.35, 0.5, 0.8];
SHOTS[18].moon = [0.35, 0.5, 0.8];
for (const i of [19, 20]) { SHOTS[i].sunAz = -25; SHOTS[i].sunEl = 6; }
SHOTS[26].sunAz = 30; SHOTS[26].sunEl = 26;
SHOTS[13].sunAz = 70; SHOTS[13].sunEl = 38; // golden aerial: light the grass inside the ring
/** crossfades at time / place changes, a white flash after the hook */
export const XFADE: Record<number, number> = { 3: 8, 11: 8, 12: 10, 14: 10, 18: 10, 20: 12, 22: 8, 26: 12, 27: 8, 28: 8 };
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
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const fr = (o: V3, pos: V3, look: V3, f0: number, rate = 0.0025, rest: Partial<Cam> = {}, punch = 0, n = 35) =>
  (f: number) => dolly(add(o, pos), add(o, look), pushK(f, f0, rate, punch, n), rest);
const S = (i: number) => SHOTS[i - 1].a;
const O: V3 = [0, 0, 0];
const G = GATE, C = COUNCIL;

// staging spots shared with scenes.ts
export const SPOT = {
  /** outside the gate, where the builder (and the giant) stands */
  gateOut: add(GATE, [0, 0, -3.2]) as V3,
  /** the stallion's lane along the wall, inside */
  lane: add(GATE, [5, 0, 6]) as V3,
};

// Aim rule (vertical 9:16, captions at 64-76 % height): the look point sits ~0.15-0.3 m BELOW the subject's eyes, so
// faces land in the upper-middle of the frame and never under a caption. Eye heights: Loki ~1.6, Freyja ~1.55,
// Odin / Thor ~1.8, builder ~1.95, giant ~4.4 m. With cameras looking +z, +x is screen LEFT.
const CAMS: Record<number, Key[]> = {
  // 1 hook (golden): straight on at the gate gap between the towers; the builder in front; "hammer": Thor's swing CU
  1: [
    { f: 0, s: fr(G, [1.4, 2.0, -15], [0, 2.2, -2.5], 0, 0.0022, { fov: 46, roll: -0.03 }) },
    { f: F("a goddess") - 14, dur: 28, s: fr(G, [0.9, 1.9, -10.5], [0.1, 1.85, -3.0], F("a goddess") - 14, 0.002, { fov: 42 }) },
    { f: F("hammer") - 2, cut: true, s: fr(G, [-1.6, 1.9, -8.6], [-1.1, 1.75, -4.4], F("hammer") - 2, 0.003, { fov: 42, roll: 0.045 }, 0.007, 20) },
  ],
  // 2 aerial of the plateau: the hall, no wall at all
  2: [{ f: S(2), s: fr(O, [16, 22, -46], [0, 2, 2], S(2), 0.0018, { fov: 44 }) },
    { f: F("had no wall") - 10, dur: 30, s: fr(O, [10, 9, -36], [0, 2.5, -14], F("had no wall") - 10, 0.0018, { fov: 46, roll: -0.03 }) }],
  // 3 the giants behind the ridge
  3: [{ f: S(3), s: fr(O, [2, 2.0, -8], [0, 9, 60], S(3), 0.0018, { fov: 40 }) },
    { f: F("not friendly") - 8, dur: 20, s: fr(O, [1.5, 2.4, -2], [0, 10.5, 60], F("not friendly") - 8, 0.0015, { fov: 34, roll: 0.035 }) }],
  // 4 the stranger walks up to the council (seen from the side)
  4: [{ f: S(4), s: fr(C, [0.6, 2.0, -15], [0.8, 1.5, -4.5], S(4), 0.002, { fov: 44 }) },
    { f: F("no giant") - 12, dur: 26, s: fr(C, [0.5, 1.9, -11.5], [0.4, 1.6, -5.0], F("no giant") - 12, 0.0022, { fov: 40, roll: 0.03 }) }],
  // 5 his price: builder MS; "Freyja" cut to her CU; "Plus the sun" back to him, the icons pop
  5: [
    { f: S(5), s: fr(C, [1.0, 2.1, -9.6], [0.3, 1.75, -5.0], S(5), 0.0025, { fov: 38 }) },
    { f: F("Freyja") - 2, cut: true, s: fr(C, [-1.7, 1.6, -2.0], [-2.2, 1.4, 1.0], F("Freyja") - 2, 0.0025, { fov: 38, roll: -0.035 }, 0.006, 25) },
    { f: F("Plus the sun") - 2, cut: true, s: fr(C, [0.4, 2.3, -11.4], [0.2, 2.4, -5.0], F("Plus the sun") - 2, 0.0025, { fov: 42 }) },
    { f: F("And the moon") - 2, dur: 14, s: fr(C, [0.4, 2.4, -10.2], [0.2, 2.5, -5.0], F("And the moon") - 2, 0.002, { fov: 42, roll: 0.04 }, 0.006, 25) },
  ],
  // 6 the gods' huddle (smug)
  6: [{ f: S(6), s: fr(C, [0.4, 3.2, -5.4], [0, 1.4, 0.6], S(6), 0.0025, { fov: 42 }) },
    { f: F("never meet") - 10, dur: 22, s: fr(C, [0.3, 2.7, -4.4], [0, 1.45, 0.6], F("never meet") - 10, 0.002, { fov: 40, roll: -0.035 }) }],
  // 7 Odin's terms, one punch per clause
  7: [
    { f: S(7), s: fr(C, [0.5, 2.0, -2.0], [0.2, 1.6, 1.6], S(7), 0.003, { fov: 40 }, 0.006, 25) },
    { f: F("No help") - 2, cut: true, s: fr(C, [-1.4, 1.9, -3.8], [0.1, 1.5, 1.6], F("No help") - 2, 0.0025, { fov: 44, roll: 0.03 }) },
    { f: F("If any part") - 2, cut: true, s: fr(C, [1.4, 2.0, -3.0], [0.2, 1.6, 1.6], F("If any part") - 2, 0.0022, { fov: 42, roll: -0.03 }) },
    { f: F("he'd get nothing") - 2, dur: 16, s: fr(C, [0.7, 1.95, -1.6], [0.2, 1.6, 1.6], F("he'd get nothing") - 2, 0.002, { fov: 40, roll: 0.04 }, 0.006, 25) },
  ],
  // 8 the builder agrees; "his horse": wide reveal of the huge stallion beside him
  8: [
    { f: S(8), s: fr(C, [0.8, 2.1, -10.4], [0.3, 1.75, -5.6], S(8), 0.0025, { fov: 38 }) },
    { f: F("his horse") - 2, cut: true, s: fr(C, [1.8, 1.3, -18.5], [1.4, 2.4, -5.0], F("his horse") - 2, 0.002, { fov: 44, roll: -0.035 }, 0.005, 30) },
  ],
  // 9 Loki CU
  9: [{ f: S(9), s: fr(C, [2.2, 1.7, -1.0], [2.4, 1.4, 2.0], S(9), 0.003, { fov: 38 }) },
    { f: F("What can") - 8, dur: 18, s: fr(C, [2.25, 1.7, -0.4], [2.4, 1.42, 2.0], F("What can") - 8, 0.0022, { fov: 38, roll: 0.04 }) }],
  // 10 the oath: the gods raise their hands, the builder in front
  10: [{ f: S(10), s: fr(C, [-4.4, 2.0, -11.5], [0, 1.5, -2.2], S(10), 0.0022, { fov: 44 }) },
    { f: F("even if Thor") - 10, dur: 24, s: fr(C, [-2.6, 2.1, -9.8], [-0.2, 1.7, -4.8], F("even if Thor") - 10, 0.002, { fov: 42, roll: 0.03 }) }],
  // 11 the east: Thor and the trolls
  11: [{ f: S(11), s: fr(O, [0.4, 2.0, -7.0], [0, 1.2, 2.4], S(11), 0.0025, { fov: 46 }) },
    { f: F("fighting trolls") - 2, cut: true, s: fr(O, [2.4, 1.5, -4.2], [-0.6, 1.7, 2.8], F("fighting trolls") - 2, 0.003, { fov: 42, roll: -0.04 }, 0.006, 25) }],
  // 12 night, snow: the stallion hauls boulders along the rising wall
  12: [{ f: S(12), s: fr(G, [10, 4.0, -6], [4, 1.6, 7], S(12), 0.0022, { fov: 46 }) },
    { f: F("huge rocks") - 10, dur: 26, s: fr(G, [8, 2.2, 0.5], [4.5, 1.5, 7.5], F("huge rocks") - 10, 0.0022, { fov: 42, roll: -0.03 }) }],
  // 13 the comparison: builder with one rock, horse with three
  13: [{ f: S(13), s: fr(G, [1.3, 2.2, -3.4], [1.3, 1.5, 6.8], S(13), 0.0025, { fov: 48 }) },
    { f: F("as the builder") - 4, dur: 22, s: fr(G, [0.2, 2.0, 0.4], [0.5, 1.7, 6.4], F("as the builder") - 4, 0.0025, { fov: 42, roll: 0.035 }) }],
  // 14 golden aerial: the wall done; "Except the gate": low on the gap
  14: [{ f: S(14), s: fr(O, [-30, 34, -58], [0, 0, -2], S(14), 0.0016, { fov: 44 }) },
    { f: F("Except the gate") - 2, cut: true, s: fr(G, [1.4, 1.3, -14], [0, 3.0, 0], F("Except the gate") - 2, 0.0025, { fov: 44, roll: -0.04 }, 0.006, 25) }],
  // 15 panic: the gods
  15: [{ f: S(15), s: fr(C, [0, 2.1, -6.4], [0, 1.45, 0.6], S(15), 0.003, { fov: 46 }, 0.006, 25) },
    { f: F("Who had gambled") - 2, cut: true, s: fr(C, [-1.8, 1.6, -1.8], [-2.2, 1.4, 1.0], F("Who had gambled") - 2, 0.0025, { fov: 38, roll: 0.035 }) }],
  // 16 every head turns to Loki
  16: [{ f: S(16), s: fr(C, [-0.2, 2.2, -7.2], [1.2, 1.4, 2.0], S(16), 0.003, { fov: 50 }, 0.006, 30) }],
  // 17 Odin points the spear: "Fix it"; "or die": Loki
  17: [{ f: S(17), s: fr(C, [-0.6, 1.9, -2.6], [0.4, 1.6, 1.6], S(17), 0.003, { fov: 44, roll: 0.04 }, 0.007, 25) },
    { f: F("or die") - 2, cut: true, s: fr(C, [2.1, 1.7, -0.8], [2.4, 1.4, 2.0], F("or die") - 2, 0.003, { fov: 38, roll: -0.04 }, 0.006, 25) }],
  // 18 night forest: builder and horse on the track; the mare comes out of the woods on the screen left (+x)
  18: [{ f: S(18), s: fr(O, [-2.6, 2.0, -11.5], [-2.4, 1.4, 0], S(18), 0.0022, { fov: 48 }) },
    { f: F("a mare") - 12, dur: 26, s: fr(O, [0.6, 2.2, -12.5], [0.6, 1.4, -0.2], F("a mare") - 12, 0.0022, { fov: 50, roll: -0.03 }) }],
  // 19 the chase; "All night long": the builder alone with the empty rope
  19: [{ f: S(19), s: fr(O, [1.6, 2.0, -12], [2.2, 1.4, 0], S(19), 0.002, { fov: 50 }) },
    { f: F("All night long") - 2, cut: true, s: fr(O, [-2.2, 1.9, -4.8], [-2.0, 1.75, 0], F("All night long") - 2, 0.0028, { fov: 42, roll: 0.035 }) }],
  // 20 dawn at the gap
  20: [{ f: S(20), s: fr(G, [-1.6, 1.7, -12.5], [0, 2.0, -1.5], S(20), 0.0025, { fov: 44 }) }],
  // 21 the builder loses his temper; "a mountain giant": pull back for the reveal
  21: [{ f: S(21), s: fr(G, [0.4, 2.1, -8.4], [0, 1.8, -3.2], S(21), 0.003, { fov: 40 }, 0.006, 25) },
    { f: F("a mountain giant") - 2, cut: true, s: fr(G, [2.5, 1.4, -21], [0, 4.4, -3.2], F("a mountain giant") - 2, 0.0022, { fov: 48, roll: -0.04 }, 0.005, 25) }],
  // 22 Heimdall blows the horn; "Remember that oath": the gods, sheepish
  22: [{ f: S(22), s: fr(G, [1.0, 1.9, 1.2], [1.0, 1.5, 9.2], S(22), 0.0025, { fov: 50 }) },
    { f: F("Remember that oath") - 2, cut: true, s: fr(G, [1.6, 1.9, 2.6], [1.0, 1.5, 9.2], F("Remember that oath") - 2, 0.0025, { fov: 46, roll: 0.035 }) }],
  // 23 Thor arrives in front of the giant
  23: [{ f: S(23), s: fr(G, [-1.0, 0.7, -17.5], [0, 2.9, -5.0], S(23), 0.003, { fov: 52, roll: 0.04 }, 0.007, 25) }],
  // 24 wages: Thor squares up to the giant; "With his hammer": the hit
  24: [
    { f: S(24), s: fr(G, [1.0, 0.7, -17.5], [0, 2.9, -4.5], S(24), 0.0022, { fov: 52 }) },
    { f: F("Not with the sun") - 10, dur: 22, s: fr(G, [0.8, 0.8, -17], [0, 3.1, -4.0], F("Not with the sun") - 10, 0.002, { fov: 52, roll: -0.03 }) },
    { f: F("With his hammer") - 2, cut: true, s: fr(G, [-1.0, 0.7, -17], [0, 2.9, -4.0], F("With his hammer") - 2, 0.003, { fov: 50, roll: 0.045 }, 0.007, 25) },
  ],
  // 25 the oldest trick: the gods in the gap, grinning
  25: [{ f: S(25), s: fr(G, [0.4, 2.0, -6.8], [0.3, 1.5, 2.6], S(25), 0.0022, { fov: 50 }) },
    { f: F("never gets done") - 10, dur: 22, s: fr(G, [0.3, 1.9, -5.0], [0.3, 1.5, 2.6], F("never gets done") - 10, 0.002, { fov: 44, roll: 0.035 }) }],
  // 26 the meadow: the mare and the foal; "eight legs": low on the foal
  26: [{ f: S(26), s: fr(O, [-1.6, 1.7, -8.4], [0.2, 1.1, 2.2], S(26), 0.0022, { fov: 44 }) },
    { f: F("eight legs") - 2, cut: true, s: fr(O, [1.2, 1.0, -3.6], [1.2, 0.35, 2.4], F("eight legs") - 2, 0.003, { fov: 40, roll: -0.035 }, 0.006, 25) }],
  // 27 Odin rides Sleipnir (golden)
  27: [{ f: S(27), s: fr(O, [-4.5, 1.6, -10], [0, 1.3, 3], S(27), 0.0022, { fov: 44 }) },
    { f: F("ridden by Odin") - 10, dur: 24, s: fr(O, [-2.6, 2.0, -6.8], [0.4, 1.6, 3], F("ridden by Odin") - 10, 0.002, { fov: 42, roll: 0.035 }) }],
  // 28 the reveal: the mare was Loki
  28: [{ f: S(28), s: fr(O, [-0.2, 1.8, -7.6], [0.3, 1.3, 2.2], S(28), 0.003, { fov: 42 }, 0.006, 30) }],
  // 29 Loki, the foal and the last line
  29: [{ f: S(29), s: fr(O, [0.2, 1.8, -6.4], [0.2, 1.3, 2.2], S(29), 0.0025, { fov: 42 }) },
    { f: F("It also made") - 6, dur: 26, s: fr(O, [-0.2, 1.75, -3.6], [-0.4, 1.4, 2.2], F("It also made") - 6, 0.002, { fov: 40, roll: 0.04 }, 0.005, 30) }],
};

// ---------------- impact kicks: flip sign every frame, decay over 7 f ----------------
const KICK_PH: [string, number, number][] = [
  ["hammer", 1, 1.2], ["moon", 1, 0.6], ["One winter", 1, 0.5], ["No help", 1, 0.5], ["nothing", 1, 0.6],
  ["horse", 1, 0.8], ["fighting trolls", 1, 0.9], ["Except", 1, 0.6], ["Loki", 3, 0.6], ["cruel death", 1, 0.8],
  ["a mountain giant", 1, 1.2], ["Thor came home", 3, 1.0], ["hammer", 2, 1.4], ["eight legs", 1, 0.6], ["mother", 1, 0.6],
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
  { f: 0, cInf: 5, focus: at(G, [0, 2.4, -3.2]) },
  { f: F("hammer") - 2, cInf: 12, focus: at(G, [-1.4, 1.8, -4.4]) },
  { f: S(2), cInf: 0 },
  { f: S(4), cInf: 4, focus: at(C, [0, 1.8, -4.5]) },
  { f: S(5), cInf: 12, focus: at(C, [0.3, 2.6, -5.0]) },
  { f: F("Freyja") - 2, cInf: 14, focus: at(C, [-2.2, 1.85, 1.0]) },
  { f: F("Plus the sun") - 2, cInf: 10, focus: at(C, [0.2, 2.6, -5.0]) },
  { f: S(6), cInf: 8, focus: at(C, [0, 1.8, 0.6]) },
  { f: S(7), cInf: 13, focus: at(C, [0.2, 2.35, 1.6]) },
  { f: F("No help") - 2, cInf: 10, focus: at(C, [0.1, 2.3, 1.6]) },
  { f: S(8), cInf: 11, focus: at(C, [0.3, 2.6, -5.6]) },
  { f: F("his horse") - 2, cInf: 0 },
  { f: S(9), cInf: 14, focus: at(C, [2.4, 2.0, 2.0]) },
  { f: S(10), cInf: 5, focus: at(C, [0, 2.0, -2.2]) },
  { f: S(11), cInf: 6, focus: at(O, [0, 2.0, 2.0]) },
  { f: S(12), cInf: 0 },
  { f: S(13), cInf: 7, focus: at(G, [2.6, 1.8, 6.4]) },
  { f: S(14), cInf: 0 },
  { f: S(15), cInf: 9, focus: at(C, [0, 1.9, 0.6]) },
  { f: F("Who had gambled") - 2, cInf: 14, focus: at(C, [-2.2, 1.85, 1.0]) },
  { f: S(16), cInf: 6, focus: at(C, [1.2, 1.8, 2.0]) },
  { f: S(17), cInf: 12, focus: at(C, [-0.4, 2.35, 1.4]) },
  { f: F("or die") - 2, cInf: 14, focus: at(C, [2.4, 2.0, 2.0]) },
  { f: S(18), cInf: 5, focus: at(O, [-2.0, 1.6, 0]) },
  { f: S(19), cInf: 4 },
  { f: F("All night long") - 2, cInf: 12, focus: at(O, [-2.0, 1.8, 0]) },
  { f: S(20), cInf: 6, focus: at(G, [0, 2.4, -3.2]) },
  { f: S(21), cInf: 12, focus: at(G, [0, 2.6, -3.2]) },
  { f: F("a mountain giant") - 2, cInf: 0 },
  { f: S(22), cInf: 8, focus: at(G, [0.6, 1.7, 9.0]) },
  { f: S(23), cInf: 3, focus: at(G, [0.2, 2.0, -10.5]) },
  { f: S(24), cInf: 3, focus: at(G, [0.1, 2.6, -8.0]) },
  { f: F("With his hammer") - 2, cInf: 0 },
  { f: S(25), cInf: 8, focus: at(G, [0, 2.1, 2.4]) },
  { f: S(26), cInf: 6, focus: at(O, [0, 1.3, 2.2]) },
  { f: F("eight legs") - 2, cInf: 12, focus: at(O, [1.0, 0.8, 2.4]) },
  { f: S(27), cInf: 4, focus: at(O, [0, 2.4, 3]) },
  { f: S(28), cInf: 9, focus: at(O, [-0.4, 1.6, 2.2]) },
  { f: S(29), cInf: 10, focus: at(O, [-0.4, 1.7, 2.2]) },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
