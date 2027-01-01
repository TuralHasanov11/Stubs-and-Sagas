// The places of the Athena short: the marble terrace of Olympus above the clouds, the dark land of Cronus, the sea, and the
// inside of Zeus's stomach. All sets stand far apart on one ground (see SET in stage.ts).
// Characters and effects are flat cards drawn fresh every frame by the shared cast rig.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { ctex, rep, stoneHD, cloudHD, waterNear } from "./paint";
import { LIGHTS, LOOK, LightName } from "./lights";
import { TONE, CHAR, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { FPS, SET, FIRES, camAt, castAt, thingsAt, burstsAt, cardLight, lightAt, flashAt, fireAt, sunShot, checkContacts, V3 } from "./stage";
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
    const R = this.root, r = rng(23);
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
    this.sunDisc = disc("athSun", "255,236,190", "255,190,110", "255,150,80", 460, [2.0, 1.5, 1.0]);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); R.add(this.sun, this.sun.target, this.hemi);
    for (const L of ["golden", "day", "storm", "forge"] as LightName[]) this.maps[L] = [0, 1, 2, 3].map((k) => cloudHD(k, LOOK[L].cloud));
    for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false })); const w = 170 + (i % 3) * 60; m.scale.set(w, w / 2, 1); m.rotation.y = Math.PI; m.layers.set(NOINK); this.clouds.push(m); R.add(m); }

    // ---- floors: marble on Olympus, a sea of cloud round it, ash in the land of Cronus, red flesh in the stomach, water ----
    const flat = (w: number, d: number, x: number, y: number, z: number, m: THREE.Material) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); o.rotation.x = -Math.PI / 2; o.position.set(-x, y, z); o.receiveShadow = true; R.add(o); return o; };
    const G = SET.hall, P = SET.past, B = SET.belly, W = SET.sea;
    flat(320, 700, G, -2.2, 180, col("#dfe7f4", false));
    flat(74, 46, G + 12, 0, 3, col("#ffffff", false, () => rep(stoneHD("athMarble", ["#efe9dd", "#e6dfd1", "#f4efe5", "#ddd6ca"], "#b9ad9c"), 12, 8)));
    flat(190, 700, P, 0, 180, col("#a08c8f", false));
    flat(80, 80, B, 0, 20, col("#a8707e", false));
    this.seaMat = new THREE.MeshBasicMaterial({ color: "#2f5f86" });
    this.sea = flat(420, 700, W, -0.06, 180, this.seaMat);
    const crest = flat(420, 700, W, -0.05, 180, new THREE.MeshBasicMaterial({ map: rep(waterNear(), 60, 100), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.55, color: "#9fc4e6" })); crest.receiveShadow = false; this.crest = crest;

    // static scenery is merged per colour, so hundreds of stones cost one draw call
    const parts = new Map<string, THREE.BufferGeometry[]>(), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
    const add = (g: THREE.BufferGeometry, c: string, x: number, y: number, z: number, s: V3 = [1, 1, 1], rot: V3 = [0, 0, 0]) => {
      const k = g.index ? g.toNonIndexed() : g.clone(); for (const a of Object.keys(k.attributes)) if (a !== "position" && a !== "normal") k.deleteAttribute(a);
      k.applyMatrix4(M4.compose(new THREE.Vector3(-x, y, z), Q.setFromEuler(E.set(...rot)), new THREE.Vector3(...s))); const l = parts.get(c); if (l) l.push(k); else parts.set(c, [k]);
    };
    const rock = new THREE.DodecahedronGeometry(1, 0), cone = new THREE.ConeGeometry(1, 1, 7), box = new THREE.BoxGeometry(1, 1, 1), cyl = new THREE.CylinderGeometry(1, 1, 1, 14), hill = new THREE.SphereGeometry(1, 18, 9), spike = new THREE.ConeGeometry(1, 1, 5);
    const roof = new THREE.BufferGeometry(); // a gable, ridge along Z, 2 wide, 1 high, 1 deep
    roof.setAttribute("position", new THREE.Float32BufferAttribute([-1, 0, 0, 0, 1, 0, 0, 1, 1, -1, 0, 0, 0, 1, 1, -1, 0, 1, 1, 0, 0, 0, 1, 1, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 1, -1, 0, 0, 1, 0, 0, 0, 1, 0, -1, 0, 1, 0, 1, 1, 1, 0, 1].map((v, i) => (i % 3 === 0 ? -v : v)), 3)); roof.computeVertexNormals();

    // ---- Olympus ----
    const MAR = "#f3ede2", MAR2 = "#ddd4c6", GOLD = "#e8b83c", PUR = "#7b4aa6";
    const column = (x: number, z: number, h: number, k = 0.42) => {
      add(box, MAR2, x, 0.14, z, [k * 3, 0.28, k * 3]); add(cyl, MAR, x, h / 2, z, [k, h - 0.5, k]);
      for (let i = 0; i < 5; i++) { const a = -0.95 + i * 0.475; add(box, MAR2, x + k * 0.96 * Math.sin(a), h / 2, z - k * 0.96 * Math.cos(a), [0.05, h - 0.9, 0.05]); }
      add(cyl, GOLD, x, h - 0.5, z, [k * 1.12, 0.12, k * 1.12]); add(box, MAR, x, h - 0.16, z, [k * 3, 0.32, k * 3]);
    };
    const temple = (x: number, z: number, w: number, h: number) => {
      for (let i = 0; i < 3; i++) add(box, i % 2 ? MAR2 : MAR, x, 0.16 + 0.32 * i, z + 4, [w + 2.4 - 0.8 * i, 0.32, 10 - 0.7 * i]);
      for (let i = 0; i < 6; i++) column(x - w / 2 + 0.5 + (i * (w - 1)) / 5, z, h, 0.46);
      add(box, "#8a7fa6", x, h / 2, z + 3.2, [w - 1, h, 0.3]); add(box, "#54406e", x, h * 0.36, z + 3, [w * 0.2, h * 0.72, 0.2]); add(box, GOLD, x, h * 0.74, z + 2.95, [w * 0.24, 0.18, 0.2]);
      add(box, MAR, x, h + 0.35, z + 2, [w + 0.8, 0.7, 6]); add(box, GOLD, x, h + 0.74, z + 1.9, [w + 1.1, 0.14, 6.3]);
      add(roof, "#c9694a", x, h + 0.8, z - 1.2, [w / 2 + 0.9, 2.7, 6.6]); add(roof, MAR, x, h + 0.8, z - 1.3, [w / 2 + 0.55, 2.4, 0.2]); add(cyl, GOLD, x, h + 1.7, z - 1.45, [0.6, 0.16, 0.6], [Math.PI / 2, 0, 0]);
      for (const s of [-1, 0, 1]) add(rock, GOLD, x + s * (w / 2 + 0.7), h + (s ? 1.0 : 3.6), z - 1.1, [0.28, 0.42, 0.28]);
    };
    temple(G, 14, 13, 6.6); temple(G + 31, 17, 10, 5.4); temple(G - 20, 19, 9, 4.8);
    for (const x of [-7.5, 8.2, 14.4, 20.0, 32.5]) { column(G + x, 7.4, 5.6); }
    add(box, MAR, G + 17.2, 5.8, 7.4, [7.4, 0.5, 1.3]); add(box, GOLD, G + 17.2, 6.1, 7.4, [7.6, 0.14, 1.4]);
    const cypress = (x: number, z: number, h: number) => { add(cyl, "#c9694a", x, 0.3, z, [0.4, 0.6, 0.4]); add(hill, "#4f7f4c", x, 0.5 + h * 0.45, z, [0.5, h * 0.5, 0.5]); add(hill, "#447044", x + 0.12, 0.4 + h * 0.32, z - 0.1, [0.52, h * 0.32, 0.5]); };
    for (const [x, z, h] of [[-4.3, 9.5, 3.4], [4.6, 9.7, 3.6], [-10.4, 8.6, 3.0], [11.3, 8.8, 3.2], [22.6, 10, 3.4], [29.4, 9.6, 3.6], [36, 9, 3.2]]) cypress(G + x, z, h);
    const brazier = (x: number, z: number) => { add(cyl, GOLD, x, 0.55, z, [0.07, 1.1, 0.07]); add(cone, GOLD, x, 1.18, z, [0.4, 0.5, 0.4], [Math.PI, 0, 0]); add(box, MAR2, x, 0.08, z, [0.7, 0.16, 0.7]); };
    for (const q of FIRES) if (!q.hearth) brazier(q.x, q.z);
    // the throne of Zeus: marble, gold lions' feet, a purple back with a sun of gold rays
    const TH = SET.throne;
    add(cyl, MAR2, TH, 0.06, 1.6, [2.1, 0.12, 1.5]);
    add(box, MAR, TH, 0.3, 1.0, [1.5, 0.52, 1.0]); add(box, PUR, TH, 0.6, 0.98, [1.3, 0.1, 0.96]); add(box, MAR, TH, 1.75, 1.6, [1.66, 3.2, 0.26]); add(box, PUR, TH, 1.75, 1.45, [1.2, 2.4, 0.08]);
    for (const s of [-1, 1]) { add(box, GOLD, TH + s * 0.82, 0.92, 1.05, [0.2, 0.16, 1.1]); add(box, MAR, TH + s * 0.82, 0.6, 0.62, [0.18, 0.6, 0.18]); add(rock, GOLD, TH + s * 0.82, 1.05, 0.5, [0.17, 0.17, 0.17]); add(box, GOLD, TH + s * 0.86, 1.8, 1.5, [0.1, 3.4, 0.16]); add(rock, GOLD, TH + s * 0.86, 3.6, 1.55, [0.18, 0.22, 0.18]); }
    for (let i = 0; i < 9; i++) { const a = (i / 8) * Math.PI; add(box, GOLD, TH + 0.72 * Math.cos(a), 3.35 + 0.72 * Math.sin(a), 1.6, [0.62, 0.1, 0.1], [0, 0, -a]); } add(cyl, GOLD, TH, 3.35, 1.56, [0.45, 0.14, 0.45], [Math.PI / 2, 0, 0]);
    // the sea of clouds and far snowy peaks
    for (let i = 0; i < 230; i++) { const x = G - 110 + 220 * r(), z = 30 + 90 * r() ** 1.3, s = 3 + 6 * r(); add(hill, i % 3 ? "#f4f6fb" : "#dde5f4", x, -2.6 + 0.6 * r(), z, [s * 1.5, s * 0.62, s]); }
    for (let i = 0; i < 40; i++) { const s = i % 2 ? 1 : -1, x = G + 12 + s * (40 + 24 * r()), z = -4 + 32 * r(), k = 2 + 3 * r(); add(hill, i % 3 ? "#f4f6fb" : "#dde5f4", x, -1.6, z, [k * 1.5, k * 0.7, k]); }
    for (let i = 0; i < 24; i++) { const x = G - 118 + i * 10 + 6 * r(), h = 20 + 32 * r(), z = 135 + 40 * r(), a = r() * 3; add(cone, i % 2 ? "#7d8fc4" : "#8c9ccc", x, h * 0.4, z, [h * 0.6, h, h * 0.5], [0, a, 0]); add(cone, "#f6f8fd", x, h * 0.77, z, [h * 0.172, h * 0.285, h * 0.145], [0, a, 0]); }

    // ---- the land of Cronus: ash, broken black pillars, a throne of raw stone, smoking mountains ----
    for (let i = 0; i < 90; i++) { const x = P - 26 + 52 * r(), z = 2.8 + 20 * r(), s = 0.1 + 0.5 * r() ** 2; add(rock, i % 2 ? "#6d5a70" : "#82707f", x, s * 0.3, z, [s * 1.3, s * 0.9, s], [r() * 3, r() * 3, 0]); }
    for (const [x, z, h, t] of [[-4.6, 7.6, 4.6, 0.06], [-7.6, 9.4, 6.2, -0.05], [4.8, 7.8, 3.4, -0.1], [7.8, 9.2, 6.6, 0.04], [-11, 12, 5, 0.1], [11.5, 12, 4.4, -0.08]]) { add(cyl, "#57475f", P + x, h / 2, z, [0.62, h, 0.62], [0, 0, t]); add(rock, "#6d5a70", P + x - t * h * 0.5, h, z, [0.72, 0.4, 0.72], [1, 2, 0]); add(box, "#4a3b52", P + x, 0.2, z, [1.7, 0.4, 1.7]); }
    add(box, "#57475f", P, 0.5, 5.0, [3.2, 1.0, 1.8]); add(box, "#6d5a70", P, 2.6, 5.8, [3.4, 5.2, 0.6]); for (const s of [-1, 1]) { add(box, "#4a3b52", P + s * 1.6, 1.1, 5.0, [0.5, 1.9, 2.0]); add(spike, "#4a3b52", P + s * 1.4, 5.9, 5.8, [0.5, 1.8, 0.5]); } add(spike, "#57475f", P, 6.1, 5.8, [0.6, 2.2, 0.5]);
    for (let i = 0; i < 26; i++) { const x = P - 92 + i * 7.3 + 5 * r(), h = 20 + 34 * r(), z = 90 + 50 * r(); add(cone, i % 2 ? "#6a5484" : "#7a6290", x, h * 0.44, z, [h * 0.55, h, h * 0.5], [0, r() * 3, 0]); }

    // ---- inside the stomach: soft red walls with ribs, a puddle, a few things he swallowed, and the small forge ----
    const flesh = ["#c2586c", "#a8455a", "#d06c7c"];
    for (let i = 0; i < 130; i++) { const a = (i / 129) * Math.PI, ring = i % 4, R0 = 6.2 + ring * 0.9; add(hill, flesh[i % 3], B - R0 * Math.cos(a), Math.max(0.0, R0 * 1.15 * Math.sin(a)), 8.4 - ring * 2.3 + r(), [1.3 + 0.7 * r(), 1.3 + 0.6 * r(), 1.3]); }
    for (let i = 0; i < 80; i++) add(hill, flesh[(i + 1) % 3], B - 7.5 + 15 * r(), 9 * r(), 9.6 + 1.2 * r(), [1.6 + r(), 1.5 + r(), 1.2]);
    for (let k = 0; k < 3; k++) for (let i = 0; i < 34; i++) { const a = (i / 33) * Math.PI, R0 = 5.5 - 0.2 * k; add(hill, "#e58f92", B - R0 * Math.cos(a), R0 * 1.15 * Math.sin(a), 7.2 - k * 2.2, [0.36, 0.36, 0.3]); }
    for (let i = 0; i < 22; i++) { const x = B + (i % 2 ? 1 : -1) * (2.7 + 2.6 * r()), s = 0.14 + 0.3 * r(); add(hill, flesh[i % 3], x, 0.02, 2.6 + 4 * r(), [s * 1.6, s, s * 1.4]); }
    for (const [x, z, s] of [[-2.3, 3.2, 1.0], [2.9, 5.2, 1.5], [-0.4, 6.2, 1.2]]) { add(cyl, "#d8c84a", B + x, 0.015, z, [s * 1.25, 0.03, s * 0.6]); add(cyl, "#f0e27a", B + x - 0.1, 0.03, z - 0.05, [s * 0.8, 0.03, s * 0.34]); }
    for (const q of FIRES) if (q.hearth) { // three stones and a pot of coals
      for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283; add(rock, i % 2 ? "#7a717c" : "#6a616e", q.x + 0.55 * Math.cos(a), 0.14, q.z + 0.34 * Math.sin(a), [0.2, 0.18, 0.18], [i, i * 2, 0]); } add(rock, "#2c2028", q.x, 0.12, q.z, [0.46, 0.12, 0.28]);
    }
    const AX = SET.anvil; add(cyl, "#6d452a", AX, 0.2, 0.75, [0.24, 0.4, 0.24]); add(box, "#4b505c", AX, 0.5, 0.75, [0.26, 0.24, 0.22]); add(box, "#666d7a", AX, 0.69, 0.75, [0.62, 0.15, 0.3]); add(spike, "#666d7a", AX + 0.42, 0.69, 0.75, [0.09, 0.34, 0.12], [0, 0, Math.PI / 2]);

    // ---- the sea: rocks and far islands ----
    for (let i = 0; i < 30; i++) { const x = W - 150 + i * 10 + 6 * r(), k = 18 + 26 * r(), z = 120 + 50 * r(); add(spike, i % 2 ? "#6d7cae" : "#7d8cbc", x, k * 0.4, z, [k * 0.7, k, k * 0.5], [0, r() * 3, 0]); }
    for (let i = 0; i < 14; i++) { const k = 1.2 + 3 * r(), x = W - 50 + i * 7.4 + 3 * r(); if (Math.abs(x - W) < 4) continue; add(rock, i % 2 ? "#7a7894" : "#8b87a0", x, k * 0.15, 18 + 30 * r(), [k * 1.2, k, k * 0.8], [r(), r() * 3, 0]); }
    for (const [c, list] of parts) { const g = mergeGeometries(list)!; const m = new THREE.Mesh(g, col(c, true)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; R.add(m); for (const k of list) k.dispose(); }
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
    this.sunDisc.visible = name === "golden" && !sunShot(t); this.sunDisc.position.set(cam.position.x + 60, 78, 520); this.sunDisc.scale.setScalar(0.9);
    this.clouds.forEach((m, i) => { m.visible = !cave; m.position.set(-(-330 + i * 82 + c.pos[0] + t * 3), 125 + (i % 3) * 52, 380 + (i % 2) * 60); (m.material as THREE.MeshBasicMaterial).map = this.maps[name][i % 4]; (m.material as THREE.MeshBasicMaterial).color.setScalar(1.05 + 0.6 * fl); });
    // ---- sea: white crests travel towards the lens ----
    const mt = (this.crest.material as THREE.MeshBasicMaterial).map!; mt.offset.set(0.012 * t, -0.03 * t); this.seaMat.color.set(name === "golden" ? "#4f7fb4" : "#4f8fc4").multiplyScalar(1 + 0.7 * fl); this.sea.visible = this.crest.visible = c.look[0] < SET.sea + 100;
    // ---- cards ----
    const cards: Card[] = [];
    FIRES.forEach((q, i) => {
      if (Math.abs(q.x - c.look[0]) > 9) return;
      const p = fireAt(t + i * 1.7), x = q.x, z = q.z, dim = name === "day" ? 0.4 : 1;
      cards.push({ mode: "add", x, y: q.y + 0.35, z: z - 0.05, size: 5.2 * Math.max(0.5, q.s), units: 640, ox: 320, oy: 320, order: 2, max: 128, draw: () => glow(0, 0, 318, "255,130,50", dim * (0.42 * p + 0.04 * Math.sin(t * 17 + i))) },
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
