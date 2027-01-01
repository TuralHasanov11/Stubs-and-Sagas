// The places of the bride short: Thor's room, Freyja's hall, the yard in Asgard, the land of the giants, a cut through the
// earth, Thrym's feast hall and the sea. All sets stand far apart on one ground (see SET in stage.ts).
// Characters and effects are flat cards drawn fresh every frame by the shared cast rig.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { ctex, rep, grassHD, cloudHD, waterNear } from "./paint";
import { LIGHTS, LOOK, LightName } from "./lights";
import { TONE, CHAR, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { FPS, SET, FIRES, DEEP, camAt, castAt, thingsAt, burstsAt, cardLight, lightAt, flashAt, fireAt, checkContacts, V3 } from "./stage";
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
          c = mix(c, c3, smoothstep(e.y, e.z, el)); c = mix(c, c4, smoothstep(e.z, e.w, el)); gl_FragColor = vec4(c * (1.0 + 0.8 * fl) + vec3(0.24, 0.08, 0.03) * fl, 1.0); }`, side: THREE.BackSide, depthWrite: false, fog: false });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat); this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK); R.add(this.sky);
    const disc = (key: string, a: string, b: string, c: string, size: number, tint: [number, number, number]) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: ctex(key, 512, 512, (g) => { const q = g.createRadialGradient(256, 256, 0, 256, 256, 256); q.addColorStop(0, `rgba(${a},1)`); q.addColorStop(0.17, `rgba(${a},1)`); q.addColorStop(0.19, `rgba(${b},.55)`); q.addColorStop(0.5, `rgba(${c},.18)`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(0, 0, 512, 512); }), color: new THREE.Color(...tint), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
      m.rotation.y = Math.PI; m.layers.set(NOINK); m.renderOrder = -0.5; R.add(m); return m;
    };
    this.sunDisc = disc("ragSun", "255,236,190", "255,190,110", "255,150,80", 460, [2.0, 1.5, 1.0]);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); R.add(this.sun, this.sun.target, this.hemi);
    for (const L of ["golden", "day", "storm", "forge"] as LightName[]) this.maps[L] = [0, 1, 2, 3].map((k) => cloudHD(k, LOOK[L].cloud));
    for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false })); const w = 170 + (i % 3) * 60; m.scale.set(w, w / 2, 1); m.rotation.y = Math.PI; m.layers.set(NOINK); this.clouds.push(m); R.add(m); }

    // ---- ground: grass everywhere, trodden earth in the yard, rock in the caves, water at the sea ----
    const flat = (w: number, d: number, x: number, y: number, z: number, m: THREE.Material) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); o.rotation.x = -Math.PI / 2; o.position.set(-x, y, z); o.receiveShadow = true; R.add(o); return o; };
    flat(900, 700, 20, 0, 180, col("#a9b18c", false, () => rep(grassHD(), 210, 160)));
    flat(9, 5.5, SET.yard, 0.01, 1.2, col("#c9b08a", false));
    flat(130, 60, SET.mound + 10, 0.008, 16, col("#a9b9d6", false));
    this.seaMat = new THREE.MeshBasicMaterial({ color: "#2f5f86" });
    this.sea = flat(420, 700, SET.sea - 60, 0.02, 180, this.seaMat);
    const crest = flat(420, 700, SET.sea - 60, 0.03, 180, new THREE.MeshBasicMaterial({ map: rep(waterNear(), 60, 100), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.55, color: "#9fc4e6" })); crest.receiveShadow = false; this.crest = crest;

    // static scenery is merged per colour, so hundreds of stones cost one draw call
    const parts = new Map<string, THREE.BufferGeometry[]>(), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
    const add = (g: THREE.BufferGeometry, c: string, x: number, y: number, z: number, s: V3 = [1, 1, 1], rot: V3 = [0, 0, 0]) => {
      const k = g.index ? g.toNonIndexed() : g.clone(); for (const a of Object.keys(k.attributes)) if (a !== "position" && a !== "normal") k.deleteAttribute(a);
      k.applyMatrix4(M4.compose(new THREE.Vector3(-x, y, z), Q.setFromEuler(E.set(...rot)), new THREE.Vector3(...s))); const l = parts.get(c); if (l) l.push(k); else parts.set(c, [k]);
    };
    const rock = new THREE.DodecahedronGeometry(1, 0), cone = new THREE.ConeGeometry(1, 1, 7), box = new THREE.BoxGeometry(1, 1, 1), cyl = new THREE.CylinderGeometry(1, 1, 1, 14), hill = new THREE.SphereGeometry(1, 18, 9), spike = new THREE.ConeGeometry(1, 1, 5);
    const roof = new THREE.BufferGeometry(); // a steep gable roof, ridge along Z, 2 wide, 1 high, 1 deep
    roof.setAttribute("position", new THREE.Float32BufferAttribute([-1, 0, 0, 0, 1, 0, 0, 1, 1, -1, 0, 0, 0, 1, 1, -1, 0, 1, 1, 0, 0, 0, 1, 1, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 1, -1, 0, 0, 1, 0, 0, 0, 1, 0, -1, 0, 1, 0, 1, 1, 1, 0, 1].map((v, i) => (i % 3 === 0 ? -v : v)), 3)); roof.computeVertexNormals();
    const X0 = SET.bed - 20, X1 = SET.yard + 30, giants = SET.mound + 10;
    // hills, then blue mountains with snow
    for (let i = 0; i < 26; i++) add(hill, i % 2 ? "#7fae58" : "#6f9f52", X0 - 10 + i * 6 + 5 * r(), -1.5, 52 + 38 * r(), [13 + 9 * r(), 5 + 5 * r(), 11]);
    for (let i = 0; i < 24; i++) { const x = X0 - 40 + i * 9 + 6 * r(), h = 30 + 34 * r(), z = 150 + 45 * r(), a = r() * 3; if (x > giants - 50) continue; add(cone, i % 2 ? "#7d8fb8" : "#8c9cc2", x, h * 0.46, z, [h * 0.55, h, h * 0.45], [0, a, 0]); add(cone, "#f2f5fb", x, h * 0.835, z, [h * 0.157, h * 0.285, h * 0.129], [0, a, 0]); }
    const pine = (x: number, z: number, h: number) => { add(cyl, "#6a4630", x, h * 0.1, z, [h * 0.035, h * 0.22, h * 0.035]); for (let k = 0; k < 3; k++) add(cone, k % 2 ? "#3f7050" : "#356348", x, h * (0.34 + 0.24 * k), z, [h * (0.23 - 0.055 * k), h * 0.38, h * (0.23 - 0.055 * k)], [0, k, 0]); };
    for (let i = 0; i < 70; i++) { const x = SET.yard - 34 + 66 * r(), z = 20 + 30 * r(); if (Math.abs(x - SET.yard) < 11 && z < 30) continue; pine(x, z, 4.5 + 5 * r()); }
    for (let i = 0; i < 70; i++) { const x = SET.yard - 24 + 48 * r(), z = 2.6 + 18 * r(), s = 0.08 + 0.34 * r() ** 2; add(rock, i % 2 ? "#9c9ca6" : "#85868f", x, s * 0.3, z, [s * 1.3, s * 0.8, s], [r() * 3, r() * 3, 0]); }
    for (let i = 0; i < 150; i++) { const x = SET.yard - 22 + 44 * r(), z = 1.9 + 15 * r(); add(rock, ["#f4e06a", "#f7f3ea", "#d98ac0"][i % 3], x, 0.13, z, [0.055, 0.05, 0.055]); add(cone, "#5d9444", x, 0.06, z, [0.02, 0.14, 0.02]); }
    // ---- the land of the giants: black teeth of rock, snow, standing stones, a mound for the king ----
    for (let i = 0; i < 26; i++) { const x = giants - 52 + i * 5 + 4 * r(), h = 16 + 30 * r(), z = 60 + 60 * r(); add(spike, i % 2 ? "#7482b4" : "#6573a6", x, h * 0.46, z, [h * 0.3, h, h * 0.3], [0, r() * 3, 0.12 * (r() - 0.5)]); add(spike, "#d5e0f2", x, h * 0.85, z - 0.2, [h * 0.085, h * 0.28, h * 0.085], [0, r() * 3, 0]); }
    for (let i = 0; i < 70; i++) { const x = giants - 42 + 84 * r(), z = 6 + 34 * r(), s = 0.4 + 1.9 * r() ** 2; add(rock, i % 3 ? "#7c88b0" : "#8e9ac0", x, s * 0.3, z, [s * 1.2, s, s], [r() * 3, r() * 3, 0]); if (i % 3 === 0) add(rock, "#dfe8f6", x, s * 1.0, z, [s * 0.8, s * 0.3, s * 0.7], [0, r() * 3, 0]); }
    for (let i = 0; i < 9; i++) { const h = 3 + 2.6 * r(); add(box, i % 2 ? "#8a94b8" : "#7c86ac", SET.mound - 12 + i * 3.4, h / 2, 11 + 3 * r(), [1.1, h, 0.7], [0, 0.3 * (r() - 0.5), 0.12 * (r() - 0.5)]); }
    add(hill, "#94a6c8", SET.mound + 0.8, -0.9, 7.5, [8, 2.6, 4.4]);
    for (let i = 0; i < 90; i++) { const x = giants - 36 + 74 * r(), z = 2 + 10 * r(); add(cone, "#8ea0b8", x, 0.13, z, [0.035, 0.3, 0.035], [0, 0, 0.4 * (r() - 0.5)]); }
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
    // ---- rooms: a plank wall behind, two side walls, open to the lens ----
    type Room = { w: number; h: number; z: number; a: string; b: string; beam: string; trim: string; floor: string; floor2: string };
    const room = (cx: number, o: Room) => {
      const n = Math.round(o.w / 0.85), pw = o.w / n;
      for (let i = 0; i < n; i++) add(box, i % 2 ? o.a : o.b, cx - o.w / 2 + (i + 0.5) * pw, o.h / 2, o.z, [pw * 0.985, o.h, 0.2 + 0.05 * (i % 3)]);
      for (const y of [0.35, 3.35, 6.3]) add(box, o.beam, cx, y, o.z - 0.2, [o.w, 0.32, 0.22]); add(box, o.trim, cx, 3.57, o.z - 0.24, [o.w, 0.09, 0.2]);
      for (const s of [-1, 1]) for (let i = 0; i < 8; i++) add(box, i % 2 ? o.a : o.b, cx + s * o.w / 2, o.h / 2, o.z - 0.6 - i * 1.0, [0.2, o.h, 0.98]);
      add(box, o.beam, cx, 0.005, o.z / 2 - 3, [o.w, 0.03, o.z + 8]);
      const m = Math.round(o.w / 1.1); for (let i = 0; i < m; i++) add(box, i % 2 ? o.floor : o.floor2, cx - o.w / 2 + (i + 0.5) * (o.w / m), 0.0, o.z / 2 - 3, [o.w / m - 0.03, 0.05, o.z + 8]);
      for (let i = 0; i <= Math.round(o.w / 4.6); i++) { const x = cx - o.w / 2 + i * (o.w / Math.round(o.w / 4.6)); add(box, o.beam, x, o.h / 2, o.z - 0.35, [0.42, o.h, 0.42]); add(box, o.trim, x, 3.4, o.z - 0.4, [0.54, 0.2, 0.5]); add(box, o.beam, x, 7.0, o.z - 2.4, [0.34, 0.4, 4.6]); }
    };
    const shield = (x: number, y: number, z: number, s: number, c: string) => { add(cyl, "#d9c08a", x, y, z, [s, 0.1, s], [Math.PI / 2, 0, 0]); add(cyl, c, x, y, z - 0.04, [s * 0.84, 0.12, s * 0.84], [Math.PI / 2, 0, 0]); add(box, "#f1e6cf", x, y, z - 0.09, [s * 1.6, s * 0.24, 0.06]); add(rock, "#e3b144", x, y, z - 0.14, [s * 0.24, s * 0.24, 0.1]); };
    const rug = (x: number, z: number, w: number, d: number, c: string, e: string) => { add(box, e, x, 0.035, z, [w, 0.03, d]); add(box, c, x, 0.05, z, [w * 0.88, 0.03, d * 0.8]); };
    const hanging = (x: number, y: number, z: number, w: number, h: number, c: string, e: string) => { add(box, e, x, y, z, [w, h, 0.06]); add(box, c, x, y, z - 0.03, [w * 0.8, h * 0.88, 0.06]); for (let k = 0; k < 3; k++) { const q = Math.min(0.4, w * 0.24); add(box, e, x, y + (k - 1) * h * 0.26, z - 0.07, [q, q, 0.05], [0, 0, Math.PI / 4]); } };
    // Thor's room: a big bed, shields, an empty stand where the hammer should be
    const H = SET.bed;
    room(H, { w: 16, h: 9, z: 5.2, a: "#b98250", b: "#a87343", beam: "#7a4d2c", trim: "#e3b144", floor: "#c99a66", floor2: "#bd8d5a" });
    shield(H - 2.6, 4.6, 4.9, 0.75, "#c8443a"); shield(H - 0.6, 4.9, 4.9, 0.85, "#3d6fae"); shield(H + 1.5, 4.6, 4.9, 0.75, "#5f9a4a"); hanging(H + 3.4, 2.4, 4.9, 1.2, 2.6, "#3d6fae", "#e3b144"); hanging(H - 4.4, 2.4, 4.9, 1.2, 2.6, "#c8443a", "#e3b144"); rug(H, -0.6, 4.6, 1.8, "#c8443a", "#e3b144");
    add(box, "#7a4d2c", H - 0.15, 0.26, 1.2, [2.9, 0.3, 1.5]); add(box, "#f6efe0", H - 0.15, 0.5, 1.2, [2.7, 0.24, 1.4]); add(box, "#8d5a34", H - 1.62, 0.75, 1.2, [0.16, 1.5, 1.6]); add(box, "#8d5a34", H + 1.32, 0.5, 1.2, [0.16, 1.0, 1.6]); for (const z of [0.42, 1.98]) add(rock, "#e3b144", H - 1.62, 1.6, z, [0.14, 0.14, 0.14]);
    add(box, "#8d5a34", H + 1.95, 0.42, 1.0, [0.62, 0.84, 0.6]); add(box, "#c8443a", H + 1.95, 0.88, 1.0, [0.6, 0.1, 0.56]);
    // Freyja's hall: light wood, green and gold, flowers
    const V = SET.freyja;
    room(V, { w: 18, h: 9, z: 6, a: "#e2c79a", b: "#d8ba88", beam: "#a9764a", trim: "#ffcf45", floor: "#efdcb8", floor2: "#e5cfa6" });
    for (const [x, c] of [[-4.2, "#2f8a80"], [-1.5, "#c65f28"], [1.4, "#2f8a80"], [4.2, "#c65f28"]] as [number, string][]) hanging(V + x, 2.6, 5.7, 1.3, 3.0, c, "#ffcf45"); rug(V, -0.2, 5.2, 2.2, "#2f8a80", "#ffcf45");
    for (const x of [-3.2, 3.1]) { add(cyl, "#b9724a", V + x, 0.4, 3.4, [0.34, 0.8, 0.34]); for (let i = 0; i < 9; i++) { const a = i * 0.7, y = 1.05 + 0.5 * r(); add(cyl, "#5d9444", V + x + 0.25 * Math.cos(a), y * 0.85, 3.4, [0.02, 0.8, 0.02], [0, 0, 0.3 * Math.cos(a)]); add(rock, ["#ffffff", "#ffd45e", "#f08aa8"][i % 3], V + x + 0.4 * Math.cos(a), y + 0.25, 3.35, [0.13, 0.13, 0.1]); } }
    // the cut through the earth: grass, soil, clay, stone, and far below a hollow with the hammer
    const E0 = SET.deep, T0 = DEEP.top, bands: [string, number][] = [["#6f9f52", 0.4], ["#7a5236", 3], ["#94623c", 4], ["#a8794a", 3.2], ["#7d6a78", 4.4], ["#5f5874", 5], ["#4c4866", 5], ["#3c3a58", 12]];
    let y0 = T0; bands.forEach(([c, h], i) => { add(box, c, E0, y0 - h / 2, 4, [22, h, 2]); if (i) for (let k = 0; k < 16; k++) add(rock, i % 2 ? "#b3987a" : "#8f8a9c", E0 - 6 + 12 * r(), y0 - h * r(), 2.98, [0.12 + 0.3 * r(), 0.1 + 0.2 * r(), 0.12], [r(), r(), r()]); if (i > 1) for (let k = 0; k < 9; k++) add(box, c, E0 - 9 + k * 2.2 + r(), y0, 3.0, [1.5, 0.3 + 0.3 * r(), 0.06], [0, 0, 0.1 * (r() - 0.5)]); y0 -= h; });
    for (let k = 0; k < 9; k++) add(cyl, "#c9a27a", E0 - 4 + k * 1.05, T0 - 0.9 - 0.4 * r(), 2.96, [0.035, 1.3 + r(), 0.035], [0, 0, 0.7 * (r() - 0.5)]); // roots
    for (const [bx, by] of [[-1.1, T0 - 8.6], [1.2, T0 - 14.5]] as [number, number][]) { add(cyl, "#f3ead2", E0 + bx, by, 2.95, [0.08, 1.2, 0.08], [0, 0, 1.2]); for (const s of [-1, 1]) for (const q of [-1, 1]) add(rock, "#f3ead2", E0 + bx + s * 0.56, by - s * 0.2 + q * 0.1, 2.93, [0.12, 0.12, 0.1]); }
    add(cyl, "#1a1430", E0, DEEP.y, 2.97, [1.55, 0.06, 1.35], [Math.PI / 2, 0, 0]); for (let i = 0; i < 22; i++) { const a = (i / 22) * 6.283; add(rock, i % 2 ? "#6a6488" : "#575274", E0 + 1.6 * Math.cos(a), DEEP.y + 1.4 * Math.sin(a), 2.94, [0.3, 0.27, 0.2], [i, i, 0]); }
    // ---- Thrym's feast hall: one long room with the treasure, the table and the bench ----
    const F = SET.feast;
    room(F, { w: 64, h: 9, z: 6.4, a: "#7d5a4a", b: "#715043", beam: "#4f3429", trim: "#d9a23a", floor: "#7f6252", floor2: "#745848" });
    for (let i = 0; i < 14; i++) { const x = F - 29 + i * 4.57 + 0.1; if (i % 2) shield(x + 0.2, 4.9, 6.0, 0.95, ["#8e2f58", "#3b5f8a", "#b5632d"][i % 3]); else hanging(x + 0.2, 4.8, 6.05, 1.5, 2.3, ["#8e2f58", "#4a4a8a"][(i / 2) % 2], "#d9a23a"); }
    for (const q of FIRES) { add(box, "#4d2c20", q.x, 1.9, q.z + 0.3, [0.5, 3.8, 0.5]); add(cone, "#3a3440", q.x, q.y - 0.16, q.z, [0.24, 0.42, 0.24], [Math.PI, 0, 0]); add(cyl, "#d9a23a", q.x, q.y + 0.03, q.z, [0.27, 0.08, 0.27]); }
    hanging(F - 2.0, 2.75, 5.85, 5.4, 3.5, "#2f7f86", "#d9a23a");
    add(box, "#a8683a", F, 0.76, -0.1, [5.6, 0.12, 0.9]); add(box, "#7a4529", F, 0.38, -0.32, [5.3, 0.66, 0.1]); for (let i = 0; i < 9; i++) add(box, "#d9a23a", F - 2.4 + i * 0.6, 0.42, -0.39, [0.2, 0.2, 0.04], [0, 0, Math.PI / 4]);
    for (const [x, c] of [[-2.3, "#e6b23c"], [0.42, "#e6b23c"], [2.2, "#c7d0da"], [-1.15, "#c7d0da"]] as [number, string][]) { add(cyl, c, F + x, 0.92, -0.2, [0.07, 0.2, 0.07]); add(cyl, c, F + x, 0.83, -0.2, [0.1, 0.03, 0.1]); }
    for (const x of [-1.8, 0.05, 1.7]) { add(cyl, "#caa46a", F + x, 0.85, -0.3, [0.3, 0.05, 0.2]); for (let i = 0; i < 5; i++) add(rock, i % 2 ? "#c8443a" : "#e7a24a", F + x - 0.16 + 0.08 * i, 0.93, -0.32, [0.075, 0.07, 0.075]); }
    // the treasure
    const J = SET.gold; rug(J, 0.4, 5, 2.4, "#8e2f58", "#d9a23a");
    for (const s of [-1.55, 1.75]) { add(box, "#7a4529", J + s, 0.32, 1.9, [1.2, 0.62, 0.7]); add(box, "#8d5a34", J + s, 1.0, 2.35, [1.2, 0.75, 0.12], [0.35, 0, 0]); for (const q of [-0.5, 0.5]) add(box, "#d9a23a", J + s + q, 0.34, 1.53, [0.1, 0.66, 0.06]); for (let i = 0; i < 34; i++) add(rock, i % 5 === 0 ? ["#e2475a", "#4aa3e0", "#5fc27a"][i % 3] : i % 2 ? "#ffcf45" : "#e6b23c", J + s - 0.5 + r(), 0.66 + 0.28 * r(), 1.65 + 0.5 * r(), [0.1, 0.08, 0.1], [r() * 3, 0, r()]); }
    for (let i = 0; i < 90; i++) { const a = r() * 6.283, q = 1.5 * Math.sqrt(r()); add(rock, i % 7 === 0 ? "#e2475a" : i % 2 ? "#ffcf45" : "#e6b23c", J + 0.1 + q * Math.cos(a), 0.06 + 0.75 * Math.max(0, 1 - q / 1.4), 3.2 + 0.6 * Math.sin(a), [0.12, 0.09, 0.12], [r() * 3, 0, 0]); }
    // the wedding bench under a garland
    const K = SET.bench; rug(K, 0.2, 5.4, 2.4, "#8e2f58", "#d9a23a");
    add(box, "#8d5a34", K + 0.05, 0.34, 1.0, [1.7, 0.14, 0.7]); for (const s of [-0.72, 0.82]) add(box, "#6d452a", K + s, 0.16, 1.0, [0.14, 0.32, 0.6]);
    for (const s of [-1, 1]) { add(cyl, "#6d452a", K + s * 2.5, 1.9, 3.4, [0.09, 3.8, 0.09]); }
    for (let i = 0; i <= 26; i++) { const u = i / 26, x = K - 2.5 + 5 * u, y = 3.75 - 0.75 * Math.sin(Math.PI * u); add(rock, "#5d9444", x, y, 3.4, [0.19, 0.15, 0.15], [i, 0, i]); if (i % 2) add(rock, ["#ffffff", "#f08aa8", "#ffd45e"][i % 3], x, y - 0.03, 3.24, [0.13, 0.13, 0.09]); }
    // ---- the sea ----
    for (let i = 0; i < 16; i++) { const h = 2 + 7 * r(); add(rock, i % 2 ? "#4c5a78" : "#5a6886", SET.sea - 30 + i * 9 + 4 * r(), h * 0.2, 30 + 60 * r(), [h * 0.7, h, h * 0.6], [r(), r() * 3, 0]); }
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
    const mt = (this.crest.material as THREE.MeshBasicMaterial).map!; mt.offset.set(0.012 * t, -0.03 * t); this.seaMat.color.set("#4f8fc4").multiplyScalar(1 + 0.7 * fl); this.sea.visible = this.crest.visible = c.look[0] < SET.sea + 60;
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
