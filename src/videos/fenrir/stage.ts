// Fenrir and the ribbon: who does what, when, and where the camera is.
// Stage coordinates: X to the screen's right, Y up, Z away from the camera, metres. Beats hang on the words in timing.ts.
import { SW, VOICE_END } from "./timing";
import { LightName } from "./lights";
import { Pose, pose, P2, INK, mouthAt, headAt, ctx, shape, line, dot, ell, glow, drawWho } from "../../cast/rig";
import { CastName, BIBLE, PROPS, WOLF, Wolf, drawWolf, wolfMouth, drawCritter, Critter, chain } from "../../cast/bible";
import { POSE, PoseKey, play, alive, walk, WALK_STRIDE, SU, handOf, mustTouch, clamp01, Placed } from "../../cast/actions";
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
export const SET = { yard: 0, wood: 30, forge: 130, root: 200, isle: -300, pond: -345 };
const Y = SET.yard, B = SET.wood, F = SET.forge, R = SET.root, I = SET.isle, N = SET.pond;
/** the dwarves' hearth, and the fires at the end of the world (seen only in the "forge" light) */
export const FIRES: { x: number; y: number; z: number; s: number; hearth?: boolean }[] = [{ x: F + 0.2, y: 0.8, z: 3.0, s: 0.95, hearth: true }, ...[-6.4, -3.6, 0.2, 3.4, 6.6].map((x, i) => ({ x: I + x, y: 0.1, z: 7.4 + (i % 2) * 1.6, s: 1.7 + 0.4 * (i % 3) }))];

// ---------------- beats (seconds) ----------------
const back = T("It started") - 0.12; // the story begins here, right after the opening
const cutLoki = T("His name") - 0.22, father = T("His father") - 0.1, shrug = T("so nobody") - 0.05;
const cutGrow = T("The gods raised") - 0.22, grow1 = T("And every") + 0.05, grow2 = grow1 + 0.5, grow3 = T("grew") - 0.05, grow4 = grow3 + 0.62;
const cutFeed = T("Soon") - 0.22, give = T("feed him") - 0.1, snap = T("That was") - 0.2, pat = T("That was Tyr") + 0.55;
const cutProph = T("Then came") - 0.2, vision = T("a prophecy") - 0.05, crush = T("destroy") - 0.05;
const cutChain = T("So they brought") - 0.22, asked = T("and asked") - 0.1, kick1 = T("kicked it") - 0.02;
const cutBig = T("They brought", 2) - 0.25, dare = T("Break this") - 0.1, fame = T("be famous") - 0.1, kick2 = T("got famous") + 0.12, proud = kick2 + 0.85;
const cutWorry = T("Now the gods") - 0.22, cutForge = T("So they asked") - 0.1, idea = T("used six") - 0.2;
const cutCat = T("The sound") - 0.2, cutLady = T("The beard") - 0.2, pluck = T("a woman") + 0.1, cutRoot = T("The roots") - 0.2, chip = T("a mountain") + 0.05, cutBear = T("The sinews") - 0.2, cutFish = T("The breath") - 0.2, cutBird = T("And the spit") - 0.2, spit = T("a bird") + 0.45;
const cutQuiet = T("That's why") - 0.2, boo = T("coming") + 0.12, cutUsed = T("The dwarves used", 2) - 0.12;
const cutMade = T("And what") - 0.2, reveal = T("a ribbon") - 0.05;
const cutIsle = T("It was as") - 0.2, sniff = T("and Fenrir") - 0.1, nope = T("at all") - 0.1;
const cutDeal = T("If you can't") - 0.2, sweet = T("we'll let") - 0.1, cutMouth = T("Then one") - 0.2, open = T("can put") - 0.05;
const cutBusy = T("Suddenly") - 0.15, busy = T("very busy") - 0.1, cutTyr = T("Only Tyr") - 0.22, handIn = T("stepped forward") + 1.45;
const cutPull = T("Fenrir pulled") - 0.2, pull1 = T("pulled") - 0.08, pull2 = T("pulled harder") - 0.05, tight = T("tighter") - 0.1, cutWait = T("So he waited") - 0.2;
const cutLaugh = T("And the gods laughed") - 0.2, laugh = T("laughed") - 0.12, cutExcept = T("except Tyr") - 0.1, cutPay = T("He was the one") - 0.2, know = T("paying for") - 0.1, bite = T("paying for") + 1.4, after = bite + 0.62;
const cutTie = T("They tied") - 0.2, peg1 = T("a rock") - 0.05, peg2 = T("deep in") - 0.05, peg3 = T("the earth") + 0.05, cutKill = T("They didn't kill") - 0.2, stop = T("because they") - 0.1;
const cutDoom = T("But one day") - 0.2, free = T("break free") - 0.05, cutOdin = T("And then he will") - 0.2, swallow = T("Odin") - 0.15, hat = swallow + 0.25;
const cutEnd = T("The gods were so") - 0.2, made = T("made one") - 0.15;
export const TOTAL = Math.ceil((VOICE_END + 1.6) * FPS);
export const BEATS = { back, cutLoki, father, shrug, cutGrow, grow1, grow2, grow3, grow4, cutFeed, give, snap, pat, cutProph, vision, crush, cutChain, asked, kick1, cutBig, dare, fame, kick2, proud, cutWorry, cutForge, idea,
  cutCat, cutLady, pluck, cutRoot, chip, cutBear, cutFish, cutBird, spit, cutQuiet, boo, cutUsed, cutMade, reveal, cutIsle, sniff, nope, cutDeal, sweet, cutMouth, open, cutBusy, busy, cutTyr, handIn,
  cutPull, pull1, pull2, tight, cutWait, cutLaugh, laugh, cutExcept, cutPay, know, bite, after, cutTie, peg1, peg2, peg3, cutKill, stop, cutDoom, free, cutOdin, swallow, hat, cutEnd, made };
/** the opening is the hand in the mouth on a clock of its own: story seconds from here on */
const OXT = 1000;

const inForge = (t: number) => (t >= cutForge && t < cutCat) || (t >= cutUsed && t < cutIsle);
export const lightAt = (t: number): LightName => (t >= OXT ? "storm" : t < cutProph ? "day" : t < cutChain ? "storm" : t < cutWorry ? "day" : inForge(t) ? "forge" : t < cutForge ? "golden" : t < cutIsle ? "day" : t < cutKill ? "storm" : t < cutDoom ? "golden" : t < cutEnd ? "forge" : "golden");
const BOLTS = [cutProph + 0.25, crush, cutPull + 2.9, bite];
export const flashAt = (t: number) => { let a = 0; for (const b of BOLTS) { const d = t - b; if (d >= 0 && d < 0.6) a = Math.max(a, d < 0.07 ? 1 : 0.8 * Math.exp(-(d - 0.07) * 7)); } return a; };
export const whiteAt = (t: number) => { let a = 0; for (const [at, k] of [[kick1, 0.3], [kick2, 0.45], [reveal - 0.35, 0.4], [bite, 0.55], [free, 0.4], [swallow, 0.4]]) { const d = Math.round((t - at) * FPS); if (d >= 0 && d < 4) a = k * [1, 0.7, 0.35, 0.12][d]; } return a; };
export const fireAt = (t: number) => 0.95 + 0.09 * Math.sin(t * 11) + 0.05 * Math.sin(t * 23);

// ---------------- cast on stage ----------------
export type Actor = Placed & { z: number; seed: number; shadow?: number; flash?: number; floor?: number; dark?: boolean };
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
/** the hand position (in pose units) that brings a hand of `who`, standing at (x, y), to a spot in the world */
const to = (who: CastName, x: number, spot: P2, flip = false, y = 0): P2 => [((spot[0] - x) * (flip ? -1 : 1)) / KS(who), 130 * (BIBLE[who].look.long ?? 1) - (spot[1] - y) / KS(who)];
const talk = (t: number, k = 1) => 12 * k * Math.sin(t * 9);
const calmP = (o: Partial<Pose> = {}) => pose({ hands: [[-56, -10], [56, -14]], mood: "calm", ...o });
const fearP = (t: number, i = 0, o: Partial<Pose> = {}) => pose({ lean: -0.16 + 0.02 * Math.sin(t * 26 + i), crouch: 14, hands: [[-76, -84 + 5 * Math.sin(t * 24 + i)], [78, -90 - 5 * Math.sin(t * 24 + i)]], mood: "shock", ...o });
const laughP = (t: number, i = 0, o: Partial<Pose> = {}) => { const s = Math.sin(t * 14 + i * 2.1); return pose({ lean: -0.08 + 0.09 * s, crouch: 10 + 7 * Math.abs(s), head: -0.1, hands: [[-30, -40], [34, -44 + 8 * s]], front: 2, mood: "grin", blink: s > 0 ? 1 : 0, ...o }); };
const pullP = (t: number, i = 0, o: Partial<Pose> = {}) => pose({ lean: -0.4 + 0.05 * Math.sin(t * 9 + i), crouch: 34, feet: [[-56, 0], [48, 0]], hands: [[52, -56], [84, -62]], front: 2, mood: "strain", sweat: (t * 0.9 + i * 0.3) % 1, ...o });

// ---------------- things: every other drawing, 100 units = 1 metre, (0,0) at (x, y) ----------------
const thing = (x: number, y: number, z: number, size: number, draw: () => void, o: Partial<Card> = {}): Card => ({ mode: "lit", x, y, z, size, units: size * 100, ox: size * 50, oy: size * 50, draw, ...o });
const scaled = (k: number, fn: () => void, rot = 0) => () => { const g = ctx(); g.save(); g.rotate(rot); g.scale(k, k); fn(); g.restore(); };
const shine = (x: number, y: number, z: number, r: number, a: number, rgb = "214,180,255"): Card => thing(x, y, z, r * 2, () => glow(0, 0, r * 98, rgb, a), { mode: "add", max: 256 });
const shadow = (x: number, z: number, w: number, a = 0.5): Card => ({ mode: "soft", x, y: 0.03, z: z - 0.05, size: w, units: 200, ox: 100, oy: 100, flat: true, order: 0.5, max: 256, opacity: a, draw: () => { const g = ctx(); g.save(); g.scale(1, 0.34); glow(0, 0, 98, "44,16,30", 1); g.restore(); } });
/** Fenrir on the stage: s = size against the people (a puppy 0.8, the giant 2.1) */
type Wf = { x: number; y?: number; z: number; s: number; flip?: boolean; k: Wolf };
const wolfCard = (w: Wf, part: Wolf["part"] = "all", dz = 0): Card => ({ mode: "lit", x: w.x, y: w.y ?? 0, z: w.z + dz, size: 700 * w.s * SU, units: 700, ox: 350, oy: 560, ...(w.flip ? { flip: true } : {}), lit: w.flip ? -1 : 1, draw: () => drawWolf(ctx(), w.flip ? -1 : 1, { ...w.k, part }) });
const wolf = (w: Wf): Card[] => [shadow(w.x, w.z, 430 * w.s * SU, 0.55), wolfCard(w)];
const jawOf = (w: Wf, u = 0.72): P2 => { const m = wolfMouth(w.k, u); return [w.x + (w.flip ? -1 : 1) * m[0] * w.s * SU, (w.y ?? 0) - m[1] * w.s * SU]; };
export const probe = () => ({ feed: jawOf(feedWolf(snap), 0.8), bound: jawOf(boundWolf(0, 0), HAND) });
const wk = (t: number, o: Partial<Wolf>): Wolf => ({ ...WOLF, blink: t % 2.6 < 0.12 ? 1 : 0, ...o });
const wag = (t: number, k = 1) => 0.45 + 0.5 * k * Math.sin(t * 15);
const critter = (kind: Critter["kind"], x: number, y: number, z: number, s: number, st: number, act: number, o: Partial<Card> & { blink?: number } = {}): Card => ({ mode: "lit", x, y, z, size: 4 * s, units: 400, ox: 200, oy: 330, draw: () => drawCritter(ctx(), o.flip ? -1 : 1, { kind, step: st, blink: o.blink ?? 0, act }), ...(o.flip ? { flip: true, lit: -1 } : {}) });
const linkDraw = (r: number) => () => { ell(0, 0, r, r * 0.66, "rgba(0,0,0,0)"); const q: P2[] = Array.from({ length: 21 }, (_, i): P2 => [r * Math.cos((i / 20) * 6.283), r * 0.66 * Math.sin((i / 20) * 6.283)]); line(q, INK, r * 0.72); line(q, "#7c8592", r * 0.4); line(q.slice(11, 15), "#c7d0da", r * 0.14); };
const halfLink = (r: number) => () => { const q: P2[] = Array.from({ length: 13 }, (_, i): P2 => [r * Math.cos(0.5 + (i / 12) * 4.4), r * 0.66 * Math.sin(0.5 + (i / 12) * 4.4)]); line(q, INK, r * 0.72); line(q, "#7c8592", r * 0.4); };
/** broken links flying from (x, y): they come down, bounce once and lie there */
const flying = (t: number, at: number, x: number, y: number, z: number, n: number, r: number, v = 1): Card[] => t < at ? [] : Array.from({ length: n }, (_, i) => {
  const u = t - at, vx = (rnd(i, 1) - 0.5) * 9 * v, vy = (2.5 + 5.5 * rnd(i, 2)) * v, t0 = (vy + Math.sqrt(vy * vy + 19.6 * (y - 0.1))) / 9.8, on = Math.min(u, t0), zz = z - 0.35 - 0.12 * (i % 6) + (i % 3 === 0 ? 1.2 : 0), b = u > t0 ? 0.3 * Math.abs(Math.sin((u - t0) * 8)) * Math.exp(-(u - t0) * 4) : 0;
  return thing(x + vx * on + (u > t0 ? vx * 0.12 * (1 - Math.exp(-(u - t0) * 5)) : 0), Math.max(0.1, y + vy * on - 4.9 * on * on) + b, zz, 1.1 * (r / 20), i % 2 ? halfLink(r) : linkDraw(r), { rot: 7 * on * (rnd(i, 4) - 0.5) + i });
});
const chainCard = (pts: P2[], z: number, r: number): Card => { const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length, w = Math.max(...pts.map((p) => Math.max(Math.abs(p[0] - cx), Math.abs(p[1] - cy)))) * 2 + 1; return thing(cx, cy, z, w, () => chain(pts.map(([x, y]): P2 => [(x - cx) * 100, -(y - cy) * 100]), r)); };
/** a loose piece of the ribbon through world points */
const ribbonCard = (pts: P2[], z: number, w = 9): Card => { const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length, s = Math.max(...pts.map((p) => Math.max(Math.abs(p[0] - cx), Math.abs(p[1] - cy)))) * 2 + 0.5; return thing(cx, cy, z, s, () => { const q = pts.map(([x, y]): P2 => [(x - cx) * 100, -(y - cy) * 100]); line(q, INK, w + 6); line(q, "#f3e6ff", w); line(q, "#c9a7f0", w * 0.3); }, { mode: "hard" }); };
const sag = (a: P2, b: P2, d: number, t: number, n = 7): P2[] => Array.from({ length: n }, (_, i) => { const u = i / (n - 1); return [L(a[0], b[0], u), L(a[1], b[1], u) - d * Math.sin(Math.PI * u) + 0.03 * Math.sin(t * 5 + i)]; });
const ham = (eaten = 0) => () => { shape([[-8, -62], [8, -62], [10, -24], [-10, -24]], "#fbf3df", { sm: false, w: 5 }); for (const x of [-9, 9]) dot(x, -66, 10, "#fbf3df", 5); if (eaten < 0.5) { shape([[-14, -30], [-40, 0], [-38, 38], [0, 56], [38, 38], [40, 0], [14, -30]], "#c9654a", { w: 6 }); line([[-22, 8], [-20, 32]], "#f0a08a", 6); } };
/** Brokk's jar, with what he has caught glowing in it */
const jar = (x: number, y: number, z: number, full: number, col = "214,180,255", s = 1): Card[] => [thing(x, y, z, 1.1 * s, scaled(0.62 * s, () => { shape([[-26, -34], [26, -34], [34, -18], [34, 32], [22, 42], [-22, 42], [-34, 32], [-34, -18]], "rgba(214,240,255,.55)", { w: 5, sh: 0.1 }); if (full > 0) shape([[-28, 36 - 56 * full], [0, 30 - 56 * full], [28, 36 - 56 * full], [28, 30], [18, 37], [-18, 37], [-28, 30]], `rgba(${col},.95)`, { w: 0, sh: 0.12 }); line([[-20, -20], [-22, 16]], "#fff", 6); line([[-26, -36], [26, -36]], INK, 15, false); line([[-26, -36], [26, -36]], "#c99a4a", 7, false); }), { mode: "hard" }), ...(full > 0 ? [shine(x, y, z - 0.02, 0.55 * s, 0.35 * full, col)] : [])];

// ---- 1. the puppy ----
const pupAt = (t: number): Scene => {
  const u = t - back, hop = 0.32 * Math.abs(Math.sin(u * 7)), run = smooth(between(t, back - 0.4, back + 0.55)), x = L(Y - 1.6, Y + 0.02, run), bark = Math.max(0, Math.sin((t - back - 0.7) * 10));
  return { cast: [], things: wolf({ x, y: run < 1 ? hop * 0.6 : hop * 0.35, z: 0, s: 0.82, k: wk(t, { age: 0, mood: "happy", tail: wag(t), step: run < 1 ? t * 3 : 0, head: -0.12 + 0.12 * Math.sin(t * 5), jaw: t > back + 0.7 && t < back + 1.7 ? 0.8 * bark : 0 }) }) };
};
// ---- 2. his father ----
const lokiAt = (t: number): Scene => {
  const s = Math.sin(t * 13), tug = t > father ? 1 : 0, x = Y - 0.45, px = L(Y + 1.35, Y + 0.38, smooth(between(t, father - 0.5, father)));
  const l = keys(t, [{ t: 0, p: calmP({ lean: 0.1, head: 0.14, hands: [[-60, -30], [70, -40 + talk(t, 0.6)]], mood: "smug" }) }, { t: father + 0.25, p: pose({ lean: -0.16 + 0.03 * s, crouch: 14, head: 0.16, hands: [[-80, -80], [74, 20 + 4 * s]], mood: "shock" }), dur: 0.15, ease: "back" }, { t: shrug + 0.15, p: pose({ ...POSE.shrug, mood: "smug" }), dur: 0.22, ease: "back" }]);
  const bg = (i: number) => keys(t, [{ t: 0, p: calmP({ hands: [[24, -46], [-22, -52]], front: 2 }) }, { t: shrug + 0.2 + 0.1 * i, p: calmP({ lean: -0.03, head: 0.16 * Math.sin(t * 6 + i), hands: [[24, -46], [-22, -52]], front: 2, mood: "calm", blink: 0.6 }), dur: 0.25 }]);
  return { cast: [A(t, "thor", Y - 1.55, bg(0), { z: 2.7, y: 0.5, shadow: 0 }), A(t, "odin", Y + 1.3, bg(1), { z: 2.7, y: 0.5, shadow: 0, flip: true }), A(t, "lokiClean", x, l, { z: 0.1 })],
    things: wolf({ x: px + 0.35, y: tug ? 0 : 0.14 * Math.abs(s), z: -0.05, s: 0.82, flip: true, k: wk(t, { age: 0, mood: "happy", tail: wag(t), step: tug ? 0 : t * 3, head: tug ? 0.12 * s : 0, jaw: tug && t < shrug ? 0.25 : 0 }) }) };
};
// ---- 3. he grows ----
const growAt = (t: number): Scene => {
  const st = [cutGrow, grow1, grow2, grow3, grow4], sz = [0.82, 1.0, 1.25, 1.55, 1.9], ag = [0, 0.45, 0.85, 1.15, 1.45]; let i = 0; while (i < 4 && t >= st[i + 1]) i++;
  const u = i ? clamp01((t - st[i]) / 0.24) : 1, e = 1 + 2.4 * (u - 1) ** 3 + 1.4 * (u - 1) ** 2, s = i ? L(sz[i - 1], sz[i], e) : sz[0], age = i ? L(ag[i - 1], ag[i], u) : 0, x = Y + 0.95 - 0.12 * i;
  const pet = to("thor", Y - 1.0, [Y + 0.0, 1.0 + 0.05 * Math.sin(t * 10)]);
  const th = keys(t, [{ t: 0, p: pose({ lean: 0.24, crouch: 26, head: 0.1, hands: [[-60, -20], pet], mood: "grin" }) }, { t: grow1 + 0.1, p: calmP({ lean: 0.04, hands: [[-60, -20], [66, -60]], mood: "grin" }), dur: 0.15 }, { t: grow2 + 0.1, p: calmP({ head: -0.06, hands: [[-60, -30], [60, -50]], mood: "calm" }), dur: 0.15 }, { t: grow3 + 0.08, p: calmP({ lean: -0.1, head: -0.16, hands: [[-64, -50], [62, -60]], mood: "worried" }), dur: 0.12, ease: "back" }, { t: grow4 + 0.06, p: fearP(t, 0, { head: -0.24 }), dur: 0.1, ease: "back" }]);
  return { cast: [A(t, "thor", Y - 1.0 - 0.3 * smooth(between(t, grow4, grow4 + 0.2)), th, { z: 0.1 }), A(t, "freyr", Y - 1.75, t > grow4 ? fearP(t, 2) : calmP({ hands: [[-56, -10], [60, -40 + talk(t, 0.5)]], mood: t > grow3 ? "worried" : "grin" }), { z: 1.5 })],
    things: wolf({ x, y: 0.12 * Math.sin(Math.PI * Math.min(1, u)) * (i ? 1 : 0), z: 0.2, s, flip: true, k: wk(t, { age, mood: i < 4 ? "happy" : "calm", tail: wag(t, i < 4 ? 1 : 0.4), head: L(-0.02, 0.1, i / 4) }) }) };
};
// ---- 4. dinner time ----
const feedWolf = (t: number): Wf => { const near = smooth(between(t, give, snap)), shut = t > snap, chew = shut && t < pat ? Math.max(0, Math.sin((t - snap) * 16)) * 0.22 : 0; return { x: Y + 2.05 - 0.2 * near, z: 0.5, s: 1.7, flip: true, k: wk(t, { age: 1.35, mood: shut ? "happy" : t > give - 0.6 ? "calm" : "wary", tail: shut ? wag(t, 0.8) : 0.1, crouch: 0.42, head: 0.1 + (shut ? 0.03 * Math.sin(t * 12) : 0), jaw: shut ? chew : 0.85 * smooth(between(t, give - 0.5, give)) }) }; };
const feedAt = (t: number): Scene => {
  const w = feedWolf(t), m = jawOf(w, 0.8), x0 = jawOf(feedWolf(snap), 0.8)[0] - 1.0, x = L(Y - 3.0, x0, smooth(between(t, cutFeed + 0.1, give - 0.15)));
  const carry: P2 = [74, -44], nose: P2 = [m[0] - 0.42, m[1] + 0.12], reach = to("tyr", x0, [m[0] - 0.4, m[1] + 0.14]);
  const p = keys(t, [{ t: 0, p: walk((x + 10) / (WALK_STRIDE * SU), { hands: [[-58, -10], carry], mood: "calm" }) }, { t: give + 0.1, p: pose({ lean: 0.12, hands: [[-56, -10], reach], mood: "calm" }), dur: 0.35 }, { t: snap + 0.3, p: calmP({ hands: [[-56, -10], [70, -60]] }), dur: 0.25 }, { t: pat, p: pose({ lean: 0.1, hands: [[-56, -10], to("tyr", x0, [nose[0], nose[1] + 0.03 * Math.sin(t * 11)])], mood: "grin" }), dur: 0.35 }]);
  const ty = A(t, "tyr", x, p, { z: 0.35, still: 0.4 }), h = handOf(ty, 1), hide = (i: number, dy: number) => fearP(t, i, { crouch: 30 + dy, hands: [[-30, -92], [34, -96]], front: 2, mood: i % 2 ? "worried" : "shock" });
  return { cast: [A(t, "thor", Y - 1.5, hide(0, 6), { z: 4.9, y: 0.3, shadow: 0 }), A(t, "freyr", Y - 0.45, hide(1, 0), { z: 5.0, y: 0.3, shadow: 0 }), ty],
    things: [shadow(w.x, w.z, 4, 0.55), wolfCard(w, "back"), wolfCard(w, "front", -0.3), ...(t < snap ? [thing(h[0] + 0.3, h[1] - 0.22, 0.3, 1.6, scaled(0.62, ham()), { rot: -0.9 })] : t < snap + 0.5 ? [thing(L(m[0], x0 + 0.1, between(t, snap + 0.1, snap + 0.5)), L(m[1], 0.12, between(t, snap + 0.1, snap + 0.5) ** 2), 0.1, 1.2, scaled(0.55, ham(1)), { rot: 6 * between(t, snap + 0.1, snap + 0.5) })] : [thing(x0 + 0.1, 0.12, 0.1, 1.2, scaled(0.55, ham(1)), { rot: 1.4 })])] };
};
// ---- 5. the prophecy ----
const visionCard = (t: number): Card => { const k = smooth(between(t, vision, vision + 0.45)), c = between(t, crush, crush + 0.35), jaw = t < crush ? 0.35 + 0.65 * smooth(between(t, crush - 0.9, crush - 0.1)) : 1 - c; return thing(Y + 0.12, 3.45 + 0.04 * Math.sin(t * 2.2), 0.6, 4.6, scaled(k, () => {
  const g = ctx(), ring = Array.from({ length: 28 }, (_, i): P2 => { const a = (i / 28) * 6.283, r = 172 + 7 * Math.sin(i * 2.4 + t * 4); return [r * Math.cos(a), r * Math.sin(a)]; });
  shape(ring, "#3a1230", { w: 9, sh: 0 }); g.save(); g.beginPath(); ring.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.clip();
  glow(0, 60, 230, "255,96,40", 0.75); for (let i = 0; i < 9; i++) { const x = -170 + i * 42, h = 40 + 26 * Math.sin(t * (9 + (i % 4)) + i * 2); shape([[x - 24, 180], [x - 18, 150 - h * 0.4], [x, 140 - h], [x + 18, 150 - h * 0.4], [x + 24, 180]], i % 2 ? "#ff7a2a" : "#ffb53a", { w: 4, sh: 0 }); }
  g.save(); g.translate(96, 176); g.scale(-0.8, 0.8); drawWolf(g, -1, { ...WOLF, age: 2, mood: "angry", jaw, head: 0.42, tail: 0.6 }); g.restore();
  const gone = t > crush + 0.05 ? 1 : 0; if (!gone) { g.save(); g.translate(-94 - 6 * Math.sin(t * 20), 128); g.scale(0.27, 0.27); drawWho(BIBLE.odin.look, PROPS, fearP(t, 0)); g.translate(150, 20); drawWho(BIBLE.freyja.look, PROPS, fearP(t, 1)); g.restore(); } g.restore();
}), { mode: "hard" }); };
const prophAt = (t: number): Scene => {
  const od = keys(t, [{ t: 0, p: pose({ lean: -0.04, hands: [[-60, -20], [54, -60]], hold: [null, hold("gungnir", 0.05)], mood: "calm", head: -0.1 }) }, { t: vision + 0.3, p: pose({ lean: -0.08, head: -0.28, hands: [[-80, -110], [60, -60]], hold: [null, hold("gungnir", 0.05)], mood: "worried" }), dur: 0.3 }, { t: crush + 0.08, p: pose({ lean: -0.24, crouch: 18, head: -0.24, hands: [[-92, -120], [74, -80]], hold: [null, hold("gungnir", 0.2)], mood: "shock" }), dur: 0.1, ease: "back" }]);
  const o = (i: number) => (t > crush ? fearP(t, i, { head: -0.2 }) : t > vision + 0.3 ? calmP({ head: -0.26, lean: -0.06, mood: "worried" }) : calmP());
  return { cast: [A(t, "odin", Y - 1.0, od, { z: 0 }), A(t, "freyja", Y + 0.15, o(1), { z: 0.5 }), A(t, "thor", Y + 1.15, o(2), { z: 0.1, flip: true })], things: [shine(Y + 0.12, 3.45, 0.7, 2.3, 0.5 * smooth(between(t, vision, vision + 0.4)), "255,120,60"), visionCard(t)] };
};
// ---- 6. two chains ----
const chainWolf = (t: number): Wf => {
  const big = t >= cutBig, at = big ? kick2 : kick1, u = t - at, jump = u > 0 ? 0.75 * Math.max(0, Math.sin(Math.min(1, u / 0.5) * Math.PI)) : 0, sq = u < 0 ? smooth(between(t, at - 0.45, at - 0.05)) : 0, on = t > (big ? cutBig : cutChain + 1.35) && u < 0;
  return { x: Y + (big ? 1.05 : 0.7), y: jump, z: 0.6, s: big ? 1.98 : 1.75, flip: true, k: wk(t, { age: big ? 1.75 : 1.5, crouch: 0.4 * sq + (u > 0.5 ? 0.12 * Math.exp(-(u - 0.5) * 6) : 0), step: u > 0 && u < 0.5 ? 0.25 : 0, jaw: u > 0 && u < 0.55 ? 0.9 : 0, head: u > 0 && u < 0.5 ? -0.3 : big && t > dare && t < fame ? -0.05 + 0.07 * Math.sin(t * 3) : big && t > proud ? -0.24 : 0.12 - 0.1 * sq,
    mood: u > 0 && u < 0.5 ? "angry" : u > 0.5 ? "happy" : big && t > fame ? "happy" : big ? "wary" : "calm", tail: u > 0.5 ? wag(t, 0.7) : 0.15, fetter: on ? (big ? "bigchain" : "chain") : "none", blink: big && t > proud ? 1 : 0 }) };
};
const LINK = 13;
const chain1At = (t: number): Scene => {
  const w = chainWolf(t), put = smooth(between(t, cutChain + 0.9, cutChain + 1.35)), hit = t > kick1 + 0.05, x = L(Y - 2.4, Y - 1.75, smooth(between(t, cutChain, cutChain + 0.9)));
  const drag = (i: number) => (t < asked - 0.1 ? { ...walk((x + 9) / (WALK_STRIDE * SU) + i * 0.4), lean: 0.42, hands: [[-60, -50], [-30, -64]] as [P2, P2], mood: "strain" as const, front: 2 } : hit ? pose({ ...POSE.hit, mood: "shock", lean: -0.5 }) : keys(t, [{ t: 0, p: calmP({ mood: "grin" }) }, { t: asked + 0.3, p: calmP({ lean: 0.08, hands: [[-56, -10], [80, -90 + talk(t)]], mood: "grin" }), dur: 0.25 }]));
  const things: Card[] = [...wolf(w), ...flying(t, kick1, w.x - 0.3, 1.2, 0.5, 16, LINK)];
  if (put < 1) things.push(chainCard([[x + 0.1, 0.95], [L(x + 0.5, w.x - 1.1, put), L(0.35, 1.0, put)], [L(x + 1.0, w.x - 0.2, put), L(0.12, 0.7, put)], [L(x + 1.9, w.x + 0.9, put), L(0.12, 0.8, put)]], 0.1, LINK));
  const fly = hit ? smooth(between(t, kick1 + 0.05, kick1 + 0.4)) : 0;
  return { cast: [A(t, "thor", x - 0.4 * fly, drag(0) as Pose, { z: 0.0, y: 0.35 * Math.sin(Math.PI * fly) }), A(t, "heimdall", x + 0.95 - 1.1 * put, t < asked - 0.1 ? (drag(1) as Pose) : hit ? fearP(t, 2) : calmP({ mood: "calm" }), { z: 1.7 })], things };
};
const chain2At = (t: number): Scene => {
  const w = chainWolf(t), hit = t > kick2 + 0.05, fly = smooth(between(t, kick2 + 0.05, kick2 + 0.5)), s = Math.sin(t * 8);
  const od = keys(t, [{ t: 0, p: pullP(t, 1) }, { t: dare, p: pose({ lean: 0.1, hands: [[-60, -20], [96, -100 + talk(t)]], mood: "grin" }), dur: 0.3 }, { t: fame, p: pose({ lean: -0.04, hands: [[-92, -170 + 8 * s], [92, -172 - 8 * s]], mood: "grin" }), dur: 0.25, ease: "back" }, { t: kick2 + 0.1, p: pose({ ...POSE.hit, mood: "pain" }), dur: 0.08, ease: "snap" }, { t: proud, p: fearP(t, 1, { mood: "dazed", lean: 0 }), dur: 0.3 }]);
  const th = keys(t, [{ t: 0, p: pullP(t, 0) }, { t: dare + 0.4, p: pose({ lean: -0.1, crouch: 12, hands: [[-60, -20], [20, -146]], mood: "strain", sweat: 0.4 }), dur: 0.3 }, { t: kick2 + 0.1, p: pose({ ...POSE.hit, mood: "pain" }), dur: 0.08, ease: "snap" }, { t: proud, p: pose({ lean: 0.03 * s, crouch: 12, hands: [[-60, 0], [58, 0]], mood: "dazed" }), dur: 0.3 }]);
  const tx = Y - 1.78 - 0.1 * fly, tA = A(t, "thor", tx, th, { z: -0.1, y: 0.7 * Math.sin(Math.PI * fly) }), n = headOf(tA), drop = between(t, kick2 + 0.45, proud), things: Card[] = [...wolf(w), ...flying(t, kick2, w.x - 0.3, 1.5, 0.5, 30, 20, 1.15)];
  if (!hit && t < dare + 0.1) things.push(chainCard([[tx + 0.32, 1.05], [w.x - 1.6, 0.75], [w.x - 0.9, 1.1]], 0.05, 20));
  if (t > kick2 + 0.45) things.push(thing(n[0] - 0.02, L(5.0, n[1] - 0.66, drop ** 2), -0.2, 1.9, linkDraw(44))); // the last link lands round Thor's neck
  if (t > dare && t < kick2) things.push(...[0, 1, 2, 3, 4].map((i) => { const u = (t * 0.7 + i / 5) % 1; return thing(w.x - 1.3 + 0.62 * i, 4.35 + 0.3 * Math.sin(i * 2) + 0.12 * Math.sin(t * 4 + i), 0.2, 0.7, scaled(0.5 * smooth(between(t, dare + 0.12 * i, dare + 0.3 + 0.12 * i)), () => shape(Array.from({ length: 10 }, (_, q): P2 => { const r = q % 2 ? 18 : 42, a = -Math.PI / 2 + (q * Math.PI) / 5 + 0.2 * Math.sin(u * 6.28); return [r * Math.cos(a), r * Math.sin(a)]; }), "#ffd45e", { sm: false, w: 6, sh: 0 })), { mode: "hard" }); }));
  return { cast: [A(t, "odin", Y - 0.92 - 0.35 * fly, od, { z: 0.3, y: 0.4 * Math.sin(Math.PI * fly) }), tA], things };
};
const worryAt = (t: number): Scene => { const p = (i: number, o: Partial<Pose>) => pose({ lean: 0.03 * Math.sin(t * 5 + i), crouch: 10, sweat: (t * 0.8 + i * 0.3) % 1, mood: "worried", ...o }), step = Math.sin(t * 3.4), x = Y + 0.95 * step, dirR = Math.cos(t * 3.4) > 0;
  return { cast: [A(t, "thor", Y - 1.35, p(0, { hands: [[-24, -112], [32, -114]], front: 2, mood: "shock" }), { z: 1.4 }), A(t, "freyja", Y + 1.35, p(1, { hands: [[-20, -60], [28, -64]], front: 2 }), { z: 1.4, flip: true }), A(t, "odin", x, { ...walk((x * (dirR ? 1 : -1)) / (WALK_STRIDE * SU) + 5), hands: [[-40, -10], [26, -104]], mood: "worried", lean: 0.16, head: 0.1 }, { z: 0, flip: !dirR })], things: [thing(Y - 1.38, 1.02, 1.2, 1.9, linkDraw(44))] }; };
// ---- 7. the dwarves ----
const forgeAt = (t: number): Scene => {
  const s = Math.sin(t * 5), b = keys(t, [{ t: 0, p: pose({ lean: 0.14, crouch: 10, head: 0.06, hands: [[-50, -20], [62, -44 + 6 * s]], mood: "worried" }) }, { t: idea, p: pose({ lean: -0.02, hands: [[-62, -170], [62, -174]], mood: "grin" }), dur: 0.18, ease: "back" }]);
  const d = keys(t, [{ t: 0, p: pose({ lean: 0.12, head: 0.12 * Math.sin(t * 7), hands: [[-54, -20], [54, -40]], mood: "calm" }) }, { t: idea + 0.12, p: pose({ lean: 0.08, hands: [[-60, -30], [76, -130 + talk(t)]], mood: "grin" }), dur: 0.2, ease: "back" }]);
  return { cast: [A(t, "brokk", F - 1.05, b, { z: 0.3 }), A(t, "sindri", F + 1.1, d, { z: 0.3, flip: true })], things: [thing(F + 0.02, 0.98 + (t < idea ? 0.02 * Math.abs(s) : 0), 0.35, 2.2, halfLink(58), { rot: 0.25 })] };
};
// ---- 8. the six things: Brokk catches each one in his jar ----
const LAV = "214,180,255";
const catAt = (t: number): Scene => {
  const x = L(Y - 9.9, Y - 7.7, between(t, cutCat, cutLady)), st = (t - cutCat) * 1.5, dw = Y - 8.95 + 0.75 * between(t, cutCat, cutLady) + 1.2, b = A(t, "brokk", x - 1.95, pose({ ...walk((x + 30) / (WALK_STRIDE * SU)), lean: 0.5, crouch: 30, head: -0.3, hands: [[40, -10], [96, -8]], front: 2, mood: "grin" }), { z: 0.15, still: 0.3 }), h = handOf(b, 1), n = Math.floor(st * 2);
  void dw; return { cast: [b], things: [shadow(x, 0, 1.6), critter("cat", x, 0, 0, 0.92, st, 0), ...jar(h[0] + 0.1, h[1] + 0.12, 0.05, 0.2 + 0.15 * n), ...[0, 1].map((k) => { const u = (st * 2 + k * 0.5) % 1; return thing(L(x - 0.4, h[0] + 0.12, u), L(0.1, h[1] + 0.3, u) + 0.35 * Math.sin(Math.PI * u), -0.05, 0.5, () => { for (const r of [7, 15]) { const g = ctx(); g.beginPath(); g.arc(0, 0, r, 0, 7); g.lineWidth = 4; g.strokeStyle = `rgba(${LAV},${1 - 0.5 * u})`; g.stroke(); } }, { mode: "hard" }); })] };
};
const ladyAt = (t: number): Scene => {
  const X = Y - 17, out = t > pluck, u = between(t, pluck, pluck + 0.25), b = A(t, "sindri", X + 0.86, keys(t, [{ t: 0, p: pose({ lean: 0.1, hands: [[-50, -20], [84, -106]], hold: [null, hold("shears", -1.2, 0.85)], mood: "grin" }) }, { t: pluck, p: pose({ lean: 0.24, hands: [[-60, -20], [100, -112]], hold: [null, hold("shears", -1.5, 0.85)], mood: "grin" }), dur: 0.1, ease: "snap" }, { t: pluck + 0.3, p: pose({ lean: -0.08, hands: [[-60, -20], [60, -150]], hold: [null, hold("shears", 0.1, 0.85)], mood: "grin" }), dur: 0.2 }]), { z: -0.05, flip: true });
  const l = A(t, "bearded", X - 0.62, keys(t, [{ t: 0, p: pose({ lean: 0.03 * Math.sin(t * 6), hands: [[-44, -50], [-20, -120 + 10 * Math.sin(t * 8)]], front: 0, mood: "grin", blink: 1 }) }, { t: pluck + 0.05, p: pose({ lean: -0.1, hands: [[-74, -80], [74, -84]], mood: "shock" }), dur: 0.1, ease: "back" }]), { z: 0.1 });
  return { cast: [l, b], things: out ? [thing(X + L(0.0, 0.35, u), 1.15 - 0.75 * u * u, -0.1, 0.7, () => shape([[-12, -18], [12, -18], [16, 4], [2, 24], [-14, 6]], "#c9713a", { w: 4 }), { rot: 2 * u })] : [] };
};
const rootAt = (t: number): Scene => {
  const s = [chip - 0.55, chip, chip + 0.5].map((a): PoseKey[] => [{ t: a - 0.2, p: pose({ lean: -0.25, crouch: 14, hands: [[-10, -150], [-30, -170]], front: 2, hold: [null, hold("sledge", -0.6)], mood: "strain" }), dur: 0.2 }, { t: a, p: pose({ lean: 0.3, crouch: 12, hands: [[60, -100], [90, -104]], front: 2, hold: [null, hold("sledge", 1.3)], mood: "roar" }), dur: 0.07, ease: "snap" }]).flat();
  const n = (t > chip ? 1 : 0) + (t > chip + 0.5 ? 1 : 0), u = t - chip;
  return { cast: [A(t, "brokk", R - 0.85, keys(t, [{ t: 0, p: pose({ lean: -0.2, hands: [[-10, -140], [-30, -160]], front: 2, hold: [null, hold("sledge", -0.6)], mood: "strain" }) }, ...s]), { z: 0.2, still: 0.3 })], things: [...jar(R - 1.7, 0.27, 0.0, 0.3), ...(n ? [thing(R + 0.15 - 0.5 * Math.min(u, 0.55), Math.max(0.12, 1.2 + 1.6 * u - 5 * u * u), 0.0, 0.8, () => shape([[-22, -16], [8, -20], [24, 0], [6, 18], [-20, 12]], "#9aa8cc", { sm: false, w: 5 }), { rot: u * 5 })] : [])] };
};
const bearAt = (t: number): Scene => { const k = t - cutBear, b = A(t, "brokk", B - 1.35, pose({ lean: -0.08, head: -0.2, hands: [[-56, -20], [62, -50]], mood: "shock" }), { z: 0 }), h = handOf(b, 1); return { cast: [b], things: [shadow(B + 0.5, 0.3, 2.4), critter("bear", B + 0.5, 0.05 * Math.abs(Math.sin(k * 8)), 0.3, 1.06, k * 1.6, 0.5 + 0.5 * Math.sin(k * 10)), ...jar(h[0] + 0.05, h[1] + 0.12, -0.1, 0.45)] }; };
const fishAt = (t: number): Scene => { const k = t - cutFish, up = smooth(between(t, cutFish, cutFish + 0.35)), b = A(t, "brokk", N + 1.0, pose({ lean: 0.34, crouch: 26, head: 0.04, hands: [[-56, -40], [92, -40 + 6 * Math.sin(k * 7)]], mood: "grin" }), { z: 0.2, flip: true }), h = handOf(b, 1); return { cast: [b], things: [critter("fish", N - 0.85, L(-1.6, -0.4, up) + 0.06 * Math.sin(k * 5), 0.4, 0.95, k * 1.4, k * 0.9), ...jar(h[0] - 0.05, h[1] + 0.12, 0.05, 0.6 + 0.1 * Math.sin(k * 5))] }; };
const birdAt = (t: number): Scene => {
  const k = t - cutBird, hit = t > spit + 0.22, X = B - 9, b = A(t, "brokk", X + 0.9, keys(t, [{ t: 0, p: pose({ lean: 0.2, head: -0.1, hands: [[-56, -20], [74, -70]], mood: "grin" }) }, { t: spit + 0.26, p: pose({ lean: -0.14, head: -0.1, hands: [[-70, -60], [66, -60]], mood: "pain" }), dur: 0.08, ease: "snap" }, { t: spit + 0.75, p: calmP({ hands: [[-56, -10], [62, -60]], mood: "angry" }), dur: 0.3 }]), { z: 0.1, flip: true }), h = handOf(b, 1), f = headOf(b), u = between(t, spit, spit + 0.22);
  const things: Card[] = [critter("bird", X - 0.75, 1.04 + 0.04 * Math.abs(Math.sin(k * 6)), 0.2, 0.52, k * 1.2, 0), ...jar(h[0] - 0.05, h[1] + 0.12, -0.05, 0.75)];
  if (t > spit && !hit) things.push(thing(L(X - 0.25, f[0] - 0.05, u), L(1.62, f[1], u) + 0.2 * Math.sin(Math.PI * u), -0.1, 0.6, () => ell(0, 0, 15, 10, "#8fd0ff", 4), { mode: "hard" }));
  if (hit) things.push(thing(f[0] - 0.06, f[1] - 0.05 - 0.05 * between(t, spit + 0.3, spit + 1.2), -0.12, 0.8, () => { shape([[-20, -14], [2, -20], [20, -8], [16, 10], [8, 8], [6, 30], [-2, 10], [-14, 12]], "#8fd0ff", { w: 4 }); line([[-8, -8], [0, -10]], "#fff", 4); }, { mode: "hard" }));
  return { cast: [b], things };
};
// ---- 9. why cats are quiet; the empty jar ----
const quietAt = (t: number): Scene => {
  const X = Y + 1.4, cx = L(X - 2.6, X - 0.05, between(t, cutQuiet - 0.1, boo - 0.1)), on = t > boo;
  const th = keys(t, [{ t: 0, p: pose({ lean: 0.04, head: -0.06, hands: [[-56, -10], [30, -100]], mood: "calm", look: 1 }) }, { t: boo - 0.25, p: pose({ lean: 0.02, head: 0.12, hands: [[-56, -10], [56, -14]], mood: "calm" }), dur: 0.3 }, { t: boo + 0.05, p: pose({ lean: -0.3, crouch: 0, feet: [[-40, -30], [60, -44]], hands: [[-90, -160], [88, -170]], mood: "shock" }), dur: 0.07, ease: "snap" }]);
  return { cast: [A(t, "thor", X + 0.62, th, { z: 0.2, y: on ? 0.55 * Math.max(0, Math.sin(Math.min(1, (t - boo) / 0.6) * Math.PI)) : 0 })], things: [shadow(cx, 0, 1.5), critter("cat", cx, 0, 0, 0.8, t < boo - 0.1 ? (t - cutQuiet) * 1.7 : 0, 0, { blink: on ? 1 : 0 })] };
};
const usedAt = (t: number): Scene => { const b = A(t, "brokk", F - 0.62, keys(t, [{ t: 0, p: pose({ lean: 0.02, hands: [[-56, -20], [58, -90 + 12 * Math.sin(t * 13)]], mood: "calm" }) }, { t: T("all up") - 0.1, p: pose({ ...POSE.shrug, mood: "grin" }), dur: 0.2, ease: "back" }]), { z: 0 }), h = handOf(b, 1); return { cast: [b, A(t, "sindri", F + 0.98, pose({ lean: 0.1, hands: [[-54, -20], [60, -56]], mood: "grin", head: 0.08 * Math.sin(t * 7) }), { z: 0.5, flip: true })], things: jar(h[0] + 0.06, h[1] + 0.12, -0.08, 0) }; };
const madeAt = (t: number): Scene => {
  const hit = [cutMade + 0.35, cutMade + 0.8, reveal - 0.35], open2 = t > reveal - 0.3, s = Math.sin(t * 5);
  const sw = hit.map((a): PoseKey[] => [{ t: a - 0.17, p: pose({ lean: -0.22, hands: [[-60, -30], [-20, -176]], hold: [null, hold("sledge", -0.5)], front: 0, mood: "strain" }), dur: 0.17 }, { t: a, p: pose({ lean: 0.26, crouch: 14, hands: [[-60, -30], [84, -70]], hold: [null, hold("sledge", 1.25)], mood: "roar" }), dur: 0.07, ease: "snap" }]).flat();
  const d = A(t, "sindri", F + 1.0, keys(t, [...[{ t: 0, p: pose({ lean: -0.2, hands: [[-60, -30], [-20, -170]], hold: [null, hold("sledge", -0.5)], front: 0, mood: "strain" }) }], ...sw, { t: reveal + 0.05, p: pose({ lean: 0.08, hands: [[-54, -10], [74, -150]], mood: "grin" }), dur: 0.22, ease: "back" }]), { z: 0.3, flip: true });
  const b = A(t, "brokk", F - 0.92, keys(t, [{ t: 0, p: pose({ lean: 0.1, hands: [[-50, -30], [60, -40]], mood: "strain" }) }, { t: reveal + 0.05, p: pose({ lean: 0.02, hands: [[-54, -10], [74, -150]], mood: "grin" }), dur: 0.22, ease: "back" }]), { z: 0.3 });
  const things: Card[] = []; if (open2) { const p = handOf(b, 1), q = handOf(d, 1); things.push(shine((p[0] + q[0]) / 2, p[1] - 0.05, 0.25, 1.4, 0.6 + 0.1 * s), ribbonCard(sag(p, q, 0.22 + 0.05 * s, t), 0.15, 10), ribbonCard([p, [p[0] - 0.1, p[1] - 0.3], [p[0] - 0.02, p[1] - 0.62 + 0.03 * s]], 0.14, 9), ribbonCard([q, [q[0] + 0.1, q[1] - 0.3], [q[0] + 0.02, q[1] - 0.62 - 0.03 * s]], 0.14, 9)); } else things.push(shine(F + 0.05, 1.0, 0.25, 0.9, 0.7, "255,190,110"), thing(F + 0.05, 0.92, 0.3, 1, () => shape([[-34, 8], [-20, -10], [22, -10], [36, 8]], "#ffd9a0", { w: 5, sh: 0 }), { mode: "hard" }));
  return { cast: [b, d], things };
};
// ---- 10. the island ----
const IW = I + 1.85;
const isleAt = (t: number): Scene => { // he smells the ribbon, and a trick
  const near = smooth(between(t, sniff - 0.4, sniff + 0.3)), no = t > nope, w: Wf = { x: IW + 0.25 - 0.3 * near + (no ? 0.25 * smooth(between(t, nope, nope + 0.25)) : 0), z: 0.5, s: 2.1, flip: true, k: wk(t, { mood: "wary", crouch: 0.35, head: 0.28 - (no ? 0.42 * smooth(between(t, nope, nope + 0.3)) : 0) + (t > sniff && !no ? 0.05 * Math.sin(t * 14) : 0), tail: -0.3 }) };
  const tug = Math.sin(t * 7), od = A(t, "odin", I - 2.05, pose({ lean: 0.06, hands: [[-50, -40], [84, -92 + 3 * tug]], mood: "grin", sweat: (t * 0.7) % 1 }), { z: 0.2 }), fr = A(t, "freyr", I - 0.72, pose({ lean: 0.02, hands: [[-54, -20], [40, -100 - 3 * tug]], mood: "grin", look: no ? 1 : 0 }), { z: 1.0, flip: true }), a = handOf(od, 1), b = handOf(fr, 1);
  const th = A(t, "thor", I - 2.3, pose({ lean: 0.1 * tug, crouch: 16, hands: [[-60, -90], [60, -90]], front: 2, mood: "strain", sweat: 0.5 }), { z: 2.4, shadow: 0.8 });
  return { cast: [th, fr, od], things: [...wolf(w), shine((a[0] + b[0]) / 2, a[1] - 0.05, 0.1, 0.8, 0.35), ribbonCard(sag(a, [L(a[0], b[0], 0.96), b[1]], 0.2, t), 0.15, 13), ribbonCard(sag(handOf(th, 0), handOf(th, 1), 0.02, t), 2.3, 8)] };
};
const dealAt = (t: number): Scene => { const s = (i: number) => Math.sin(t * 6 + i * 2), g = (i: number, h: P2) => keys(t, [{ t: 0, p: pose({ lean: 0.04 * s(i), hands: [[-54, -10], h], mood: "calm" }) }, { t: sweet + 0.07 * i, p: pose({ lean: 0.06, head: 0.05 * s(i), hands: [[-60, -30], [h[0] + 10, h[1] - 20 + 6 * s(i)]], mood: "grin", sweat: (t * 0.8 + 0.3 * i) % 1 }), dur: 0.12, ease: "back" }]);
  return { cast: [A(t, "thor", I - 1.55, g(0, [58, -30]), { z: 0.7 }), A(t, "freyja", I + 0.5, g(1, [40, -60]), { z: 1.1 }), A(t, "lokiClean", I + 1.35, g(2, [44, -84]), { z: 0.5, flip: true }), A(t, "odin", I - 0.45, keys(t, [{ t: 0, p: pose({ lean: 0.08, hands: [[-60, -20], [84, -90 + talk(t)]], mood: "calm" }) }, { t: sweet, p: pose({ lean: 0.02, hands: [[-84, -80], [84, -84]], mood: "grin", sweat: (t * 0.8) % 1 }), dur: 0.2, ease: "back" }]), { z: 0 })], things: [] }; };
const mouthAt2 = (t: number): Scene => { const o = smooth(between(t, open, open + 0.45)), talkj = t < open ? 0.2 * Math.max(0, Math.sin(t * 13)) * (t > cutMouth + 0.2 ? 1 : 0) : 0; return { cast: [], things: wolf({ x: IW, z: 0.5, s: 2.1, flip: true, k: wk(t, { mood: "wary", crouch: 0.4, head: 0.14 - 0.06 * o + 0.03 * Math.sin(t * 3), jaw: Math.max(talkj, o * (0.92 + 0.05 * Math.sin(t * 5))), tail: -0.2, fetter: "none" }) }) }; };
const busyAt = (t: number): Scene => {
  const s = (i: number) => Math.sin(t * 4.4 + i * 1.7), stare = (i: number) => pose({ lean: -0.02, head: 0.02, hands: [[-56, -10], [56, -14]], mood: i % 2 ? "worried" : "shock", look: s(i) > 0 ? 1 : -1 });
  const k = (i: number, p: Pose) => keys(t, [{ t: 0, p: stare(i) }, { t: busy + 0.13 * i, p, dur: 0.22, ease: "back" }]);
  return { cast: [A(t, "thor", I - 1.5, k(0, pose({ head: 0.12, hands: [[-56, -20], [40, -62]], hold: [null, hold("comb", 0.6, 0.8)], mood: "calm", look: s(0) })), { z: 0.3, flip: s(0) < -0.2 && t < busy }), A(t, "odin", I - 0.55, k(1, pose({ head: -0.34, lean: -0.08, hands: [[-60, -10], [58, -186]], mood: "calm" })), { z: 0.9, flip: s(1) < 0 && t < busy }), A(t, "heimdall", I + 0.45, k(2, pose({ lean: 0.12, head: 0.18, hands: [[20, -60], [58, -66]], hold: [null, hold("gjallarhorn", 0.3)], front: 2, mood: "calm" })), { z: 0.9, flip: s(2) < 0 && t < busy }),
    A(t, "lokiClean", I + 1.4 + 2.2 * smooth(between(t, busy + 0.9, busy + 2.6)), t > busy + 0.9 ? { ...walk((t - busy) * 1.6), lean: 0.28, crouch: 26, hands: [[-20, -90], [40, -96]], mood: "smug" } : k(3, pose({ hands: [[-24, -56], [32, -60]], front: 2, mood: "smug" })), { z: 0.2 })], things: [] };
};
/** the bound wolf with the hand in his mouth: u = how hard he pulls, 0..1 */
const HAND = 0.7;
const boundWolf = (t: number, pull: number, o: Partial<Wolf> = {}): Wf => ({ x: IW + 0.05 * pull * Math.sin(t * 31), y: 0.06 * pull * Math.abs(Math.sin(t * 17)), z: 0.5, s: 2.1, flip: true, k: wk(t, { mood: "wary", crouch: 0.75 - 0.1 * pull * (0.6 + 0.4 * Math.sin(t * 9)), head: 0.1 + 0.05 * pull * Math.sin(t * 13), jaw: 0.5, tail: 0.1 + pull * 0.6 * Math.sin(t * 12), fetter: "ribbon", ...o }) });
const TX = (w: Wf) => jawOf(w, HAND)[0] - 0.68;
const pledge = (t: number, w: Wf, p: Partial<Pose>, who: CastName = "tyr"): Scene => { const m = jawOf(w, HAND), x = L(TX(boundWolf(0, 0)), m[0] - 0.66, 0.8), ty = A(t, who, x, pose({ lean: 0.05, crouch: 5, mood: "calm", hands: [[-56, -14], [0, 0]], ...p }), { z: 0.3, still: 0.3 }); ty.p = arms(who, { ...ty.p, hands: [ty.p.hands[0], to(who, x, m)] }); ty.p.elbow = [ty.p.elbow[0], 1]; return { cast: [ty], things: [shadow(w.x, w.z, 4.6, 0.55), wolfCard(w, "back"), wolfCard(w, "front", -0.3)] }; };
const watchers = (t: number, p: (i: number) => Pose, off = 0): Actor[] => ([["odin", -2.75, 5.2], ["thor", -1.95, 5.6], ["heimdall", 1.6, 6.6], ["freyr", 2.6, 6.2]] as [CastName, number, number][]).map(([w, x, z], i) => A(t, w, I + x - off * (i < 2 ? 0.45 : -0.3), p(i), { z, y: 0.75, shadow: 0, seed: i, flip: i > 1 }));
const tyrAt = (t: number): Scene => {
  const w = boundWolf(t, 0, { jaw: 0.95, fetter: "ribbon" }), x1 = TX(boundWolf(0, 0)), x = L(x1 - 2.3, x1, smooth(between(t, cutTyr - 0.1, handIn - 0.55))), going = t < handIn - 0.55, put = smooth(between(t, handIn - 0.5, handIn)), m = jawOf(w, HAND), sc = pledge(t, w, {});
  const ty = A(t, "tyr", x, going ? walk((x - x1) / (WALK_STRIDE * SU), { mood: "calm" }) : pose({ lean: 0.03, crouch: 6, hands: [[-56, -14], [56, -30]], mood: "calm" }), { z: 0.3, still: 0.3 });
  if (put > 0) { const e = to("tyr", x, m); ty.p = { ...ty.p, hands: [ty.p.hands[0], [L(56, e[0], put), L(-30, e[1], put)]], elbow: [ty.p.elbow[0], 1] }; }
  return { cast: [...watchers(t, (i) => fearP(t, i)), ty], things: sc.things };
};
const pullOf = (t: number) => (t > pull1 && t < pull1 + 0.8 ? Math.sin(Math.PI * between(t, pull1, pull1 + 0.8)) ** 0.5 * 0.7 : t > pull2 - 0.1 && t < tight + 0.8 ? Math.min(1, (t - pull2 + 0.1) * 3) * (1 - smooth(between(t, tight + 0.3, tight + 0.8))) : 0);
const pullAt = (t: number): Scene => { const f = pullOf(t), s = pledge(t, boundWolf(t, f, { mood: f > 0.15 ? "angry" : "wary", jaw: 0.5 + 0.03 * Math.sin(t * 20) * f }), { mood: f > 0.4 ? "strain" : f > 0.1 ? "worried" : "calm", crouch: 6 + 2 * f, sweat: (t * 0.8) % 1 }); s.cast.unshift(...watchers(t, (i) => fearP(t, i, f > 0.1 ? {} : { mood: "worried", lean: 0 }))); if (f > 0.1) s.things.push(shine(IW + 0.1, 1.2, 0.1, 2.1, 0.34 * f)); return s; };
const waitAt = (t: number): Scene => { const s = pledge(t, boundWolf(t, 0, { mood: t > cutWait + 2.2 ? "sad" : "calm", blink: (t - cutWait) % 1.7 < 0.14 ? 1 : 0, head: 0.1 + 0.03 * Math.sin(t * 1.5) }), { mood: "worried", look: Math.sin(t * 2.3) > 0 ? 1 : -1, sweat: (t * 0.7) % 1 }); s.cast.unshift(...watchers(t, () => pose({ hands: [[-24, -60], [30, -62]], front: 2, mood: "calm", look: 1 }))); return s; };
const laughAt = (t: number): Scene => { const on = t > laugh, p = (i: number) => (on ? laughP(t, i) : pose({ lean: 0.04, crouch: 12, hands: [[-30, -50], [18, -106]], mood: "strain" })); return { cast: [A(t, "thor", I - 1.5, p(0), { z: 0.3 }), A(t, "odin", I - 0.5, p(1), { z: 0.8 }), A(t, "freyr", I + 0.5, p(2), { z: 0.8, flip: true }), A(t, "heimdall", I + 1.45, p(3), { z: 0.3, flip: true })], things: [] }; };
const payAt = (t: number): Scene => {
  if (t < bite) { const angry = t > know + 0.3, tense = smooth(between(t, know, bite)), s = pledge(t, boundWolf(t, 0, { mood: angry ? "angry" : "sad", blink: 0, jaw: 0.5 - 0.06 * tense, head: 0.1 + 0.012 * tense * Math.sin(t * 34) }), { mood: angry ? "shock" : "worried", blink: 0, crouch: 6 + 4 * tense, sweat: (t * 0.9) % 1 }); return s; }
  // the jaws are shut: no wound is ever shown, only the empty sleeve, tied up
  const w = boundWolf(t, 0, { mood: "angry", jaw: 0, head: 0.1 - 0.16 * smooth(between(t, bite, bite + 0.3)), blink: 0 }), u = between(t, bite, bite + 0.3), x = TX(boundWolf(0, 0)) - 0.35 * smooth(u);
  const ty = A(t, "tyrOne", x, keys(t, [{ t: 0, p: pose({ lean: -0.4, crouch: 24, feet: [[-50, 0], [40, 0]], hands: [[-84, -90], [46, -96]], mood: "pain" }) }, { t: after + 0.2, p: pose({ lean: 0.06, crouch: 14, head: 0.14, hands: [[34, -64], [22, -70]], front: 2, mood: "strain" }), dur: 0.35 }, { t: after + 1.1, p: pose({ lean: 0, crouch: 6, head: 0, hands: [[-56, -14], [40, -70]], mood: "calm" }), dur: 0.5 }]), { z: 0.2 });
  return { cast: [ty], things: [shadow(w.x, w.z, 4.6, 0.55), wolfCard(w)] };
};
// ---- 11. the rock ----
const RX = I - 1.15;
const tieAt = (t: number): Scene => {
  const hits = [peg1, peg2, peg3], deep = hits.reduce((a, h) => a + 0.24 * smooth(between(t, h, h + 0.05)), 0), top = 1.62 - deep;
  const sw = hits.map((a): PoseKey[] => [{ t: a - 0.28, p: pose({ lean: -0.3, crouch: 10, hands: [[-10, -180], [-30, -196]], front: 2, hold: [null, hold("sledge", -0.7, 1.5)], mood: "strain" }), dur: 0.26 }, { t: a, p: pose({ lean: 0.34, crouch: 20, hands: [[60, -96], [84, -100]], front: 2, hold: [null, hold("sledge", 1.35, 1.5)], mood: "roar" }), dur: 0.07, ease: "snap" }, { t: a + 0.1, p: pose({ lean: 0.34, crouch: 20, hands: [[60, -96], [84, -100]], front: 2, hold: [null, hold("sledge", 1.35, 1.5)], mood: "roar" }), dur: 0.02 }]).flat();
  const w: Wf = { x: I + 2.35, z: 0.9, s: 2.1, flip: true, k: wk(t, { mood: "angry", crouch: 1, head: 0.12 + 0.05 * Math.sin(t * 7), jaw: 0.14 + 0.14 * Math.sin(t * 9), tail: -0.5, fetter: "ribbon" }) };
  return { cast: [A(t, "thor", RX - 1.05, keys(t, [{ t: 0, p: pose({ lean: -0.2, hands: [[-10, -170], [-30, -190]], front: 2, hold: [null, hold("sledge", -0.6, 1.5)], mood: "strain" }) }, ...sw]), { z: 0.0, still: 0.3 })], things: [...wolf(w), chainCard([[RX + 0.25, top - 0.45], [I + 0.3, 0.35], [I + 1.2, 0.45], [I + 1.7, 0.8]], 0.3, 12), thing(RX, top - 0.7, 0.35, 3, () => shape([[-46, 90], [-52, 10], [-44, -58], [-14, -72], [30, -68], [48, -40], [54, 20], [44, 90]], "#7c88b0", { sm: false, w: 7 }))] };
};
const killAt = (t: number): Scene => {
  const s = Math.sin(t * 7), halt = t > stop, w: Wf = { x: I + 2.6, z: 0.8, s: 2.1, flip: true, k: wk(t, { mood: halt ? "calm" : "angry", crouch: 1, head: 0.06, tail: -0.5, fetter: "ribbon" }) };
  const th = keys(t, [{ t: 0, p: pose({ lean: -0.2, crouch: 12, hands: [[-10, -176], [-20, -196]], front: 2, hold: [null, hold("sledge", -0.3, 1.4)], mood: "angry" }) }, { t: stop + 0.25, p: pose({ lean: -0.06, hands: [[-20, -150], [-10, -170]], front: 2, hold: [null, hold("sledge", -0.2, 1.4)], mood: "shock" }), dur: 0.2 }, { t: stop + 1.5, p: pose({ lean: 0.04, head: 0.18, hands: [[-60, 0], [64, 0]], hold: [null, hold("sledge", 2.4, 1.4)], mood: "worried" }), dur: 0.4 }]);
  const od = keys(t, [{ t: 0, p: calmP({ mood: "worried" }) }, { t: stop, p: pose({ lean: 0.08, crouch: 10, hands: [[-60, -20], [104, -120]], mood: "angry" }), dur: 0.16, ease: "back" }, { t: stop + 1.2, p: pose({ lean: 0, head: -0.06, hands: [[-74, -110 + 5 * s], [60, -40]], mood: "calm" }), dur: 0.35 }]);
  return { cast: [A(t, "thor", I - 0.35, th, { z: 0.2 }), A(t, "odin", I - 1.75, od, { z: 0.0 })], things: wolf(w) };
};
// ---- 12. the end of the world ----
const doomAt = (t: number): Scene => { const f = t > free, u = t - free, k = f ? 0 : smooth(between(t, cutDoom + 0.2, free)), w: Wf = { x: I + 0.75 + (f ? 0 : 0.04 * k * Math.sin(t * 40)), y: f ? 0.5 * Math.max(0, Math.sin(Math.min(1, u / 0.45) * Math.PI)) : 0, z: 0.8, s: 2.5, flip: true, k: wk(t, { mood: "angry", blink: 0, crouch: f ? 0.1 * Math.exp(-u * 3) : 0.95 - 0.35 * k, head: f ? -0.5 + 0.03 * Math.sin(t * 20) : 0.2, jaw: f ? 0.95 : 0.2 * k, tail: f ? 0.9 : -0.2, fetter: f ? "none" : "ribbon", step: f && u < 0.45 ? 0.25 : 0 }) };
  const rag = f ? Array.from({ length: 9 }, (_, i) => { const v = Math.min(u, 1.4), x = w.x - 0.4 + (rnd(i, 1) - 0.5) * 6 * v, y = 1.3 + (2 + 3.4 * rnd(i, 2)) * v - 3 * v * v; return y < 0.05 ? null : thing(x, y, -0.2 - 0.03 * i, 1, () => { line([[-26, 0], [-8, -12], [8, 10], [28, -4]], INK, 15); line([[-26, 0], [-8, -12], [8, 10], [28, -4]], "#f3e6ff", 9); }, { rot: 4 * v + i, mode: "hard" }); }).filter((c): c is Card => !!c) : [];
  return { cast: [], things: [...wolf(w), ...rag] }; };
const odinAt = (t: number): Scene => {
  const c = t > swallow, near = smooth(between(t, cutOdin, swallow)), w: Wf = { x: I + 2.5 - 1.15 * near ** 2, z: 0.5, s: 2.9, flip: true, k: wk(t, { mood: "angry", blink: 0, crouch: L(0.42, 0.8, near), head: L(0.0, 0.24, near), jaw: c ? 0 : L(0.7, 1, near), tail: 0.5 }) };
  const od = A(t, "odin", I - 1.0, pose({ lean: L(0.1, -0.12, near), crouch: 14, feet: [[-54, 0], [44, 0]], hands: [[-70, -60], [84, -84]], hold: [null, hold("gungnir", 1.25)], mood: near > 0.7 ? "shock" : "angry" }), { z: 0.3 });
  const things = [shadow(w.x, w.z, 6, 0.55), wolfCard(w, "back"), wolfCard(w, "front", -0.35)];
  if (c) { const v = Math.max(0, t - hat), y = Math.max(0.16, 3.4 - 1.5 * v), x = I - 1.15 + 0.35 * Math.sin(v * 3.4) * (y > 0.17 ? 1 : 0.55); things.push(thing(x, y, 0.0, 2, scaled(0.6, () => { shape([[-92, 24], [-52, 8], [0, 2], [52, 6], [96, 34], [54, 26], [0, 22], [-52, 26]], "#59627c", { w: 6 }); shape([[-42, 12], [-40, -18], [-26, -30], [2, -22], [28, -30], [42, -16], [44, 12], [0, 18]], "#59627c", { sm: false, w: 6 }); line([[-41, 5], [2, 11], [43, 5]], "#c9a24a", 8); }), { rot: 0.3 * Math.sin(v * 3.4 + 1) })); }
  return { cast: c ? [] : [od], things };
};
/** what Tyr remembers: the puppy he used to feed */
const memoryCard = (t: number, k: number): Card => thing(I - 0.55, 3.9 + 0.04 * Math.sin(t * 2), 0.2, 3.4, scaled(k, () => {
  const g = ctx(); shape(Array.from({ length: 30 }, (_, i): P2 => { const a = (i / 30) * 6.283, q = 1 + 0.07 * Math.abs(Math.sin(a * 4.5 + 0.2 * Math.sin(t * 2))); return [118 * q * Math.cos(a), 92 * q * Math.sin(a)]; }), "#fff3d2", { w: 7, sh: 0 });
  ell(0, 60, 84, 12, "#cfe0a0", 0); g.save(); g.translate(6, 58 - 5 * Math.abs(Math.sin(t * 7))); g.scale(-0.62, 0.62); drawWolf(g, -1, wk(t, { age: 0, mood: "happy", tail: wag(t), head: -0.1, jaw: 0.3 + 0.3 * Math.sin(t * 9) })); g.restore();
}), { mode: "hard" });
// ---- 13. the end: Tyr comes with a ham, as he always did ----
const endAt = (t: number): Scene => {
  const x1 = I - 1.35, x = L(x1 - 1.6, x1, smooth(between(t, cutEnd - 0.1, cutEnd + 1.5))), u = t - cutEnd, look = smooth(between(t, made, made + 0.6)), w: Wf = { x: I + 2.05, z: 0.6, s: 2.1, flip: true, k: wk(t, { mood: "sad", crouch: 1, head: 0.2 - 0.24 * look, tail: -0.8, fetter: "ribbon", blink: t % 2.2 < 0.16 ? 1 : 0 }) };
  const ty = A(t, "tyrOne", x, u < 1.4 ? walk((x + 400) / (WALK_STRIDE * SU), { mood: "calm", hands: [[-60, -20], [34, -60]] }) : pose({ lean: 0.02, crouch: 7, head: 0.12, hands: [[-60, 0], [34, -60]], mood: "worried" }), { z: 0.2 }), h = handOf(ty, 0), g = smooth(between(t, made - 0.3, made + 0.9));
  return { cast: [ty], things: [...wolf(w), thing(h[0], h[1] - 0.22, 0.1, 1.4, scaled(0.5, ham()), { rot: 0.1 * Math.sin(t * 6) }), ...(g > 0 ? [shine(I - 0.55, 3.9, 0.3, 1.9, 0.4 * g, "255,220,140"), ...[0, 1].map((n) => thing(I - 1.12 + 0.16 * n, 2.32 + 0.3 * n, 0.15, 0.6, scaled(g, () => ell(0, 0, 8 + 5 * n, 7 + 5 * n, "#fff3d2", 5)), { mode: "hard" })), memoryCard(t, g)] : [])] };
};
// ---- the opening ----
const openAtScene = (u: number): Scene => { const t = u, s = pledge(t, boundWolf(t, 0, { mood: "wary", jaw: 0.5 + 0.03 * Math.sin(t * 4), blink: t > 1.55 && t < 1.7 ? 1 : 0, head: 0.1 + 0.02 * Math.sin(t * 3) }), { mood: u < 2.3 ? "worried" : "shock", crouch: 7, look: u < 1.2 ? -1 : 1, sweat: (t * 0.9) % 1 }); const off = smooth(between(u, 0.4, 3.2)); s.cast.unshift(...watchers(t, (i) => fearP(t, i, { feet: [[-34 + 10 * Math.sin(t * 9 + i), 0], [34 + 10 * Math.sin(t * 9 + i), 0]] }), off)); return s; };

const sceneOf = (t: number): Scene => {
  if (t >= OXT) return openAtScene(t - OXT);
  const S0: [number, (t: number) => Scene][] = [[cutLoki, pupAt], [cutGrow, lokiAt], [cutFeed, growAt], [cutProph, feedAt], [cutChain, prophAt], [cutBig, chain1At], [cutWorry, chain2At], [cutForge, worryAt], [cutCat, forgeAt], [cutLady, catAt], [cutRoot, ladyAt], [cutBear, rootAt], [cutFish, bearAt], [cutBird, fishAt], [cutQuiet, birdAt], [cutUsed, quietAt], [cutMade, usedAt], [cutIsle, madeAt],
    [cutDeal, isleAt], [cutMouth, dealAt], [cutBusy, mouthAt2], [cutTyr, busyAt], [cutPull, tyrAt], [cutWait, pullAt], [cutLaugh, waitAt], [cutExcept, laughAt], [cutPay, (q) => payAt(Math.min(q, know - 0.01))], [cutTie, payAt], [cutKill, tieAt], [cutDoom, killAt], [cutOdin, doomAt], [cutEnd, odinAt]];
  for (const [end, fn] of S0) if (t < end) return fn(t);
  return endAt(t);
};
let memoT = NaN, memo: Scene = { cast: [], things: [] };
/** the scene of second t; the cards are copied, because the card engine crops them */
const scene = (t: number) => { if (t !== memoT) { memoT = t; memo = sceneOf(t); } return memo; };
export const castAt = (t: number): Actor[] => (thumbOn ? THUMB.scene().cast : scene(t).cast);
export const thingsAt = (t: number): Card[] => (thumbOn ? THUMB.scene().things : scene(t).things).map((c) => ({ ...c }));

// ---------------- effects ----------------
export const burstsAt = (t0: number): Burst[] => {
  const out: Burst[] = [], add = (kind: Burst["kind"], at: number, life: number, x: number, y: number, z: number, r: number, o: Partial<Burst> = {}) => { if (t0 >= at && t0 < at + life) out.push({ kind, x, y, z, r, t: (t0 - at) / life, seed: Math.round(at * 100), ...o }); };
  if (t0 >= OXT || thumbOn) return out;
  add("dust", back + 0.35, 0.45, Y - 0.2, 0.05, -0.1, 0.7);
  [grow1, grow2, grow3, grow4].forEach((g, i) => { add("ring", g, 0.4, Y + 0.7, 0.8 + 0.25 * i, 0.1, 1.2 + 0.4 * i, { col: "255,235,180" }); add("dust", g, 0.5, Y + 0.7, 0.05, 0.0, 0.9 + 0.3 * i); });
  { const m = jawOf(feedWolf(snap + 0.05), 0.8); add("hit", snap, 0.2, m[0], m[1], -0.1, 0.45); }
  add("ring", vision, 0.5, Y + 0.12, 3.45, 0.5, 2.6, { col: "255,150,90" }); add("ring", crush, 0.5, Y + 0.12, 3.45, 0.4, 3.0, { col: "255,120,70" });
  for (const [k, r] of [[kick1, 1], [kick2, 1.4]]) { const x = Y + 0.3; add("hit", k, 0.26, x, 1.3, -0.3, 1.2 * r); add("ring", k, 0.5, x, 1.3, -0.3, 3 * r, { col: "255,230,170" }); add("sparks", k, 0.55, x, 1.3, -0.35, 2.4 * r, { n: 28 }); add("dust", k + 0.02, 0.7, x, 0.05, -0.2, 1.8 * r); add("dust", k + 0.5, 0.5, x, 0.05, -0.2, 1.3 * r); }
  add("dust", proud, 0.4, Y - 1.8, 1.9, -0.3, 0.5); if (t0 > proud && t0 < cutWorry) out.push({ kind: "stars", x: Y - 1.86, y: 2.2, z: -0.25, r: 0.42, t: t0, seed: 4 });
  add("ring", idea, 0.4, F - 1.0, 1.9, 0.6, 1.0, { col: "255,235,180" }); add("sparks", idea, 0.4, F - 1.0, 1.9, 0.1, 1.1, { n: 14 });
  add("hit", pluck, 0.18, Y - 17.05, 1.15, -0.2, 0.3);
  for (const c of [chip - 0.55, chip, chip + 0.5]) { add("hit", c, 0.2, R + 0.12, 1.35, -0.1, 0.45); add("stones", c, 0.6, R + 0.15, 1.3, -0.1, 0.9, { n: 7 }); }
  add("dust", cutFish + 0.05, 0.5, N - 0.6, -0.05, 0.2, 0.9); add("hit", spit + 0.22, 0.18, B - 8.15, 1.45, -0.2, 0.32);
  add("ring", boo, 0.35, Y + 2.0, 1.6, 0.7, 1.5, { col: "255,240,200" }); add("dust", boo + 0.58, 0.4, Y + 2.0, 0.05, 0.0, 0.8);
  for (const c of [cutMade + 0.35, cutMade + 0.8, reveal - 0.35]) { add("sparks", c, 0.4, F + 0.05, 1.0, 0.1, 1.5, { n: 20 }); add("hit", c, 0.16, F + 0.05, 1.0, 0.1, 0.4); } add("ring", reveal - 0.33, 0.6, F + 0.05, 1.2, 0.1, 2.8, { col: LAV }); for (let i = 0; i < 4; i++) add("dust", reveal - 0.33 + 0.03 * i, 0.5, F - 0.6 + 0.45 * i, 0.9, -0.1, 0.7, { n: 6 });
  add("dust", nope, 0.4, I + 1.0, 0.05, 0.2, 0.9); add("ring", open + 0.1, 0.5, I - 0.4, 2.1, 0.0, 1.9, { col: "255,150,120" });
  add("dust", handIn - 0.05, 0.3, I - 1.1, 0.05, 0.1, 0.4);
  for (const p of [pull1, pull1 + 0.3, pull2, pull2 + 0.35, pull2 + 0.7, tight]) { add("dust", p, 0.5, I + 1.0, 0.05, 0.1, 1.3); add("ring", p, 0.4, IW, 1.3, 0.1, 1.7, { col: LAV }); } add("sparks", tight, 0.5, IW, 1.2, 0.0, 1.8, { n: 22 });
  add("ring", laugh, 0.35, I, 1.6, 0.1, 1.8, { col: "255,240,200" });
  add("ring", bite, 0.45, I - 0.7, 1.75, -0.1, 2.6, { col: "255,255,255" }); add("hit", bite, 0.2, I - 0.75, 1.75, -0.2, 0.9); add("dust", bite + 0.2, 0.45, I - 1.7, 0.05, 0, 0.9);
  for (const p of [peg1, peg2, peg3]) { add("hit", p, 0.22, RX - 0.05, 1.6 - (p > peg1 ? 0.24 : 0) - (p > peg2 ? 0.24 : 0), -0.1, 0.65); add("stones", p, 0.7, RX, 0.4, -0.1, 1.2, { n: 10 }); add("dust", p, 0.55, RX, 0.05, -0.1, 1.2); add("ring", p, 0.4, RX, 1.3, 0.6, 1.8, { col: "255,230,180" }); }
  add("ring", stop, 0.35, I - 1.0, 1.7, -0.1, 1.1, { col: "255,240,200" });
  add("hit", free, 0.26, I + 0.6, 1.5, -0.3, 1.5); add("ring", free, 0.6, I + 0.6, 1.5, -0.3, 4.2, { col: "255,170,110" }); add("sparks", free, 0.6, I + 0.6, 1.5, -0.35, 3.2, { n: 34 }); add("dust", free + 0.42, 0.7, I + 0.6, 0.05, -0.2, 2.2);
  add("hit", swallow, 0.22, I - 0.95, 1.9, -0.3, 1.1); add("ring", swallow, 0.5, I - 0.95, 1.9, -0.3, 3.2, { col: "255,210,170" }); add("dust", swallow + 0.05, 0.6, I - 1.0, 0.05, -0.1, 1.8);
  return out;
};

// ---------------- light on the cast ----------------
export const cardLight = (a: { x?: number; flash?: number; dark?: boolean }, t: number): CardLight => {
  const name = lightAt(t), f = flashAt(t), x = a.x ?? 0;
  if (name === "day") return { amb: [1.04, 1.0, 0.95], rim: [1.3, 1.05, 0.6], rimDir: [0.7, 0.7], rimW: 9, flash: a.flash };
  if (name === "golden") return { amb: [1.02, 0.9, 0.82], rim: [2.1, 1.15, 0.45], rimDir: [0.6, 0.7], rimW: 12, flash: a.flash };
  if (name === "storm") return { amb: [0.92 + 0.6 * f, 0.96 + 0.6 * f, 1.1 + 0.6 * f], rim: [0.9 + f, 1.2 + f, 1.9 + f], rimDir: [-0.5, 0.8], rimW: 11, flash: a.flash };
  const n = Math.sin(t * 13) * 0.5 + Math.sin(t * 29) * 0.3; let q = FIRES[0]; for (const k of FIRES) if (Math.abs(k.x - x) < Math.abs(q.x - x)) q = k;
  return { amb: [1.0, 0.86, 0.8], rim: [2.1, 1.05, 0.4], rimDir: [q.x > x ? 0.7 : -0.7, 0.6], rimW: 11, key: { at: [q.x, 1.4, 0], col: [0.5 + 0.07 * n, 0.26 + 0.03 * n, 0.07], r: 2.8 }, flash: a.flash };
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
  cut(0, Y + 0.1, 0.62, 4.8, 0.8, 0.2, 0.03), cut(cutLoki, Y + 0.0, 1.35, 6.6, -0.9, 0.1, 0.03), go(shrug - 0.1, 0.6, Y + 0.1, 1.4, 6.6, 0.6, 0, -0.03),
  cut(cutGrow, Y - 0.2, 1.4, 7.4, 0.9, 0, 0.03), go(grow2 - 0.1, 0.5, Y + 0.0, 1.6, 8.8, -0.4, -0.2, -0.02), go(grow3 + 0.3, 0.5, Y + 0.05, 1.95, 10.6, 0.5, -0.5, 0.04),
  cut(cutFeed, Y - 0.1, 1.75, 9.8, -0.9, 0, 0.03, 0.04), go(give - 0.35, 0.7, Y - 0.35, 1.75, 7.6, 0.6, 0, -0.03, 0.05), go(pat - 0.4, 0.8, Y - 0.35, 1.8, 6.9, -0.4, 0, 0.02),
  cut(cutProph, Y - 0.2, 1.6, 7.0, 0.9, -0.2, 0.03), go(vision - 0.1, 0.8, Y + 0.1, 2.55, 9.6, -0.6, -0.8, -0.03, 0.05), go(crush - 0.1, 0.25, Y + 0.1, 2.7, 8.6, 0.3, -0.8, 0.05),
  cut(cutChain, Y - 0.6, 1.8, 11.4, 0.9, 0, 0.03, 0.03), go(asked - 0.1, 0.8, Y - 0.1, 1.95, 11.2, -0.8, -0.2, -0.03, 0.03), go(kick1 - 0.05, 0.25, Y + 0.0, 2.1, 12.0, 0.5, -0.5, 0.05, 0.03),
  cut(cutBig, Y - 0.05, 2.15, 12.4, -1.0, -0.2, 0.03, 0.03), go(dare, 0.9, Y - 0.1, 2.3, 12.2, 0.8, -0.5, -0.03, 0.03), go(kick2 - 0.04, 0.25, Y, 2.3, 12.9, -0.4, -0.8, 0.05, 0.02), go(proud + 0.15, 0.9, Y - 1.0, 1.9, 8.8, 0.5, -0.1, -0.03, 0.06),
  cut(cutWorry, Y, 1.5, 9.2, -0.8, 0, 0.03), cut(cutForge, F, 1.25, 7.0, 0.9, 0.3, 0.03), go(idea - 0.2, 0.6, F, 1.4, 7.0, -0.5, 0.1, -0.03),
  { t: cutCat, d: 0, s: (t) => { const x = L(Y - 9.9, Y - 7.7, between(t, cutCat, cutLady)); return S({ x: x - 0.75, y: 1.2, d: 8.0, px: 0.7, py: 0.1, roll: 0.02 }); } }, cut(cutLady, Y - 16.95, 1.4, 6.0, -0.6, 0, -0.03, 0.1), cut(cutRoot, R - 0.25, 1.75, 7.4, 0.8, -0.5, 0.03, 0.06), cut(cutBear, B - 0.15, 1.65, 8.6, -0.7, -0.3, -0.03, 0.08), cut(cutFish, N - 0.1, 0.85, 7.4, 0.7, 0.3, 0.03, 0.08), cut(cutBird, B - 8.8, 1.45, 6.2, -0.6, 0, -0.03, 0.06),
  cut(cutQuiet, Y + 1.25, 1.35, 6.8, 0.8, 0, 0.03), cut(cutUsed, F + 0.1, 1.25, 5.9, -0.7, 0.1, 0.03, 0.08), cut(cutMade, F, 1.35, 6.9, 0.9, 0.2, 0.03), go(reveal - 0.3, 0.6, F + 0.03, 1.35, 5.4, -0.5, 0, -0.03, 0.05),
  cut(cutIsle, I - 0.4, 1.8, 10.0, 0.9, -0.1, 0.03, 0.04), go(sniff - 0.3, 0.9, I - 0.65, 1.8, 9.0, -0.7, 0, -0.03, 0.04), cut(cutDeal, I - 0.1, 1.55, 8.4, 0.9, 0, 0.03, 0.05), go(sweet - 0.1, 0.5, I - 0.35, 1.7, 6.6, -0.5, 0, -0.03),
  cut(cutMouth, I + 0.5, 2.1, 7.8, -0.9, 0, 0.03, 0.05), go(open - 0.1, 0.6, I + 0.05, 2.0, 5.9, 0.4, -0.1, -0.04, 0.08),
  cut(cutBusy, I - 0.05, 1.55, 8.8, 0.9, 0, 0.03, 0.04), go(busy + 0.8, 1.2, I + 0.05, 1.55, 8.4, -0.7, 0, -0.03, 0.04),
  cut(cutTyr, I - 0.8, 1.9, 10.2, -0.9, 0, 0.03, 0.03), go(handIn - 0.75, 0.9, I - 0.25, 1.9, 8.4, 0.6, -0.1, -0.03, 0.04),
  cut(cutPull, I + 0.55, 1.85, 11.4, 0.9, 0, 0.03, 0.03), go(pull2 - 0.3, 0.6, I + 0.5, 1.9, 10.4, -0.6, -0.2, -0.04, 0.04), cut(cutWait, I - 0.1, 2.0, 7.6, 0.6, 0, 0.02, 0.05),
  cut(cutLaugh, I, 1.6, 9.5, -0.9, -0.1, 0.03, 0.05), cut(cutExcept, I - 0.95, 1.75, 5.2, 0.4, 0, -0.03, 0.08), cut(cutPay, I - 0.2, 1.95, 7.6, -0.6, 0, 0.03, 0.07), cut(know + 0.12, I + 0.42, 2.2, 4.8, 0.5, -0.3, -0.04, 0.12), go(bite - 0.6, 0.45, I - 0.25, 1.95, 7.7, 0.1, 0, 0.02, 0.05), go(bite - 0.02, 0.15, I - 0.35, 1.9, 7.9, 0.2, 0, -0.05, 0.03), go(after - 0.05, 0.8, I - 1.15, 1.7, 5.8, 0.4, 0, 0.02, 0.06),
  cut(cutTie, I - 0.75, 1.7, 11.0, 0.9, 0, 0.03, 0.04), go(peg3 + 0.15, 0.6, I - 0.4, 1.65, 11.2, -0.5, 0, -0.02), cut(cutKill, I - 0.2, 1.75, 9.6, -0.9, 0, -0.03, 0.04), go(stop + 0.9, 0.9, I - 0.5, 1.7, 8.2, 0.6, 0, 0.03, 0.04),
  cut(cutDoom, I + 0.1, 1.9, 10.8, 0.9, -0.6, 0.04, 0.08), go(free - 0.03, 0.2, I + 0.05, 2.6, 13.0, -0.5, -1.4, -0.06, 0.04), cut(cutOdin, I - 0.15, 2.2, 10.6, 0.8, -0.8, 0.05, 0.1), go(hat + 0.4, 1.0, I - 0.7, 1.7, 8.2, -0.3, 0, 0.0, 0.05),
  cut(cutEnd, I - 0.05, 1.75, 9.8, -0.9, 0, 0.02, 0.03), go(made - 0.9, 1.6, I - 0.1, 2.15, 9.6, 0.7, 0, -0.02, 0.03),
];
const KICK: [number, number][] = [[grow1, 0.3], [grow2, 0.4], [grow3, 0.5], [grow4, 0.7], [snap, 0.4], [crush, 1.0], [kick1, 1.3], [kick2, 1.9], [proud, 0.3], [chip, 0.4], [chip + 0.5, 0.4], [spit + 0.22, 0.3], [boo, 0.5], [cutMade + 0.35, 0.3], [cutMade + 0.8, 0.4], [reveal - 0.35, 0.9], [nope, 0.3], [pull1, 0.6], [pull1 + 0.3, 0.4], [pull2, 0.8], [pull2 + 0.35, 0.7], [pull2 + 0.7, 0.7], [tight, 0.9], [laugh, 0.4], [bite, 1.8], [peg1, 0.9], [peg2, 0.9], [peg3, 1.1], [free, 1.9], [free + 0.42, 0.9], [swallow, 1.7]];

let thumbOn = false;
export const setThumb = (on: boolean) => { thumbOn = on; };
/** The thumbnail: the hand between the teeth, close */
export const THUMB = {
  t: cutPull + 0.1,
  scene: (): Scene => pledge(0.4, boundWolf(0, 0, { mood: "angry", jaw: 0.58, blink: 0 }), { mood: "shock", crouch: 8, lean: -0.06, hands: [[-80, -84], [0, 0]], sweat: 0.5 }),
  cam: S({ x: I - 0.25, y: 2.62, d: 7.0, px: 0.3, py: -0.3, roll: 0.03 }),
};
/** The opening: Tyr's hand between the teeth of the giant wolf, on its own clock */
export const OPENING = { from: cutWait, len: back, back, cam: (u: number): Cam => S({ x: I - 0.3 - 0.04 * u, y: 2.0, d: 8.9 - 0.3 * u, px: -0.9 + 0.5 * u, py: -0.1, roll: -0.04 + 0.02 * u }) };
let openOn = false, openAt: number | null = null;
export const setOpening = (on: boolean) => { openOn = on; };
/** the story second shown at second `t` of the video; call it once per frame, before anything is drawn */
export const storyTime = (t: number) => { openAt = openOn && t < OPENING.len - 1e-6 ? t : null; return openAt !== null ? OXT + openAt : t; };

/** the lens always travels slowly on an arc around the figures, so the background slides behind them; -1..1, turning softly every 4 s */
const arc = (t: number) => Math.asin(0.96 * Math.sin((t - 2.2) * (Math.PI / 4))) / Math.asin(0.96);
export const camAt = (t: number): Cam => {
  if (thumbOn) return THUMB.cam;
  let c = CAM[0].s(t);
  for (let i = 1; i < CAM.length; i++) { const k = CAM[i]; if (t < k.t) break; c = k.d ? mixCam(c, k.s(t), glide((t - k.t) / k.d)) : k.s(t); }
  if (openAt !== null) c = OPENING.cam(openAt);
  else c = { ...c, pos: [c.pos[0] + 0.25 * Math.abs(c.look[2] - c.pos[2]) * arc(t), c.pos[1], c.pos[2]] };
  let a = 0;
  for (const [at, g] of KICK) { const n = Math.floor((t - at) * FPS + 1e-6); if (n >= 0 && n < 9) a += g * (n % 2 ? -1 : 1) * (1 - n / 9) ** 1.5; }
  const wob = 0.035, m = 0.012 * a * Math.abs(c.look[2] - c.pos[2]);
  return { ...c, pos: [c.pos[0] + wob * Math.sin(t * 1.3), c.pos[1] + wob * Math.sin(t * 1.7 + 1), c.pos[2]], look: [c.look[0] + 0.6 * m, c.look[1] + m, c.look[2]], roll: c.roll + a * 0.008 };
};
/** background blur: strong when we are close, none in the wide shots */
export const dofAt = (t: number) => { const c = camAt(t), d = Math.abs(c.look[2] - c.pos[2]); return { cInf: clamp01((9 - d) / 4.5) * 11, focus: c.look }; };

// ---------------- proof that hands and tools are where they must be (runs once when the video loads) ----------------
export const checkContacts = () => {
  const inMouth = (what: string, sc: Scene, w: Wf) => { const ty = sc.cast.find((a) => a.who === "tyr")!; mustTouch(what, handOf(ty, 1), jawOf(w, HAND), 0.12); };
  inMouth("the hand is in the mouth (opening)", openAtScene(1), boundWolf(1, 0, { jaw: 0.5 + 0.03 * Math.sin(4), head: 0.1 + 0.02 * Math.sin(3) }));
  inMouth("the hand is in the mouth (after his step)", tyrAt(handIn + 0.1), boundWolf(handIn + 0.1, 0, { jaw: 0.95 }));
  { const t = pull2 + 0.6, f = pullOf(t); inMouth("the hand stays in while he pulls", pullAt(t), boundWolf(t, f, { jaw: 0.5 + 0.03 * Math.sin(t * 20) * f })); }
  inMouth("the hand is in the mouth just before the bite", payAt(bite - 0.02), boundWolf(bite - 0.02, 0, { jaw: 0.44 }));
  const g = feedAt(give + 0.12).cast.find((a) => a.who === "tyr")!, m = jawOf(feedWolf(give + 0.12), 0.8); mustTouch("Tyr gives the ham", handOf(g, 1), [m[0] - 0.4, m[1] + 0.14], 0.3);
};
export type { V3, CastName, Pose, Burst };
