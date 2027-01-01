// The birth of Athena: who does what, when, and where the camera is.
// Stage coordinates: X to the screen's right, Y up, Z away from the camera, metres. Beats hang on the words in timing.ts.
import { SW } from "./timing";
import { LightName } from "./lights";
import { Pose, pose, P2, INK, mouthAt, headAt, ctx, shape, line, dot, ell, glow, drawWho } from "../../cast/rig";
import { CastName, BIBLE, PROPS, drawCritter } from "../../cast/bible";
import { POSE, PoseKey, play, alive, walk, WALK_STRIDE, SU, handOf, tipOf, mustTouch, clamp01, Placed } from "../../cast/actions";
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
const backE = (u: number) => { const x = clamp01(u); return 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2; };
const between = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
const L = (a: number, b: number, u: number) => a + (b - a) * u;
const rnd = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

// ---------------- places ----------------
export const SET = { hall: 0, throne: 17.2, past: 170, belly: 280, anvil: 280.45, sea: -300 };
const G = SET.hall, H = SET.throne, P = SET.past, B = SET.belly, N = SET.sea;
/** fire bowls on Olympus, and the small forge inside Zeus */
export const FIRES: { x: number; y: number; z: number; s: number; hearth?: boolean }[] = [
  { x: G - 2.9, y: 1.42, z: 4.8, s: 0.5 }, { x: G + 2.9, y: 1.42, z: 4.8, s: 0.5 }, { x: H - 2.3, y: 1.42, z: 3.6, s: 0.5 }, { x: H + 2.3, y: 1.42, z: 3.6, s: 0.5 }, { x: B + 1.75, y: 0.24, z: 2.6, s: 0.72, hearth: true }];

// ---------------- beats (seconds) ----------------
const LAST = SW[SW.length - 1].e;
const back = T("It started") - 0.12; // the story begins here, right after the opening
const cutWise = T("Her name") - 0.2, orrery = T("and she knew") - 0.1, lostGods = T("any god") - 0.05;
const cutPot = T("Remember") - 0.2, drink = T("that made") - 0.1, heave = T("throw up") - 0.1, hers = T("That was hers") - 0.2;
const cutSmart = T("So Zeus had") - 0.2, smart = T("the smartest") - 0.05;
const cutProph = T("Then came") - 0.2, vision = T("a prophecy") - 0.05, girl = T("a daughter") - 0.1, strong = T("as strong") - 0.05, boy = T("And then a son") - 0.1, take = T("take his throne") - 0.05;
const cutSame = T("Zeus's father once") - 0.2, eat = T("He swallowed his children") + 0.15;
const cutLearn = T("Zeus had learned") - 0.2, idea = T("that mistake") - 0.05, cutWife = T("He swallowed his wife") - 0.2, notice = T("his wife") + 0.15;
const cutSweet = T("He sweet-talked") - 0.15, gulp = T("gulp") - 0.1, full = gulp + 0.42, sandal = full + 0.15;
const cutNow = T("Now nobody") - 0.2, adv = T("And he had the best") - 0.1, inside = T("right there") - 0.2;
const cutProb = T("There was just") - 0.2, kick = T("one problem") + 0.35, cutPreg = T("She was already") - 0.2, preg = T("pregnant") - 0.05;
const cutAche = T("And one day") - 0.2, ache = T("a headache") - 0.05, cutBad = T("Not a normal") - 0.2, send = T("send for") - 0.05;
const cutSmith = T("So Hephaestus") - 0.2, tell = T("and Zeus told") - 0.1, split = T("split his head") - 0.05;
const cutSharp = T("Hephaestus said") - 0.2, feather = T("very sharp") + 0.15;
const cutGood = T("Good") - 0.3, leap = T("jumped") - 0.12, blow = T("And out jumped") - 1.0, raise = blow - 0.95, land = leap + 0.72;
const cutGrown = T("Fully grown") - 0.2, armor = T("In golden") - 0.05, scream = T("Screaming") - 0.1;
const cutEarth = T("The earth shook") - 0.2, cutSea = T("The sea shook") - 0.2, cutSun = T("Even the sun") - 0.2, halt = T("stopped to") - 0.05;
const cutAth = T("This was Athena") - 0.2, war = T("and war") - 0.05, cutWho = T("But who") - 0.2, baby = T("a baby") - 0.35, noIdea = T("armor", 2) + 0.35;
const cutMother = T("Her mother") - 0.25, lift = T("made it") - 0.15, dark = T("in the dark") - 0.1;
const HITS = [cutMother + 0.5, cutMother + 1.1, cutMother + 1.7, dark + 0.75, dark + 1.3, dark + 1.85];
const cutGlad = T("And Zeus?", 2) - 0.2, glad = T("delighted") - 0.1, daughter = T("He had a daughter") - 0.05, seat = T("he had his throne") - 0.05, son = T("and that son") - 0.15, never = T("never born") - 0.05;
const cutFive = T("His father swallowed") - 0.2, lost = T("lost everything") - 0.05, cutOne = T("Zeus swallowed one") - 0.2, ouch = T("a headache", 2) - 0.05;
const cutStill = T("And Metis?") - 0.2, still = T("she's still") - 0.15, shut = LAST + 0.5, tap1 = LAST + 1.0, tap2 = tap1 + 0.4, tap3 = tap2 + 0.4;
export const TOTAL = Math.ceil((LAST + 3.5) * FPS);
export const BEATS = { back, cutWise, orrery, lostGods, cutPot, drink, heave, hers, cutSmart, smart, cutProph, vision, girl, strong, boy, take, cutSame, eat, cutLearn, idea, cutWife, notice, cutSweet, gulp, full, sandal, cutNow, adv, inside,
  cutProb, kick, cutPreg, preg, cutAche, ache, cutBad, send, cutSmith, tell, split, cutSharp, feather, cutGood, raise, blow, leap, land, cutGrown, armor, scream, cutEarth, cutSea, cutSun, halt, cutAth, war, cutWho, baby, noIdea,
  cutMother, lift, dark, hit1: HITS[0], hit2: HITS[1], hit3: HITS[2], hit4: HITS[3], hit5: HITS[4], hit6: HITS[5], cutGlad, glad, daughter, seat, son, never, cutFive, lost, cutOne, ouch, cutStill, still, shut, tap1, tap2, tap3 };
/** the opening is the axe over the head of Zeus on a clock of its own: story seconds from here on */
const OXT = 1000;

const inPast = (t: number) => (t >= cutPot && t < cutSmart) || (t >= cutSame && t < cutLearn) || (t >= cutFive && t < cutOne);
const inBelly = (t: number) => (t >= cutPreg && t < cutAche) || (t >= cutMother && t < cutGlad);
export const lightAt = (t: number): LightName => (t >= OXT ? "storm" : inPast(t) ? "golden" : inBelly(t) ? "forge" : t < cutProph ? "day" : t < cutSame ? "storm" : t < ache ? "day" : t < blow ? "storm" : t < cutGlad ? "golden" : t < cutStill ? "day" : "golden");
export const sunShot = (t: number) => t >= cutSun && t < cutAth;
const BOLTS = [cutProph + 0.25, take, ache, cutBad + 1.3, cutSmith + 0.1, raise - 0.4];
export const flashAt = (t: number) => { let a = 0; for (const b of BOLTS) { const d = t - b; if (d >= 0 && d < 0.6) a = Math.max(a, d < 0.07 ? 1 : 0.8 * Math.exp(-(d - 0.07) * 7)); } return a; };
export const whiteAt = (t: number) => { let a = 0; for (const [at, k] of [[heave, 0.25], [full, 0.3], [blow, 0.55], [leap, 0.4], [lost, 0.45]]) { const d = Math.round((t - at) * FPS); if (d >= 0 && d < 4) a = k * [1, 0.7, 0.35, 0.12][d]; } return a; };
export const fireAt = (t: number) => 0.95 + 0.09 * Math.sin(t * 11) + 0.05 * Math.sin(t * 23);

// ---------------- cast on stage ----------------
export type Actor = Placed & { z: number; seed: number; shadow?: number; flash?: number; floor?: number };
type Scene = { cast: Actor[]; things: Card[] };
const keys = (t: number, k: PoseKey[]) => play(k, t);
const hold = (prop: string, angle: number, scale = 1) => ({ prop, angle, scale });
type Opt = Partial<Omit<Actor, "who" | "x" | "p">> & { still?: number };
/** elbows bend outward and down, so a raised or folded arm never crosses the face */
const arms = (who: CastName, p: Pose): Pose => {
  const lk = BIBLE[who].look, tw = lk.tw, c = Math.cos(p.lean), s = Math.sin(p.lean);
  const side = (i: 0 | 1) => { const m = i ? 1 : -1, sx = m * 36 * tw * c + 92 * s, sy = m * 36 * tw * s - 92 * c + p.crouch * (lk.long ?? 1), dx = (p.hands[i][0] - sx) * m, dy = p.hands[i][1] - sy; return (dy > 0.6 * dx ? -1 : 1) * m; };
  return { ...p, elbow: [side(0), side(1)] };
};
const A = (t: number, who: CastName, x: number, p: Pose, o: Opt = {}): Actor => ({ who, x, y: 0, z: 0, seed: 0, ...o, p: arms(who, alive(p, t, (who.charCodeAt(1) % 9) + (o.seed ?? 0), o.still ?? 1)) });
const KS = (who: CastName) => BIBLE[who].size * SU;
const place = (a: Actor, q: P2): P2 => { const k = SU * (a.scale ?? BIBLE[a.who].size); return [a.x + (a.flip ? -1 : 1) * q[0] * k, a.y - q[1] * k]; };
const headOf = (a: Actor): P2 => place(a, headAt(BIBLE[a.who].look, a.p));
const mouthOf = (a: Actor): P2 => place(a, mouthAt(BIBLE[a.who].look, a.p));
/** the middle of the belly of Zeus */
const bellyOf = (a: Actor): P2 => { const c = Math.cos(a.p.lean), s = Math.sin(a.p.lean); return place(a, [6 * c + 24 * s, -130 + a.p.crouch - a.p.lift + 6 * s - 24 * c]); };
/** the hand position (in pose units) that brings a hand of `who`, standing at (x, y), to a spot in the world */
const to = (who: CastName, x: number, spot: P2, flip = false, y = 0): P2 => [((spot[0] - x) * (flip ? -1 : 1)) / KS(who), 130 * (BIBLE[who].look.long ?? 1) - (spot[1] - y) / KS(who)];
const talk = (t: number, k = 1) => 12 * k * Math.sin(t * 9);
const calmP = (o: Partial<Pose> = {}) => pose({ hands: [[-56, -10], [56, -14]], mood: "calm", ...o });
const fearP = (t: number, i = 0, o: Partial<Pose> = {}) => pose({ lean: -0.16 + 0.02 * Math.sin(t * 26 + i), crouch: 14, hands: [[-76, -84 + 5 * Math.sin(t * 24 + i)], [78, -90 - 5 * Math.sin(t * 24 + i)]], mood: "shock", ...o });
/** on the throne */
const sit = (o: Partial<Pose> = {}) => pose({ crouch: 50, lean: -0.05, feet: [[34, 0], [62, 0]], hands: [[-84, -22], [84, -22]], mood: "calm", ...o });
/** both hands at the temples */
const acheP = (t: number, o: Partial<Pose> = {}) => pose({ lean: 0.1 + 0.05 * Math.sin(t * 9), crouch: 20, head: 0.14 + 0.05 * Math.sin(t * 23), hands: [[-62, -150], [70, -148]], front: 2, mood: "pain", ...o });

// ---------------- things: every other drawing, 100 units = 1 metre, (0,0) at (x, y) ----------------
const thing = (x: number, y: number, z: number, size: number, draw: () => void, o: Partial<Card> = {}): Card => ({ mode: "lit", x, y, z, size, units: size * 100, ox: size * 50, oy: size * 50, draw, ...o });
const scaled = (k: number, fn: () => void, rot = 0) => () => { const g = ctx(); g.save(); g.rotate(rot); g.scale(k, k); fn(); g.restore(); };
const at = (x: number, y: number, k: number, fn: () => void, kx = k) => { const g = ctx(); g.save(); g.translate(x, y); g.scale(kx, k); fn(); g.restore(); };
const shine = (x: number, y: number, z: number, r: number, a: number, rgb = "255,226,130"): Card => thing(x, y, z, r * 2, () => glow(0, 0, r * 98, rgb, a), { mode: "add", max: 256 });
const circle = (r: number, n = 28, wob = 0, t = 0): P2[] => Array.from({ length: n }, (_, i): P2 => { const a = (i / n) * 6.283, q = r + wob * Math.sin(i * 2.4 + t * 4); return [q * Math.cos(a), q * Math.sin(a)]; });
const clipped = (pts: P2[], fn: () => void) => { const g = ctx(); g.save(); g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.clip(); fn(); g.restore(); };
/** one of the five children, wrapped in cloth */
const CLOTH = ["#f4d35e", "#8fd6a0", "#ff9a7a", "#8aa0d8", "#5fc4dc"];
const bundle = (i: number, mood: "calm" | "shock" | "grin", t = 0) => () => {
  shape([[-20, -12], [-29, 16], [-20, 46], [0, 54], [20, 46], [29, 16], [20, -12]], CLOTH[i % 5], { w: 5 }); line([[-24, 8], [6, 24], [24, 40]], "rgba(36,23,38,.3)", 4); line([[24, 6], [0, 22]], "rgba(36,23,38,.3)", 4);
  ell(0, -26, 27, 25, "#f2c8a0", 5); line([[-4, -50], [2, -60], [10, -56]], "#4a2f2a", 6); const b = mood === "calm" && (t + i * 0.7) % 2.1 < 0.12;
  for (const s of [-1, 1]) { if (mood === "shock") { dot(s * 10, -28, 7.5, "#fff", 3); dot(s * 10, -28, 2.6, INK); } else if (b || mood === "grin") line([[s * 10 - 5, -28], [s * 10, -32], [s * 10 + 5, -28]], INK, 3.5); else ell(s * 10, -28, 3.6, 5, INK); ell(s * 17, -18, 5, 3, "rgba(230,100,80,.4)"); }
  if (mood === "shock") ell(0, -13, 4.5, 6, "#5a1420", 3); else line([[-6, -15], [0, -11], [6, -15]], INK, 3.5);
};
const omphalos = () => { shape([[-30, 20], [-28, -18], [-6, -34], [24, -24], [34, 8], [20, 30], [-14, 32]], "#8d8a94", { sm: false, w: 5.5 }); line([[-14, -14], [-4, -4], [-10, 10]], "#5d5a66", 4, false); };
const goblet = () => { tube2([[0, 14], [0, 40]], "#e8b83c", 8); shape([[-18, 38], [18, 38], [22, 48], [-22, 48]], "#e8b83c", { sm: false, w: 4.5 }); shape([[-26, -24], [26, -24], [20, 8], [0, 18], [-20, 8]], "#e8b83c", { w: 5 }); ell(0, -24, 25, 7, "#8fe06a", 4); };
const tube2 = (p: P2[], c: string, w: number) => { line(p, INK, w + 8, false); line(p, c, w, false); };
const ringDraw = (r: number, open: number) => () => { const q: P2[] = Array.from({ length: 21 }, (_, i): P2 => [r * Math.cos(open + (i / 20) * (6.283 - 2 * open)), r * 0.8 * Math.sin(open + (i / 20) * (6.283 - 2 * open))]); line(q, INK, 19); line(q, "#e8b83c", 11); line(q.slice(11, 15), "#fff3c4", 4); };
const helmet = () => {
  shape([[20, -60], [-10, -78], [-46, -62], [-62, -24], [-58, 12], [-44, -16], [-24, -34], [2, -38]], "#c8394a", { w: 5 });
  shape([[-38, 34], [-40, -6], [-22, -36], [6, -42], [34, -28], [42, 4], [38, 34], [26, 34], [24, 8], [10, 0], [4, 16], [-4, 0], [-16, 6], [-18, 34]], "#ffcf45", { sm: false, w: 5 }); line([[-26, -14], [4, -24], [34, -8]], "#b5791e", 4);
};
const heart = (c: string) => () => shape([[0, 26], [-26, 2], [-24, -18], [-8, -22], [0, -10], [8, -22], [24, -18], [26, 2]], c, { w: 5, sh: 0.1 });
const halfFeather = (s: number) => () => { shape([[0, 2], [s * 4, -34], [s * 16, -52], [s * 18, -20], [s * 12, 8], [0, 26]], "#ffffff", { w: 4.5, sh: 0.12 }); };
const bubbleCloud = (w: number, h: number, t: number) => shape(Array.from({ length: 30 }, (_, i): P2 => { const a = (i / 30) * 6.283, q = 1 + 0.07 * Math.abs(Math.sin(a * 4.5 + 0.2 * Math.sin(t * 2))); return [w * q * Math.cos(a), h * q * Math.sin(a)]; }), "#fdfaf2", { w: 7, sh: 0 });
/** a thought cloud with two small puffs on the way to the head (hx, hy) */
const thought = (x: number, y: number, z: number, k: number, t: number, hx: number, hy: number, inner: () => void, w = 104, h = 82): Card[] => k <= 0.02 ? [] : [
  ...[0.22, 0.48].map((u, i) => thing(L(hx, x, u), L(hy, y - (h / 100) * 0.7, u), z + 0.02, 0.6, scaled(k, () => ell(0, 0, 9 + 6 * i, 8 + 5 * i, "#fdfaf2", 5)), { mode: "hard" })),
  thing(x, y + 0.03 * Math.sin(t * 2), z, 3.2, scaled(k, () => { bubbleCloud(w, h, t); inner(); }), { mode: "hard" })];
/** a look through the robe: tiny Metis in the stomach */
const port = (a: Actor, k: number, r: number, p: Pose, t: number): Card[] => { if (k <= 0.02) return []; const [x, y0] = bellyOf(a), y = y0 - 0.1, R = r * 100; return [shine(x, y, a.z - 0.04, r * 1.7, 0.45 * k), thing(x, y, a.z - 0.06, r * 2.6, scaled(k, () => {
  const c = circle(R); shape(c, "#8f3550", { w: 0, sh: 0 }); clipped(c, () => { glow(R * 0.5, R * 0.5, R * 1.5, "255,150,80", 0.55); for (let i = 0; i < 5; i++) line([[-R, -R * 0.9 + i * R * 0.34], [0, -R * 1.05 + i * R * 0.34], [R, -R * 0.9 + i * R * 0.34]], "rgba(229,143,146,.35)", 9); ell(0, R * 1.02, R * 1.2, R * 0.34, "#a8455a", 5); at(-R * 0.05, R * 0.84, R / 205, () => drawWho(BIBLE.metis.look, PROPS, arms("metis", p))); }); void t;
  line([...c, c[0]], INK, 15); line([...c, c[0]], "#ffcf45", 8);
}), { mode: "hard" })]; };
/** golden light shooting out of the crack */
const beam = (x: number, y: number, z: number, k: number, t: number): Card[] => k <= 0.02 ? [] : [thing(x, y + 2.4, z, 7.4, () => { const g = ctx(); for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.24 + 0.05 * Math.sin(t * 5 + i * 2), l = (560 + 70 * Math.sin(t * 9 + i * 3)) * k, w = 0.05 + 0.03 * Math.sin(t * 7 + i), gr = g.createRadialGradient(0, 240, 0, 0, 240, l); gr.addColorStop(0, `rgba(255,236,150,${0.75 * k})`); gr.addColorStop(1, "rgba(255,220,110,0)"); g.fillStyle = gr; g.beginPath(); g.moveTo(0, 240); g.lineTo(l * Math.cos(a - w), 240 + l * Math.sin(a - w)); g.lineTo(l * Math.cos(a + w), 240 + l * Math.sin(a + w)); g.fill(); } glow(0, 240, 170 * k, "255,244,190", 0.9 * k); }, { mode: "add", max: 512 })];

// ---- 1. the wedding ----
const petals = (t: number, x: number, n = 16): Card[] => Array.from({ length: n }, (_, i) => { const u = (t * (0.16 + 0.06 * rnd(i, 3)) + rnd(i, 1)) % 1; return thing(x + (rnd(i, 2) - 0.5) * 4.4 + 0.25 * Math.sin(t * 2 + i), 4.6 - 4.5 * u, (i % 3) * 0.7 + 0.25, 0.3, () => ell(0, 0, 9, 5.5, ["#ff9ab0", "#fff", "#ffd36b"][i % 3], 2.5), { rot: t * 2 + i, mode: "hard" }); });
const wedAt = (t: number): Scene => {
  const s = Math.sin(t * 5), m: P2 = [G + 0.02, 1.02 + 0.03 * s], z = pose({ lean: 0.03, hands: [[-62, -30], to("zeus", G - 0.68, m)], mood: "grin", head: 0.05 * s }), w = pose({ lean: 0.02, hands: [[-50, -20], to("metis", G + 0.66, m, true)], mood: "grin", belly: 0, head: 0.05 });
  return { cast: [A(t, "zeus", G - 0.68, z, { still: 0.3 }), A(t, "metis", G + 0.66, w, { flip: true, still: 0.3 })], things: petals(t, G) };
};
// ---- 2. she knows everything ----
const wiseAt = (t: number): Scene => {
  const k = backE(between(t, orrery, orrery + 0.35)), on = t > orrery, l = t > lostGods, s = Math.sin(t * 4);
  const o: Card[] = on ? [shine(G, 3.15, 0.5, 1.7, 0.4 * k, "150,200,255"), thing(G, 3.15, 0.4, 3.6, scaled(k, () => {
    shape(circle(118), "#27336b", { w: 7, sh: 0 }); for (let i = 0; i < 12; i++) dot(104 * (rnd(i, 1) * 2 - 1) * 0.7, 104 * (rnd(i, 2) * 2 - 1) * 0.7, 2.5 + 2 * Math.abs(Math.sin(t * 3 + i)), "#fff");
    [40, 68, 96].forEach((r, i) => { const a = t * (2.2 - 0.6 * i) + i * 2; line([...circle(r), [r, 0]], "rgba(255,226,130,.75)", 3.5); dot(r * Math.cos(a), r * Math.sin(a), 10 + 3 * i, ["#ff9a7a", "#8fd6d2", "#f4d35e"][i], 4); }); dot(0, 0, 20, "#ffcf45", 5);
  }), { mode: "hard" })] : [];
  const god = (i: number) => keys(t, [{ t: 0, p: calmP({ head: 0.02 }) }, { t: orrery + 0.35 + 0.1 * i, p: calmP({ head: -0.26, lean: -0.05, mood: "shock", hands: [[-60, -40], [60, -44]] }), dur: 0.25 }, { t: lostGods + 0.3 + 0.1 * i, p: pose({ head: -0.1 + 0.06 * s, hands: [[-56, -10], [66, -176 + 7 * Math.sin(t * 15)]], mood: "dazed" }), dur: 0.25 }]); void l;
  const m = keys(t, [{ t: 0, p: calmP({ belly: 0, head: 0.03, hands: [[-54, -30], [54, -34]] }) }, { t: orrery + 0.15, p: pose({ belly: 0, hands: [[-60, -140 - 6 * s], [66, -150 + 6 * s]], mood: "calm", lean: -0.02 }), dur: 0.25, ease: "back" }, { t: lostGods + 0.5, p: pose({ belly: 0, hands: [[-60, -140 - 6 * s], [66, -150 + 6 * s]], mood: "smug", lean: 0.02, head: 0.05 }), dur: 0.3 }]);
  return { cast: [A(t, "zeus", G - 1.25, god(0), { z: 0.9 }), A(t, "poseidon", G + 1.28, god(1), { z: 0.9, flip: true }), A(t, "metis", G, m)], things: o };
};
// ---- 3. the potion ----
const LAND = [-1.55, -0.95, -0.38, -2.1, 0.15];
const potAt = (t: number): Scene => {
  const gone = t > hers, cx = P + 1.0, s = Math.sin(t * 9), sick = t > heave - 0.55 && t < heave, out = t > heave;
  const c = A(t, "cronus", cx, keys(t, [{ t: 0, p: pose({ lean: 0.1, hands: [[-70, -10], [70, -40]], mood: "calm" }) }, { t: drink, p: pose({ lean: -0.14, head: -0.34, hands: [[-70, -10], [50, -136]], mood: "sleep" }), dur: 0.35 }, { t: heave - 0.5, p: pose({ lean: 0.05 + 0.03 * Math.sin(t * 30), crouch: 16, hands: [[-30, -40], [40, -44]], front: 2, mood: "worried", sweat: (t * 1.2) % 1 }), dur: 0.2 }, { t: heave, p: pose({ lean: 0.4, crouch: 26, head: 0.06, hands: [[-64, -40], [66, -30]], mood: "roar" }), dur: 0.1, ease: "snap" }, { t: heave + 1.1, p: pose({ lean: 0.2, crouch: 34, hands: [[-60, 0], [60, 0]], mood: "dazed" }), dur: 0.4 }]), { z: 0.5, flip: true });
  const mx = P - 1.42, give = handOf(A(t, "metis", mx, pose({ belly: 0, hands: [[-50, -20], [84, -104]] }), {}), 1);
  const m = A(t, "metis", mx, keys(t, [{ t: 0, p: pose({ belly: 0, lean: 0.06, hands: [[-50, -20], [84, -104 + 3 * s]], mood: "grin" }) }, { t: drink - 0.1, p: pose({ belly: 0, hands: [[-24, -50], [30, -54]], front: 2, mood: "calm" }), dur: 0.3 }, { t: heave + 0.1, p: pose({ belly: 0, lean: -0.1, hands: [[-60, -70], [66, -84]], mood: "grin" }), dur: 0.15, ease: "back" }, { t: hers + 0.25, p: pose({ belly: 0, lean: -0.02, head: -0.05, hands: [[-52, -26], [58, -150]], mood: "smug" }), dur: 0.25, ease: "back" }]), { z: 0.1 });
  const things: Card[] = [], h = handOf(c, 1), mo = mouthOf(c);
  if (!out) { const u = smooth(between(t, drink - 0.75, drink - 0.35)); if (t < drink - 0.75) { const q = handOf(m, 1); things.push(thing(q[0] + 0.02, q[1] + 0.16, 0.0, 1.4, scaled(0.72, goblet))); } else things.push(thing(L(give[0], h[0], u), L(give[1], h[1], u) + 0.16, 0.35, 1.4, scaled(0.8, goblet), { rot: u > 0.9 && !sick ? 0.9 * smooth(between(t, drink - 0.3, drink)) : 0 })); }
  const q = gone ? handOf(m, 1) : null; if (q) things.push(thing(q[0], q[1] + 0.05, 0.0, 1.4, scaled(0.62, goblet), { rot: 2.9 + 0.2 * Math.sin(t * 8) }));
  for (let i = 0; i < 6; i++) { const a = heave + 0.13 * i, u = between(t, a, a + 0.62), stone = i === 5; if (t < a) continue; const lx = P + (stone ? 0.55 : LAND[i]), b = u >= 1 ? 0.16 * Math.abs(Math.sin((t - a - 0.62) * 7)) * Math.exp(-(t - a - 0.62) * 2.2) : 0;
    things.push(thing(L(mo[0], lx, u), L(mo[1], stone ? 0.24 : 0.38, u) + 4.4 * u * (1 - u) + b, -0.35 - 0.1 * (i % 2), 1.3, scaled(L(0.35, stone ? 0.8 : 0.72, Math.min(1, u * 2)), stone ? omphalos : bundle(i, u < 1 ? "shock" : gone ? "grin" : "calm", t)), { rot: u < 1 ? 7 * u * (i % 2 ? 1 : -1) * (1 - u) : 0.08 * Math.sin(t * 5 + i) })); }
  return { cast: [c, m], things };
};
// ---- 4. the smartest person in the world ----
const smartAt = (t: number): Scene => {
  const on = t > smart, s = Math.sin(t * 17), zx = G - 0.78, mx = G + 0.82;
  const z = A(t, "zeus", zx, keys(t, [{ t: 0, p: pose({ lean: 0.06, crouch: 16, hands: [[-10 - 4 * s, -58], [58 + 4 * s, -60]], front: 2, mood: "strain", sweat: (t * 0.9) % 1 }) }, { t: smart + 0.3, p: pose({ lean: -0.03, hands: [[-60, -20], [70, -70]], mood: "shock" }), dur: 0.2, ease: "back" }, { t: smart + 1.0, p: pose({ lean: 0.03, head: 0.06, hands: [[-60, -20], [88, -96 + talk(t, 0.5)]], mood: "grin" }), dur: 0.3 }]));
  const m = A(t, "metis", mx, keys(t, [{ t: 0, p: calmP({ belly: 0, head: 0.06, hands: [[-26, -46], [30, -50]], front: 2, mood: "calm" }) }, { t: smart - 0.1, p: pose({ belly: 0, lean: 0.1, hands: [[-20, -60], [86, -76]], mood: "calm" }), dur: 0.25 }, { t: smart + 0.25, p: pose({ belly: 0, hands: [[-64, -104], [66, -108]], mood: "smug" }), dur: 0.16, ease: "back" }]), { flip: true });
  const a = handOf(z, 0), b = handOf(z, 1), c = handOf(m, 0), d = handOf(m, 1), y = (a[1] + b[1]) / 2, things: Card[] = on
    ? [thing(c[0] + 0.08, c[1] + 0.14, -0.1, 1, ringDraw(19, 0.6), { rot: 1.2 + 0.1 * Math.sin(t * 5) }), thing(d[0] - 0.08, d[1] + 0.14, -0.1, 1, ringDraw(19, 0.6), { rot: -1.2 - 0.1 * Math.sin(t * 5) })]
    : [thing(a[0] + 0.14, y, -0.1, 1, ringDraw(20, 0.3), { rot: 0.1 * s }), thing(b[0] - 0.12, y, -0.14, 1, ringDraw(20, 0.3), { rot: 3.1 + 0.1 * s })];
  return { cast: [z, m], things };
};
// ---- 5. the prophecy: two pictures in the storm ----
const girlDraw = (t: number) => { const u = smooth(between(t, strong, strong + 0.3)), y = L(-6, -78, u), gold = "#ffe39a", s = Math.sin(t * 6);
  shape([[-16, -74], [-44, -66 + 4 * s], [-58, -36 + 6 * s], [-38, -44], [-18, -52]], "#d99a3a", { w: 5, sh: 0 }); line([[-10, 30], [-16, 78]], INK, 18, false); line([[12, 30], [18, 78]], INK, 18, false); line([[-10, 30], [-16, 78]], gold, 10, false); line([[12, 30], [18, 78]], gold, 10, false);
  shape([[-16, -30], [18, -30], [36, 44], [-32, 44]], "#ffcf45", { sm: false, w: 5, sh: 0.1 }); dot(2, -56, 27, gold, 5); for (const e of [-7, 12]) ell(e, -56, 3.5, 5, INK); line([[-6, -43], [3, -39], [12, -43]], INK, 4);
  for (const k of [-1, 1]) { line([[k * 16, -24], [k * 42, L(-4, -50, u)], [k * 34, y - 10]], INK, 17, false); line([[k * 16, -24], [k * 42, L(-4, -50, u)], [k * 34, y - 10]], gold, 9, false); }
  if (u > 0.1) shape([[-58, y - 16], [-46, y - 52], [-8, y - 66], [40, y - 58], [60, y - 26], [40, y - 8], [-36, y - 6]], "#8d8a94", { sm: false, w: 6 }); };
const boyDraw = (t: number) => { const k = between(t, take, take + 0.5), on = t > take;
  shape([[-36, -84], [36, -84], [36, 72], [-36, 72]], "#7b4aa6", { sm: false, w: 6, sh: 0.15 }); shape([[-46, 12], [46, 12], [46, 74], [-46, 74]], "#efe6d6", { sm: false, w: 6, sh: 0.15 }); for (const s of [-1, 1]) line([[s * 46, -10], [s * 46, 74]], INK, 17, false), line([[s * 46, -10], [s * 46, 74]], "#e8b83c", 9, false);
  const y = L(6, -4, smooth(between(t, take, take + 0.15))); for (const [x, f] of [[-12, 0], [14, on ? 1 : 0]] as const) { const e: P2[] = [[x, y + 6], [x + 16 + 14 * f, y + 18 - 16 * f], [x + 14 + 44 * f, y + 48 - 50 * f]]; line(e, INK, 17, false); line(e, "#9fd0ff", 9, false); }
  shape([[-18, y - 40], [20, y - 40], [26, y + 12], [-24, y + 12]], "#5f9ae0", { sm: false, w: 5, sh: 0.1 }); dot(2, y - 60, 27, "#cfe6ff", 5); for (const e of [-6, 13]) ell(e, y - 60, 3.5, 5, INK); line([[-6, y - 47], [6, y - 44], [15, y - 50]], INK, 4); shape([[-24, y - 78], [-28, y - 104], [-10, y - 92], [3, y - 110], [16, y - 92], [32, y - 104], [28, y - 78]], "#ffcf45", { sm: false, w: 5, sh: 0 });
  const zx = L(-74, 70, on ? 0 : 0) + (on ? 0 : 0); if (!on) at(78, 96, 0.24, () => drawWho(BIBLE.zeus.look, PROPS, pose({ hands: [[-60, -60], [60, -60]], mood: "worried" })), -0.24); else if (k < 1) { const g = ctx(); g.save(); g.translate(78 + 90 * k, 60 - 90 * k + 120 * k * k); g.rotate(5 * k); g.translate(0, 40); g.scale(-0.24, 0.24); drawWho(BIBLE.zeus.look, PROPS, pose({ ...POSE.hit, mood: "shock" })); g.restore(); } void zx; };
const visionCard = (t: number, x: number, y: number, z: number, k: number, draw: () => void, rim = "#6a86e8"): Card => thing(x, y, z, 4.6, scaled(k, () => { const ring = circle(150, 30, 6, t); shape(ring, "#1d2350", { w: 9, sh: 0 }); clipped(ring, () => { glow(0, 30, 200, "130,160,255", 0.6); ell(0, 120, 170, 46, "#31407c", 0); draw(); }); line([...ring, ring[0]], rim, 5); }), { mode: "hard" });
const prophAt = (t: number): Scene => {
  const k = backE(between(t, vision, vision + 0.4)), isBoy = t > boy, sw = Math.abs(t - boy) < 0.16 ? Math.abs(t - boy) / 0.16 : 1;
  const z = keys(t, [{ t: 0, p: calmP({ head: -0.06 }) }, { t: vision + 0.3, p: pose({ lean: -0.08, head: -0.3, hands: [[-70, -70], [60, -50]], mood: "shock" }), dur: 0.25 }, { t: girl + 0.35, p: pose({ lean: -0.05, head: -0.24, hands: [[-60, -40], [40, -70]], mood: "grin" }), dur: 0.25 }, { t: strong + 0.3, p: pose({ lean: -0.05, head: -0.24, hands: [[-94, -130 + talk(t, 0.5)], [94, -132 - talk(t, 0.5)]], mood: "grin" }), dur: 0.25, ease: "back" }, { t: boy + 0.3, p: pose({ lean: -0.05, head: -0.26, hands: [[-60, -40], [44, -60]], mood: "calm" }), dur: 0.3 }, { t: take + 0.1, p: fearP(t, 0, { head: -0.28, lean: -0.24 }), dur: 0.1, ease: "back" }]);
  const m = keys(t, [{ t: 0, p: calmP({ belly: 0 }) }, { t: vision + 0.35, p: calmP({ belly: 0, head: -0.28, lean: -0.05, mood: "calm" }), dur: 0.25 }, { t: girl + 0.4, p: pose({ belly: 0, head: -0.26, lean: -0.04, hands: [[-20, -60], [30, -64]], front: 2, mood: "grin" }), dur: 0.25 }, { t: take + 0.5, p: pose({ belly: 0, head: 0.02, lean: 0.03, hands: [[-24, -56], [30, -60]], front: 2, mood: "worried" }), dur: 0.3 }]);
  return { cast: [A(t, "zeus", G - 0.95, z), A(t, "metis", G + 0.95, m, { flip: true })], things: k > 0.02 ? [shine(G, 3.5, 0.8, 2.3, 0.5 * k, "140,170,255"), visionCard(t, G, 3.5 + 0.04 * Math.sin(t * 2.2), 0.7, k * (0.75 + 0.25 * sw), () => (isBoy ? boyDraw(t) : t > girl - 0.1 ? girlDraw(t) : glow(0, 0, 130, "200,215,255", 0.7 + 0.2 * Math.sin(t * 12))), isBoy ? "#e86a6a" : "#ffcf45")] : [] };
};
// ---- 6. his father's way ----
const BITES = [0, 1, 2, 3, 4].map((i) => eat + 0.3 * i);
const sameAt = (t: number): Scene => {
  const bite = BITES, x = P + 0.75, hungry = smooth(between(t, eat - 0.5, eat - 0.1));
  const open = bite.some((b) => t > b - 0.22 && t < b + 0.02), c = A(t, "cronus", x, keys(t, [{ t: 0, p: pose({ lean: 0.06, head: 0.14, hands: [[-60, -20], [30, -96]], mood: "worried", sweat: (t * 0.8) % 1 }) }, { t: eat - 0.25, p: pose({ lean: 0.1, head: -0.1, hands: [[-96, -96], [96, -100]], mood: "angry" }), dur: 0.3 }, { t: eat + 1.5, p: pose({ lean: -0.05, hands: [[-30, -34], [36, -36]], front: 2, mood: "sleep" }), dur: 0.25 }]), { z: 0.5, flip: true });
  if (open) c.p = { ...c.p, mood: "roar", blink: 0 }; const mo = mouthOf(c), things: Card[] = [];
  for (let i = 0; i < 5; i++) { const sx = P + [-0.75, -1.3, -1.85, -2.2, -1.05][i], a = bite[i] - 0.38, u = between(t, a, a + 0.38); if (u >= 1) continue; const hop = t > eat - 0.6 ? 0.1 * Math.abs(Math.sin(t * 12 + i)) : 0;
    things.push(thing(L(sx, mo[0], u), L(0.38 + hop, mo[1], u) + 2.6 * u * (1 - u), i > 2 ? 0.9 : 0.0, 1.3, scaled(0.72 * (1 - 0.65 * u * u), bundle(i, t > eat - 0.6 ? "shock" : "calm", t)), { rot: 6 * u })); }
  if (open) things.push(...maw(mo, 0.3, 0.38, 1)); void hungry;
  return { cast: [c], things };
};
/** a cartoon mouth, far too wide */
const maw = (m: P2, r: number, z: number, k: number): Card[] => [thing(m[0], m[1] - 0.02, z, r * 3.4, scaled(k, () => { const R = r * 100; ell(0, 0, R, R * 1.06, "#5a1420", 6); ell(0, R * 0.55, R * 0.58, R * 0.34, "#e4596a"); shape([[-R * 0.72, -R * 0.66], [0, -R * 0.96], [R * 0.72, -R * 0.66], [R * 0.5, -R * 0.42], [-R * 0.5, -R * 0.42]], "#fff", { w: 3, sh: 0 }); }), { mode: "hard" })];
// ---- 7. a better idea ----
const learnAt = (t: number): Scene => {
  const z = A(t, "zeus", G - 0.3, keys(t, [{ t: 0, p: pose({ lean: 0.04, head: 0.08 + 0.05 * Math.sin(t * 4), hands: [[-30, -50], [26, -96]], front: 2, mood: "calm" }) }, { t: idea + 0.1, p: pose({ lean: -0.03, head: -0.08, hands: [[-58, -16], [70, -176]], mood: "grin" }), dur: 0.16, ease: "back" }])), h = headOf(z), on = t > idea;
  return { cast: [z], things: thought(G + 0.45, 3.35, 0.2, backE(between(t, cutLearn + 0.25, cutLearn + 0.55)) * (Math.abs(t - idea) < 0.1 ? 0.8 : 1), t, h[0] + 0.25, h[1] + 0.3, () => { if (on) at(0, 66, 0.37, () => drawWho(BIBLE.metis.look, PROPS, arms("metis", calmP({ belly: 0, head: 0.06 * Math.sin(t * 5) })))); else for (let i = 0; i < 3; i++) at(-52 + 52 * i, 8 + 5 * Math.sin(t * 6 + i), 0.62, bundle(i, "calm", t)); if (!on) for (const [c, w] of [[INK, 19], ["#e2483d", 11]] as const) { const u = smooth(between(t, cutLearn + 0.8, cutLearn + 1.05)); if (u > 0) line([[-74, 50], [L(-74, 74, u), L(50, -50, u)]], c, w, false); } }) };
};
const wifeAt = (t: number): Scene => {
  const s = Math.sin(t * 13), z = A(t, "zeus", G - 0.85, pose({ lean: 0.06, crouch: 10, hands: [[-84, -78 + 7 * s], [86, -78 - 7 * s]], front: 2, hold: [hold("knife", 0.1), hold("fork", 0.1)], mood: t > notice + 0.1 ? "grin" : "smug" }), { still: 0.5 }), n = place(z, [10, -130 + 10 - 78]);
  const m = A(t, "metis", G + 0.85, keys(t, [{ t: 0, p: pose({ belly: 0, head: 0.16, hands: [[-14, -26], [46, -28]], front: 2, mood: "calm" }) }, { t: notice + 0.12, p: pose({ belly: 0, head: -0.02, lean: -0.03, hands: [[-14, -26], [46, -28]], front: 2, mood: "shock" }), dur: 0.12, ease: "back" }, { t: notice + 0.8, p: pose({ belly: 0, head: -0.02, lean: -0.16, hands: [[-14, -26], [46, -28]], front: 2, mood: "worried", sweat: (t * 0.9) % 1 }), dur: 0.3 }]), { flip: true }), a = handOf(m, 0), b = handOf(m, 1);
  return { cast: [z, m], things: [thing(n[0], n[1], -0.05, 1, () => { shape([[-24, -14], [24, -14], [20, 20], [0, 38], [-20, 20]], "#ffffff", { sm: false, w: 5, sh: 0.15 }); line([[-10, 2], [-6, 20]], "#d8d2c6", 3); line([[10, 2], [6, 20]], "#d8d2c6", 3); }),
    thing((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.06, -0.12, 1, () => { shape([[-20, -24], [20, -24], [20, 24], [-20, 24]], "#f3e3bd", { sm: false, w: 4.5 }); for (const y of [-26, 26]) tube2([[-24, y], [24, y]], "#c99a4a", 8); })] };
};
const ZX = G - 0.85, MX = G + 0.72;
const sweetAt = (t: number): Scene => {
  const big = between(t, gulp - 0.16, gulp - 0.02) * (1 - between(t, full - 0.05, full + 0.04)), u = between(t, gulp, full), e = u * u, bel = t < full ? 0 : 1.0 * backE(between(t, full, full + 0.3)) + 0.08 * Math.sin((t - full) * 16) * Math.exp(-(t - full) * 3), s = Math.sin(t * 5), pat = Math.sin(t * 11);
  const z = A(t, "zeus", ZX, keys(t, [{ t: 0, p: pose({ belly: 0, lean: 0.16, crouch: 34, feet: [[-54, 0], [40, 0]], head: -0.1, hands: [[-34, -60], [86, -92 + 3 * s]], hold: [null, hold("flower", 0.15, 1.1)], mood: "grin" }) }, { t: gulp - 0.1, p: pose({ belly: 0, lean: 0.22, crouch: 22, head: -0.08, hands: [[-90, -70], [60, -20]], mood: "roar" }), dur: 0.14, ease: "snap" }, { t: full + 0.1, p: pose({ belly: bel, lean: -0.1, crouch: 12, hands: [[-64, -40], [70, -50]], mood: "strain" }), dur: 0.1 }, { t: full + 0.75, p: pose({ belly: bel, lean: -0.08, crouch: 8, hands: [[-56, -6], [52, -26 + 6 * pat]], mood: "calm" }), dur: 0.3 }, { t: full + 1.5, p: pose({ belly: bel, lean: -0.06, crouch: 8, head: 0.03, hands: [[-56, -6], [52, -26 + 6 * pat]], mood: "smug" }), dur: 0.25 }]));
  const m0 = mouthOf(z), things: Card[] = big > 0.02 ? maw([m0[0] + 0.03, m0[1]], 0.3, -0.05, big) : [], cast: Actor[] = [z];
  if (t < full) { const k = BIBLE.metis.size * (1 - 0.94 * e); cast.push(A(t, "metis", L(MX, m0[0], e), keys(t, [{ t: 0, p: pose({ belly: 0, head: 0.1, lean: 0.03 * s, hands: [[-22, -66], [30, -70]], front: 2, mood: "grin", blink: t % 1.6 < 0.6 ? 1 : 0 }) }, { t: gulp, p: pose({ belly: 0, lean: -0.2, hands: [[-90, -140], [90, -144]], mood: "shock" }), dur: 0.1, ease: "back" }]), { flip: true, z: -0.1, y: L(0, m0[1] - 0.05, e) + 0.5 * Math.sin(Math.PI * u), scale: k, shadow: 1 - u })); }
  if (t < gulp) for (let i = 0; i < 4; i++) { const v = (t * 0.55 + i / 4) % 1; things.push(thing(G - 0.1 + 0.34 * Math.sin(i * 2.3 + v * 3), 1.75 + 1.5 * v, -0.15, 0.7, scaled(0.62 * Math.sin(Math.PI * Math.min(1, v * 1.25 + 0.1)), heart("#ff6f8c")), { mode: "hard" })); }
  if (t > full) { const d = t - full, v = Math.min(d, 0.52), b = d > 0.52 ? 0.16 * Math.abs(Math.sin((d - 0.52) * 9)) * Math.exp(-(d - 0.52) * 4) : 0; things.push(thing(MX - 0.2, Math.max(0.1, 1.5 - 5.2 * v * v) + b, -0.1, 0.8, () => { shape([[-26, 4], [-22, -4], [22, -4], [30, 4], [24, 12], [-22, 12]], "#d99a3a", { sm: false, w: 4.5 }); line([[-12, -4], [0, -20], [12, -4]], INK, 8); line([[-12, -4], [0, -20], [12, -4]], "#ff9a7a", 3.5); }, { rot: d < 0.52 ? d * 9 : 0.12 })); }
  return { cast, things };
};
// ---- 8. the throne is safe ----
const inMetis = (t: number, o: Partial<Pose> = {}) => pose({ belly: 0.25, lean: 0.03, head: 0.06 * Math.sin(t * 5), hands: [[-50, -30], [70, -110 + talk(t, 1.2)]], mood: "calm", ...o });
const nowAt = (t: number): Scene => {
  const s = Math.sin(t * 6), z = A(t, "zeus", H, keys(t, [{ t: 0, p: sit({ belly: 0.95, lean: -0.1, hands: [[-60, -150], [66, -152]], mood: "grin" }) }, { t: adv + 0.3, p: sit({ belly: 0.95, hands: [[-84, -22], [60, -36 + 5 * s]], mood: "smug" }), dur: 0.35 }, { t: inside + 0.3, p: sit({ belly: 0.95, lean: 0.05, head: 0.22 + 0.06 * Math.sin(t * 8), hands: [[-84, -22], [80, -152]], mood: "grin" }), dur: 0.3 }]), { z: 0.25 });
  return { cast: [z], things: port(z, backE(between(t, inside, inside + 0.35)), 0.45, inMetis(t), t) };
};
const probAt = (t: number): Scene => { const d = t - kick, b = d > 0 ? 0.3 * Math.sin(d * 20) * Math.exp(-d * 5) : 0, z = A(t, "zeus", H, keys(t, [{ t: 0, p: sit({ belly: 0.95, hands: [[-84, -22], [60, -36]], mood: "smug" }) }, { t: kick + 0.08, p: sit({ belly: 0.95 + b, lean: -0.12, head: 0.24, hands: [[-92, -60], [92, -64]], mood: "shock" }), dur: 0.08, ease: "back" }]), { z: 0.25 }); return { cast: [z], things: [] }; };
const pregAt = (t: number): Scene => {
  const k = backE(between(t, preg, preg + 0.3)), b = L(0.15, 1.25, k), s = Math.sin(t * 3);
  const m = A(t, "metis", B - 0.1, keys(t, [{ t: 0, p: pose({ belly: b, head: 0.05, hands: [[-54, -30], [50, -96 + talk(t, 0.7)]], mood: "calm" }) }, { t: preg + 0.25, p: pose({ belly: b, lean: -0.1, head: 0.2, hands: [[-64, -50], [70, -60]], mood: "shock" }), dur: 0.15, ease: "back" }, { t: preg + 0.95, p: pose({ belly: b, lean: -0.08, head: -0.02 + 0.03 * s, hands: [[-58, -24], [64, -44 + 3 * s]], mood: "worried" }), dur: 0.3 }]));
  return { cast: [m], things: [] };
};
// ---- 9. the headache ----
const bell = (t: number, at0: number, x: number, y: number, n: number, r = 1.3): Card[] => Array.from({ length: n }, (_, i) => { const u = (t - at0 - 0.32 * i) % (0.32 * n) / 0.96; return t < at0 + 0.32 * i || u < 0 || u > 1 ? null : thing(x, y, 0.35, r * 2.2, () => { const g = ctx(); g.beginPath(); g.arc(0, 0, r * 100 * (0.3 + 0.7 * u), 0, 7); g.lineWidth = 12 * (1 - u) + 2; g.strokeStyle = `rgba(255,190,120,${0.8 * (1 - u)})`; g.stroke(); }, { mode: "add", max: 384 }); }).filter((c): c is Card => !!c);
const acheAt = (t: number): Scene => { const on = t > ache, z = A(t, "zeus", H, keys(t, [{ t: 0, p: sit({ belly: 0.85, lean: -0.08, hands: [[-84, -22], [54, -34]], mood: "calm" }) }, { t: ache + 0.06, p: sit({ belly: 0.85, lean: -0.16, head: -0.14, hands: [[-62, -152], [70, -150]], front: 2, mood: "pain" }), dur: 0.07, ease: "snap" }, { t: ache + 0.6, p: sit({ belly: 0.85, lean: 0.2 + 0.03 * Math.sin(t * 22), head: 0.16, hands: [[-62, -150], [70, -148]], front: 2, mood: "pain" }), dur: 0.3 }]), { z: 0.25 }), h = headOf(z); return { cast: [z], things: on ? bell(t, ache, h[0], h[1], 3) : [] }; };
const badAt = (t: number): Scene => {
  const away = smooth(between(t, send + 0.45, send + 1.9)), zx = G - 0.6 + 0.28 * Math.sin(t * 2.3) * (t < send - 0.3 ? 1 : 0.2), calls = t > send - 0.1;
  const z = A(t, "zeus", zx, keys(t, [{ t: 0, p: acheP(t, { belly: 0.85, feet: [[-30 + 14 * Math.sin(t * 5), 0], [34 + 14 * Math.sin(t * 5), 0]] }) }, { t: send + 0.05, p: pose({ belly: 0.85, lean: 0.14, crouch: 14, hands: [[-62, -150], [112, -104]], mood: "roar", front: 2 }), dur: 0.14, ease: "back" }, { t: send + 1.3, p: acheP(t, { belly: 0.85 }), dur: 0.3 }])), h = headOf(z), px = G + 1.1 + 2.4 * away;
  const po = A(t, "poseidon", px, away > 0 ? walk(((px - G) * 1.0) / (WALK_STRIDE * SU) * 0.8, { lean: 0.3, mood: "shock" }) : calls ? fearP(t, 1) : pose({ lean: 0.06, hands: [[-50, -20], [70, -96 + 3 * Math.sin(t * 6)]], mood: "worried" }), { z: 0.3, flip: away <= 0 }), q = handOf(po, 1);
  return { cast: [z, po], things: [...bell(t, cutBad, h[0], h[1], 3), ...(calls ? [] : [thing(q[0], q[1] + 0.1, 0.1, 1.2, scaled(0.62, () => { shape([[-24, -18], [24, -18], [18, 16], [-18, 16]], "#e8dcc4", { w: 5 }); ell(0, -18, 24, 6, "#8fd0ff", 4); for (const x of [-10, 0, 10]) line([[x, -32], [x + 5 * Math.sin(t * 5 + x), -46]], "#ffffff", 4); }))])] };
};
// ---- 10. the smith ----
const HX = G + 1.28;
const smithAt = (t: number): Scene => {
  const x = L(HX + 1.0, HX, smooth(between(t, cutSmith - 0.15, tell - 0.05))), moving = t < tell - 0.1, ch = Math.sin(Math.max(0, t - split) * 12), on = t > split;
  const z0 = pose({ belly: 0.85, lean: 0.06, crouch: 14, hands: [[-58, -20], [80, -60]], mood: "pain" }), pt: P2 = [64, -184 + 5 * Math.sin(t * 12)];
  const z = A(t, "zeus", G - 1.02, keys(t, [{ t: 0, p: acheP(t, { belly: 0.85 }) }, { t: tell + 0.3, p: { ...z0, hands: [[-58, -20], [92, -90 + talk(t, 0.6)]], mood: "angry" }, dur: 0.25 }, { t: split, p: { ...z0, lean: 0.1, head: 0.12, hands: [[-58, -20], [66, on ? -190 + 26 * ch : -204]], mood: "angry" }, dur: 0.2, ease: "back" }, { t: split + 0.75, p: { ...z0, lean: 0.12, head: 0.16, hands: [[-58, -20], pt], mood: "grin" }, dur: 0.2 }]));
  const h = A(t, "hephaestus", x, keys(t, [{ t: 0, p: moving ? walk(-(x + 50) / (WALK_STRIDE * SU * 0.98), { hands: [[-58, -10], [76, -60]], hold: [null, hold("axe", 0.2, 1.1)], mood: "calm" }) : pose({ hands: [[-58, -10], [76, -60]], hold: [null, hold("axe", 0.2, 1.1)], mood: "calm" }) }, { t: split + 0.3, p: pose({ lean: -0.18, head: -0.08, hands: [[-84, -80], [80, -74]], hold: [null, hold("axe", 0.45, 1.1)], mood: "shock" }), dur: 0.12, ease: "back" }]), { flip: true, z: 0.1 });
  return { cast: [z, h], things: [] };
};
const sharpAt = (t: number): Scene => {
  const s = Math.sin(t * 4), h = A(t, "hephaestus", HX - 0.1, keys(t, [{ t: 0, p: pose({ lean: 0.05, hands: [[-60, -20], [76, -60]], hold: [null, hold("axe", 0.2, 1.2)], mood: "worried" }) }, { t: cutSharp + 0.75, p: pose({ lean: 0.02, head: 0.05, hands: [[14, -36], [48, -58 + 1.5 * s]], front: 2, hold: [null, hold("axe", 1.57, 1.2)], mood: "calm" }), dur: 0.35 }, { t: feather + 0.35, p: pose({ lean: -0.04, head: 0.02, hands: [[14, -36], [48, -58]], front: 2, hold: [null, hold("axe", 1.57, 1.2)], mood: "worried" }), dur: 0.2 }]), { flip: true, still: 0.2 }), q = handOf(h, 1), k = KS("hephaestus") * 1.2, e: P2 = [q[0] - 118 * k, q[1] + 60 * k];
  const z = A(t, "zeus", G - 1.2, pose({ belly: 0.85, lean: 0.08, crouch: 18, head: 0.1, hands: [[-58, -10], [68, -150]], front: 1, mood: t > feather + 0.3 ? "grin" : "pain" }), { z: 0.9 }), u = between(t, cutSharp + 0.1, feather), d = Math.max(0, t - feather);
  const things: Card[] = d <= 0 ? [thing(e[0] + 0.28 * Math.sin(u * 9) * (1 - u), L(3.5, e[1] + 0.16, u), -0.15, 1, () => { ell(0, -18, 13, 34, "#ffffff", 4.5); line([[-8, -30], [0, -22], [8, -30]], "#b9b2a6", 2.5); line([[-9, -14], [0, -6], [9, -14]], "#b9b2a6", 2.5); line([[0, 36], [0, -40]], "#b9b2a6", 3); }, { rot: 0.5 * Math.cos(u * 9) * (1 - u) })] : [-1, 1].map((v) => thing(e[0] + v * (0.1 + (v > 0 ? 0.2 : 0.42) * (1 - Math.exp(-d * 2.4))) + v * 0.06 * Math.sin(d * 6), Math.max(0.08, e[1] + 0.16 - 0.5 * d), -0.15, 1, halfFeather(v), { rot: v * (0.3 + 0.9 * smooth(d)) + 0.2 * Math.sin(d * 5) }));
  if (d > 0 && d < 0.5) things.push(shine(e[0], e[1] + 0.05, -0.2, 0.7, 0.9 * (1 - d * 2), "255,250,220"));
  return { cast: [z, h], things };
};
// ---- 11. the blow ----
const KX = G - 0.62;
/** Zeus bends down and shows the spot; his finger is on his own head */
const offer = (t: number, o: Partial<Pose> = {}, who: CastName = "zeus"): Actor => { const a = A(t, who, KX, pose({ belly: 0.85, lean: 0.2, crouch: 54, head: 0.2, feet: [[-46, 0], [40, 0]], hands: [[-60, -6], [88, -50 + 4 * Math.sin(t * 7)]], mood: "grin", front: 0, ...o }), { still: 0.4 }), h = headAt(BIBLE[who].look, a.p); if (!o.hands) { const f = 4 * Math.sin(t * 13); a.p = arms(who, { ...a.p, hands: [[h[0] - 26, h[1] + 130 - 62 - f], a.p.hands[1]] }); } return a; };
const upP = (o: Partial<Pose> = {}) => pose({ lean: -0.1, crouch: 12, head: 0.1, feet: [[-46, 0], [44, 0]], hands: [[-84, -70], [70, -176]], front: 1, hold: [null, hold("axe", -0.45, 1.25)], mood: "strain", ...o });
const downP = (dy = 0, o: Partial<Pose> = {}) => pose({ lean: 0.24, crouch: 16, feet: [[-62, 0], [52, 0]], hands: [[56, -112 + dy], [78, -124 + dy]], front: 2, hold: [null, hold("axe", 1.2, 1.25)], mood: "roar", ...o });
/** the spot the blade meets: the crown of his head, and where the smith must stand for it */
const SPOT = ((): P2 => { const z = offer(0, { mood: "pain" }); z.p = { ...z.p, lean: 0.2, crouch: 54, head: 0.2 }; const h = headOf(z); return [h[0] + 0.08, h[1] + 0.3]; })();
const AIM = (() => { let dy = 0, x = 1; for (let i = 0; i < 12; i++) { const a: Actor = { who: "hephaestus", x, y: 0, z: 0, seed: 0, flip: true, p: arms("hephaestus", downP(dy)) }, e = tipOf(a, 1); x += SPOT[0] - e[0]; dy -= (SPOT[1] - e[1]) / KS("hephaestus"); } return { x, dy }; })();
const smithUp = (t: number, p: Pose): Actor => A(t, "hephaestus", AIM.x, p, { flip: true, z: 0.05, still: 0.25 });
const goodAt = (t: number): Scene => {
  const z = offer(t, { mood: t > raise + 0.35 ? "strain" : t < cutGood + 0.9 ? "grin" : "calm" }), dn = smooth(between(t, raise + 0.1, raise + 0.4));
  z.p = arms("zeus", { ...z.p, hands: [[L(z.p.hands[0][0], -70, dn), L(z.p.hands[0][1], -6, dn)], [L(z.p.hands[1][0], 60, dn), L(z.p.hands[1][1], 0, dn)]] });
  const h = smithUp(t, keys(t, [{ t: 0, p: pose({ lean: 0.02, hands: [[-58, -16], [78, -66]], hold: [null, hold("axe", 0.12, 1.25)], mood: "worried", sweat: (t * 0.8) % 1 }) }, { t: raise + 0.35, p: upP(), dur: 0.5 }, { t: blow - 0.1, p: upP({ lean: -0.24, hands: [[-90, -90], [46, -186]], hold: [null, hold("axe", -0.8, 1.25)] }), dur: 0.35 }, { t: blow, p: downP(AIM.dy), dur: 0.07, ease: "snap" }]));
  return { cast: [z, h], things: [] };
};
const birthAt = (t: number): Scene => {
  const d = t - blow, z = offer(t, { mood: d < 0.1 ? "shock" : "pain", hands: [[-70 - 10 * Math.sin(t * 20), -40], [60, -20]], lean: 0.2 + 0.03 * Math.sin(t * 40) * (d > 0.1 ? 1 : 0) }, "zeusCracked"), k = smooth(between(t, blow + 0.1, leap)) * (1 - 0.75 * smooth(between(t, land, land + 0.5))), off = smooth(between(t, blow + 0.25, blow + 0.6));
  const h = A(t, "hephaestus", AIM.x + 0.55 * off, keys(t, [{ t: 0, p: downP(AIM.dy) }, { t: blow + 0.45, p: pose({ lean: -0.3, crouch: 20, feet: [[-54, 0], [44, 0]], hands: [[-60, -60], [50, -140]], hold: [null, hold("axe", -0.5, 1.25)], mood: "shock" }), dur: 0.3, ease: "back" }]), { flip: true, z: 0.05, still: d < 0.1 ? 0 : 0.5 });
  const cast = [z, h], things = beam(SPOT[0], SPOT[1] - 0.08, 0.1, k, t);
  if (t > leap) { const u = between(t, leap, land), lx = G - 1.95; cast.push(A(t, "athena", L(SPOT[0], lx, u), keys(t, [{ t: 0, p: pose({ lean: 0, crouch: 0, feet: [[-20, 0], [26, -20]], hands: [[-70, -110], [60, -180]], hold: [hold("aspis", 0), hold("athenaSpear", 0.1)], mood: "roar" }) }, { t: land + 0.05, p: pose({ lean: 0.1, crouch: 46, feet: [[-54, 0], [50, 0]], hands: [[-70, -50], [72, -60]], hold: [hold("aspis", 0), hold("athenaSpear", 0.1)], mood: "angry" }), dur: 0.12 }]), { z: -0.15, flip: false, scale: L(0.1, 1, smooth(Math.min(1, u * 1.35))), y: (1 - u) * (SPOT[1] - 0.1) + 7.4 * u * (1 - u), shadow: u })); }
  return { cast, things };
};
// ---- 12. fully grown ----
const SP = (a = 0) => [hold("aspis", 0), hold("athenaSpear", a)] as Pose["hold"];
const grownAt = (t: number): Scene => {
  const r = t > scream, s = Math.sin(t * 30), a = A(t, "athena", G, keys(t, [{ t: 0, p: pose({ lean: 0.1, crouch: 46, feet: [[-54, 0], [50, 0]], head: 0.12, hands: [[-66, -50], [72, -60]], hold: SP(0.05), mood: "calm", blink: 1 }) }, { t: cutGrown + 0.85, p: pose({ lean: 0, crouch: 4, hands: [[-66, -46], [74, -66]], hold: SP(0), mood: "calm" }), dur: 0.6 }, { t: armor + 0.25, p: pose({ lean: -0.04, crouch: 4, head: -0.06, hands: [[-76, -56], [78, -72]], hold: SP(0), mood: "smug" }), dur: 0.25 }, { t: scream, p: pose({ lean: -0.1, crouch: 20, head: 0.02, hands: [[-80, -60], [74, -90]], hold: SP(0.2), mood: "angry" }), dur: 0.2 }, { t: scream + 0.16, p: pose({ lean: 0.02 + 0.015 * s, crouch: 8, head: -0.16, feet: [[-50, 0], [50, 0]], hands: [[-96, -96], [88, -176 + 3 * s]], hold: SP(0.12), mood: "roar" }), dur: 0.1, ease: "back" }])), m = mouthOf(a);
  const w = (i: number) => (r ? pose({ lean: -0.34 + 0.03 * s, crouch: 26, feet: [[-50, 0], [60, 0]], hands: [[-60, -140], [66, -142]], front: 2, mood: i ? "pain" : "shock", belly: 0.45 }) : pose({ lean: -0.06, head: -0.04, hands: [[-62, -50], [62, -54]], mood: "shock", belly: 0.45 }));
  return { cast: [A(t, "zeusCracked", G - 1.55, w(0), { z: 2.0, flip: false }), A(t, "hephaestus", G + 1.6, w(1), { z: 2.0, flip: true }), a], things: r ? [0, 1, 2].map((i) => { const u = ((t - scream) * 1.7 + i / 3) % 1; return thing(m[0], m[1], 0.5, 6.2, () => { const g = ctx(); g.beginPath(); g.arc(0, 0, 30 + 260 * u, 0, 7); g.lineWidth = 16 * (1 - u) + 2; g.strokeStyle = `rgba(255,236,170,${0.65 * (1 - u)})`; g.stroke(); }, { mode: "add", max: 384 }); }) : [] };
};
const amphora = (c: string) => () => { shape([[-12, -46], [12, -46], [10, -32], [30, -8], [24, 28], [10, 46], [-10, 46], [-24, 28], [-30, -8], [-10, -32]], c, { w: 5.5 }); line([[-25, -6], [25, -6]], "#3a2a2e", 6, false); line([[-22, 14], [22, 14]], "#3a2a2e", 4, false); };
const earthAt = (t: number): Scene => {
  const d = t - cutEarth, s = Math.sin(t * 34), pot = (i: number, x: number, z: number): Card => { const f = smooth(between(d, 0.25 + 0.14 * i, 0.75 + 0.14 * i)), sd = i % 2 ? 1 : -1; return thing(x + sd * 0.45 * f + 0.03 * s * (1 - f), L(0.47, 0.3, f), z, 1.6, amphora(i % 2 ? "#d98a4a" : "#b85a3c"), { rot: sd * 1.5 * f + 0.1 * s * (1 - f) }); };
  const wob = (i: number) => pose({ belly: 0.45, lean: 0.22 * Math.sin(t * 8 + i * 2), crouch: 24, feet: [[-54, 0], [54, 0]], hands: [[-100, -96 + 20 * Math.sin(t * 9 + i)], [100, -96 - 20 * Math.sin(t * 9 + i)]], mood: "shock" });
  return { cast: [A(t, "zeusCracked", H - 1.1 + 0.06 * s, wob(0), { z: 0.1 }), A(t, "hephaestus", H + 1.1 - 0.06 * s, wob(1), { z: 0.1, flip: true })], things: [pot(0, H - 2.15, 1.0), pot(1, H + 2.2, 1.0), pot(2, H - 1.75, 2.1), pot(3, H + 1.8, 2.1), ...Array.from({ length: 12 }, (_, i) => { const a = 0.1 + 0.11 * i, v = d - a, y = 5.4 - 4.9 * v * v; return v < 0 || y < 0.1 ? null : thing(H + (rnd(i, 1) - 0.5) * 4.6, y, -0.3 + 2.4 * rnd(i, 2), 0.9, scaled(0.4 + 0.5 * rnd(i, 3), () => shape([[-26, -14], [4, -26], [28, -4], [14, 22], [-20, 18]], "#e6ddcd", { sm: false, w: 5 })), { rot: v * 5 + i }); }).filter((c): c is Card => !!c)] };
};
const wave = (t: number, x: number, z: number, y: number, c: string, i: number): Card => thing(x, y, z, 9, () => { const top: P2[] = Array.from({ length: 19 }, (_, k): P2 => { const u = -430 + k * 48; return [u, -34 * Math.abs(Math.sin(u * 0.011 + t * (3.2 + 0.5 * i) * (i % 2 ? 1 : -1) + i)) - 24 * Math.sin(u * 0.006 + t * 2.4 + i)]; }); shape([...top, [440, 420], [-440, 420]], c, { sm: false, w: 6, sh: 0 }); line(top.map((p): P2 => [p[0], p[1] + 9]), "#e8f8ff", 9); }, { mode: "hard", max: 1280 });
const seaAt = (t: number): Scene => {
  const s = Math.sin(t * 5.2), u = (t - cutSea) / 0.95, p = A(t, "poseidon", N - 0.1 + 0.2 * Math.sin(t * 3), pose({ lean: 0.16 * s, hands: [[-94, -130 + 14 * s], [78, -96]], hold: [null, hold("trident", 0.16 * s)], mood: "shock" }), { y: -0.62 + 0.22 * s, z: 0.6, shadow: 0 });
  return { cast: [p], things: [wave(t, N, 1.6, 0.75, "#3f7fb8", 0), wave(t, N, 0.3, 0.18, "#4f95cf", 1), wave(t, N, -0.5, -0.1, "#62aadf", 2), ...[0, 1].map((i) => { const v = (u + i * 0.5) % 1, side = i ? 1 : -1; return thing(N + side * (0.75 + 0.9 * v), 0.3 + 5.6 * v * (1 - v), -0.1, 2.2, scaled(0.5, () => drawCritter(ctx(), 1, { kind: "fish", step: t * 2, blink: 0, act: 0.5 }), 0), { rot: side * (-0.9 + 1.9 * v), flip: !i }); })] };
};
const sunAt = (t: number): Scene => {
  const u = between(t, cutSun - 0.3, halt), e = 1 - (1 - u) ** 2, on = t > halt, lean = on ? 0.16 * backE(between(t, halt, halt + 0.3)) : -0.1, x = L(N - 2.4, N + 0.1, e) + (on ? 0.05 * Math.sin((t - halt) * 18) * Math.exp(-(t - halt) * 4) : 0), y = 3.15 + 0.4 * Math.sin(Math.PI * 0.5 * e) - 0.12 * smooth(between(t, halt + 0.3, halt + 0.8)), k = 1 + 0.14 * backE(between(t, halt, halt + 0.25));
  return { cast: [], things: [shine(x, y, 3.2, 3.6, 0.6, "255,200,110"), thing(x, y, 3, 5.2, scaled(k, () => {
    for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283 + (on ? 0.1 * Math.sin(t * 3) : t * 1.6), r = 182 + 12 * Math.sin(t * 8 + i * 2); shape([[118 * Math.cos(a - 0.17), 118 * Math.sin(a - 0.17)], [r * Math.cos(a), r * Math.sin(a)], [118 * Math.cos(a + 0.17), 118 * Math.sin(a + 0.17)]], i % 2 ? "#ffb52e" : "#ffd45e", { sm: false, w: 6, sh: 0 }); }
    dot(0, 0, 122, "#ffdf6e", 8); for (const s of [-1, 1]) { ell(s * 74, 34, 18, 11, "rgba(240,120,60,.5)"); if (on) { const b = (t - halt) % 1.5 > 1.3; if (b) line([[s * 42 - 20, -12], [s * 42, -6], [s * 42 + 20, -12]], INK, 9); else { dot(s * 42, -14, 27, "#fff", 6); dot(s * 42 + 2, -2, 9, INK); } line([[s * 42 - 22, -60 - 4 * s], [s * 42 + 22, -60 + 4 * s]], "#b5791e", 11); } else { ell(s * 42, -10, 9, 13, INK); line([[s * 42 - 18, -38], [s * 42 + 18, -38]], "#b5791e", 10); } }
    if (on) ell(0, 52, 17, 23, "#7a2a1a", 6); else line([[-28, 40], [0, 54], [28, 40]], INK, 8);
  }), { mode: "hard", rot: lean }), wave(t * 0.4, N, 1.2, -0.05, "#4f86bd", 1)] };
};
const athAt = (t: number): Scene => {
  const s = Math.sin(t * 2.4), a = A(t, "athena", G, keys(t, [{ t: 0, p: pose({ lean: -0.03, head: -0.05 + 0.03 * s, feet: [[-34, 0], [34, 0]], hands: [[-70, -44], [72, -74]], hold: SP(0), mood: "calm" }) }, { t: T("wisdom") + 0.1, p: pose({ lean: -0.02, head: 0.06, hands: [[-64, -56], [72, -74]], hold: SP(0), mood: "smug" }), dur: 0.3 }, { t: war - 0.06, p: pose({ lean: -0.26, crouch: 22, feet: [[-58, 0], [46, 0]], hands: [[-50, -70], [-34, -56]], hold: SP(1.4), front: 1, mood: "angry" }), dur: 0.28 }, { t: war + 0.1, p: pose({ lean: 0.3, crouch: 24, feet: [[-72, 0], [58, 0]], hands: [[-60, -60], [112, -66]], hold: SP(1.5), mood: "roar" }), dur: 0.08, ease: "snap" }]));
  return { cast: [a], things: [shine(G, 1.9, 1.2, 2.6, 0.38 + 0.06 * s), ...petals(t, G, 8)] };
};
// ---- 13. who gives a baby armor? ----
const babyArmor = (t: number) => () => { at(0, 26, 1.15, bundle(0, "shock", t)); at(-2, -18 + 3 * Math.sin(t * 7), 0.94, helmet); };
const whoAt = (t: number): Scene => {
  const g = (i: number): Pose => keys(t, [{ t: 0, p: calmP({ belly: 0.45, head: -0.03, hands: [[-56, -20], [30, -98]], mood: "calm", look: i ? 1 : 1 }) }, { t: noIdea + 0.08 * i, p: pose({ ...POSE.shrug, belly: 0.45, mood: "worried", head: (i ? -1 : 1) * 0.1 }), dur: 0.2, ease: "back" }]), z = A(t, "zeusCracked", G - 0.95, g(0)), h = A(t, "hephaestus", G + 0.98, g(1), { flip: true });
  return { cast: [z, h], things: thought(G, 3.45, 0.3, backE(between(t, baby - 0.15, baby + 0.2)), t, G - 0.5, 2.15, babyArmor(t), 92, 96) };
};
const motherAt = (t: number): Scene => {
  const up = t > lift - 0.2 && t < dark + 0.35, x = SET.anvil - 0.92, s = Math.sin(t * 5);
  const sw = HITS.map((a): PoseKey[] => [{ t: a - 0.16, p: pose({ belly: 1, lean: -0.14, hands: [[-44, -40], [14, -182]], hold: [null, hold("sledge", -0.5)], mood: "strain" }), dur: 0.22 }, { t: a, p: pose({ belly: 1, lean: 0.16, crouch: 12, hands: [[-54, -40], [86, -62]], hold: [null, hold("sledge", 1.35)], mood: "calm" }), dur: 0.07, ease: "snap" }]).flat();
  const k: PoseKey[] = [{ t: 0, p: pose({ belly: 1, hands: [[-44, -40], [14, -182]], hold: [null, hold("sledge", -0.5)], mood: "strain" }) }, ...sw.slice(0, 6), { t: lift + 0.25, p: pose({ belly: 1, lean: -0.03, head: -0.08 + 0.05 * s, hands: [[-54, -30], [74, -150 + 3 * s]], mood: "grin" }), dur: 0.3, ease: "back" }, { t: dark + 0.35, p: pose({ belly: 1, hands: [[-44, -40], [14, -150]], hold: [null, hold("sledge", -0.4)], mood: "calm" }), dur: 0.3 }, ...sw.slice(6)];
  const m = A(t, "metis", x, keys(t, k), { z: 0.45, still: 0.4 }), h = handOf(m, 1), held = up && t > lift + 0.02;
  return { cast: [m], things: [held ? thing(h[0] + 0.12, h[1] + 0.3, 0.3, 1.4, scaled(0.68, helmet), { rot: 0.14 * s }) : thing(SET.anvil + 0.04, 0.98, 0.5, 1.2, scaled(0.5, helmet)), ...(held ? [shine(h[0] + 0.1, h[1] + 0.3, 0.7, 0.9, 0.55)] : []),
    thing(B - 1.28, 0.5, 1.5, 1.8, () => { ell(0, 0, 40, 43, "#ffcf45", 6); ell(0, 0, 30, 33, "#3f66b5", 4); dot(0, 0, 9, "#ffcf45", 4); }, { rot: 0.1 })] };
};
// ---- 14. how it ends for everyone ----
const gladAt = (t: number): Scene => {
  const s = Math.sin(t * 7), z = A(t, "zeusBandaged", H, keys(t, [{ t: 0, p: sit({ belly: 0.45, hands: [[-84, -22], [84, -22]], mood: "calm" }) }, { t: glad + 0.12, p: sit({ belly: 0.45, lean: -0.04 + 0.02 * s, hands: [[-88, -170 + 8 * s], [92, -172 - 8 * s]], mood: "grin" }), dur: 0.16, ease: "back" }, { t: daughter + 0.3, p: sit({ belly: 0.45, lean: 0.05, hands: [[-84, -22], [112, -110]], mood: "grin" }), dur: 0.25 }, { t: seat + 0.3, p: sit({ belly: 0.45, lean: -0.06, hands: [[-84, -22 + 5 * Math.abs(s)], [84, -22 + 5 * Math.abs(s)]], mood: "smug" }), dur: 0.25 }, { t: son + 0.35, p: sit({ belly: 0.45, head: -0.2, lean: -0.1, hands: [[-84, -22], [84, -22]], mood: "worried" }), dur: 0.2 }, { t: never + 0.25, p: sit({ belly: 0.45, lean: -0.04, hands: [[-60, -60], [88, -60 + 6 * s]], mood: "grin" }), dur: 0.2, ease: "back" }]), { z: 0.25 });
  const a = A(t, "athena", H + 1.34, pose({ lean: -0.02, head: t > son && t < never + 0.3 ? -0.16 : 0.03, hands: [[-62, -44], [72, -74]], hold: SP(0), mood: t > glad && t < seat ? "grin" : "calm" }), { z: 0.1, flip: true }), pop = t > never ? 0 : backE(between(t, son, son + 0.3));
  return { cast: [z, a], things: pop > 0.02 ? [visionCard(t, H - 0.5, 3.7 + 0.05 * Math.sin(t * 3), 0.0, 0.62 * pop, () => boyDraw(0), "#9fd0ff")] : [] };
};
const fiveAt = (t: number): Scene => {
  const on = t > lost, d = t - lost, c = A(t, "cronus", P + 0.95 + 0.25 * smooth(between(d, 0, 0.3)), keys(t, [{ t: 0, p: pose({ lean: 0.04, hands: [[-80, -30], [70, -60]], hold: [null, hold("sickle", 0.2)], mood: "angry" }) }, { t: lost + 0.08, p: pose({ ...POSE.hit, hold: [null, null], mood: "shock" }), dur: 0.07, ease: "snap" }, { t: lost + 0.55, p: pose({ ...POSE.sitDown, crouch: 92, mood: "dazed" }), dur: 0.3 }]), { z: 0.5, flip: true });
  const hop = (i: number) => 0.14 * Math.abs(Math.sin(t * (on ? 11 : 6) + i * 1.3)), things = [0, 1, 2, 3, 4].map((i) => thing(P + [-2.0, -1.52, -1.04, -0.56, -0.08][i], 0.38 + hop(i), 0.1 * (i % 2), 1.3, scaled(0.78, bundle(i, on ? "grin" : "calm", t)), { rot: 0.1 * Math.sin(t * 7 + i) }));
  if (on) { const v = Math.min(d, 0.9); things.push(thing(P + 0.7 - 0.3 * v, Math.max(0.12, 1.5 + 2.2 * v - 4.9 * v * v), -0.2, 2, scaled(1.0, () => PROPS.sickle.draw()), { rot: -6 * v })); if (d < 0.22) things.push(thing(P + 0.95, 3.4, 0.2, 7, () => { const z: P2[] = [[30, -330], [-30, -190], [20, -180], [-34, -40], [14, -40], [-10, 110], [60, -80], [14, -74], [66, -210], [22, -214], [80, -330]]; shape(z, "#fff0a0", { sm: false, w: 9, sh: 0 }); }, { mode: "hard" }), shine(P + 0.95, 3, 0.25, 3, 0.8 * (1 - d * 4))); }
  return { cast: [c], things };
};
const oneAt = (t: number): Scene => { const z = A(t, "zeusBandaged", H, keys(t, [{ t: 0, p: sit({ belly: 0.45, hands: [[-84, -22], [50, -30]], mood: "calm" }) }, { t: T("one wife") + 0.15, p: sit({ belly: 0.45, lean: 0.02, hands: [[-84, -22], [76, -164 + talk(t, 0.3)]], mood: "smug" }), dur: 0.2, ease: "back" }, { t: ouch - 0.1, p: sit({ belly: 0.45, head: 0.08, hands: [[-84, -22], [58, -192]], mood: "grin" }), dur: 0.35 }, { t: ouch + 0.2, p: sit({ belly: 0.45, lean: -0.12, head: -0.1, hands: [[-90, -50], [88, -130]], mood: "pain" }), dur: 0.08, ease: "snap" }, { t: ouch + 1.0, p: sit({ belly: 0.45, hands: [[-84, -22], [84, -22]], mood: "calm" }), dur: 0.35 }]), { z: 0.25 }); return { cast: [z], things: [] }; };
const TAPS = [tap1, tap2, tap3];
const stillAt = (t: number): Scene => {
  let b = 0.45; for (const a of TAPS) { const d = t - a; if (d >= 0) b += 0.34 * Math.cos(d * 22) * Math.exp(-d * 8); }
  const z = A(t, "zeusBandaged", H, keys(t, [{ t: 0, p: sit({ belly: b, lean: -0.08, hands: [[-84, -22], [84, -22]], mood: "calm" }) }, { t: tap1 + 0.1, p: sit({ belly: b, lean: -0.06, hands: [[-84, -22], [84, -22]], mood: "shock" }), dur: 0.08, ease: "back" }, { t: tap2 + 0.1, p: sit({ belly: b, lean: 0.04, head: 0.3, hands: [[-92, -50], [92, -54]], mood: "worried" }), dur: 0.22 }, { t: tap3 + 0.75, p: sit({ belly: b, lean: -0.03, head: 0, hands: [[-92, -60], [92, -64]], mood: "worried", look: 0 }), dur: 0.25 }]), { z: 0.25 }), k = backE(between(t, still, still + 0.35)) * (1 - smooth(between(t, shut, shut + 0.2)));
  return { cast: [z], things: port(z, k, 0.46, pose({ belly: 0, head: 0.06 * Math.sin(t * 5), hands: [[-50, -40], [72, -168 + 22 * Math.sin(t * 11)]], mood: "grin" }), t) };
};
// ---- the opening ----
const openAtScene = (u: number): Scene => {
  const z = offer(u, { mood: "grin", blink: u > 1.5 && u < 1.64 ? 1 : 0 }), k = smooth(between(u, 0, 1.5)), s = Math.sin(u * 15);
  const h = smithUp(u, upP({ lean: L(-0.02, -0.18, k), hands: [[-84, L(-50, -84, k)], [L(84, 62, k), L(-150, -184, k)]], hold: [null, hold("axe", L(0.1, -0.5, k) + 0.02 * s, 1.3)], mood: u < 1.1 ? "worried" : "strain", sweat: (u * 0.9) % 1 }));
  return { cast: [z, h], things: [] };
};

const sceneOf = (t: number): Scene => {
  if (t >= OXT) return openAtScene(t - OXT);
  const S0: [number, (t: number) => Scene][] = [[cutWise, wedAt], [cutPot, wiseAt], [cutSmart, potAt], [cutProph, smartAt], [cutSame, prophAt], [cutLearn, sameAt], [cutWife, learnAt], [cutSweet, wifeAt], [cutNow, sweetAt], [cutProb, nowAt], [cutPreg, probAt], [cutAche, pregAt], [cutBad, acheAt], [cutSmith, badAt], [cutSharp, smithAt], [cutGood, sharpAt], [blow, goodAt],
    [cutGrown, birthAt], [cutEarth, grownAt], [cutSea, earthAt], [cutSun, seaAt], [cutAth, sunAt], [cutWho, athAt], [cutMother, whoAt], [cutGlad, motherAt], [cutFive, gladAt], [cutOne, fiveAt], [cutStill, oneAt]];
  for (const [end, fn] of S0) if (t < end) return fn(t);
  return stillAt(t);
};
let memoT = NaN, memo: Scene = { cast: [], things: [] };
/** the scene of second t; the cards are copied, because the card engine crops them */
const scene = (t: number) => { if (t !== memoT) { memoT = t; memo = sceneOf(t); } return memo; };
export const castAt = (t: number): Actor[] => (thumbOn ? THUMB.scene().cast : scene(t).cast);
export const thingsAt = (t: number): Card[] => (thumbOn ? THUMB.scene().things : scene(t).things).map((c) => ({ ...c }));

// ---------------- effects ----------------
export const burstsAt = (t0: number): Burst[] => {
  const out: Burst[] = [], add = (kind: Burst["kind"], at0: number, life: number, x: number, y: number, z: number, r: number, o: Partial<Burst> = {}) => { if (t0 >= at0 && t0 < at0 + life) out.push({ kind, x, y, z, r, t: (t0 - at0) / life, seed: Math.round(at0 * 100), ...o }); };
  if (t0 >= OXT || thumbOn) return out;
  add("ring", orrery, 0.45, G, 3.15, 0.3, 2.0, { col: "170,210,255" }); add("sparks", orrery, 0.45, G, 3.15, 0.2, 1.7, { n: 18 });
  add("ring", heave, 0.4, P + 0.5, 2.0, 0.1, 1.8, { col: "190,255,150" }); for (let i = 0; i < 6; i++) add("dust", heave + 0.13 * i + 0.62, 0.4, P + (i === 5 ? 0.55 : LAND[i]), 0.05, -0.5, i === 5 ? 0.9 : 0.5);
  add("hit", smart, 0.2, G + 0.3, 1.2, -0.2, 0.5); add("sparks", smart, 0.4, G + 0.5, 1.5, -0.2, 1.1, { n: 14 });
  add("ring", vision, 0.5, G, 3.5, 0.5, 2.4, { col: "160,185,255" }); add("ring", strong, 0.4, G, 3.5, 0.5, 2.2, { col: "255,226,130" }); add("ring", take, 0.5, G, 3.5, 0.4, 2.6, { col: "255,120,110" });
  for (const b of BITES) add("ring", b, 0.3, P + 0.45, 2.25, 0.1, 0.9, { col: "255,210,170" });
  add("ring", idea, 0.4, G + 0.1, 2.3, 0.1, 1.1, { col: "255,235,180" }); add("ring", notice + 0.02, 0.35, G + 0.8, 1.7, 0.1, 1.1, { col: "255,240,200" });
  add("ring", full, 0.45, ZX, 1.1, -0.1, 1.9, { col: "255,235,190" }); add("hit", full, 0.2, ZX + 0.2, 1.6, -0.2, 0.6); add("dust", full + 0.52, 0.35, MX - 0.2, 0.05, -0.2, 0.4);
  add("ring", inside, 0.4, H, 0.75, 0.1, 1.3, { col: "255,220,130" }); add("ring", kick, 0.35, H, 0.7, 0.1, 1.0, { col: "255,220,170" });
  add("ring", preg, 0.45, B + 0.2, 0.85, 0.1, 1.6, { col: "255,220,190" }); add("sparks", preg, 0.45, B + 0.2, 0.85, 0.05, 1.3, { n: 16 });
  add("hit", ache, 0.22, H, 1.75, 0.05, 0.7); add("ring", ache, 0.45, H, 1.7, 0.1, 2.0, { col: "255,160,110" });
  add("dust", send + 0.5, 0.4, G + 1.2, 0.05, 0.1, 0.7); add("ring", split + 0.28, 0.35, G + 1.25, 1.6, 0.0, 1.1, { col: "255,240,200" });
  add("sparks", feather, 0.35, G + 0.15, 1.35, -0.2, 0.8, { n: 12 });
  add("hit", blow, 0.24, SPOT[0], SPOT[1], -0.3, 0.95); add("ring", blow, 0.6, SPOT[0], SPOT[1], -0.3, 3.4, { col: "255,236,160" }); add("sparks", blow, 0.6, SPOT[0], SPOT[1], -0.35, 2.6, { n: 34 }); add("ring", blow + 0.3, 0.5, SPOT[0], SPOT[1], -0.3, 2.6, { col: "255,226,130" });
  add("ring", leap, 0.5, SPOT[0], SPOT[1], -0.3, 2.6, { col: "255,236,160" }); add("sparks", leap, 0.6, SPOT[0], SPOT[1] + 0.3, -0.35, 2.4, { n: 26 }); add("dust", land, 0.5, G - 1.95, 0.05, 0.1, 0.9); add("ring", land, 0.45, G - 1.95, 0.3, -0.3, 1.8, { col: "255,226,150" });
  add("sparks", armor + 0.1, 0.5, G, 1.1, -0.2, 1.4, { n: 16 }); add("ring", armor + 0.1, 0.5, G, 1.1, -0.2, 1.6, { col: "255,226,130" }); add("dust", scream + 0.1, 0.5, G, 0.05, 0.3, 1.0);
  for (let i = 0; i < 5; i++) { add("dust", cutEarth + 0.15 + 0.3 * i, 0.5, H - 1.8 + 0.9 * i, 0.05, 0.3, 0.7); add("stones", cutEarth + 0.1 + 0.3 * i, 0.6, H + 1.6 - 0.8 * i, 0.2, -0.3, 1.0, { n: 8 }); }
  add("ring", halt, 0.5, N + 0.1, 3.5, 2.6, 3.0, { col: "255,226,150" });
  add("speed", war + 0.02, 0.3, G + 0.5, 1.25, -0.2, 1.1); add("ring", war + 0.1, 0.45, G + 1.35, 1.25, -0.2, 1.6, { col: "255,236,170" }); add("sparks", war + 0.1, 0.5, G + 1.35, 1.25, -0.25, 1.5, { n: 22 }); add("dust", war + 0.08, 0.45, G - 0.3, 0.05, 0.3, 0.7);
  add("ring", baby, 0.4, G, 3.45, 0.2, 1.5, { col: "255,240,200" });
  for (const h of HITS) { add("sparks", h, 0.45, SET.anvil + 0.02, 1.0, 0.2, 1.7, { n: 24 }); add("ring", h, 0.4, SET.anvil, 1.0, 0.3, 1.3, { col: "255,210,130" }); }
  add("ring", glad, 0.4, H, 1.5, 0.1, 1.7, { col: "255,235,170" }); add("hit", never, 0.2, H - 0.5, 3.7, -0.1, 0.8); add("ring", never, 0.45, H - 0.5, 3.7, -0.1, 1.5, { col: "200,230,255" }); add("sparks", never, 0.4, H - 0.5, 3.7, -0.1, 1.4, { n: 18 });
  add("hit", lost, 0.24, P + 0.8, 1.9, -0.1, 1.2); add("ring", lost, 0.5, P + 0.8, 1.6, -0.1, 3.0, { col: "255,236,160" }); add("dust", lost + 0.5, 0.6, P + 1.15, 0.05, 0.7, 1.1);
  if (t0 > lost + 0.6 && t0 < cutOne) out.push({ kind: "stars", x: P + 1.3, y: 2.3, z: 0.2, r: 0.5, t: t0, seed: 4 });
  add("hit", ouch + 0.18, 0.18, H + 0.15, 1.85, 0.0, 0.4); add("ring", still, 0.4, H, 0.75, 0.1, 1.3, { col: "255,220,130" });
  for (const a of TAPS) { add("ring", a, 0.35, H, 0.72, 0.1, 1.0, { col: "255,220,150" }); add("sparks", a, 0.3, H, 0.72, 0.05, 0.8, { n: 10 }); }
  return out;
};

// ---------------- light on the cast ----------------
export const cardLight = (a: { x?: number; flash?: number }, t: number): CardLight => {
  const name = lightAt(t), f = flashAt(t), x = a.x ?? 0;
  if (name === "day") return { amb: [1.04, 1.0, 0.95], rim: [1.3, 1.05, 0.6], rimDir: [0.7, 0.7], rimW: 9, flash: a.flash };
  if (name === "golden") { const c = t >= blow && t < cutEarth ? (t < cutGrown ? 0.6 * smooth(between(t, blow, leap)) : 0.18) : 0, key = c ? { key: { at: [SPOT[0], SPOT[1] + 0.3, 0] as V3, col: [0.9 * c, 0.66 * c, 0.24 * c] as V3, r: 3.2 } } : {}; return { amb: [1.02, 0.9, 0.82], rim: [2.1, 1.15, 0.45], rimDir: [0.6, 0.7], rimW: 12, flash: a.flash, ...key }; }
  if (name === "storm") return { amb: [0.92 + 0.6 * f, 0.96 + 0.6 * f, 1.1 + 0.6 * f], rim: [0.9 + f, 1.2 + f, 1.9 + f], rimDir: [-0.5, 0.8], rimW: 11, flash: a.flash };
  const n = Math.sin(t * 13) * 0.5 + Math.sin(t * 29) * 0.3, q = FIRES[4]; let sp = 0; for (const h of HITS) { const d = t - h; if (d >= 0 && d < 0.4) sp = Math.max(sp, 1 - d * 2.5); }
  return { amb: [0.98, 0.8, 0.8], rim: [2.1, 0.95, 0.5], rimDir: [q.x > x ? 0.7 : -0.7, 0.5], rimW: 11, key: { at: [L(q.x, SET.anvil, sp), 1.0, 0], col: [0.5 + 0.07 * n + 0.5 * sp, 0.26 + 0.03 * n + 0.34 * sp, 0.07 + 0.1 * sp], r: 2.8 }, flash: a.flash };
};

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = { x: number; y: number; d: number; z?: number; px?: number; py?: number; fov?: number; roll?: number };
/** look at (x, y, z) from d metres; px, py move the lens sideways and up for a slanted view */
const S = (o: Shot): Cam => ({ look: [o.x, o.y, o.z ?? 0], pos: [o.x + (o.px ?? 0), Math.max(0.35, o.y + (o.py ?? 0)), (o.z ?? 0) - o.d], fov: o.fov ?? 42, roll: o.roll ?? 0 });
type CamKey = { t: number; d: number; s: (t: number) => Cam };
const mixCam = (a: Cam, b: Cam, u: number): Cam => ({ pos: a.pos.map((v, i) => L(v, b.pos[i], u)) as V3, look: a.look.map((v, i) => L(v, b.look[i], u)) as V3, fov: L(a.fov, b.fov, u), roll: L(a.roll, b.roll, u) });
const drift = (t: number, a: number, rate: number) => Math.exp(-rate * Math.max(0, t - a)); // every hold creeps in
const hold2 = (a: number, x: number, y: number, d: number, px: number, py: number, roll: number, rate = 0.06) => (t: number) => S({ x, y, d: d * drift(t, a, rate), px, py, roll });
const cut = (t: number, x: number, y: number, d: number, px: number, py: number, roll: number, rate = 0.06): CamKey => ({ t, d: 0, s: hold2(t, x, y, d, px, py, roll, rate) });
const go = (t: number, dur: number, x: number, y: number, d: number, px: number, py: number, roll: number, rate = 0.06): CamKey => ({ t, d: dur, s: hold2(t + dur * 0.7, x, y, d, px, py, roll, rate) });
/** t = the move starts, d = its length; a key with d 0 is a cut */
const CAM: CamKey[] = [
  cut(0, G - 0.1, 1.5, 8.2, 0.9, 0.1, 0.03, 0.05),
  cut(cutWise, G - 0.08, 1.45, 8.3, -0.8, 0, -0.03), go(orrery - 0.15, 0.8, G, 2.1, 9.6, 0.6, -0.5, 0.03, 0.04),
  cut(cutPot, P - 0.15, 1.75, 10.2, 0.9, 0, 0.03, 0.04), go(heave - 0.15, 0.35, P - 0.45, 1.75, 11.0, -0.6, -0.1, -0.04, 0.03), go(hers - 0.15, 0.6, P - 0.98, 1.4, 7.9, 0.4, 0, 0.03, 0.06),
  cut(cutSmart, G, 1.4, 7.6, -0.8, 0.1, -0.03, 0.05), go(smart + 0.4, 0.8, G + 0.15, 1.45, 6.8, 0.6, 0, 0.03),
  cut(cutProph, G, 1.7, 8.2, 0.9, -0.2, 0.03, 0.05), go(vision - 0.1, 0.7, G, 2.6, 10.2, -0.6, -0.8, -0.03, 0.035), go(boy - 0.1, 0.7, G, 2.7, 9.6, 0.7, -0.8, 0.03, 0.04), go(take - 0.05, 0.25, G - 0.1, 2.55, 9.4, 0.3, -0.7, 0.05, 0.05),
  cut(cutSame, P - 0.35, 1.75, 10.8, -0.9, 0, 0.03, 0.05), go(eat - 0.4, 0.5, P + 0.05, 1.85, 9.4, 0.6, -0.3, -0.03, 0.04),
  cut(cutLearn, G + 0.25, 2.2, 8.4, 0.8, -0.3, 0.03, 0.05), cut(cutWife, G, 1.45, 7.8, -0.8, 0, -0.03, 0.09),
  cut(cutSweet, G - 0.05, 1.6, 8.2, 0.8, 0, 0.03, 0.05), go(gulp - 0.35, 0.35, G - 0.15, 1.6, 7.6, -0.4, 0, -0.04, 0.03), go(full + 0.55, 0.8, G - 0.45, 1.3, 6.6, 0.4, 0, 0.02, 0.05),
  cut(cutNow, H, 1.75, 7.6, -0.9, -0.1, 0.03, 0.05), go(inside - 0.3, 0.7, H, 1.3, 5.6, 0.5, 0, -0.03, 0.06),
  cut(cutProb, H, 1.35, 6.0, 0.6, 0.1, 0.03, 0.09), cut(cutPreg, B + 0.1, 1.3, 6.4, -0.7, 0, -0.03, 0.08),
  cut(cutAche, H, 1.65, 7.2, 0.9, 0, 0.03, 0.06), go(ache - 0.03, 0.2, H, 1.6, 6.4, -0.3, 0, -0.05, 0.08),
  cut(cutBad, G, 1.5, 8.0, -0.9, 0, 0.03, 0.05), go(send - 0.1, 0.5, G + 0.4, 1.5, 8.5, 0.6, 0, -0.03, 0.04),
  cut(cutSmith, G + 0.15, 1.5, 9.0, 0.9, 0, 0.03, 0.04), go(split - 0.3, 0.7, G + 0.05, 1.5, 8.2, -0.7, 0.1, -0.03, 0.04),
  cut(cutSharp, G - 0.02, 1.65, 8.4, 0.7, 0, 0.03, 0.05), go(feather - 0.5, 0.7, G - 0.12, 1.55, 8.2, -0.4, 0, -0.02, 0.05),
  cut(cutGood, G - 0.1, 1.35, 7.0, -0.8, 0.2, -0.03, 0.06), go(raise - 0.1, 0.7, G + 0.15, 1.8, 9.2, 0.5, -0.4, 0.03, 0.04), go(blow + 0.12, 0.7, G - 0.25, 2.3, 10.8, -0.4, -0.9, -0.03, 0.02), go(leap, 0.5, G - 0.6, 2.2, 11.6, 0.4, -0.9, 0.04, 0.03),
  cut(cutGrown, G, 1.25, 7.0, 0.9, -0.5, 0.03, 0.05), go(armor - 0.1, 0.5, G, 1.5, 6.2, -0.6, -0.6, -0.03, 0.05), go(scream - 0.05, 0.25, G, 1.75, 8.4, 0.2, -1.0, 0.05, 0.04),
  cut(cutEarth, H, 2.0, 11.6, 0.9, -0.5, 0.06, 0.05), cut(cutSea, N, 1.35, 9.4, -0.8, 0.3, -0.06, 0.05), cut(cutSun, N, 2.5, 10.6, 0.8, -0.8, 0.03, 0.03), go(halt, 0.5, N - 0.18, 2.75, 9.7, -0.3, -1.0, -0.02, 0.07),
  cut(cutAth, G, 1.15, 7.4, -0.9, -0.55, 0.03, 0.05), go(T("the goddess") - 0.1, 0.9, G + 0.05, 1.45, 6.4, 0.9, -0.8, -0.03, 0.04), go(war - 0.1, 0.25, G + 0.35, 1.5, 7.9, 0.2, -0.7, 0.05, 0.04),
  cut(cutWho, G, 1.9, 9.0, 0.8, -0.3, 0.03, 0.05), cut(cutMother, B + 0.1, 1.35, 7.0, -0.8, 0.2, 0.03, 0.05), go(lift - 0.2, 0.8, B - 0.1, 1.5, 6.2, 0.6, 0, -0.03, 0.04), go(dark - 0.1, 1.4, B + 0.1, 1.45, 8.6, -0.5, 0.2, 0.02, 0.02),
  cut(cutGlad, H + 0.55, 1.65, 7.9, -0.9, 0, 0.03, 0.05), go(daughter - 0.2, 0.7, H + 0.55, 1.65, 7.9, 0.6, 0, -0.03, 0.04), go(son - 0.5, 0.6, H + 0.3, 2.3, 9.4, -0.5, -0.5, 0.03, 0.05),
  cut(cutFive, P - 0.45, 1.7, 10.6, 0.9, 0, 0.03, 0.05), go(lost - 0.03, 0.2, P, 1.9, 10.8, -0.4, -0.3, -0.05, 0.05), cut(cutOne, H, 1.6, 7.0, -0.8, 0, -0.03, 0.05),
  cut(cutStill, H, 1.75, 7.4, 0.9, -0.1, 0.03, 0.07), go(still - 0.2, 0.8, H, 1.3, 5.6, -0.4, 0, -0.02, 0.05), go(shut, 0.6, H, 1.45, 6.2, 0.3, 0, 0.02, 0.07),
];
const KICK: [number, number][] = [[heave, 0.9], [heave + 1.27, 0.6], [smart, 0.3], [take, 1.0], ...BITES.map((b): [number, number] => [b, 0.4]), [idea, 0.2], [notice, 0.3], [full, 1.0], [kick, 0.5], [preg, 0.5], [ache, 1.3], [cutBad + 0.35, 0.3], [cutBad + 0.67, 0.3], [send, 0.6], [split + 0.3, 0.3], [feather, 0.2], [blow, 2.0], [leap, 1.1], [land, 1.1], [scream + 0.1, 1.2], [scream + 0.45, 0.8], [scream + 0.8, 0.8], [scream + 1.15, 0.7], [scream + 1.5, 0.6], ...[0.1, 0.4, 0.7, 1.0, 1.3].map((v): [number, number] => [cutEarth + v, 1.5]), ...[0.1, 0.45, 0.8].map((v): [number, number] => [cutSea + v, 1.1]), [halt, 0.6], [war + 0.1, 1.0], ...HITS.map((h): [number, number] => [h, 0.35]), [glad, 0.3], [never, 0.5], [lost, 1.7], [lost + 0.5, 0.7], [ouch + 0.18, 0.4], [tap1, 0.4], [tap2, 0.4], [tap3, 0.5]];

let thumbOn = false;
export const setThumb = (on: boolean) => { thumbOn = on; };
/** The thumbnail: the axe over the head that asks for it, close */
export const THUMB = {
  t: cutSmith + 0.6,
  scene: (): Scene => openAtScene(1.3),
  cam: S({ x: G + 0.1, y: 2.2, d: 6.7, px: 0.3, py: -0.3, roll: 0.03 }),
};
/** The opening: a smith lifts an axe over the king of the gods, who shows him the spot; on its own clock */
export const OPENING = { from: cutGood, len: back, back, cam: (u: number): Cam => S({ x: G + 0.14, y: 1.02 + 0.02 * u, d: 7.1 - 0.26 * u, px: 0.8 - 0.5 * u, py: -0.05, roll: 0.04 - 0.02 * u }) };
let openOn = false, openAt: number | null = null;
export const setOpening = (on: boolean) => { openOn = on; };
/** the story second shown at second `t` of the video; call it once per frame, before anything is drawn */
export const storyTime = (t: number) => { openAt = openOn && t < OPENING.len - 1e-6 ? t : null; return openAt !== null ? OXT + openAt : t; };

/** the lens always travels slowly on an arc around the figures, so the background slides behind them; -1..1, turning softly every 4 s */
const arc = (t: number) => Math.asin(0.96 * Math.sin((t - 2.2) * (Math.PI / 2.75))) / Math.asin(0.96);
export const camAt = (t: number): Cam => {
  if (thumbOn) return THUMB.cam;
  let c = CAM[0].s(t);
  for (let i = 1; i < CAM.length; i++) { const k = CAM[i]; if (t < k.t) break; c = k.d ? mixCam(c, k.s(t), glide((t - k.t) / k.d)) : k.s(t); }
  if (openAt !== null) c = OPENING.cam(openAt);
  else { // the lens swings round the figures and drifts a little the other way, so the whole picture keeps moving
    const q = Math.abs(c.look[2] - c.pos[2]) * arc(t) * (sunShot(t) ? 0.35 : 1), dx = -0.02 * q;
    c = { ...c, pos: [c.pos[0] + 0.32 * q + dx, c.pos[1], c.pos[2]], look: [c.look[0] + dx, c.look[1], c.look[2]] };
  }
  // the captions sit at 70 % of the height: lift the whole stage a little, so faces and hands stay above them
  if (openAt === null && !sunShot(t)) { const up = 0.07 * Math.abs(c.look[2] - c.pos[2]); c = { ...c, pos: [c.pos[0], Math.max(0.35, c.pos[1] - up), c.pos[2]], look: [c.look[0], c.look[1] - up, c.look[2]] }; }
  let a = 0;
  for (const [at0, g] of KICK) { const n = Math.floor((t - at0) * FPS + 1e-6); if (n >= 0 && n < 9) a += g * (n % 2 ? -1 : 1) * (1 - n / 9) ** 1.5; }
  const wob = 0.035, m = 0.012 * a * Math.abs(c.look[2] - c.pos[2]);
  return { ...c, pos: [c.pos[0] + wob * Math.sin(t * 1.3), c.pos[1] + wob * Math.sin(t * 1.7 + 1), c.pos[2]], look: [c.look[0] + 0.6 * m, c.look[1] + m, c.look[2]], roll: c.roll + a * 0.008 };
};
/** background blur: strong when we are close, none in the wide shots */
export const dofAt = (t: number) => { const c = camAt(t), d = Math.abs(c.look[2] - c.pos[2]); return { cInf: clamp01((9 - d) / 4.5) * 11, focus: c.look }; };

// ---------------- proof that hands and tools are where they must be (runs once when the video loads) ----------------
export const checkContacts = () => {
  const who = (s: Scene, n: CastName) => s.cast.find((a) => a.who === n)!;
  mustTouch("the blade meets the crown of his head", tipOf(who(birthAt(blow + 0.02), "hephaestus"), 1), SPOT, 0.08);
  for (const s of [openAtScene(0.5), goodAt(cutGood + 0.5)]) { const z = who(s, "zeus"), h = headOf(z), f = handOf(z, 0); mustTouch("his finger shows the spot", f, [h[0] - 0.14, h[1] + 0.34], 0.16); }
  { const s = wedAt(back + 0.5); mustTouch("they hold hands", handOf(who(s, "zeus"), 1), handOf(who(s, "metis"), 1), 0.12); }
  for (const h of HITS) mustTouch("her hammer meets the helmet on the anvil", tipOf(who(motherAt(h + 0.01), "metis"), 1), [SET.anvil, 1.0], 0.35);
};
export type { V3, CastName, Pose, Burst };
