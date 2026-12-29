// Sekhmet, the goddess stopped by beer: who does what, when, and where the camera is.
// Stage coordinates: X to the screen's right, Y up, Z away from the camera, metres. Beats hang on the words in timing.ts.
import { SW, VOICE_END } from "./timing";
import { LightName } from "./lights";
import { Pose, pose, blend, P2, mouthAt } from "../../cast/rig";
import { CastName, BIBLE, Cow } from "../../cast/bible";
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

// ---------------- places ----------------
export const SET = { temple: 0, plot: -40, beer: 48, desert: 100, field: 176, party: -92, cow: -150 };
/** the beer starts here: sand to the left, flooded field to the right */
export const BANK = SET.field - 0.75;
export const BOWLS: [number, number][] = [[-2.3, 2.6], [2.3, 2.6], [SET.plot + 2.0, 2.2], [SET.party - 2.0, 2.4], [SET.party + 2.0, 2.4], [BANK - 2.2, 1.6]];

// ---------------- beats (seconds) ----------------
const back = T("It started") - 0.12; // the story begins here, right after the opening
const old = T("getting old"), silver = T("silver"), gold = T("gold and"), stone = T("blue stone");
const cutPlot = T("So the humans") - 0.28, plotting = T("plotting"), peek = T("against him") + 0.05;
const cutTear = T("Which was rude") - 0.22, tear = T("made them") + 0.1, splat = T("tears") + 0.05;
const cutMeet = T("Ra called") - 0.25, point = T("send your") + 0.1;
const cutEye = T("His Eye was") - 0.25, rage = T("This was not") + 0.42, off = rage + 1.75;
const cutRun = T("The humans ran") - 0.2, leap = T("It didn't") + 0.05, landed = leap + 0.6, scuffle = landed + 0.62;
const cutBack = T("When she came") - 0.2, heart = T("good for her"), enough = T("was enough") + 0.05, wasnt = T("it wasn't") + 0.05;
const cutBeer = T("So Ra ordered") - 0.2, reveal = T("Seven thousand") - 0.15, dyed = T("dyed red") + 0.05;
const cutPour = T("Before sunrise") - 0.25, pour = T("poured") - 0.25;
const cutDawn = T("In the morning") - 0.25, stop = T("came back to") + 0.25, sniff = stop + 0.75, drinkA = T("the job") + 0.35, drinkB = T("Luckily") - 0.35;
const meetHuman = T("she couldn't") - 0.5, pat = T("recognize") + 0.1, topple = T("a human") + 0.55, crash = topple + 0.55;
const cutTired = T("Unluckily") - 0.2, sigh = T("tired of"), cutCow = T("So he climbed") - 0.2, rise = T("moved to") - 0.55;
const cutParty = T("And every year") - 0.25, out1 = T("until they"), religion = T("It was religion");
export const TOTAL = Math.ceil((VOICE_END + 1.15) * FPS);
export const BEATS = { back, old, silver, gold, stone, cutPlot, plotting, peek, cutTear, tear, splat, cutMeet, point, cutEye, rage, off, cutRun, leap, landed, scuffle, cutBack, heart, enough, wasnt, cutBeer, reveal, dyed,
  cutPour, pour, cutDawn, stop, sniff, drinkA, drinkB, meetHuman, pat, topple, crash, cutTired, sigh, cutCow, rise, cutParty, out1, religion, falls: [0, 1, 2, 3].map((i) => out1 + 0.05 + i * 0.36) };
const B = BEATS;

export const lightAt = (t: number): LightName => (t < cutPlot ? "golden" : t < cutTear ? "night" : t < cutMeet ? "golden" : t < cutEye ? "night" : t < rage ? "golden" : t < cutBack ? "rage" : t < cutBeer ? "golden" : t < cutPour ? "day" : t < cutDawn ? "night" : t < cutTired ? "day" : t < cutParty ? "golden" : "night");
export const flashAt = (t: number) => { const d = t - rage; return d < 0 || d > 0.6 ? 0 : d < 0.07 ? 1 : 0.8 * Math.exp(-(d - 0.07) * 7); };
export const whiteAt = (t: number) => { let a = 0; for (const [at, k] of [[rage, 0.55], [scuffle, 0.35]]) { const d = Math.round((t - at) * FPS); if (d >= 0 && d < 4) a = k * [1, 0.7, 0.35, 0.12][d]; } return a; };

// ---------------- beer ----------------
const FULL = 0.42, KS = BIBLE.sekhmet.size * SU;
const drunkBy = (t: number) => between(t, drinkA + 0.2, drinkB);
export const beerLevel = (t: number) => (t < cutPour ? 0 : t < cutDawn ? FULL * smooth(between(t, pour + 0.25, cutDawn + 0.2)) : t < cutTired ? FULL * (1 - drunkBy(t) ** 1.5) : 0);
export const vatRed = (t: number) => smooth(between(t, dyed, dyed + 0.35));

// ---------------- cast on stage ----------------
export type Actor = Placed & { z: number; seed: number; shadow?: number; flash?: number; floor?: number };
const P = POSE, W = { prop: "was", angle: 0 }, keys = (t: number, k: PoseKey[]) => play(k, t);
type Opt = Partial<Omit<Actor, "who" | "x" | "p">> & { still?: number };
/** elbows bend outward and down, so a raised or folded arm never crosses the face */
const arms = (who: CastName, p: Pose): Pose => {
  const tw = BIBLE[who].look.tw, c = Math.cos(p.lean), s = Math.sin(p.lean);
  const side = (i: 0 | 1) => { const m = i ? 1 : -1, sx = m * 36 * tw * c + 92 * s, sy = m * 36 * tw * s - 92 * c + p.crouch, dx = (p.hands[i][0] - sx) * m, dy = p.hands[i][1] - sy; return (dy > 0.6 * dx ? -1 : 1) * m; };
  return { ...p, elbow: [side(0), side(1)] };
};
const A = (t: number, who: CastName, x: number, p: Pose, o: Opt = {}): Actor => ({ who, x, y: 0, z: 0, seed: who.length + who.charCodeAt(0) % 7 + Math.abs(x) % 1, ...o, p: arms(who, alive(p, t, (who.charCodeAt(1) % 9) + (o.seed ?? 0), o.still ?? 1)) });

// the old king: his staff stands on the ground
const RA = pose({ lean: 0.2, crouch: 16, head: 0.06, hands: [[-62, 16], [48, -22]], hold: [W, null] });
const raHurt = pose({ ...RA, lean: 0.46, crouch: 30, head: 0.12, hands: [[-58, 16], [-16, -34]], elbow: [1, 1], mood: "pain" });
const raProud = pose({ ...RA, lean: 0.02, crouch: 6, head: -0.08, hands: [[-64, 14], [92, -128]], elbow: [1, -1], mood: "smug" });
const POINT = pose({ lean: 0.22, crouch: 14, feet: [[-40, 0], [40, 0]], hands: [[-52, -26], [112, -118]], elbow: [1, 1], mood: "angry" });
const WHISPER = pose({ lean: 0.34, crouch: 26, head: 0.05, feet: [[-34, 0], [30, 0]], hands: [[-30, -40], [44, -112]], elbow: [1, 1], mood: "angry" });
const FREEZE = pose({ lean: -0.12, crouch: 14, feet: [[-34, 0], [34, 0]], hands: [[-70, -96], [72, -104]], elbow: [1, -1], mood: "shock" });
const BOW = pose({ lean: 0.95, crouch: 60, head: 0.3, feet: [[-44, 0], [30, 0]], hands: [[30, 66], [66, 70]], elbow: [1, 1], front: 2, mood: "calm" });
const HOE = { prop: "hoe", angle: 0.25 }, JAR = (angle: number) => ({ prop: "jar", angle });

const templeOld = (t: number): Actor[] => {
  const tap = (a: number) => t > a && t < a + 0.32, y0 = pose({ ...RA, hands: [[-62, 16], [16, -64]], elbow: [1, 1] });
  const p = keys(t, [{ t: back, p: raProud }, { t: old - 0.1, p: RA, dur: 0.5 }, { t: old + 0.2, p: raHurt, dur: 0.14, ease: "snap" }, { t: silver - 0.3, p: y0, dur: 0.35 },
    { t: gold - 0.1, p: pose({ ...RA, lean: 0.04, hands: [[-62, 14], [84, -120]], elbow: [1, 1], mood: "smug" }), dur: 0.3, ease: "back" }, { t: stone - 0.1, p: pose({ ...RA, lean: 0.06, head: 0.14, hands: [[-62, 14], [66, -168]], elbow: [1, -1], mood: "smug" }), dur: 0.3, ease: "back" }]);
  const shake = t > old && t < old + 1 ? 3 * Math.sin(t * 60) : 0, knock = tap(silver) || tap(silver + 0.3) ? -9 : 0;
  const c = [A(t, "ra", 0.25, { ...p, crouch: p.crouch + shake * 0.5, hands: [p.hands[0], [p.hands[1][0] + knock, p.hands[1][1]]] }, { z: 0.2 })];
  if (t < silver) { const dn = smooth(0.5 + 0.9 * Math.sin((t - back) * 3.4)); (["farmer", "weaver", "scribe"] as CastName[]).forEach((w, i) => c.push(A(t, w, [-1.15, 1.75, -1.75][i] + (i === 1 ? 2.2 : -2.2) * smooth(between(t, old - 1.0, old - 0.1)), blend(pose({ hands: [[-70, -150], [70, -154]], elbow: [1, -1], front: 2 }), BOW, clamp01(dn + 0.12 * i)), { z: [-0.2, 0.1, 0.9][i], flip: i === 1 }))); }
  return c;
};
const plotAt = (t: number): Actor[] => {
  const X = SET.plot, up = smooth(between(t, plotting - 0.1, peek + 0.1)), fr = t > peek + 0.22, nod = (i: number) => 0.06 * Math.sin(t * 9 + i * 2);
  const w = (i: number, p: Pose) => (fr ? keys(t, [{ t: 0, p }, { t: peek + 0.26 + 0.05 * i, p: FREEZE, dur: 0.1, ease: "back" }]) : { ...p, head: p.head + nod(i), hands: [p.hands[0], [p.hands[1][0], p.hands[1][1] + 10 * Math.sin(t * 8 + i)]] as [P2, P2] });
  const shakeHoe = pose({ ...WHISPER, hands: [[-40, -30], [66, -96 + (t > plotting ? 22 * Math.sin(t * 16) : 0)]], hold: [null, HOE], mood: "roar" });
  return [A(t, "ra", X + 0.12, pose({ ...RA, hold: [null, null], lean: 0, head: 0.12 * Math.sin((t - plotting) * 5) * (1 - up) + 0.06, mood: t > peek + 0.5 ? "angry" : "calm" }), { z: 1.7, y: -1.7 + 2.14 * up, shadow: 0 }),
    A(t, "brewer", X - 1.08, w(0, pose({ ...WHISPER, hands: [[-54, -14], [20, -120]] })), { z: 0.25 }), A(t, "weaver", X + 1.12, w(1, WHISPER), { z: 0.3, flip: true }),
    A(t, "farmer", X - 0.42, w(2, shakeHoe), { z: -0.1 }), A(t, "scribe", X + 0.52, w(3, pose({ ...WHISPER, hands: [[-40, -20], [34, -122]], mood: "smug" })), { z: -0.05, flip: true })];
};
const TEAR_X = -0.45;
const tearAt = (t: number): Actor[] => {
  const p = keys(t, [{ t: cutTear, p: pose({ ...RA, lean: -0.1, hands: [[-62, 14], [34, -78]], elbow: [1, 1], mood: "shock" }) }, { t: tear, p: pose({ ...RA, lean: 0.3, head: 0.14, mood: "worried" }), dur: 0.4 }, { t: splat + 0.35, p: pose({ ...RA, lean: 0.42, crouch: 28, head: 0.16, hands: [[-62, 16], [42, -44]], mood: "shock" }), dur: 0.2, ease: "back" }]);
  const c = [A(t, "ra", TEAR_X, p, { z: 0.1 })], u = between(t, splat, splat + 0.22);
  if (u > 0) c.push(A(t, "farmer", TEAR_X + 1.18, keys(t, [{ t: splat, p: pose({ crouch: 60, mood: "sleep" }) }, { t: splat + 0.22, p: P.cheer, dur: 0.2, ease: "back" }, { t: splat + 0.62, p: pose({ lean: 0.15, hands: [[-54, -20], [70, -150 + 16 * Math.sin(t * 24)]], elbow: [1, 1], mood: "angry" }), dur: 0.15 }]), { z: -0.1, flip: true, scale: 0.42 * (u < 1 ? 1.25 * u : 1) + 0.02 }));
  return c;
};
const meetAt = (t: number): Actor[] => {
  const all = (i: number, idle: Pose) => keys(t, [{ t: 0, p: idle }, { t: point + 0.02 * i, p: POINT, dur: 0.14, ease: "back" }]), talk = (i: number) => 14 * Math.sin(t * 7 + i * 2.2);
  const idle = (i: number) => pose({ lean: 0.1, hands: [[-54, -14], [58, -70 + talk(i)]], elbow: [1, 1], mood: i % 2 ? "worried" : "calm" });
  return [A(t, "ra", 0.02, keys(t, [{ t: 0, p: pose({ ...RA, mood: "angry", hands: [[-62, 16], [52, -80 + talk(4)]], elbow: [1, 1] }) }, { t: point + 0.22, p: pose({ ...RA, lean: -0.16, head: -0.06, hands: [[-62, 12], [30, -156]], elbow: [1, 1], mood: "shock" }), dur: 0.14, ease: "back" }]), { z: 0.7 }),
    A(t, "nut", -0.98, all(1, idle(1)), { z: 0.95 }), A(t, "shu", -1.16, all(0, idle(0)), { z: -0.3 }), A(t, "geb", 1.2, all(2, idle(2)), { z: 0.1, flip: true })];
};
const EX = 0.5;
const eyeAt = (t: number): Actor[] => {
  if (t < rage) {
    const x = L(2.7, EX, smooth(between(t, cutEye, cutEye + 1.5))), w = walk((2.7 - x) / (WALK_STRIDE * SU)), here = t > cutEye + 1.45;
    const sway = Math.sin(t * 6), dance = pose({ lean: 0.08 * sway, crouch: 10 + 6 * Math.abs(sway), hands: [[-60, -46 - 12 * sway], [62, -148 + 14 * Math.sin(t * 20)]], elbow: [1, 1], hold: [null, { prop: "sistrum", angle: 0.25 * Math.sin(t * 20) }], mood: "grin" });
    const p = here ? keys(t, [{ t: 0, p: dance }, { t: rage - 0.08, p: pose({ ...dance, lean: 0.3, head: 0.4, crouch: 26, hold: [null, null], hands: [[-40, 10], [40, 10]], mood: "sleep" }), dur: 0.34 }]) : { ...w, hands: dance.hands, elbow: dance.elbow, hold: dance.hold, mood: "grin" as const };
    return [A(t, "hathor", x, p, { flip: true }), A(t, "ra", -1.0, keys(t, [{ t: 0, p: raProud }, { t: rage - 0.2, p: RA, dur: 0.3 }]), { z: 0.5 })];
  }
  const g = t - rage, big = g < 0.12 ? L(0.98, 1.6, g / 0.12) : L(1.6, 1.35, smooth((g - 0.12) / 0.25)), run0 = off - 0.1;
  const roar = pose({ lean: 0.24, crouch: 26, head: -0.14, feet: [[-64, 0], [56, 0]], hands: [[-112, -104], [108, -116]], elbow: [1, -1], mood: "roar" });
  const crouchd = pose({ lean: 0.62, crouch: 58, feet: [[-70, 0], [50, 0]], hands: [[-70, 10], [60, 26]], elbow: [1, 1], mood: "angry" });
  const c = [A(t, "ra", -1.0 - 0.25 * smooth(g / 0.3), pose({ ...FREEZE, lean: -0.42, crouch: 34, hold: [W, null], hands: [[-66, 4], [70, -120]] }), { z: 0.5 })], fly = Math.max(0, t - run0 - 0.25);
  const p = keys(t, [{ t: rage, p: roar }, { t: run0 + 0.2, p: crouchd, dur: 0.3 }, { t: run0 + 0.36, p: pose({ lean: 0.8, crouch: 0, feet: [[-110, -30], [-60, -60]], hands: [[90, -120], [116, -90]], front: 2, mood: "roar" }), dur: 0.12 }]);
  c.push(A(t, "sekhmet", EX + 9 * fly, { ...p, head: p.head + (t < run0 ? 0.05 * Math.sin(t * 44) : 0) }, { z: -0.05, y: 5 * fly - 6 * fly * fly, scale: big, flip: t < run0, shadow: fly > 0 ? 0.4 : 1, flash: g < 0.1 ? 0.9 : 0 }));
  return c;
};
// ---- the desert: they run right, she comes in great leaps behind them ----
const VR = 4.2, xh = (t: number) => SET.desert + VR * (Math.min(t, landed) - cutRun) + 0.55 * smooth(between(t, landed, landed + 0.3));
const chaseAt = (t: number): Actor[] => {
  if (t > scuffle + 0.16) return [];
  const c: Actor[] = [], who: CastName[] = ["farmer", "weaver", "brewer", "scribe"], off4 = [0.15, -0.75, -1.45, 0.95], zs = [-0.3, 0.35, 0.05, 0.6], S1 = RUN_STRIDE * SU * 0.88;
  who.forEach((w, i) => {
    const x = xh(t) + off4[i], r = runPose((x - SET.desert) / S1 + i * 0.27, { mood: i % 2 ? "worried" : "shock", lean: 0.2, hold: i === 0 && t < landed ? [null, HOE] : [null, null], ...(i % 2 ? {} : { hands: [[-70, -150 + 14 * Math.sin(t * 20)], [74, -156 - 14 * Math.sin(t * 20 + i)]] as [P2, P2] }) });
    c.push(A(t, w, x, t < landed ? r : keys(t, [{ t: landed, p: r }, { t: landed + 0.18, p: pose({ ...FREEZE, lean: -0.5, crouch: 26, feet: [[10, 0], [70, -14]], toe: [0, -0.6] }), dur: 0.14, ease: "back" }]), { z: zs[i], still: 0 }));
  });
  const hop = 0.74, n = (t - cutRun) / hop, u = n - Math.floor(n), gap = L(-3.6, -2.0, between(t, cutRun, leap));
  const bound = blend(pose({ lean: 0.7, crouch: 44, feet: [[-60, 0], [40, 0]], hands: [[40, 0], [80, 10]], front: 2, mood: "roar" }), pose({ lean: 0.62, crouch: 0, feet: [[-120, -20], [-40, -46]], toe: [0.8, 0.3], hands: [[60, -150], [116, -120]], elbow: [1, 1], front: 2, mood: "roar" }), smooth(Math.sin(Math.PI * u) * 1.4));
  if (t < leap) c.push(A(t, "sekhmet", xh(t) + gap, bound, { z: 2.6, y: 1.25 * Math.sin(Math.PI * u), still: 0 }));
  else if (t < landed) { const v = between(t, leap, landed); c.push(A(t, "sekhmet", L(xh(leap) - 2.0, xh(landed) + 2.35, v), pose({ lean: 0.3 - 0.5 * v, feet: [[-90, -40], [10, -80]], hands: [[-90, -170], [100, -170]], elbow: [1, -1], mood: "roar" }), { z: L(2.6, 0.1, v), y: 3.0 * Math.sin(Math.PI * v) ** 0.8, still: 0, shadow: 0.5 })); }
  else c.push(A(t, "sekhmet", xh(landed) + 2.35 - 1.7 * smooth(between(t, scuffle - 0.12, scuffle + 0.1)), keys(t, [{ t: landed, p: pose({ lean: 0.5, crouch: 58, feet: [[-80, 0], [62, 0]], hands: [[-90, -40], [70, 40]], squash: 0.08, mood: "angry" }) }, { t: landed + 0.32, p: pose({ lean: 0.25, crouch: 26, feet: [[-64, 0], [56, 0]], hands: [[-116, -110], [112, -122]], elbow: [1, -1], mood: "roar" }), dur: 0.24, ease: "back" }]), { flip: true, z: -0.05, still: 0 }));
  return c;
};
// ---- back at the temple ----
const backAt = (t: number): Actor[] => {
  const x0 = -3.1, x1 = -0.55, arrive = cutBack + 1.75, v = WALK_STRIDE * KS, x = L(x0, x1, between(t, cutBack, arrive)), go = Math.max(0, t - wasnt - 0.45);
  const HB = { prop: "hoe", angle: 2.5 }, happy = pose({ lean: -0.08, crouch: 8, head: 0.1 * Math.sin(t * 5), hands: [[-72, 6], [14, -70 - 7 * Math.abs(Math.sin(t * 6))]], elbow: [1, 1], hold: [HB, null], mood: "grin" });
  const p = t < arrive ? walk((x - x0) / v, { mood: "grin", hold: [HB, null] }) : go > 0 ? walk(go * 1.5 / v, { mood: "smug", hands: [[-70, -10], [64, -150]] }) : keys(t, [{ t: arrive, p: pose({ mood: "grin", hold: [HB, null] }) }, { t: heart, p: happy, dur: 0.3 }, { t: enough + 0.3, p: pose({ ...happy, lean: 0.05, hands: [[-64, 0], [58, -10]], hold: [HB, null], mood: "calm" }), dur: 0.2 }, { t: wasnt, p: pose({ ...P.shrug, mood: "smug" }), dur: 0.18, ease: "back" }]);
  const r = keys(t, [{ t: 0, p: pose({ ...RA, mood: "worried" }) }, { t: heart + 0.5, p: pose({ ...RA, lean: -0.2, hands: [[-62, 10], [60, -96]], mood: "shock" }), dur: 0.2, ease: "back" }, { t: enough, p: pose({ ...RA, lean: 0.24, crouch: 10, hands: [[-62, 16], [104, -104]], elbow: [1, 1], mood: "roar" }), dur: 0.14, ease: "back" }, { t: wasnt + 0.45, p: pose({ ...RA, lean: 0.1, hands: [[-62, 14], [26, -150]], head: 0.3, elbow: [1, 1], mood: "worried" }), dur: 0.35 }]);
  return [A(t, "ra", 0.98, r, { flip: true, z: 0.3 }), A(t, "sekhmet", x - 1.5 * go, p, { flip: go > 0, z: -0.05 })];
};
const VX = SET.beer + 1.05;
const beerAt = (t: number): Actor[] => {
  const X = SET.beer, tilt = L(0.15, 2.15, smooth(between(t, dyed - 0.4, dyed)));
  const c = [A(t, "ra", X - 0.72, keys(t, [{ t: 0, p: pose({ ...RA, hands: [[-62, 16], [70, -100]], elbow: [1, 1], mood: "angry" }) }, { t: reveal + 0.1, p: pose({ ...raProud, hands: [[-64, 14], [80, -170]], mood: "roar" }), dur: 0.25, ease: "back" }, { t: dyed - 0.5, p: pose({ ...RA, mood: "smug", hands: [[-62, 16], [90, -90]], elbow: [1, 1] }), dur: 0.4 }]), { z: 0.2 }),
    A(t, "geb", VX + 0.98, pose({ lean: 0.16, crouch: 6, hands: [[34, -128], [64, -150]], elbow: [1, 1], front: 2, hold: [null, JAR(tilt)], mood: t > dyed ? "grin" : "calm" }), { z: 0.55, flip: true, y: 0.28, still: 0.3 })];
  for (let i = 0; i < 2; i++) { const x = X - 3.4 + ((t - cutBeer) * 1.5 + i * 3.4) % 6.8; c.push(A(t, i ? "brewer" : "shu", x, walk(x / (WALK_STRIDE * SU * 0.95), { hands: [[20, -118], [44, -112]], elbow: [1, 1], front: 2, hold: [null, JAR(0)], mood: i ? "strain" : "worried" }), { z: 2.9 + i * 0.7, still: 0 })); }
  return c;
};
const pourTilt = (t: number, i: number) => L(0.1, 2.05, smooth(between(t, pour - 0.15 + i * 0.13, pour + 0.3 + i * 0.13)));
const pourAt = (t: number): Actor[] => (["shu", "nut", "geb"] as CastName[]).map((w, i) => {
  const u = pourTilt(t, i), k = (u - 0.1) / 1.95;
  return A(t, w, BANK - [2.05, 1.32, 0.6][i], pose({ lean: L(-0.12, 0.2, k), crouch: 12, feet: [[-46, 0], [40, 0]], hands: [[L(20, 66, k), -104], [L(44, 92, k), -112]], elbow: [1, 1], front: 2, hold: [null, JAR(u + 0.05 * Math.sin(t * 9 + i))], mood: ["strain", "worried", "calm"][i] as Pose["mood"] }), { z: [0.5, 0.25, -0.15][i], still: 0.5 });
});

// ---- the morning: she wades in, drinks it all, and meets a human ----
const DX = SET.field + 1.15, DZ = 0.6;
const wobble = (t: number) => Math.sin((t - drinkB) * 2.7);
const sekhmetField = (t: number): Actor => {
  const x0 = DX - 4.2, v = WALK_STRIDE * KS;
  if (t < stop) { const x = L(x0, DX, between(t, cutDawn, stop)); return A(t, "sekhmet", x, walk((x - x0) / v, { lean: 0.22, mood: "angry" }), { z: DZ, floor: beerLevel(t), shadow: 0 }); }
  const dr = drunkBy(t), gulp = Math.sin(t * 15), on = t > drinkA && t < drinkB;
  // on all fours, lapping like a lioness: the muzzle dips to the surface with every gulp and follows it down
  const low = 1 - beerLevel(t) / FULL, drink = pose({ lean: 1.3 + 0.03 * gulp, crouch: 96 + 5 * gulp + 8 * low, head: -0.5 + 0.09 * gulp, feet: [[-96, 0], [-20, 0]], hands: [[96, 96], [158, 100]], front: 0, mood: "roar" });
  const s = wobble(t), drunk = pose({ lean: 0.13 * s, crouch: 14 + 6 * Math.abs(s), head: 0.16 * Math.sin((t - drinkB) * 2.1), feet: [[-46, 0], [44, 0]], hands: [[-84, -26 - 14 * s], [80, -30 + 14 * s]], elbow: [1, -1], mood: "dazed" });
  const toHuman = pose({ ...drunk, lean: 0.34 + 0.04 * s, crouch: 34, head: 0.12, hands: [[-80, -30], [58, -52]], elbow: [1, 1] }), hu = humanX(t), k = KS;
  const reachH: P2 = [(hu - DX) / k, -(BIBLE.farmer.size * SU * 336) / k + 130 - 9 * Math.max(0, Math.sin((t - pat) * 13))];
  let p = keys(t, [{ t: stop, p: pose({ lean: 0.12, mood: "angry", hands: [[-66, -30], [64, -40]] }) }, { t: sniff, p: pose({ lean: 0.42, crouch: 26, head: 0.18, hands: [[-70, -40], [50, 0]], mood: "shock" }), dur: 0.35, ease: "back" }, { t: drinkA, p: drink, dur: 0.3 },
    { t: drinkB + 0.35, p: drunk, dur: 0.4, ease: "back" }, { t: meetHuman + 0.55, p: toHuman, dur: 0.4 }, { t: pat, p: pose({ ...toHuman, hands: [[-80, -30], reachH], mood: "dazed" }), dur: 0.22 }, { t: topple - 0.05, p: drunk, dur: 0.3 }]);
  const f = between(t, topple, crash), spin = -(Math.PI / 2) * f * f;
  if (t > topple) p = blend(p, pose({ crouch: 0, lean: 0, hands: [[-88, -60], [92, -80]], feet: [[-24, 0], [30, 0]], elbow: [1, -1], mood: "sleep" }), smooth(f));
  const snore = t > crash ? 0.03 * Math.sin((t - crash) * 3) : 0;
  return A(t, "sekhmet", DX + (t > topple ? 0.9 * f : 0), { ...p, belly: smooth(dr) + (on ? 0.07 * gulp * dr : 0) + snore, spin, sweat: 0 }, { z: DZ, y: 0.36 * f, floor: beerLevel(t), shadow: beerLevel(t) > 0.05 ? 0 : 1, still: on ? 0 : 0.7 });
};
const humanX = (t: number) => { const a = DX + 3.3, b = DX + 1.02; return L(a, b, smooth(between(t, meetHuman - 1.0, meetHuman + 0.35))) + 0.35 * smooth(between(t, topple - 0.15, topple + 0.2)); };
const dawnAt = (t: number): Actor[] => {
  const c: Actor[] = [];
  // two people behind the palm on the bank watch everything
  const scared = (i: number) => pose({ lean: 0.2, crouch: 34, head: 0.05 * Math.sin(t * 23 + i), hands: [[10, -90 + 2 * Math.sin(t * 40)], [34, -96 + 2 * Math.sin(t * 37 + i)]], elbow: [1, 1], front: 2, mood: t > drinkA ? "shock" : "worried" });
  c.push(A(t, "weaver", BANK - 0.48, scared(0), { z: 3.1, seed: 1 }), A(t, "scribe", BANK - 1.0, scared(1), { z: 3.4, seed: 2 }));
  if (t > meetHuman - 1.05) { const x = humanX(t), mv = t < meetHuman + 0.3; c.push(A(t, "farmer", x, mv ? walk((DX + 3.3 - x) / (WALK_STRIDE * SU * 0.88), { lean: 0.14, crouch: 24, hands: [[-30, -70], [40, -76]], mood: "worried" }) : keys(t, [{ t: 0, p: pose({ ...FREEZE, crouch: 18, lean: -0.05, hands: [[-24, -50], [26, -52]], mood: "shock" }) }, { t: pat + 0.05, p: pose({ crouch: 34, lean: 0, hands: [[-40, -10], [40, -10]], mood: "pain" }), dur: 0.1 }, { t: topple + 0.1, p: FREEZE, dur: 0.15, ease: "back" }, { t: crash + 0.6, p: P.shrug, dur: 0.3 }]), { flip: true, z: DZ - 0.2, floor: beerLevel(t), shadow: 1 })); }
  c.push(sekhmetField(t));
  return c;
};
// ---- Ra has had enough ----
const CX = SET.cow, CK = 2.05, cowFeet = (t: number) => { const u = Math.max(0, t - rise); return 0.95 * u * u * (u < 1.6 ? 1 : 0) + (u >= 1.6 ? 2.43 + 3.04 * (u - 1.6) : 0); };
export const cowAt = (t: number): (Cow & { x: number; y: number; z: number; k: number }) | null => {
  if (t < cutCow || t >= cutParty) return null;
  const u = Math.max(0, t - rise); return { x: CX + 0.35 * u, y: cowFeet(t), z: 0.4, k: CK, step: u * 0.55, head: 0.06 * Math.sin(t * 2) - (u > 0 ? 0.12 * smooth(u) : 0), blink: (t * 0.7) % 1.9 < 0.12 ? 1 : 0, tail: t * 4 };
};
const tiredAt = (t: number): Actor[] => {
  const arg = (i: number) => pose({ lean: 0.24 + 0.1 * Math.sin(t * 11 + i), crouch: 12, hands: [[-56, -30 + 20 * Math.sin(t * 13 + i)], [76, -112 + 26 * Math.sin(t * 15 + i * 2)]], elbow: [1, 1], mood: "roar" });
  const sit = pose({ lean: 0.34, crouch: 62, feet: [[24, 0], [50, 0]], knee: [-1, -1], hands: [[-10, -20], [74, 14]], elbow: [1, 1], head: 0.2, mood: "calm" });
  return [A(t, "ra", CX, keys(t, [{ t: 0, p: sit }, { t: sigh + 0.1, p: pose({ ...sit, lean: 0.5, crouch: 66, head: 0.3, hands: [[-6, -12], [84, 26]], mood: "worried" }), dur: 0.4 }]), { z: 0.2 }),
    A(t, "farmer", CX - 1.12, arg(0), { z: 0.5 }), A(t, "brewer", CX + 1.15, arg(1), { z: 0.55, flip: true }), A(t, "scribe", CX - 1.75, arg(3), { z: 1.5 }), A(t, "weaver", CX + 1.72, arg(2), { z: 1.4, flip: true })];
};
const rideAt = (t: number): Actor[] => {
  const cw = cowAt(t)!, who: CastName[] = ["farmer", "brewer", "weaver", "scribe"], gone = t > rise + 0.2, x4 = [-2.7, 2.9, -1.9, 2.1];
  const ride = pose({ lean: 0.04, crouch: 0, feet: [[40, -70], [58, -66]], knee: [-1, -1], hands: [[-60, 14], [60, -40]], hold: [null, null], mood: "calm" });
  const by = keys(t, [{ t: 0, p: ride }, { t: rise + 0.9, p: pose({ ...ride, hands: [[-60, 14], [60, -162]], elbow: [1, 1], mood: "grin" }), dur: 0.3, ease: "back" }]);
  const wave = t > rise + 0.9 ? 12 * Math.sin(t * 11) : 0;
  return [...who.map((w, i) => A(t, w, CX + x4[i], gone ? pose({ ...P.lookUp, head: -0.4, hands: [[-60, -30], [64, i % 2 ? -150 + 14 * Math.sin(t * 9 + i) : -60]], elbow: [1, 1], mood: i % 2 ? "worried" : "shock" }) : FREEZE, { z: i < 2 ? -0.5 : 1.4, flip: i % 2 === 1 })),
    A(t, "ra", cw.x - 0.25, { ...by, hands: [by.hands[0], [by.hands[1][0] + wave, by.hands[1][1]]] }, { z: 0.3, y: cw.y + 318 * CK * SU - 0.72, shadow: 0 })];
};
// ---- the festival ----
const partyAt = (t: number): Actor[] => {
  const X = SET.party, who: CastName[] = ["brewer", "weaver", "farmer", "scribe"], xs = [-1.02, 1.05, -0.3, 0.5], zs = [0.55, 0.4, -0.35, -0.15], order = [2, 1, 3, 0];
  const c = who.map((w, i) => {
    const at = B.falls[order[i]], b = Math.abs(Math.sin(t * 6.2 + i * 1.3)), gulp = Math.sin(t * 3.1 + i * 1.9) > 0, right = i % 2 === 1;
    const party = i === 0 ? pose({ lean: 0.1, crouch: 6 + 14 * b, hands: [[-10, -84], [34 - 12 * b, -96]], elbow: [1, 1], front: 1, hold: [{ prop: "drum", angle: 0.1 }, null], mood: "grin" })
      : pose({ lean: gulp ? -0.2 : 0.06, crouch: 4 + 16 * b, head: gulp ? -0.2 : 0, hands: [[-74, -110 - 40 * b], gulp ? [30, -166] : [66, -130]], elbow: [1, 1], hold: [null, JAR(gulp ? -1.35 : 0.1)], mood: gulp ? "sleep" : "grin" });
    const u = between(t, at, at + 0.42), dir = i === 0 || i === 3 ? 1 : -1;
    if (u <= 0) return A(t, w, X + xs[i], party, { z: zs[i], flip: right, still: 0 });
    const down = blend(party, pose({ crouch: 0, hands: [[-80, -70], [84, -96]], feet: [[-22, 0], [28, 0]], elbow: [1, -1], mood: "sleep" }), smooth(u));
    const hic = i === 2 && t > religion + 0.62 ? smooth(between(t, religion + 0.62, religion + 0.75)) * (1 - smooth(between(t, religion + 1.15, religion + 1.35))) : 0;
    return A(t, w, X + xs[i] + (right ? -dir : dir) * -0.75 * u, { ...down, spin: dir * (Math.PI / 2) * u * u, hands: [down.hands[0], [down.hands[1][0] + 30 * hic, down.hands[1][1] - 40 * hic]] }, { z: zs[i] + (u >= 1 ? 0 : 0), y: 0.24 * u + 0.02 * Math.sin(t * 2.6 + i) * u, flip: right, still: 0.2 });
  });
  // Hathor, whose feast it was, looks on and shakes her rattle
  const s = Math.sin(t * 6), a = smooth(between(t, out1 + 1.2, religion));
  c.push(A(t, "hathor", X + 0.05, pose({ lean: 0.05 * s, crouch: 8, hands: [[-78, L(-40, -150, a)], [70, -150 + 10 * Math.sin(t * 19)]], elbow: [1, 1], hold: [null, { prop: "sistrum", angle: 0.2 * Math.sin(t * 19) }], mood: "grin" }), { z: 1.6, y: 0.45, scale: 1.25, shadow: 0 }));
  return c;
};

export const castAt = (t: number): Actor[] => {
  if (thumbOn) return THUMB.cast;
  return t < cutPlot ? templeOld(Math.max(t, back)) : t < cutTear ? plotAt(t) : t < cutMeet ? tearAt(t) : t < cutEye ? meetAt(t) : t < cutRun ? eyeAt(t) : t < cutBack ? chaseAt(t) : t < cutBeer ? backAt(t) : t < cutPour ? beerAt(t) : t < cutDawn ? pourAt(t) : t < cutTired ? dawnAt(t) : t < cutCow ? tiredAt(t) : t < cutParty ? rideAt(t) : partyAt(t);
};

// ---------------- beer in the air, things in the air ----------------
export type Stream = { a: P2; b: P2; z: number; wa: number; wb: number; col: string; up: boolean };
const RED = "#d5222e";
export const streamsAt = (t: number): Stream[] => {
  const out: Stream[] = [];
  if (t > dyed - 0.12 && t < cutPour) { const g = beerAt(t)[1], a = tipOf(g, 1); out.push({ a, b: [VX + 0.05, 1.16], z: 0.5, wa: 9, wb: 14, col: RED, up: false }); }
  if (t > cutPour && t < cutDawn) pourAt(t).forEach((g, i) => { if (pourTilt(t, i) > 1.45) { const a = tipOf(g, 1); out.push({ a, b: [a[0] + 0.28, Math.max(0.02, beerLevel(t))], z: g.z - 0.04, wa: 8, wb: 15, col: RED, up: false }); } });
  return out;
};
export type Flying = { prop: string; x: number; y: number; z: number; rot: number; scale: number };
export const flyingAt = (t: number): Flying[] => {
  const out: Flying[] = [], thrown = (prop: string, at: number, life: number, x: number, y: number, vx: number, vy: number, z: number, s = 1) => { const u = t - at; if (u > 0 && u < life) out.push({ prop, x: x + vx * u, y: Math.max(0.12, y + vy * u - 4.9 * u * u), z, rot: u * 9 * Math.sign(vx), scale: s }); };
  const X = xh(landed) + 0.7;
  if (t < cutBack) { thrown("hoe", scuffle + 0.12, 1.5, X, 1.2, -1.5, 5.2, -0.9, 0.95); thrown("jar", scuffle + 0.45, 1.3, X, 1.2, 1.3, 5.0, -0.9, 0.9); thrown("jar", scuffle + 0.85, 1.2, X, 1.2, -0.8, 5.6, -0.9, 0.8); }
  if (t > cutParty) for (const i of [1, 2, 3]) { const at = B.falls[[2, 1, 3, 0][i]]; thrown("jar", at + 0.05, 9, SET.party + [0, 1.05, -0.3, 0.5][i], 1.5, i % 2 ? 0.45 : -0.4, 1.6, -0.55 - 0.1 * i, 0.88); const j = out[out.length - 1]; if (j && t > at + 0.8) { j.x = SET.party + [0, 1.05, -0.3, 0.5][i] + (i % 2 ? 0.45 : -0.4) * 0.8; j.rot = 1.57; } }
  return out;
};
/** where her muzzle meets the beer */
const muzzle = (t: number): P2 => { const s = sekhmetField(t), m = mouthAt(BIBLE.sekhmet.look, s.p); return [s.x + m[0] * KS, s.y - m[1] * KS]; };
export type Bit = { kind: "heart" | "z" | "tear" | "drop" | "tongue"; x: number; y: number; z: number; s: number; rot: number };
export const heartsAt = (t: number): Bit[] => {
  const out: Bit[] = [], rising = (kind: Bit["kind"], a: number, b: number, x: number, y: number, z: number, gap: number, s: number, spread: number) => { for (let i = 0; a + i * gap < b; i++) { const u = (t - a - i * gap) / 1.5; if (u > 0 && u < 1) out.push({ kind, x: x + spread * (rnd(i, 3) - 0.5) + 0.12 * Math.sin(u * 7 + i), y: y + 1.0 * u, z, s: s * Math.sin(Math.PI * Math.min(1, u * 1.15 + 0.12)), rot: 0.2 * Math.sin(u * 6 + i) }); } };
  rising("heart", cutEye + 0.9, rage - 0.5, EX, 1.2, 0.35, 0.2, 0.36, 2.1);
  if (t > cutBack && t < cutBeer) rising("heart", heart, heart + 0.8, -0.55, 1.75, 0.35, 0.2, 0.42, 1.9);
  if (t > crash && t < cutTired) rising("z", crash + 0.25, cutTired, DX - 1.2, 0.95, DZ - 0.3, 0.42, 0.34, 0.3);
  if (t > cutParty) { rising("z", B.falls[1] + 0.6, 1e3 > t ? t + 0.01 : t, SET.party - 0.4, 0.6, -0.6, 0.45, 0.28, 2.0); rising("heart", religion, t + 0.01, SET.party, 1.7, 1.9, 0.2, 0.4, 2.6); }
  // the tongue scoops the beer up: rot carries how far it is out (1 = deep in the beer, 0 = curled up with a mouthful)
  if (thumbOn || (t > drinkA + 0.12 && t < drinkB)) { const m = muzzle(thumbOn ? THUMB.t : t); out.push({ kind: "tongue", x: m[0], y: m[1], z: DZ - 0.06, s: 1.15, rot: thumbOn ? 0.9 : 0.5 + 0.5 * Math.sin(t * 15 - 0.6) }); }
  if (t > drinkA + 0.1 && t < drinkB) for (let i = 0; i < 12; i++) { // splashes thrown up by the lapping
    const life = 0.5, n = Math.floor(t / life + i / 12), u = t / life + i / 12 - n, q = rnd(n * 12 + i, 2), [mx] = muzzle(t), dir = i % 2 ? 1 : -1;
    out.push({ kind: "drop", x: mx + dir * (0.12 + (0.35 + 0.6 * q) * u), y: beerLevel(t) + (1.5 + 1.7 * rnd(n * 12 + i, 5)) * u - 2.9 * u * u, z: DZ - 0.25, s: 0.1 + 0.14 * q, rot: dir * u * 2 });
  }
  if (t > tear && t < splat) { const u = between(t, tear, splat), h = 0.45, r = RAHEAD, g = Math.max(0, (u - h) / (1 - h)); out.push({ kind: "tear", x: r[0] + 0.16 + 0.5 * g, y: r[1] - 0.04 - 0.12 * Math.min(1, u / h) - (r[1] - 0.3) * g * g, z: -0.12, s: 0.34 * Math.min(1, u / h), rot: 0 }); }
  return out;
};
const RAHEAD: P2 = [TEAR_X + 0.62, 1.62];
export type Ripple = { x: number; y: number; z: number; r: number; k: number };
export const ripplesAt = (t: number): Ripple[] => {
  const lv = beerLevel(t), out: Ripple[] = []; if (lv < 0.03) return out;
  const ring = (x: number, z: number, r: number, sp: number, n = 3) => { for (let i = 0; i < n; i++) { const u = (t * sp + i / n) % 1; out.push({ x, y: lv, z, r: r * (0.25 + 0.75 * u), k: 0.85 * (1 - u) }); } };
  if (t < cutDawn) for (const m of streamsAt(t)) ring(m.b[0], m.z, 0.7, 1.4);
  else { const s = sekhmetField(t); ring(s.x, DZ, 1.5, t < stop ? 1.3 : 0.9); if (t > drinkA && t < drinkB) ring(muzzle(t)[0], DZ - 0.1, 0.9, 2.0, 3); }
  return out;
};

// ---------------- effects ----------------
export const burstsAt = (t0: number): Burst[] => {
  const out: Burst[] = [], add = (kind: Burst["kind"], at: number, life: number, x: number, y: number, z: number, r: number, o: Partial<Burst> = {}) => {
    if (t0 >= at && t0 < at + life) out.push({ kind, x, y, z, r, t: (t0 - at) / life, seed: Math.round(at * 100), ...o });
  };
  for (const [a, x, y] of [[silver, 0.4, 1.12], [silver + 0.3, 0.42, 1.05], [gold, 0.75, 1.5], [stone, 0.7, 1.85]]) add("sparks", a, 0.4, x, y, -0.2, 0.75, { n: 9 });
  add("sparks", splat, 0.35, TEAR_X + 1.15, 0.25, -0.25, 0.8, { n: 10 }); add("ring", splat, 0.4, TEAR_X + 1.15, 0.2, -0.2, 0.9, { col: "150,215,255" });
  add("ring", point, 0.35, 0.05, 1.55, 0.5, 1.6, { col: "255,235,180" });
  add("hit", rage, 0.28, EX, 1.5, 0.1, 1.9); add("ring", rage, 0.6, EX, 1.5, -0.2, 4.2, { col: "255,120,50" }); add("ring", rage + 0.16, 0.6, EX, 1.5, -0.2, 3.2, { col: "255,210,120" }); add("sparks", rage, 0.7, EX, 1.5, -0.3, 2.8, { n: 26 }); add("dust", rage, 0.9, EX, 0.05, 0.3, 2.2);
  add("dust", off + 0.15, 0.7, EX, 0.05, -0.2, 1.5);
  if (t0 > cutRun - 0.1 && t0 < cutBack) {
    for (let i = 0; i < 26; i++) { const at = cutRun + 0.13 * i; if (at < landed) add("dust", at, 0.55, xh(at) - 0.5 - 0.9 * rnd(i, 4), 0.05, 0.3, 0.8); }
    for (let i = 1; i < 9; i++) { const at = cutRun + 0.74 * i; if (at < leap + 0.05) add("dust", at, 0.6, xh(at) + L(-3.6, -2.0, between(at, cutRun, leap)), 0.05, 2.4, 1.6); }
    add("hit", landed, 0.24, xh(landed) + 2.0, 0.3, -0.15, 1.2); add("ring", landed, 0.5, xh(landed) + 2.0, 0.3, -0.1, 3.2, { col: "255,170,90" }); add("dust", landed, 0.9, xh(landed) + 2.0, 0.05, 0.3, 2.4);
    for (let i = 0; i < 14; i++) { const at = scuffle + i * 0.2; if (at < cutBack) add("dust", at, 0.62, xh(landed) + 0.7 + 0.8 * (rnd(i, 6) - 0.5), 0.5, -0.5 - 0.02 * i, 1.55, { n: 11 }); }
    for (let i = 0; i < 5; i++) { const at = scuffle + 0.1 + i * 0.36; add("hit", at, 0.2, xh(landed) + 0.7 + 1.5 * (rnd(i, 7) - 0.5), 1.0 + 0.9 * rnd(i, 8), -0.95, 0.6); }
  }
  add("ring", enough, 0.35, 0.35, 1.5, 0.2, 1.3, { col: "255,235,180" }); add("dust", enough, 0.5, 1.3, 0.05, 0.1, 0.8);
  add("ring", dyed + 0.1, 0.5, VX, 1.25, 0.3, 1.6, { col: "255,90,80" }); add("sparks", dyed + 0.1, 0.5, VX, 1.3, 0.2, 1.4, { n: 12 });
  add("dust", crash - 0.02, 0.6, DX - 1.6, 0.05, DZ + 0.4, 1.2); add("dust", crash - 0.02, 0.6, DX + 0.6, 0.05, DZ + 0.4, 1.2); add("ring", crash, 0.45, DX - 0.6, 0.2, DZ - 0.3, 2.6, { col: "255,235,200" });
  add("dust", rise + 0.05, 0.9, CX, 0.05, 0.1, 2.6);
  B.falls.forEach((a, i) => add("dust", a + 0.36, 0.6, SET.party + [-0.6, 0.5, 0.2, -0.3][i], 0.05, -0.5, 0.95));
  if (t0 > drinkB + 0.2 && t0 < topple + 0.1) { const s = sekhmetField(t0); out.push({ kind: "stars", x: s.x + 0.1 + 0.3 * s.p.lean, y: 2.72, z: DZ - 0.3, r: 0.62, t: t0, seed: 3 }); }
  return out;
};

// ---------------- light on the cast ----------------
export const cardLight = (a: { who: CastName; x?: number; flash?: number }, t: number): CardLight => {
  const name = lightAt(t), n = Math.sin(t * 13) * 0.5 + Math.sin(t * 29) * 0.3, f = flashAt(t), x = a.x ?? 0;
  if (name === "day") return { amb: [1.04, 1.0, 0.95], rim: [1.3, 1.05, 0.6], rimDir: [0.7, 0.7], rimW: 9, flash: a.flash };
  if (name === "golden") return { amb: [1.02, 0.88, 0.8], rim: [2.1, 1.15, 0.45], rimDir: [0.6, 0.7], rimW: 12, flash: a.flash };
  if (name === "rage") return { amb: [0.98 + 0.5 * f, 0.72 + 0.4 * f, 0.66 + 0.2 * f], rim: [2.8, 0.95, 0.3], rimDir: [x > 90 ? 0.2 : -0.6, 0.8], rimW: 15, flash: a.flash };
  let b = BOWLS[0]; for (const q of BOWLS) if (Math.abs(q[0] - x) < Math.abs(b[0] - x)) b = q;
  return { amb: [0.8, 0.82, 1.04], rim: [0.6, 0.85, 1.6], rimDir: [-0.6, 0.8], rimW: 11, key: { at: [b[0], 1.3, 0], col: [0.95 + 0.14 * n, 0.45 + 0.05 * n, 0.12], r: 3.0 }, flash: a.flash };
};

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = { x: number; y: number; d: number; z?: number; px?: number; py?: number; fov?: number; roll?: number };
/** look at (x, y, z) from d metres; px, py move the lens sideways and up for a slanted view */
const S = (o: Shot): Cam => ({ look: [o.x, o.y, o.z ?? 0], pos: [o.x + (o.px ?? 0), Math.max(0.35, o.y + (o.py ?? 0)), (o.z ?? 0) - o.d], fov: o.fov ?? 42, roll: o.roll ?? 0 });
type CamKey = { t: number; d: number; s: (t: number) => Cam };
const mixCam = (a: Cam, b: Cam, u: number): Cam => ({ pos: a.pos.map((v, i) => L(v, b.pos[i], u)) as V3, look: a.look.map((v, i) => L(v, b.look[i], u)) as V3, fov: L(a.fov, b.fov, u), roll: L(a.roll, b.roll, u) });
const drift = (t: number, a: number, rate: number) => Math.exp(-rate * Math.max(0, t - a)); // every hold creeps in
const FX = SET.field;
/** t = the move starts, d = its length; a key with d 0 is a cut */
const CAM: CamKey[] = [
  { t: 0, d: 0, s: (t) => S({ x: 0.1, y: 2.5, d: 13.5 * drift(t, back, 0.05), px: -1.5, py: 1.6, roll: 0.03 }) },
  { t: back + 0.5, d: 2.2, s: (t) => S({ x: 0.1, y: 1.35, d: 7.2 * drift(t, back + 2, 0.06), px: 0.7, py: -0.5, roll: -0.03 }) },
  { t: old - 0.45, d: 0.8, s: (t) => S({ x: 0.4, y: 1.3, d: 4.6 * drift(t, old, 0.12), px: -0.5, py: -0.1, roll: 0.04 }) },
  { t: silver - 0.6, d: 0.6, s: (t) => S({ x: 0.36, y: 1.1, d: 3.3 * drift(t, silver, 0.1), px: 0.35, py: 0.1, roll: -0.04 }) },
  { t: gold - 0.5, d: 1.6, s: (t) => S({ x: 0.45, y: 1.5, d: 3.7 * drift(t, gold, 0.06), px: -0.4, py: -0.1, roll: 0.03 }) },
  { t: cutPlot, d: 0, s: (t) => S({ x: SET.plot, y: 1.05, d: 6.0 * drift(t, cutPlot, 0.08), px: 0.9, py: 0.1, roll: 0.05 }) },
  { t: plotting - 0.1, d: 0.9, s: (t) => S({ x: SET.plot, y: 1.45, d: 7.0 * drift(t, peek, 0.12), px: -0.4, py: 0.0, roll: -0.02 }) },
  { t: cutTear, d: 0, s: (t) => S({ x: TEAR_X + 0.15, y: 1.45, d: 3.9 * drift(t, cutTear, 0.12), px: 0.5, py: -0.1, roll: -0.04 }) },
  { t: tear + 0.2, d: 0.8, s: (t) => S({ x: TEAR_X + 0.62, y: 0.92, d: 4.3 * drift(t, splat, 0.14), px: -0.4, py: 0.1, roll: 0.03 }) },
  { t: cutMeet, d: 0, s: (t) => S({ x: 0.0, y: 1.5, d: 8.6 * drift(t, cutMeet, 0.09), px: 1.6, py: 0.8, roll: 0.05 }) },
  { t: point - 0.35, d: 0.45, s: (t) => S({ x: 0.03, y: 1.32, d: 7.5 * drift(t, point, 0.2), px: -0.4, py: -0.3, roll: -0.04 }) },
  { t: cutEye, d: 0, s: (t) => S({ x: 0.1, y: 1.25, d: 7.8 * drift(t, cutEye, 0.05), px: -1.0, py: -0.3, roll: 0.03 }) },
  { t: cutEye + 1.4, d: 1.5, s: (t) => S({ x: -0.2, y: 1.35, d: 6.9 * drift(t, cutEye + 2.9, 0.08), px: 0.5, py: -0.2, roll: -0.03 }) },
  { t: rage - 0.03, d: 0.35, s: (t) => S({ x: 0.2, y: 1.62, d: 7.4 * drift(t, rage + 0.3, 0.22), px: -0.7, py: -1.05, roll: 0.07 }) },
  { t: off + 0.2, d: 0.45, s: (t) => S({ x: -0.95, y: 1.35, d: 5.4 * drift(t, off + 0.5, 0.15), px: 0.4, py: -0.2, roll: -0.04 }) }, // the old king, alone with what he started
  { t: cutRun, d: 0, s: (t) => S({ x: xh(t) - 0.3, y: 1.45, d: 8.4 * drift(t, cutRun, 0.05), px: 1.6, py: -0.45, roll: -0.04 }) },
  { t: leap, d: 0.5, s: (t) => S({ x: xh(t) + 0.85, y: 1.45, d: 8.4 * drift(t, landed, 0.18), px: -0.8, py: -0.8, roll: 0.05 }) },
  { t: scuffle, d: 0.6, s: (t) => S({ x: xh(landed) + 0.7, y: 1.25, d: 7.2 * drift(t, scuffle + 0.6, 0.06), px: 0.5, py: -0.3, roll: -0.03 }) },
  { t: cutBack, d: 0, s: (t) => S({ x: L(-1.5, 0.1, smooth(between(t, cutBack, cutBack + 1.8))), y: 1.42, d: 7.3 * drift(t, cutBack, 0.05), px: 0.9, py: -0.6, roll: 0.03 }) },
  { t: heart - 0.5, d: 0.9, s: (t) => S({ x: 0.05, y: 1.55, d: 7.0 * drift(t, heart, 0.06), px: -0.5, py: -0.3, roll: -0.03 }) },
  { t: enough - 0.4, d: 0.6, s: (t) => S({ x: 0.1, y: 1.45, d: 7.2 * drift(t, enough, 0.08), px: 0.5, py: -0.3, roll: 0.03 }) },
  { t: cutBeer, d: 0, s: (t) => S({ x: SET.beer - 0.45, y: 1.4, d: 4.6 * drift(t, cutBeer, 0.1), px: -0.5, py: -0.1, roll: -0.03 }) },
  { t: reveal - 0.1, d: 1.25, s: (t) => S({ x: SET.beer, y: 4.6, z: 4, d: 20 * drift(t, reveal + 1, 0.05), px: 2.0, py: 2.4, roll: 0.02 }) },
  { t: dyed - 0.75, d: 0.8, s: (t) => S({ x: VX + 0.2, y: 1.35, d: 5.4 * drift(t, dyed, 0.16), px: -0.6, py: 0.85, roll: -0.04 }) },
  { t: cutPour, d: 0, s: (t) => S({ x: BANK - 1.05, y: 1.35, d: 7.2 * drift(t, cutPour, 0.05), px: 1.1, py: 0.2, roll: 0.03 }) },
  { t: pour + 0.2, d: 1.8, s: (t) => S({ x: FX + 0.1, y: 1.3, z: 2, d: 13.5 * drift(t, pour + 2, 0.04), px: 1.6, py: 3.2, roll: -0.02 }) },
  { t: cutDawn, d: 0, s: (t) => S({ x: sekhmetField(t).x + 0.35, y: 1.4, z: DZ, d: 8.0 * drift(t, cutDawn, 0.05), px: 1.2, py: 0.2, roll: 0.03 }) },
  { t: sniff - 0.3, d: 0.7, s: (t) => S({ x: DX + 0.45, y: 1.05, z: DZ, d: 5.6 * drift(t, sniff + 0.4, 0.06), px: -0.9, py: 0.4, roll: -0.04 }) },
  { t: drinkA + 0.9, d: 2.2, s: (t) => S({ x: DX + 0.35, y: 1.0, z: DZ, d: 6.9 * drift(t, drinkB, 0.04), px: 0.9, py: 0.9, roll: 0.03 }) },
  { t: meetHuman - 0.5, d: 0.9, s: (t) => S({ x: DX + 0.55, y: 1.35, z: DZ, d: 6.3 * drift(t, meetHuman + 0.4, 0.05), px: -0.5, py: -0.2, roll: -0.03 }) },
  { t: topple, d: 0.55, s: (t) => S({ x: DX - 0.5, y: 1.0, z: DZ, d: 7.9 * drift(t, crash, 0.08), px: 0.5, py: 0.0, roll: 0.03 }) },
  { t: cutTired, d: 0, s: (t) => S({ x: CX + 0.22, y: 1.15, d: 6.6 * drift(t, cutTired, 0.08), px: 0.4, py: -0.1, roll: -0.02 }) },
  { t: cutCow, d: 0, s: (t) => S({ x: CX + 0.5, y: 2.6, d: 18.5 * drift(t, cutCow, 0.04), px: -1.6, py: -1.6, roll: 0.03 }) },
  { t: rise + 0.1, d: 1.6, s: (t) => { const c = cowAt(Math.min(t, cutParty - 0.01))!; return S({ x: c.x + 0.5, y: c.y + 2.9, d: 18, px: 1.4, py: -3.0, roll: -0.03 }); } },
  { t: cutParty, d: 0, s: (t) => S({ x: SET.party, y: 1.45, d: 8.0 * drift(t, cutParty, 0.05), px: -1.3, py: 0.2, roll: 0.04 }) },
  { t: cutParty + 1.0, d: 2.2, s: (t) => S({ x: SET.party, y: 1.4, d: 7.2 * drift(t, out1, 0.03), px: 0.9, py: -0.2, roll: -0.03 }) },
  { t: religion - 1.4, d: 1.6, s: (t) => S({ x: SET.party, y: 1.2, d: 6.8 * drift(t, religion, 0.05), px: -0.3, py: 0.35, roll: 0 }) },
];
const KICK: [number, number][] = [[old + 0.15, 0.3], [splat, 0.3], [point + 0.06, 0.6], [rage, 1.5], [off + 0.1, 0.6], [landed, 1.4], [scuffle, 0.8], [scuffle + 0.5, 0.5], [scuffle + 1.0, 0.5], [enough, 0.7], [dyed + 0.1, 0.4], [crash, 1.5], [rise, 0.6], ...B.falls.map((k) => [k + 0.38, 0.3] as [number, number])];

let thumbOn = false;
export const setThumb = (on: boolean) => { thumbOn = on; };
/** The thumbnail: she gulps the red fields, close up, with room for the words above her */
const thumbT = L(drinkA, drinkB, 0.3);
export const THUMB = {
  t: thumbT,
  cast: [{ ...sekhmetField(thumbT) }, A(thumbT, "farmer", DX + 1.95, FREEZE, { z: DZ + 1.6, flip: true, shadow: 0 })] as Actor[],
  cam: S({ x: DX + 0.62, y: 1.75, z: DZ, d: 4.6, px: -0.5, py: -0.1, roll: 0.05, fov: 46 }),
};

/** The opening: the drinking, seen from the front and closer, before we know why. It ends while the fields are still red. */
export const OPENING = {
  from: drinkA - 0.12, len: back, back,
  cam: (u: number): Cam => S({ x: DX + 0.62, y: 0.6, z: DZ, d: 4.5 - 0.17 * u, px: 0.95 - 0.28 * u, py: 0.5, roll: -0.05 + 0.02 * u }),
};
let openOn = false, openAt: number | null = null;
export const setOpening = (on: boolean) => { openOn = on; };
/** the story second shown at second `t` of the video; call it once per frame, before anything is drawn */
export const storyTime = (t: number) => {
  openAt = openOn && t < OPENING.len - 1e-6 ? t : null;
  return !openOn ? t : openAt !== null ? OPENING.from + openAt * openRate : OPENING.back + t - OPENING.len;
};
/** the drinking is a little shorter than the opening line, so the opening shows its first two thirds slightly slowed */
const openRate = Math.min(1, ((drinkB - drinkA) * 0.72) / back);

/** the lens always travels slowly on an arc around the figures, so the background slides behind them; -1..1, turning softly every 5 s */
const arc = (t: number) => Math.asin(0.96 * Math.sin((t - 2.2) * (Math.PI / 5))) / Math.asin(0.96);
export const camAt = (t: number): Cam => {
  if (thumbOn) return THUMB.cam;
  let c = CAM[0].s(t);
  for (let i = 1; i < CAM.length; i++) { const k = CAM[i]; if (t < k.t) break; c = k.d ? mixCam(c, k.s(t), glide((t - k.t) / k.d)) : k.s(t); }
  if (openAt !== null) c = OPENING.cam(openAt);
  else c = { ...c, pos: [c.pos[0] + 0.17 * Math.abs(c.look[2] - c.pos[2]) * arc(t), c.pos[1], c.pos[2]] };
  let a = 0;
  for (const [at, g] of KICK) { const n = Math.floor((t - at) * FPS + 1e-6); if (n >= 0 && n < 9) a += g * (n % 2 ? -1 : 1) * (1 - n / 9) ** 1.5; }
  const wob = 0.035, m = 0.012 * a * Math.abs(c.look[2] - c.pos[2]);
  return { ...c, pos: [c.pos[0] + wob * Math.sin(t * 1.3), c.pos[1] + wob * Math.sin(t * 1.7 + 1), c.pos[2]], look: [c.look[0] + 0.6 * m, c.look[1] + m, c.look[2]], roll: c.roll + a * 0.008 };
};
/** background blur: strong when we are close, none in the wide shots */
export const dofAt = (t: number) => { const c = camAt(t), d = Math.abs(c.look[2] - c.pos[2]); return { cInf: clamp01((8.2 - d) / 4.5) * 11, focus: c.look }; };

// ---------------- proof that hands and mouths are where they must be (runs once when the video loads) ----------------
export const checkContacts = () => {
  const s = sekhmetField(pat + 0.05); mustTouch("Sekhmet pats the farmer's head", handOf(s, 1), [humanX(pat + 0.05), BIBLE.farmer.size * SU * 330], 0.35);
  for (const m of streamsAt(dyed + 0.2)) mustTouch("the red dye falls into the vat", m.a, [VX, 1.6], 0.75);
};
export type { V3, CastName, Pose, Burst };
