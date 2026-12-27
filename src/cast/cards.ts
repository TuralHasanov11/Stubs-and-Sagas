// The card engine shared by all shorts: characters, props, light and effects are flat pictures drawn fresh every frame and
// stood up in the 3D world. Stage coordinates: X to the screen's right, Y up, Z away from the camera, metres.
// SPEED: the time of a frame is almost only the number of pixels painted here (Thor test: 77 million a frame = 1.2 s,
// 9 million = 0.24 s). So: cards outside the picture are skipped, big cards are cropped to the view, and soft light
// gets a small `max`. Give every new glow, shadow or trail a `max` of 256-512.
import * as THREE from "three";
import { useContext2D, ctx, shape, line, ell, glow, P2 } from "./rig";
import { LitCard, CardLight, V3 } from "./light";

const rnd = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
export type Burst = { kind: "hit" | "ring" | "dust" | "stones" | "sparks" | "stars" | "speed"; x: number; y: number; z: number; r: number; t: number; seed: number; col?: string; dir?: number; n?: number };

export type Mode = "lit" | "hard" | "soft" | "add" | "mul";
/** a square card: `size` metres wide, drawn in `units` units, the drawing's (0,0) at (ox, oy) units from the top left */
export type Card = { mode: Mode; x: number; y: number; z: number; size: number; units: number; ox: number; oy: number; rot?: number; flip?: boolean; flat?: boolean; opacity?: number; light?: CardLight; lit?: number; order?: number;
  /** most pixels this card may use: soft light needs very few, and pixels are what makes a frame slow */
  max?: number; draw: () => void };
const TIERS = [128, 192, 256, 384, 512, 768, 1024, 1280, 1536, 1792, 2048, 2560, 3072];
const PLANE = new THREE.PlaneGeometry(1, 1);
class Slot {
  mesh: THREE.Mesh; lit: LitCard; hard: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; add: THREE.MeshBasicMaterial;
  cv = document.createElement("canvas"); tex: THREE.CanvasTexture; px = 0;
  constructor(root: THREE.Object3D, layer: number) {
    this.cv.width = this.cv.height = 4; this.tex = this.make();
    this.lit = new LitCard(this.tex);
    this.hard = new THREE.MeshBasicMaterial({ map: this.tex, alphaTest: 0.5, side: THREE.DoubleSide });
    this.soft = new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.add = new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false });
    this.mesh = new THREE.Mesh(PLANE, this.lit.mat); this.mesh.layers.set(layer); this.mesh.frustumCulled = false; root.add(this.mesh);
  }
  private make() { const t = new THREE.CanvasTexture(this.cv); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; }
  show(c: Card, pxPerM: number) {
    const want = Math.min(c.max ?? 3072, c.size * pxPerM * 1.05), px = TIERS.find((v) => v >= want) ?? TIERS[TIERS.length - 1];
    if (px !== this.px) { // a new canvas size needs a new texture on the GPU
      this.tex.dispose(); this.cv.width = this.cv.height = this.px = px; this.tex = this.make();
      for (const m of [this.lit.mat, this.hard, this.soft, this.add]) m.map = this.tex;
    }
    const g = this.cv.getContext("2d")!, k = px / c.units;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, px, px); g.setTransform(k, 0, 0, k, c.ox * k, c.oy * k);
    useContext2D(g, (c.lit ?? 1) * (c.flip ? -1 : 1)); c.draw(); this.tex.needsUpdate = true;
    const m = this.mesh, u = c.size / c.units, dx = (c.units / 2 - c.ox) * u * (c.flip ? -1 : 1), dy = (c.oy - c.units / 2) * u;
    m.visible = true; m.material = c.mode === "lit" ? this.lit.mat : c.mode === "hard" ? this.hard : c.mode === "add" ? this.add : this.soft;
    this.soft.opacity = this.add.opacity = c.opacity ?? 1; m.renderOrder = c.order ?? (c.mode === "lit" || c.mode === "hard" ? 1 : 3);
    const r = c.rot ?? 0;
    // stage X runs to the screen's right = world -x, and the card is turned round to face the lens
    m.position.set(-(c.x + dx * Math.cos(r) + dy * Math.sin(r)), c.y + dy * Math.cos(r) - dx * Math.sin(r), c.z);
    if (c.flat) { m.position.set(-c.x, c.y, c.z); m.rotation.set(-Math.PI / 2, 0, 0); } else m.rotation.set(0, Math.PI, -r, "YXZ");
    m.scale.set(c.flip ? -c.size : c.size, c.size, 1);
    if (c.light) this.lit.set({ ...c.light, key: c.light.key && { ...c.light.key, at: [-c.light.key.at[0], c.light.key.at[1], c.z] } }, m, c.units, !!c.flip);
  }
}

// ---------------- effect drawings, 100 units = 1 metre ----------------
const star = (r: number, n: number, seed: number): P2[] => Array.from({ length: n * 2 }, (_, i) => { const R = i % 2 ? r * 0.45 : r * (0.78 + 0.3 * rnd(i, seed)), a = (i * Math.PI) / n + rnd(seed) * 6; return [R * Math.cos(a), R * Math.sin(a)]; });
const stone = (x: number, y: number, q: number, a: number, c: string) => {
  const g = ctx(); g.save(); g.translate(x, y); g.rotate(a);
  shape([[-q, -q * 0.4], [0, -q], [q, -q * 0.3], [q * 0.6, q * 0.8], [-q * 0.7, q * 0.7]], c, { sm: false, w: 4, sh: 0.25 }); g.restore();
};
export const burstCard = (b: Burst): Card[] => {
  const R = b.r * 100, sq = (mode: Mode, k: number, draw: () => void, o: Partial<Card> = {}): Card => ({ mode, x: b.x, y: b.y, z: b.z, size: (R * 2 * k) / 100, units: R * 2 * k, ox: R * k, oy: R * k, draw, ...o }), u = b.t, out = 1 - (1 - u) ** 3;
  switch (b.kind) {
    case "hit": return [sq("add", 2.2, () => glow(0, 0, R * 2.1, "255,214,140", 0.85 * (1 - u)), { max: 256 }), sq("hard", 1.15, () => { const k = (0.7 + 0.4 * out) * (u > 0.6 ? 1 - (u - 0.6) * 2 : 1); shape(star(R * k, 11, b.seed), "#ffd45e", { sm: false, w: 6, sh: 0 }); shape(star(R * k * 0.62, 9, b.seed + 3), "#fffbe6", { sm: false, w: 0, sh: 0 }); })];
    case "ring": return [sq("add", 1.05, () => { const g = ctx(); g.beginPath(); g.arc(0, 0, R * (0.15 + 0.82 * out), 0, 7); g.lineWidth = 34 * (1 - u) + 2; g.strokeStyle = `rgba(${b.col},${0.85 * (1 - u)})`; g.stroke(); }, { max: 1024 })];
    case "dust": return [sq("hard", 1.35, () => { const n = b.n ?? (R < 100 ? 5 : 9), floor = b.y * 100; for (let i = 0; i < n; i++) { const a = Math.PI * ((i + 0.5) / n), up = b.n ? 1.1 : 0.42, d = R * (0.35 + 0.6 * out) * (0.7 + 0.5 * rnd(i, b.seed)), s = R * (b.n ? 0.42 : 0.24) * (0.6 + 0.6 * rnd(i, b.seed + 1)) * Math.sin(Math.PI * Math.min(1, 0.22 + 0.78 * u)); if (s > 2) ell(-d * Math.cos(a), Math.min(-d * Math.sin(a) * up * out, floor - s * 0.8), s, s * 0.85, i % 3 ? "#d8cbb6" : "#c3b49c", 4); } if (b.n) for (let i = 0; i < 9; i++) { const s = R * 0.5 * Math.sin(Math.PI * Math.min(1, 0.42 + 0.58 * u)) - 6; if (s > 0) ell(R * 1.2 * (rnd(i, 4) - 0.5), Math.min(R * 0.9 * (rnd(i, 5) - 0.6), floor - s * 0.8), s, s, "#d8cbb6", 4); } })];
    case "stones": return [sq("lit", 1.5, () => { for (let i = 0; i < (b.n ?? 12); i++) { const a = rnd(i, b.seed) * 6.283, v = 0.35 + 0.75 * rnd(i, b.seed + 1), slow = b.col ? 1 - Math.exp(-2.6 * u) : u, x = R * v * slow * Math.cos(a) * 1.25, y = (b.col ? R * v * slow * Math.sin(a) + R * 1.5 * u * u : -R * v * (3.2 * u - 3.4 * u * u) * Math.abs(Math.sin(a))), q = (8 + 26 * rnd(i, b.seed + 2) ** 2) * (b.col ? 1.0 : 0.8) * Math.min(1, 6 * (1 - u)); stone(x, y, q, i + u * (6 + 8 * rnd(i, 9)) * (i % 2 ? 1 : -1), b.col === "hone" ? (i % 3 ? "#6d7a86" : "#93a1ae") : b.col === "head" ? (i % 5 === 0 ? "#6f9a4f" : i % 3 ? "#a09bb8" : "#8b86a6") : i % 2 ? "#7d7a72" : "#98938a"); } }, { light: undefined })];
    case "sparks": return [sq("add", 1.1, () => { for (let i = 0; i < (b.n ?? 10); i++) { const a = rnd(i, b.seed) * 6.283, v = R * (0.5 + 0.55 * rnd(i, b.seed + 1)), r0 = v * out * 0.75, r1 = v * out; line([[r0 * Math.cos(a), r0 * Math.sin(a)], [r1 * Math.cos(a), r1 * Math.sin(a)]], `rgba(255,${190 + 50 * rnd(i, 2)},110,${1 - u})`, 7 * (1 - u) + 2, false); } })];
    case "speed": return [sq("add", 1.1, () => { const g = ctx(); g.beginPath(); g.arc(-R * 0.25, R * 0.1, R * 0.72, -2.4, -2.4 + 2.5 * Math.min(1, u * 2.4)); g.lineWidth = 52 * (1 - u); g.strokeStyle = `rgba(225,240,255,${0.75 * (1 - u)})`; g.stroke(); }, { max: 768 })];
    case "stars": return [sq("hard", 1.4, () => { for (let i = 0; i < 4; i++) { const a = u * 4.4 + (i * Math.PI) / 2, x = R * Math.cos(a), y = R * 0.3 * Math.sin(a), g = ctx(); g.save(); g.translate(x, y); g.rotate(u * 3 + i); shape(Array.from({ length: 10 }, (_, k): P2 => { const q = k % 2 ? 6 : 14, w = (k * Math.PI) / 5; return [q * Math.cos(w), q * Math.sin(w)]; }), "#ffd45e", { sm: false, w: 3.5, sh: 0 }); g.restore(); } })];
    default: return [];
  }
};

/** Draws a list of cards each frame. `layer` = the layer the ink pass leaves alone (NOINK in ink.ts). */
export class CardStage {
  private slots: Slot[] = [];
  constructor(private root: THREE.Object3D, private layer: number) {}
  /** cards of this frame, the camera in stage coordinates (looking towards +Z), height of the picture in pixels */
  show(cards: Card[], c: { pos: V3; look: V3; fov: number }, height: number) {
    const camZ = c.pos[2], f2 = height / (2 * Math.tan((c.fov * Math.PI) / 360));
    // nothing is painted for cards that are wholly outside the picture
    const half = Math.tan((c.fov * Math.PI) / 360) * 1.12;
    for (let i = cards.length - 1; i >= 0; i--) {
      const k = cards[i], dz = k.z - camZ, v = dz / (c.look[2] - c.pos[2]), r = k.size * (Math.abs(k.ox / k.units - 0.5) + Math.abs(k.oy / k.units - 0.5) + 0.71);
      const dx = Math.abs(k.x - (c.pos[0] + (c.look[0] - c.pos[0]) * v)), dy = Math.abs(k.y - (c.pos[1] + (c.look[1] - c.pos[1]) * v));
      if (!k.flat && (dz + r < 0.2 || (dz > 0.2 && (dx - r > dz * half * 0.75 || dy - r > dz * half * 1.1)))) cards.splice(i, 1);
    }
    // big cards seen from close by: paint only the square that is in view (sharper, and several times faster)
    cards.forEach((k) => {
      if (k.flat || k.rot) return;
      const dz = k.z - camZ, v = (dz / (c.look[2] - c.pos[2])), side = Math.max(1.2, 2.5 * dz * Math.tan((c.fov * Math.PI) / 360));
      if (dz <= 0.2 || side >= k.size) return;
      const u = k.size / k.units, h = side / u / 2, sx = k.flip ? -1 : 1, fit = (q: number, lo: number, hi: number) => Math.min(Math.max(q, lo), hi);
      const x0 = fit(((c.pos[0] + (c.look[0] - c.pos[0]) * v - k.x) / u) * sx - h, -k.ox, k.units - k.ox - 2 * h), y0 = fit(-(c.pos[1] + (c.look[1] - c.pos[1]) * v - k.y) / u - h, -k.oy, k.units - k.oy - 2 * h);
      k.ox = -x0; k.oy = -y0; k.units = 2 * h; k.size = side;
    });
    cards.forEach((k, i) => { while (this.slots.length <= i) this.slots.push(new Slot(this.root, this.layer)); this.slots[i].show(k, f2 / Math.max(0.6, k.z - camZ)); });
    for (let i = cards.length; i < this.slots.length; i++) this.slots[i].mesh.visible = false;
  }
}
