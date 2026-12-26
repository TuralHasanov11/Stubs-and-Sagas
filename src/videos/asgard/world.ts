// "The Fortification of Asgard": one three.js world, five sets. Only the current shot's set is visible (plus the far
// mountain ring), so no camera can see two sets at once.
//   ASGARD (0, 0, 0)       green plateau, the gods' gold-roofed hall, the ring wall (built step by step, gate last)
//   JOTUN  (0, 0, 0)       the same far mountains seen from the plateau edge; scowling giants behind a ridge
//   EAST   (0, 0, 0)       snowy rocks and pines in the east where Thor fights trolls
//   FOREST (0, 0, 0)       night pine forest and quarry where the stallion hauls stone and meets the mare
//   MEADOW (0, 0, 0)       spring meadow with flowers: the foal, Odin on Sleipnir, Loki
// Lighting, sky, fog, ink-friendly geometry and the camera-relative sun follow the bridge template.
import * as THREE from "three";
import { ctex, rep, grassHD, stoneHD, roofHD, cloudHD, planksHD } from "./paint";
import { LIGHTS, LOOK, LightName } from "./lights";
import { TONE, CHAR, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, WIDE, Stage, tier } from "./cards";
import { SHOTS, camAt, FPS, SetName, WALL_R, WALL_C, GATE_HALF } from "./story";
import { stageFor, propState, PropState } from "./scenes";
import { fxMoon } from "./norse";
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
const pine = (g: THREE.Group, x: number, z: number, s: number, snow = false, y = 0) => {
  g.add(mesh(new THREE.CylinderGeometry(0.16 * s, 0.24 * s, 1.2 * s, 6), col("#5e4030", true), x, y + 0.6 * s, z));
  const greens = ["#2f5e44", "#376a4a", "#2a5540"];
  for (let i = 0; i < 3; i++) {
    const r = (1.6 - i * 0.42) * s, h = (2.0 - i * 0.3) * s, yy = y + (1.5 + i * 1.15) * s;
    g.add(mesh(new THREE.ConeGeometry(r, h, 8), col(greens[i], true), x, yy, z));
    if (snow) g.add(mesh(new THREE.ConeGeometry(r * 0.55, h * 0.42, 8), col("#f2f5fa", true), x, yy + h * 0.29, z));
  }
};
const birch = (g: THREE.Group, x: number, z: number, s: number, seed: number) => {
  const r = rng(seed);
  g.add(mesh(new THREE.CylinderGeometry(0.12 * s, 0.18 * s, 3.0 * s, 7), col("#ece6da", true), x, 1.5 * s, z));
  for (let i = 0; i < 3; i++) { const c = mesh(new THREE.IcosahedronGeometry((0.8 + r() * 0.4) * s, 1), col(i % 2 ? "#9cc05a" : "#86ad4e", true), x + (r() - 0.5) * 1.2 * s, (3.1 + r() * 0.8) * s, z + (r() - 0.5) * 1.2 * s); c.scale.set(1.1, 0.85, 1.1); g.add(c); }
};
const rock = (g: THREE.Group, x: number, y: number, z: number, s: number, seed: number, c = "#a39886") => {
  const r = rng(seed), o = mesh(new THREE.DodecahedronGeometry(s, 0), col(c, true), x, y, z);
  o.rotation.set(r() * 3, r() * 3, r() * 3); o.scale.set(1 + r() * 0.4, 0.6 + r() * 0.3, 1 + r() * 0.3); g.add(o);
  return o;
};
const box = (g: THREE.Group, w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number) => { const o = mesh(new THREE.BoxGeometry(w, h, d), m, x, y + h / 2, z); g.add(o); return o; };
const ground = (g: THREE.Group, x: number, y: number, z: number, r: number, mat: THREE.Material) => {
  const o = mesh(new THREE.CircleGeometry(r, 64), mat, x, y, z, false); o.rotation.x = -Math.PI / 2; g.add(o); return o;
};

export type Props = Record<string, THREE.Object3D>;
const WALL_N = 60, WALL_H = 6.2, WALL_T = 1.6;

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = []; private wides: Actor[] = []; private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private sunDisc: THREE.Sprite; private sunHalo: THREE.Sprite; private moon: THREE.Sprite;
  private clouds: THREE.Mesh[] = []; private cloudMaps: Record<LightName, THREE.Texture[]>;
  private sunCache = new Map<number, THREE.Vector3>();
  private sets: Record<SetName, THREE.Group> = {} as Record<SetName, THREE.Group>;
  private wall: { m: THREE.Mesh; order: number }[] = [];
  private towers: THREE.Group = new THREE.Group();
  private snow: THREE.Mesh[] = [];
  props: Props = {};
  private frustum = new THREE.Frustum(); private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor() {
    const R = this.root;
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
    for (const n of ["asgard", "jotun", "east", "forest", "meadow"] as SetName[]) { this.sets[n] = new THREE.Group(); this.sets[n].visible = false; R.add(this.sets[n]); }
    this.buildAsgard(); this.buildJotun(); this.buildEast(); this.buildForest(); this.buildMeadow(); this.buildFar();
  }

  // ---------------- sets ----------------
  private buildFar() {
    const g = new THREE.Group(), r = rng(7);
    // ring of snowy mountains far around everything (Jotunheim on every horizon)
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2, d = 250 + r() * 70, h = 45 + r() * 60;
      g.add(mesh(new THREE.ConeGeometry(45 + r() * 30, h, 7), col(i % 2 ? "#8c96a8" : "#7d8a9e", true), Math.cos(a) * d, h / 2 - 2, Math.sin(a) * d, false));
      g.add(mesh(new THREE.ConeGeometry(55 * 0.34, h * 0.32, 7), col("#f2f4f8", true), Math.cos(a) * d, h - h * 0.16 - 2, Math.sin(a) * d, false));
    }
    const plain = mesh(new THREE.CircleGeometry(400, 64), col("#7fa35a"), 0, -0.05, 0, false); plain.rotation.x = -Math.PI / 2; g.add(plain);
    this.props.plain = plain;
    this.root.add(g);
  }

  private buildAsgard() {
    const g = this.sets.asgard, r = rng(3);
    const grass = lam("grassA", () => ({ map: rep(grassHD(), 10, 10) }));
    ground(g, 0, 0, 0, 90, grass);
    // winter snow cover (shown in the winter shots)
    const snowM = new THREE.MeshLambertMaterial({ color: "#7e8aa0" });
    const sn = mesh(new THREE.CircleGeometry(90, 64), twoTone(snowM), 0, 0.03, 0, false); sn.rotation.x = -Math.PI / 2; sn.visible = false; g.add(sn); this.snow.push(sn);
    // the hall at the plateau centre (door facing -z): plank walls, gold shingle roof, crossed gable boards
    const planks = lam("hallWall", () => ({ map: rep(planksHD(), 3, 1.2), color: new THREE.Color("#e0a868") }));
    const roofM = lam("hallRoof", () => ({ map: rep(roofHD("#d9a441"), 3, 2) }));
    const H = new THREE.Group(); H.position.set(WALL_C[0], 0, WALL_C[2] + 9);
    box(H, 9, 4.2, 15, planks, 0, 0, 0);
    box(H, 9.6, 0.5, 15.4, col("#8a6040"), 0, -0.2, 0);
    const r1 = mesh(new THREE.BoxGeometry(5.9, 0.35, 16), roofM, -2.35, 5.65, 0); r1.rotation.z = 0.62; H.add(r1);
    const r2 = mesh(new THREE.BoxGeometry(5.9, 0.35, 16), roofM, 2.35, 5.65, 0); r2.rotation.z = -0.62; H.add(r2);
    for (const s of [-1, 1]) { const gb = mesh(new THREE.BoxGeometry(0.3, 2.6, 0.3), col("#6b4a34"), s * 0.75, 8.1, -7.9); gb.rotation.z = -s * 0.55; H.add(gb); }
    // gable triangle under the roof at the front
    const tri = new THREE.Shape([new THREE.Vector2(-4.6, 0), new THREE.Vector2(4.6, 0), new THREE.Vector2(0, 3.5)]);
    const gab = mesh(new THREE.ExtrudeGeometry(tri, { depth: 0.4, bevelEnabled: false }), planks, 0, 4.2, -7.62); H.add(gab);
    box(H, 2.2, 3.0, 0.2, col("#5a3c28"), 0, 0, -7.6); // door
    box(H, 2.8, 0.25, 0.2, col("#d9b24a"), 0, 3.0, -7.65); // gold lintel
    for (const x of [-3.2, 3.2]) box(H, 0.45, 4.2, 0.45, col("#7a5434"), x, 0, -7.7); // carved posts
    box(H, 5, 0.3, 2.2, col("#a89c88", true), 0, 0, -8.8); // step
    g.add(H); this.props.hall = H;
    // shields on the hall walls
    for (const z of [-4, 0, 4]) for (const s of [-1, 1]) {
      const sh = mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.12, 20), col(z === 0 ? "#c4383a" : "#3f6fb0"), WALL_C[0] + s * 4.58, 2.4, WALL_C[2] + 9 + z);
      sh.rotation.z = Math.PI / 2; g.add(sh);
    }
    // the ring wall: WALL_N stone segments; order = build order (the far side first, the gate last)
    const wallM = lam("wallStone", () => ({ map: rep(stoneHD("stoneHD", ["#b8ad9a", "#a89f8e", "#c4b9a6", "#9e9584"], "#6e665a"), 1, 1.4) }));
    const capM = col("#8f8676", true);
    for (let i = 0; i < WALL_N; i++) {
      const a = (i / WALL_N) * Math.PI * 2;
      const da = Math.atan2(Math.sin(a + Math.PI / 2), Math.cos(a + Math.PI / 2)); // 0 at the gate (angle -90 deg: -z side)
      if (Math.abs(da) < GATE_HALF) continue; // the gate gap
      const seg = new THREE.Group();
      const len = (2 * Math.PI * WALL_R) / WALL_N + 0.12;
      const body = mesh(new THREE.BoxGeometry(len, WALL_H, WALL_T), wallM, 0, WALL_H / 2, 0);
      const cap = mesh(new THREE.BoxGeometry(len, 0.5, WALL_T + 0.3), capM, 0, WALL_H + 0.25, 0);
      seg.add(body, cap);
      if (i % 2 === 0) seg.add(mesh(new THREE.BoxGeometry(len * 0.45, 0.8, WALL_T + 0.3), capM, 0, WALL_H + 0.9, 0)); // crenel
      seg.position.set(WALL_C[0] + Math.cos(a) * WALL_R, 0, WALL_C[2] + Math.sin(a) * WALL_R);
      seg.rotation.y = -a + Math.PI / 2;
      g.add(seg);
      this.wall.push({ m: seg as unknown as THREE.Mesh, order: 1 - Math.abs(da) / Math.PI });
    }
    // gate towers (built last, part of the "done")
    for (const s of [-1, 1]) {
      const a = -Math.PI / 2 + s * (GATE_HALF + 0.05);
      const t = new THREE.Group();
      t.add(mesh(new THREE.CylinderGeometry(2.0, 2.3, WALL_H + 0.9, 10), wallM, 0, (WALL_H + 0.9) / 2, 0));
      t.add(mesh(new THREE.ConeGeometry(2.6, 1.8, 10), col("#b4583a", true), 0, WALL_H + 1.8, 0));
      t.position.set(WALL_C[0] + Math.cos(a) * WALL_R, 0, WALL_C[2] + Math.sin(a) * WALL_R);
      this.towers.add(t);
    }
    g.add(this.towers);
    // the builder's stone pile and the boulders waiting by the gate
    for (let i = 0; i < 7; i++) rock(g, WALL_C[0] + 7 + (i % 3) * 1.4, 0.4, WALL_C[2] - WALL_R - 6 - Math.floor(i / 3) * 1.3, 0.6 + r() * 0.3, 40 + i, "#a39886");
    // pines outside the wall, a few birches inside
    for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2 + r() * 0.1, d = WALL_R + 12 + r() * 30; if (Math.abs(Math.atan2(Math.sin(a + Math.PI / 2), Math.cos(a + Math.PI / 2))) < 0.35) continue; pine(g, Math.cos(a) * d, WALL_C[2] + Math.sin(a) * d, 1.2 + r() * 0.6); }
    for (const [x, z] of [[-9, 2], [10, 4], [-12, 14], [12, 16]] as const) birch(g, x, WALL_C[2] + z, 1.0, x * 3 + z);
    for (let i = 0; i < 10; i++) rock(g, (r() - 0.5) * 70, 0.2, WALL_C[2] - WALL_R - 10 - r() * 25, 0.5 + r() * 0.8, i + 20);
  }

  private buildJotun() {
    const g = this.sets.jotun;
    ground(g, 0, 0, 0, 60, lam("grassJ", () => ({ map: rep(grassHD(), 8, 8) })));
    // the plateau edge, a dark ridge across the valley, giant peaks behind (giant cards stand behind the ridge)
    const ridge = mesh(new THREE.SphereGeometry(40, 24, 12), col("#6d7f63", true), 0, -33, 56, false); ridge.scale.set(2.2, 1, 0.45); g.add(ridge);
    for (const [x, z, h, s] of [[-40, 150, 90, 38], [10, 175, 120, 44], [60, 150, 85, 34], [-90, 170, 100, 40], [100, 180, 105, 40]] as const) {
      g.add(mesh(new THREE.ConeGeometry(s, h, 7), col("#7d8798", true), x, h / 2 - 4, z, false));
      g.add(mesh(new THREE.ConeGeometry(s * 0.4, h * 0.36, 7), col("#f4f6fa", true), x, h - h * 0.18 - 4, z, false));
    }
    for (const x of [-22, -15, 16, 23]) pine(g, x, 16, 1.3);
  }

  private buildEast() {
    const g = this.sets.east, r = rng(21);
    const snowM = twoTone(new THREE.MeshLambertMaterial({ color: "#7c889e" }));
    ground(g, 0, 0, 0, 80, snowM);
    for (let i = 0; i < 14; i++) rock(g, (r() - 0.5) * 50, 0.6, 6 + r() * 30, 1.2 + r() * 1.8, 60 + i, "#8e8c96");
    for (const [x, z, s] of [[-12, 8, 2.6], [14, 10, 3.0], [-4, 18, 2.2], [8, -10, 1.6], [-14, -8, 1.8]] as const) rock(g, x, s * 0.5, z, s, (x * 5 + z) | 0, "#7e7c88");
    for (let i = 0; i < 18; i++) { const x = (r() - 0.5) * 70, z = 12 + r() * 40; if (Math.abs(x) < 5 && z < 16) continue; pine(g, x, z, 1.1 + r() * 0.5, true); }
  }

  private buildForest() {
    const g = this.sets.forest, r = rng(33);
    const snowM = twoTone(new THREE.MeshLambertMaterial({ color: "#e6ecf6" }));
    ground(g, 0, 0, 0, 80, snowM);
    // a cart track through the trees along x (z ~ 0)
    const trackM = col("#b8b2a8");
    const tr = mesh(new THREE.PlaneGeometry(80, 3), trackM, 0, 0.02, 0, false); tr.rotation.x = -Math.PI / 2; g.add(tr);
    // quarry face behind the track (+z side) with cut blocks
    for (let i = 0; i < 5; i++) box(g, 2.2 + r() * 1.2, 1.2 + r() * 1.2, 2, col(i % 2 ? "#b0a898" : "#a29a8a", true), -12 + i * 5.6, 0, 14 + r() * 1.5);
    for (let i = 0; i < 6; i++) rock(g, -8 + i * 3.2, 0.5, 8.5 + (i % 2), 0.6 + r() * 0.4, 70 + i, "#a39886");
    // dense pines both sides, a gap for the mare's woods on the left (-x)
    for (let i = 0; i < 70; i++) {
      const x = (r() - 0.5) * 90, z = (r() - 0.5) * 70;
      if (Math.abs(z) < 4) continue; // the track
      if (z > 11 && z < 17 && x > -14 && x < 14) continue; // the quarry
      pine(g, x, z, 1.1 + r() * 0.7, true);
    }
    // the woods the mare comes out of (+x side of the track, screen left in the forest shots)
    for (const [x, z, s] of [[6.5, 5, 1.3], [9.5, 6.5, 1.5], [4.5, 8, 1.2], [11.5, 4.6, 1.4], [8, 9.5, 1.6], [-6, 6, 1.4], [-9, 8, 1.5]] as const) pine(g, x, z, s, true);
  }

  private buildMeadow() {
    const g = this.sets.meadow, r = rng(45);
    ground(g, 0, 0, 0, 80, lam("grassM", () => ({ map: rep(grassHD(), 10, 10) })));
    const flowers = ["#f4d03f", "#f2f2f2", "#e46a8a", "#8a7ad8"];
    for (let i = 0; i < 120; i++) {
      const x = (r() - 0.5) * 30, z = -4 + r() * 26;
      if (z < 4.5) continue; // keep the near ground (caption band) clean
      g.add(mesh(new THREE.SphereGeometry(0.07 + r() * 0.03, 8, 6), col(flowers[i % 4], true), x, 0.08, z, false));
    }
    for (const [x, z, s] of [[-9, 12, 1.2], [8, 14, 1.0], [-15, 4, 1.1], [16, 6, 1.3], [-4, 22, 1.2], [5, 24, 1.0]] as const) birch(g, x, z, s, (x * 7 + z) | 0);
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI + r() * 0.2, d = 26 + r() * 14; pine(g, Math.cos(a) * d, Math.sin(a) * d, 1.3 + r() * 0.5); }
    for (const [x, z, s] of [[-3.5, 6, 0.5], [4.5, 7, 0.4]] as const) rock(g, x, 0.2, z, s, (x * 13) | 0);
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
    for (const n of Object.keys(this.sets) as SetName[]) this.sets[n].visible = n === s.set;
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
    // ---- props per shot: wall progress, gate towers, snow ----
    const ps: PropState = propState(id, t);
    const built = ps.wall ?? 0;
    for (const w of this.wall) {
      // segments rise in build order; each one grows over a short span of the progress
      const k = THREE.MathUtils.clamp((built * 1.08 - w.order * 1.0) / 0.08, 0, 1);
      w.m.visible = k > 0.001;
      w.m.scale.set(1, Math.max(0.001, k), 1);
    }
    this.towers.visible = built >= 0.999;
    for (const m of this.snow) m.visible = !!ps.snow;
    ((this.props.plain as THREE.Mesh).material as THREE.MeshLambertMaterial).color.set(ps.snow || s.set === "east" || s.set === "forest" ? "#dfe6f0" : "#7fa35a");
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
