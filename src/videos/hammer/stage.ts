// How Thor got his hammer: who does what, when, and where the camera is.
// Stage coordinates: X to the screen's right, Y up, Z away from the camera, metres. Beats hang on the words in timing.ts.
import { SW, VOICE_END } from "./timing";
import { LightName } from "./lights";
import { Pose, pose, blend, P2, INK, mouthAt, headAt, ctx, shape, line, dot, ell, glow } from "../../cast/rig";
import { CastName, BIBLE, PROPS, drawFly, drawBoar } from "../../cast/bible";
import { POSE, PoseKey, play, alive, run as runPose, walk, RUN_STRIDE, WALK_STRIDE, SU, tipOf, handOf, mustTouch, clamp01, Placed } from "../../cast/actions";
import { CardLight, V3 } from "../../cast/light";
import { Burst, Card } from "../../cast/cards";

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
export const SET = { hall: 0, yard: 60, forge: 130, ivaldi: 175, sea: -160 };
const H = SET.hall, Y = SET.yard, F = SET.forge, I = SET.ivaldi, O = SET.sea;
/** the hearth of Brokk and Sindri, and the one of Ivaldi's sons */
export const FIRES: { x: number; y: number; z: number; s: number }[] = [{ x: F + 0.5, y: 0.86, z: 0.95, s: 1 }, { x: I + 0.1, y: 0.86, z: 2.6, s: 1.35 }];

// ---------------- beats (seconds) ----------------
const back = T("It started") - 0.12; // the story begins here, right after the opening
const snip = T("cut it all") - 0.08, cutWhy = T("The old story") - 0.25, shrug = T("say why") - 0.1;
const cutThreat = T("Thor offered") - 0.3, grab = T("offered") + 0.1, crack = T("every bone"), promise = T("So Loki promised") - 0.1, goldWord = T("real gold"), drop = T("like her own") + 0.45;
const cutIvaldi = T("Some dwarves") - 0.2, spear = T("spear that") - 0.12, ship = T("a ship that") + 0.05, fold = T("folds up"), napkin = T("napkin") - 0.05, solved = T("Problem solved") - 0.15, idea = T("could have") + 0.25;
const cutBrokk = T("Instead") - 0.2, tease = T("your brother"), bet = T("I bet") - 0.05;
const cutForge = T("Brokk's brother") - 0.2, lit = T("lit the") + 0.1, rule = T("keep pumping") - 0.15;
const flyIn = T("Then a fly") - 0.1, sly = T("A fly that") - 0.1;
const bite1 = T("bit Brokk") + 0.12, boar = T("golden boar") - 0.35, boarOff = boar + 3.3;
const bite2 = T("bit his") + 0.12, ring = T("gold ring that") - 0.3, more = T("more gold") - 0.1;
const bite3 = T("right between") + 0.2, letGo = T("let go") - 0.1, regrip = T("Just for") + 0.9;
const hammer = T("a hammer") - 0.15, short = T("too short") - 0.25;
const cutTest = T("But it never") - 0.25, throwAt = T("never failed") + 0.02, smash = T("failed") + 0.12, turn = T("always flew") - 0.05, catchAt = T("your hand") + 0.1;
const cutJudge = T("One of the") - 0.2, hug = T("was Thor") - 0.05, cutWin = T("So the dwarves") - 0.2, cheer = T("dwarves won") + 0.1, lost = T("lost his") - 0.1;
const cutRun = T("He ran") - 0.2, sea = T("and the sea") - 0.15, cutAsk = T("Unluckily") - 0.2, takeOff = T("catch him") + 0.2, cutCatch = T("And Thor") - 0.2, caught = T("remembered") - 0.1;
const cutTrick = T("But Loki had") - 0.25, trick = T("one trick") - 0.05, myHead = T("my head", 2), nobody = T("Nobody"), neck = T("my neck") - 0.05;
const cutThink = T("The dwarf thought") - 0.2, thread = T("some thread") - 0.35, cutSew = T("some thread") + 0.85;
const cutEnd = T("So Thor got") - 0.25, sifEnd = T("Sif got") - 0.35, cutLast = T("And Loki for") - 0.2, nothing = T("nothing to") - 0.05;
export const TOTAL = Math.ceil((VOICE_END + 1.35) * FPS);
export const BEATS = { back, snip, cutWhy, shrug, cutThreat, grab, crack, promise, goldWord, drop, cutIvaldi, spear, ship, fold, napkin, solved, idea, cutBrokk, tease, bet, cutForge, lit, rule, flyIn, sly, bite1, boar, boarOff, bite2, ring, more, bite3, letGo, regrip, hammer, short,
  cutTest, throwAt, smash, turn, catchAt, cutJudge, hug, cutWin, cheer, lost, cutRun, sea, cutAsk, takeOff, cutCatch, caught, cutTrick, trick, myHead, nobody, neck, cutThink, thread, cutSew, cutEnd, sifEnd, cutLast, nothing };
/** the opening is the sewing on a clock of its own: story seconds from here on mean "seconds into the sewing" */
const SEW = 1000;

export const lightAt = (t: number): LightName => (t >= SEW ? "golden" : t < cutThreat ? "day" : t < cutIvaldi ? "storm" : t < cutTest ? "forge" : t < cutRun ? "day" : t < cutAsk ? "storm" : t < cutCatch ? "day" : t < cutTrick ? "storm" : "golden");
const BOLTS = [grab, crack, caught];
export const flashAt = (t: number) => { let a = 0; for (const b of BOLTS) { const d = t - b; if (d >= 0 && d < 0.6) a = Math.max(a, d < 0.07 ? 1 : 0.8 * Math.exp(-(d - 0.07) * 7)); } return a; };
export const whiteAt = (t: number) => { let a = 0; for (const [at, k] of [[grab, 0.45], [caught, 0.5], [smash, 0.35]]) { const d = Math.round((t - at) * FPS); if (d >= 0 && d < 4) a = k * [1, 0.7, 0.35, 0.12][d]; } return a; };
/** how hard the forge fire burns: it follows the bellows and sinks when Brokk lets go */
export const fireAt = (t: number) => (t >= letGo && t < regrip + 0.5 ? L(0.3, 1, Math.max(1 - between(t, letGo, letGo + 0.4), between(t, regrip, regrip + 0.5))) : 1) * (1 + 0.1 * Math.sin(pumpPhase(t))) * (t > cutForge - 0.01 && t < lit ? 0.35 : 1);
const pumpPhase = (t: number) => t * 8.2;

// ---------------- cast on stage ----------------
export type Actor = Placed & { z: number; seed: number; shadow?: number; flash?: number; floor?: number; dark?: boolean };
const P = POSE, keys = (t: number, k: PoseKey[]) => play(k, t);
const M = (angle: number, scale = 1) => ({ prop: "mjolnir", angle, scale }), hold = (prop: string, angle: number, scale = 1) => ({ prop, angle, scale });
type Opt = Partial<Omit<Actor, "who" | "x" | "p">> & { still?: number };
/** elbows bend outward and down, so a raised or folded arm never crosses the face */
const arms = (who: CastName, p: Pose): Pose => {
  const lk = BIBLE[who].look, tw = lk.tw, c = Math.cos(p.lean), s = Math.sin(p.lean);
  const side = (i: 0 | 1) => { const m = i ? 1 : -1, sx = m * 36 * tw * c + 92 * s, sy = m * 36 * tw * s - 92 * c + p.crouch * (lk.long ?? 1), dx = (p.hands[i][0] - sx) * m, dy = p.hands[i][1] - sy; return (dy > 0.6 * dx ? -1 : 1) * m; };
  return { ...p, elbow: [side(0), side(1)] };
};
const A = (t: number, who: CastName, x: number, p: Pose, o: Opt = {}): Actor => ({ who, x, y: 0, z: 0, seed: 0, ...o, p: arms(who, alive(p, t, (who.charCodeAt(1) % 9) + (o.seed ?? 0), o.still ?? 1)) });
const K = (who: CastName) => BIBLE[who].size * SU;
const place = (a: Actor, q: P2): P2 => { const k = SU * (a.scale ?? BIBLE[a.who].size); return [a.x + (a.flip ? -1 : 1) * q[0] * k, a.y - q[1] * k]; };
const headOf = (a: Actor): P2 => place(a, headAt(BIBLE[a.who].look, a.p));
const mouthOf = (a: Actor): P2 => place(a, mouthAt(BIBLE[a.who].look, a.p));
/** Loki hanging from Thor's fist by the collar */
const hung = (t: number, thor: Actor, p: Pose, o: Opt = {}): Actor => { const h = handOf(thor, 1), k = K("loki"), d = thor.flip ? -1 : 1; return A(t, "lokiClean", h[0] + d * (0.25 - 110 * Math.sin(p.lean) * k), p, { flip: !thor.flip, z: thor.z - 0.12, y: h[1] - (130 - p.crouch + 108 * Math.cos(p.lean)) * k, shadow: 0.4, still: 0.2, ...o }); };
const KICKING = (t: number, w = 13): Partial<Pose> => ({ feet: [[-30 + 26 * Math.sin(t * w), -22 - 14 * Math.cos(t * w)], [26 - 26 * Math.sin(t * w), -22 + 14 * Math.cos(t * w)]], toe: [0.6, 0.6] });
const FREEZE = pose({ lean: -0.12, crouch: 14, feet: [[-34, 0], [34, 0]], hands: [[-70, -96], [72, -104]], mood: "shock" });
const POINT = pose({ lean: 0.2, crouch: 14, feet: [[-40, 0], [40, 0]], hands: [[-52, -26], [112, -110]], mood: "angry" });

// ---- the haircut ----
const SX = H + 0.35;
const lokiSneak = (t: number): Actor => {
  const x0 = SX - 2.6, x1 = SX - 0.98, x = L(x0, x1, smooth(between(t, back + 0.1, T("beautiful")))), cuts = Math.abs(Math.sin(t * 16));
  const tip = walk((x - x0) / (WALK_STRIDE * SU), { lean: 0.3, crouch: 24, mood: "smug", hands: [[-40, -70], [84, -74]], hold: [null, hold("shears", 0.75)] });
  return A(t, "lokiClean", x, t < T("beautiful") ? tip : keys(t, [{ t: 0, p: pose({ lean: 0.2, crouch: 14, hands: [[-30, -80], [84, -82]], hold: [null, hold("shears", 0.9)], mood: "smug" }) }, { t: snip - 0.12, p: pose({ lean: 0.02, crouch: 6, hands: [[-40, -120], [78, -170]], hold: [null, hold("shears", 0.6)], mood: "grin" }), dur: 0.4 },
    { t: snip, p: pose({ lean: 0.4, crouch: 22, feet: [[-60, 0], [44, 0]], hands: [[-30, -90], [104, -104 + 14 * cuts]], hold: [null, hold("shears", 1.45)], mood: "grin" }), dur: 0.1, ease: "snap" }, { t: snip + 0.75, p: pose({ lean: -0.18, crouch: 10, hands: [[-64, -20], [92, -128]], hold: [null, hold("shears", 0.3)], mood: "grin" }), dur: 0.25, ease: "back" }]), { z: 0.1 });
};
const hairAt = (t: number): Actor[] => {
  const sway = Math.sin(t * 2.6), comb = pose({ lean: 0.05 * sway, crouch: 8 + 4 * Math.abs(sway), head: -0.06 + 0.08 * sway, hands: [[-66, -30 - 24 * Math.sin(t * 3.4)], [66, -24]], mood: "grin", blink: t > back + 0.8 ? 1 : 0 });
  const off = snip + 0.2, s = keys(t, [{ t: 0, p: comb }, { t: off + 0.1, p: pose({ mood: "shock", crouch: 4, hands: [[-60, -50], [62, -50]] }), dur: 0.08 }, { t: off + 0.45, p: pose({ lean: -0.1, crouch: 12, hands: [[-54, -190], [56, -190]], front: 2, mood: "shock" }), dur: 0.2, ease: "back" }]);
  return [A(t, t < off ? "sif" : "sifShorn", SX, s, { z: 0.3, still: 0.5 }), lokiSneak(t)];
};
const whyAt = (t: number): Actor[] => [
  A(t, "lokiClean", H - 0.35, keys(t, [{ t: 0, p: pose({ lean: 0.04, head: 0.1, hands: [[-60, -6], [86, -70 + 10 * Math.sin(t * 7)]], hold: [null, hold("shears", 0.3 + 0.2 * Math.sin(t * 7))], mood: "calm" }) }, { t: shrug, p: pose({ ...P.shrug, hold: [null, hold("shears", 0.9)], mood: "smug" }), dur: 0.18, ease: "back" }]), { z: -0.1 }),
  A(t, "sifShorn", H + 0.98, pose({ lean: 0.14 + 0.05 * Math.sin(t * 9), crouch: 14, hands: [[-60, -60 + 14 * Math.sin(t * 12)], [74, -116 + 20 * Math.sin(t * 14)]], mood: "roar" }), { z: 0.7, flip: true })];
// ---- the threat ----
const threatAt = (t: number): Actor[] => {
  const x = L(H - 3.4, H - 0.55, smooth(between(t, cutThreat - 0.1, grab))), rush = runPose((x - H + 3.4) / (RUN_STRIDE * SU), { mood: "roar" }), sh = t > crack && t < crack + 0.7 ? Math.sin(t * 52) : 0;
  const up = pose({ lean: 0.08, crouch: 12, feet: [[-54, 0], [46, 0]], hands: [[-70, -50], [96 + 7 * sh, -158 + 5 * sh]], mood: "roar" });
  const thor = A(t, "thor", x, t < grab - 0.05 ? rush : keys(t, [{ t: 0, p: pose({ ...rush, hands: [[-60, -70], [110, -100]] }) }, { t: grab + 0.22, p: up, dur: 0.2, ease: "back" }, { t: promise + 0.2, p: pose({ ...up, mood: "angry", hands: [[-62, -10], up.hands[1]] }), dur: 0.25 }, { t: drop, p: pose({ ...up, mood: "angry", hands: [[-62, -6], [78, -60]] }), dur: 0.14 }]), { z: 0.15, still: t < grab ? 0 : 0.5 });
  const plead = pose({ lean: 0.02, crouch: 10, head: 0.06 * Math.sin(t * 9), ...KICKING(t, 9), hands: t < goldWord - 0.1 ? [[-24, -92 + 8 * Math.sin(t * 13)], [34, -96 - 8 * Math.sin(t * 13)]] : [[-72, -120 + 14 * Math.sin(t * 6)], [36, -52]], front: 2, mood: t < goldWord ? "worried" : "grin", sweat: (t * 0.8) % 1 });
  const c = [thor, A(t, "sifShorn", H + 1.55, keys(t, [{ t: 0, p: pose({ lean: 0.1, hands: [[-58, -30], [54, -40]], mood: "angry" }) }, { t: goldWord + 0.1, p: pose({ lean: 0, hands: [[-30, -84], [34, -88]], front: 2, mood: "calm" }), dur: 0.3 }]), { z: 1.1, flip: true })];
  if (t < grab + 0.02) c.push(A(t, "lokiClean", H + 0.6, pose({ ...FREEZE, lean: -0.2 }), { flip: true, z: 0 }));
  else if (t < drop) { const l = hung(t, thor, t < promise ? pose({ ...KICKING(t, 17), lean: 0.06 * sh, crouch: 10, hands: [[-80, -80 + 20 * Math.sin(t * 19)], [34, -44]], front: 2, mood: "shock" }) : plead); c.push(l); }
  else { const u = between(t, drop, drop + 0.22), y0 = hung(drop, thor, plead).y; c.push(A(t, "lokiClean", H + 0.72, keys(t, [{ t: drop, p: plead }, { t: drop + 0.26, p: pose({ ...P.sitDown, sweat: 1 }), dur: 0.14 }]), { flip: true, z: 0, y: y0 * (1 - u * u) })); }
  return c;
};
// ---- the sons of Ivaldi ----
const LI = I + 0.05;
const ivaldiAt = (t: number): Actor[] => {
  const ham = (i: number) => { const s = Math.sin(t * 9 + i * 2.1); return pose({ lean: 0.2 + 0.12 * s, crouch: 14, hands: [[20, -30], [56, -78 - 56 * Math.max(0, s)]], hold: [null, hold("sledge", 0.9 - 0.9 * Math.max(0, s))], mood: "calm" }); };
  const c = [A(t, "brokk", I - 1.45, ham(0), { z: 2.2, dark: true }), A(t, "sindri", I + 1.55, ham(1), { z: 2.3, flip: true, dark: true }), A(t, "sindri", I - 0.6, ham(2), { z: 3.2, dark: true, seed: 3 })];
  const go = Math.max(0, t - solved), x = LI + (go > 0 ? 0.62 * Math.min(1, go / (idea - solved)) : 0);
  const got = pose({ lean: -0.02, crouch: 8, hands: [[-78, -96], [70, -40]], mood: "grin" });
  const p = t < solved ? keys(t, [{ t: 0, p: pose({ lean: 0.1, hands: [[-64, -90], [44, -60]], mood: "grin" }) }, { t: spear, p: pose({ ...got, hands: [[-78, -96], [84, -60]], hold: [null, hold("gungnir", 0.06)] }), dur: 0.14, ease: "back" }, { t: ship, p: pose({ ...got, hands: [[-46, -30], [96, -50]], hold: [null, hold("gungnir", 0.12)], head: -0.16, mood: "shock" }), dur: 0.2, ease: "back" }, { t: napkin, p: pose({ ...got, hands: [[-98, -116], [90, -50]], hold: [null, hold("gungnir", 0.1)], mood: "smug" }), dur: 0.25 }])
    : t < idea ? walk((x - LI) / (WALK_STRIDE * SU), { mood: "grin", hands: [[-50, -20], [86, -50]], hold: [null, hold("gungnir", 0.1)] })
    : keys(t, [{ t: idea, p: pose({ mood: "calm", hands: [[-50, -20], [86, -50]], hold: [null, hold("gungnir", 0.1)] }) }, { t: idea + 0.3, p: pose({ lean: -0.1, head: -0.08, hands: [[-94, -104], [86, -46]], hold: [null, hold("gungnir", 0.14)], mood: "smug" }), dur: 0.22, ease: "back" }]);
  c.push(A(t, "lokiClean", x, p, { z: 0 })); return c;
};
// ---- the bet ----
const brokkAt = (t: number): Actor[] => {
  const talk = 12 * Math.sin(t * 9), l = keys(t, [{ t: 0, p: pose({ lean: 0.24, crouch: 26, hands: [[-60, -20], [66, -40 + talk]], mood: "smug" }) }, { t: tease, p: pose({ lean: 0.34, crouch: 34, hands: [[-62, -30], [84, -26 + talk]], mood: "grin" }), dur: 0.2 }, { t: bet + 0.05, p: pose({ lean: -0.04, crouch: 6, head: -0.08, hands: [[-54, -214 + 5 * Math.sin(t * 15)], [74, -90]], front: 0, mood: "smug" }), dur: 0.2, ease: "back" }]);
  const b = keys(t, [{ t: 0, p: pose({ lean: 0, hands: [[-60, 0], [62, 0]], mood: "calm" }) }, { t: tease + 0.5, p: pose({ lean: 0.16, crouch: 10, head: 0.04 * Math.sin(t * 30), hands: [[-66, 6], [64, -6]], mood: "angry" }), dur: 0.2 }, { t: bet + 0.75, p: pose({ lean: 0.05, crouch: 4, hands: [[-64, -20], [92, -70]], mood: "grin" }), dur: 0.2, ease: "back" }]);
  const s = keys(t, [{ t: 0, p: pose({ hands: [[-54, 0], [58, -20]], hold: [null, hold("sledge", 0.3)], mood: "calm" }) }, { t: tease + 0.3, p: pose({ lean: -0.05, head: -0.1, hands: [[-60, -20], [66, -40]], hold: [null, hold("sledge", 0.4)], mood: "angry" }), dur: 0.2 }]);
  return [A(t, "lokiClean", F - 0.74, l, { z: 0 }), A(t, "brokk", F + 0.38, b, { z: -0.05, flip: true }), A(t, "sindri", F + 1.18, s, { z: 0.35, flip: true })];
};
// ---- the forge: Brokk at the bellows, Sindri at the fire ----
const BX = F - 1.02, NOZZLE: P2 = [F - 0.02, 0.6];
const gripY = (t: number) => -40 - 26 * Math.sin(pumpPhase(t));
const pumpPose = (t: number, o: Partial<Pose> = {}) => { const s = Math.sin(pumpPhase(t)); return pose({ lean: 0.2 - 0.12 * s, crouch: 16 - 9 * s, feet: [[-40, 0], [34, 0]], hands: [[56, gripY(t) + 8], [76, gripY(t)]], front: 2, mood: "strain", ...o }); };
const brokkForge = (t: number): Actor => {
  const ouch = (a: number) => t > a && t < a + 0.7, wince = ouch(bite1) || ouch(bite2);
  let p = pumpPose(t, { mood: wince ? "pain" : t > bite1 && t < bite3 ? "angry" : t < rule + 0.2 && t > lit ? "calm" : "strain", head: wince ? 0.1 * Math.sin(t * 40) : 0, sweat: (t * 0.7) % 1 });
  if (ouch(bite3)) p = { ...p, mood: "pain", head: -0.25 };
  if (t > letGo) { const swat = pose({ lean: -0.16, crouch: 12, head: 0.1 * Math.sin(t * 22), feet: [[-44, 0], [40, 0]], hands: [[-20 + 40 * Math.sin(t * 20), -150], [40 - 44 * Math.sin(t * 20), -156]], front: 2, mood: "pain" }); p = keys(t, [{ t: letGo - 0.05, p }, { t: letGo + 0.12, p: swat, dur: 0.12 }, { t: regrip + 0.1, p: pumpPose(t, { mood: "worried" }), dur: 0.25 }, { t: hammer + 0.5, p: pose({ lean: 0.1, hands: [[-54, 0], [58, -10]], mood: "calm" }), dur: 0.3 }, { t: short + 0.4, p: pose({ lean: -0.04, head: 0.14, hands: [[-74, -50], [74, -52]], mood: "worried" }), dur: 0.2, ease: "back" }]); }
  return A(t, "brokk", BX, p, { z: 0.1, still: 0 });
};
const forgeAt = (t: number): Actor[] => {
  const SXF = F + 1.24, work = pose({ lean: 0.24, crouch: 12, hands: [[-40, -10], [66, -50 + 8 * Math.sin(t * 6)]], hold: [null, hold("tongs", 0.9)], mood: "calm" }), lift = pose({ lean: -0.04, crouch: 2, hands: [[-60, -30], [104, -128]], hold: [null, null], mood: "grin" });
  const wag = pose({ lean: 0.24, crouch: 8, hands: [[-58, 0], [112, -104 + 16 * Math.sin(t * 17)]], hold: [null, null], mood: "angry" });
  const up = pose({ lean: -0.02, crouch: 2, hands: [[-60, -20], [48, -150]], hold: [null, M(0.1, 1.55)], mood: "grin" }), grope = pose({ lean: 0.08, crouch: 6, head: 0.1, hands: [[110, 34 + 9 * Math.sin(t * 16)], [128, -40]], front: 2, hold: [null, M(0.06, 1.55)], mood: "shock" });
  const p = keys(t, [{ t: 0, p: work }, { t: lit, p: pose({ ...lift, mood: "calm" }), dur: 0.25 }, { t: rule, p: wag, dur: 0.18, ease: "back" }, { t: flyIn, p: work, dur: 0.4 }, { t: boar + 0.15, p: lift, dur: 0.2, ease: "back" }, { t: boarOff, p: work, dur: 0.4 }, { t: ring + 0.15, p: lift, dur: 0.2, ease: "back" }, { t: more + 1.7, p: work, dur: 0.4 }, { t: letGo + 0.35, p: pose({ ...FREEZE, hands: [[-70, -80], [74, -90]] }), dur: 0.14, ease: "back" }, { t: hammer + 0.1, p: up, dur: 0.25, ease: "back" }, { t: short + 0.15, p: grope, dur: 0.3 }]);
  return [A(t, "sindri", SXF, p, { flip: true, z: 0.25 }), brokkForge(t)];
};
/** Loki the fly: where he is and what he is up to */
const flyAt = (t: number): { x: number; y: number; z: number; flip: boolean; bite: boolean; s: number; rot: number } | null => {
  const wob = (x: number, y: number, k = 1): P2 => [x + k * 0.07 * Math.sin(t * 9), y + k * 0.06 * Math.sin(t * 13 + 1)];
  if (t >= cutLast && t < SEW) { const l = lokiLast(t), h = headOf(l), u = smooth(between(t, nothing + 0.35, nothing + 1.05)), q = wob(L(l.x + 1.6, h[0] + 0.06, u), L(2.5, h[1] + 0.36, u), 1 - u); return { x: q[0], y: q[1], z: -0.2, flip: true, bite: false, s: 0.16, rot: 0 }; }
  if (t < flyIn || t >= cutTest) return null;
  const b = brokkForge(t), hd = headOf(b), hand = handOf(b, 1), home: P2 = [F - 0.78, 2.28], nk: P2 = [hd[0] - 0.24, hd[1] - 0.22], brow: P2 = [hd[0] + 0.16, hd[1] + 0.12];
  const near = (a: number, spot: P2, from: P2): P2 => { const u = t < a ? smooth(between(t, a - 0.42, a)) : 1 - smooth(between(t, a + 0.35, a + 0.8)); return [L(from[0], spot[0], u), L(from[1], spot[1], u)]; };
  let q: P2 = home;
  if (t < flyIn + 1.1) { const u = smooth(between(t, flyIn, flyIn + 1.1)); q = [L(F + 1.7, home[0], u) + 0.3 * Math.sin(u * 9) * (1 - u), L(3.2, home[1], u) + 0.35 * Math.sin(u * 12) * (1 - u)]; }
  else if (t < bite1 + 0.9) q = near(bite1, [hand[0] + 0.05, hand[1] + 0.16], home); else if (t < bite2 + 0.9) q = near(bite2, nk, home); else q = near(bite3, brow, home);
  if (t > bite3 && t < letGo + 0.25) q = brow;
  if (t > letGo + 0.25) { const u = smooth(between(t, letGo + 0.25, letGo + 0.8)); q = [L(brow[0], F - 0.55, u), L(brow[1], 2.3, u)]; }
  const on = [bite1, bite2, bite3].some((a) => t > a - 0.08 && t < a + 0.35) || (t > bite3 && t < letGo + 0.25), w = wob(q[0], q[1], on ? 0.15 : 1);
  return { x: w[0], y: w[1], z: -0.35, flip: t < bite3 + 2 && !(t > flyIn + 1.1 && t < bite1 - 0.5), bite: on, s: 0.3, rot: on ? 0.35 : 0.1 * Math.sin(t * 5) };
};
// ---- the hammer test ----
const TX = Y + 20, ROCK = TX + 6.4;
const testThor = (t: number): Actor => A(t, "thor", TX, keys(t, [{ t: 0, p: pose({ ...P.ready, hold: [null, M(0.5)], mood: "grin" }) }, { t: throwAt - 0.16, p: P.windup, dur: 0.3 }, { t: throwAt, p: P.strike, dur: 0.07, ease: "snap" }, { t: throwAt + 0.07, p: P.thrown, dur: 0.05 }, { t: smash + 0.4, p: pose({ ...P.watch, mood: "shock" }), dur: 0.3 }, { t: catchAt - 0.15, p: pose({ lean: 0.1, crouch: 16, feet: [[-50, 0], [46, 0]], hands: [[-56, -30], [96, -110]], mood: "grin" }), dur: 0.3 }, { t: catchAt + 0.12, p: pose({ lean: -0.22, crouch: 18, feet: [[-56, 0], [46, 0]], hands: [[-66, -40], [60, -150]], hold: [null, M(0.2)], mood: "grin" }), dur: 0.12, ease: "back" }]), { z: 0, still: 0.5 });
const hammerFly = (t: number): { x: number; y: number; rot: number } | null => {
  if (t < throwAt + 0.02 || t > catchAt) return null;
  const a = handOf(testThor(throwAt + 0.02), 1), b = handOf(testThor(catchAt - 0.01), 1), far: P2 = [ROCK - 0.5, 1.0];
  if (t < smash) { const u = between(t, throwAt + 0.02, smash); return { x: L(a[0], far[0], u), y: L(a[1] + 0.1, far[1], u) + 0.5 * Math.sin(Math.PI * u), rot: t * 30 }; }
  if (t < turn) { const u = between(t, smash, turn); return { x: far[0] + 1.3 * Math.sin(u * Math.PI * 0.5), y: far[1] + 1.4 * smooth(u) , rot: smash * 30 + (t - smash) * 14 }; }
  const u = between(t, turn, catchAt); return { x: L(far[0] + 1.3, b[0], smooth(u)), y: L(far[1] + 1.4, b[1] + 0.05, u) + 0.4 * Math.sin(Math.PI * u), rot: -(t * 26) };
};
// ---- the judges ----
const G = Y;
const godsBehind = (t: number, mood: Pose["mood"], at: number): Actor[] => {
  const p = (i: number) => keys(t, [{ t: 0, p: pose({ hands: [[-54, -10], [56, -50 + 8 * Math.sin(t * 6 + i)]], mood: "calm" }) }, { t: at + 0.06 * i, p: pose({ lean: 0.06, hands: [[-56, -16], [84, -40]], mood }), dur: 0.2, ease: "back" }]);
  return [A(t, "odin", G - 1.15, p(0), { z: 2.7, y: 0.5, shadow: 0 }), A(t, "freyr", G + 1.15, p(1), { z: 2.7, y: 0.5, flip: true, shadow: 0 })];
};
const judgeAt = (t: number): Actor[] => {
  const s = Math.sin(t * 5), cuddle = pose({ lean: 0.08 * s, crouch: 10 + 5 * Math.abs(s), head: 0.22 + 0.06 * s, hands: [[26, -74], [52, -60]], front: 2, hold: [null, M(0.5, 1.15)], mood: "grin", blink: 1 });
  const th = keys(t, [{ t: 0, p: pose({ hands: [[-60, -10], [58, -64]], hold: [null, M(0.4, 1.15)], mood: "calm" }) }, { t: hug + 0.15, p: cuddle, dur: 0.3 }]);
  const look = (i: number) => keys(t, [{ t: 0, p: pose({ hands: [[-56, -10], [58, -70 + 14 * Math.sin(t * 6 + i)]], mood: "calm" }) }, { t: hug + 0.5, p: pose({ lean: 0.1, head: 0.05, hands: [[-54, -16], [44, -112]], mood: "worried" }), dur: 0.3 }]);
  return [A(t, "odin", G - 1.08, look(0), { z: 0.7 }), A(t, "freyr", G + 1.12, look(1), { z: 0.7, flip: true }), A(t, "thor", G + 0.02, th, { z: 0 })];
};
const winAt = (t: number): Actor[] => {
  const j = Math.abs(Math.sin(t * 8)), hop = (i: number) => (t > cheer && t < lost ? 0.22 * Math.abs(Math.sin(t * 8 + i)) : 0), won = pose({ crouch: 4 + 8 * j, hands: [[-64, -150], [64, -152]], mood: "grin" });
  const b = keys(t, [{ t: 0, p: pose({ mood: "worried", hands: [[-40, -40], [44, -40]] }) }, { t: cheer, p: won, dur: 0.14, ease: "back" }, { t: lost + 0.1, p: pose({ lean: 0.16, crouch: 8, hands: [[-60, 0], [60, -70 + 6 * Math.sin(t * 14)]], hold: [null, hold("knife", 0.5, 1.2)], mood: "grin" }), dur: 0.22, ease: "back" }]);
  const s = keys(t, [{ t: 0, p: pose({ mood: "worried" }) }, { t: cheer + 0.05, p: won, dur: 0.14, ease: "back" }, { t: lost + 0.2, p: pose({ lean: 0.1, hands: [[-60, 0], [80, -80]], mood: "smug" }), dur: 0.2 }]);
  const l = keys(t, [{ t: 0, p: pose({ mood: "smug", hands: [[-60, -20], [60, -40]] }) }, { t: cheer + 0.1, p: FREEZE, dur: 0.14, ease: "back" }, { t: lost + 0.15, p: pose({ lean: -0.14, crouch: 16, hands: [[-24, -112], [30, -114]], front: 2, mood: "shock", sweat: (t * 0.9) % 1 }), dur: 0.2, ease: "back" }]);
  return [...godsBehind(t, "grin", cheer), A(t, "sindri", G - 1.22, s, { z: 0.55, y: hop(1) }), A(t, "brokk", G - 0.55, b, { z: -0.05, y: hop(0) }), A(t, "lokiClean", G + 0.88, l, { z: 0, flip: true })];
};
// ---- running over sky and sea ----
const VR = 5.6, lx = (t: number) => O + VR * (t - cutRun), lyRun = (t: number) => L(5.2, 0.12, smooth(between(t, sea - 0.55, sea + 0.15))) + 0.25 * Math.sin(t * 3) * (1 - between(t, sea - 0.6, sea));
const runAt = (t: number): Actor[] => [A(t, "lokiClean", lx(t), runPose(lx(t) / (RUN_STRIDE * SU * 0.98), { mood: Math.sin(t * 3) > 0 ? "worried" : "grin" }), { z: 0, y: lyRun(t), still: 0, shadow: t > sea ? 0.7 : 0 })];
const askAt = (t: number): Actor[] => {
  const pull = pose({ lean: -0.1, crouch: 6, hands: [[-60, -20], [70 + 6 * Math.sin(t * 18), -92]], mood: "roar" }), u = Math.max(0, t - takeOff);
  const th = keys(t, [{ t: 0, p: pose({ hands: [[-58, -20], [58, -70]], hold: [null, M(0.4)], mood: "calm", head: 0.16 }) }, { t: T("asked Thor") + 0.1, p: pose({ lean: -0.08, head: -0.26, hands: [[-58, -20], [56, -80]], hold: [null, M(0.4)], mood: "angry" }), dur: 0.25 }, { t: takeOff - 0.05, p: pose({ lean: 0.3, crouch: 56, feet: [[-50, 0], [44, 0]], hands: [[-70, 10], [-40, -20]], hold: [null, M(-1.2)], mood: "angry" }), dur: 0.35 }, { t: takeOff + 0.1, p: pose({ lean: 0.3, crouch: 0, feet: [[-60, 20], [-20, 30]], toe: [0.9, 0.9], hands: [[-60, -20], [80, -190]], hold: [null, M(0.4)], mood: "roar" }), dur: 0.1 }]);
  return [A(t, "brokk", G - 0.95, keys(t, [{ t: 0, p: pull }, { t: takeOff + 0.15, p: pose({ lean: -0.2, head: -0.3, hands: [[-66, -60], [66, -70]], mood: "grin" }), dur: 0.2 }]), { z: 0 }), A(t, "thor", G + 0.35 + 0.9 * u, th, { z: 0.15, flip: t < T("asked Thor"), y: 5 * u * (1 + 1.8 * u), shadow: u > 0 ? 0.3 : 1 })];
};
const CXY: P2 = [O + 60, 5.4];
const catchScene = (t: number): Actor[] => {
  const v = Math.min(t, caught), x = CXY[0] + VR * (v - caught), sh = t > caught && t < caught + 0.4 ? Math.sin(t * 60) * (1 - (t - caught) / 0.4) : 0, bob = 0.12 * Math.sin(t * 2.4);
  if (t < caught) { const u = between(t, caught - 0.3, caught); const c = [A(t, "lokiClean", x, { ...runPose(x / (RUN_STRIDE * SU * 0.98)), mood: "grin", head: -0.1 }, { z: 0, y: CXY[1] + bob, still: 0, shadow: 0 })]; if (u > 0) c.push(A(t, "thor", CXY[0] + 1.05 + 3.2 * (1 - u), pose({ lean: 0.5, crouch: 0, feet: [[-110, -30], [-70, -50]], hands: [[-70, -60], [110, -130]], hold: [M(-0.6), null], mood: "roar" }), { flip: true, z: 0.1, y: CXY[1] + 0.2 + 1.6 * (1 - u), shadow: 0, still: 0 })); return c; }
  const th = A(t, "thor", CXY[0] + 1.02, pose({ lean: 0.06, crouch: 6, feet: [[-40, -12], [20, -4]], toe: [0.5, 0.4], hands: [[-76, -90], [96 + 6 * sh, -152 + 8 * sh]], hold: [M(-0.3), null], mood: t > T("the haircut", 1) - 0.2 ? "grin" : "roar" }), { flip: true, z: 0.1, y: CXY[1] - 0.15 + bob, shadow: 0, still: 0.4 });
  return [th, hung(t, th, { ...runPose(t * 3.2), lean: 0.02, lift: 0, crouch: 10, head: 0, mood: "shock" }, { shadow: 0 })];
};
// ---- the neck ----
const trickAt = (t: number): Actor[] => {
  const th = A(t, "thor", G + 1.2, pose({ lean: 0.02, crouch: 8, hands: [[-62, -10], [86, -96]], hold: [M(0.2), null], mood: t > neck + 0.4 ? "worried" : "angry" }), { flip: true, z: 0.45 }), bx = L(G - 2.3, G - 0.85, smooth(between(t, cutTrick, trick))), d = 10 * Math.sin(t * 10);
  const l = keys(t, [{ t: 0, p: pose({ lean: -0.12, crouch: 14, hands: [[-60, -80], [60, -84]], mood: "worried", sweat: 0.4 }) }, { t: trick + 0.1, p: pose({ lean: 0.02, crouch: 6, hands: [[-56, -10], [54, -186]], mood: "smug" }), dur: 0.2, ease: "back" }, { t: myHead, p: pose({ lean: 0.04, head: 0.06, hands: [[-56, -10], [46, -226 + 0.6 * d]], mood: "smug" }), dur: 0.2 }, { t: nobody, p: pose({ lean: 0.06, hands: [[-80, -70], [84, -70 + d]], mood: "grin" }), dur: 0.2 }, { t: neck, p: pose({ lean: -0.04, head: -0.2, hands: [[-60, -10], [22, -106 + 0.4 * d]], front: 1, mood: "smug" }), dur: 0.18, ease: "back" }]);
  const arrived = t > trick, b = arrived ? keys(t, [{ t: 0, p: pose({ lean: 0.1, hands: [[-58, 0], [60, -90]], hold: [null, hold("knife", 0.4, 1.3)], mood: "grin" }) }, { t: nobody + 0.1, p: pose({ lean: 0.02, head: 0.12, hands: [[-58, 0], [62, -60]], hold: [null, hold("knife", 0.8, 1.3)], mood: "calm" }), dur: 0.3 }, { t: neck + 0.45, p: pose({ lean: 0, head: -0.1, hands: [[-66, -30], [60, 0]], hold: [null, hold("knife", 2.4, 1.3)], mood: "shock" }), dur: 0.2, ease: "back" }]) : walk((bx - G + 2.3) / (WALK_STRIDE * SU * 0.55), { mood: "grin", hands: [[-50, 0], [60, -80]], hold: [null, hold("knife", 0.4, 1.3)] });
  return [...godsBehind(t, "worried", neck + 0.3), th, A(t, "lokiClean", G + 0.32, l, { z: 0, flip: true }), A(t, "brokk", bx, b, { z: -0.05 })];
};
const thinkBrokk = (t: number): Actor => A(t, "brokk", G - 0.3, keys(t, [{ t: 0, p: pose({ lean: 0.04, head: 0.1 * Math.sin(t * 3), hands: [[-58, 0], [34, -58 + 12 * Math.sin(t * 7)]], mood: "calm" }) }, { t: thread, p: pose({ lean: -0.04, crouch: 2, hands: [[-62, -40], [66, -40]], mood: "grin" }), dur: 0.2, ease: "back" }, { t: thread + 0.45, p: pose({ lean: 0.04, crouch: 2, head: -0.05, hands: [[-72, -70], [74, -126]], hold: [null, null], mood: "grin" }), dur: 0.25, ease: "back" }]), { z: 0 });
const thinkAt = (t: number): Actor[] => [thinkBrokk(t), A(t, "lokiClean", G + 0.66, keys(t, [{ t: 0, p: pose({ lean: -0.06, hands: [[-70, -10], [62, -12]], mood: "smug" }) }, { t: thread + 0.35, p: pose({ ...FREEZE, lean: -0.2, sweat: 0.5 }), dur: 0.15, ease: "back" }]), { z: 0.75, flip: true })];
// ---- the sewing: the opening and the moment we come back to. u = seconds into it ----
const PULL = 1.15;
const sewLoki = (u: number, end: boolean): Actor => { const w = end ? 9 : 14, s = Math.sin(u * w), c = Math.cos(u * w); return A(u, "lokiSewn", G + 0.95, pose({ spin: -Math.PI / 2, crouch: 0, lean: 0.03 * s, head: 0.05 * Math.sin(u * 17), feet: [[-16 - 26 * s, -18 - 12 * c], [30 + 34 * s, -26 + 16 * c]], toe: [0, 0.2], hands: [[-58, -40 - 34 * c], [96, -150 + 34 * s]], mood: "shock", look: 0.6 * Math.sin(u * 5), sweat: (u * 0.8) % 1 }), { z: 0, y: 0.44, still: 0 }); };
const sewBrokk = (u: number): Actor => {
  const q = (u / PULL) % 1, k = q < 0.55 ? smooth(q / 0.55) : 1 - smooth((q - 0.55) / 0.45); // pull up slowly, back down for the next stitch
  return A(u, "brokk", G + 0.2, pose({ lean: L(0.85, 0.12, k), crouch: L(44, 8, k), head: L(-0.25, 0.02, k), feet: [[-34, 0], [34, 0]], hands: [[L(66, 30, k), L(30, 6, k)], [L(96, 132, k), L(8, -118, k)]], front: 2, hold: [hold("awl", L(2.6, 1.9, k), 0.95), null], mood: k > 0.55 ? "strain" : "angry" }), { flip: true, z: -0.08, y: 0.62, shadow: 0, still: 0 });
};
const sewAt = (u: number, end: boolean): Actor[] => {
  const w = Math.sin(u * 4), watch: Pose = pose({ lean: 0.04 * w, crouch: 8, hands: [[-24, -56], [30, -60]], front: 2, mood: "smug" });
  return [A(u, "thor", G + 0.86, { ...watch, hands: [[-60, -20], [58, -66]], hold: [null, M(0.4)], mood: "grin" }, { z: 2.1, flip: true }), A(u, "sifGold", G - 1.0, { ...watch, mood: "grin", hands: [[-60, -40 - 10 * w], [30, -140]] }, { z: 2.3 }), sewLoki(u, end), sewBrokk(u)];
};
// ---- the end ----
const EX = H + 0.1;
const endAt = (t: number): Actor[] => {
  const tw = Math.sin((t - sifEnd) * 4), up = pose({ lean: -0.08, crouch: 6, feet: [[-50, 0], [44, 0]], hands: [[-66, -20], [56, -196]], hold: [null, M(0.05, 1.15)], mood: "roar" });
  return [A(t, "thor", EX - 0.72, keys(t, [{ t: 0, p: pose({ ...P.ready, mood: "grin" }) }, { t: cutEnd + 0.45, p: up, dur: 0.25, ease: "back" }, { t: sifEnd + 0.5, p: pose({ lean: 0.06, hands: [[-60, -10], [54, -40]], hold: [null, M(0.5)], mood: "grin" }), dur: 0.35 }]), { z: 0.2 }),
    A(t, "sifGold", EX + 0.72, keys(t, [{ t: 0, p: pose({ hands: [[-58, -10], [56, -20]], mood: "calm" }) }, { t: sifEnd + 0.2, p: pose({ lean: 0.2 * tw, crouch: 10 + 5 * Math.abs(tw), head: -0.12 + 0.12 * tw, hands: [[-80, -120], [82, -120]], mood: "grin" }), dur: 0.25, ease: "back" }]), { z: 0, flip: true })];
};
const lokiLast = (t: number): Actor => { const s = Math.sin(t * 11), open = t > nothing && t < nothing + 0.8; return A(t, "lokiSewn", G, keys(t, [{ t: 0, p: pose({ lean: 0.05, head: 0.05 * s, hands: [[-74, -76 + 16 * s], [76, -80 - 16 * s]], mood: "angry" }) }, { t: nothing, p: pose({ lean: 0.12, head: -0.1, hands: [[-80, -110], [70, -186]], mood: "shock" }), dur: 0.2, ease: "back" }, { t: nothing + 0.85, p: pose({ lean: 0, head: 0.1, crouch: 14, hands: [[-60, 0], [60, 0]], mood: "worried" }), dur: 0.35 }, { t: nothing + 1.3, p: pose({ lean: 0, head: 0.02, crouch: 14, hands: [[-60, 0], [60, 0]], look: 0.4, mood: "calm" }), dur: 0.2 }]), { z: 0, still: open ? 0.4 : 1 }); };

export const castAt = (t: number): Actor[] => {
  if (thumbOn) return THUMB.cast;
  if (t >= SEW) return sewAt(t - SEW, false);
  return t < cutWhy ? hairAt(Math.max(t, back)) : t < cutThreat ? whyAt(t) : t < cutIvaldi ? threatAt(t) : t < cutBrokk ? ivaldiAt(t) : t < cutForge ? brokkAt(t) : t < cutTest ? forgeAt(t) : t < cutJudge ? [testThor(t)] : t < cutWin ? judgeAt(t) : t < cutRun ? winAt(t) : t < cutAsk ? runAt(t) : t < cutCatch ? askAt(t) : t < cutTrick ? catchScene(t) : t < cutThink ? trickAt(t) : t < cutSew ? thinkAt(t) : t < cutEnd ? sewAt(t - cutSew, true) : t < cutLast ? endAt(t) : [lokiLast(t)];
};

// ---------------- things: every other drawing, 100 units = 1 metre, (0,0) at (x, y) ----------------
const thing = (x: number, y: number, z: number, size: number, draw: () => void, o: Partial<Card> = {}): Card => ({ mode: "lit", x, y, z, size, units: size * 100, ox: size * 50, oy: size * 50, draw, ...o });
const scaled = (k: number, fn: () => void) => () => { const g = ctx(); g.save(); g.scale(k, k); fn(); g.restore(); };
const prop = (name: string, x: number, y: number, z: number, rot: number, s = 1, o: Partial<Card> = {}): Card => thing(x, y, z, 2.2 * s, () => { const g = ctx(); g.save(); g.rotate(rot); g.scale(0.55 * s, 0.55 * s); PROPS[name].draw(); g.restore(); }, o);
const threadCard = (a: P2, b: P2, z: number, sag: number, w = 3.4): Card => {
  const cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2, size = 0.5 + 1.25 * Math.max(0.5, Math.hypot(a[0] - b[0], a[1] - b[1])), U = (p: P2): P2 => [(p[0] - cx) * 100, -(p[1] - cy) * 100];
  return thing(cx, cy, z, size, () => { const p = U(a), q = U(b), m: P2 = [(p[0] + q[0]) / 2 + sag * 0.6, (p[1] + q[1]) / 2 + sag]; line([p, m, q], INK, w + 3.4); line([p, m, q], "#fff1cc", w); }, { mode: "hard" });
};
const lockOfHair = (s: number) => { shape([[-7, -76], [9, -76], [20, -40], [6, 0], [19, 40], [6, 86], [2, 88], [4, 42], [-9, 4], [4, -38]], s ? "#cf8e10" : "#e0a21c", { w: 6, sh: 0 }); };
/** Sif's new hair: a long golden wig with a parting, open where the face will be */
const goldHair = (shine: number) => { const g = ctx(); glow(0, 0, 100, "255,214,90", 0.55); shape([[-46, -20], [-38, -54], [0, -70], [38, -54], [46, -20], [52, 34], [44, 76], [30, 62], [18, 78], [0, 66], [-18, 78], [-30, 62], [-44, 76], [-52, 34]], "#ffd23e", { w: 5.5 });
  shape([[-24, -14], [0, -40], [24, -14], [25, 22], [12, 44], [-12, 44], [-25, 22]], "#9a6410", { w: 4.5, sh: 0 }); line([[0, -68], [0, -42]], "#c98a12", 4); for (const m of [-1, 1]) { line([[m * 10, -62], [m * 34, -30], [m * 36, 20], [m * 42, 62]], "#c98a12", 3.5); line([[m * 33, 0], [m * 30, 50]], "#c98a12", 3); }
  shape([[-46, -26], [-24, -36], [0, -42], [24, -36], [46, -26], [46, -18], [0, -34], [-46, -18]], "#c23b3b", { w: 3.5, sh: 0 }); for (let i = 0; i < 3; i++) { const u = (shine + i / 3) % 1, x = -40 + i * 40, y = -40 + 80 * u, q = 13 * Math.sin(Math.PI * u); line([[x - q, y], [x + q, y]], "#fffbe6", 3.5, false); line([[x, y - q], [x, y + q]], "#fffbe6", 3.5, false); } void g; };
/** Skidbladnir: k = 1 a proud ship, 0 = a folded napkin */
const shipDraw = (k: number) => {
  const g = ctx();
  if (k < 0.22) { shape([[-22, -20], [22, -20], [24, 22], [-24, 22]], "#f1e6cf", { sm: false, w: 5 }); line([[-22, 0], [23, 0]], "#c8322e", 5, false); line([[0, -20], [0, 22]], "#c9b28a", 3, false); return; }
  g.save(); g.scale(k, Math.min(1, k * 1.15));
  line([[0, 34], [0, -118]], INK, 13, false); line([[0, 34], [0, -118]], "#8a5a34", 6, false);
  shape([[-62, -106], [62, -106], [70, -60], [60, -8], [0, 4], [-60, -8], [-70, -60]], "#f1e6cf", { w: 5.5 }); for (const x of [-42, -14, 14, 42]) line([[x, -102], [x * 1.12, -54], [x, -6]], "#c8322e", 9);
  shape([[-112, -16], [-118, -66], [-100, -78], [-96, -56], [-104, -48], [-86, 22], [0, 30], [86, 22], [104, -48], [96, -56], [100, -78], [118, -66], [112, -16], [90, 56], [0, 74], [-90, 56]], "#a5683a", { w: 6 });
  line([[-94, 40], [0, 52], [94, 40]], "#6a3f22", 4); for (let i = -2; i < 3; i++) { ell(i * 34, 34 - Math.abs(i) * 4, 14, 14, i % 2 ? "#e7b94c" : "#c8322e", 4.5); dot(i * 34, 34 - Math.abs(i) * 4, 3.5, INK); }
  g.restore();
};
const bellows = (t: number): Card => {
  const b = brokkForge(t), free = smooth(between(t, letGo, letGo + 0.2)) * (1 - smooth(between(t, regrip - 0.15, regrip + 0.1))) + (t > hammer + 0.3 ? smooth(between(t, hammer + 0.3, hammer + 0.6)) : 0), hd = handOf(b, 1), h: P2 = [L(hd[0], BX + 0.4, free), L(hd[1], 0.6, free)], cx = F - 0.35, cy = 0.75, U = (x: number, y: number): P2 => [(x - cx) * 100, -(y - cy) * 100];
  return thing(cx, cy, 0.02, 2.4, () => {
    const n = U(...NOZZLE), top = U(h[0] + 0.12, h[1]), low = U(BX + 0.5, 0.42), N = 5, folds: P2[] = [];
    for (let i = 0; i <= N; i++) folds.push([L(top[0], low[0], i / N) - (i % 2 ? 0 : 12), L(top[1], low[1], i / N)]);
    shape([n, ...folds, [n[0], n[1] + 9]], "#6b2f2a", { sm: false, w: 5 }); for (let i = 1; i < N; i++) line([folds[i], [n[0] - 6, n[1] + 4]], "#421a1c", 3, false);
    line([[top[0] - 20, top[1]], [n[0], n[1] - 3]], INK, 17, false); line([[top[0] - 20, top[1]], [n[0], n[1] - 3]], "#a8683a", 9, false); line([low, [n[0], n[1] + 10]], INK, 17, false); line([low, [n[0], n[1] + 10]], "#8a5230", 9, false);
    line([n, [n[0] + 30, n[1] + 2]], INK, 21, false); line([n, [n[0] + 30, n[1] + 2]], "#8f9aa6", 11, false); line([low, [low[0], 74]], INK, 14, false); line([low, [low[0], 74]], "#5f3a22", 7, false);
  });
};
const boarPos = (t: number) => { const u = (t - boar) / 3.3, a = -0.4 + u * 5.2, out = smooth(between(u, 0.72, 1)); return { x: F + 0.22 + 0.74 * Math.cos(a) - 0.6 * out, y: L(0.9, 2.35, smooth(u * 5)) + 0.22 * Math.sin(a * 2) + 2.2 * out, z: L(0.7, -0.4, smooth(u * 3)), flip: Math.sin(a) > 0, k: L(0.12, 0.42, smooth(u * 5)), rot: 0.25 * Math.cos(a) }; };
export const thingsAt = (t0: number): Card[] => {
  const o: Card[] = [], t = thumbOn ? THUMB.t : t0;
  if (thumbOn || t >= SEW || (t >= cutSew && t < cutEnd)) { // the thread runs from the sewn mouth to the dwarf's fist
    const c = thumbOn ? THUMB.cast : castAt(t), l = c.find((a) => a.who === "lokiSewn")!, b = c.find((a) => a.who === "brokk")!, m = mouthOf(l), h = handOf(b, 1); o.push(threadCard([m[0], m[1] + 0.02], h, -0.16, 0), threadCard(h, [h[0] - 0.16, h[1] - 0.42], -0.17, 6)); return o;
  }
  if (t < cutWhy) for (let i = 0; i < 16; i++) { const a = snip + 0.03 + i * 0.03, u = t - a; if (u > 0) { const y = Math.max(0.12, 1.45 - 0.1 * (i % 3) + (0.9 + rnd(i)) * u - 3.6 * u * u), rest = y <= 0.12; o.push(thing(SX + (i % 2 ? 1 : -1) * (0.3 + (0.35 + rnd(i, 2)) * 1.1 * Math.min(u, 0.75)), y, -0.1 - 0.015 * i, 1.3, scaled(0.42, () => lockOfHair(i % 2)), { rot: rest ? 1.4 + i : i + u * 6 * (i % 2 ? 1 : -1) })); } }
  if (t >= cutWhy && t < cutThreat) for (let i = 0; i < 16; i++) o.push(thing(H + 0.5 + (rnd(i, 2) - 0.5) * 2, 0.12, -0.15 - 0.03 * i, 1.3, scaled(0.42, () => lockOfHair(i % 2)), { rot: 1.4 + i }));
  if (t > goldWord - 0.05 && t < cutIvaldi) { const u = smooth(between(t, goldWord - 0.05, goldWord + 0.25)), l = threatAt(Math.min(t, drop - 0.01)).pop()!, h = headOf(l); o.push(thing(h[0] + 0.15, h[1] + 0.92, -0.2, 2.2, scaled(0.62 * u, () => goldHair(t * 1.3)), { mode: "soft", opacity: 0.92 * (1 - smooth(between(t, drop, drop + 0.3))), order: 3 })); }
  if (t >= cutIvaldi && t < cutBrokk) {
    const l = ivaldiAt(t).pop()!, h0 = handOf(l, 0);
    if (t < ship + 0.1) o.push(thing(h0[0], h0[1] + 0.12, -0.15, 2, scaled(0.55, () => goldHair(t * 1.3)), { mode: "hard" }));
    if (t > ship - 0.1) { const k = t < fold ? smooth(between(t, ship - 0.1, ship + 0.3)) : 1 - 0.85 * smooth(between(t, fold, napkin + 0.1)), u = smooth(between(t, fold + 0.1, napkin + 0.15)), home: P2 = [h0[0], h0[1] + 0.12]; o.push(thing(L(I - 0.42, home[0], u), L(2.55 + 0.05 * Math.sin(t * 4), home[1], u), -0.12, 3, scaled(L(0.75, 0.6, u), () => shipDraw(k)), { rot: 0.05 * Math.sin(t * 3) + (t > fold && t < napkin ? (t - fold) * 5 * (1 - u) : 0) })); }
  }
  if (t >= cutForge && t < cutTest) {
    o.push(bellows(t));
    if (t > lit - 0.25 && t < lit + 0.25) { const u = between(t, lit - 0.25, lit + 0.25); o.push(thing(L(F + 1.0, F + 0.5, u), 1.1 + 0.6 * Math.sin(Math.PI * u) - 0.2 * u, 0.3, 0.7, () => shape([[-16, 4], [-8, -12], [10, -13], [18, 2], [8, 12], [-10, 12]], "#ffd23e", { sm: false }), { rot: u * 7 })); }
    if (t > boar && t < boarOff + 0.1) { const b = boarPos(t); o.push(thing(b.x, b.y, b.z, 6 * b.k, scaled(b.k, () => { const g = ctx(); g.translate(0, 100); drawBoar(g, 1, { step: t * 2.6, shine: 0.5 + 0.5 * Math.sin(t * 12), blink: 0 }); }), { flip: b.flip, rot: b.flip ? -b.rot : b.rot, order: 1.6 })); }
    if (t > ring && t < bite3 - 0.5) { const u = smooth(between(t, ring, ring + 0.4)), x = F + 0.35, y = L(0.95, 2.0, u), gone = 1 - smooth(between(t, bite3 - 0.8, bite3 - 0.5)), m = smooth(between(t, more, more + 0.45)); o.push(thing(x, y, 0.2, 2.6, () => glow(0, 0, 128, "255,205,80", 0.55 * u * gone), { mode: "add", max: 256, order: 2 }));
      const R = (cx: number, cy: number, s: number, i: number) => o.push(thing(cx, cy, 0.1 - 0.01 * i, 2 * s + 0.4, () => { const g = ctx(); g.save(); g.scale(s * 1.35 * (0.55 + 0.45 * Math.abs(Math.cos(t * 3 + i))), s * 1.35); g.translate(0, 20); PROPS.ring.draw(); g.restore(); }));
      if (gone > 0.05) { R(x, y, 1.05 * u * gone, 0); if (m > 0.02) for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + t * 0.9; R(x + 0.82 * m * Math.cos(a), y + 0.72 * m * Math.sin(a), 0.42 * m * gone, i + 1); } } }
  }
  if (t >= cutTest && t < cutJudge) {
    const h = hammerFly(t); if (h) { for (let i = 1; i < 4; i++) { const g = hammerFly(t - i * 0.03); if (g) o.push(thing(g.x, g.y, 0.04 * i, 1.6, () => glow(0, 0, 60, "190,225,255", 0.4 / i), { mode: "add", max: 128 })); } o.push(prop("mjolnir", h.x, h.y, -0.05, h.rot, 1.05)); }
    if (t < smash) o.push(thing(ROCK, 0.75, 0.1, 3, () => { shape([[-92, 74], [-104, 10], [-70, -56], [-10, -88], [58, -66], [100, -4], [92, 74]], "#8d8f98", { sm: false, w: 7 }); line([[-50, -30], [-20, -6], [-34, 30]], "#5d606c", 5, false); line([[40, -40], [56, 0]], "#5d606c", 5, false); }));
    else for (const [dx, s, r] of [[-0.55, 0.42, 0.2], [0.3, 0.34, 1], [0.75, 0.25, 2]]) o.push(thing(ROCK + dx, s * 0.42, 0.1, 1.2, scaled(s, () => shape([[-90, 60], [-70, -40], [10, -80], [84, -30], [90, 60]], "#8d8f98", { sm: false, w: 10 })), { rot: 0.1 * r }));
  }
  if (t >= thread + 0.1 && t < cutSew) { const b = thinkBrokk(t); o.push(threadCard(handOf(b, 0), handOf(b, 1), -0.1, 14 * (1 - between(t, thread + 0.2, thread + 0.5)), 4.5)); }
  if (t > caught - 0.05 && t < cutTrick || (t >= cutRun && t < cutAsk)) { const l = castAt(t).find((a) => a.who === "lokiClean")!; for (let i = 0; i < 2; i++) o.push(thing(l.x + (i ? 0.12 : -0.14), l.y + 0.08, 0.12, 0.8, () => glow(0, 0, 38, "255,220,120", 0.45), { mode: "add", max: 128 })); }
  const f = flyAt(t); if (f) o.push(thing(f.x, f.y, f.z, 7 * f.s * 0.9, scaled(f.s, () => drawFly(ctx(), 1, { flap: t * 11.3, mood: f.bite ? "bite" : "sly" })), { flip: f.flip, rot: f.flip ? -f.rot : f.rot, order: 1.7 }));
  return o;
};

// ---------------- effects ----------------
export const burstsAt = (t0: number): Burst[] => {
  const out: Burst[] = [], add = (kind: Burst["kind"], at: number, life: number, x: number, y: number, z: number, r: number, o: Partial<Burst> = {}) => { if (t0 >= at && t0 < at + life) out.push({ kind, x, y, z, r, t: (t0 - at) / life, seed: Math.round(at * 100), ...o }); };
  if (t0 >= SEW) return out;
  add("hit", snip, 0.22, SX - 0.3, 1.35, -0.3, 0.6); add("sparks", snip, 0.35, SX - 0.3, 1.35, -0.32, 1.0, { n: 12 });
  for (let i = 0; i < 5; i++) add("dust", cutThreat + 0.02 + 0.09 * i, 0.5, H - 2.9 + i * 0.5, 0.05, 0.4, 0.9);
  add("ring", grab, 0.4, H + 0.25, 1.4, -0.2, 2.0, { col: "170,205,255" }); add("sparks", grab, 0.4, H + 0.25, 1.4, -0.25, 1.4, { n: 12 }); add("dust", drop + 0.22, 0.6, H + 0.8, 0.05, 0.1, 0.6);
  for (const [a, x, y] of [[spear, I + 0.55, 1.6], [ship, I - 0.4, 2.5], [napkin, I - 0.2, 1.6]]) { add("sparks", a, 0.4, x, y, -0.25, 1.1, { n: 12 }); }
  add("sparks", lit + 0.25, 0.6, F + 0.5, 1.2, 0.5, 1.6, { n: 22 });
  if (t0 > bite1 - 0.1 && t0 < cutTest) { const b = brokkForge(t0), h = handOf(b, 1), k = headOf(b); add("hit", bite1, 0.24, h[0], h[1], -0.4, 0.3); add("hit", bite2, 0.24, k[0] - 0.18, k[1] - 0.2, -0.4, 0.32); add("hit", bite3, 0.3, k[0] + 0.05, k[1] + 0.05, -0.4, 0.52); add("ring", bite3, 0.45, k[0], k[1], -0.38, 1.7, { col: "255,120,100" }); if (t0 > letGo && t0 < regrip) out.push({ kind: "stars", x: k[0], y: k[1] + 0.42, z: -0.2, r: 0.42, t: t0, seed: 4 }); }
  for (const [a, r] of [[boar, 2.2], [ring, 1.7], [hammer, 2.4]]) { add("sparks", a, 0.6, F + 0.5, 1.1, 0.2, r, { n: 24 }); add("ring", a, 0.5, F + 0.5, 1.1, 0.15, r, { col: "255,200,110" }); }
  add("dust", letGo + 0.2, 0.9, F + 0.5, 1.0, 0.6, 0.55, { n: 7 });
  add("speed", throwAt, 0.3, TX + 0.3, 1.4, -0.2, 1.3); add("hit", smash, 0.28, ROCK - 0.3, 1.0, -0.2, 1.5); add("ring", smash, 0.5, ROCK - 0.3, 1.0, -0.25, 3.2, { col: "190,225,255" }); add("stones", smash, 0.9, ROCK, 0.9, -0.2, 2.2, { n: 16 }); add("dust", smash, 0.9, ROCK, 0.05, 0.3, 2.2); add("hit", catchAt, 0.18, TX + 0.62, 1.5, -0.2, 0.5); add("ring", catchAt, 0.35, TX + 0.62, 1.5, -0.2, 1.3, { col: "190,225,255" });
  
  if (t0 >= cutRun && t0 < cutAsk) for (let i = 0; i < 40; i++) { const a = cutRun + i * 0.1; if (a < cutAsk) add(a > sea ? "dust" : "sparks", a, 0.5, lx(a) - 0.25, lyRun(a) + 0.05, 0.1, a > sea ? 0.7 : 0.5, { n: a > sea ? undefined : 7 }); }
  add("dust", takeOff, 0.6, G + 0.35, 0.05, 0.1, 1.1); add("ring", takeOff, 0.4, G + 0.35, 0.3, 0, 2.0, { col: "190,215,255" });
  add("hit", caught, 0.26, CXY[0] + 0.35, CXY[1] + 1.4, -0.3, 1.1); add("ring", caught, 0.5, CXY[0] + 0.35, CXY[1] + 1.4, -0.3, 2.8, { col: "170,205,255" });
  add("ring", trick + 0.1, 0.35, G, 2.0, -0.2, 0.8, { col: "255,235,180" });
  if (t0 >= cutSew && t0 < cutEnd) add("sparks", cutEnd - 0.55, 0.4, G - 0.4, 0.6, -0.3, 0.7, { n: 9 });
  add("ring", cutEnd + 0.45, 0.45, EX - 0.4, 2.0, 0, 1.8, { col: "190,225,255" }); add("sparks", cutEnd + 0.45, 0.45, EX - 0.4, 2.1, -0.05, 1.4, { n: 14 }); add("sparks", sifEnd + 0.2, 0.6, EX + 0.7, 1.5, -0.2, 1.6, { n: 20 });
  return out;
};

// ---------------- light on the cast ----------------
export const cardLight = (a: { x?: number; flash?: number; dark?: boolean }, t: number): CardLight => {
  const name = lightAt(t), n = Math.sin(t * 13) * 0.5 + Math.sin(t * 29) * 0.3, f = flashAt(t), x = a.x ?? 0;
  if (name === "day") return { amb: [1.04, 1.0, 0.95], rim: [1.3, 1.05, 0.6], rimDir: [0.7, 0.7], rimW: 9, flash: a.flash };
  if (name === "golden") return { amb: [1.02, 0.9, 0.82], rim: [2.1, 1.15, 0.45], rimDir: [0.6, 0.7], rimW: 12, flash: a.flash };
  if (name === "storm") return { amb: [0.84 + 0.7 * f, 0.9 + 0.7 * f, 1.08 + 0.7 * f], rim: [0.8 + f, 1.1 + f, 1.9 + f], rimDir: [-0.5, 0.8], rimW: 11, flash: a.flash };
  let q = FIRES[0]; for (const k of FIRES) if (Math.abs(k.x - x) < Math.abs(q.x - x)) q = k; const p = fireAt(t);
  if (a.dark) return { amb: [0.13, 0.1, 0.16], rim: [2.6, 1.1, 0.35], rimDir: [q.x > x ? 0.9 : -0.9, 0.4], rimW: 12 };
  return { amb: [0.82, 0.7, 0.78], rim: [2.0 * p, 0.95 * p, 0.35 * p], rimDir: [q.x > x ? 0.8 : -0.8, 0.5], rimW: 12, key: { at: [q.x, 1.2, 0], col: [(1.0 + 0.14 * n) * p, (0.48 + 0.05 * n) * p, 0.12 * p], r: 2.6 }, flash: a.flash };
};

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = { x: number; y: number; d: number; z?: number; px?: number; py?: number; fov?: number; roll?: number };
/** look at (x, y, z) from d metres; px, py move the lens sideways and up for a slanted view */
const S = (o: Shot): Cam => ({ look: [o.x, o.y, o.z ?? 0], pos: [o.x + (o.px ?? 0), Math.max(0.35, o.y + (o.py ?? 0)), (o.z ?? 0) - o.d], fov: o.fov ?? 42, roll: o.roll ?? 0 });
type CamKey = { t: number; d: number; s: (t: number) => Cam };
const mixCam = (a: Cam, b: Cam, u: number): Cam => ({ pos: a.pos.map((v, i) => L(v, b.pos[i], u)) as V3, look: a.look.map((v, i) => L(v, b.look[i], u)) as V3, fov: L(a.fov, b.fov, u), roll: L(a.roll, b.roll, u) });
const drift = (t: number, a: number, rate: number) => Math.exp(-rate * Math.max(0, t - a)); // every hold creeps in
const hx = (t: number) => hammerFly(t)?.x ?? (t < smash ? TX + 0.3 : TX + 0.2);
/** t = the move starts, d = its length; a key with d 0 is a cut */
const CAM: CamKey[] = [
  { t: 0, d: 0, s: (t) => S({ x: SX - 0.95, y: 1.45, d: 7.6 * drift(t, back, 0.05), px: 1.4, py: 0.5, roll: 0.03 }) },
  { t: T("Thor's wife") - 0.2, d: 1.0, s: (t) => S({ x: SX - 0.4, y: 1.35, d: 6.1 * drift(t, back + 1.5, 0.05), px: -0.5, py: 0, roll: -0.03 }) },
  { t: snip - 0.6, d: 0.6, s: (t) => S({ x: SX - 0.38, y: 1.35, d: 6.2 * drift(t, snip, 0.1), px: 0.4, py: -0.1, roll: 0.04 }) },
  { t: snip + 0.35, d: 0.5, s: (t) => S({ x: SX - 0.36, y: 1.4, d: 5.7 * drift(t, snip + 0.8, 0.12), px: -0.3, py: -0.1, roll: -0.03 }) },
  { t: cutWhy, d: 0, s: (t) => S({ x: H + 0.22, y: 1.35, d: 5.9 * drift(t, cutWhy, 0.09), px: 0.6, py: -0.2, roll: 0.03 }) },
  { t: cutThreat, d: 0, s: (t) => S({ x: H - 0.15, y: 1.45, d: 7.4 * drift(t, cutThreat, 0.06), px: -0.9, py: -0.6, roll: -0.05 }) },
  { t: grab, d: 0.4, s: (t) => S({ x: H + 0.3, y: 1.5, d: 6.2 * drift(t, grab, 0.08), px: 0.6, py: -0.5, roll: 0.05 }) },
  { t: promise, d: 0.9, s: (t) => S({ x: H + 0.38, y: 1.72, d: 6.6 * drift(t, promise + 0.6, 0.05), px: -0.5, py: -0.3, roll: -0.03 }) },
  { t: cutIvaldi, d: 0, s: (t) => S({ x: I, y: 1.5, d: 7.4 * drift(t, cutIvaldi, 0.08), px: 1.2, py: 0.3, roll: 0.03 }) },
  { t: ship - 0.5, d: 0.8, s: (t) => S({ x: I - 0.05, y: 1.85, d: 7.0 * drift(t, ship, 0.05), px: -0.6, py: -0.5, roll: -0.03 }) },
  { t: napkin - 0.2, d: 0.8, s: (t) => S({ x: LI + 0.25 + 0.3 * smooth(between(t, solved, idea)), y: 1.4, d: 5.2 * drift(t, napkin, 0.06), px: 0.5, py: 0, roll: 0.02 }) },
  { t: idea, d: 0.6, s: (t) => S({ x: LI + 0.62, y: 1.45, d: 4.3 * drift(t, idea + 0.5, 0.12), px: -0.3, py: 0, roll: -0.04 }) },
  { t: cutBrokk, d: 0, s: (t) => S({ x: F + 0.1, y: 1.25, d: 7.0 * drift(t, cutBrokk, 0.06), px: -0.8, py: 0, roll: 0.03 }) },
  { t: tease - 0.3, d: 1.0, s: (t) => S({ x: F + 0.12, y: 1.22, d: 6.6 * drift(t, tease + 0.7, 0.05), px: 0.6, py: -0.1, roll: -0.03 }) },
  { t: bet - 0.3, d: 0.5, s: (t) => S({ x: F + 0.14, y: 1.35, d: 7.3 * drift(t, bet, 0.03), px: -0.3, py: -0.2, roll: 0.04 }) },
  { t: cutForge, d: 0, s: (t) => S({ x: F + 0.2, y: 1.25, d: 7.4 * drift(t, cutForge, 0.07), px: 1.2, py: 0.5, roll: -0.03 }) },
  { t: rule - 0.4, d: 0.8, s: (t) => S({ x: F + 0.05, y: 1.2, d: 7.2 * drift(t, rule, 0.05), px: -0.6, py: 0, roll: 0.03 }) },
  { t: flyIn, d: 0.9, s: (t) => S({ x: F + 0.06, y: 1.5, d: 7.3 * drift(t, flyIn + 0.9, 0.05), px: 0.5, py: -0.1, roll: -0.02 }) },
  { t: sly - 0.1, d: 0.6, s: (t) => S({ x: F - 0.72, y: 1.62, d: 4.6 * drift(t, sly + 0.5, 0.06), px: 0.3, py: -0.1, roll: 0.04 }) },
  { t: bite1 - 0.45, d: 0.4, s: (t) => S({ x: BX + 0.42, y: 1.45, d: 5.0 * drift(t, bite1, 0.06), px: -0.4, py: 0, roll: -0.04 }) },
  { t: boar - 0.45, d: 0.6, s: (t) => S({ x: F + 0.12, y: 1.65, d: 7.4 * drift(t, boar, 0.04), px: 0.8, py: -0.5, roll: 0.03 }) },
  { t: bite2 - 0.5, d: 0.45, s: (t) => S({ x: BX + 0.3, y: 1.45, d: 5.0 * drift(t, bite2, 0.06), px: 0.5, py: 0, roll: 0.05 }) },
  { t: ring - 0.45, d: 0.6, s: (t) => S({ x: F + 0.15, y: 1.55, d: 7.0 * drift(t, ring, 0.04), px: -0.8, py: -0.3, roll: -0.03 }) },
  { t: bite3 - 0.7, d: 0.6, s: (t) => S({ x: BX + 0.2, y: 1.2, d: 3.4 * drift(t, bite3, 0.1), px: 0.2, py: 0, roll: -0.05 }) },
  { t: letGo - 0.05, d: 0.45, s: (t) => S({ x: F + 0.0, y: 1.3, d: 7.5 * drift(t, letGo, 0.05), px: -0.5, py: 0, roll: 0.03 }) },
  { t: hammer - 0.3, d: 0.5, s: (t) => S({ x: F + 0.75, y: 1.45, d: 5.0 * drift(t, hammer, 0.06), px: 0.5, py: -0.3, roll: -0.03 }) },
  { t: short - 0.1, d: 0.6, s: (t) => S({ x: F + 0.74, y: 1.2, d: 4.5 * drift(t, short, 0.05), px: -0.4, py: 0, roll: 0.03 }) },
  { t: cutTest, d: 0, s: (t) => S({ x: TX + 0.3, y: 1.4, d: 6.2 * drift(t, cutTest, 0.1), px: -0.9, py: -0.4, roll: -0.04 }) },
  { t: throwAt - 0.02, d: 0.22, s: (t) => S({ x: Math.min(hx(t), ROCK - 0.4), y: 1.5, d: 7.8, px: -0.8, py: -0.4, roll: 0.02 }) },
  { t: turn, d: 0.4, s: (t) => S({ x: Math.max(hx(t), TX + 0.35), y: 1.5, d: 7.0, px: 0.5, py: -0.3, roll: -0.03 }) },
  { t: catchAt - 0.1, d: 0.4, s: (t) => S({ x: TX + 0.25, y: 1.4, d: 5.2 * drift(t, catchAt, 0.1), px: 0.3, py: -0.2, roll: 0.03 }) },
  { t: cutJudge, d: 0, s: (t) => S({ x: G, y: 1.4, d: 8.0 * drift(t, cutJudge, 0.07), px: 1.1, py: 0.1, roll: 0.03 }) },
  { t: hug - 0.3, d: 0.9, s: (t) => S({ x: G, y: 1.4, d: 7.2 * drift(t, hug + 0.6, 0.07), px: -0.5, py: -0.1, roll: -0.03 }) },
  { t: cutWin, d: 0, s: (t) => S({ x: G - 0.12, y: 1.45, d: 7.4 * drift(t, cutWin, 0.05), px: -1.0, py: 0.1, roll: -0.03 }) },
  { t: lost - 0.35, d: 0.6, s: (t) => S({ x: G + 0.08, y: 1.35, d: 6.6 * drift(t, lost, 0.08), px: 0.5, py: -0.1, roll: 0.04 }) },
  { t: cutRun, d: 0, s: (t) => S({ x: lx(t) + 0.35, y: lyRun(t) + 1.0, d: 7.2, px: 0.9, py: -0.5, roll: -0.05 }) },
  { t: sea - 0.5, d: 0.7, s: (t) => S({ x: lx(t) + 0.4, y: 1.45, d: 7.6, px: -0.8, py: 0.5, roll: 0.04 }) },
  { t: cutAsk, d: 0, s: (t) => S({ x: G - 0.22, y: 1.35, d: 5.9 * drift(t, cutAsk, 0.06), px: 0.6, py: -0.3, roll: 0.03 }) },
  { t: takeOff - 0.05, d: 0.4, s: (t) => S({ x: G - 0.1, y: 1.9, d: 7.6 * drift(t, takeOff, 0.05), px: -0.4, py: -1.0, roll: -0.04 }) },
  { t: cutCatch, d: 0, s: (t) => S({ x: Math.min(CXY[0] + VR * (t - caught), CXY[0]) + 0.4, y: CXY[1] + 1.05, d: 6.8, px: -0.7, py: -0.4, roll: 0.05 }) },
  { t: caught, d: 0.4, s: (t) => S({ x: CXY[0] + 0.52, y: CXY[1] + 1.12, d: 5.7 * drift(t, caught, 0.08), px: 0.6, py: -0.3, roll: -0.05 }) },
  { t: cutTrick, d: 0, s: (t) => S({ x: G + 0.05, y: 1.4, d: 7.2 * drift(t, cutTrick, 0.06), px: -0.9, py: 0, roll: 0.03 }) },
  { t: trick - 0.1, d: 0.8, s: (t) => S({ x: G + 0.1, y: 1.45, d: 6.7 * drift(t, trick + 0.7, 0.04), px: 0.5, py: -0.1, roll: -0.03 }) },
  { t: neck - 0.5, d: 0.6, s: (t) => S({ x: G + 0.02, y: 1.38, d: 5.9 * drift(t, neck, 0.07), px: -0.3, py: -0.1, roll: 0.04 }) },
  { t: cutThink, d: 0, s: (t) => S({ x: G + 0.14, y: 1.2, d: 5.0 * drift(t, cutThink, 0.05), px: 0.5, py: 0, roll: -0.03 }) },
  { t: thread, d: 0.6, s: (t) => S({ x: G + 0.1, y: 1.25, d: 5.2 * drift(t, thread + 0.5, 0.08), px: -0.4, py: -0.1, roll: 0.04 }) },
  { t: cutSew, d: 0, s: (t) => S({ x: G - 0.36, y: 0.95, d: 3.4 * drift(t, cutSew, 0.1), px: -0.9, py: 0.2, roll: 0.07 }) },
  { t: cutSew + 0.95, d: 1.0, s: (t) => S({ x: G + 0.06, y: 1.15, d: 6.1 * drift(t, cutSew + 1.9, 0.08), px: -1.1, py: 0.8, roll: -0.04 }) },
  { t: cutEnd, d: 0, s: (t) => S({ x: EX - 0.12, y: 1.6, d: 6.5 * drift(t, cutEnd, 0.06), px: -0.7, py: -0.7, roll: 0.03 }) },
  { t: sifEnd - 0.1, d: 0.8, s: (t) => S({ x: EX + 0.12, y: 1.35, d: 6.2 * drift(t, sifEnd + 0.6, 0.06), px: 0.6, py: -0.1, roll: -0.03 }) },
  { t: cutLast, d: 0, s: (t) => S({ x: G, y: 1.4, d: 4.9 * drift(t, cutLast, 0.09), px: -0.5, py: -0.1, roll: 0.03 }) },
  { t: nothing + 0.3, d: 1.2, s: (t) => S({ x: G + 0.02, y: 1.5, d: 3.7 * drift(t, nothing + 1.4, 0.05), px: 0.2, py: 0, roll: -0.02 }) },
];
const KICK: [number, number][] = [[snip, 0.5], [grab, 1.2], [crack, 0.7], [drop + 0.22, 0.4], [bet + 0.05, 0.3], [bite1, 0.4], [bite2, 0.5], [bite3, 0.9], [boar, 0.6], [ring, 0.4], [hammer, 0.7], [throwAt, 0.5], [smash, 1.5], [catchAt, 0.5], [takeOff, 0.9], [caught, 1.5], [neck, 0.3], [thread + 0.4, 0.4], [cutEnd + 0.45, 0.6]];

let thumbOn = false;
export const setThumb = (on: boolean) => { thumbOn = on; };
/** The thumbnail: Loki's sewn face, the dwarf hauling at the thread */
export const THUMB = {
  t: cutLast + 0.3,
  cast: [sewLoki(0.62, false), sewBrokk(PULL * 0.55)] as Actor[],
  cam: S({ x: G - 0.02, y: 1.68, d: 4.35, px: 0.4, py: -0.1, roll: 0.05, fov: 46 }),
};

/** The opening: the sewing, seen close before we know why. It runs on its own clock, so it can last as long as its line. */
export const OPENING = {
  from: cutSew, len: back, back,
  cam: (u: number): Cam => S({ x: G - 0.06, y: 1.08, d: 5.8 - 0.22 * u, px: 0.9 - 0.42 * u, py: 0.3, roll: -0.05 + 0.02 * u }),
};
let openOn = false, openAt: number | null = null;
export const setOpening = (on: boolean) => { openOn = on; };
/** the story second shown at second `t` of the video; call it once per frame, before anything is drawn */
export const storyTime = (t: number) => { openAt = openOn && t < OPENING.len - 1e-6 ? t : null; return openAt !== null ? SEW + 0.12 + openAt : t; };

/** the lens always travels slowly on an arc around the figures, so the background slides behind them; -1..1, turning softly every 4 s */
const arc = (t: number) => Math.asin(0.96 * Math.sin((t - 2.2) * (Math.PI / 4))) / Math.asin(0.96);
export const camAt = (t: number): Cam => {
  if (thumbOn) return THUMB.cam;
  let c = CAM[0].s(t);
  for (let i = 1; i < CAM.length; i++) { const k = CAM[i]; if (t < k.t) break; c = k.d ? mixCam(c, k.s(t), glide((t - k.t) / k.d)) : k.s(t); }
  if (openAt !== null) c = OPENING.cam(openAt);
  else c = { ...c, pos: [c.pos[0] + 0.27 * Math.abs(c.look[2] - c.pos[2]) * arc(t), c.pos[1], c.pos[2]] };
  let a = 0;
  for (const [at, g] of KICK) { const n = Math.floor((t - at) * FPS + 1e-6); if (n >= 0 && n < 9) a += g * (n % 2 ? -1 : 1) * (1 - n / 9) ** 1.5; }
  const wob = 0.035, m = 0.012 * a * Math.abs(c.look[2] - c.pos[2]);
  return { ...c, pos: [c.pos[0] + wob * Math.sin(t * 1.3), c.pos[1] + wob * Math.sin(t * 1.7 + 1), c.pos[2]], look: [c.look[0] + 0.6 * m, c.look[1] + m, c.look[2]], roll: c.roll + a * 0.008 };
};
/** background blur: strong when we are close, none in the wide shots */
export const dofAt = (t: number) => { const c = camAt(t), d = Math.abs(c.look[2] - c.pos[2]); return { cInf: clamp01((8.2 - d) / 4.5) * 11, focus: c.look }; };

// ---------------- proof that hands and tools are where they must be (runs once when the video loads) ----------------
export const checkContacts = () => {
  const cut = lokiSneak(snip + 0.02); mustTouch("the shears reach Sif's hair", tipOf(cut, 1), [SX - 0.22, 1.35], 0.5);
  const h = threatAt(crack), l = h[h.length - 1]; mustTouch("Thor holds Loki by the collar", handOf(h[0], 1), [headOf(l)[0], headOf(l)[1] - 0.25], 0.35);
  const b = sewBrokk(0.01), s = sewLoki(0.01, false); mustTouch("Brokk's hand starts at Loki's mouth", handOf(b, 1), mouthOf(s), 0.6);
  for (const [n, a] of [["hand", bite1], ["neck", bite2], ["brow", bite3]] as [string, number][]) { const f = flyAt(a + 0.05)!, k = brokkForge(a + 0.05), at = n === "hand" ? handOf(k, 1) : headOf(k); mustTouch(`the fly bites the ${n}`, [f.x, f.y], at, 0.45); }
  const c = hammerFly(catchAt - 0.005)!; mustTouch("the hammer comes back to the hand", [c.x, c.y], handOf(testThor(catchAt - 0.005), 1), 0.3);
};
export type { V3, CastName, Pose, Burst };
