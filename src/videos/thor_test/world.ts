// The duelling ground for the private Thor test: a stony Norse heath with mountains, pines, standing stones and two fire
// bowls. Characters and effects are flat cards drawn fresh every frame by the shared cast rig.
import * as THREE from "three";
import { ctex, rep, grassHD, cloudHD } from "./paint";
import { LIGHTS, LOOK, LightName } from "./lights";
import { TONE, CHAR, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { FPS, camAt, castAt, flyingAt, splinterAt, burstsAt, boltsAt, cardLight, lightAt, flashAt, checkContacts, Burst, CX, V3 } from "./stage";
import { drawWho, useContext2D, ctx, shape, line, dot, ell, glow, INK, P2 } from "../../cast/rig";
import { BIBLE, PROPS } from "../../cast/bible";
import { LitCard, CardLight } from "../../cast/light";
import { SU } from "../../cast/actions";

const lam = new Map<string, THREE.MeshLambertMaterial>();
const col = (c: string, flat = true, map?: () => THREE.Texture) => {
  const k = c + flat + !!map; let m = lam.get(k);
  if (!m) { m = twoTone(new THREE.MeshLambertMaterial({ color: c, flatShading: flat, map: map ? map() : null })); lam.set(k, m); }
  return m;
};
const rng = (seed: number) => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
const rnd = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

// ---------------- cards ----------------
type Mode = "lit" | "hard" | "soft" | "add" | "mul";
/** a square card: `size` metres wide, drawn in `units` units, the drawing's (0,0) at (ox, oy) units from the top left */
type Card = { mode: Mode; x: number; y: number; z: number; size: number; units: number; ox: number; oy: number; rot?: number; flip?: boolean; flat?: boolean; opacity?: number; light?: CardLight; lit?: number; order?: number; draw: () => void };
const TIERS = [192, 384, 768, 1152, 1536, 2048, 3072];
const PLANE = new THREE.PlaneGeometry(1, 1);
class Slot {
  mesh: THREE.Mesh; lit: LitCard; hard: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; add: THREE.MeshBasicMaterial;
  cv = document.createElement("canvas"); tex: THREE.CanvasTexture; px = 0;
  constructor(root: THREE.Object3D) {
    this.cv.width = this.cv.height = 4; this.tex = this.make();
    this.lit = new LitCard(this.tex);
    this.hard = new THREE.MeshBasicMaterial({ map: this.tex, alphaTest: 0.5, side: THREE.DoubleSide });
    this.soft = new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.add = new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false });
    this.mesh = new THREE.Mesh(PLANE, this.lit.mat); this.mesh.layers.set(NOINK); this.mesh.frustumCulled = false; root.add(this.mesh);
  }
  private make() { const t = new THREE.CanvasTexture(this.cv); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; }
  show(c: Card, pxPerM: number) {
    const want = c.size * pxPerM * 1.05, px = TIERS.find((v) => v >= want) ?? TIERS[TIERS.length - 1];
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
const burstCard = (b: Burst): Card[] => {
  const R = b.r * 100, sq = (mode: Mode, k: number, draw: () => void, o: Partial<Card> = {}): Card => ({ mode, x: b.x, y: b.y, z: b.z, size: (R * 2 * k) / 100, units: R * 2 * k, ox: R * k, oy: R * k, draw, ...o }), u = b.t, out = 1 - (1 - u) ** 3;
  switch (b.kind) {
    case "hit": return [sq("add", 2.2, () => glow(0, 0, R * 2.1, "255,214,140", 0.85 * (1 - u))), sq("hard", 1.15, () => { const k = (0.7 + 0.4 * out) * (u > 0.6 ? 1 - (u - 0.6) * 2 : 1); shape(star(R * k, 11, b.seed), "#ffd45e", { sm: false, w: 6, sh: 0 }); shape(star(R * k * 0.62, 9, b.seed + 3), "#fffbe6", { sm: false, w: 0, sh: 0 }); })];
    case "ring": return [sq("add", 1.05, () => { const g = ctx(); g.beginPath(); g.arc(0, 0, R * (0.15 + 0.82 * out), 0, 7); g.lineWidth = 34 * (1 - u) + 2; g.strokeStyle = `rgba(${b.col},${0.85 * (1 - u)})`; g.stroke(); })];
    case "dust": return [sq("hard", 1.35, () => { const n = b.n ?? (R < 100 ? 5 : 9), floor = b.y * 100; for (let i = 0; i < n; i++) { const a = Math.PI * ((i + 0.5) / n), up = b.n ? 1.1 : 0.42, d = R * (0.35 + 0.6 * out) * (0.7 + 0.5 * rnd(i, b.seed)), s = R * (b.n ? 0.42 : 0.24) * (0.6 + 0.6 * rnd(i, b.seed + 1)) * Math.sin(Math.PI * Math.min(1, 0.22 + 0.78 * u)); if (s > 2) ell(-d * Math.cos(a), Math.min(-d * Math.sin(a) * up * out, floor - s * 0.8), s, s * 0.85, i % 3 ? "#d8cbb6" : "#c3b49c", 4); } if (b.n) for (let i = 0; i < 9; i++) { const s = R * 0.5 * Math.sin(Math.PI * Math.min(1, 0.42 + 0.58 * u)) - 6; if (s > 0) ell(R * 1.2 * (rnd(i, 4) - 0.5), Math.min(R * 0.9 * (rnd(i, 5) - 0.6), floor - s * 0.8), s, s, "#d8cbb6", 4); } })];
    case "stones": return [sq("lit", 1.5, () => { for (let i = 0; i < (b.n ?? 12); i++) { const a = rnd(i, b.seed) * 6.283, v = 0.35 + 0.75 * rnd(i, b.seed + 1), slow = b.col ? 1 - Math.exp(-2.6 * u) : u, x = R * v * slow * Math.cos(a) * 1.25, y = (b.col ? R * v * slow * Math.sin(a) + R * 1.5 * u * u : -R * v * (3.2 * u - 3.4 * u * u) * Math.abs(Math.sin(a))), q = (8 + 26 * rnd(i, b.seed + 2) ** 2) * (b.col ? 1.0 : 0.8) * Math.min(1, 6 * (1 - u)); stone(x, y, q, i + u * (6 + 8 * rnd(i, 9)) * (i % 2 ? 1 : -1), b.col === "hone" ? (i % 3 ? "#6d7a86" : "#93a1ae") : b.col === "head" ? (i % 5 === 0 ? "#6f9a4f" : i % 3 ? "#a09bb8" : "#8b86a6") : i % 2 ? "#7d7a72" : "#98938a"); } }, { light: undefined })];
    case "sparks": return [sq("add", 1.1, () => { for (let i = 0; i < (b.n ?? 10); i++) { const a = rnd(i, b.seed) * 6.283, v = R * (0.5 + 0.55 * rnd(i, b.seed + 1)), r0 = v * out * 0.75, r1 = v * out; line([[r0 * Math.cos(a), r0 * Math.sin(a)], [r1 * Math.cos(a), r1 * Math.sin(a)]], `rgba(255,${190 + 50 * rnd(i, 2)},110,${1 - u})`, 7 * (1 - u) + 2, false); } })];
    case "speed": return [sq("add", 1.1, () => { const g = ctx(); g.beginPath(); g.arc(-R * 0.25, R * 0.1, R * 0.72, -2.4, -2.4 + 2.5 * Math.min(1, u * 2.4)); g.lineWidth = 52 * (1 - u); g.strokeStyle = `rgba(225,240,255,${0.75 * (1 - u)})`; g.stroke(); })];
    case "stars": return [sq("hard", 1.4, () => { for (let i = 0; i < 4; i++) { const a = u * 4.4 + (i * Math.PI) / 2, x = R * Math.cos(a), y = R * 0.3 * Math.sin(a), g = ctx(); g.save(); g.translate(x, y); g.rotate(u * 3 + i); shape(Array.from({ length: 10 }, (_, k): P2 => { const q = k % 2 ? 6 : 14, w = (k * Math.PI) / 5; return [q * Math.cos(w), q * Math.sin(w)]; }), "#ffd45e", { sm: false, w: 3.5, sh: 0 }); g.restore(); } })];
    default: return [];
  }
};

export class World {
  root = new THREE.Group();
  private slots: Slot[] = []; private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial; private fog = new THREE.Fog("#888", 25, 300);
  private sun = new THREE.DirectionalLight("#fff", 2); private hemi = new THREE.HemisphereLight("#fff", "#888", 0.5);
  private clouds: THREE.Mesh[] = []; private maps: Record<string, THREE.Texture[]> = {}; private sunDisc: THREE.Mesh;
  private bowls: [number, number][] = [[-6.3, 0.4], [7.0, 0.4], [1.9, 0.5]];

  constructor() {
    checkContacts();
    const R = this.root, r = rng(5);
    this.skyMat = new THREE.ShaderMaterial({ uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() }, c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() }, fl: { value: 0 } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; uniform float fl; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0)); vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el)); c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el)); c = mix(c, c4, smoothstep(e.z, e.w, el)); gl_FragColor = vec4(c * (1.0 + 1.3 * fl) + vec3(0.10, 0.14, 0.24) * fl, 1.0); }`, side: THREE.BackSide, depthWrite: false, fog: false });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat); this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK); R.add(this.sky);
    this.sunDisc = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), new THREE.MeshBasicMaterial({ map: ctex("lowSun", 512, 512, (g) => { const q = g.createRadialGradient(256, 256, 0, 256, 256, 256); q.addColorStop(0, "rgba(255,244,214,1)"); q.addColorStop(0.1, "rgba(255,232,180,1)"); q.addColorStop(0.125, "rgba(255,196,120,.6)"); q.addColorStop(0.45, "rgba(255,160,90,.2)"); q.addColorStop(1, "rgba(255,150,80,0)"); g.fillStyle = q; g.fillRect(0, 0, 512, 512); }), color: new THREE.Color(2.2, 1.7, 1.2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    this.sunDisc.rotation.y = Math.PI; this.sunDisc.layers.set(NOINK); this.sunDisc.renderOrder = -0.5; R.add(this.sunDisc);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); R.add(this.sun, this.sun.target, this.hemi);
    for (const L of ["golden", "storm", "day"] as LightName[]) this.maps[L] = [0, 1, 2, 3].map((k) => cloudHD(k, LOOK[L].cloud));
    for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(PLANE, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false })); const w = 190 + (i % 3) * 70; m.scale.set(w, w / 2, 1); m.rotation.y = Math.PI; m.layers.set(NOINK); this.clouds.push(m); R.add(m); }
    // ---- heath ----
    const ground = new THREE.Mesh(new THREE.CircleGeometry(420, 64), col("#a9b098", false, () => rep(grassHD(), 210, 210))); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; R.add(ground);
    const add = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, s: V3 = [1, 1, 1], rot: V3 = [0, 0, 0]) => { const o = new THREE.Mesh(g, m); o.position.set(-x, y, z); o.scale.set(...s); o.rotation.set(...rot); o.castShadow = z < 40; o.receiveShadow = true; R.add(o); return o; };
    const rock = new THREE.DodecahedronGeometry(1, 0), cone = new THREE.ConeGeometry(1, 1, 7), peak = new THREE.ConeGeometry(1, 1, 5), slab = new THREE.CylinderGeometry(0.62, 0.8, 1, 5), pole = new THREE.CylinderGeometry(0.1, 0.13, 1, 6);
    for (let i = 0; i < 90; i++) { const x = -30 + 85 * r(), z = i % 6 ? 2.2 + 26 * r() ** 1.6 : -2.6 - 1.2 * r(), s = i % 6 ? 0.16 + 0.75 * r() ** 2 : 0.08 + 0.1 * r(); add(rock, col(["#8f8c86", "#a19c92", "#7d7f82"][i % 3]), x, s * 0.25, z, [s * 1.4, s * 0.8, s], [r() * 3, r() * 3, 0]); }
    for (let i = 0; i < 15; i++) { const x = -27 + i * 5.6 + 2 * r(), h = 2.2 + 2.1 * r(); add(slab, col(i % 2 ? "#8b8993" : "#9b978f"), x, h * 0.46, 7 + 4 * r(), [1, h, 0.55], [0.08 * (r() - 0.5), r() * 3, 0.22 * (r() - 0.5)]); }
    for (let i = 0; i < 70; i++) { const x = -70 + 165 * r(), z = 20 + 34 * r(), h = 5 + 5 * r(); for (let k = 0; k < 3; k++) add(cone, col(["#35584a", "#2d4c44", "#41664f"][i % 3]), x, h * (0.34 + 0.24 * k), z, [h * (0.27 - 0.07 * k), h * 0.42, h * (0.27 - 0.07 * k)], [0, r() * 3, 0]); add(pole, col("#5d4636"), x, h * 0.08, z, [h * 0.35, h * 0.2, h * 0.35]); }
    for (let i = 0; i < 17; i++) { const x = -190 + i * 25 + 12 * r(), h = 42 + 50 * r(), z = 120 + 60 * r(), w = h * (0.75 + 0.3 * r()), a = r() * 3; add(peak, col(i % 2 ? "#6f7690" : "#7c819a"), x, h * 0.46, z, [w, h, w], [0, a, 0]); add(peak, col("#eef2fa"), x, h * 0.835, z, [w * 0.27, h * 0.262, w * 0.27], [0, a, 0]); }
    for (let i = 0; i < 16; i++) { const x = CX - 2.2 + 3.9 * r(), z = -1.6 - 2.6 * r(), s = 0.05 + 0.09 * r(); add(rock, col(i % 3 ? "#a19c92" : "#8f8c86"), x, s * 0.3, z, [s * 1.4, s * 0.8, s], [r() * 3, r() * 3, 0]); for (let k = 0; k < 4; k++) add(cone, col("#5f8f3a"), x + 0.3 + 0.045 * k, 0.07, z + 0.2 * r(), [0.02, 0.12 + 0.08 * r(), 0.02], [0, 0, 0.35 * (k - 1.5) * 0.6]); }
    for (const [x, z] of this.bowls) { add(slab, col("#77737d"), x, 0.42, z, [0.42, 0.84, 0.42]); add(new THREE.CylinderGeometry(0.44, 0.26, 0.26, 9), col("#4a4650"), x, 0.95, z); }
  }

  update(f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene, height: number) {
    const t = f / FPS, c = camAt(t), name = lightAt(t), Lt = LIGHTS[name], K = LOOK[name], fl = flashAt(t);
    const w = (p: V3) => new THREE.Vector3(-p[0], p[1], p[2]), look = w(c.look);
    cam.position.copy(w(c.pos)); cam.up.set(0, 1, 0); cam.lookAt(look); cam.rotateZ(c.roll); cam.fov = c.fov; cam.near = 0.2; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); cam.layers.enable(NOINK);
    // ---- light, sky, fog ----
    const az = THREE.MathUtils.degToRad(Lt.az), el = THREE.MathUtils.degToRad(Lt.el), dir = new THREE.Vector3(-Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    this.sun.position.copy(look).addScaledVector(dir, 120); this.sun.target.position.copy(look); this.sun.intensity = Lt.sunI; this.sun.color.set(Lt.sunCol);
    const s = this.sun.shadow.camera, q = 26; s.left = s.bottom = -q; s.right = s.top = q; s.near = 10; s.far = 260; s.updateProjectionMatrix(); this.sun.shadow.bias = Lt.bias; this.sun.shadow.normalBias = 0.04;
    const up = (v: V3, k: number, a: number): V3 => [v[0] * (1 + k * fl) + a * fl, v[1] * (1 + k * fl) + a * fl, v[2] * (1 + k * fl) + a * fl];
    TONE.uLitCol.value.set(...up(Lt.lit, 0.9, 0.1)); TONE.uShadeCol.value.set(...up(Lt.shade, 1.3, 0.05)); TONE.uShadeLift.value.set(...Lt.lift); TONE.uLambert.value = Lt.lambert; TONE.uSideK.value = Lt.sideK; TONE.uTerm.value = Lt.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...Lt.charTint);
    const su = this.skyMat.uniforms; K.sky.c.forEach((h, i) => untone(h, su["c" + i].value)); const e = K.sky.e.map((d) => THREE.MathUtils.degToRad(d)); su.e.value.set(e[1], e[2], e[3], e[4]); su.fl.value = fl;
    this.sky.position.copy(cam.position); untone(Lt.fog, this.fog.color); this.fog.near = Lt.fogNear; this.fog.far = Lt.fogFar; scene.fog = this.fog; scene.background = null;
    this.sunDisc.visible = name === "golden"; this.sunDisc.position.set(cam.position.x + 55, 62, 500);
    this.clouds.forEach((m, i) => { m.position.set(-(-330 + i * 82 + c.pos[0] * 0.4 + t * 3), 120 + (i % 3) * 52, 380 + (i % 2) * 60); (m.material as THREE.MeshBasicMaterial).map = this.maps[name][i % 4]; (m.material as THREE.MeshBasicMaterial).color.setScalar(1.05 + 1.4 * fl); });
    // ---- cards ----
    const cards: Card[] = [], fire = name !== "day";
    for (const b of boltsAt(t)) cards.push({ mode: "add", x: b.x, y: 0, z: b.z, size: b.h, units: 1000, ox: 500, oy: 1000, order: 2, draw: () => {
      const p: P2[] = []; for (let i = 0; i <= 11; i++) p.push([(rnd(i, b.seed) - 0.5) * 150 * Math.sin((Math.PI * i) / 11) + (i === 0 ? 70 : 0), -1000 + (i * 1000) / 11]);
      const br: P2[] = [p[5], [p[5][0] + 90, p[5][1] + 90], [p[5][0] + 120, p[5][1] + 210], [p[5][0] + 190, p[5][1] + 300]];
      for (const [wd, a] of [[64, 0.12], [34, 0.28], [13, 1]] as const) { line(p, `rgba(${wd < 20 ? "245,252,255" : "120,190,255"},${a * b.k})`, wd, false); line(br, `rgba(${wd < 20 ? "245,252,255" : "120,190,255"},${a * b.k})`, wd * 0.5, false); }
    } });
    if (fire) this.bowls.forEach(([x, z], i) => {
      cards.push({ mode: "add", x, y: 1.3, z: z + 0.05, size: 5.4, units: 540, ox: 270, oy: 270, order: 2, draw: () => glow(0, 0, 268, "255,140,50", 0.42 + 0.05 * Math.sin(t * 17 + i)) },
        { mode: "add", x, y: 0.02, z: z - 0.4, size: 7, units: 700, ox: 350, oy: 350, flat: true, order: 0.6, draw: () => glow(0, 0, 340, "255,140,50", 0.4 + 0.04 * Math.sin(t * 13 + i)) },
        { mode: "hard", x, y: 1.0, z, size: 2, units: 200, ox: 100, oy: 190, draw: () => { for (const [k, colr] of [[1, "#ff7a2a"], [0.68, "#ffb53a"], [0.38, "#fff0a8"]] as const) { const n = (j: number) => Math.sin(t * (11 + 3 * j) + j * 2 + i * 4) * 9; shape([[-34 * k, 0], [-42 * k, -34 * k], [-26 * k + n(1) * k, -70 * k], [-14 * k, -58 * k], [n(2) * k, -128 * k + n(3)], [16 * k, -64 * k], [30 * k + n(4) * k, -84 * k], [42 * k, -34 * k], [34 * k, 0]], colr, { w: k === 1 ? 5 : 0, sh: 0 }); } } });
    });
    const actors = castAt(t);
    for (const a of actors) {
      const E = BIBLE[a.who], k = SU * (a.scale ?? E.size), units = 860, sh = a.shadow ?? 1, lying = Math.abs(a.p.spin) > 1;
      if (sh > 0.05) cards.push({ mode: "soft", x: a.x + (lying ? (a.flip ? 1 : -1) * 165 * k : 0), y: 0.025, z: a.z - 0.05, size: (lying ? 420 : 210) * k, units: 200, ox: 100, oy: 100, flat: true, order: 0.5, opacity: 0.55 * sh, draw: () => { const g = ctx(); g.save(); g.scale(1, 0.42); glow(0, 0, 98, "20,14,44", 1); g.restore(); } });
      cards.push({ mode: "lit", x: a.x, y: a.y, z: a.z, size: units * k, units, ox: 430, oy: lying ? 430 : 650, flip: a.flip, light: cardLight(a, t), lit: a.light === "warm" ? 1 : a.light === "dawn" ? 1 : a.who === "thor" ? 1 : -1, draw: () => drawWho(E.look, PROPS, a.p) });
    }
    const air = cardLight({ who: "thor", light: name === "golden" ? "warm" : name === "storm" ? "storm" : "dawn" } as Parameters<typeof cardLight>[0], t);
    for (const p of flyingAt(t)) {
      const k = SU * p.scale, mid = p.prop === "hone" ? -66 : -64;
      if (p.trail) { const [vx, vy] = p.trail, len = Math.min(3.4, Math.hypot(vx, vy) * 0.22), a = Math.atan2(vy, vx); cards.push({ mode: "add", x: p.x, y: p.y, z: p.z + 0.06, size: len * 2, units: 200, ox: 100, oy: 100, rot: -a, order: 0.9, draw: () => { const g = ctx(), q2 = g.createLinearGradient(0, 0, 98, 0); q2.addColorStop(0, p.prop === "hone" ? "rgba(215,200,255,.6)" : "rgba(150,220,255,.75)"); q2.addColorStop(1, "rgba(120,180,255,0)"); g.fillStyle = q2; const h = Math.min(60, 22 / len); g.beginPath(); g.moveTo(0, -h); g.lineTo(98, 0); g.lineTo(0, h); g.fill(); } }); }
      cards.push({ mode: "lit", x: p.x, y: p.y, z: p.z, size: 300 * k, units: 300, ox: 150, oy: 150, light: air, draw: () => { const g = ctx(); g.save(); g.rotate(p.rot); g.translate(0, -mid); PROPS[p.prop].draw(); g.restore(); } });
    }
    const sp = splinterAt(t);
    if (sp) cards.push({ mode: "lit", x: sp.x, y: sp.y, z: -0.1, size: 0.8, units: 146, ox: 73, oy: 73, light: air, draw: () => { const g = ctx(); g.save(); g.rotate(sp.rot); shape([[-10, 26], [-8, -20], [6, -30], [14, -14], [10, 26]], "#6d7a86", { sm: false, w: 4.5 }); g.restore(); } });
    for (const b of burstsAt(t)) for (const k of burstCard(b)) cards.push(k.mode === "lit" ? { ...k, light: air } : k);
    const camZ = cam.position.z, f2 = height / (2 * Math.tan((c.fov * Math.PI) / 360));
    // big cards seen from close by: paint only the square that is in view (sharper, and several times faster)
    cards.forEach((k) => {
      if (k.flat || k.rot) return;
      const dz = k.z - camZ, v = (dz / (c.look[2] - c.pos[2])), side = Math.max(1.2, 2.5 * dz * Math.tan((c.fov * Math.PI) / 360));
      if (dz <= 0.2 || side >= k.size) return;
      const u = k.size / k.units, h = side / u / 2, sx = k.flip ? -1 : 1, fit = (q: number, lo: number, hi: number) => Math.min(Math.max(q, lo), hi);
      const x0 = fit(((c.pos[0] + (c.look[0] - c.pos[0]) * v - k.x) / u) * sx - h, -k.ox, k.units - k.ox - 2 * h), y0 = fit(-(c.pos[1] + (c.look[1] - c.pos[1]) * v - k.y) / u - h, -k.oy, k.units - k.oy - 2 * h);
      k.ox = -x0; k.oy = -y0; k.units = 2 * h; k.size = side;
    });
    cards.forEach((k, i) => { while (this.slots.length <= i) this.slots.push(new Slot(this.root)); this.slots[i].show(k, f2 / Math.max(0.6, k.z - camZ)); });
    for (let i = cards.length; i < this.slots.length; i++) this.slots[i].mesh.visible = false;
    void dot; void INK; void CX;
    return look;
  }
}
