// The one posable skeleton every Saga Minutes character uses (shorts upgrade, 2026-12-27).
// Two-bone arms and legs that reach a target (elbows and knees bend by themselves), a leaning body, a head that turns,
// planted feet, and props fixed to the hands. How a character LOOKS lives in bible.ts, how it MOVES in actions.ts.
//
// Units: the ground is y = 0, up is negative, the character faces +x (screen right). A standing adult is ~330 units.
// Feet are given from the ground point, hands and head from the hips (they lean with nothing: a hand target is a place).
export const INK = "#241726";
export type P2 = [number, number];
export type G2 = CanvasRenderingContext2D;

// ---------------- pens (one canvas is drawn at a time, so the context is module state) ----------------
let c: G2;
/** side the light comes from in the character's own space: +1 = the way it faces */
let lit = 1;
export const useContext2D = (g: G2, light: number) => { c = g; lit = light; };
export const ctx = () => c;

const path = (pts: P2[], close = true) => {
  c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); if (close) c.closePath();
};
const mid = (a: P2, b: P2): P2 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const curve = (pts: P2[], close = true) => {
  const n = pts.length;
  c.beginPath();
  if (close) {
    c.moveTo(...mid(pts[n - 1], pts[0]));
    for (let i = 0; i < n; i++) c.quadraticCurveTo(...pts[i], ...mid(pts[i], pts[(i + 1) % n]));
    c.closePath();
  } else {
    c.moveTo(...pts[0]);
    if (n === 2) c.lineTo(...pts[1]);
    for (let i = 1; i < n - 1; i++) c.quadraticCurveTo(...pts[i], ...(i === n - 2 ? pts[n - 1] : mid(pts[i], pts[i + 1])));
  }
};
const ink = (w: number) => { c.lineWidth = w; c.strokeStyle = INK; c.lineJoin = c.lineCap = "round"; c.stroke(); };
export type ShapeOpts = { w?: number; sm?: boolean; sh?: number };
/** filled shape, ink outline, soft violet shade on the side away from the light */
export const shape = (pts: P2[], col: string, { w = 5, sm = true, sh = 0.3 }: ShapeOpts = {}) => {
  const draw = sm ? curve : path;
  draw(pts); c.fillStyle = col; c.fill();
  if (sh) {
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    c.save(); c.clip();
    const g = lit > 0 ? c.createLinearGradient(x1, y0, x0, y1) : c.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, "rgba(255,240,215,0.14)"); g.addColorStop(0.3, "rgba(255,240,215,0)");
    g.addColorStop(0.45, "rgba(38,18,60,0)"); g.addColorStop(0.64, `rgba(38,18,60,${sh})`);
    c.fillStyle = g; c.fillRect(x0 - 9, y0 - 9, x1 - x0 + 18, y1 - y0 + 18);
    c.restore();
  }
  if (w) { draw(pts); ink(w); }
};
export const line = (pts: P2[], col: string, w: number, sm = true) => {
  if (sm) curve(pts, false); else path(pts, false);
  c.lineCap = c.lineJoin = "round"; c.lineWidth = w; c.strokeStyle = col; c.stroke();
};
export const tube = (pts: P2[], col: string, w: number, o = 4, sm = true) => { line(pts, INK, w + 2 * o, sm); line(pts, col, w, sm); };
export const dot = (x: number, y: number, r: number, col: string, w = 0) => { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = col; c.fill(); if (w) ink(w); };
export const ell = (x: number, y: number, a: number, b: number, col: string, w = 0, rot = 0) => {
  c.beginPath(); c.ellipse(x, y, a, b, rot, 0, Math.PI * 2); c.fillStyle = col; c.fill(); if (w) ink(w);
};
export const clipTo = (pts: P2[], sm: boolean, fn: () => void) => { c.save(); (sm ? curve : path)(pts); c.clip(); fn(); c.restore(); };
/** soft round glow */
export const glow = (x: number, y: number, r: number, rgb: string, a: number) => {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
};

// ---------------- pose ----------------
export type Mood = "calm" | "angry" | "roar" | "shock" | "pain" | "smug" | "dazed" | "grin" | "strain" | "worried" | "sleep";
export type Hold = { prop: string; angle: number; scale?: number } | null;
export type Pose = {
  lean: number; crouch: number; head: number; lift: number; spin: number;
  feet: [P2, P2]; toe: [number, number]; knee: [number, number];
  hands: [P2, P2]; elbow: [number, number];
  /** which arm is drawn over the body: 0 back hand, 1 front hand, 2 both, -1 none */
  front: number;
  hold: [Hold, Hold]; mood: Mood; blink: number; look: number; squash: number;
  /** extras a scene can switch on: a hone shard in the head, sweat drops, no head at all */
  shard?: boolean; sweat?: number; headless?: boolean;
  /** 0..1: how full the belly is (drawn by looks that support it) */
  belly?: number;
};
export const STAND: Pose = {
  lean: 0, crouch: 6, head: 0, lift: 0, spin: 0, feet: [[-26, 0], [26, 0]], toe: [0, 0], knee: [-1, -1],
  hands: [[-58, -10], [58, -10]], elbow: [1, -1], front: 1, hold: [null, null], mood: "calm", blink: 0, look: 0, squash: 0,
};
export const pose = (p: Partial<Pose>, from: Pose = STAND): Pose => ({ ...from, ...p });

const L1 = (a: number, b: number, u: number) => a + (b - a) * u;
const L2 = (a: P2, b: P2, u: number): P2 => [L1(a[0], b[0], u), L1(a[1], b[1], u)];
const mixHold = (a: Hold, b: Hold, u: number): Hold =>
  a && b && a.prop === b.prop ? { prop: a.prop, angle: L1(a.angle, b.angle, u), scale: L1(a.scale ?? 1, b.scale ?? 1, u) } : u < 0.5 ? a : b;
/** everything that is a number slides; faces, elbow sides and props switch halfway */
export const blend = (a: Pose, b: Pose, u: number): Pose => {
  if (u <= 0) return a;
  if (u >= 1) return b;
  const n = u < 0.5 ? a : b;
  return {
    ...n, lean: L1(a.lean, b.lean, u), crouch: L1(a.crouch, b.crouch, u), head: L1(a.head, b.head, u), lift: L1(a.lift, b.lift, u),
    spin: L1(a.spin, b.spin, u), blink: L1(a.blink, b.blink, u), look: L1(a.look, b.look, u), squash: L1(a.squash, b.squash, u),
    feet: [L2(a.feet[0], b.feet[0], u), L2(a.feet[1], b.feet[1], u)], hands: [L2(a.hands[0], b.hands[0], u), L2(a.hands[1], b.hands[1], u)],
    toe: L2(a.toe, b.toe, u), knee: n.knee, elbow: n.elbow, hold: [mixHold(a.hold[0], b.hold[0], u), mixHold(a.hold[1], b.hold[1], u)],
    sweat: L1(a.sweat ?? 0, b.sweat ?? 0, u), belly: L1(a.belly ?? 0, b.belly ?? 0, u),
  };
};

// ---------------- looks ----------------
export type Prop = {
  draw: () => void;
  /** the business end, from the hand, along the shaft (used to aim, launch and check contact) */
  tip: P2;
};
export type Look = {
  skin: string; brow: string; browW?: number; nose?: boolean; oneEye?: boolean; glowEyes?: string;
  pants: string; boot: string; sleeve: string; hand: string; handR?: number; cuff?: string;
  /** torso width, limb thickness and limb length factors */
  tw: number; limb?: number; long?: number;
  /** this arm ends in an empty sleeve, tied in a knot (Tyr after the wolf) */
  noHand?: 0 | 1;
  /** a head outline of its own (stone block, moon...); round otherwise */
  headPts?: P2[]; chunky?: boolean;
  cape?: (p: Pose) => void; back: () => void; top: () => void; beard: (mouth: () => void) => void; body: (p: Pose) => void; extra?: () => void;
};

const HIP = 130, SHOULDER = 92, NECK = 104;
const rot = (p: P2, a: number): P2 => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)];
const add = (a: P2, b: P2): P2 => [a[0] + b[0], a[1] + b[1]];
/** two bones from a to b; a target out of reach is pulled in, so limbs never stretch. Returns the joint and the end. */
export const reach = (a: P2, b: P2, l1: number, l2: number, side: number): [P2, P2] => {
  let dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1e-3;
  const far = l1 + l2 - 0.5, near = Math.abs(l1 - l2) + 2;
  const k = d > far ? far / d : d < near ? near / d : 1;
  dx *= k; dy *= k; d *= k;
  const A = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)))), t = Math.atan2(dy, dx) + side * A;
  return [[a[0] + l1 * Math.cos(t), a[1] + l1 * Math.sin(t)], [a[0] + dx, a[1] + dy]];
};
type Bones = { hip: P2; sh: [P2, P2]; arm: [[P2, P2], [P2, P2]]; neck: P2; at: (p: P2) => P2 };
const bones = (L: Look, p: Pose): Bones => {
  const k = L.long ?? 1, hh = HIP * k, hip: P2 = [0, -hh + p.crouch * k - p.lift], at = (q: P2) => add(rot(q, p.lean), hip);
  const sh: [P2, P2] = [at([-36 * L.tw, -SHOULDER]), at([36 * L.tw, -SHOULDER])], l = 56 * k;
  const arm = [0, 1].map((i) => reach(sh[i], add(p.hands[i], [0, -hh - p.lift]), l, l, p.elbow[i])) as Bones["arm"];
  return { hip, sh, arm, neck: at([0, -NECK]), at };
};
const spun = (p: Pose, q: P2): P2 => (p.spin ? rot(q, p.spin) : q);
/** where a hand is, in the character's own units */
export const handAt = (L: Look, p: Pose, i: 0 | 1): P2 => spun(p, bones(L, p).arm[i][1]);
/** where the business end of a held prop is */
export const tipAt = (L: Look, props: Record<string, Prop>, p: Pose, i: 0 | 1): P2 => {
  const h = p.hold[i], b = bones(L, p).arm[i][1];
  if (!h) return spun(p, b);
  const s = h.scale ?? 1;
  return spun(p, add(b, rot([props[h.prop].tip[0] * s, props[h.prop].tip[1] * s], h.angle)));
};
/** middle of the head */
export const headAt = (L: Look, p: Pose): P2 => spun(p, add(bones(L, p).neck, rot([4, -44], p.lean * 0.6 + p.head)));

/** the mouth, for drinking and spitting */
export const mouthAt = (L: Look, p: Pose): P2 => spun(p, add(bones(L, p).neck, rot([12, -14], p.lean * 0.6 + p.head)));

// ---------------- face ----------------
type Face = [eye: number | "shut" | "squeeze" | "spiral", brow: number, mouth: string];
const FACE: Record<Mood, Face> = {
  calm: [7, 0, "flat"], angry: [7, 0.38, "grit"], roar: [8, 0.42, "open"], shock: [13, -0.3, "o"], pain: ["squeeze", 0.35, "grit"],
  smug: [6, 0.12, "smirk"], dazed: ["spiral", -0.2, "wave"], grin: [7, 0.05, "smile"], strain: ["squeeze", 0.4, "grit"], worried: [6, -0.35, "wave"],
  sleep: ["shut", 0, "flat"],
};
/** draws eyes and brows now, returns the mouth so the beard can go under it */
const face = (mood: Mood, x: number, y: number, L: Look, blink: number, look: number) => {
  const [e0, tilt, m] = FACE[mood], e = typeof e0 === "number" && blink > 0.5 ? "shut" : e0, lx = look * 4;
  const ex = [x - 15, x + 19];
  ex.forEach((X, i) => {
    if (L.oneEye && i === 1) { line([[X - 9, y - 13], [X + 3, y + 9]], "#a5543f", 4, false); line([[X - 9, y], [X, y + 3], [X + 9, y - 1]], INK, 4); return; }
    if (e === "shut") line([[X - 9, y - 1], [X, y + 3], [X + 9, y - 1]], INK, 4.5);
    else if (e === "squeeze") { const s = i ? -1 : 1; line([[X - 7 * s, y - 7], [X + 6 * s, y], [X - 7 * s, y + 7]], INK, 4.5, false); }
    else if (e === "spiral") { c.beginPath(); for (let t = 0; t < 11; t += 0.3) c.lineTo(X + t * Math.cos(t), y + t * Math.sin(t) * 0.9); c.lineWidth = 2.6; c.strokeStyle = INK; c.stroke(); }
    else if (e > 9) { dot(X, y, 11, "#fff", 4); dot(X + 1 + lx, y, 3.6, INK); }
    else if (L.glowEyes && (mood === "roar" || mood === "angry")) { glow(X, y, 17, L.glowEyes, 0.75); dot(X, y, 7, "#f2fcff", 3); dot(X + 1 + lx * 0.6, y, 2.6, INK); }
    else ell(X + lx, y, 5.2, 7, INK);
  });
  const up = e0 === 13 ? 8 : 0;
  ex.forEach((X, i) => { const d = (i ? -1 : 1) * tilt * 13; line([[X - 12, y - 17 - d - up], [X + 12, y - 17 + d - up]], L.brow, L.browW ?? 7, false); });
  if (L.nose) line([[x + 4, y + 2], [x + 12, y + 12], [x + 3, y + 14]], INK, 3.4);
  const mx = x + 4, my = y + 27;
  return () => {
    if (m === "flat") line([[mx - 10, my], [mx + 10, my]], INK, 4.5, false);
    if (m === "smirk") line([[mx - 12, my + 2], [mx + 2, my + 4], [mx + 15, my - 6]], INK, 4.5);
    if (m === "smile") shape([[mx - 16, my - 5], [mx + 18, my - 6], [mx + 14, my + 9], [mx, my + 13], [mx - 12, my + 8]], "#fff", { w: 4, sh: 0 });
    if (m === "grit") {
      shape([[mx - 16, my - 6], [mx + 16, my - 6], [mx + 16, my + 8], [mx - 16, my + 8]], "#fff", { sm: false, w: 4, sh: 0 });
      for (let i = -1; i < 2; i++) line([[mx + i * 8, my - 6], [mx + i * 8, my + 8]], INK, 2.5, false);
      line([[mx - 15, my + 1], [mx + 15, my + 1]], INK, 2.5, false);
    }
    if (m === "open") {
      shape([[mx - 18, my - 9], [mx + 19, my - 10], [mx + 16, my + 16], [mx, my + 22], [mx - 14, my + 15]], "#5a1420", { w: 4, sh: 0 });
      line([[mx - 10, my - 6], [mx + 11, my - 7]], "#fff", 5, false); ell(mx + 1, my + 12, 8, 4, "#e4596a");
    }
    if (m === "o") ell(mx, my + 4, 8, 11, "#5a1420", 4);
    if (m === "wave") line([[mx - 14, my + 3], [mx - 7, my - 3], [mx, my + 3], [mx + 7, my - 3], [mx + 14, my + 3]], INK, 4);
  };
};

const ROUND: P2[] = [[-30, -46], [0, -56], [32, -46], [52, -22], [50, 14], [34, 44], [4, 52], [-28, 44], [-50, 16], [-52, -20]];
/** plain torso outline, w = width factor */
export const torso = (w: number): P2[] => [[-34 * w, -104], [-12, -114], [12, -114], [36 * w, -104], [44 * w, -60], [42 * w, -10], [30 * w, 12], [-28 * w, 12], [-42 * w, -10], [-42 * w, -60]];

/** the head alone, centred on the neck (also used for a head that flies off) */
export const drawHead = (L: Look, p: Pose) => {
  c.save(); c.translate(4, -42);
  L.back();
  shape(L.headPts ?? ROUND, L.skin, { sm: !L.headPts, w: L.headPts ? 7 : 6 });
  const mouth = face(p.mood, 4, -2, L, p.blink, p.look);
  L.beard(mouth); L.top();
  if (p.shard) { shape([[6, -40], [14, -86], [30, -92], [36, -76], [26, -38]], "#6d7a86", { sm: false, w: 4.5 }); line([[18, -46], [26, -80]], "#a9b6c0", 3, false); }
  const sw = p.sweat ?? 0;
  if (sw > 0) for (const k of [0, 1, 2]) { const u = (sw * 1.7 + k / 3) % 1; ell(54 + 34 * u + k * 5, -34 - 26 * u + 46 * u * u + k * 9, 4.5, 8, "#8fd0ff", 3, -0.6); }
  c.restore();
};

/** the whole character, standing on (0, 0) of the current transform */
export const drawWho = (L: Look, props: Record<string, Prop>, p: Pose) => {
  c.save();
  if (p.spin) c.rotate(p.spin);
  if (p.squash) c.scale(1 + 0.6 * p.squash, 1 - p.squash);
  const b = bones(L, p), lw = L.limb ?? 11, k = L.long ?? 1, bone = 66 * (L.limb && L.limb > 14 ? 1.03 : 1) * k;
  if (L.cape) { c.save(); c.translate(...b.hip); c.rotate(p.lean); L.cape(p); c.restore(); }
  p.feet.forEach((f, i) => {
    const [kn, an] = reach([(i ? 13 : -13) * L.tw, b.hip[1] + 2], add(f, [0, -p.lift]), bone, bone, p.knee[i]);
    tube([[(i ? 13 : -13) * L.tw, b.hip[1] + 2], kn, add(an, [0, -7])], L.pants, lw, 3.5, false);
    const s = L.chunky ? 1.5 : 1;
    c.save(); c.translate(...an); c.rotate(p.toe[i]);
    shape([[-9 * (lw / 11), -12], [8, -12], [24 * s, -6], [26 * s, 3], [-11 * (lw / 11), 3]], L.boot, { sm: false, w: 4.5 });
    c.restore();
  });
  const arm = (i: 0 | 1) => {
    const [e, h] = b.arm[i], hd = p.hold[i];
    if (L.noHand === i) {
      const m: P2 = [e[0] + (h[0] - e[0]) * 0.5, e[1] + (h[1] - e[1]) * 0.5], a = Math.atan2(h[1] - e[1], h[0] - e[0]);
      tube([b.sh[i], e, m], L.sleeve, lw - 1, 3.5, false);
      c.save(); c.translate(...m); c.rotate(a); shape([[-3, -8], [20, -13], [15, 0], [20, 13], [-3, 8]], L.sleeve, { sm: false, w: 4 }); tube([[0, -9], [0, 9]], "#fbf6ea", 6, 3, false); c.restore();
      return;
    }
    tube([b.sh[i], e, h], L.sleeve, lw - 1, 3.5, false);
    if (hd) { c.save(); c.translate(...h); c.rotate(hd.angle); if (hd.scale) c.scale(hd.scale, hd.scale); props[hd.prop].draw(); c.restore(); }
    dot(...h, L.handR ?? 8, L.hand, 4);
    if (L.cuff) { const a = Math.atan2(h[1] - e[1], h[0] - e[0]); c.save(); c.translate(...h); c.rotate(a); tube([[-13, -9], [-13, 9]], L.cuff, 6, 3, false); c.restore(); }
  };
  if (p.front !== 2 && p.front !== 0) arm(0);
  if (p.front === 0 || p.front === -1) arm(1);
  c.save(); c.translate(...b.hip); c.rotate(p.lean); L.body(p); c.restore();
  if (!p.headless) { c.save(); c.translate(...b.neck); c.rotate(p.lean * 0.6 + p.head); drawHead(L, p); c.restore(); }
  if (L.extra) { c.save(); c.translate(...b.hip); c.rotate(p.lean); L.extra(); c.restore(); }
  if (p.front === 0 || p.front === 2) arm(0);
  if (p.front === 1 || p.front === 2) arm(1);
  c.restore();
};
