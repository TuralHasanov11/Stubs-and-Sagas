// The Prometheus short's one three.js world, five sets far enough apart that no camera sees two of them:
//   VALLEY  (0, 0, 0)      riverbank of clay, olive trees, cypresses, rocks, hills; meadow of animals; the humans' camp
//   FORGE   (90, 0, 0)     the building shared by Athena and Hephaestus: stone floor, columns, back wall, forge, anvil
//   FEAST   (-90, 0, 0)    Mecone: marble terrace, long table, Zeus's throne, altar
//   CRAG    (0, 40, -160)  a rock pinnacle in the Caucasus above a sea of cloud: the rock face Prometheus is chained to
//   HOUSE   (-30, 0, 60)   Epimetheus's whitewashed house with a terracotta roof; Pandora's great jar (pithos) in the yard
//   STUDY   (70, 0, -80)   Erasmus's study (1508): plank floor, panelled walls, window, desk, books, candle
// Lighting, sky, fog, ink-friendly geometry and the camera-relative sun follow the bridge template (lights.ts /
// shade.ts / cardshade.ts). update(id, f, cam, scene) poses the shot and returns the camera's look point.
import * as THREE from "three";
import { ctex, rep, grassHD, stoneHD, roofHD, cloudHD, planksHD } from "./paint";
import { LIGHTS, LOOK, LightName } from "./lights";
import { TONE, CHAR, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, WIDE, Stage, tier } from "./cards";
import { SHOTS, camAt, FPS, V3, SET } from "./story";
import { stageFor, propState, PropState } from "./scenes";
import { fxMoon } from "./greek";
import { Pen } from "./toon";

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
const moonTex = () => ctex("moon", 256, 256, (g) => fxMoon(new Pen(g)));

// ---------------- scenery pieces ----------------
const olive = (g: THREE.Group, x: number, z: number, s: number, seed: number, y = 0) => {
  const r = rng(seed), bark = col("#7a5a42", true), leaf = col("#8aa565", true), leaf2 = col("#74935a", true);
  const t = mesh(new THREE.CylinderGeometry(0.16 * s, 0.32 * s, 2.2 * s, 7), bark, x, y + 1.1 * s, z);
  t.rotation.z = (r() - 0.5) * 0.35; g.add(t);
  for (let i = 0; i < 4; i++) {
    const c = mesh(new THREE.IcosahedronGeometry((0.9 + r() * 0.5) * s, 1), i % 2 ? leaf : leaf2, x + (r() - 0.5) * 1.6 * s, y + (2.3 + r() * 0.8) * s, z + (r() - 0.5) * 1.4 * s);
    c.scale.set(1.2, 0.75, 1.1); g.add(c);
  }
};
const cypress = (g: THREE.Group, x: number, z: number, s: number, y = 0) => {
  g.add(mesh(new THREE.CylinderGeometry(0.12 * s, 0.16 * s, 0.8 * s, 6), col("#6b4a34", true), x, y + 0.4 * s, z));
  const c = mesh(new THREE.SphereGeometry(0.8 * s, 9, 12), col("#3f6a3c", true), x, y + 3.2 * s, z); c.scale.set(1, 3.4, 1); g.add(c);
};
const rock = (g: THREE.Group, x: number, y: number, z: number, s: number, seed: number, c = "#a39886") => {
  const r = rng(seed), o = mesh(new THREE.DodecahedronGeometry(s, 0), col(c, true), x, y, z);
  o.rotation.set(r() * 3, r() * 3, r() * 3); o.scale.set(1 + r() * 0.4, 0.6 + r() * 0.3, 1 + r() * 0.3); g.add(o);
};
const column = (g: THREE.Group, x: number, z: number, h: number, m: THREE.Material, y = 0) => {
  g.add(mesh(new THREE.CylinderGeometry(0.34, 0.4, h, 16), m, x, y + h / 2 + 0.3, z));
  g.add(mesh(new THREE.BoxGeometry(1.0, 0.3, 1.0), m, x, y + 0.15, z));
  g.add(mesh(new THREE.BoxGeometry(0.95, 0.26, 0.95), m, x, y + h + 0.43, z));
  g.add(mesh(new THREE.CylinderGeometry(0.52, 0.36, 0.2, 16), m, x, y + h + 0.2, z));
};
const box = (g: THREE.Group, w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number) => { const o = mesh(new THREE.BoxGeometry(w, h, d), m, x, y + h / 2, z); g.add(o); return o; };

/** ground disc with a painted texture tiled every `tile` metres */
const ground = (g: THREE.Group, x: number, y: number, z: number, r: number, mat: THREE.Material) => {
  const o = mesh(new THREE.CircleGeometry(r, 64), mat, x, y, z, false); o.rotation.x = -Math.PI / 2; g.add(o); return o;
};

export type Props = Record<string, THREE.Object3D>;

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = []; private wides: Actor[] = []; private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private sunDisc: THREE.Sprite; private sunHalo: THREE.Sprite; private moon: THREE.Sprite;
  private clouds: THREE.Mesh[] = []; private cloudMaps: Record<LightName, THREE.Texture[]>;
  private sea: THREE.Mesh[] = [];
  private links: THREE.InstancedMesh;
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
    this.moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTex(), color: new THREE.Color(1.6, 1.6, 1.7), fog: false, depthWrite: false, transparent: true }));
    this.sunDisc.renderOrder = -0.5; this.sunHalo.renderOrder = 5; this.moon.renderOrder = -0.5;
    for (const m of [this.sunDisc, this.sunHalo, this.moon]) { m.frustumCulled = false; m.layers.set(NOINK); R.add(m); }
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(4096, 4096);
    R.add(this.hemi, this.sun, this.sun.target);
    const cl = (L: LightName) => [0, 1, 2, 3].map((k) => cloudHD(k, LOOK[L].cloud));
    this.cloudMaps = { day: cl("day"), golden: cl("golden"), night: cl("night") };
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.3, d = 620 + (i % 3) * 60;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 130 + (i % 4) * 30;
      m.position.set(Math.cos(a) * d, 110 + (i % 4) * 38, Math.sin(a) * d); m.scale.set(w, w / 2, 1); m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }
    // iron chain links between the crag rings and Prometheus's wrists (posed per shot from scenes.ts propState)
    this.links = new THREE.InstancedMesh(new THREE.TorusGeometry(0.075, 0.022, 6, 12), col("#5b636e"), 80);
    this.links.castShadow = true; this.links.count = 0; R.add(this.links);
    this.buildValley(); this.buildForge(); this.buildFeast(); this.buildCrag(); this.buildHouse(); this.buildStudy(); this.buildFar();
  }

  // ---------------- sets ----------------
  private buildFar() {
    const g = new THREE.Group(), r = rng(7);
    // ring of hills and snow-capped mountains far around everything (beyond 180 m: fogged toward the horizon)
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2, d = 260 + r() * 60, h = 30 + r() * 45;
      const m = mesh(new THREE.ConeGeometry(45 + r() * 30, h, 7), col(i % 2 ? "#8c96a8" : "#7d8a9e", true), Math.cos(a) * d, h / 2 - 2, Math.sin(a) * d, false);
      g.add(m);
      if (h > 50) g.add(mesh(new THREE.ConeGeometry((45 + 10) * 0.32, h * 0.3, 7), col("#f2f4f8", true), Math.cos(a) * d, h - h * 0.15 - 2, Math.sin(a) * d, false));
    }
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2 + 0.15, d = 175 + r() * 30;
      const m = mesh(new THREE.SphereGeometry(30 + r() * 15, 16, 10), col(i % 2 ? "#7fa85a" : "#8cb062"), Math.cos(a) * d, -14, Math.sin(a) * d, false);
      m.scale.y = 0.55; g.add(m);
    }
    const plain = mesh(new THREE.CircleGeometry(400, 64), col("#86ad5c"), 0, -0.05, 0, false); plain.rotation.x = -Math.PI / 2; g.add(plain);
    this.root.add(g);
  }

  private buildValley() {
    const g = new THREE.Group(), r = rng(3);
    const grass = lam("grassV", () => ({ map: rep(grassHD(), 10, 10) }));
    ground(g, 0, 0, 0, 70, grass);
    // the river along x at z = 10..16 with clay banks
    const mud = col("#a9714a");
    const bank = mesh(new THREE.PlaneGeometry(120, 5), mud, 0, 0.01, 7.6, false); bank.rotation.x = -Math.PI / 2; g.add(bank);
    const water = mesh(new THREE.PlaneGeometry(120, 7), new THREE.MeshBasicMaterial({ color: untone("#3a9cc8") }), 0, 0.02, 13, false);
    water.rotation.x = -Math.PI / 2; g.add(water);
    this.props.water = water;
    const bank2 = mesh(new THREE.PlaneGeometry(120, 3), mud, 0, 0.01, 17.5, false); bank2.rotation.x = -Math.PI / 2; g.add(bank2);
    // clay pit + water jar at the creation spot (0, 0, 5)
    const pit = mesh(new THREE.CylinderGeometry(0.9, 1.05, 0.14, 20), col("#b5784c", true), 2.2, 0.05, 5.6); g.add(pit);
    const jar = new THREE.Group();
    jar.add(mesh(new THREE.SphereGeometry(0.32, 14, 10), col("#c98a4e"), 0, 0.36, 0));
    jar.add(mesh(new THREE.CylinderGeometry(0.13, 0.18, 0.26, 12), col("#c98a4e"), 0, 0.72, 0));
    jar.position.set(3.2, 0, 4.4); g.add(jar);
    // trees, rocks
    for (const [x, z, s] of [[-7, 9, 1.1], [8, 8, 1.0], [-14, -6, 1.2], [12, -9, 1.0], [-22, 6, 1.1], [24, 5, 1.2], [-4, -14, 1.0], [30, -14, 1.2], [-30, -12, 1.0]] as const) olive(g, x, z, s, (x * 7 + z) | 0);
    for (const [x, z] of [[-11, 20], [-6, 21], [6, 21], [14, 20], [22, 22], [-20, 21], [-36, 4], [38, 2], [0, -24], [-16, -26], [16, -26]] as const) cypress(g, x, z, 1 + r() * 0.3);
    for (let i = 0; i < 16; i++) rock(g, (r() - 0.5) * 80, 0.2, -6 - r() * 30 + (i % 3) * 12, 0.5 + r() * 0.8, i + 20);
    for (const [x, z, s] of [[-3.5, 3, 0.55], [5.5, 2.5, 0.45], [-1.5, 8.5, 0.4]] as const) rock(g, x, 0.2, z, s, (x * 13) | 0);
    // meadow of the animals (-30, 0, -2): a flat rock as Epimetheus's stage
    rock(g, -36.5, 0.2, 5.5, 1.2, 77, "#b2a690");
    // the humans' camp (28, 0, -2): ring of stones for the fire
    const camp = new THREE.Group();
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; rock(camp, Math.cos(a) * 0.75, 0.08, Math.sin(a) * 0.75, 0.2, 90 + i, "#8e8578"); }
    for (let i = 0; i < 4; i++) { const l = mesh(new THREE.CylinderGeometry(0.07, 0.08, 1.0, 6), col("#5e4030", true), 0, 0.1, 0); l.rotation.set(Math.PI / 2, (i * Math.PI) / 4, 0); camp.add(l); }
    // the humans' altar: a rough stone block beside the fire (burnt bones in shot 18)
    box(camp, 1.0, 0.9, 0.8, col("#a89c88", true), 1.9, 0, 0.6);
    camp.position.set(28, 0, -2); g.add(camp);
    this.props.campfire = camp;
    this.root.add(g);
  }

  private buildForge() {
    const g = new THREE.Group(); g.position.set(90, 0, 0);
    const floor = lam("forgeFloor", () => ({ map: rep(stoneHD(), 3, 3) }));
    box(g, 16, 0.4, 12, floor, 0, 0, 0);
    const marble = col("#e3d8c4"), wall = lam("forgeWall", () => ({ map: rep(stoneHD("stoneHD", ["#d8c2a2", "#cfb795", "#e0cbab", "#c6ad8b"], "#9c8668"), 3, 2) }));
    box(g, 16, 6.6, 0.6, wall, 0, 0.4, 5.6); // back wall
    for (const x of [-6.5, -2.2, 2.2, 6.5]) column(g, x, -5.2, 5.4, marble, 0.4);
    box(g, 16, 0.7, 1.2, marble, 0, 6.1, -5.2); // architrave
    box(g, 0.6, 6.6, 11.2, wall, -7.7, 0.4, 0.2); box(g, 0.6, 6.6, 11.2, wall, 7.7, 0.4, 0.2);
    // roof slab
    box(g, 16.4, 0.5, 12.4, col("#b4583a"), 0, 6.8, 0.2);
    // forge: stone hearth with a glowing mouth (the fire card sits in it)
    const hearth = col("#8e7f72", true);
    box(g, 3.2, 1.3, 1.8, hearth, -3.2, 0.4, 3.8);
    box(g, 1.4, 3.6, 1.2, hearth, -3.2, 1.7, 4.4); // chimney stack
    const mouth = mesh(new THREE.PlaneGeometry(1.8, 0.7), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.0, 1.3, 0.4) }), -3.2, 1.25, 2.89, false);
    mouth.layers.set(NOINK); g.add(mouth);
    // anvil + workbench + tools + Athena's loom-like frame (the arts)
    const iron = col("#4d5560", true);
    box(g, 0.6, 0.7, 0.5, col("#6b4a34", true), 1.4, 0.4, 2.0);
    box(g, 1.2, 0.3, 0.45, iron, 1.4, 1.1, 2.0);
    box(g, 3.0, 0.15, 1.1, col("#8a6040"), 4.6, 1.3, 4.3);
    for (const x of [3.3, 5.9]) for (const z of [3.9, 4.7]) box(g, 0.12, 0.9, 0.12, col("#6b4a34"), x, 0.4, z);
    for (let i = 0; i < 4; i++) box(g, 0.12, 0.5 + i * 0.1, 0.12, iron, 3.6 + i * 0.5, 1.45, 4.3);
    const loom = new THREE.Group();
    box(loom, 0.12, 2.6, 0.12, col("#8a6040"), -0.9, 0, 0); box(loom, 0.12, 2.6, 0.12, col("#8a6040"), 0.9, 0, 0); box(loom, 2.0, 0.12, 0.12, col("#8a6040"), 0, 2.5, 0);
    const cloth = mesh(new THREE.PlaneGeometry(1.75, 1.25), col("#4f72b8"), 0, 1.15, 0.02); loom.add(cloth);
    for (const y of [0.75, 1.0, 1.25, 1.5]) box(loom, 1.75, 0.07, 0.01, col("#d9a441"), 0, y, 0.03);   // woven stripes
    for (let i = 0; i < 13; i++) box(loom, 0.012, 0.65, 0.01, col("#efe6d2"), -0.78 + i * 0.13, 1.78, 0.03);   // warp threads above the cloth
    box(loom, 1.9, 0.08, 0.1, col("#8a6040"), 0, 0.55, 0.05); box(loom, 1.9, 0.08, 0.1, col("#8a6040"), 0, 1.45, 0.05);   // beams
    for (let i = 0; i < 4; i++) { const w = new THREE.Group(); box(w, 0.12, 0.18, 0.08, col("#7a5236"), 0, 0, 0); w.position.set(-0.6 + i * 0.4, 0.35, 0.06); loom.add(w); }   // loom weights
    loom.position.set(5.2, 0.4, 0.6); loom.rotation.y = -0.5; g.add(loom);
    this.props.forgeMouth = mouth;
    this.root.add(g);
  }

  private buildFeast() {
    const g = new THREE.Group(); g.position.set(-90, 0, 0);
    const pave = lam("feastPave", () => ({ map: rep(stoneHD("stoneHD", ["#efe7d8", "#e6dccb", "#f3ecdf", "#ded3c0"], "#b8ab96"), 4, 4) }));
    box(g, 22, 0.5, 16, pave, 0, 0, 0);
    const marble = col("#f0e9dc");
    for (const x of [-9, -4.5, 4.5, 9]) column(g, x, 6.5, 5.8, marble, 0.5);
    box(g, 22, 0.7, 1.2, marble, 0, 6.6, 6.5);
    // long table with the feast
    const wood = col("#94643f");
    box(g, 6, 0.16, 1.5, wood, 0, 1.2, 1.5);
    for (const x of [-2.7, 2.7]) for (const z of [0.9, 2.1]) box(g, 0.14, 0.7, 0.14, wood, x, 0.5, z);
    for (const [x, c] of [[-2, "#d0a050"], [-0.6, "#9c3a4a"], [0.9, "#e3c28a"], [2.2, "#7a9a4a"]] as const) {
      g.add(mesh(new THREE.CylinderGeometry(0.28, 0.2, 0.12, 14), col("#cfc7b8"), x, 1.42, 1.5));
      g.add(mesh(new THREE.SphereGeometry(0.17, 10, 8), col(c), x, 1.55, 1.5));
    }
    // Zeus's throne at (0, 0.5, 4.5)
    const gold = col("#d9b24a"), stone = col("#e8e0cf");
    box(g, 1.8, 0.6, 1.4, stone, 0, 0.5, 4.6); box(g, 1.8, 2.6, 0.35, stone, 0, 0.5, 5.3);
    box(g, 0.3, 1.0, 1.4, gold, -0.95, 0.5, 4.6); box(g, 0.3, 1.0, 1.4, gold, 0.95, 0.5, 4.6);
    g.add(mesh(new THREE.SphereGeometry(0.22, 12, 8), gold, -0.95, 1.65, 4.0)); g.add(mesh(new THREE.SphereGeometry(0.22, 12, 8), gold, 0.95, 1.65, 4.0));
    // altar (stone block with a bronze rim) at (6, 0.5, -3)
    box(g, 1.6, 1.1, 1.2, col("#d8cdb8", true), 6, 0.5, -3);
    box(g, 1.8, 0.14, 1.4, col("#b98a3c"), 6, 1.6, -3);
    // the two piles stand on a low stone slab in front of the table (cards, scenes.ts)
    box(g, 4.4, 0.25, 1.4, col("#cfc4ae", true), 0, 0.5, -1.4);
    for (const [x, z] of [[-10, -6], [10, -6], [-10, 3], [10, 3]] as const) cypress(g, x, z, 1.1, 0.5);
    this.root.add(g);
  }

  private buildCrag() {
    const g = new THREE.Group(); g.position.set(0, 0, -160);
    const rockC = col("#958a80", true), rockD = col("#7e746c", true);
    // the pinnacle: a stack of tilted chunky prisms whose tops stay under the ledge (y 39.4), ledge top at y = 40
    const r = rng(11);
    for (let i = 0; i < 6; i++) {
      const rad = 9.5 - i * 0.8, y0 = i * 6.4, h = Math.min(8.5, 39.3 - y0);
      const m = mesh(new THREE.CylinderGeometry(rad * 0.85, rad, h, 7), i % 2 ? rockC : rockD, (r() - 0.5) * 1.5, y0 + h / 2, (r() - 0.5) * 1.5);
      m.rotation.y = r() * 3; g.add(m);
    }
    const ledge = mesh(new THREE.CylinderGeometry(5.2, 5.8, 1.2, 9), rockC, 0, 39.4, 0); g.add(ledge);
    // the boulder Prometheus is chained to (behind him, z + 3), two smaller ones flanking it, iron rings on its face
    const boulder = mesh(new THREE.DodecahedronGeometry(2.3, 0), rockD, 0, 42.1, 3.2); boulder.scale.set(1.35, 1.3, 0.75); boulder.rotation.set(0.2, 0.5, 0.1); g.add(boulder);
    for (const [x, y, z, s2] of [[-2.9, 40.9, 2.6, 1.3], [3.0, 40.8, 2.9, 1.4], [1.9, 43.8, 3.6, 1.1]] as const) {
      const m = mesh(new THREE.DodecahedronGeometry(s2, 0), rockC, x, y, z); m.rotation.set(x, y, z); g.add(m);
    }
    for (const x of [-1.25, 1.25]) { const ring = mesh(new THREE.TorusGeometry(0.16, 0.05, 8, 14), col("#5b636e", true), x, 42.85, 1.55); g.add(ring); }
    // loose rocks on the ledge: only along its back and side edges, never between the lenses and the actors
    for (let i = 0; i < 9; i++) { const a = -0.3 + (i / 8) * (Math.PI + 0.6); rock(g, Math.cos(a) * 4.4, 40.1, Math.sin(a) * 3.2 + 0.8, 0.3 + r() * 0.4, 300 + i, "#8a8076"); }
    // neighbouring peaks with snow
    for (const [x, z, h, s] of [[-40, -30, 70, 26], [35, -45, 80, 30], [-70, 20, 55, 22], [60, 10, 60, 24], [5, -80, 95, 34]] as const) {
      g.add(mesh(new THREE.ConeGeometry(s, h, 7), col("#8b8fa0", true), x, h / 2, z, false));
      g.add(mesh(new THREE.ConeGeometry(s * 0.38, h * 0.36, 7), col("#f4f6fa", true), x, h - h * 0.18, z, false));
    }
    // sea of cloud at y ~ 30 (soft cards on the no-ink layer)
    for (let i = 0; i < 26; i++) {
      const a = r() * Math.PI * 2, d = 12 + r() * 70;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], transparent: true, depthWrite: false, fog: true }));
      m.position.set(Math.cos(a) * d, 26 + r() * 6, Math.sin(a) * d); const w = 30 + r() * 30; m.scale.set(w, w / 2, 1);
      m.rotation.x = -Math.PI / 2 + 0.25; m.layers.set(NOINK); g.add(m); this.sea.push(m);
    }
    this.root.add(g);
  }

  private buildHouse() {
    const g = new THREE.Group(); g.position.set(-30, 0, 60);
    const yard = lam("yard", () => ({ map: rep(stoneHD(), 2, 2) }));
    ground(g, 0, 0.02, 0, 9, yard);
    const wall = lam("houseWall", () => ({ map: rep(stoneHD("stoneHD", ["#f4efe6", "#efe9de", "#f7f3ec", "#e9e2d5"], "#d6cdbd"), 2, 1.2) })), roof = lam("roofH", () => ({ map: rep(roofHD("#c0603c"), 2, 2) }));
    box(g, 7, 3.6, 5, wall, 0, 0, 4);
    const r1 = mesh(new THREE.BoxGeometry(7.6, 0.3, 3.2), roof, 0, 4.2, 2.6); r1.rotation.x = 0.42; g.add(r1);
    const r2 = mesh(new THREE.BoxGeometry(7.6, 0.3, 3.2), roof, 0, 4.2, 5.4); r2.rotation.x = -0.42; g.add(r2);
    // wooden plank door in a dark stone frame (a flat blue panel read as a blank screen)
    box(g, 1.6, 2.5, 0.1, col("#5a4636"), 0.6, 0, 1.5); // frame
    box(g, 1.3, 2.3, 0.12, lam("doorWood", () => ({ map: rep(planksHD(), 0.6, 0.9), color: new THREE.Color("#b07a48") })), 0.6, 0, 1.46);
    box(g, 0.9, 0.9, 0.12, col("#4f72b8"), -2.2, 1.4, 1.46); // shutter window
    box(g, 1.6, 0.2, 0.9, col("#e6dfd0"), 0.6, 0, 1.0); // step
    for (const [x, c] of [[-1.3, "#e04a5a"], [2.2, "#f0b040"], [-3.2, "#e04a5a"]] as const) {
      g.add(mesh(new THREE.CylinderGeometry(0.28, 0.2, 0.5, 12), col("#c27a4a"), x, 0.25, 1.0));
      g.add(mesh(new THREE.IcosahedronGeometry(0.3, 0), col(c, true), x, 0.65, 1.0));
    }
    olive(g, 5.5, 2.5, 1.0, 55); cypress(g, -5.5, 5, 1.0);
    // Pandora's great jar: a pithos half-sunk in the yard (Hesiod's "great jar"; pithoi were storage jars for wine, oil
    // or grain, often half-buried). Taller than a man's waist above ground, rope bands, a separate round lid.
    const clay = lam("pithos", () => ({ color: new THREE.Color("#c98a54") }));
    const prof: THREE.Vector2[] = [];
    const R = [[0.0, -0.5], [0.55, -0.45], [0.78, -0.1], [0.86, 0.35], [0.84, 0.8], [0.72, 1.2], [0.5, 1.48], [0.4, 1.6], [0.44, 1.68], [0.46, 1.74], [0.36, 1.76]];
    for (const [r, y] of R) prof.push(new THREE.Vector2(r, y));
    const jar = new THREE.Group();
    jar.add(mesh(new THREE.LatheGeometry(prof, 28), clay, 0, 0, 0));
    for (const y of [0.55, 1.05]) { const band = mesh(new THREE.TorusGeometry(y < 1 ? 0.86 : 0.76, 0.035, 6, 36), col("#7a4a2c"), 0, y, 0); band.rotation.x = Math.PI / 2; jar.add(band); }
    const mound = mesh(new THREE.CylinderGeometry(1.2, 1.5, 0.22, 24), col("#9a7a5a", true), 0, 0.06, 0); jar.add(mound);
    const lid = new THREE.Group();
    lid.add(mesh(new THREE.CylinderGeometry(0.47, 0.5, 0.1, 24), col("#b9774a"), 0, 0.05, 0));
    lid.add(mesh(new THREE.SphereGeometry(0.1, 12, 8), col("#a8673f"), 0, 0.14, 0));
    lid.position.set(0, 1.76, 0); jar.add(lid);
    const dark = mesh(new THREE.CircleGeometry(0.38, 24), new THREE.MeshBasicMaterial({ color: "#1a1410" }), 0, 1.745, 0, false); dark.rotation.x = -Math.PI / 2; dark.layers.set(NOINK); jar.add(dark);
    jar.position.set(-3.0, 0, -0.6); g.add(jar);
    this.props.jar = jar; this.props.lid = lid;
    this.root.add(g);
  }

  private buildStudy() {
    const g = new THREE.Group(); g.position.set(70, 0, -80);
    const floor = lam("studyFloor", () => ({ map: rep(planksHD(), 3, 3), color: new THREE.Color("#b07a48") }));
    box(g, 12, 0.3, 10, floor, 0, -0.3, 0);
    const panel = lam("studyWall", () => ({ map: rep(planksHD(), 2, 1), color: new THREE.Color("#8a5a3a") }));
    const plaster = col("#e8dcc0");
    box(g, 12, 5, 0.4, plaster, 0, 0, 4.2); box(g, 12, 1.2, 0.45, panel, 0, 0, 4.0);
    box(g, 0.4, 5, 9, plaster, -5.8, 0, 0); box(g, 0.4, 5, 9, plaster, 5.8, 0, 0);
    box(g, 12.4, 0.4, 10, col("#6b4a34"), 0, 5, 0);
    for (const x of [-3, 0, 3]) box(g, 0.3, 0.3, 10, col("#5a3c28"), x, 4.6, 0); // beams
    // leaded window in the back wall: a pale sky pane with a dark cross frame
    const pane = mesh(new THREE.PlaneGeometry(1.8, 2.0), new THREE.MeshBasicMaterial({ color: untone("#bcd6ee") }), 2.6, 2.6, 3.98, false); pane.rotation.y = Math.PI; pane.layers.set(NOINK); g.add(pane);
    box(g, 2.1, 0.16, 0.2, col("#4a3426"), 2.6, 1.52, 3.95); box(g, 2.1, 0.16, 0.2, col("#4a3426"), 2.6, 3.6, 3.95);
    box(g, 0.14, 2.2, 0.2, col("#4a3426"), 2.6, 1.5, 3.95);
    box(g, 2.0, 0.12, 0.2, col("#4a3426"), 2.6, 2.55, 3.95);
    // desk, stool, books, candle, inkwell
    const wood = col("#7a5234");
    box(g, 2.6, 0.12, 1.2, wood, 0, 1.0, 1.6);
    for (const x of [-1.15, 1.15]) for (const z of [1.1, 2.1]) box(g, 0.12, 1.0, 0.12, wood, x, 0, z);
        for (const [x, h, c] of [[-1.0, 0.16, "#8a3440"], [-1.0, 0.14, "#3e5a7a"], [-0.95, 0.12, "#6a7a3a"]] as const) box(g, 0.5, h, 0.36, col(c), x, 1.12 + (c === "#3e5a7a" ? 0.16 : c === "#6a7a3a" ? 0.3 : 0), 1.7);
    g.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.26, 10), col("#f4ecd4"), 0.95, 1.25, 1.5));
    g.add(mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.04, 12), col("#c9a24a"), 0.95, 1.13, 1.5));
    g.add(mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.1, 10), col("#222028"), 0.55, 1.16, 1.35));
    // bookshelf against the left wall
    const shelf = new THREE.Group();
    box(shelf, 0.5, 3.2, 2.4, wood, 0, 0, 0);
    const r = rng(41), BOOK = ["#8a3440", "#3e5a7a", "#6a7a3a", "#a8823e", "#5a3a5a"];
    for (let k = 0; k < 4; k++) for (let i = 0; i < 9; i++) box(shelf, 0.32, 0.5 + r() * 0.2, 0.18, col(BOOK[(i + k) % 5]), 0.12, 0.2 + k * 0.78, -1.0 + i * 0.24);
    shelf.position.set(-5.3, 0, 1.2); g.add(shelf);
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
    this.moon.visible = s.light === "night";
    if (this.moon.visible) {
      const md = s.moon ?? [0.3, 0.45, 0.85];
      const fwd = V(c.look[0] - c.pos[0], 0, c.look[2] - c.pos[2]).normalize(), rt = V(-fwd.z, 0, fwd.x);
      const dir = fwd.clone().multiplyScalar(md[2]).addScaledVector(rt, md[0]).add(V(0, md[1], 0)).normalize();
      this.moon.position.copy(cam.position).addScaledVector(dir, 900); this.moon.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(2.6)));
    }
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i]; m.lookAt(cam.position.x, m.position.y, cam.position.z);
      (m.material as THREE.MeshBasicMaterial).map = this.cloudMaps[s.light][i % 4];
    }
    for (let i = 0; i < this.sea.length; i++) (this.sea[i].material as THREE.MeshBasicMaterial).map = this.cloudMaps[s.light][i % 4];
    ((this.props.water as THREE.Mesh).material as THREE.MeshBasicMaterial).color.copy(untone(s.light === "night" ? "#22386a" : s.light === "golden" ? "#c08a7a" : "#3f9fca"));
    // ---- props per shot ----
    const ps: PropState = propState(id, t);
    (this.props.forgeMouth as THREE.Mesh).visible = ps.forgeLit !== false;
    const lid = this.props.lid;
    lid.visible = !ps.lidHeld;
    lid.position.set(0.08 * (ps.lidTilt ?? 0), 1.76 + (ps.lidUp ?? 0), 0);
    lid.rotation.set(0, 0, 0.5 * (ps.lidTilt ?? 0));
    let n = 0;
    const qn = new THREE.Quaternion(), qa = new THREE.Quaternion(), one = V(1, 1, 1), up = V(0, 1, 0);
    for (const [a, b] of ps.chains ?? []) {
      const A = V(...a), Bv = V(...b), d = Bv.clone().sub(A), L = d.length(), k = Math.max(2, Math.round(L / 0.12));
      qn.setFromUnitVectors(up, d.clone().normalize());
      for (let i = 0; i < k && n < 80; i++) {
        const sag = 0.08 * Math.sin((Math.PI * (i + 0.5)) / k);
        const p = A.clone().addScaledVector(d, (i + 0.5) / k).add(V(0, -sag, -0.02));
        qa.copy(qn).multiply(new THREE.Quaternion().setFromAxisAngle(up, i % 2 ? Math.PI / 2 : 0)).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), 0));
        this.links.setMatrixAt(n++, this.m4.compose(p, qa, one));
      }
    }
    this.links.count = n; this.links.instanceMatrix.needsUpdate = true;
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
