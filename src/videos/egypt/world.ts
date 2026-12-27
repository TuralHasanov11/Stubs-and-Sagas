// The Egypt short's three.js world. Four sets, 2 km apart (story.ts SET), each with its own ground:
//   NUN     the dark water before creation and the mound that rises out of it (posed per shot)
//   EGYPT   Giza: sand, three pyramids with golden tips, palms, a green bank and the Nile
//   HEAVEN  a cloud floor with a throne and lotus columns; the senet table for Thoth and the Moon
//   WALL    a temple wall painted with 360 day tiles, crossed out as the curse lands, and five golden tiles above them
// Lighting, sky, fog, ink-friendly geometry and the camera-relative sun follow the bridge template.
import * as THREE from "three";
import { ctex, rep, stoneHD, cloudHD } from "./paint";
import { LIGHTS, LOOK, LightName } from "./lights";
import { TONE, CHAR, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, WIDE, Stage, tier } from "./cards";
import { SHOTS, camAt, FPS, V3, SET, MOUND } from "./story";
import { stageFor, propState, PropState } from "./scenes";

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const mats = new Map<string, THREE.MeshLambertMaterial>();
const lam = (key: string, make: () => THREE.MeshLambertMaterialParameters, flat = false) => {
  let m = mats.get(key);
  if (!m) { m = twoTone(new THREE.MeshLambertMaterial({ ...make(), flatShading: flat })); mats.set(key, m); }
  return m;
};
const col = (c: string, flat = false) => lam(c + (flat ? "f" : ""), () => ({ color: c }), flat);
const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, cast = true) => {
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; return o;
};
const rng = (seed: number) => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };

const discTex = () => ctex("sunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const haloTex = () => ctex("sunHalo", 256, 256, (g) => {
  const im = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = Math.hypot(x - 127.5, y - 127.5) / 128;
    const a = (0.55 * Math.exp(-((u / 0.25) ** 2)) + 0.35 * Math.exp(-((u / 0.6) ** 2))) * (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
    const i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * Math.min(1, a));
  }
  g.putImageData(im, 0, 0);
});

// ---------------- scenery pieces ----------------
const rock = (g: THREE.Group, x: number, y: number, z: number, s: number, seed: number, c = "#a39886") => {
  const r = rng(seed), o = mesh(new THREE.DodecahedronGeometry(s, 0), col(c, true), x, y, z);
  o.rotation.set(r() * 3, r() * 3, r() * 3); o.scale.set(1 + r() * 0.4, 0.6 + r() * 0.3, 1 + r() * 0.3); g.add(o);
};
const box = (g: THREE.Object3D, w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number) => { const o = mesh(new THREE.BoxGeometry(w, h, d), m, x, y + h / 2, z); g.add(o); return o; };
const ground = (g: THREE.Group, x: number, y: number, z: number, r: number, mat: THREE.Material) => { const o = mesh(new THREE.CircleGeometry(r, 64), mat, x, y, z, false); o.rotation.x = -Math.PI / 2; g.add(o); return o; };
/** one date-palm frond: a drooping leaf blade with a raised spine, tapering to a point */
const frondGeo = (() => {
  const n = 7, v: number[] = [], ix: number[] = [];
  for (let i = 0; i <= n; i++) { const t = i / n, x = 2.5 * t, y = 0.95 * t - 2.1 * t * t, hw = 0.36 * Math.sin(Math.PI * (0.1 + 0.9 * t)) + 0.01; v.push(x, y - 0.16 * hw, -hw, x, y + 0.12, 0, x, y - 0.16 * hw, hw); }
  for (let i = 0; i < n; i++) for (const k of [0, 1]) { const a = i * 3 + k, b = a + 3; ix.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
})();
const palm = (g: THREE.Group, x: number, z: number, s: number, seed: number) => {
  const r = rng(seed), lean = (r() - 0.5) * 0.9, trunk = col("#a07a50", true);
  const L = ["#6fae4a", "#588f3e"].map((c) => { const m = col(c); m.side = THREE.DoubleSide; return m; });
  for (let i = 0; i < 6; i++) g.add(mesh(new THREE.CylinderGeometry((0.2 - i * 0.012) * s, (0.15 - i * 0.008) * s, 0.86 * s, 8), trunk, x + lean * (i / 6) ** 2 * s, (0.43 + i * 0.84) * s, z));
  for (let i = 0; i < 11; i++) { const f = mesh(frondGeo, L[i % 2], x + lean * 0.9 * s, (5.0 + (i % 2) * 0.12) * s, z); f.scale.setScalar(s * (0.85 + 0.3 * r())); f.rotation.set(0, (i / 11) * Math.PI * 2 + r() * 0.3, 0); g.add(f); }
  for (const [dx, dz] of [[0.18, -0.18], [-0.16, -0.2], [0, -0.26]]) g.add(mesh(new THREE.SphereGeometry(0.13 * s, 8, 6), col("#a8542c"), x + (lean * 0.9 + dx) * s, 4.8 * s, z + dz * s));
};
const lotusColumn = (g: THREE.Group, x: number, z: number, h: number) => {
  const m = col("#efe2c4"), c = ["#c4483c", "#2f9a9a", "#e2b24c", "#2f4fa0"];
  g.add(mesh(new THREE.CylinderGeometry(0.42, 0.46, h, 16), m, x, h / 2, z)); g.add(mesh(new THREE.CylinderGeometry(0.62, 0.66, 0.22, 16), m, x, 0.11, z));
  for (let i = 0; i < 4; i++) g.add(mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.16, 16), col(c[i]), x, h - 0.9 + i * 0.18, z));
  g.add(mesh(new THREE.CylinderGeometry(0.85, 0.42, 0.9, 16), col("#4f9a78"), x, h + 0.35, z)); g.add(mesh(new THREE.BoxGeometry(0.9, 0.3, 0.9), m, x, h + 0.95, z));
};
const sandTex = () => ctex("sandE", 1024, 1024, (g, r) => {
  g.fillStyle = "#e3c088"; g.fillRect(0, 0, 1024, 1024); g.lineCap = "round";
  for (let i = 0; i < 60; i++) { const x = r() * 1024, y = r() * 1024, w = 60 + r() * 150; g.strokeStyle = i % 2 ? "#d3ab70" : "#efd2a0"; g.lineWidth = 3 + r() * 4; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + w * 0.3, y - 14, x + w * 0.6, y + 14, x + w, y); g.stroke(); }
  for (let i = 0; i < 260; i++) { g.fillStyle = r() > 0.5 ? "#c99e64" : "#f2d9ac"; g.beginPath(); g.arc(r() * 1024, r() * 1024, 1.5 + r() * 3, 0, 7); g.fill(); }
});
const senetTex = () => ctex("senet", 1000, 300, (g) => {
  g.fillStyle = "#c98a4e"; g.fillRect(0, 0, 1000, 300);
  for (let i = 0; i < 10; i++) for (let j = 0; j < 3; j++) { g.fillStyle = (i + j) % 2 ? "#f0dcae" : "#e6c98e"; g.fillRect(i * 100 + 7, j * 100 + 7, 86, 86); if ((i * 3 + j * 7) % 11 === 0) { g.fillStyle = "#2f4fa0"; g.beginPath(); g.arc(i * 100 + 50, j * 100 + 50, 22, 0, 7); g.fill(); } }
});

/** the calendar: 15 x 24 day tiles; `n` of them carry a red cross, laid down in reading order */
const COLS = 15, ROWS = 24, TS = 88;
class Calendar {
  cv = document.createElement("canvas"); tex: THREE.CanvasTexture; private n = -1;
  constructor() { this.cv.width = COLS * TS + 40; this.cv.height = ROWS * TS + 40; this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8; this.draw(0); }
  draw(n: number) {
    if (n === this.n) return; this.n = n;
    const g = this.cv.getContext("2d")!, month = ["#f3dfb0", "#e9c98c"];
    g.fillStyle = "#8a5e36"; g.fillRect(0, 0, this.cv.width, this.cv.height); g.lineCap = "round";
    for (let i = 0; i < COLS * ROWS; i++) {
      const c = i % COLS, r = Math.floor(i / COLS), x = 20 + c * TS, y = 20 + r * TS;
      g.fillStyle = month[Math.floor(r / 2) % 2]; g.fillRect(x + 5, y + 5, TS - 10, TS - 10);
      g.strokeStyle = g.fillStyle = "#b98a4c"; g.lineWidth = 6;       // a small sun on every day
      g.beginPath(); g.arc(x + TS / 2, y + TS / 2, 13, 0, 7); g.stroke();
      if (i < n) { g.strokeStyle = "#c62f2c"; g.lineWidth = 15; g.beginPath(); g.moveTo(x + 17, y + 17); g.lineTo(x + TS - 17, y + TS - 17); g.moveTo(x + TS - 17, y + 17); g.lineTo(x + 17, y + TS - 17); g.stroke(); }
    }
    this.tex.needsUpdate = true;
  }
}

export type Props = Record<string, THREE.Object3D>;

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = []; private wides: Actor[] = []; private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private sunDisc: THREE.Sprite; private sunHalo: THREE.Sprite; 
  private clouds: THREE.Mesh[] = []; private cloudMaps: Record<LightName, THREE.Texture[]>;
  private stars: THREE.Points; private cal = new Calendar();
  private sunCache = new Map<number, THREE.Vector3>();
  props: Props = {};
  private frustum = new THREE.Frustum(); private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor() {
    const R = this.root;
    // ---- sky (5 stops by elevation, tone-map inverted), sun / moon sprites, clouds ----
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK); R.add(this.sky);
    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(6.0, 4.4, 2.4), fog: false, depthWrite: false }));
    this.sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), fog: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending }));
    this.sunDisc.renderOrder = -0.5; this.sunHalo.renderOrder = 5;
    for (const m of [this.sunDisc, this.sunHalo]) { m.frustumCulled = false; m.layers.set(NOINK); R.add(m); }
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(4096, 4096);
    R.add(this.hemi, this.sun, this.sun.target);
    const cl = (L: LightName) => [0, 1, 2, 3].map((k) => cloudHD(k, LOOK[L].cloud));
    this.cloudMaps = { day: cl("day"), golden: cl("golden"), night: cl("night"), storm: cl("storm"), nun: cl("nun") };
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.3, d = 620 + (i % 3) * 60;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 130 + (i % 4) * 30;
      m.position.set(Math.cos(a) * d, 110 + (i % 4) * 38, Math.sin(a) * d); m.scale.set(w, w / 2, 1); m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }
    // stars: a dome of points that follows the camera (night only)
    const sp: number[] = [], sr = rng(99);
    for (let i = 0; i < 520; i++) { const a = sr() * Math.PI * 2, e = 0.06 + sr() * 1.2; sp.push(Math.cos(a) * Math.cos(e) * 1000, Math.sin(e) * 1000, Math.sin(a) * Math.cos(e) * 1000); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.Float32BufferAttribute(sp, 3));
    this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: new THREE.Color(1.3, 1.3, 1.15), size: 7.5, sizeAttenuation: true, fog: false, depthWrite: false }));
    this.stars.layers.set(NOINK); this.stars.frustumCulled = false; this.stars.renderOrder = -0.6; R.add(this.stars);
    this.buildNun(); this.buildEgypt(); this.buildHeaven(); this.buildWall();
  }

  // ---------------- sets ----------------
  private buildNun() {
    const g = new THREE.Group();
    // the benben: a four-sided stepped mound, flat enough on top to stand on (top at y = MOUND)
    const mud = lam("mound", () => ({ map: rep(sandTex(), 3, 1.2), color: new THREE.Color("#c9a888") })), dark = col("#8a6a50", true);
    for (const [r0, r1, y0, y1] of [[4.0, 4.7, 0.95, 1.5], [5.2, 6.1, 0.35, 0.95], [6.8, 8.6, -1.4, 0.35]] as const) { const m = mesh(new THREE.CylinderGeometry(r0, r1, y1 - y0, 4), mud, 0, (y0 + y1) / 2, 0); m.rotation.y = Math.PI / 4; g.add(m); }
    for (const [x, z, s] of [[2.6, 2.4, 0.3], [-2.5, 2.3, 0.24], [3.3, -0.6, 0.26], [-3.4, 0.9, 0.3]] as const) rock(g, x, MOUND - (Math.abs(x) > 3 ? 0.5 : 0) + 0.06, z, s, (x * 31) | 0, "#8a6a50");
    void dark; this.root.add(g); this.props.mound = g;
    const tex = ctex("nunMarks", 1024, 1024, (g2, r) => {
      g2.fillStyle = "#c2c2c2"; g2.fillRect(0, 0, 1024, 1024); g2.lineCap = "round";
      for (let i = 0; i < 90; i++) { const x = r() * 1024, y = r() * 1024, w = 40 + r() * 70; g2.strokeStyle = i % 3 ? "#ededed" : "#9c9c9c"; g2.lineWidth = 3 + r() * 3; g2.beginPath(); g2.moveTo(x, y); g2.quadraticCurveTo(x + w / 2, y - w * 0.22, x + w, y); g2.stroke(); }
    });
    const water = mesh(new THREE.CircleGeometry(700, 64), new THREE.MeshBasicMaterial({ map: rep(tex, 90, 90) }), 0, 0, 0, false);
    water.rotation.x = -Math.PI / 2; water.layers.set(NOINK); this.root.add(water); this.props.water = water;
  }

  private buildEgypt() {
    const g = new THREE.Group(); g.position.set(...SET.egypt);
    ground(g, 0, 0, 0, 420, lam("sandG", () => ({ map: rep(sandTex(), 60, 60) })));
    // fertile strip under the family scenes, with the Nile behind it
    const green = mesh(new THREE.PlaneGeometry(300, 9), col("#7fae58"), 0, 0.02, 2.5, false); green.rotation.x = -Math.PI / 2; g.add(green);
    const nile = mesh(new THREE.PlaneGeometry(300, 7), new THREE.MeshBasicMaterial({ color: untone("#3a9cc8") }), 0, 0.03, 10.5, false); nile.rotation.x = -Math.PI / 2; g.add(nile);
    for (const z of [6.9, 14.3]) { const b = mesh(new THREE.PlaneGeometry(300, 1.2), col("#a9814e"), 0, 0.035, z, false); b.rotation.x = -Math.PI / 2; g.add(b); }
    // the pyramids: stone courses, golden tips
    const casing = lam("pyr", () => ({ map: rep(stoneHD("stoneHD_p", ["#ecd9ae", "#e3cd9e", "#f2e2bc", "#d8c090"], "#b99a68"), 10, 6) }), true), gold = col("#f0c04a", true);
    for (const [x, z, h] of [[0, 62, 27], [-34, 84, 24], [34, 78, 15]] as const) {
      const r = h * 1.12, k = 0.14, lo = mesh(new THREE.CylinderGeometry(r * k, r, h * (1 - k), 4), casing, x, (h * (1 - k)) / 2, z), tip = mesh(new THREE.ConeGeometry(r * k, h * k, 4), gold, x, h * (1 - k / 2), z);
      lo.rotation.y = tip.rotation.y = Math.PI / 4; g.add(lo, tip);
    }
    for (const [x, z, s] of [[-5.5, 5.4, 1.0], [5.8, 5.8, 1.1], [9.5, 16.5, 1.15], [-9.5, 17, 1.0], [-15, 5, 1.1], [16, 5.2, 1.0], [-20, 17, 1.2], [22, 17, 1.1]] as const) palm(g, x, z, s, (x * 13 + z) | 0);
    const r = rng(5);
    for (let i = 0; i < 26; i++) { const x = (i - 13) * 1.7 + r(); for (let k = 0; k < 3; k++) g.add(mesh(new THREE.ConeGeometry(0.07, 0.9 + r() * 0.5, 4), col(k % 2 ? "#5f9a48" : "#6fae54", true), x + k * 0.16, 0.45, 6.7 + r() * 0.3)); }
    for (let i = 0; i < 9; i++) rock(g, (r() - 0.5) * 60, 0.15, -30 + r() * 24 - 4, 0.3 + r() * 0.4, i + 60, "#c9a878");
    this.root.add(g);
  }

  private buildHeaven() {
    const g = new THREE.Group(); g.position.set(...SET.heaven);
    const cw = col("#d3dcee"), cs = col("#b9c6e2"), r = rng(17);
    for (let i = 0; i < 34; i++) {
      const a = r() * Math.PI * 2, d = 5.2 + r() * 8, s2 = 1.4 + r() * 1.8, m = mesh(new THREE.SphereGeometry(s2, 16, 10), i % 3 ? cw : cs, Math.cos(a) * d, -s2 * 0.42, Math.sin(a) * d + 2, false);
      if (m.position.z < -1.5 && Math.abs(m.position.x) < 4) continue; m.scale.y = 0.55; g.add(m);
    }
    ground(g, 0, -0.02, 2, 14, cw);
    for (const x of [-3.6, 3.6]) lotusColumn(g, x, 6.6, 5.0);
    // the gambling table with its senet board (shown only for the game)
    const t = new THREE.Group(), wood = col("#7a4a2c"), gold = col("#e2b24c");
    box(t, 1.7, 0.12, 0.8, wood, 0, 0.8, 1.2); for (const x of [-0.72, 0.72]) for (const z of [0.9, 1.5]) box(t, 0.12, 0.8, 0.12, gold, x, 0, z);
    box(t, 1.3, 0.12, 0.42, wood, 0, 0.92, 1.2);
    const top = mesh(new THREE.PlaneGeometry(1.26, 0.38), lam("senetB", () => ({ map: senetTex() })), 0, 1.045, 1.2, false); top.rotation.x = -Math.PI / 2; t.add(top);
    for (let i = 0; i < 6; i++) { const p = mesh(new THREE.ConeGeometry(0.05, 0.15, 10), col(i % 2 ? "#e8743c" : "#3f7ac8"), -0.5 + i * 0.2, 1.12, 1.1 + (i % 3) * 0.09); t.add(p); this.props["piece" + i] = p; }
    g.add(t); this.props.table = t; this.root.add(g);
  }

  private buildWall() {
    const g = new THREE.Group(); g.position.set(...SET.wall);
    ground(g, 0, 0, 0, 120, lam("wallFloor", () => ({ map: rep(stoneHD("stoneHD_f", ["#e3cda0", "#d8c092", "#ecd9b0", "#cdb486"], "#a88a5c"), 24, 24) })));
    const wm = lam("wallBig", () => ({ map: rep(stoneHD("stoneHD_f", ["#e3cda0", "#d8c092", "#ecd9b0", "#cdb486"], "#a88a5c"), 5, 3) }));
    box(g, 22, 10.4, 1.2, wm, 0, 0, 3.75); box(g, 23, 0.7, 1.8, col("#e8d2a4"), 0, 10.4, 3.75);
    for (let i = 0; i < 24; i++) box(g, 0.5, 0.4, 0.06, col(["#c4483c", "#2f9a9a", "#e2b24c", "#2f4fa0"][i % 4]), -8.6 + i * 0.75, 9.6, 3.12);
    const cal = mesh(new THREE.PlaneGeometry(4.5, 7.15), new THREE.MeshLambertMaterial({ map: this.cal.tex }), 0, 4.0, 3.12, false); twoTone(cal.material as THREE.MeshLambertMaterial); cal.rotation.y = Math.PI; g.add(cal);
    // the five extra days
    for (let i = 0; i < 5; i++) {
      const t = new THREE.Group(); box(t, 0.76, 0.76, 0.12, col("#f0c04a"), 0, -0.38, 0);
      const d = mesh(new THREE.CircleGeometry(0.2, 20), new THREE.MeshBasicMaterial({ color: "#fff6d0" }), 0, 0, -0.075, false); d.rotation.y = Math.PI; t.add(d);
      t.position.set(1.8 - i * 0.9, 8.15, 3.05); g.add(t); this.props["day" + i] = t;
    }
    for (const x of [-6.2, 6.2]) lotusColumn(g, x, 2.0, 7.0);
    this.root.add(g);
  }

  // ---------------- per-frame ----------------
  private shotSun(id: number, light: LightName) {
    let v = this.sunCache.get(id);
    if (v) return v;
    const s = SHOTS[id - 1], L = LIGHTS[light], c = camAt(id, s.a + 1);
    const fx = c.look[0] - c.pos[0], fz = c.look[2] - c.pos[2], fl = Math.hypot(fx, fz) || 1;
    const az = THREE.MathUtils.degToRad(s.sunAz ?? L.az), el = THREE.MathUtils.degToRad(s.sunEl ?? L.el);
    const nx = fx / fl, nz = fz / fl;
    const hx = nx * Math.cos(az) - nz * Math.sin(az), hz = nz * Math.cos(az) + nx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }
  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private wide(i: number) { while (this.wides.length <= i) this.wides.push(new Actor(this.root, WIDE)); return this.wides[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light], K = LOOK[s.light];
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.2; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    cam.layers.enable(NOINK);
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    // ---- light rig ----
    const sunDir = this.shotSun(id, s.light);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 12, 95);
    if (s.light === "golden") Rr = Math.max(Rr, 30);
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    // ---- sky, fog, sun / moon, clouds ----
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog; scene.background = null;
    this.sunDisc.visible = this.sunHalo.visible = s.light === "golden";
    if (s.light === "golden") {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900);
      this.sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.7)));
      this.sunHalo.position.copy(this.sunDisc.position); this.sunHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(24)));
      (this.sunHalo.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(1.3);
    }
    this.stars.visible = s.light === "night"; this.stars.position.copy(cam.position);
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], a = (i / 12) * Math.PI * 2 + 0.3, d = 620 + (i % 3) * 60;
      m.visible = s.light !== "nun"; m.position.set(cam.position.x + Math.cos(a) * d, 110 + (i % 4) * 38, cam.position.z + Math.sin(a) * d);
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      (m.material as THREE.MeshBasicMaterial).map = this.cloudMaps[s.light][i % 4];
    }
    // ---- props per shot ----
    const ps: PropState = propState(id, t), P = this.props;
    const wm = (P.water as THREE.Mesh).material as THREE.MeshBasicMaterial;
    P.water.visible = s.light === "nun"; wm.color.copy(untone(K.water.mid)).multiplyScalar(1 / 0.62); wm.map!.offset.set((t * 0.006) % 1, (t * 0.004) % 1);
    P.mound.visible = ps.mound !== undefined; P.mound.position.y = ps.mound ?? 0;
    P.table.visible = !!ps.table;
    for (let i = 0; i < 6; i++) { const p = P["piece" + i]; p.position.x = -0.5 + (((i * 0.2 + (ps.pieces ?? 0) * (i % 2 ? 0.2 : 0.1)) % 1.1)); p.position.y = 1.12 + (i === ps.hop ? 0.14 : 0); }
    this.cal.draw(Math.round(ps.crosses ?? 0));
    for (let i = 0; i < 5; i++) { const k = ps.extra?.[i] ?? 0; P["day" + i].visible = k > 0; P["day" + i].scale.setScalar(Math.max(0.01, k)); }
    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st: Stage = stageFor(id, t, { pos: cam.position, right, sun: sunDir, light: s.light });
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0, wi = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.5 * sc2))) continue;
      const a = p.wide ? this.wide(wi++) : this.actor(ai++);
      const d = cam.position.distanceTo(this.v.set(p.x, p.y + 1.1 * sc2, p.z)) / sc2;
      const [w, h, k] = tier(d, p.wide);
      a.r = this.pool.req(`${p.wide ? "W" : "B"}|${p.key}`, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
      a.mesh.castShadow = L.actorShadow;
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    for (let i = wi; i < this.wides.length; i++) this.wides[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const e = this.fx(fi++);
      e.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e.use(p.mode ?? "hard");
      e.mesh.visible = true;
      e.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { e.mesh.quaternion.copy(cam.quaternion); e.mesh.rotateZ(p.rot ?? 0); }
      e.mesh.scale.set(p.w, p.h, 1);
      fused.push(e);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const e of fused) e.bind();
    return focus;
  }
}
export { SET };
export type { V3 };
