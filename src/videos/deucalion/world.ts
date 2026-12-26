// The Deucalion short's one three.js world, sets far enough apart that no camera sees two of them:
//   TOWN   (0, 0, 0)      a Greek hill town: plaza, whitewashed houses with terracotta roofs, olive grove, river to the south;
//                         the flood is one big water disc whose height is posed per shot (scenes.ts propState)
//   HALL   (-90, 0.5, 0)  King Lycaon's hall: marble terrace, columns, long table, throne
//   SKY    (90, 60, 0)    Zeus's throne on a floor of cloud
//   CRAG   (0, 40, -160)  the rock where Prometheus is chained
//   MOUNT  (0, 6, 240)    the summit of Parnassus above the flood: rocks, stones, the little temple of Themis
// The wooden chest (Deucalion's ark) is one prop posed per shot. Lighting, sky, fog, ink-friendly geometry and the
// camera-relative sun follow the bridge template. update(id, f, cam, scene) poses the shot and returns the look point.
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
    this.cloudMaps = { day: cl("day"), golden: cl("golden"), night: cl("night"), storm: cl("storm") };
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
    this.buildTown(); this.buildHall(); this.buildSky(); this.buildCrag(); this.buildMount(); this.buildFlood(); this.buildChest(); this.buildFar();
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

  private house(g: THREE.Group, x: number, z: number, w: number, d: number, h: number, yaw: number, seed: number) {
    const hg = new THREE.Group(), r = rng(seed);
    const wall = lam("houseWall", () => ({ map: rep(stoneHD("stoneHD_w", ["#f4efe6", "#efe9de", "#f7f3ec", "#e9e2d5"], "#d6cdbd"), 2, 1.2) }));
    const roof = lam("roofH", () => ({ map: rep(roofHD("#c0603c"), 2, 2) }));
    box(hg, w, h, d, wall, 0, 0, 0);
    const pitch = 0.42, rw = d / 2 / Math.cos(pitch) + 0.25;
    const r1 = mesh(new THREE.BoxGeometry(w + 0.6, 0.25, rw), roof, 0, h + Math.tan(pitch) * d / 4, -d / 4); r1.rotation.x = pitch; hg.add(r1);
    const r2 = mesh(new THREE.BoxGeometry(w + 0.6, 0.25, rw), roof, 0, h + Math.tan(pitch) * d / 4, d / 4); r2.rotation.x = -pitch; hg.add(r2);
    const dx = (r() - 0.5) * (w - 2.4);
    box(hg, 1.1, 2.1, 0.1, col("#5a4636"), dx, 0, -d / 2 - 0.03);
    box(hg, 0.9, 1.9, 0.12, lam("doorWood", () => ({ map: rep(planksHD(), 0.6, 0.9), color: new THREE.Color("#b07a48") })), dx, 0, -d / 2 - 0.05);
    for (const k of [-1, 1]) if (w > 3.6) box(hg, 0.8, 0.8, 0.12, col(r() > 0.5 ? "#4f72b8" : "#3f8f86"), k * (w / 2 - 0.9), h * 0.5, -d / 2 - 0.05);
    hg.position.set(x, 0, z); hg.rotation.y = yaw; g.add(hg);
  }

  private buildTown() {
    const g = new THREE.Group(), r = rng(3);
    const grass = lam("grassV", () => ({ map: rep(grassHD(), 10, 10) }));
    ground(g, 0, 0, 0, 80, grass);
    const pave = lam("plaza", () => ({ map: rep(stoneHD(), 3, 3) }));
    ground(g, 0, 0.02, 2, 13, pave);
    // houses around the plaza (open to the south, where most lenses stand), a second ring up the hill
    const H: [number, number, number, number, number, number][] = [
      [-9, 12, 6, 5, 3.6, 0.15], [-1, 15, 7, 5, 4.2, 0], [7.5, 13, 6, 5, 3.4, -0.2], [14, 6, 5, 6, 3.6, -0.9], [-15, 5, 5, 6, 3.8, 0.9],
      [-13, -6, 5, 5, 3.4, 1.4], [14.5, -5, 5, 5, 3.6, -1.4], [-4, 24, 6, 5, 4.0, 0.1], [7, 24, 5, 5, 3.6, -0.1], [18, 18, 5, 5, 3.6, -0.6], [-18, 18, 5, 5, 3.8, 0.6],
    ];
    H.forEach(([x, z, w, d, h, yaw], i) => this.house(g, x, z, w, d, h, yaw, 40 + i));
    for (const [x, z, c] of [[-3.5, 9, "#e04a5a"], [4, 9.6, "#f0b040"], [-7, 8.2, "#e04a5a"]] as const) {
      g.add(mesh(new THREE.CylinderGeometry(0.28, 0.2, 0.5, 12), col("#c27a4a"), x, 0.25, z));
      g.add(mesh(new THREE.IcosahedronGeometry(0.3, 0), col(c, true), x, 0.65, z));
    }
    // a well in the plaza (a landmark that shows the flood height)
    g.add(mesh(new THREE.CylinderGeometry(0.9, 0.95, 0.9, 20, 1, true), col("#cfc4ae", true), 2.5, 0.45, 3.5));
    g.add(mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.05, 20), new THREE.MeshBasicMaterial({ color: "#1a1410" }), 2.5, 0.85, 3.5, false));
    for (const sd of [-1, 1]) box(g, 0.12, 1.6, 0.12, col("#6b4a34"), 2.5 + sd * 0.85, 0.9, 3.5);
    box(g, 1.9, 0.12, 0.12, col("#6b4a34"), 2.5, 2.5, 3.5);
    // olive grove west of the town (dolphins in the tree tops), cypresses on the hill
    for (const [x, z, s] of [[-24, -2, 1.1], [-28, 4, 1.0], [-21, 6, 1.15], [-30, -6, 1.05], [-25, 10, 1.1], [-33, 0, 1.0], [20, -12, 1.0], [24, 0, 1.1], [-8, -14, 1.0]] as const) olive(g, x, z, s, (x * 7 + z) | 0);
    for (const [x, z] of [[-11, 30], [0, 33], [12, 31], [24, 28], [-24, 27], [28, 10], [-30, 14]] as const) cypress(g, x, z, 1 + r() * 0.3);
    for (let i = 0; i < 12; i++) rock(g, (r() - 0.5) * 70, 0.2, -18 - r() * 20, 0.5 + r() * 0.7, i + 20);
    // the river south of the town (z = -30), clay banks
    const mud = col("#a9714a");
    for (const z of [-26.5, -33.5]) { const bank = mesh(new THREE.PlaneGeometry(140, 2.5), mud, 0, 0.01, z, false); bank.rotation.x = -Math.PI / 2; g.add(bank); }
    const river = mesh(new THREE.PlaneGeometry(140, 5), new THREE.MeshBasicMaterial({ color: untone("#3a9cc8") }), 0, 0.02, -30, false);
    river.rotation.x = -Math.PI / 2; g.add(river);
    this.props.river = river;
    rock(g, 4.2, 0.15, -27.4, 0.55, 81, "#a39886");   // Poseidon's rock on the bank
    this.root.add(g);
  }

  private buildHall() {
    const g = new THREE.Group(); g.position.set(-90, 0, 0);
    const pave = lam("feastPave", () => ({ map: rep(stoneHD("stoneHD", ["#efe7d8", "#e6dccb", "#f3ecdf", "#ded3c0"], "#b8ab96"), 4, 4) }));
    box(g, 22, 0.5, 16, pave, 0, 0, 0);
    const marble = col("#f0e9dc");
    for (const x of [-9, -4.5, 4.5, 9]) column(g, x, 6.5, 5.8, marble, 0.5);
    box(g, 22, 0.7, 1.2, marble, 0, 6.6, 6.5);
    // back wall with a purple hanging (the king's colour)
    box(g, 22, 6.4, 0.5, lam("hallWall", () => ({ map: rep(stoneHD("stoneHD_h", ["#e8dcc6", "#dfd2ba", "#ece2ce", "#d6c8ae"], "#b0a088"), 4, 2) })), 0, 0.5, 7.6);
    box(g, 2.6, 4.2, 0.08, col("#6a3a8a"), 0, 1.4, 7.32);
    box(g, 2.6, 0.25, 0.1, col("#d9b24a"), 0, 5.4, 7.3);
    // long table, set for a guest
    const wood = col("#94643f");
    box(g, 6, 0.16, 1.5, wood, 0, 1.2, 1.5);
    for (const x of [-2.7, 2.7]) for (const z of [0.9, 2.1]) box(g, 0.14, 0.7, 0.14, wood, x, 0.5, z);
    for (const [x, c] of [[-2, "#d0a050"], [2.2, "#7a9a4a"]] as const) {
      g.add(mesh(new THREE.CylinderGeometry(0.28, 0.2, 0.12, 14), col("#cfc7b8"), x, 1.42, 1.5));
      g.add(mesh(new THREE.SphereGeometry(0.17, 10, 8), col(c), x, 1.55, 1.5));
    }
    for (const x of [-0.9, 0.9]) g.add(mesh(new THREE.CylinderGeometry(0.09, 0.06, 0.3, 10), col("#d9b24a"), x, 1.51, 1.2));
    // the king's throne at (0, 0.5, 4.6)
    const gold = col("#d9b24a"), stone = col("#e8e0cf");
    box(g, 1.8, 0.6, 1.4, stone, 0, 0.5, 4.6); box(g, 1.8, 2.6, 0.35, stone, 0, 0.5, 5.3);
    box(g, 0.3, 1.0, 1.4, gold, -0.95, 0.5, 4.6); box(g, 0.3, 1.0, 1.4, gold, 0.95, 0.5, 4.6);
    for (const [x, z] of [[-10, -6], [10, -6], [-10, 3], [10, 3]] as const) cypress(g, x, z, 1.1, 0.5);
    // scorch marks after the thunderbolts (shown from shot "blasted" on)
    const scorch = new THREE.Group();
    for (const [x, z, s] of [[-1.6, 3.2, 1.3], [1.8, 3.6, 1.0], [0.3, -0.6, 1.1]] as const) {
      const m = mesh(new THREE.CircleGeometry(s, 18), new THREE.MeshBasicMaterial({ color: "#2a2220", transparent: true, opacity: 0.75 }), x, 0.52, z, false);
      m.rotation.x = -Math.PI / 2; m.layers.set(NOINK); scorch.add(m);
    }
    g.add(scorch); this.props.scorch = scorch;
    this.root.add(g);
  }

  private buildSky() {
    const g = new THREE.Group(); g.position.set(90, 60, 0);
    // a floor of puffy cloud (inked 3D blobs) with Zeus's gold-and-marble throne
    const cw = col("#f4f6fb"), cs = col("#dde3f0"), r = rng(17);
    for (let i = 0; i < 26; i++) {
      const a = r() * Math.PI * 2, d = 1.5 + r() * 9, s2 = 1.4 + r() * 1.8;
      const m = mesh(new THREE.SphereGeometry(s2, 16, 10), i % 3 ? cw : cs, Math.cos(a) * d, -s2 * 0.55, Math.sin(a) * d + 2, false);
      m.scale.y = 0.55; g.add(m);
    }
    const floor = mesh(new THREE.CircleGeometry(11, 40), cw, 0, -0.02, 2, false); floor.rotation.x = -Math.PI / 2; g.add(floor);
    const gold = col("#d9b24a"), stone = col("#f0e9dc");
    box(g, 1.9, 0.6, 1.4, stone, 0, 0, 4.6); box(g, 1.9, 2.1, 0.35, gold, 0, 0, 5.3); box(g, 1.5, 1.7, 0.1, col("#6c4ca8"), 0, 0.3, 5.1);
    box(g, 0.3, 1.0, 1.4, gold, -1.0, 0, 4.6); box(g, 0.3, 1.0, 1.4, gold, 1.0, 0, 4.6);
    g.add(mesh(new THREE.SphereGeometry(0.22, 12, 8), gold, -1.0, 1.15, 4.0)); g.add(mesh(new THREE.SphereGeometry(0.22, 12, 8), gold, 1.0, 1.15, 4.0));
    for (const x of [-4, 4]) column(g, x, 6.2, 4.6, stone, 0);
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

  private buildMount() {
    const g = new THREE.Group(); g.position.set(0, 6, 240);
    const rockC = col("#9a9082", true), rockD = col("#857b70", true);
    const top = lam("summit", () => ({ map: rep(stoneHD("stoneHD_m", ["#b4a998", "#aa9e8c", "#bcb2a2", "#a09482"], "#857a6a"), 3, 3) }));
    // the summit: a rough plateau (y 0) on a mountain whose flanks drop into the flood
    const body = mesh(new THREE.CylinderGeometry(11, 26, 30, 9), rockD, 0, -15.2, 3, false); body.rotation.y = 0.3; g.add(body);
    const plate = mesh(new THREE.CylinderGeometry(11.2, 11.6, 0.6, 9), top, 0, -0.3, 3); plate.rotation.y = 0.3; g.add(plate);
    const r = rng(23);
    for (let i = 0; i < 14; i++) { const a = r() * Math.PI * 2, d = 7 + r() * 3.5; rock(g, Math.cos(a) * d, 0.2, Math.sin(a) * d + 3, 0.5 + r() * 0.9, 400 + i, i % 2 ? "#9a9082" : "#8e8478"); }
    // loose stones on the ground (the "bones" of the Earth)
    for (let i = 0; i < 14; i++) rock(g, -3 + r() * 6, 0.1, -2.5 + r() * 3, 0.14 + r() * 0.08, 500 + i, "#a8a29a");
    // Themis's little temple at the back: four columns, a pediment, an altar
    const marble = col("#efe8da");
    box(g, 5.2, 0.4, 3.6, marble, 0, 0, 8.4);
    for (const x of [-1.9, -0.65, 0.65, 1.9]) column(g, x, 6.9, 3.0, marble, 0.4);
    box(g, 5.4, 0.45, 3.8, marble, 0, 4.0, 8.4);
    const ped = mesh(new THREE.CylinderGeometry(2.9, 2.9, 3.8, 3, 1), marble, 0, 4.95, 8.4); ped.rotation.set(Math.PI / 2, 0, Math.PI / 2); ped.scale.set(0.35, 1, 1); g.add(ped);
    box(g, 1.0, 0.9, 0.7, col("#d8cdb8", true), 0, 0.4, 8.9);
    // a few other peaks breaking the flood far out
    for (const [x, z, h, s2] of [[-70, 60, 30, 26], [60, 80, 36, 30], [-40, -60, 22, 20], [90, -20, 26, 24], [10, 120, 40, 34]] as const) {
      g.add(mesh(new THREE.ConeGeometry(s2, h, 7), col("#8b8fa0", true), x, h / 2 - 12, z, false));
      g.add(mesh(new THREE.ConeGeometry(s2 * 0.38, h * 0.36, 7), col("#f4f6fa", true), x, h - h * 0.18 - 12, z, false));
    }
    this.root.add(g);
  }

  /** the flood: one big disc posed per shot (hidden when below ground), with painted wave marks */
  private buildFlood() {
    const tex = ctex("floodMarks", 1024, 1024, (g2, r) => {
      g2.fillStyle = "#cccccc"; g2.fillRect(0, 0, 1024, 1024);
      g2.lineCap = "round";
      for (let i = 0; i < 260; i++) {
        const x = r() * 1024, y = r() * 1024, w = 18 + r() * 30, a = r() * Math.PI;
        g2.save(); g2.translate(x, y); g2.rotate(a);
        g2.strokeStyle = "#ffffff"; g2.lineWidth = 3 + r() * 2; g2.beginPath(); g2.moveTo(-w / 2, 0); g2.quadraticCurveTo(0, -w * 0.7, w / 2, 0); g2.stroke();
        g2.strokeStyle = "#a6a6a6"; g2.lineWidth = 3; g2.beginPath(); g2.moveTo(-w / 2, 6); g2.quadraticCurveTo(0, -w * 0.7 + 6, w / 2, 6); g2.stroke();
        g2.restore();
      }
    });
    const m = new THREE.MeshBasicMaterial({ map: rep(tex, 60, 60), color: new THREE.Color(1, 1, 1) });
    const flood = mesh(new THREE.CircleGeometry(700, 64), m, 0, -5, 0, false);
    flood.rotation.x = -Math.PI / 2; flood.layers.set(NOINK); this.root.add(flood);
    this.props.flood = flood;
  }

  /** Deucalion's wooden chest (larnax): open box, lid hinged at the back */
  private buildChest() {
    const g = new THREE.Group();
    const wood = col("#c48a52");
    const dark = col("#6a4428"), brass = col("#d9b24a");
    const W = 2.0, D = 1.3, H = 0.95, T = 0.08;
    box(g, W, T, D, wood, 0, 0, 0);
    box(g, W, H, T, wood, 0, 0, -D / 2 + T / 2); box(g, W, H, T, wood, 0, 0, D / 2 - T / 2);
    box(g, T, H, D, wood, -W / 2 + T / 2, 0, 0); box(g, T, H, D, wood, W / 2 - T / 2, 0, 0);
    for (const y of [0.15, H - 0.12]) { box(g, W + 0.04, 0.1, 0.04, dark, 0, y, -D / 2 - 0.01); box(g, W + 0.04, 0.1, 0.04, dark, 0, y, D / 2 + 0.01); }
    for (const x of [-W / 2, W / 2]) for (const z of [-D / 2, D / 2]) box(g, 0.1, H + 0.02, 0.1, brass, x, 0, z);
    // lid hinged along the BACK edge (+z, away from most lenses); rotation.x > 0 swings its front up
    const lid = new THREE.Group();
    box(lid, W + 0.08, 0.1, D + 0.08, wood, 0, 0, -(D + 0.08) / 2);
    lid.position.set(0, H, D / 2 + 0.04); g.add(lid);
    g.visible = false; this.root.add(g);
    this.props.chest = g; this.props.chestLid = lid;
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
    const W = LOOK[s.light].water;
    ((this.props.river as THREE.Mesh).material as THREE.MeshBasicMaterial).color.copy(untone(s.light === "night" ? "#22386a" : s.light === "storm" ? "#4a7a8c" : "#3f9fca"));
    // ---- props per shot ----
    const ps: PropState = propState(id, t);
    const flood = this.props.flood as THREE.Mesh;
    flood.visible = ps.water !== undefined;
    if (ps.water !== undefined) {
      flood.position.y = ps.water;
      const c = untone(s.light === "storm" ? "#4f7686" : s.light === "night" ? "#24406e" : W.mid);
      (flood.material as THREE.MeshBasicMaterial).color.copy(c).multiplyScalar(1 / 0.8);
      const tx = (flood.material as THREE.MeshBasicMaterial).map!; tx.offset.set((t * 0.004) % 1, (t * 0.0025) % 1);
    }
    const chest = this.props.chest, clid = this.props.chestLid;
    chest.visible = !!ps.chest;
    if (ps.chest) {
      chest.position.set(...ps.chest.pos); chest.rotation.set(ps.chest.roll ?? 0, ps.chest.yaw ?? 0, ps.chest.pitch ?? 0);
      clid.rotation.x = ps.chest.lid ?? 0;
    }
    this.props.scorch.visible = !!ps.scorch;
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
