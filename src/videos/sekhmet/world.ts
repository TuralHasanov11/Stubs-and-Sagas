// The Egypt of the Sekhmet short: Ra's temple, the plotters' wall, the desert, seven thousand beer jars, the fields that are
// flooded with red beer, and the festival village. All sets stand far apart on one ground (see SET in stage.ts).
// Characters and effects are flat cards drawn fresh every frame by the shared cast rig.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { ctex, rep, grassHD, cloudHD } from "./paint";
import { LIGHTS, LOOK, LightName } from "./lights";
import { TONE, CHAR, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { FPS, SET, BANK, BOWLS, camAt, castAt, flyingAt, burstsAt, streamsAt, heartsAt, ripplesAt, cowAt, cardLight, lightAt, flashAt, beerLevel, vatRed, checkContacts, V3 } from "./stage";
import { drawWho, ctx, shape, line, ell, glow, P2 } from "../../cast/rig";
import { BIBLE, PROPS, drawCow } from "../../cast/bible";
import { Card, CardStage, burstCard } from "../../cast/cards";
import { SU } from "../../cast/actions";

const lam = new Map<string, THREE.MeshLambertMaterial>();
const col = (c: string, flat = true, map?: () => THREE.Texture) => {
  const k = c + flat + !!map; let m = lam.get(k);
  if (!m) { m = twoTone(new THREE.MeshLambertMaterial({ color: c, flatShading: flat, map: map ? map() : null })); lam.set(k, m); }
  return m;
};
const rng = (seed: number) => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };

const sandTex = () => ctex("sandHD", 1024, 1024, (g, r) => {
  g.fillStyle = "#e6c58c"; g.fillRect(0, 0, 1024, 1024); g.lineCap = "round";
  for (let i = 0; i < 90; i++) { const x = r() * 1024, y = r() * 1024, w = 60 + 190 * r(); for (const dx of [0, -1024]) { g.strokeStyle = r() > 0.5 ? "rgba(196,152,92,.4)" : "rgba(250,226,176,.55)"; g.lineWidth = 3 + 3 * r(); g.beginPath(); g.moveTo(x + dx, y); g.quadraticCurveTo(x + dx + w / 2, y - 16, x + dx + w, y); g.stroke(); } }
  for (let i = 0; i < 260; i++) { g.fillStyle = r() > 0.5 ? "rgba(170,124,74,.45)" : "rgba(255,238,200,.6)"; g.beginPath(); g.arc(r() * 1024, r() * 1024, 2 + 3 * r(), 0, 7); g.fill(); }
});
const beerTex = () => ctex("redBeer", 1024, 1024, (g, r) => {
  g.fillStyle = "#c3202c"; g.fillRect(0, 0, 1024, 1024); g.lineCap = "round";
  for (let i = 0; i < 70; i++) { const x = r() * 1024, y = r() * 1024, w = 80 + 220 * r(), up = r() > 0.45; for (const dx of [0, -1024]) { g.strokeStyle = up ? "rgba(240,92,80,.75)" : "rgba(132,10,30,.6)"; g.lineWidth = 6 + 8 * r(); g.beginPath(); g.moveTo(x + dx, y); g.quadraticCurveTo(x + dx + w / 2, y - 22, x + dx + w, y); g.stroke(); } }
  for (let i = 0; i < 34; i++) { const x = r() * 1024, y = r() * 1024; for (let k = 0; k < 9; k++) { g.fillStyle = "rgba(255,226,206,.92)"; g.beginPath(); g.ellipse(x + 70 * (r() - 0.5), y + 26 * (r() - 0.5), 5 + 11 * r(), 4 + 6 * r(), 0, 0, 7); g.fill(); } }
});

export class World {
  root = new THREE.Group();
  private stage = new CardStage(this.root, NOINK); private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial; private fog = new THREE.Fog("#888", 25, 300);
  private sun = new THREE.DirectionalLight("#fff", 2); private hemi = new THREE.HemisphereLight("#fff", "#888", 0.5);
  private clouds: THREE.Mesh[] = []; private maps: Record<string, THREE.Texture[]> = {}; private sunDisc: THREE.Mesh; private moon: THREE.Mesh;
  private beer: THREE.Mesh; private beerMat: THREE.MeshBasicMaterial; private vat: THREE.Mesh; private vatMat = new THREE.MeshBasicMaterial({ color: "#e9a83a" }); private stars: THREE.Points;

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
    this.sunDisc = disc("ragSun", "255,236,190", "255,190,110", "255,150,80", 460, [2.0, 1.5, 1.0]); this.moon = disc("moonD", "236,242,255", "170,190,255", "120,150,240", 190, [1.1, 1.15, 1.3]);
    const sp: number[] = []; for (let i = 0; i < 420; i++) { const a = (r() - 0.5) * 2.2, e = 0.1 + r() * 1.1; sp.push(-Math.sin(a) * Math.cos(e) * 1000, Math.sin(e) * 1000, Math.cos(a) * Math.cos(e) * 1000); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.Float32BufferAttribute(sp, 3));
    this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: new THREE.Color(1.1, 1.05, 0.9), size: 5.5, sizeAttenuation: true, fog: false, depthWrite: false, map: ctex("starDot", 32, 32, (g) => { g.fillStyle = "#fff"; g.beginPath(); g.arc(16, 16, 13, 0, 7); g.fill(); }), transparent: true })); this.stars.layers.set(NOINK); this.stars.frustumCulled = false; this.stars.renderOrder = -0.6; R.add(this.stars);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); R.add(this.sun, this.sun.target, this.hemi);
    for (const L of ["golden", "night", "day", "rage"] as LightName[]) this.maps[L] = [0, 1, 2, 3].map((k) => cloudHD(k, LOOK[L].cloud));
    for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false })); const w = 170 + (i % 3) * 60; m.scale.set(w, w / 2, 1); m.rotation.y = Math.PI; m.layers.set(NOINK); this.clouds.push(m); R.add(m); }

    // ---- ground: sand everywhere, dark soil and green on the fields ----
    const flat = (w: number, d: number, x: number, y: number, z: number, m: THREE.Material) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); o.rotation.x = -Math.PI / 2; o.position.set(-x, y, z); o.receiveShadow = true; R.add(o); return o; };
    flat(900, 700, 20, 0, 180, col("#ffffff", false, () => rep(sandTex(), 150, 117)));
    flat(90, 60, BANK + 45, 0.012, 14, col("#8a6242", false));
    flat(140, 60, SET.field + 20, 0.008, 76, col("#c6dc92", false, () => rep(grassHD(), 60, 26)));
    this.beerMat = new THREE.MeshBasicMaterial({ map: rep(beerTex(), 12, 10) });
    this.beer = flat(90, 60, BANK + 45, 0, 14, this.beerMat);

    // static scenery is merged per colour, so hundreds of stones cost one draw call
    const parts = new Map<string, THREE.BufferGeometry[]>(), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
    const add = (g: THREE.BufferGeometry, c: string, x: number, y: number, z: number, s: V3 = [1, 1, 1], rot: V3 = [0, 0, 0]) => {
      const k = g.index ? g.toNonIndexed() : g.clone(); for (const a of Object.keys(k.attributes)) if (a !== "position" && a !== "normal") k.deleteAttribute(a);
      k.applyMatrix4(M4.compose(new THREE.Vector3(-x, y, z), Q.setFromEuler(E.set(...rot)), new THREE.Vector3(...s))); const l = parts.get(c); if (l) l.push(k); else parts.set(c, [k]);
    };
    const rock = new THREE.DodecahedronGeometry(1, 0), cone = new THREE.ConeGeometry(1, 1, 6), box = new THREE.BoxGeometry(1, 1, 1), cyl = new THREE.CylinderGeometry(1, 1, 1, 12), drum = new THREE.CylinderGeometry(0.86, 1, 1, 12), cap = new THREE.CylinderGeometry(1, 0.62, 1, 12), pyr = new THREE.ConeGeometry(1, 1, 4), dune = new THREE.SphereGeometry(1, 18, 9);
    // dunes and cliffs on the horizon, all the way round the sets
    for (let i = 0; i < 46; i++) { const x = -330 + i * 15 + 9 * r(), z = 95 + 90 * r(), h = 7 + 13 * r(); add(dune, i % 2 ? "#e2bb7c" : "#d9ad6c", x, -1, z, [28 + 22 * r(), h, 16 + 10 * r()]); }
    for (let i = 0; i < 26; i++) { const x = -330 + i * 27 + 14 * r(), h = 22 + 26 * r(); add(box, i % 2 ? "#c99a68" : "#bd8c60", x, h * 0.42, 215 + 30 * r(), [30 + 18 * r(), h, 20], [0, 0.4 * (r() - 0.5), 0.03]); }
    for (let i = 0; i < 230; i++) { const x = -190 + 400 * r(), z = i % 7 ? 2.4 + 34 * r() ** 1.5 : -2.4 - 1.2 * r(), s = i % 7 ? 0.1 + 0.5 * r() ** 2 : 0.06 + 0.07 * r(); if (x > BANK - 0.5 && x < BANK + 60) continue; add(rock, ["#c39a6a", "#d3ad7c", "#b08a62"][i % 3], x, s * 0.25, z, [s * 1.4, s * 0.8, s], [r() * 3, r() * 3, 0]); }
    const palm = (x: number, z: number, h: number, lean: number) => {
      for (let k = 0; k < 6; k++) { const u = k / 6, bx = x + lean * u * u * h * 0.3; add(drum, k % 2 ? "#9a7046" : "#8a623c", bx, h * (u + 0.083), z, [0.17 - 0.012 * k, h * 0.18, 0.17 - 0.012 * k], [0, 0, lean * u * 0.35]); }
      const tx = x + lean * h * 0.3;
      for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2 + r() * 0.4, dn = 1.62 + 0.42 * (k % 3) * 0.6, l = h * 0.4, dx = Math.cos(a), dz = Math.sin(a), g = new THREE.ConeGeometry(0.34, l, 5); g.scale(1, 1, 0.24); g.translate(0, l / 2, 0); g.rotateX(dn); g.rotateY(Math.PI / 2 - a); add(g, k % 2 ? "#4f8f43" : "#3f7a3c", tx - 0 * dx, h * 0.99, z + 0 * dz); }
      for (let k = 0; k < 4; k++) add(rock, "#a8562c", tx + 0.2 * Math.cos(k * 1.6), h * 0.93, z + 0.2 * Math.sin(k * 1.6), [0.12, 0.14, 0.12]);
    };
    // ---- Ra's temple ----
    const T = SET.temple;
    add(box, "#e3cba0", T, 0.0, 8.2, [26, 0.5, 10.5]); add(box, "#d6ba8b", T, 0.25, 9.0, [24, 0.5, 9.5]);
    for (const x of [-9.6, -6.4, -3.2, 3.2, 6.4, 9.6]) for (const z of [5.4, 10.2]) {
      add(drum, "#ecd8b0", T + x, 3.3, z, [0.72, 5.6, 0.72]); add(cap, "#d8763c", T + x, 6.4, z, [1.16, 0.9, 1.16]); add(box, "#ecd8b0", T + x, 7.0, z, [1.7, 0.4, 1.7]); add(cyl, "#d8b47a", T + x, 0.62, z, [1.0, 0.3, 1.0]);
      for (const [y, c] of [[1.6, "#2f6fa8"], [1.85, "#d8763c"], [5.2, "#35a99c"], [5.45, "#2f6fa8"]] as [number, string][]) add(cyl, c, T + x, y, z, [0.76 - 0.018 * y, 0.17, 0.76 - 0.018 * y]);
    }
    for (const z of [5.4, 10.2]) { add(box, "#e3cba0", T, 7.65, z, [22, 0.9, 1.7]); add(box, "#2f6fa8", T, 7.6, z - 0.88, [22, 0.3, 0.1]); }
    for (const s of [-1, 1]) { add(box, "#dcc294", T + s * 10.5, 5.4, 17, [11, 10.8, 3]); add(box, "#cfb081", T + s * 10.5, 10.9, 17, [11.8, 0.7, 3.6]); add(box, "#e7cfa2", T + s * 4.3, 3.6, 3.9, [0.62, 7.2, 0.62]); add(pyr, "#f1b93f", T + s * 4.3, 7.5, 3.9, [0.52, 0.7, 0.52], [0, Math.PI / 4, 0]); }
    add(box, "#d9a53a", T, 1.25, 3.4, [1.7, 0.36, 1.0]); add(box, "#c8322e", T, 1.48, 3.35, [1.5, 0.14, 0.9]); add(box, "#d9a53a", T, 2.0, 3.95, [1.7, 1.9, 0.26]); add(box, "#b98a2e", T, 0.8, 3.4, [1.9, 0.6, 1.2]);
    // ---- the plotters' wall, with a few houses behind it ----
    const P = SET.plot;
    add(box, "#c08a58", P, 0.82, 1.0, [16, 1.64, 0.45]); add(box, "#d09c68", P, 1.68, 1.0, [16.2, 0.12, 0.56]);
    for (let i = 0; i < 34; i++) add(box, i % 2 ? "#ad7848" : "#cc9762", P - 7 + 14 * r(), 0.15 + 1.3 * r(), 0.77, [0.5 + 0.3 * r(), 0.14, 0.03]);
    const house = (x: number, z: number, w: number, h: number, c: string) => { add(box, c, x, h / 2, z, [w, h, w * 0.9]); add(box, "#e0b988", x, h + 0.08, z, [w + 0.24, 0.2, w * 0.9 + 0.24]); add(box, "#5a3a2c", x + w * 0.18, h * 0.3, z - w * 0.45, [w * 0.24, h * 0.6, 0.08]); add(box, "#6a4632", x - w * 0.24, h * 0.66, z - w * 0.45, [w * 0.16, h * 0.16, 0.08]); };
    for (let i = 0; i < 7; i++) house(P - 13 + i * 4.4, 8 + 6 * r(), 3 + r(), 2.6 + 1.6 * r(), i % 2 ? "#cfa070" : "#c29062");
    palm(P - 3.1, 4.6, 6.0, -0.5); palm(P + 3.6, 5.4, 6.8, 0.4);
    // ---- seven thousand beer jars (7,000 exactly) and the dyeing vat ----
    const V = SET.beer, jar = new THREE.LatheGeometry(([[0.0, -0.4], [0.13, -0.38], [0.24, -0.1], [0.2, 0.14], [0.09, 0.25], [0.13, 0.36]] as P2[]).map(([a, b]) => new THREE.Vector2(a, b)), 6), inst = [0, 1, 2].map((k) => { const m = new THREE.InstancedMesh(jar, col(["#b9683c", "#c9794a", "#a65a34"][k]), k ? 2333 : 2334); m.frustumCulled = false; m.receiveShadow = true; R.add(m); return m; });
    let n = 0; const count = [0, 0, 0];
    for (let row = 0; n < 7000; row++) for (let i = 0; i < 70 && n < 7000; i++, n++) { const step = Math.floor(row / 2.0), k = n % 3; M4.compose(new THREE.Vector3(-(V - 17.4 + i * 0.5 + (row % 2) * 0.25), 0.4 + step * 0.62, 5.2 + row * 0.4), Q.setFromEuler(E.set(0, r() * 6, 0.05 * (r() - 0.5))), new THREE.Vector3(1, 1, 1)); inst[k].setMatrixAt(count[k]++, M4); }
    for (let s = 1; s < 50; s++) add(box, s % 2 ? "#c8a470" : "#d2b07c", V, s * 0.31 - 0.02, 5.2 + s * 0.8 + 0.2 + (50 - s) * 0.4, [36.5, s === 0 ? 0.1 : 0.62, (50 - s) * 0.8]);
    add(cap, "#8f5a38", V + 1.05, 0.55, 0.75, [0.95, 1.1, 0.95]); add(cyl, "#a96c44", V + 1.05, 1.08, 0.75, [0.98, 0.12, 0.98]);
    this.vat = new THREE.Mesh(new THREE.CircleGeometry(0.88, 24), this.vatMat); this.vat.rotation.x = -Math.PI / 2; this.vat.position.set(-(V + 1.05), 1.15, 0.75); R.add(this.vat);
    // ---- desert: lonely rocks and bones of trees ----
    for (let i = 0; i < 26; i++) { const x = SET.desert - 12 + i * 2.6, h = 1.2 + 3.5 * r(); add(rock, i % 2 ? "#b06a44" : "#c07c50", x, h * 0.3, 12 + 18 * r(), [h * 1.2, h, h], [r(), r() * 3, 0]); }
    // ---- the fields: bank, sprouts, palms, the river behind ----
    const Fx = SET.field;
    for (let i = 0; i < 60; i++) add(rock, i % 2 ? "#9a7048" : "#ab7f54", BANK - 0.15 + 0.35 * (r() - 0.5), 0.12, -4 + i * 0.55, [0.42, 0.34 + 0.16 * r(), 0.42], [r(), r() * 3, 0]);
    for (let i = 0; i < 520; i++) { const x = BANK + 1 + (i % 26) * 0.95 + 0.2 * r(), z = 5 + Math.floor(i / 26) * 1.35 + 0.3 * r(); for (let k = 0; k < 3; k++) add(cone, k % 2 ? "#6da044" : "#86b850", x + 0.09 * (k - 1), 0.42, z, [0.045, 0.85 + 0.35 * r(), 0.045], [0, 0, 0.24 * (k - 1)]); }
    for (let i = 0; i < 17; i++) palm(Fx - 26 + i * 4.6 + 2 * r(), 34 + 8 * r(), 7 + 3 * r(), r() - 0.5);
    palm(BANK - 0.75, 2.6, 5.4, -0.55); palm(BANK - 3.2, 6, 6.6, 0.4);
    // ---- the festival village ----
    const Y = SET.party;
    for (let i = 0; i < 9; i++) house(Y - 14 + i * 3.6, 6.5 + 7 * r(), 2.7 + r(), 2.5 + 1.8 * r(), ["#cfa070", "#d8ae7c", "#c29062"][i % 3]);
    palm(Y - 2.9, 4.2, 6.2, 0.4); palm(Y + 3.2, 5.0, 6.8, -0.4);
    for (let i = 0; i < 16; i++) { const x = Y - 4.5 + 9 * r(), z = 1.9 + 1.8 * r(), g = jar.clone(); if (i % 3) add(g, i % 2 ? "#b9683c" : "#a65a34", x, 0.4, z); else add(g, "#c9794a", x, 0.22, z, [1, 1, 1], [0, 0, 1.5]); }
    // ---- where Ra leaves ----
    for (let i = 0; i < 4; i++) house(SET.cow - 13 + i * 8 + 2 * r(), 18 + 6 * r(), 3 + r(), 2.6 + 1.4 * r(), i % 2 ? "#cfa070" : "#c29062");
    palm(SET.cow - 5, 13, 7, 0.5); palm(SET.cow + 5.4, 15, 7.6, -0.4); add(rock, "#b98e60", SET.cow, 0.3, 0.85, [0.85, 0.62, 0.5], [0.2, 0.3, 0]);
    for (const [x, z] of BOWLS) { add(drum, "#8d7050", x, 0.45, z, [0.3, 0.9, 0.3]); add(cap, "#6a4a34", x, 1.0, z, [0.42, 0.26, 0.42]); }
    for (const [c, list] of parts) { const g = mergeGeometries(list)!; const m = new THREE.Mesh(g, col(c)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; R.add(m); for (const k of list) k.dispose(); }
  }

  update(f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene, height: number) {
    const t = f / FPS, c = camAt(t), name = lightAt(t), Lt = LIGHTS[name], K = LOOK[name], fl = flashAt(t), night = name === "night";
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
    this.sunDisc.visible = name === "golden" || name === "rage"; this.sunDisc.position.set(cam.position.x + (name === "rage" ? 12 : 60), name === "rage" ? 96 : 78, 520); this.sunDisc.scale.setScalar(name === "rage" ? 1.35 : 0.9);
    this.moon.visible = this.stars.visible = night; this.moon.position.set(cam.position.x - 78, 205, 560); this.stars.position.copy(cam.position);
    this.clouds.forEach((m, i) => { m.visible = !night || i % 3 === 0; m.position.set(-(-330 + i * 82 + c.pos[0] + t * 3), 125 + (i % 3) * 52, 380 + (i % 2) * 60); (m.material as THREE.MeshBasicMaterial).map = this.maps[name][i % 4]; (m.material as THREE.MeshBasicMaterial).color.setScalar(1.05 + 0.6 * fl); });
    // ---- beer ----
    const lv = beerLevel(t); this.beer.visible = lv > 0.02; this.beer.position.y = lv; const bt = this.beerMat.map!; bt.offset.set(0.02 * t, 0.006 * Math.sin(t)); this.beerMat.color.setScalar(night ? 0.62 : name === "golden" ? 1.1 : 1.35);
    const vr = vatRed(t); this.vatMat.color.set("#f0b040").lerp(new THREE.Color("#d0202c"), vr);
    // ---- cards ----
    const cards: Card[] = [];
    if (name !== "day") BOWLS.forEach(([x, z], i) => {
      cards.push({ mode: "add", x, y: 1.35, z: z + 0.05, size: 4.6, units: 460, ox: 230, oy: 230, order: 2, max: 256, draw: () => glow(0, 0, 228, "255,140,50", (night ? 0.45 : 0.25) + 0.05 * Math.sin(t * 17 + i)) },
        { mode: "add", x, y: 0.03, z: z - 0.4, size: 6, units: 600, ox: 300, oy: 300, flat: true, order: 0.6, max: 256, draw: () => glow(0, 0, 290, "255,140,50", 0.34 + 0.04 * Math.sin(t * 13 + i)) },
        { mode: "hard", x, y: 1.05, z, size: 1.7, units: 200, ox: 100, oy: 190, draw: () => { for (const [k, colr] of [[1, "#ff7a2a"], [0.68, "#ffb53a"], [0.38, "#fff0a8"]] as const) { const n = (j: number) => Math.sin(t * (11 + 3 * j) + j * 2 + i * 4) * 9; shape([[-34 * k, 0], [-42 * k, -34 * k], [-26 * k + n(1) * k, -70 * k], [-14 * k, -58 * k], [n(2) * k, -128 * k + n(3)], [16 * k, -64 * k], [30 * k + n(4) * k, -84 * k], [42 * k, -34 * k], [34 * k, 0]], colr, { w: k === 1 ? 5 : 0, sh: 0 }); } } });
    });
    for (const a of castAt(t)) {
      const E = BIBLE[a.who], k = SU * (a.scale ?? E.size), units = 900, sh = a.shadow ?? 1, lying = Math.abs(a.p.spin) > 1, gy = Math.max(0, a.floor ?? 0);
      if (sh > 0.05) cards.push({ mode: "soft", x: a.x + (lying ? Math.sign(a.p.spin) * (a.flip ? -1 : 1) * 165 * k : 0), y: gy + 0.03, z: a.z - 0.05, size: (lying ? 420 : 210) * k, units: 200, ox: 100, oy: 100, flat: true, order: 0.5, max: 256, opacity: 0.55 * sh, draw: () => { const g = ctx(); g.save(); g.scale(1, 0.42); glow(0, 0, 98, "44,16,30", 1); g.restore(); } });
      cards.push({ mode: "lit", x: a.x, y: a.y, z: a.z, size: units * k, units, ox: 450, oy: lying ? 450 : 690, flip: a.flip, light: cardLight(a, t), lit: a.flip ? -1 : 1, draw: () => drawWho(E.look, PROPS, a.p) });
    }
    const cow = cowAt(t);
    if (cow) cards.push({ mode: "lit", x: cow.x, y: cow.y, z: cow.z, size: 760 * SU * cow.k, units: 760, ox: 340, oy: 620, light: cardLight({ who: "nut" }, t), draw: () => drawCow(ctx(), 1, cow) });
    const air = cardLight({ who: "farmer" }, t);
    for (const p of flyingAt(t)) cards.push({ mode: "lit", x: p.x, y: p.y, z: p.z, size: 300 * SU * p.scale, units: 300, ox: 150, oy: 150, light: air, draw: () => { const g = ctx(); g.save(); g.rotate(p.rot); PROPS[p.prop].draw(); g.restore(); } });
    // beer on its way from one place to another: a wobbling ribbon with an outline
    for (const m of streamsAt(t)) {
      const cx = (m.a[0] + m.b[0]) / 2, cy = (m.a[1] + m.b[1]) / 2, size = 2.4 * Math.max(0.7, Math.hypot(m.a[0] - m.b[0], m.a[1] - m.b[1])), U = (p: P2): P2 => [(p[0] - cx) * 100, -(p[1] - cy) * 100];
      cards.push({ mode: "hard", x: cx, y: cy, z: m.z, size, units: size * 100, ox: size * 50, oy: size * 50, order: 1.5, draw: () => {
        const a = U(m.a), b = U(m.b), N = 12, L1: P2[] = [], R1: P2[] = [];
        for (let i = 0; i <= N; i++) { const u = i / N, x = a[0] + (b[0] - a[0]) * (m.up ? u ** 1.7 : u ** 0.8), y = a[1] + (b[1] - a[1]) * (m.up ? 1 - (1 - u) ** 1.5 : u ** 1.8), wd = (m.wa + (m.wb - m.wa) * u) * (1 + 0.16 * Math.sin(u * 11 + t * (m.up ? -26 : 24))); const tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1; L1.push([x - (ty / l) * wd, y + (tx / l) * wd]); R1.unshift([x + (ty / l) * wd, y - (tx / l) * wd]); }
        shape([...L1, ...R1], m.col, { w: 5, sh: 0.2 }); line(L1.slice(2, 9).map(([x, y], i): P2 => { const o = R1[N - 2 - i]; return [x * 0.65 + o[0] * 0.35, y * 0.65 + o[1] * 0.35]; }), "rgba(255,220,205,.75)", 4);
      } });
    }
    for (const p of ripplesAt(t)) cards.push({ mode: "soft", x: p.x, y: p.y + 0.015, z: p.z, size: p.r * 2.2, units: 220, ox: 110, oy: 110, flat: true, order: 0.7, max: 384, opacity: p.k, draw: () => { const g = ctx(); g.beginPath(); g.ellipse(0, 0, 98, 98, 0, 0, 7); g.lineWidth = 9; g.strokeStyle = "rgba(255,205,190,.95)"; g.stroke(); } });
    for (const h of heartsAt(t)) cards.push({ mode: "hard", x: h.x, y: h.y, z: h.z, size: h.s, units: 120, ox: 60, oy: 60, rot: h.kind === "tongue" ? 0 : h.rot, max: 384, draw: () => { if (h.kind === "z") { const g = ctx(); g.beginPath(); g.arc(0, 0, 40, 0, Math.PI * 2); g.fillStyle = "rgba(200,232,255,0.35)"; g.fill(); g.lineWidth = 7; g.strokeStyle = "#241726"; g.stroke(); line([[-20, -14], [-8, -25]], "#ffffff", 9, false); } else if (h.kind === "drop") { shape([[0, -40], [20, 2], [14, 30], [0, 38], [-14, 30], [-20, 2]], "#d5222e", { w: 9, sh: 0.1 }); } else if (h.kind === "tongue") {
      const o = h.rot, n = 10, mid: P2[] = [], tip = 14 + 30 * o, bend = 16 * (1 - o); // stained chin, then a long tongue that dips and curls
      shape([[-19, 0], [-17, 13], [-12, 8], [-7, 19], [-1, 10], [6, 17], [11, 8], [17, 12], [19, 0], [0, 6]], "#d5222e", { w: 2.4, sh: 0.1 });
      for (let i = 0; i <= n; i++) { const u = i / n; mid.push([2 + bend * u * u * 1.3, -3 + tip * u - bend * 1.5 * u ** 4]); }
      const wide = (u: number) => 7 + 3.2 * Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.1)), end = mid[n];
      shape([...mid.map(([x, y], i): P2 => [x - wide(i / n), y]), [end[0], end[1] + 6], ...mid.map(([x, y], i): P2 => [x + wide(i / n), y]).reverse()], "#f0728a", { w: 3, sh: 0.15 });
      line(mid.slice(1, n - 1), "#b93d5a", 1.8, false);
      if (o < 0.6) shape([[end[0] - 9, end[1] - 1], [end[0], end[1] - 7], [end[0] + 9, end[1] - 1], [end[0] + 5, end[1] + 5], [end[0] - 5, end[1] + 5]], "#d5222e", { w: 2.4, sh: 0.1 });
    } else if (h.kind === "tear") { shape([[0, -46], [22, 4], [18, 34], [0, 44], [-18, 34], [-22, 4]], "#8fd0ff", { w: 7, sh: 0.15 }); ell(-7, 18, 5, 10, "#ffffff"); } else { const g = ctx(); g.beginPath(); g.moveTo(0, 40); g.bezierCurveTo(-64, -4, -36, -52, 0, -20); g.bezierCurveTo(36, -52, 64, -4, 0, 40); g.fillStyle = "#f2566b"; g.fill(); g.lineWidth = 7; g.strokeStyle = "#241726"; g.stroke(); } } });
    for (const b of burstsAt(t)) for (const k of burstCard(b)) cards.push(k.mode === "lit" ? { ...k, light: air } : k);
    this.stage.show(cards, c, height);
    return look;
  }
}
