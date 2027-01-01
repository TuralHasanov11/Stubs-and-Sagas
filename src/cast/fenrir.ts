// The figures of the binding of Fenrir (first used in the short about Fenrir and Tyr's hand). Same rules as bible.ts,
// which re-exports everything here: import figures from bible.ts.
import type { Entry } from "./bible";
import { INK, P2, G2, Look, shape, line, tube, dot, ell, glow, torso, reach, ctx, useContext2D } from "./rig";

const GOLD = "#ffcf45", LEATHER = "#7a4a2a", IRON = "#7c8592", LINEN = "#fbf6ea";

// ---------------- Tyr ----------------
const HAIR = "#4a3226", HAIR2 = "#6d4c39", OCHRE = "#d08a2e";
const tyr = (oneHand: boolean): Look => ({
  skin: "#dca275", brow: "#35231b", browW: 10, nose: true, pants: "#4c4452", boot: "#3a2a24", sleeve: OCHRE, hand: "#dca275", handR: 10, cuff: LEATHER, tw: 1.1, noHand: oneHand ? 1 : undefined,
  back() { shape([[-46, 0], [-60, 22], [-54, 52], [-30, 60], [30, 58], [50, 46], [56, 16], [46, 0]], HAIR, { w: 5.5 }); },
  top() { // a plain round iron cap with a band and a short nose guard
    shape([[-52, -20], [-49, -44], [-30, -66], [4, -76], [38, -64], [53, -40], [54, -20], [4, -32]], IRON, { w: 6, sh: 0.25 });
    line([[4, -74], [4, -34]], "#4e5663", 6, false); tube([[-53, -23], [4, -35], [55, -23]], "#c99a4a", 9, 3.5);
  },
  beard(m) { // full square beard with one grey stripe, tied once
    shape([[-46, 4], [-48, 34], [-34, 54], [-16, 62], [-10, 82], [14, 82], [20, 62], [36, 52], [48, 32], [46, 2], [28, 16], [6, 10], [-22, 16]], HAIR, { sm: false, w: 5 });
    ell(8, 27, 19, 10, "#c98e64"); m(); line([[-20, 16], [4, 10], [30, 16]], HAIR2, 9); line([[-28, 34], [-20, 52]], HAIR2, 4); line([[32, 32], [26, 50]], HAIR2, 4); line([[2, 46], [2, 62]], "#b9b2ab", 6); tube([[-9, 68], [13, 68]], GOLD, 6, 3, false);
  },
  body() {
    shape([[-46, -10], [46, -10], [56, 40], [24, 34], [2, 42], [-22, 34], [-56, 40]], OCHRE, { sm: false }); shape(torso(1.1), OCHRE);
    line([[-54, 30], [-22, 25], [2, 33], [24, 25], [54, 30]], "#7a2f2a", 6, false);
    shape([[-46, -96], [-30, -110], [46, -30], [46, -12], [36, -12]], LEATHER, { sm: false, w: 4.5 }); // shoulder strap
    for (let i = 0; i < 3; i++) dot(-22 + i * 21, -88 + i * 22, 4.5, GOLD, 3);
    line([[-45, -20], [46, -20]], INK, 19, false); line([[-45, -20], [46, -20]], LEATHER, 12, false); ell(2, -20, 12, 12, GOLD, 4.5);
    tube([[-40, -14], [-66, 52]], "#5a3a2a", 11, 4, false); tube([[-50, -24], [-28, -12]], "#c7d0da", 7, 3.5, false); tube([[-39, -20], [-33, -36]], LEATHER, 7, 3.5, false); dot(-31, -41, 6.5, GOLD, 3.5); // sword at the hip
  },
});

// ---------------- the woman who gives her beard ----------------
const bearded: Look = {
  skin: "#f3c49c", brow: "#a5562a", browW: 6, pants: "#f3c49c", boot: LEATHER, sleeve: "#5b8f86", hand: "#f3c49c", cuff: LINEN, tw: 0.86,
  back() { shape([[-46, 20], [-58, -10], [-40, -50], [2, -62], [44, -48], [58, -10], [48, 20]], "#c9713a", { w: 5.5 }); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) ell(2 + s * 52, 24 + i * 17, 11, 12, "#c9713a", 4.5); },
  top() { shape([[-50, 2], [-52, -26], [-26, -54], [4, -58], [36, -50], [54, -22], [50, 2], [36, -22], [4, -42], [-28, -22]], "#c9713a", { w: 4.5, sh: 0.1 }); },
  beard(m) { shape([[-44, 6], [-50, 40], [-36, 68], [-20, 90], [4, 104], [28, 90], [42, 66], [52, 38], [46, 4], [28, 18], [6, 12], [-20, 18]], "#c9713a", { w: 5 }); m(); for (const x of [-20, 4, 26]) line([[x, 48], [x * 0.7 + 1, 84]], "#94491f", 4); for (const s of [-1, 1]) ell(4 + s * 32, 12, 8, 5, "rgba(226,80,90,.45)"); },
  body(p) {
    const y = 84 - Math.max(0, p.crouch - 8), k = p.lean * -50;
    shape([[-36, -20], [36, -20], [62 + k, y], [-60 + k, y]], "#5b8f86", { sm: false }); line([[-58 + k, y - 9], [60 + k, y - 9]], GOLD, 6, false); shape(torso(0.86), "#5b8f86");
    shape([[-22, -34], [24, -34], [32 + k * 0.7, y - 18], [-28 + k * 0.7, y - 18]], LINEN, { sm: false, w: 4.5, sh: 0.16 }); for (const s of [-1, 1]) ell(2 + s * 26, -84, 10, 10, GOLD, 4);
  },
};

// ---------------- the wolf ----------------
export type Fetter = "none" | "chain" | "bigchain" | "ribbon";
export type WolfMood = "happy" | "calm" | "wary" | "angry" | "sad";
export type Wolf = {
  /** 0 puppy, 1 half-grown, 2 giant (numbers in between grow smoothly) */
  age: number; mood: WolfMood; step: number; blink: number;
  /** 0 shut .. 1 wide open */
  jaw: number;
  /** head turn: + looks down, and head shift in units */
  head: number; reachX?: number;
  /** 0 standing .. 1 lying on his belly */
  crouch: number; tail: number; fetter: Fetter; fur?: number;
  /** all = everything; back = without the near lips and teeth; front = only those, so that a hand can lie between them */
  part?: "all" | "back" | "front";
};
export const WOLF: Wolf = { age: 2, mood: "calm", step: 0, blink: 0, jaw: 0, head: 0, crouch: 0, tail: 0, fetter: "none" };
const mix = (a: number, v: [number, number, number]) => (a <= 1 ? v[0] + (v[1] - v[0]) * a : v[1] + (v[2] - v[1]) * (a - 1));
const wolfSize = (k: Wolf) => {
  const leg = mix(k.age, [38, 92, 112]), bl = mix(k.age, [0.55, 0.86, 1.12]), bt = mix(k.age, [0.62, 0.74, 1.06]), hs = mix(k.age, [0.86, 0.86, 1.16]), h = leg * (1 - 0.72 * k.crouch);
  return { leg, bl, bt, hs, h, neck: [(112 + (k.reachX ?? 0)) * bl, -h - mix(k.age, [70, 116, 150]) + 26 * k.crouch] as P2 };
};
const turn = (p: P2, a: number): P2 => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)];
const HINGE: P2 = [6, 20], UP = 0.3, DOWN = 0.62, muzzle = (age: number) => mix(age, [0.52, 0.86, 1]);
/** the middle of the open mouth, u = 0 at the hinge, 1 at the front teeth, in the wolf's own units */
export const wolfMouth = (k: Wolf, u = 0.7): P2 => {
  const s = wolfSize(k), m = turn([100 * u * muzzle(k.age), 0], (k.jaw * (DOWN - UP)) / 2 + 0.03), q = turn([(HINGE[0] + m[0]) * s.hs, (HINGE[1] + m[1]) * s.hs], k.head);
  return [s.neck[0] + q[0], s.neck[1] + q[1]];
};
/** Fenrir. Faces +x and stands on (0, 0). Puppy about 190 units long, giant about 430 */
export const drawWolf = (g: G2, lightSide: number, k: Wolf) => {
  useContext2D(g, lightSide);
  const { leg, bl, bt, hs, h, neck } = wolfSize(k), young = k.age < 0.6, part = k.part ?? "all";
  const COAT = "#5d6b8c", DARK = "#414b69", PALE = "#d3d6e2", RUST = "#a8452e", EYE = "#ffc63a", w = mix(k.age, [5, 6, 4.8]), thin = mix(k.age, [1, 1, 0.62]);
  const B = (x: number, y: number): P2 => [x * bl, y * bt - h];
  const BL = (pts: P2[]) => pts.map(([x, y]) => B(x, y));
  if (part !== "front") {
    const lw = mix(k.age, [17, 19, 31]), paw = (x: number, ph: number, col: string, hind: boolean) => {
      const a = k.step * Math.PI * 2 + ph, s = k.step ? Math.sin(a) : 0, up = k.step ? Math.max(0, Math.cos(a)) * leg * 0.24 : 0, lie = k.crouch * leg * 0.75, bound = k.fetter !== "none" ? (hind ? 10 : -10) * bl : 0;
      const hip: P2 = [x * bl, -h - 8], foot: P2 = [x * bl + s * leg * 0.36 + lie + bound, -up], [kn, an] = reach(hip, [foot[0], foot[1] - 10], leg * 0.56, leg * 0.56, hind ? 1 : -1);
      if (hind) ell(hip[0], hip[1] - 4, 32 * bl, 36 * bt, col, w * 0.8); tube([hip, kn, [an[0], an[1] - lw * 0.42]], col, lw, w * 0.72); shape([[an[0] - lw * 0.62, an[1] - lw * 0.3], [an[0] + lw * 0.5, an[1] - lw * 0.42], [an[0] + lw * 1.15, an[1] + 2], [an[0] + lw * 1.1, an[1] + 10], [an[0] - lw * 0.66, an[1] + 10]], col === DARK ? DARK : PALE, { w: w * 0.72 });
      if (k.age > 1.4 && col !== DARK) for (const d of [0.45, 0.85]) line([[an[0] + lw * d, an[1] + 2], [an[0] + lw * (d + 0.06), an[1] + 9]], INK, 3, false);
    };
    paw(-70, 0.5, DARK, true); paw(66, 3.5, DARK, false);
    // tail
    const ta = -0.5 - 0.5 * k.tail, t0 = B(-104, -56), tl = mix(k.age, [62, 104, 160]), tp = (u: number, off: number): P2 => { const q = turn([-tl * u, off * mix(k.age, [0.6, 0.7, 1.1]) - 16 * u * u], -ta); return [t0[0] + q[0], t0[1] + q[1]]; };
    shape([tp(-0.1, -10), tp(0.3, -23), tp(0.7, -26), tp(1.05, -2), tp(0.72, 21), tp(0.3, 19), tp(-0.1, 10)], COAT, { w }); shape([tp(0.74, -23), tp(1.05, -2), tp(0.74, 19), tp(0.82, 6), tp(0.7, 0), tp(0.82, -10)], PALE, { sm: false, w: w * 0.6, sh: 0.1 });
    // body with a shaggy back and belly
    const rag = mix(k.age, [3, 6, 10]), top: P2[] = [], low: P2[] = [];
    for (let i = 0; i <= 11; i++) { const u = i / 11, x = -108 + u * 206; top.push([x, -70 - 24 * Math.sin(u * 3.1) - 16 * u - (i % 2) * rag]); low.push([98 - u * 200, 6 + 10 * Math.sin(u * 3.1) * (1 - u) - 10 * u + (i % 2) * rag * 1.1]); }
    shape(BL([[-114, -34], ...top, [116, -50], ...low]), COAT, { sm: false, w }); shape(BL([[84, 4], [40, 12], [0, 6], [-44, 0], [0, -12], [60, -14]]), PALE, { w: 0, sh: 0 });
    if (!young) for (let i = 0; i < 6; i++) { const x = -78 + i * 27, y = i % 2 ? -52 : -34; line([B(x, y), B(x - 12, y + 9)], DARK, w * 0.8, false); }
    paw(-88, 3.6, COAT, true); paw(84, 0, COAT, false);
    // neck and ruff, up to the head
    const N = neck; shape([B(k.age > 1 ? 40 - 34 * (k.age - 1) : 40, -90), [N[0] - 62 * hs, N[1] - 26 * hs], [N[0] - 20 * hs, N[1] - 44 * hs], [N[0] + 14 * hs, N[1] + 36 * hs], B(112, -30), B(78, -2), B(44, -20)], COAT, { w });
    shape([[N[0] + 10 * hs, N[1] + 30 * hs], B(119, -46), B(106, -34), B(112, -16), B(92, -20), B(86, 2), B(70, -24), [N[0] - 24 * hs, N[1] + 34 * hs]], PALE, { sm: false, w: w * 0.7, sh: 0.18 });
    // fetters
    if (k.fetter !== "none") {
      const fy = -leg * 0.34 * (1 - 0.6 * k.crouch), fx = k.crouch * leg * 0.75, loops: P2[][] = [
        [[52 * bl + fx, fy - 6], [70 * bl + fx, fy + 6], [92 * bl + fx, fy - 4]], [[52 * bl + fx, fy + 12], [70 * bl + fx, fy + 22], [92 * bl + fx, fy + 11]],
        [[-96 * bl + fx, fy - 6], [-70 * bl + fx, fy + 6], [-46 * bl + fx, fy - 4]], [[-96 * bl + fx, fy + 12], [-70 * bl + fx, fy + 22], [-46 * bl + fx, fy + 11]], [B(24, -98), B(40, -40), B(30, 14)], [B(-24, -100), B(-10, -40), B(-22, 12)]];
      for (const l of loops) if (k.fetter === "ribbon") { line(l, INK, 15 * hs); line(l, "#f3e6ff", 10 * hs); line(l, "#c9a7f0", 3 * hs); } else chain(l, k.fetter === "bigchain" ? 19 * hs : 11 * hs);
      if (k.fetter === "ribbon") { const b = B(40, -40); for (const s of [-1, 1]) shape([b, [b[0] + s * 30 * hs, b[1] - 18 * hs], [b[0] + s * 30 * hs, b[1] + 12 * hs]], "#f3e6ff", { sm: false, w: 4.5 }); dot(...b, 7 * hs, "#c9a7f0", 4); }
    }
  }
  // head
  const c = ctx(), up = -k.jaw * UP, dn = k.jaw * DOWN - 0.075 * (1 - Math.min(1, k.jaw * 4)), mz = muzzle(k.age), M = (x: number) => (x > 30 ? 30 + (x - 30) * mz : x), U = (x: number, y: number): P2 => { const q = turn([M(x) - HINGE[0], y - HINGE[1]], up); return [q[0] + HINGE[0], q[1] + HINGE[1]]; }, D = (x: number, y: number): P2 => { const q = turn([M(x + 6) - 6, y], dn); return [q[0] + HINGE[0], q[1] + HINGE[1]]; };
  const angry = k.mood === "angry", fang = mix(k.age, [7, 13, 24]);
  const teeth = (upper: boolean, near: boolean) => { for (let i = 0; i < 5; i++) { const x = 34 + i * 15.5 + (near ? 0 : 7), big = i === 4 || i === 1 ? 1 : 0.62, l = fang * big * (near ? 1 : 0.8); shape(upper ? [U(x - 6, 20.6 - 0.127 * x), U(x + 6, 19.1 - 0.127 * x), U(x + 1, 20 - 0.127 * x + l)] : [D(x - 14, -1), D(x - 2, -1), D(x - 7, -1 - l)], "#fff9ea", { sm: false, w: 3.4 * thin, sh: 0 }); } };
  c.save(); c.translate(...neck); c.rotate(k.head); c.scale(hs, hs);
  if (part !== "front") {
    shape([U(-6, -50), U(26, -106), U(40, -42)], DARK, { sm: false, w: 6 * thin }); // far ear
    shape([D(-26, -10), D(14, -4), D(60, -2), D(100, -4), D(110, 5), D(94, 18), D(46, 25), D(-10, 24)], PALE, { w: 6 * thin, sh: 0.22 });
    if (k.jaw > 0.05) { shape([HINGE, U(50, 10), U(112, 6), D(98, -3), D(40, -2)], "#5a1420", { sm: false, w: 4 * thin, sh: 0 }); shape([D(10, -4), D(46, -10 - 4 * k.jaw), D(80, -12), D(88, -3), D(40, 0)], "#e4596a", { w: 3.5 * thin, sh: 0 }); teeth(true, false); teeth(false, false); }
    shape([U(-66, 20), U(-52, 2), U(-70, -12), U(-48, -28), U(-34, -54), U(2, -60), U(32, -42), U(72, -30), U(112, -26), U(126, -10), U(116, 7), U(62, 13), U(16, 20), U(-16, 40), U(-28, 24), U(-46, 40), U(-50, 22)], COAT, { sm: false, w: 6.5 * thin });
    shape([U(34, -14), U(76, -14), U(114, -8), U(114, 6), U(62, 12), U(18, 18), U(-12, 32), U(-8, 10)], PALE, { w: 0, sh: 0.12 });
    shape([U(-32, -48), U(-20, -118), U(12, -54)], COAT, { sm: false, w: 6 * thin }); shape([U(-20, -62), U(-16, -98), U(0, -62)], young ? "#e8a9a0" : DARK, { sm: false, w: 0, sh: 0 }); // near ear
    shape([U(30, -42), U(24, -62), U(2, -74), U(-24, -76), U(-52, -100), U(-44, -68), U(-78, -66), U(-46, -44), U(-10, -44), U(12, -36)], RUST, { sm: false, w: 5 * thin }); // his father's red-brown tuft with two points
    ell(...U(118, -18), 13, 10, INK); ell(...U(115, -22), 4, 2.6, "#8a8fa8");
    // eye and brow
    const [ex, ey] = U(26, -24), big = mix(k.age, [13, 10, 9]);
    if (k.blink > 0.5) line([[ex - 11, ey], [ex, ey + 4], [ex + 11, ey]], INK, 5 * thin);
    else { if (angry) glow(ex, ey, 34, "255,170,40", 0.6); ell(ex, ey, big * 1.15, big, young ? "#fff" : EYE, 4 * thin); if (young) ell(ex + 2, ey, big * 0.72, big * 0.8, EYE); dot(ex + 3, ey + (k.mood === "sad" ? 2 : 0), young ? 5.5 : 4, INK); if (young) dot(ex + 0.5, ey - 4, 2.6, "#fff"); }
    const tilt = { happy: -3, calm: 0, wary: 5, angry: 10, sad: -10 }[k.mood]; line([U(8, -42 - tilt * 0.6), U(42, -40 + tilt)], DARK, 8, false);
  }
  if (part !== "back") {
    if (k.jaw > 0.05) { teeth(true, true); teeth(false, true); line([U(24, 17), U(62, 12), U(114, 7)], INK, 5 * thin); line([D(24, -3), D(60, -2), D(100, -4)], INK, 5 * thin); }
    else { line(k.mood === "happy" ? [U(4, 8), U(26, 21), U(70, 14), U(116, 7)] : k.mood === "sad" ? [U(14, 28), U(34, 18), U(70, 15), U(116, 8)] : [U(14, 20), U(62, 14), U(116, 7)], INK, 5 * thin); if (!young && (angry || k.mood === "wary")) for (const x of [58, 98]) shape([U(x - 6, 13), U(x + 6, 12), U(x, 13 + fang * 0.8)], "#fff9ea", { sm: false, w: 3.4 * thin, sh: 0 }); if (k.mood === "happy") shape([U(56, 16), U(78, 14), U(76, 40), U(62, 42)], "#e4596a", { w: 4 * thin, sh: 0 }); }
  }
  c.restore();
};
/** an iron chain along a line of points */
export const chain = (pts: P2[], r: number) => {
  let left = 0, n = 0; const step = r * 1.25;
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]], d = Math.hypot(b[0] - a[0], b[1] - a[1]), t = Math.atan2(b[1] - a[1], b[0] - a[0]);
    for (; left < d; left += step) { const x = a[0] + ((b[0] - a[0]) * left) / d, y = a[1] + ((b[1] - a[1]) * left) / d; const v = n++ % 2 ? 0.34 : 0.72; for (const [col, w] of [[INK, r * 0.62], [IRON, r * 0.3]] as const) { const o: P2[] = []; for (let q = 0; q <= 12; q++) { const A = (q / 12) * Math.PI * 2, e = turn([r * 0.85 * Math.cos(A), r * v * Math.sin(A)], t); o.push([x + e[0], y + e[1]]); } line(o, col, w); } }
    left -= d;
  }
};
export const WOLVES: Record<string, { name: string; k: Wolf; s: number }> = {
  pup: { name: "Fenrir, puppy", k: { ...WOLF, age: 0, mood: "happy", tail: 0.8 }, s: 1.25 }, youngWolf: { name: "Fenrir, growing", k: { ...WOLF, age: 1, mood: "wary", tail: 0.2 }, s: 1.05 },
  wolf: { name: "Fenrir, giant", k: { ...WOLF, mood: "angry" }, s: 0.92 }, wolfOpen: { name: "Fenrir, jaws open", k: { ...WOLF, mood: "wary", jaw: 1 }, s: 0.92 },
  wolfBound: { name: "Fenrir in the ribbon", k: { ...WOLF, mood: "sad", crouch: 1, tail: -0.8, fetter: "ribbon" }, s: 0.92 }, wolfChain: { name: "Fenrir in the chain", k: { ...WOLF, age: 1.5, mood: "calm", fetter: "bigchain" }, s: 0.92 },
};

// ---------------- the animals of the six things ----------------
export type Critter = { kind: "cat" | "bear" | "fish" | "bird"; step: number; blink: number; act: number };
/** each about 220 units wide, facing +x, standing on (0, 0) (the fish swims at y = -90). act: tiptoe / flex / bubbles / spit */
export const drawCritter = (g: G2, lightSide: number, k: Critter) => {
  useContext2D(g, lightSide);
  const s = Math.sin(k.step * Math.PI * 2), c2 = Math.cos(k.step * Math.PI * 2), eye = (x: number, y: number, r = 7, col = "#fff") => { if (k.blink > 0.5) line([[x - r, y], [x, y + 3], [x + r, y]], INK, 4.5); else { ell(x, y, r, r * 1.15, col, 3.5); dot(x + 2, y, r * 0.5, INK); } };
  if (k.kind === "cat") {
    const col = "#e59a4a", dk = "#b5692a", paw = (x: number, u: number, c: string) => { const up = Math.max(0, u) * 24; tube([[x, -58], [x + 8, -34 - up * 0.6], [x + 8 + u * 12, -10 - up]], c, 12, 4); ell(x + 12 + u * 12, -7 - up, 11, 7, "#fff3df", 4); };
    paw(-52, -s, dk); paw(46, s, dk); const t: P2[] = [[-74, -78], [-112, -92], [-122, -140 - 10 * c2], [-98, -166 - 8 * s]]; line(t, INK, 24); line(t, col, 15);
    shape([[-84, -70], [-66, -112], [-10, -106], [50, -112], [74, -80], [54, -48], [-60, -46]], col, { w: 6 }); for (const x of [-46, -18, 10]) line([[x, -106], [x + 5, -84]], dk, 7);
    paw(-66, s, col); paw(62, -s, col); shape([[58, -136], [54, -176], [84, -156]], col, { sm: false }); shape([[100, -156], [128, -174], [124, -134]], col, { sm: false }); ell(92, -124, 40, 34, col, 6);
    ell(100, -108, 20, 13, "#fff3df"); eye(80, -128, 8, "#c8e86a"); eye(110, -128, 8, "#c8e86a"); shape([[94, -116], [104, -116], [99, -109]], "#e2475a", { w: 3, sh: 0 }); line([[88, -103], [99, -107], [110, -103]], INK, 3.5); for (const q of [-1, 1]) for (const d of [0, 7]) line([[99 + q * 20, -108 + d], [99 + q * 46, -112 + d * 2]], INK, 2.5, false);
  } else if (k.kind === "bear") { // stands up and shows his muscles
    const col = "#8a5a3a", dk = "#5f3a24", f = 8 * s;
    for (const q of [-1, 1]) { tube([[q * 34, -70], [q * 40, -18]], col, 34, 5.5, false); ell(q * 46, -10, 28, 13, dk, 5.5); }
    shape([[-68, -170], [-80, -90], [-54, -44], [54, -44], [80, -90], [68, -170], [30, -196], [-30, -196]], col, { w: 7 }); ell(0, -104, 42, 48, "#c08a5e");
    for (const q of [-1, 1]) { const e: P2 = [q * 112, -168 + f], h: P2 = [q * 92, -232 - f]; tube([[q * 58, -170], e], col, 32, 5.5, false); ell(q * 88, -186 + f * 0.5, 25, 20 + 6 * k.act, col, 5); tube([e, h], col, 26, 5.5, false); ell(...h, 20, 18, dk, 5.5); for (const d of [-8, 0, 8]) line([[h[0] + d, h[1] - 14], [h[0] + d * 1.3, h[1] - 25]], "#fff3df", 5, false); }
    for (const q of [-1, 1]) { ell(q * 38, -266, 17, 17, col, 5.5); ell(q * 38, -266, 8, 8, "#c08a5e"); } ell(0, -230, 50, 44, col, 6.5); ell(4, -214, 26, 20, "#c08a5e", 4.5); ell(6, -225, 11, 8, INK); line([[-8, -208], [6, -203], [20, -209]], INK, 4.5); eye(-18, -242, 6, INK); eye(24, -242, 6, INK); for (const q of [-1, 1]) line([[3 + q * 30, -262], [3 + q * 12, -254]], dk, 7, false);
  } else if (k.kind === "fish") {
    const col = "#4fa9b8", y = -90; shape([[-62, y], [-112, y - 40 + 14 * s], [-98, y], [-112, y + 40 + 14 * s]], "#2f7f92", { sm: false, w: 5.5 }); shape([[-20, y - 46], [10, y - 82], [40, y - 44]], "#2f7f92", { sm: false, w: 5.5 });
    shape([[-76, y], [-30, y - 48], [40, y - 52], [92, y - 18], [98, y + 6], [60, y + 44], [-20, y + 44]], col, { w: 6.5 }); shape([[-40, y + 24], [20, y + 18], [76, y + 24], [30, y + 40], [-20, y + 38]], "#d9f0e6", { w: 0, sh: 0 }); for (let i = 0; i < 6; i++) { const X = -36 + (i % 3) * 26, Y = y - 20 + Math.floor(i / 3) * 24; line([[X, Y - 9], [X - 8, Y], [X, Y + 9]], "#2f7f92", 4); }
    shape([[4, y + 6], [-22, y + 26 + 5 * s], [10, y + 24]], "#2f7f92", { sm: false, w: 4.5 }); eye(58, y - 14, 13); ell(95, y + 8, 8, 10 + 3 * k.act, "#5a1420", 4.5);
    for (let i = 0; i < 4; i++) { const u = (k.act + i / 4) % 1; ell(116 + 16 * Math.sin(u * 9 + i), y - 6 - 110 * u, 6 + 9 * u, 6 + 9 * u, "rgba(225,248,255,.55)", 3.5); }
  } else { // a small round bird with a big opinion
    const col = "#d8563f", dk = "#7a3a4a"; for (const q of [-1, 1]) { line([[q * 14, -44], [q * 14 + 2, -4]], INK, 7, false); line([[q * 14 - 10, -2], [q * 14 + 14, -2]], INK, 6, false); }
    shape([[-52, -84], [-114, -112 + 12 * s], [-104, -84 + 12 * s], [-118, -66 + 12 * s], [-50, -60]], dk, { sm: false, w: 5.5 }); shape([[-60, -74], [-40, -124], [4, -158], [50, -146], [62, -104], [44, -52], [0, -36], [-40, -44]], col, { w: 6.5 });
    ell(20, -72, 30, 28, "#fbe3c4"); shape([[-44, -100], [0, -106], [6, -76], [-30, -56], [-70, -62]], dk, { w: 5.5 }); shape([[8, -152], [-6, -182], [18, -170], [30, -190], [34, -152]], dk, { sm: false, w: 5 }); shape([[56, -130], [100, -122], [58, -112]], GOLD, { sm: false, w: 5 }); shape([[56, -114], [90, -108 + 8 * k.act], [52, -100]], "#d99a2a", { sm: false, w: 5 }); eye(34, -126, 9); line([[22, -146], [48, -138]], INK, 6, false);
    for (let i = 0; i < 3; i++) { const u = (k.act + i / 3) % 1; if (k.act > 0) ell(104 + 74 * u, -114 - 26 * u + 70 * u * u, 7, 5.5, "#8fd0ff", 3.5); }
  }
};
export const CRITTERS: Record<string, { name: string; k: Critter; s: number }> = {
  cat: { name: "The quiet cat", k: { kind: "cat", step: 0.1, blink: 0, act: 0.4 }, s: 1.2 }, bear: { name: "The strong bear", k: { kind: "bear", step: 0.1, blink: 0, act: 0.6 }, s: 1.15 },
  fish: { name: "The breathing fish", k: { kind: "fish", step: 0.1, blink: 0, act: 0.3 }, s: 1.2 }, bird: { name: "The spitting bird", k: { kind: "bird", step: 0.1, blink: 0, act: 0.3 }, s: 1.25 },
};

export type FenrirName = "tyr" | "tyrOne" | "bearded";
const T = { size: 1.04, keep: "plain round iron cap, dark square beard with a grey stripe and one gold ring, ochre tunic, leather strap, sword at the hip", never: "Thor's red beard, a cape, horns, blood or an open wound", source: "Gylfaginning 25 (the bravest god, wise, one-handed), 34 (his right hand). His looks are not described: ours." };
export const FENRIR: Record<FenrirName, Entry> = {
  tyr: { ...T, name: "Tyr", look: tyr(false), carries: [null, null] }, tyrOne: { ...T, name: "Tyr, one hand", look: tyr(true), carries: [null, null] },
  bearded: { name: "The bearded woman", look: bearded, carries: [null, null], size: 0.96, keep: "long red-brown beard and braids, teal dress, white apron", never: "a man's clothes, ridicule", source: "Gylfaginning 34 (the beard of a woman, one of the six things). Ours." },
};
