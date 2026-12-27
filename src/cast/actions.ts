// How the cast moves: a small pose library, a pose timeline, a run and a walk with planted feet, and a contact check.
// A blow is always the same five beats, so it reads on a phone: READY, WIND-UP (held 8-12 frames), STRIKE (2 frames),
// CONTACT (2-3 frozen frames, on or just before the word), then a REACTION that is bigger than the blow.
import { P2, Pose, STAND, pose, blend, tipAt, handAt } from "./rig";
import { BIBLE, CastName, PROPS } from "./bible";

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const EASE = {
  io: (u: number) => u * u * (3 - 2 * u),
  in: (u: number) => u * u * u,
  out: (u: number) => 1 - (1 - u) ** 3,
  back: (u: number) => 1 + 2.4 * (u - 1) ** 3 + 1.4 * (u - 1) ** 2, // goes a little too far, then settles
  snap: (u: number) => (u < 1 ? u * u : 1),
};
export type Ease = keyof typeof EASE;
/** at time t the pose is fully reached; it takes `dur` seconds to get there from the key before */
export type PoseKey = { t: number; p: Pose; dur?: number; ease?: Ease };
export const play = (keys: PoseKey[], t: number): Pose => {
  let cur = keys[0].p;
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i], d = k.dur ?? 0.25, a = k.t - d;
    if (t <= a) break;
    cur = blend(cur, k.p, clamp01(EASE[k.ease ?? "io"](clamp01((t - a) / d))));
  }
  return cur;
};
/** small life on top of any pose: breathing, a slow head turn; blinks every 1.5-3.5 s */
export const alive = (p: Pose, t: number, seed: number, amount = 1): Pose => {
  const b = Math.sin(t * 2.6 + seed * 1.7), n = Math.floor(t / 2.3 + seed * 0.37), at = (n - seed * 0.37 + 0.35 + 0.3 * Math.sin(n * 7.3 + seed)) * 2.3;
  return { ...p, crouch: p.crouch + 2.2 * b * amount, lean: p.lean + 0.012 * Math.sin(t * 1.7 + seed) * amount, head: p.head + 0.035 * Math.sin(t * 1.1 + seed * 2.1) * amount,
    hands: [[p.hands[0][0], p.hands[0][1] + 2.5 * b * amount], [p.hands[1][0], p.hands[1][1] + 2.5 * b * amount]], blink: Math.max(p.blink, t > at && t < at + 0.12 ? 1 : 0) };
};

// ---------------- poses (hands from the hips, feet from the ground point; facing +x) ----------------
const M = (angle: number) => ({ prop: "mjolnir", angle }), H = (angle: number) => ({ prop: "hone", angle });
export const POSE = {
  stand: STAND,
  // Thor
  ready: pose({ lean: 0.1, crouch: 20, feet: [[-54, 0], [44, 0]], hands: [[-44, -56], [72, -54]], hold: [null, M(0.5)], mood: "angry" }),
  windup: pose({ lean: -0.4, crouch: 30, head: 0.24, feet: [[-60, 0], [56, 0]], hands: [[88, -86], [-92, -132]], elbow: [-1, 1], hold: [null, M(-1.0)], mood: "angry", front: 0 }),
  strike: pose({ lean: 0.44, crouch: 22, feet: [[-88, -3], [60, 0]], toe: [0.5, 0], hands: [[-74, -62], [112, -92]], elbow: [1, 1], hold: [null, M(1.35)], mood: "roar" }),
  thrown: pose({ lean: 0.5, crouch: 30, feet: [[-92, -5], [64, 0]], toe: [0.6, 0], hands: [[-80, -70], [122, -54]], elbow: [1, 1], mood: "roar" }),
  watch: pose({ lean: 0.16, crouch: 16, head: -0.12, feet: [[-56, 0], [46, 0]], hands: [[-52, -34], [66, -40]], mood: "angry" }),
  hit: pose({ lean: -0.62, crouch: 30, head: -0.4, feet: [[-30, 0], [74, -26]], toe: [0, -0.7], hands: [[-96, -110], [84, -128]], elbow: [1, -1], mood: "pain" }),
  dizzy: pose({ lean: 0.04, crouch: 14, head: 0.16, feet: [[-34, 0], [34, 0]], hands: [[-56, -6], [84, -158]], elbow: [1, 1], mood: "dazed" }),
  lookUp: pose({ lean: -0.16, crouch: 8, head: -0.34, feet: [[-30, 0], [34, 0]], hands: [[-66, -64], [66, -72]], mood: "shock" }),
  flat: pose({ lean: 0, crouch: 0, spin: -Math.PI / 2, feet: [[-18, 0], [22, 0]], hands: [[-64, -48], [78, -64]], elbow: [1, -1], mood: "dazed" }),
  // the giant
  giantIdle: pose({ lean: 0.04, crouch: 10, feet: [[-46, 0], [46, 0]], hands: [[-92, -2], [92, -70]], hold: [null, H(0.35)], mood: "smug" }),
  knockA: pose({ lean: 0.02, crouch: 10, feet: [[-46, 0], [46, 0]], hands: [[-92, -2], [104, -176]], elbow: [1, -1], hold: [null, null], mood: "smug", head: 0.04 }),
  knockB: pose({ lean: -0.02, crouch: 12, feet: [[-46, 0], [46, 0]], hands: [[-92, -2], [74, -166]], elbow: [1, -1], hold: [null, null], mood: "smug", head: -0.12 }),
  giantRoar: pose({ lean: 0.2, crouch: 22, head: -0.16, feet: [[-70, 0], [58, 0]], hands: [[-124, -92], [128, -110]], elbow: [1, -1], hold: [null, H(0.9)], mood: "roar" }),
  overhead: pose({ lean: -0.34, crouch: 20, head: 0.16, feet: [[-62, 0], [60, 0]], hands: [[-72, -214], [-34, -232]], elbow: [1, -1], hold: [null, H(-0.7)], mood: "strain", front: 0 }),
  heaved: pose({ lean: 0.5, crouch: 32, feet: [[-88, -5], [70, 0]], toe: [0.5, 0], hands: [[96, 14], [136, -4]], elbow: [1, 1], mood: "roar", front: 2 }),
  uhOh: pose({ lean: -0.12, crouch: 14, head: -0.08, feet: [[-46, 0], [50, 0]], hands: [[-84, -86], [92, -96]], elbow: [1, -1], mood: "shock" }),
  // everyone
  heave: pose({ lean: -0.42, crouch: 42, feet: [[-56, 0], [48, 0]], hands: [[64, -30], [78, -22]], elbow: [-1, -1], mood: "strain", front: 2, sweat: 1 }),
  heaveUp: pose({ lean: -0.58, crouch: 26, head: -0.16, feet: [[-60, 0], [48, 0]], hands: [[60, -46], [74, -40]], elbow: [-1, -1], mood: "strain", front: 2, sweat: 1 }),
  sitDown: pose({ lean: -0.36, crouch: 104, feet: [[62, 0], [84, 0]], toe: [-0.5, -0.5], knee: [-1, -1], hands: [[-84, 16], [42, -40]], elbow: [1, 1], mood: "worried" }),
  shrug: pose({ lean: -0.05, crouch: 8, head: 0.14, hands: [[-92, -78], [92, -80]], elbow: [-1, 1], mood: "worried" }),
  cheer: pose({ lean: 0, crouch: 4, hands: [[-86, -176], [86, -178]], elbow: [1, -1], mood: "grin" }),
  liftOne: pose({ lean: 0, crouch: 4, head: -0.14, feet: [[-20, 0], [20, 0]], hands: [[-46, -26], [74, -170]], elbow: [1, 1], mood: "calm" }),
} satisfies Record<string, Pose>;

// ---------------- running and walking ----------------
/** distance covered in one full cycle (two steps), in character units: move the character by exactly this much */
export const RUN_STRIDE = 340, WALK_STRIDE = 168;
const foot = (u: number, reach: number, high: number, down: number): [P2, number] => {
  const x = u - Math.floor(u);
  if (x < down) { const k = x / down; return [[reach * (1 - 2 * k), 0], k > 0.75 ? 0.5 * (k - 0.75) * 4 : 0]; } // on the ground, sliding back exactly as fast as the body moves on
  const k = (x - down) / (1 - down);
  return [[reach * (-1 + 2 * EASE.io(k)), -high * Math.sin(Math.PI * k)], 0.9 * (1 - k) - 0.35 * k];
};
/** u = distance / RUN_STRIDE; both feet leave the ground twice per cycle */
export const run = (u: number, base: Partial<Pose> = {}): Pose => {
  const down = 0.32, r = (RUN_STRIDE * down) / 2, a = foot(u, r, 62, down), b = foot(u + 0.5, r, 62, down), s = Math.sin(u * 2 * Math.PI);
  return pose({ lean: 0.36, crouch: 8, lift: 16 * Math.max(0, -Math.cos((u - 0.16) * 4 * Math.PI)), feet: [a[0], b[0]], toe: [a[1], b[1]],
    hands: [[-8 - 78 * s, -58 + 14 * Math.abs(s)], [8 + 78 * s, -58 + 14 * Math.abs(s)]], elbow: [s > 0 ? 1 : -1, -1], head: -0.1 + 0.05 * Math.cos(u * 4 * Math.PI), mood: "roar", ...base });
};
/** u = distance / WALK_STRIDE */
export const walk = (u: number, base: Partial<Pose> = {}): Pose => {
  const down = 0.58, r = (WALK_STRIDE * down) / 2, a = foot(u, r, 22, down), b = foot(u + 0.5, r, 22, down), s = Math.sin(u * 2 * Math.PI);
  return pose({ lean: 0.07, crouch: 9 + 5 * Math.cos(u * 4 * Math.PI), feet: [a[0], b[0]], toe: [a[1] * 0.5, b[1] * 0.5], hands: [[-52 - 20 * s, -16], [52 + 20 * s, -16]], ...base });
};

// ---------------- contact ----------------
/** the business end of what a character holds (or the bare hand), in metres, for a character at (x, y) on screen axes:
 *  x to the right, y up. flip = facing left. SU metres per unit. */
export const SU = 0.0055;
export type Placed = { who: CastName; p: Pose; x: number; y: number; flip?: boolean; scale?: number };
const out = (o: Placed, q: P2): P2 => { const k = SU * (o.scale ?? BIBLE[o.who].size); return [o.x + (o.flip ? -1 : 1) * q[0] * k, o.y - q[1] * k]; };
export const tipOf = (o: Placed, hand: 0 | 1): P2 => out(o, tipAt(BIBLE[o.who].look, PROPS, o.p, hand));
export const handOf = (o: Placed, hand: 0 | 1): P2 => out(o, handAt(BIBLE[o.who].look, o.p, hand));
/** a blow or a grip that misses its target is a build error, not something to notice on YouTube */
export const mustTouch = (what: string, a: P2, b: P2, within: number) => {
  const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
  if (d > within) throw new Error(`contact missed: ${what} is ${d.toFixed(2)} m away (allowed ${within} m)`);
};
