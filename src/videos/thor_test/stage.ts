// Thor against Hrungnir, PRIVATE TEST: who does what, when, and where the camera is.
// Stage coordinates: X to the screen's right, Y up, Z away from the camera, metres. Characters stand in the plane they
// are given, so a hammer that touches a head on paper touches it on screen. Beats hang on the words in timing.ts.
import { SW } from "./timing";
import { LightName } from "./lights";
import { Pose, pose, blend, P2, STAND } from "../../cast/rig";
import { CastName, BIBLE } from "../../cast/bible";
import { POSE, PoseKey, play, alive, run as runPose, walk, RUN_STRIDE, WALK_STRIDE, SU, tipOf, handOf, mustTouch, clamp01, Placed } from "../../cast/actions";
import { CardLight, V3 } from "../../cast/light";
import { Burst } from "../../cast/cards";

export const FPS = 30;
const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9']/g, "");
export const T = (phrase: string, nth = 1) => {
  const p = phrase.split(" ").map(norm);
  let n = 0;
  for (let i = 0; i + p.length <= SW.length; i++) if (p.every((w, k) => norm(SW[i + k].w) === w) && ++n === nth) return SW[i].s;
  throw new Error(`stage.ts: "${phrase}" is not in the narration`);
};
const smooth = (u: number) => { const x = clamp01(u); return x * x * (3 - 2 * x); };
const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const between = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
const L = (a: number, b: number, u: number) => a + (b - a) * u;
const rnd = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

// ---------------- beats (seconds) ----------------
const cutDuel = T("Thor arrived") - 0.45, land = T("Loudly") + 0.24, giantAnswers = land + 1.2, windup = T("Thor threw") - 0.1, strike = T("threw his") + 0.04;
const giantWinds = T("Hrungnir threw") - 0.05, giantThrows = T("threw a") + 0.04;
const clash = T("The whetstone") - 0.2, chase = T("whetstone lost") + 1.1, crack = T("So did the") - 0.2;
const pat = T("stone head") + 0.12, whip = pat + 0.62, shard = whip + 0.42, topple = shard + 0.62, crash = T("But the giant") - 0.12;
const slip = T("leg") + 0.02, enter = T("So they") - 0.1, grip = T("nights old") + 0.05, liftUp = T("old") + 0.25, toss = liftUp + 0.62, thud = toss + 0.85;
export const TOTAL = Math.ceil((thud + 1.05) * FPS);
export const BEATS = { cutDuel, land, giantAnswers, windup, strike, giantWinds, giantThrows, clash, chase, crack, pat, shard, topple, crash, slip, enter, grip, liftUp, toss, thud, knocks: [T("made of"), T("stone. His"), T("stone. His") + 0.3], roar: T("Hrungnir. Thor"), heaves: [0, 1, 2].map((i) => T("and not") + i * 0.62) };
const B = BEATS;

/** impact freeze: three still frames on contact, then the lost tenth is caught up */
const FREEZE = [clash, crack, shard];
const warp = (t: number) => { for (const a of FREEZE) if (t > a && t < a + 0.35) return t < a + 0.1 ? a : a + (t - a - 0.1) * 1.4; return t; };

export const lightAt = (t: number): LightName => (t < cutDuel ? "golden" : t < crash ? "storm" : "day");
/** lightning: strength 0..1 of the flash lighting the whole scene */
const STRIKES = [cutDuel, cutDuel + 1.05, land, giantAnswers + 0.35, clash, crack];
export const flashAt = (t: number) => Math.max(0, ...STRIKES.map((a) => { const d = t - a; return d < 0 || d > 0.5 ? 0 : d < 0.07 ? 1 : d < 0.12 ? 0.25 : 0.7 * Math.exp(-(d - 0.12) * 9); }));
/** white frame on the biggest hits */
export const whiteAt = (t: number) => Math.max(0, ...[[clash, 0.55], [crack, 0.45], [cutDuel, 0.8]].map(([a, k]) => { const d = Math.round((t - a) * FPS); return d >= 0 && d < 4 ? k * [1, 0.7, 0.35, 0.12][d] : 0; }));

// ---------------- places ----------------
const TX = -4.2, GX = 4.2, CX = 40;           // Thor's spot, the giant's spot, the place he lies afterwards
const G = BIBLE.hrungnir.size, HIT_Y = 3.05;  // the hammer meets the head at this height
const heaveAt = (t: number) => { let k = 0; for (const h of B.heaves) if (t >= h) { const u = t - h; k = u < 0.16 ? smooth(u / 0.16) : u < 0.4 ? 1 : 1 - smooth((u - 0.4) / 0.16); } return t > slip ? 0 : k; };

// ---------------- cast on stage ----------------
export type Actor = Placed & { z: number; light: "warm" | "storm" | "dawn"; flash?: number; seed: number; shadow?: number };
const keys = (t: number, k: PoseKey[]) => play(k, t);
const P = POSE;

const thorAt = (t0: number): Actor => {
  const t = warp(t0), base = { who: "thor" as const, z: 0, light: "storm" as const, seed: 1 };
  if (t < land) { // charge, then a leap that lands on "Loudly"
    const jump = land - 0.52, v = (RUN_STRIDE * SU) * 2.7, xj = TX - 2.1;
    if (t < jump) { const x = xj - v * (jump - t); return { ...base, x, y: 0, p: runPose((x - xj) / (RUN_STRIDE * SU) + 0.55, { hold: [null, { prop: "mjolnir", angle: 2.05 + 0.25 * Math.sin(t * 17) }] }) }; }
    const u = between(t, jump, land);
    const air = pose({ lean: L(0.1, 0.35, u), crouch: 0, feet: [[-60, -40 + 30 * u], [40, -52 + 46 * u]], toe: [0.8, -0.2], hands: [[-80, -96], [L(-30, 96, u * u), L(-236, -40, u * u)]], elbow: [1, u > 0.7 ? 1 : -1], hold: [null, { prop: "mjolnir", angle: L(-0.5, 2.5, u * u) }], mood: "roar" });
    return { ...base, x: L(xj, TX, u), y: 7.2 * u * (1 - u), p: air, shadow: 1 - 1.6 * u * (1 - u) };
  }
  const slam = pose({ ...P.strike, lean: 0.62, crouch: 58, feet: [[-84, 0], [58, 0]], hands: [[-92, -72], [104, 78]], hold: [null, { prop: "mjolnir", angle: 2.5 }], squash: 0.08 });
  const wind2 = blend(P.windup, pose({ ...P.windup, lean: -0.5, crouch: 36, hands: [[92, -84], [-104, -84]], front: 0 }), smooth(between(t, windup, strike)));
  const p = keys(t, [{ t: land, p: slam }, { t: land + 0.5, p: pose({ ...slam, crouch: 48, squash: 0 }), dur: 0.4, ease: "out" }, { t: land + 0.85, p: P.ready, dur: 0.3, ease: "back" },
    { t: windup, p: wind2, dur: 0.42, ease: "back" }, { t: strike + 0.07, p: P.strike, dur: 0.08, ease: "snap" }, { t: strike + 0.12, p: P.thrown, dur: 0.05 }, { t: strike + 0.7, p: P.watch, dur: 0.4 },
    { t: shard + 0.06, p: P.hit, dur: 0.06, ease: "snap" }, { t: shard + 0.42, p: pose({ ...P.dizzy, shard: true }), dur: 0.26, ease: "back" }, { t: topple + 0.22, p: pose({ ...P.lookUp, shard: true }), dur: 0.2, ease: "back" }]);
  return { ...base, x: TX, y: 0, p: { ...alive(p, t, 1, t > windup - 0.4 && t < strike + 0.4 ? 0 : 1), shard: t0 >= shard }, flash: t0 >= shard && t0 < shard + 0.07 ? 0.8 : 0 };
};

const giantAt = (t0: number): Actor => {
  const t = warp(t0), a: Actor = { who: "hrungnir", x: t < cutDuel ? 0 : GX, y: 0, z: 0, flip: true, light: t < cutDuel ? "warm" : "storm", seed: 2, p: STAND };
  if (t < cutDuel) {
    const k: PoseKey[] = [{ t: 0, p: P.giantIdle }, { t: B.knocks[0] - 0.12, p: P.knockA, dur: 0.6 }];
    for (const n of B.knocks) k.push({ t: n, p: P.knockB, dur: 0.07, ease: "snap" }, { t: n + 0.17, p: P.knockA, dur: 0.12 });
    k.push({ t: T("His name"), p: P.giantIdle, dur: 0.4 }, { t: B.roar + 0.1, p: P.giantRoar, dur: 0.3, ease: "back" });
    const p = keys(t, k);
    return { ...a, p: alive(t > B.roar ? { ...p, head: p.head + 0.05 * Math.sin(t * 40) } : p, t, 2, 0.7) };
  }
  const gone = t0 >= crack, sway = 0.1 * Math.sin((t - crack) * 5.2);
  const p = keys(t, [{ t: cutDuel, p: P.giantIdle }, { t: giantAnswers + 0.3, p: P.giantRoar, dur: 0.35, ease: "back" }, { t: giantAnswers + 1.3, p: P.giantIdle, dur: 0.5 },
    { t: giantWinds + 0.4, p: P.overhead, dur: 0.45, ease: "back" }, { t: giantThrows + 0.08, p: P.heaved, dur: 0.09, ease: "snap" }, { t: giantThrows + 0.9, p: pose({ ...P.giantIdle, hold: [null, null] }), dur: 0.5 },
    { t: chase + 0.35, p: P.uhOh, dur: 0.2, ease: "back" }, { t: crack + 0.14, p: pose({ ...P.uhOh, lean: -0.36, crouch: 24, feet: [[-66, 0], [64, -14]] }), dur: 0.08, ease: "snap" },
    { t: crack + 0.6, p: pose({ ...P.stand, lean: 0.04, crouch: 12, feet: [[-46, 0], [50, 0]], hands: [[-88, -20], [92, -40]] }), dur: 0.4 },
    { t: pat, p: pose({ ...P.stand, lean: 0.02, crouch: 12, feet: [[-46, 0], [50, 0]], hands: [[-44, -176], [48, -178]], front: 2 }), dur: 0.34, ease: "back" }]);
  const patting = t > pat ? 14 * Math.abs(Math.sin((t - pat) * 13)) : 0;
  return { ...a, p: { ...alive(p, t, 2, 0.8), lean: p.lean + (gone ? sway : 0), headless: gone, sweat: t > chase + 0.3 && !gone ? (t - chase) * 0.8 : 0,
    hands: patting ? [[p.hands[0][0], p.hands[0][1] - patting], [p.hands[1][0], p.hands[1][1] - 14 + patting]] : p.hands }, flash: t0 >= crack && t0 < crack + 0.07 ? 0.7 : 0 };
};
/** the headless giant tipping over Thor */
const topplingAt = (t: number): Actor => {
  const u = between(t, topple, crash + 0.05);
  return { who: "hrungnir", x: TX + 3.5, y: 0, z: -0.35, flip: true, light: "storm", seed: 2, p: pose({ ...P.stand, headless: true, crouch: 10, spin: (Math.PI / 2) * (0.1 + 0.9 * u * u), hands: [[-100, -120], [110, -130]] }) };
};

// ---- afterwards: Thor pinned, the gods pulling, a three-night-old in charge ----
const NECK_X = -0.62; // the boot's place on Thor's neck, from the centre of the last set
const giantDown = (t: number): Actor => {
  const up = smooth(between(t, liftUp, liftUp + 0.24)), h = heaveAt(t), fl = Math.max(0, t - toss);
  const foot: P2 = [24 + 5 * h + 3 * h * Math.sin(t * 60), 0];
  const body = pose({ ...P.stand, headless: true, crouch: 0, spin: -Math.PI / 2, feet: [[-30, -34], foot], toe: [0.25, 0.1 * h], hands: [[-96, 6], [70, -20]], elbow: [1, 1] });
  const x = CX + NECK_X + 0.14 + fl * 2.4, y = 0.5 + 0.62 * up + fl * 7.5 - fl * fl * 9.9;
  return { who: "hrungnir", x, y, z: 0.12 + fl * 15, flip: true, light: "dawn", seed: 2, shadow: fl > 0 ? 0 : 1, p: { ...body, spin: -Math.PI / 2 + 0.16 * up + fl * 5.5 } };
};
const thorDown = (t: number): Actor => {
  const free = smooth(between(t, toss + 0.25, toss + 0.65)), base = { who: "thor" as const, z: 0, light: "dawn" as const, seed: 1 };
  if (free > 0) return { ...base, x: CX - 1.35, y: 0, p: { ...alive(blend(pose({ ...P.sitDown, crouch: 112, lean: -0.9 }), pose({ ...P.sitDown, lean: -0.12, mood: "dazed", hands: [[-60, 10], [66, -150]], elbow: [1, -1] }), free), t, 1), shard: true } };
  const kick = Math.sin(t * 9) * (t > crash + 0.9 ? 1 : 0.3);
  return { ...base, x: CX - 2.05, y: 0.27, flip: true, shadow: 1, p: pose({ ...P.flat, shard: true, crouch: 0, feet: [[-18, -8 - 8 * kick], [20, -8 + 8 * kick]], hands: [[60, -84 + 10 * Math.sin(t * 7)], [84, -120 + 14 * Math.sin(t * 7 + 1)]], elbow: [-1, -1], head: 0.05 * Math.sin(t * 7), mood: t % 1.7 < 0.8 ? "dazed" : "pain" }) };
};
const odinAt = (t: number): Actor => {
  const h = heaveAt(t), fall = t - slip, p = t < slip ? blend(P.heave, P.heaveUp, h) : keys(t, [{ t: slip, p: P.heaveUp }, { t: slip + 0.26, p: P.sitDown, dur: 0.24, ease: "in" }, { t: toss + 0.12, p: pose({ ...P.sitDown, mood: "shock", lean: -0.5 }), dur: 0.12, ease: "back" }]);
  return { who: "odin", x: CX - 1.42 - 0.35 * smooth(fall / 0.26), y: 0, z: 0.5, light: "dawn", seed: 4, p: { ...alive(p, t, 4, 0.7), sweat: t < slip ? t * 0.9 : 0 } };
};
const lokiAt = (t: number): Actor => {
  const h = heaveAt(t - 0.05), p = t < slip ? blend(P.heave, P.heaveUp, h) : keys(t, [{ t: slip, p: P.heaveUp }, { t: slip + 0.3, p: pose({ ...P.stand, lean: -0.2, crouch: 20, mood: "pain" }), dur: 0.2 }, { t: slip + 0.75, p: P.shrug, dur: 0.3, ease: "back" }, { t: enter + 0.9, p: pose({ mood: "smug", lean: -0.05, hands: [[-54, -20], [30, -58]] }), dur: 0.4 }, { t: toss + 0.16, p: pose({ ...P.uhOh, hold: [null, null] }), dur: 0.12, ease: "back" }]);
  return { who: "loki", x: CX + 0.86 + 0.12 * smooth((t - slip) / 0.3), y: 0, z: -0.25, flip: true, light: "dawn", seed: 5, p: { ...alive(p, t, 5, 0.7), sweat: t < slip ? t * 0.8 + 0.4 : 0 } };
};
const MX = CX - 0.84, MAGNI_K = BIBLE.magni.size * SU;
const magniAt = (t: number): Actor => {
  const x0 = MX - 2.5, u = between(t, enter, grip - 0.35), x = L(x0, MX, u), here = pose({ mood: "calm", head: -0.12, hands: [[-46, -18], [46, -18]] });
  const w = walk(((x - x0) / (WALK_STRIDE * 0.72 * MAGNI_K)), { mood: "calm" }), up = smooth(between(t, liftUp, liftUp + 0.24)), th = smooth(between(t, toss, toss + 0.12));
  const boot = giantDown(Math.min(t, toss)), hx = (boot.x + 0.02 - MX) / MAGNI_K, hy = -(boot.y - 0.3) / MAGNI_K + BIBLE.magni.look.long! * 130;
  const hold = pose({ mood: "calm", head: L(-0.12, 0.04, up), crouch: L(18, 2, up), lean: 0.04, hands: [[-48, -22], [hx, hy]], elbow: [1, 1], blink: t > liftUp + 0.3 && t < liftUp + 0.42 ? 1 : 0 });
  const done = keys(t, [{ t: toss + 0.12, p: pose({ mood: "calm", lean: 0.3, crouch: 10, hands: [[-60, -30], [92, -110]], elbow: [1, 1] }) }, { t: toss + 0.7, p: pose({ mood: "calm", hands: [[-8, -34], [18, -36]], elbow: [-1, 1], front: 2 }), dur: 0.35 }, { t: thud + 0.25, p: pose({ mood: "grin", hands: [[-46, -14], [46, -14]] }), dur: 0.2, ease: "back" }]);
  const p = t < grip - 0.35 ? w : t < toss ? blend(here, hold, smooth(between(t, grip - 0.35, grip))) : blend(hold, done, th);
  return { who: "magni", x, y: 0, z: -0.3, light: "dawn", seed: 6, p: t < toss && t > grip ? p : alive(p, t, 6, 0.5) };
};

export const castAt = (t: number): Actor[] => {
  if (thumbOn) return THUMB.cast;
  if (t < cutDuel) return [giantAt(t)];
  if (t < crash) { const c = [thorAt(t)]; if (t < whip + 0.35) c.push(giantAt(t)); if (t > topple) c.push(topplingAt(t)); return c; }
  const c = [odinAt(t), lokiAt(t), thorDown(t)];
  if (t < thud + 0.2) c.push(giantDown(t));
  if (t > enter - 0.1) c.push(magniAt(t));
  return c;
};

// ---------------- things in the air ----------------
export type Flying = { prop: "mjolnir" | "hone"; x: number; y: number; z: number; rot: number; scale: number; trail: [number, number] | null };
/** props are drawn around the middle of the weapon: hammer head, whetstone */
const releaseH = (): P2 => tipOf(thorAt(strike + 0.07), 1), releaseW = (): P2 => tipOf(giantAt(giantThrows - 0.02), 1);
export const flyingAt = (t0: number): Flying[] => {
  const t = warp(t0), out: Flying[] = [], spin = t * 21;
  if (t >= strike + 0.09 && t < strike + 1.6) { // out of the hand; the camera flies along
    const [x, y] = releaseH(), u = (t - strike - 0.07) / 1.5, s = 1 - (1 - u) ** 1.8; out.push({ prop: "mjolnir", x: x + 4.4 * s, y: y + 1.5 * s, z: 0, rot: 1.35 + (t - strike) * 17, scale: 1 + 0.25 * s, trail: [-9, -2.6] });
  }
  if (t >= giantThrows + 0.05 && t < giantThrows + 0.6) { const [x, y] = releaseW(), u = t - giantThrows - 0.02; out.push({ prop: "hone", x: x - 15 * u, y: y + 5 * u, z: 0, rot: 0.7 - u * 9, scale: G, trail: [15, -5] }); }
  const meet = giantThrows + 0.56; // the slow approach
  if (t >= meet && t < clash) { const u = between(t, meet, clash), s = 0.84 * (1 - (1 - u) ** 5) + 0.16 * u ** 6; // fast in, hang, slam
    out.push({ prop: "mjolnir", x: L(-3.6, -0.42, s), y: L(2.2, HIT_Y, s), z: 0, rot: L(-6.2, 1.57, s), scale: 1.25, trail: [-6 * (1 - s) - 1.5, -1] },
      { prop: "hone", x: L(4.3, 0.98, s), y: L(4.6, HIT_Y, s), z: 0.02, rot: L(7.4, -1.57, s), scale: G * 0.92, trail: [7 * (1 - s) + 1.5, 1.4] }); }
  if (t >= clash && t < crack) { const hang = between(t, clash, chase), go = between(t, chase, crack), s = go < 0.8 ? (go / 0.8) ** 1.6 * 0.86 : 0.86 + 0.14 * ((go - 0.8) / 0.2);
    const x1 = -0.42 + 0.35 * Math.sin(hang * Math.PI * 0.5), hitX = GX - 0.62;
    out.push({ prop: "mjolnir", x: L(x1, hitX, s), y: L(HIT_Y + 0.12 * Math.sin(hang * 9), HIT_Y - 0.02, s), z: -0.05, rot: 1.57 + (t - clash) * (go > 0 ? 0 : 5) + (go > 0 ? (chase - clash) * 5 + go * 14 : 0), scale: 1.25, trail: go > 0 ? [-7, 0] : null }); }
  if (t >= crack && t < crack + 0.9) { const u = t - crack; out.push({ prop: "mjolnir", x: GX - 0.62 - 3.2 * u, y: HIT_Y + 2.6 * u - 5 * u * u, z: -0.05, rot: spin, scale: 1.25, trail: null }); }
  return out;
};
/** the splinter on its way to Thor's head */
export const splinterAt = (t: number) => {
  if (t < whip + 0.1 || t >= shard) return null;
  const u = between(t, whip + 0.1, shard), h = headOfThor();
  return { x: L(TX + 4.5, h[0] + 0.12, u), y: L(3.2, h[1] + 0.24, u), rot: -1.9 + 7 * (1 - u) };
};
const headOfThor = (): P2 => { const a = thorAt(shard - 0.05), k = SU; return [a.x + 0.1, a.y + 330 * k * 0.9]; };

// ---------------- effects ----------------
export type { Burst };
export const burstsAt = (t0: number): Burst[] => {
  const out: Burst[] = [], add = (kind: Burst["kind"], at: number, life: number, x: number, y: number, z: number, r: number, o: Partial<Burst> = {}) => {
    if (t0 >= at && t0 < at + life) out.push({ kind, x, y, z, r, t: (t0 - at) / life, seed: Math.round(at * 100), ...o });
  };
  const gHead: P2 = [0.0, 3.0];
  for (const k of B.knocks) add("sparks", k, 0.24, -0.62, 2.92, -0.2, 0.55, { n: 6 });
  add("dust", B.roar + 0.08, 0.7, gHead[0], 0.05, -0.3, 2.0);
  // running dust, the landing
  for (let i = 0; i < 12; i++) { const at = land - 0.52 - 0.19 * (i + 1); if (at > cutDuel) add("dust", at, 0.5, TX - 2.1 - 0.95 * (i + 1) * 0.99, 0.05, 0.1, 0.8); }
  add("hit", land, 0.26, TX + 0.75, 0.25, -0.2, 1.3); add("ring", land, 0.5, TX + 0.75, 0.3, -0.1, 3.4, { col: "150,220,255" }); add("dust", land, 1.0, TX + 0.6, 0.05, 0.4, 2.6); add("stones", land, 0.95, TX + 0.75, 0.1, 0.25, 2.6, { n: 14 });
  add("speed", strike + 0.02, 0.2, TX + 0.35, 1.5, 0.1, 1.35);
  // hammer meets whetstone: the whetstone is the one that breaks
  add("hit", clash, 0.24, 0.1, HIT_Y, -0.2, 1.15); add("ring", clash, 0.55, 0.1, HIT_Y, 0.2, 4.2, { col: "255,235,190" }); add("sparks", clash, 0.6, 0.1, HIT_Y, -0.25, 3.0, { n: 22 }); add("stones", clash, 2.3, 0.7, HIT_Y, 0.1, 3.6, { n: 20, col: "hone" });
  // the head
  const hx = GX - 0.25, hy = HIT_Y;
  add("hit", crack, 0.24, hx, hy, -0.25, 1.2); add("ring", crack, 0.5, hx, hy, 0.2, 4.0, { col: "255,220,170" }); add("stones", crack, 1.7, hx, hy, -0.15, 3.4, { n: 30, col: "head" }); add("sparks", crack, 0.5, hx, hy, -0.3, 2.6, { n: 16 });
  const th = headOfThor();
  add("hit", shard, 0.26, th[0] + 0.15, th[1] + 0.2, -0.3, 0.85); add("sparks", shard, 0.35, th[0] + 0.15, th[1] + 0.2, -0.32, 1.3, { n: 9 });
  if (t0 > shard + 0.3 && t0 < topple + 0.1) out.push({ kind: "stars", x: th[0] - 0.05, y: th[1] + 0.42, z: -0.3, r: 0.62, t: t0, seed: 3 });
  // the crash fills the frame with dust and hides the change of place
  add("dust", crash - 0.13, 0.5, TX, 1.2, -1.6, 7.5, { n: 26 }); add("dust", crash, 0.42, CX - 0.3, 0.4, -0.9, 1.7, { n: 12 });
  if (t0 > crash && t0 < slip) out.push({ kind: "stars", x: CX - 0.05, y: 0.98, z: -0.35, r: 0.42, t: t0, seed: 5 });
  add("dust", slip + 0.24, 0.6, CX - 2.0, 0.05, 0.3, 1.0);
  add("ring", toss, 0.35, CX - 0.35, 0.9, 0.3, 1.5, { col: "255,245,215" }); add("dust", toss, 0.6, CX + 0.5, 0.05, 0.4, 1.3);
  add("dust", thud, 1.0, CX + 1.7, 0.05, 12.4, 3.4);
  if (t0 > toss + 0.6) out.push({ kind: "stars", x: CX - 1.35, y: 1.62, z: -0.2, r: 0.5, t: t0, seed: 8 });
  return out;
};
export const boltsAt = (t: number) => STRIKES.slice(0, 4).filter((a) => t >= a && t < a + 0.2).map((a, i) => ({ x: a === land ? TX - 1.4 : a === STRIKES[3] ? GX + 3 : -14 + 9 * i, z: a === land ? 2.4 : 26, h: a === land ? 13 : 46, seed: Math.round(a * 37), k: 1 - (t - a) / 0.2 }));

// ---------------- light on the cast ----------------
export const cardLight = (a: Actor, t: number): CardLight => {
  const f = flashAt(t), n = Math.sin(t * 13) * 0.5 + Math.sin(t * 29) * 0.3;
  if (a.light === "warm") return { amb: [0.98, 0.8, 0.72], rim: [2.3, 1.15, 0.4], rimDir: [-0.7, 0.6], rimW: 15, key: { at: [2.5, 0.9, 0], col: [0.9 + 0.12 * n, 0.4, 0.12], r: 2.5 } };
  if (a.light === "dawn") return { amb: [1.02, 0.95, 0.88], rim: [1.3, 1.0, 0.55], rimDir: [0.7, 0.7], rimW: 10, flash: a.flash };
  const fire: V3 = a.who === "thor" ? [-6.3, 1.3, 0] : [6.7, 1.5, 0];
  const hit = t >= clash && t < clash + 0.5 ? 1 - (t - clash) / 0.5 : 0;
  return { amb: [0.66 + 0.7 * f, 0.76 + 0.75 * f, 1.02 + 0.8 * f], rim: [0.55 + 1.6 * f, 0.95 + 1.9 * f, 1.7 + 2.0 * f], rimDir: a.who === "thor" ? [0.75, 0.6] : [-0.75, 0.6], rimW: 13,
    key: hit ? { at: [0, HIT_Y, 0], col: [2 * hit, 1.6 * hit, 0.9 * hit], r: 6 } : { at: fire, col: [1.1 + 0.2 * n, 0.5 + 0.08 * n, 0.14], r: 2.7 }, flash: a.flash };
};

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = { x: number; y: number; d: number; px?: number; py?: number; fov?: number; roll?: number };
/** look at (x, y) from d metres; px, py move the lens sideways and up for a slanted view */
const S = (o: Shot): Cam => ({ look: [o.x, o.y, 0], pos: [o.x + (o.px ?? 0), Math.max(0.35, o.y + (o.py ?? 0)), -o.d], fov: o.fov ?? 42, roll: o.roll ?? 0 });
type CamKey = { t: number; d: number; s: (t: number) => Cam };
const mixCam = (a: Cam, b: Cam, u: number): Cam => ({ pos: a.pos.map((v, i) => L(v, b.pos[i], u)) as V3, look: a.look.map((v, i) => L(v, b.look[i], u)) as V3, fov: L(a.fov, b.fov, u), roll: L(a.roll, b.roll, u) });
const drift = (t: number, a: number, rate: number) => Math.exp(-rate * Math.max(0, t - a)); // every hold creeps in
/** t = the move starts, d = its length; a key with d 0 is a cut */
const CAM: CamKey[] = [
  { t: 0, d: 0, s: () => S({ x: 0, y: 0.6, d: 4.2, px: 0.9, py: -0.1, roll: 0.05 }) },
  { t: 0.1, d: 2.3, s: (t) => S({ x: 0, y: 2.55, d: 4.4 * drift(t, 1.4, 0.09), px: -0.5, py: -0.7, roll: -0.03 }) },
  { t: T("His name") - 0.2, d: 1.1, s: (t) => S({ x: 0, y: 1.55, d: 7.0 * drift(t, B.roar, 0.12), px: 0.6, py: -1.0, roll: 0.03 }) },
  { t: cutDuel, d: 0, s: (t) => { const x = thorAt(t).x; return S({ x: x + 0.9, y: 1.1, d: 6.4 * drift(t, cutDuel, 0.1), px: 1.6, py: -0.5, roll: -0.05 }); } },
  { t: land - 0.62, d: 0.3, s: (t) => S({ x: L(thorAt(t).x + 0.5, TX + 0.2, smooth(between(t, land - 0.3, land + 0.2))), y: 1.3 + 0.55 * thorAt(t).y, d: 5.8 * drift(t, land, 0.22), px: -0.5, py: -0.75, roll: 0.05 }) },
  { t: giantAnswers - 0.35, d: 0.6, s: (t) => S({ x: GX - 0.3, y: 2.1, d: 6.6 * drift(t, giantAnswers, 0.2), px: -1.1, py: -1.4, roll: -0.05 }) },
  { t: windup - 0.62, d: 0.5, s: (t) => S({ x: TX + 0.05, y: 1.32, d: 4.7 * drift(t, windup, 0.3), px: 0.8, py: -0.6, roll: 0.06 }) },
  { t: strike + 0.06, d: 0.3, s: (t) => { const h = flyingAt(Math.min(Math.max(t, strike + 0.1), strike + 1.55))[0]; return S({ x: h.x + 0.25, y: h.y - 0.45, d: 5.4, px: -0.7, py: -0.7, roll: -0.05 }); } },
  { t: giantWinds - 0.42, d: 0.6, s: (t) => S({ x: GX - 0.5, y: 2.25, d: 7.6 * drift(t, giantWinds, 0.15), px: 0.7, py: -1.5, roll: 0.04 }) },
  { t: giantThrows + 0.3, d: 0.7, s: (t) => S({ x: 0.15, y: HIT_Y - 0.5, d: 9.0 * drift(t, giantThrows + 0.8, 0.3), px: -0.8, py: -1.0, roll: -0.04 }) },
  { t: clash - 0.02, d: 0.9, s: (t) => S({ x: 0.2, y: HIT_Y - 0.55, d: 6.2 * drift(t, clash, 0.1), px: 0.9, py: 0.2, roll: 0.05 }) },
  { t: chase - 0.05, d: 0.85, s: (t) => S({ x: GX - 0.5, y: HIT_Y - 0.7, d: 6.2 * drift(t, chase + 0.6, 0.15), px: -0.7, py: -0.4, roll: -0.05 }) },
  { t: crack + 0.02, d: 0.8, s: (t) => S({ x: GX - 0.1, y: 2.0, d: 7.4 * drift(t, pat, 0.1), px: 0.8, py: -0.8, roll: 0.03 }) },
  { t: whip, d: 0.4, s: () => S({ x: TX + 0.15, y: 1.4, d: 4.8, px: 0.5, py: -0.3, roll: -0.05 }) },
  { t: topple - 0.05, d: 0.5, s: () => S({ x: TX + 0.5, y: 1.7, d: 6.6, px: -0.4, py: -1.1, roll: 0.05 }) },
  { t: crash, d: 0, s: () => S({ x: CX - 0.25, y: 0.38, d: 3.4, px: -0.4, py: 0.35, roll: 0.05 }) },
  { t: crash + 0.7, d: 1.7, s: (t) => S({ x: CX - 0.27, y: 0.72, d: 8.7 * drift(t, crash + 2.2, 0.02), px: 0.7, py: -0.1, fov: 40 }) },
  { t: enter - 0.3, d: 1.0, s: (t) => { const m = magniAt(Math.max(t, enter)); return S({ x: m.x + 0.35, y: 0.42, d: 3.6, px: -0.5, py: 0.12, roll: -0.03 }); } },
  { t: grip - 0.75, d: 0.95, s: (t) => S({ x: CX - 0.75, y: 0.62, d: 4.9 * drift(t, grip, 0.12), px: 0.5, py: 0.0, roll: 0.03 }) },
  { t: toss - 0.02, d: 0.6, s: (t) => S({ x: CX - 0.42, y: 0.85, d: 8.4 * drift(t, toss + 0.6, 0.05), px: -0.3, py: -0.1, roll: 0 }) },
];
const KICK: [number, number][] = [[B.roar + 0.08, 0.5], [land, 1.3], [strike + 0.06, 0.5], [giantThrows + 0.07, 0.6], [clash, 1.5], [crack, 1.5], [shard, 0.8], [crash, 1.6], [toss, 0.6], [thud, 1.0], ...B.knocks.map((k) => [k, 0.25] as [number, number]), ...B.heaves.map((k) => [k + 0.12, 0.18] as [number, number])];
/** The thumbnail: one frozen moment, posed and framed for a small picture (composition <Name>Thumb). Big figure, clear face,
 *  empty space at the top for the words. `t` picks the light, the sky and everything else around the figures. */
export const THUMB = {
  t: strike - 0.02,
  cast: [{ ...thorAt(strike - 0.02), p: { ...thorAt(strike - 0.02).p, mood: "roar" as const } }],
  cam: S({ x: TX - 0.42, y: 1.62, d: 3.45, px: 0.5, py: -0.7, roll: 0.07, fov: 46 }),
};
let thumbOn = false;
export const setThumb = (on: boolean) => { thumbOn = on; };

/** The opening: the video starts inside the craziest moment of the story, seen through its own camera, and then jumps back
 *  to the beginning. Nothing is animated twice: the figures, props, light and dust of that story moment are simply shown early.
 *  `from` = the story second it starts at, `len` = how long it lasts, `back` = the story second the video goes on from.
 *  `back` is 0 here because the test's narration has no opening line. In a new short the narration holds the line, so use
 *  `back: OPENING.len` there, and T("...") also counts the words of that line. End before the outcome is visible. */
export const OPENING = {
  from: B.heaves[0] - 0.3, len: 3.2, back: 0,
  cam: (u: number): Cam => S({ x: CX - 0.36, y: 0.82, d: 8.3 - 0.28 * u, px: -0.9 + 0.3 * u, py: -0.25, roll: 0.05 - 0.025 * u, fov: 42 }),
};
let openOn = false, openAt: number | null = null;
export const setOpening = (on: boolean) => { openOn = on; };
/** the story second shown at second `t` of the video; call it once per frame, before anything is drawn */
export const storyTime = (t: number) => {
  openAt = openOn && t < OPENING.len - 1e-6 ? t : null;
  return !openOn ? t : openAt !== null ? OPENING.from + t : OPENING.back + t - OPENING.len;
};

export const camAt = (t: number): Cam => {
  if (thumbOn) return THUMB.cam;
  let c = CAM[0].s(t);
  for (let i = 1; i < CAM.length; i++) { const k = CAM[i]; if (t < k.t) break; c = k.d ? mixCam(c, k.s(t), glide((t - k.t) / k.d)) : k.s(t); }
  if (openAt !== null) c = OPENING.cam(openAt);
  let a = 0;
  for (const [at, g] of KICK) { const n = Math.floor((t - at) * FPS + 1e-6); if (n >= 0 && n < 9) a += g * (n % 2 ? -1 : 1) * (1 - n / 9) ** 1.5; }
  const wob = 0.035, m = 0.012 * a * Math.hypot(c.pos[2], 0);
  return { ...c, pos: [c.pos[0] + wob * Math.sin(t * 1.3), c.pos[1] + wob * Math.sin(t * 1.7 + 1), c.pos[2]], look: [c.look[0] + 0.6 * m, c.look[1] + m, c.look[2]], roll: c.roll + a * 0.008 };
};
/** background blur: strong when we are close, none in the wide shots */
export const dofAt = (t: number) => { const c = camAt(t), d = Math.abs(c.pos[2]); return { cInf: clamp01((8.2 - d) / 4.5) * 12, focus: [c.look[0], c.look[1], 0] as V3 }; };

// ---------------- proof that hits hit and grips grip (runs once when the video loads) ----------------
export const checkContacts = () => {
  const ham = (t: number) => { const h = flyingAt(t).find((f) => f.prop === "mjolnir")!; return [h.x, h.y] as P2; };
  mustTouch("hammer leaves Thor's hand", releaseH(), ham(strike + 0.1), 0.6);
  mustTouch("hammer reaches the giant's head", ham(crack - 0.005), [GX, HIT_Y], 0.95);
  const b = giantDown(liftUp + 0.3), m = magniAt(liftUp + 0.3);
  mustTouch("Magni holds the boot", handOf(m, 1), [b.x + 0.02, b.y - 0.3], 0.2);
};
export { CX, TX, GX, HIT_Y, rnd };
export type { V3, CastName, Pose };
