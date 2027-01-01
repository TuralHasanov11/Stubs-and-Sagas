// The places of the Fenrir short: the yard of the gods, a wood, a pond, the root of a mountain, the dwarves' forge, and the island
// where the wolf is bound. All sets stand far apart on one ground (see SET in stage.ts).
// Characters and effects are flat cards drawn fresh every frame by the shared cast rig.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { ctex, rep, grassHD, cloudHD, waterNear } from "./paint";
import { LIGHTS, LOOK, LightName } from "./lights";
import { TONE, CHAR, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { FPS, SET, FIRES, camAt, castAt, thingsAt, burstsAt, cardLight, lightAt, flashAt, fireAt, checkContacts, V3 } from "./stage";
import { drawWho, ctx, shape, glow } from "../../cast/rig";
import { BIBLE, PROPS } from "../../cast/bible";
import { Card, CardStage, burstCard } from "../../cast/cards";
import { SU } from "../../cast/actions";

const lam = new Map<string, THREE.MeshLambertMaterial>();
const col = (c: string, flat = true, map?: () => THREE.Texture) => {
  const k = c + flat + !!map; let m = lam.get(k);
  if (!m) { m = twoTone(new THREE.MeshLambertMaterial({ color: c, flatShading: flat, map: map ? map() : null })); lam.set(k, m); }
  return m;
};
const rng = (seed: number) => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };

export class World {
  root = new THREE.Group();
  private stage = new CardStage(this.root, NOINK); private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial; private fog = new THREE.Fog("#888", 25, 300);
  private sun = new THREE.DirectionalLight("#fff", 2); private hemi = new THREE.HemisphereLight("#fff", "#888", 0.5);
  private clouds: THREE.Mesh[] = []; private maps: Record<string, THREE.Texture[]> = {}; private sunDisc: THREE.Mesh;
  private sea: THREE.Mesh; private seaMat: THREE.MeshBasicMaterial; private crest: THREE.Mesh;

  constructor() {
    checkContacts();
    const R = this.root, r = rng(11);
    this.skyMat = new THREE.ShaderMaterial({ uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() }, c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() }, fl: { value: 0 } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; uniform float fl; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0)); vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el)); c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el)); c = mix(c, c4, smoothstep(e.z, e.w, el)); gl_FragColor = vec4(c * (1.0 + 0.8 * fl) + vec3(0.07, 0.09, 0.16) * fl, 1.0); }`, side: THREE.BackSide, depthWrite: false, fog: false });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat); this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK); R.add(this.sky);
    const disc = (key: string, a: string, b: string, c: string, size: number, tint: [number, number, number]) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: ctex(key, 512, 512, (g) => { const q = g.createRadialGradient(256, 256, 0, 256, 256, 256); q.addColorStop(0, `rgba(${a},1)`); q.addColorStop(0.17, `rgba(${a},1)`); q.addColorStop(0.19, `rgba(${b},.55)`); q.addColorStop(0.5, `rgba(${c},.18)`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(0, 0, 512, 512); }), color: new THREE.Color(...tint), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
      m.rotation.y = Math.PI; m.layers.set(NOINK); m.renderOrder = -0.5; R.add(m); return m;
    };
    this.sunDisc = disc("ragSun", "255,236,190", "255,190,110", "255,150,80", 460, [2.0, 1.5, 1.0]);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); R.add(this.sun, this.sun.target, this.hemi);
    for (const L of ["golden", "day", "storm", "forge"] as LightName[]) this.maps[L] = [0, 1, 2, 3].map((k) => cloudHD(k, LOOK[L].cloud));
    for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false })); const w = 170 + (i % 3) * 60; m.scale.set(w, w / 2, 1); m.rotation.y = Math.PI; m.layers.set(NOINK); this.clouds.push(m); R.add(m); }

    // ---- ground: grass everywhere, trodden earth in the yard, rock in the cave, water round the island ----
    const flat = (w: number, d: number, x: number, y: number, z: number, m: THREE.Material) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); o.rotation.x = -Math.PI / 2; o.position.set(-x, y, z); o.receiveShadow = true; R.add(o); return o; };
    flat(1100, 700, -60, -0.12, 180, col("#a9b18c", false, () => rep(grassHD(), 250, 160)));
    flat(330, 700, 85, 0, 180, col("#a9b18c", false, () => rep(grassHD(), 76, 160)));
    flat(9, 5.5, SET.yard, 0.01, 1.2, col("#c9b08a", false));
    flat(26, 40, SET.forge, 0.012, 2, col("#5d4c5c", false));
    this.seaMat = new THREE.MeshBasicMaterial({ color: "#2f5f86" });
    this.sea = flat(420, 700, SET.isle, -0.06, 180, this.seaMat);
    const crest = flat(420, 700, SET.isle, -0.05, 180, new THREE.MeshBasicMaterial({ map: rep(waterNear(), 60, 100), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.55, color: "#9fc4e6" })); crest.receiveShadow = false; this.crest = crest;

    // static scenery is merged per colour, so hundreds of stones cost one draw call
    const parts = new Map<string, THREE.BufferGeometry[]>(), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
    const add = (g: THREE.BufferGeometry, c: string, x: number, y: number, z: number, s: V3 = [1, 1, 1], rot: V3 = [0, 0, 0]) => {
      const k = g.index ? g.toNonIndexed() : g.clone(); for (const a of Object.keys(k.attributes)) if (a !== "position" && a !== "normal") k.deleteAttribute(a);
      k.applyMatrix4(M4.compose(new THREE.Vector3(-x, y, z), Q.setFromEuler(E.set(...rot)), new THREE.Vector3(...s))); const l = parts.get(c); if (l) l.push(k); else parts.set(c, [k]);
    };
    const rock = new THREE.DodecahedronGeometry(1, 0), cone = new THREE.ConeGeometry(1, 1, 7), box = new THREE.BoxGeometry(1, 1, 1), cyl = new THREE.CylinderGeometry(1, 1, 1, 14), hill = new THREE.SphereGeometry(1, 18, 9), spike = new THREE.ConeGeometry(1, 1, 5);
    const roof = new THREE.BufferGeometry(); // a steep gable roof, ridge along Z, 2 wide, 1 high, 1 deep
    roof.setAttribute("position", new THREE.Float32BufferAttribute([-1, 0, 0, 0, 1, 0, 0, 1, 1, -1, 0, 0, 0, 1, 1, -1, 0, 1, 1, 0, 0, 0, 1, 1, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 1, -1, 0, 0, 1, 0, 0, 0, 1, 0, -1, 0, 1, 0, 1, 1, 1, 0, 1].map((v, i) => (i % 3 === 0 ? -v : v)), 3)); roof.computeVertexNormals();
    const X0 = SET.yard - 60;
    // hills, then blue mountains with snow
    for (let i = 0; i < 40; i++) add(hill, i % 2 ? "#7fae58" : "#6f9f52", X0 - 10 + i * 6 + 5 * r(), -1.5, 52 + 38 * r(), [13 + 9 * r(), 5 + 5 * r(), 11]);
    for (let i = 0; i < 38; i++) { const x = X0 - 40 + i * 9 + 6 * r(), h = 30 + 34 * r(), z = 150 + 45 * r(), a = r() * 3; add(cone, i % 2 ? "#7d8fb8" : "#8c9cc2", x, h * 0.46, z, [h * 0.55, h, h * 0.45], [0, a, 0]); add(cone, "#f2f5fb", x, h * 0.835, z, [h * 0.157, h * 0.285, h * 0.129], [0, a, 0]); }
    const pine = (x: number, z: number, h: number) => { add(cyl, "#6a4630", x, h * 0.1, z, [h * 0.035, h * 0.22, h * 0.035]); for (let k = 0; k < 3; k++) add(cone, k % 2 ? "#3f7050" : "#356348", x, h * (0.34 + 0.24 * k), z, [h * (0.23 - 0.055 * k), h * 0.38, h * (0.23 - 0.055 * k)], [0, k, 0]); };
    for (let i = 0; i < 150; i++) { const x = SET.yard - 34 + 92 * r(), z = 20 + 30 * r(); if (Math.abs(x - SET.yard) < 11 && z < 30) continue; pine(x, z, 4.5 + 5 * r()); }
    for (let i = 0; i < 26; i++) { const x = SET.wood - 13 + 26 * r(), z = 5.5 + 9 * r(); pine(x, z, 5 + 5 * r()); } // the bear's and the bird's wood
    for (let i = 0; i < 130; i++) { const x = SET.yard - 24 + 68 * r(), z = 2.6 + 18 * r(), s = 0.08 + 0.34 * r() ** 2; add(rock, i % 2 ? "#9c9ca6" : "#85868f", x, s * 0.3, z, [s * 1.3, s * 0.8, s], [r() * 3, r() * 3, 0]); }
    for (let i = 0; i < 260; i++) { const x = SET.yard - 24 + 66 * r(), z = 1.9 + 15 * r(); add(rock, ["#f4e06a", "#f7f3ea", "#d98ac0"][i % 3], x, 0.13, z, [0.055, 0.05, 0.055]); add(cone, "#5d9444", x, 0.06, z, [0.02, 0.14, 0.02]); }
    const stump = SET.wood - 9.75; add(cyl, "#7a4d2c", stump, 0.5, 0.35, [0.36, 1.02, 0.34]); add(cyl, "#d9b482", stump, 1.02, 0.35, [0.33, 0.03, 0.31]); // the bird sits here
    /** a timber hall, gable to the lens: posts, door, round shields, gold trim, crossed beams on the ridge */
    const hall = (x: number, z: number, w: number, h: number, roofC: string) => {
      const d = w * 1.7, y1 = h, top = h + w * 0.86;
      add(box, "#a87447", x, h / 2, z + d / 2, [w, h, d]); add(roof, roofC, x, y1, z - 0.7, [w * 0.62, w * 0.86, d + 1.4]); add(roof, "#bb8450", x, y1, z - 0.03, [w * 0.5, w * 0.7, 0.05]);
      for (let k = 0; k <= 6; k++) add(box, k % 6 ? "#8d5e39" : "#6d452a", x - w / 2 + (k * w) / 6, h / 2, z - 0.06, [k % 6 ? 0.1 : 0.34, h, 0.18]);
      add(box, "#e3b144", x, h, z - 0.16, [w * 1.04, 0.2, 0.16]); add(box, "#4d2f20", x, h * 0.36, z - 0.1, [w * 0.25, h * 0.72, 0.16]); for (const s of [-1, 1]) add(box, "#e3b144", x + s * w * 0.14, h * 0.37, z - 0.18, [0.12, h * 0.74, 0.12]); add(box, "#e3b144", x, h * 0.74, z - 0.18, [w * 0.32, 0.13, 0.12]);
      const a = Math.atan2(0.86, 0.62); for (const s of [-1, 1]) add(box, "#e3b144", x + s * w * 0.29, h + w * 0.46, z - 0.78, [w * 1.16, 0.2, 0.2], [0, 0, s * a]);
      for (const s of [-1, 1]) for (const k of [0, 1]) { const sx = x + s * w * (0.25 + 0.16 * k), c = (k + (s > 0 ? 1 : 0)) % 2 ? "#c8443a" : "#3d6fae"; add(cyl, "#d9c08a", sx, h * 0.55, z - 0.14, [w * 0.072, 0.1, w * 0.072], [Math.PI / 2, 0, 0]); add(cyl, c, sx, h * 0.55, z - 0.18, [w * 0.06, 0.12, w * 0.06], [Math.PI / 2, 0, 0]); add(rock, "#e3b144", sx, h * 0.55, z - 0.26, [w * 0.018, w * 0.018, 0.06]); }
      void top;
    };
    // ---- the yard where the gods sit in judgement: a stone step, three high seats, banners, the great hall with golden shields ----
    const G = SET.yard;
    hall(G, 12, 14, 6.2, "#d2a23a"); hall(G - 17, 19, 8, 4, "#b5553a"); hall(G + 17, 18, 8, 4, "#8d6a3c");
    add(cyl, "#b9b6b2", G, 0.12, 3.6, [3.6, 0.24, 1.9]); add(cyl, "#cfccc4", G, 0.34, 3.8, [3.1, 0.24, 1.6]);
    for (const [dx, h, c] of [[-1.15, 2.9, "#3d6fae"], [0, 3.3, "#c8443a"], [1.15, 2.9, "#5f9a4a"]] as [number, number, string][]) { add(box, "#8a5a36", G + dx, h / 2 + 0.3, 4.4, [0.95, h, 0.2]); add(box, c, G + dx, h / 2 + 0.35, 4.27, [0.62, h * 0.72, 0.08]); add(roof, "#e3b144", G + dx, h + 0.3, 4.28, [0.55, 0.42, 0.24]); }
    for (const s of [-1, 1]) { add(cyl, "#6d452a", G + s * 3.1, 2.6, 4.6, [0.09, 5.2, 0.09]); add(box, s > 0 ? "#c8443a" : "#3d6fae", G + s * 2.72, 3.9, 4.6, [0.72, 1.9, 0.05]); add(rock, "#e3b144", G + s * 3.1, 5.3, 4.6, [0.17, 0.17, 0.17]); }
    // ---- the dwarves' cave ----
    const cave = (cx: number, seed: string[], crystal: string) => {
      for (let i = 0; i < 90; i++) { const a = (i / 89) * Math.PI, ring = i % 3, R0 = 6.4 + ring * 1.3; add(rock, seed[i % seed.length], cx - R0 * Math.cos(a), Math.max(0.2, R0 * 1.15 * Math.sin(a)), 7.2 - ring * 1.9 + r(), [1.5 + 0.9 * r(), 1.4 + r(), 1.4], [r() * 3, r() * 3, 0]); }
      for (let i = 0; i < 70; i++) add(rock, seed[(i + 1) % seed.length], cx - 7 + 14 * r(), 9 * r(), 9 + 1.4 * r(), [1.6 + r(), 1.5 + r(), 1.2], [r() * 3, r() * 3, 0]);
      for (let i = 0; i < 16; i++) { const h = 0.8 + 1.7 * r(); add(spike, seed[i % seed.length], cx - 5 + 10 * r(), 7.0 - h / 2, 3 + 4 * r(), [0.3 + 0.2 * r(), h, 0.3], [Math.PI, 0, 0]); }
      for (let i = 0; i < 26; i++) { const s = r() > 0.5 ? 1 : -1, x = cx + s * (2.6 + 2.6 * r()), h = 0.35 + 0.8 * r(); add(spike, crystal, x, h * 0.42, 4.2 + 3.4 * r(), [0.12 + 0.08 * r(), h, 0.12], [0.3 * (r() - 0.5), 0, 0.7 * (r() - 0.5)]); }
      for (let i = 0; i < 60; i++) { const x = cx + (i % 2 ? 1 : -1) * (2.1 + 1.5 * r()), z = 3.3 + 1.8 * r(); add(rock, i % 3 ? "#e6b23c" : "#f5d25c", x, 0.06 + 0.32 * r() * (1 - Math.abs(Math.abs(x - cx) - 2.9)), z, [0.12, 0.09, 0.12], [r() * 3, 0, 0]); }
    };
    cave(SET.forge, ["#6b5870", "#5b4a64", "#7a6478"], "#56c7dd");
    for (const q of FIRES) if (q.hearth) {
      const k = q.s; add(box, "#5c5560", q.x, 0.36, q.z + 0.25 * k, [1.25 * k, 0.72, 0.95 * k]); for (let i = 0; i < 9; i++) add(rock, i % 2 ? "#7a717c" : "#6a616e", q.x - 0.58 * k + (i * 1.16 * k) / 8, 0.76, q.z - 0.2 * k, [0.12 * k, 0.12, 0.12], [i, i * 2, 0]);
      add(rock, "#2c2028", q.x, 0.74, q.z + 0.1, [0.5 * k, 0.1, 0.3 * k]); add(roof, "#4d4552", q.x, 2.9, q.z - 0.1, [0.95 * k, 0.9, 1.1 * k]); add(box, "#443c4a", q.x, 5.2, q.z + 0.5, [0.6 * k, 3.8, 0.6]);
    }
    const anvil = (x: number, z: number) => { add(cyl, "#6d452a", x, 0.22, z, [0.24, 0.44, 0.24]); add(box, "#4b505c", x, 0.55, z, [0.26, 0.24, 0.22]); add(box, "#666d7a", x, 0.74, z, [0.62, 0.15, 0.3]); add(spike, "#666d7a", x + 0.42, 0.74, z, [0.09, 0.34, 0.12], [0, 0, Math.PI / 2]); };
    anvil(SET.forge + 0.05, 0.75);
    // ---- the root of a mountain: thick stone roots run down into the grass ----
    const M = SET.root;
    for (const [x, z, k] of [[1.5, 11, 34], [-14, 24, 30], [17, 26, 38]]) { add(spike, "#6f7fae", M + x, k * 0.46, z + k * 0.24, [k * 0.42, k, k * 0.4], [0, 0.4, 0]); add(spike, "#eef3fb", M + x, k * 0.83, z + k * 0.24 - 0.2, [k * 0.135, k * 0.29, k * 0.13], [0, 0.4, 0]); }
    ([[[0.15, 0.1, 0.75], [0.35, 1.3, 1.1], [1.2, 3.0, 2.2], [1.6, 5.4, 4]], [[2.3, 0.0, 0.6], [2.0, 1.4, 1.4], [1.9, 3.4, 2.8], [1.6, 5.4, 4]], [[-2.6, 0.0, 2.2], [-1.5, 1.6, 2.6], [0.0, 3.6, 3.4], [1.4, 5.4, 4]], [[4.4, 0, 1.8], [3.4, 1.8, 2.6], [2.4, 3.8, 3.4], [1.6, 5.4, 4]]] as V3[][]).forEach((p, j) => { for (let i = 0; i < 3; i++) for (let k = 0; k < 9; k++) { const u = k / 9, q = p[i].map((v, n) => v + (p[i + 1][n] - v) * u), s = 0.36 + 0.13 * (i + u); add(rock, (j + k) % 2 ? "#8492bd" : "#7785b2", M + q[0], q[1], q[2] + 0.2, [s, s * 1.05, s * 0.8], [k * 0.7, k, j]); } });
    for (let i = 0; i < 40; i++) { const x = M - 12 + 24 * r(), z = 2.4 + 9 * r(), s = 0.12 + 0.5 * r() ** 2; add(rock, i % 2 ? "#8492bd" : "#96a2c6", x, s * 0.3, z, [s * 1.3, s * 0.9, s], [r() * 3, r() * 3, 0]); }
    // ---- the island: a flat rock with moss in a wide lake, bare trees, standing stones, mountains on the far shore ----
    const W = SET.isle;
    add(cyl, "#55608a", W, -0.3, 3.2, [9.6, 0.56, 7.0]); add(cyl, "#8795b4", W, -0.08, 3.2, [9.2, 0.16, 6.6]);
    for (let i = 0; i < 64; i++) { const a = (i / 64) * 6.283, s = 0.35 + 0.5 * r(); if (Math.sin(a) < -0.35 && Math.abs(Math.cos(a)) < 0.75) continue; add(rock, i % 2 ? "#6a76a0" : "#7b87ae", W + 9.3 * Math.cos(a), s * 0.2, 3.2 + 6.7 * Math.sin(a), [s * 1.3, s, s], [r() * 3, r() * 3, 0]); }
    for (let i = 0; i < 60; i++) { const a = r() * 6.283, q = 2.2 + 5.6 * r(), x = W + 1.35 * q * Math.cos(a), z = 4.6 + 0.6 * q * Math.sin(a); if (z < 1.6) continue; add(rock, "#7c9a86", x, 0.02, z, [0.5 + 0.7 * r(), 0.05, 0.3 + 0.3 * r()]); add(cone, "#8fae96", x, 0.13, z, [0.035, 0.3, 0.035], [0, 0, 0.5 * (r() - 0.5)]); }
    for (const [x, z, k] of [[-6.4, 6.6, 3.4], [-4.4, 8.2, 4.4], [5.0, 8.0, 4.0], [6.9, 6.0, 3.0]]) add(box, "#76829f", W + x, k / 2, z, [0.95, k, 0.7], [0, 0.3 * x, 0.03 * x]);
    const bare = (x: number, z: number, k: number, d: number) => { add(cyl, "#4a4258", W + x, k * 0.5, z, [k * 0.035, k, k * 0.035], [0, 0, 0.1 * d]); for (let i = 0; i < 6; i++) { const y = k * (0.42 + 0.1 * i), s = i % 2 ? 1 : -1, l = k * (0.34 - 0.035 * i); add(cyl, "#4a4258", W + x + s * l * 0.4, y + l * 0.3, z, [k * 0.014, l, k * 0.014], [0, 0, s * 0.95]); } };
    bare(-7.6, 5.2, 4.6, 1); bare(-2.8, 8.8, 5.4, -1); bare(3.4, 9.0, 5.0, 1); bare(8.0, 5.0, 4.4, -1);
    for (let i = 0; i < 34; i++) { const x = W - 150 + i * 9 + 6 * r(), k = 26 + 34 * r(), z = 120 + 50 * r(); add(spike, i % 2 ? "#6d7cae" : "#7d8cbc", x, k * 0.44, z, [k * 0.62, k, k * 0.5], [0, r() * 3, 0]); add(spike, "#dfe8f6", x, k * 0.8, z - 0.3, [k * 0.15, k * 0.26, k * 0.13], [0, r() * 3, 0]); }
    for (let i = 0; i < 16; i++) { const k = 1.5 + 4 * r(), x = W - 78 + i * 10 + 4 * r(); add(rock, i % 2 ? "#5a6890" : "#65739a", x, k * 0.15, 34 + 50 * r(), [k * 1.2, k, k * 0.8], [r(), r() * 3, 0]); }
    // ---- the pond: a small wooden landing stage and reeds ----
    const P = SET.pond; for (let i = 0; i < 9; i++) add(box, i % 2 ? "#a8743f" : "#94643a", P + 0.62 + i * 0.32, -0.02, 0.7, [0.29, 0.1, 2.2]); for (const x of [0.7, 3.2]) for (const z of [-0.3, 1.7]) add(cyl, "#6d452a", P + x, -0.2, z, [0.09, 0.9, 0.09]);
    for (let i = 0; i < 46; i++) { const x = P - 6 + 12 * r(), z = 3 + 3 * r(), k = 0.7 + 0.9 * r(); add(cone, i % 2 ? "#5d9444" : "#6fa552", x, k / 2 - 0.06, z, [0.05, k, 0.05], [0, 0, 0.3 * (r() - 0.5)]); if (i % 5 === 0) add(cyl, "#7a4d2c", x, k * 0.95, z, [0.05, 0.24, 0.05]); }
    for (let i = 0; i < 7; i++) add(cyl, "#6fa552", P - 3 + 6 * r(), -0.02, 1.8 + 2 * r(), [0.3, 0.03, 0.24]);
    for (const [c, list] of parts) { const g = mergeGeometries(list)!; const m = new THREE.Mesh(g, col(c)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; R.add(m); for (const k of list) k.dispose(); }
  }

  update(f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene, height: number) {
    const t = f / FPS, c = camAt(t), name = lightAt(t), Lt = LIGHTS[name], K = LOOK[name], fl = flashAt(t), cave = name === "forge";
    const w = (p: V3) => new THREE.Vector3(-p[0], p[1], p[2]), look = w(c.look);
    cam.position.copy(w(c.pos)); cam.up.set(0, 1, 0); cam.lookAt(look); cam.rotateZ(c.roll); cam.fov = c.fov; cam.near = 0.2; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); cam.layers.enable(NOINK);
    // ---- light, sky, fog ----
    const az = THREE.MathUtils.degToRad(Lt.az), el = THREE.MathUtils.degToRad(Lt.el), dir = new THREE.Vector3(-Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    this.sun.position.copy(look).addScaledVector(dir, 120); this.sun.target.position.copy(look); this.sun.intensity = Lt.sunI; this.sun.color.set(Lt.sunCol);
    const s = this.sun.shadow.camera, q = 26; s.left = s.bottom = -q; s.right = s.top = q; s.near = 10; s.far = 260; s.updateProjectionMatrix(); this.sun.shadow.bias = Lt.bias; this.sun.shadow.normalBias = 0.04;
    const up = (v: V3, k: number, a: number): V3 => [v[0] * (1 + k * fl) + a * fl, v[1] * (1 + k * fl) + a * fl, v[2] * (1 + k * fl) + a * fl];
    TONE.uLitCol.value.set(...up(Lt.lit, 0.6, 0.1)); TONE.uShadeCol.value.set(...up(Lt.shade, 1.0, 0.05)); TONE.uShadeLift.value.set(...Lt.lift); TONE.uLambert.value = Lt.lambert; TONE.uSideK.value = Lt.sideK; TONE.uTerm.value = Lt.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...Lt.charTint);
    const su = this.skyMat.uniforms; K.sky.c.forEach((h, i) => untone(h, su["c" + i].value)); const e = K.sky.e.map((d) => THREE.MathUtils.degToRad(d)); su.e.value.set(e[1], e[2], e[3], e[4]); su.fl.value = fl;
    this.sky.position.copy(cam.position); untone(Lt.fog, this.fog.color); this.fog.near = Lt.fogNear; this.fog.far = Lt.fogFar; scene.fog = this.fog; scene.background = null;
    this.sunDisc.visible = name === "golden"; this.sunDisc.position.set(cam.position.x + 60, 78, 520); this.sunDisc.scale.setScalar(0.9);
    this.clouds.forEach((m, i) => { m.visible = !cave; m.position.set(-(-330 + i * 82 + c.pos[0] + t * 3), 125 + (i % 3) * 52, 380 + (i % 2) * 60); (m.material as THREE.MeshBasicMaterial).map = this.maps[name][i % 4]; (m.material as THREE.MeshBasicMaterial).color.setScalar(1.05 + 0.6 * fl); });
    // ---- sea: white crests travel towards the lens ----
    const mt = (this.crest.material as THREE.MeshBasicMaterial).map!; mt.offset.set(0.012 * t, -0.03 * t); this.seaMat.color.set(cave ? "#4a2238" : name === "storm" ? "#3f77a8" : name === "golden" ? "#7a7fb0" : "#4f8fc4").multiplyScalar(1 + 0.7 * fl); this.sea.visible = c.look[0] < SET.isle + 100; this.crest.visible = this.sea.visible && !cave;
    // ---- cards ----
    const cards: Card[] = [];
    if (cave) FIRES.forEach((q, i) => {
      if (Math.abs(q.x - c.look[0]) > 9) return;
      const p = fireAt(t + i * 1.7), x = q.x, z = q.z;
      cards.push({ mode: "add", x, y: q.y + 0.35, z: z - 0.05, size: 5.2, units: 640, ox: 320, oy: 320, order: 2, max: 128, draw: () => glow(0, 0, 318, "255,130,50", 0.42 * p + 0.04 * Math.sin(t * 17 + i)) },
        { mode: "hard", x, y: q.y - 0.05, z: z - 0.02, size: 2.5 * q.s, units: 250, ox: 125, oy: 235, draw: () => { for (const [k0, colr] of [[1, "#ff7a2a"], [0.68, "#ffb53a"], [0.38, "#fff0a8"]] as const) { const k = k0 * p, n = (j: number) => Math.sin(t * (11 + 3 * j) + j * 2 + i * 4) * 9 * p; shape([[-48 * k, 0], [-54 * k, -34 * k], [-32 * k + n(1) * k, -80 * k], [-18 * k, -58 * k], [n(2) * k, -138 * k + n(3)], [20 * k, -64 * k], [38 * k + n(4) * k, -94 * k], [54 * k, -34 * k], [48 * k, 0]], colr, { w: k0 === 1 ? 5 : 0, sh: 0 }); } } });
      for (let j = 0; j < 3; j++) { const u = (t * (0.5 + 0.05 * j) + j / 3) % 1; cards.push({ mode: "add", x: x + 0.5 * Math.sin(j * 7 + u * 4), y: q.y + 0.4 + 1.8 * u, z: z - 0.1, size: 0.14, units: 20, ox: 10, oy: 10, order: 2, max: 128, draw: () => glow(0, 0, 9, "255,190,90", (1 - u) * p) }); }
    });
    for (const a of castAt(t)) {
      const E = BIBLE[a.who], k = SU * (a.scale ?? E.size), units = 900, sh = a.shadow ?? 1, lying = Math.abs(a.p.spin) > 1, gy = Math.max(0, a.floor ?? 0);
      if (sh > 0.05) cards.push({ mode: "soft", x: a.x + (lying ? Math.sign(a.p.spin) * (a.flip ? -1 : 1) * 165 * k : 0), y: gy + 0.03, z: a.z - 0.05, size: (lying ? 420 : 210) * k, units: 200, ox: 100, oy: 100, flat: true, order: 0.5, max: 256, opacity: 0.55 * sh, draw: () => { const g = ctx(); g.save(); g.scale(1, 0.42); glow(0, 0, 98, "44,16,30", 1); g.restore(); } });
      cards.push({ mode: "lit", x: a.x, y: a.y, z: a.z, size: units * k, units, ox: 450, oy: lying ? 450 : 690, flip: a.flip, light: cardLight(a, t), lit: a.flip ? -1 : 1, draw: () => drawWho(E.look, PROPS, a.p) });
    }
    const air = cardLight({ x: c.look[0] }, t);
    for (const k of thingsAt(t)) cards.push(k.mode === "lit" ? { ...k, light: air } : k);
    for (const b of burstsAt(t)) for (const k of burstCard(b)) cards.push(k.mode === "lit" ? { ...k, light: air } : k);
    this.stage.show(cards, c, height);
    return look;
  }
}
