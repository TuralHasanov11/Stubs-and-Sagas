// The figures of Thrymskvitha (first used in the short "Thor as a bride"). Same rules as bible.ts, which re-exports
// everything here: import figures from bible.ts. The bride and the maid are built there from Thor's and Loki's own looks.
import type { Entry } from "./bible";
import { INK, P2, G2, Look, Prop, shape, line, tube, dot, ell, glow, torso, useContext2D } from "./rig";

const GOLD = "#ffcf45", LEATHER = "#7a4a2a", LINEN = "#fbf6ea";
const mirror = (pts: P2[]): P2[] => pts.map(([x, y]) => [-x, y]);

// ---------------- props ----------------
export const WEDDING_PROPS: Record<string, Prop> = {
  comb: {
    tip: [0, -40],
    draw() { for (let i = 0; i < 6; i++) tube([[-24 + i * 9.5, -34], [-24 + i * 9.5, -10]], "#f1e2bd", 3, 2.5, false); shape([[-32, -50], [32, -50], [32, -30], [-32, -30]], "#f1e2bd", { sm: false, w: 4.5 }); tube([[0, 14], [0, -26]], "#f1e2bd", 8, 3.5, false); },
  },
  gjallarhorn: {
    tip: [58, -78],
    draw() {
      shape([[-10, 16], [-6, -14], [14, -42], [36, -58], [40, -92], [84, -70], [66, -42], [38, -18], [10, 12]], "#f3ead2", { w: 5.5 });
      ell(62, -80, 25, 13, "#5a3a26", 5, 0.46); for (const [a, b] of [[[-11, -4], [10, 6]], [[13, -42], [36, -18]]] as [P2, P2][]) tube([a, b], GOLD, 7, 3, false);
    },
  },
  salmon: {
    tip: [0, -104],
    draw() {
      shape([[-10, 6], [-26, 34], [-4, 24], [6, 26], [26, 34], [10, 6]], "#d9705a", { sm: false, w: 4.5 });
      shape([[-10, 10], [-25, -30], [-22, -76], [0, -106], [22, -76], [25, -30], [10, 10]], "#ee8a6c", { w: 5.5 });
      shape([[-22, -72], [0, -108], [22, -72], [0, -64]], "#c8d2da", { w: 4.5 }); dot(-6, -82, 4, INK);
      for (let i = 0; i < 3; i++) line([[-15, -46 + i * 18], [0, -39 + i * 18], [15, -46 + i * 18]], "#fbc0a4", 4);
    },
  },
  ox: { // a whole roast ox, held by the middle: legs in the air, golden horns of the household
    tip: [0, -40],
    draw() {
      for (const [x, k] of [[-78, -14], [-46, -4], [40, 6], [72, 16]] as P2[]) { tube([[x, -34], [x + k, -86]], "#a8562a", 17, 4.5, false); tube([[x + k, -88], [x + k * 1.2, -106]], "#f3e6cc", 9, 4, false); }
      shape([[-112, -14], [-92, -48], [-20, -58], [60, -52], [104, -26], [96, 20], [40, 42], [-50, 42], [-104, 22]], "#b8622f", { w: 7 });
      line([[-70, -30], [-10, -40], [50, -34]], "#e59a52", 8); for (const x of [-52, -14, 24]) line([[x, -16], [x + 16, 20]], "#7d3b1c", 5, false);
      shape([[92, -34], [130, -42], [164, -20], [170, 8], [148, 20], [108, 14]], "#a8562a", { w: 6 }); ell(160, -4, 11, 13, "#7d3b1c", 4);
      line([[128, -20], [136, -15], [144, -20]], INK, 4.5); for (const s of [0, 1]) { const q: P2[] = [[112 + s * 20, -38], [108 + s * 30, -62], [126 + s * 30, -74]]; line(q, INK, 15); line(q, GOLD, 7); }
    },
  },
  barrel: {
    tip: [0, -60],
    draw() {
      shape([[-44, 34], [-54, -20], [-44, -74], [44, -74], [54, -20], [44, 34]], "#a5683a", { w: 6.5 });
      for (const x of [-22, 2, 26]) line([[x * 0.9, -70], [x * 1.15, -20], [x * 0.9, 30]], "#6e4020", 3.5); for (const y of [-54, 12]) tube([[-49, y], [49, y]], "#6b7480", 7, 3, false);
      ell(0, -74, 43, 11, "#e6a93a", 5); ell(-8, -76, 16, 4, "#fff3c4");
    },
  },
  jug: { tip: [0, -50], draw() { line([[20, -44], [44, -30], [20, -4]], INK, 14); line([[20, -44], [44, -30], [20, -4]], "#8fa7bd", 6); shape([[-20, 14], [-28, -14], [-14, -40], [-18, -60], [18, -60], [14, -40], [28, -14], [20, 14]], "#8fa7bd", { w: 5 }); } },
};

// ---------------- shared pieces ----------------
/** the Brisings' necklace: a broad gold neck-ring with amber drops */
const necklace = (w = 1) => {
  const q: P2[] = [[-26 * w, -104], [-14 * w, -88], [2, -82], [18 * w, -88], [30 * w, -104]]; line(q, INK, 17); line(q, GOLD, 9.5);
  for (const [x, y] of [[-17 * w, -84], [2, -75], [21 * w, -84]] as P2[]) ell(x, y, 7, 9, "#ff8a2a", 3.8);
};
/** a cloak of falcon feathers behind the body, open enough to swing */
const featherCloak: NonNullable<Look["cape"]> = (p) => {
  const k = p.lean * -46, d = Math.max(0, p.crouch - 14);
  for (let r = 2; r >= 0; r--) for (let i = 0; i < 7; i++) {
    const u = i / 6 - 0.5, top = -112 + r * 48, x = u * (96 + r * 34) + k * (r / 2), l = 74, w = 15 + r * 1.5, y = Math.min(top + l, 104 - d);
    shape([[x - w, top], [x + w, top], [x + w + u * 14, y - 20], [x + u * 26, y + 4], [x - w + u * 14, y - 20]], r % 2 ? "#a77c55" : "#8a6243", { w: 4.5, sh: 0.18 });
    line([[x + u * 6, top + 34], [x + u * 22, y - 10]], "#e9d3ac", 4, false);
  }
  shape([[-52, -118], [0, -130], [54, -118], [62, -92], [0, -84], [-60, -92]], "#e9d3ac", { w: 5 });
};
/** a skirt that keeps its hem above the ground when the knees bend */
const skirt = (col: string, y0: number, half: number, lean: number, crouch: number): P2[] => {
  const k = lean * -46, y = Math.max(30, y0 - Math.max(0, crouch - 10) * 0.9);
  shape([[-half * 0.66, -8], [half * 0.72, -8], [half * 0.94 + k * 0.5, y * 0.55], [half * 1.08 + k, y - 4], [half * 0.36 + k, y + 3], [-half * 0.32 + k, y + 3], [-half + k, y - 4]], col, { sm: false });
  return [[-half * 0.96 + k, y - 13], [half * 1.02 + k, y - 13]];
};

// ---------------- Freyja ----------------
export type FreyjaDress = "cloak" | "home" | "burst";
const freyja = (d: FreyjaDress): Look => ({
  skin: "#f7cfa6", brow: "#8a3f1c", browW: 6, pants: "#f7cfa6", boot: "#5a4028", sleeve: "#2f8a80", hand: "#f7cfa6", cuff: GOLD, tw: 0.82, limb: 10,
  cape: d === "cloak" ? featherCloak : undefined,
  back() { shape([[-46, 22], [-62, 2], [-56, -30], [-32, -58], [6, -64], [44, -52], [60, -18], [56, 22], [36, 36], [-32, 38]], "#c65f28", { w: 6 }); },
  top() {
    shape([[-53, 22], [-56, -14], [-34, -52], [6, -61], [42, -46], [55, -8], [50, 16], [38, -16], [6, -36], [-26, -20], [-40, 20]], "#c65f28", { w: 5, sh: 0.1 }); line([[2, -58], [4, -37]], "#8a3f1c", 4);
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) shape([[4 + s * 47 - 11, 20 + i * 19], [4 + s * 47 + 11, 20 + i * 19], [4 + s * 49 + 8, 41 + i * 19], [4 + s * 49 - 8, 41 + i * 19]], i === 4 ? GOLD : "#c65f28", { w: 4, sh: 0.18 }); // two thick braids
    for (const [x, y] of [[-30, -42], [-6, -52], [20, -51]] as P2[]) { ell(x, y, 8, 8, "#fff", 3.5); dot(x, y, 3, GOLD); }
  },
  beard(m) { m(); for (const s of [-1, 1]) ell(5 + s * 31, 15, 8, 5, "rgba(230,100,80,.4)"); },
  body(p) {
    const hem = skirt("#2f8a80", 94, 50, p.lean, p.crouch); line(hem, GOLD, 8, false); shape(torso(0.82), "#2f8a80");
    line([[-31, -24], [34, -24]], GOLD, 9, false); line([[2, -20], [0, 40]], "#f1d48a", 5, false);
    if (d !== "burst") necklace();
  },
});

// ---------------- Heimdall ----------------
const heimdall: Look = {
  skin: "#fbe3cd", brow: "#d9cfae", browW: 8, nose: true, pants: "#e9e4da", boot: "#c9b98a", sleeve: "#f4f1ea", hand: "#fbe3cd", cuff: GOLD, tw: 1.02,
  cape(p) { const k = p.lean * -46, d = Math.max(0, p.crouch - 14); shape([[-38, -112], [40, -112], [62, -20], [72 + k, 92 - d], [36 + k, 82 - d], [6 + k, 98 - d], [-30 + k, 84 - d], [-74 + k, 94 - d], [-58, -20]], "#fdfcf8", { sm: false, w: 6, sh: 0.22 }); },
  back() { shape([[-44, 30], [-60, 24], [-56, -10], [-48, -44], [-14, -62], [26, -60], [52, -36], [56, 14], [48, 32], [30, 40], [-28, 40]], "#f6ecc6", { w: 6 }); },
  top() { shape([[-50, 6], [-53, -24], [-30, -52], [6, -59], [40, -48], [53, -18], [46, 2], [34, -22], [4, -34], [-26, -24], [-40, 0]], "#f6ecc6", { w: 4.5, sh: 0.1 }); line([[-51, -20], [2, -34], [51, -18]], GOLD, 8); },
  beard() { // his golden teeth always show, whatever the mood
    shape([[-40, 10], [-34, 38], [-14, 56], [6, 62], [26, 56], [42, 36], [46, 8], [28, 14], [6, 9], [-20, 14]], "#f6ecc6", { w: 4.5, sh: 0.15 });
    shape([[-16, 18], [28, 17], [24, 33], [-11, 34]], GOLD, { sm: false, w: 4, sh: 0 }); for (const x of [-5, 4, 13]) line([[x, 19], [x + 1, 32]], "#9a6410", 2.5, false); line([[-22, 13], [6, 7], [34, 12]], "#e6d49a", 8);
  },
  body() {
    shape([[-42, -8], [42, -8], [54, 48], [18, 40], [2, 50], [-18, 40], [-52, 48]], LINEN, { sm: false, sh: 0.2 }); shape(torso(1.02), LINEN, { sh: 0.2 });
    line([[-50, 38], [-18, 30], [2, 40], [18, 30], [52, 38]], GOLD, 6, false); line([[-41, -22], [42, -22]], GOLD, 11, false); line([[2, -106], [2, -30]], GOLD, 6, false); ell(-26, -98, 11, 11, GOLD, 4.5);
  },
};

// ---------------- giants ----------------
type Giant = { skin: string; hair: string; dark: string; robe: string; fur: string; king?: boolean; bald?: boolean; tusk?: boolean };
const GHEAD: P2[] = [[-38, -44], [-6, -54], [34, -46], [50, -20], [56, 14], [44, 44], [6, 56], [-34, 46], [-56, 16], [-52, -18]];
const giant = (o: Giant): Look => ({
  skin: o.skin, brow: o.dark, browW: 12, pants: "#54424a", boot: "#33262e", sleeve: o.skin, hand: o.skin, handR: 16, cuff: o.king ? GOLD : LEATHER, tw: 1.5, limb: 20, long: 1.02, chunky: true, headPts: GHEAD,
  cape: o.king ? (p) => { const k = p.lean * -50; shape([[-66, -116], [68, -116], [92, -10], [98 + k, 84], [50 + k, 74], [4 + k, 92], [-44 + k, 74], [-94 + k, 86], [-86, -10]], "#8e2f58", { sm: false, w: 7 }); } : undefined,
  back() {
    if (o.bald) { for (const s of [-1, 1]) shape(s < 0 ? [[-46, -14], [-76, -22], [-70, 8], [-48, 14]] : [[54, -14], [82, -22], [76, 8], [54, 14]], o.skin, { w: 5.5 }); return; }
    shape([[-48, 60], [-70, 72], [-66, 20], [-60, -30], [-34, -60], [6, -68], [42, -58], [64, -26], [70, 24], [74, 72], [50, 58]], o.hair, { w: 6.5 }); if (o.king) for (const s of [-1, 1]) for (const y of [28, 48]) line([[4 + s * 52, y - 30], [4 + s * 62, y + 12]], o.dark, 4);
  },
  top() {
    if (o.bald) line([[-24, -40], [-6, -46]], "rgba(255,255,255,.5)", 6);
    else shape([[-56, 0], [-56, -28], [-30, -56], [6, -62], [44, -50], [59, -18], [56, 2], [44, -24], [4, -40], [-34, -26], [-44, -4]], o.hair, { w: 5, sh: 0.12 });
    if (o.king) { shape([[-44, -34], [-54, -78], [-28, -58], [-14, -90], [4, -60], [22, -92], [36, -58], [62, -78], [52, -34], [4, -46]], GOLD, { sm: false, w: 5.5, sh: 0.18 }); for (const [x, c] of [[-26, "#e2475a"], [4, "#4aa3e0"], [34, "#e2475a"]] as [number, string][]) dot(x, x === 4 ? -55 : -50, 6, c, 3.5); }
  },
  beard(m) {
    if (o.king) { // combed and tied: he cares about hair
      shape([[-50, 4], [-54, 36], [-38, 60], [-28, 92], [4, 104], [36, 92], [46, 60], [58, 34], [52, 2], [30, 18], [6, 12], [-22, 18]], o.hair, { w: 5.5 }); m(); line([[-24, 19], [4, 11], [34, 18]], o.dark, 10);
      for (const x of [-18, 4, 26]) line([[x, 48], [4 + (x - 4) * 0.8, 90]], o.dark, 4); for (const s of [-1, 1]) shape([[4, 88], [4 + s * 24, 76], [4 + s * 24, 102]], "#e2475a", { sm: false, w: 4, sh: 0 }); dot(4, 89, 6.5, GOLD, 3.5);
    } else { if (!o.bald) shape([[-46, 10], [-50, 40], [-30, 52], [-22, 74], [2, 58], [24, 78], [34, 52], [54, 38], [50, 6], [28, 18], [6, 12], [-22, 18]], o.hair, { sm: false, w: 5 }); m(); }
    ell(12, 9, 13, 10, o.skin, 4.5);
    if (o.tusk) for (const s of [-1, 1]) shape([[8 + s * 20 - 5, 36], [8 + s * 20 + 5, 36], [8 + s * 22, 16]], "#fff6df", { sm: false, w: 4, sh: 0 });
  },
  body() {
    shape([[-58, -112], [58, -112], [76, -60], [80, -6], [64, 40], [24, 32], [0, 44], [-26, 32], [-62, 40], [-78, -6], [-74, -60]], o.robe, { sm: false, w: 7 });
    shape([[-68, -98], [-44, -124], [0, -114], [46, -124], [70, -98], [54, -78], [30, -90], [2, -74], [-28, -90], [-52, -78]], o.fur, { sm: false, w: 5.5 });
    tube([[-76, -16], [0, -4], [78, -16]], LEATHER, 12, 4); if (o.king) { ell(2, -5, 19, 17, GOLD, 5); line([[-34, -66], [2, -46], [38, -66]], INK, 13); line([[-34, -66], [2, -46], [38, -66]], GOLD, 6.5); }
  },
});

// ---------------- the bride and the maid ----------------
/** Thor in the wedding dress. veil 1 = over the face (sheer), 0 = thrown back */
export const bride = (thor: Look, veil: 0 | 1): Look => ({
  ...thor, pants: "#f2b98d", sleeve: LINEN,
  cape(p) { // the long veil hangs behind the body
    const k = p.lean * -60, d = Math.max(0, p.crouch - 14);
    shape([[-46, -196], [-70, -150], [-76, -70], [-88 + k * 0.5, 0], [-104 + k, 92 - d], [-58 + k, 84 - d], [-10 + k, 98 - d], [40 + k, 84 - d], [98 + k, 94 - d], [86 + k * 0.5, 0], [80, -70], [76, -150], [52, -196]], "#fffdf6", { w: 5.5, sh: 0.2 });
    for (const s of [-1, 1]) line([[s * 62, -120], [s * 74 + k * 0.5, -20], [s * 82 + k, 70 - d]], "#d9d2e4", 4);
  },
  back() {
    thor.back(); // his hair pokes out over the veil
    shape([[-46, 6], [-74, 0], [-56, -12], [-80, -34], [-54, -36], [-60, -58], [-30, -50]], "#d9481c", { sm: false, w: 5 }); shape([[44, 6], [72, -2], [58, -14], [78, -36], [54, -36], [56, -58], [32, -50]], "#d9481c", { sm: false, w: 5 });
  },
  top() {
    thor.top();
    if (veil) { // sheer cloth in front of the face: his eyes show through and the beard comes out below
      const f: P2[] = [[-54, -34], [6, -50], [58, -34], [64, 10], [58, 40], [34, 32], [6, 44], [-22, 32], [-50, 42], [-60, 10]];
      shape(f, "rgba(255,253,246,.5)", { w: 4, sh: 0 }); for (const x of [-34, 6, 44]) line([[x, -34], [x * 1.12, 30]], "rgba(255,255,255,.75)", 4);
    } else shape([[-58, -28], [-70, -48], [-34, -74], [8, -80], [48, -72], [76, -46], [60, -28], [4, -44]], "#fffdf6", { w: 5, sh: 0.14 });
    shape([[-44, -36], [-38, -66], [4, -82], [46, -66], [50, -36], [4, -50]], "#c93a4e", { w: 5.5 }); line([[-43, -40], [4, -54], [49, -40]], GOLD, 7); // the pretty cap
    for (const [x, y, c] of [[-26, -64, "#fff"], [4, -74, "#ffd9e2"], [34, -64, "#fff"]] as [number, number, string][]) { for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283; ell(x + 8 * Math.cos(a), y + 8 * Math.sin(a), 6, 6, c, 2.5); } dot(x, y, 4.5, GOLD); }
  },
  body(p) {
    const hem = skirt(LINEN, 62, 66, p.lean, p.crouch); line(hem, "#c93a4e", 9, false); line([[hem[0][0] + 2, hem[0][1] - 14], [hem[1][0] - 3, hem[1][1] - 14]], GOLD, 4, false);
    shape(torso(1.12), LINEN, { sh: 0.22 }); shape([[-28, -84], [32, -84], [40, 34], [-32, 34]], "#c93a4e", { sm: false, w: 4.5 });
    for (let i = 0; i < 3; i++) { const y = -44 + i * 30; line([[-16, y], [4, y - 9], [22, y], [4, y + 9], [-16, y]], GOLD, 4, false); }
    line([[-46, -24], [47, -24]], GOLD, 9, false); // keys at the belt, gems on the breast
    for (const k of [0, 1, 2]) { const x = 30 + k * 9; line([[30, -20], [x, 6]], INK, 5, false); line([[x, 4], [x + 3, 30]], INK, 9, false); line([[x, 4], [x + 3, 30]], "#c7d0da", 4, false); line([[x + 3, 28], [x + 11, 26]], "#c7d0da", 4, false); }
    for (const s of [-1, 1]) { ell(2 + s * 33, -80, 13, 13, GOLD, 4.5); dot(2 + s * 33, -80, 6, s < 0 ? "#4aa3e0" : "#5fc27a", 3); }
    necklace(1.2);
  },
});
/** Loki as the bride's maid: his own face and hair points under a kerchief */
export const maid = (loki: Look): Look => ({
  ...loki, pants: "#f4cda6", sleeve: "#8e2f3e",
  top() {
    loki.top(); shape([[-54, 10], [-58, -22], [-34, -58], [6, -68], [44, -56], [57, -20], [50, -14], [32, -34], [4, -42], [-28, -32], [-44, 8]], LINEN, { w: 5, sh: 0.14 });
    shape([[-40, -48], [-66, -78], [-22, -60]], "#5a2a20", { sm: false, w: 4.5 }); shape([[34, -56], [66, -84], [54, -40]], "#5a2a20", { sm: false, w: 4.5 }); line([[-50, -20], [4, -48], [52, -20]], "#c93a4e", 5);
  },
  beard(m) { loki.beard(m); for (const s of [-1, 1]) ell(6 + s * 31, 15, 8.5, 5.5, "rgba(226,80,90,.5)"); },
  body(p) {
    const hem = skirt("#8e2f3e", 88, 48, p.lean, p.crouch); line(hem, "#2b2030", 8, false); shape(torso(0.78), "#2b2030");
    shape([[-20, -92], [24, -92], [28, -26], [40, 62 - Math.max(0, p.crouch - 10) * 0.9], [-30, 62 - Math.max(0, p.crouch - 10) * 0.9], [-24, -26]], LINEN, { sm: false, w: 4.5, sh: 0.16 }); line([[-31, -26], [32, -24]], "#f0a53a", 8, false);
  },
});
/** Loki wearing Freyja's cloak of falcon feathers */
export const feathered = (loki: Look): Look => ({ ...loki, cape: featherCloak });

// ---------------- animals ----------------
export type Beast = { step: number; blink: number; kind: "goat" | "goat2" | "horse" | "goldcow" };
/** goats of Thor's wagon, Thrym's horse, his gold-horned cattle: about 260 units long, facing +x, standing on (0, 0) */
export const drawBeast = (g: G2, lightSide: number, k: Beast) => {
  useContext2D(g, lightSide);
  const goat = k.kind === "goat" || k.kind === "goat2", horse = k.kind === "horse", col = { goat: "#efe6d4", goat2: "#b98a5c", horse: "#5b6fa3", goldcow: "#3a3440" }[k.kind], dark = { goat: "#c9b896", goat2: "#80562f", horse: "#3f4f80", goldcow: "#262230" }[k.kind], h = horse ? 96 : goat ? 70 : 76;
  const leg = (x: number, ph: number, c: string) => { const s = Math.sin(k.step * Math.PI * 2 + ph), up = Math.max(0, Math.cos(k.step * Math.PI * 2 + ph)) * 24; tube([[x, -h], [x + 10 * s, -h * 0.5 - up * 0.4], [x + 34 * s, -14 - up]], c, horse ? 17 : goat ? 13 : 20, 4.5, false); shape([[x + 34 * s - 12, -16 - up], [x + 34 * s + 12, -16 - up], [x + 34 * s + 16, -up], [x + 34 * s - 13, -up]], "#33262e", { sm: false, w: 4.5 }); };
  leg(-62, 0.4, dark); leg(58, 3.4, dark);
  if (horse) shape([[-104, -h - 66], [-140, -h - 40], [-150, -h + 30], [-122, -h + 50], [-112, -h - 10]], "#f3ddb0", { w: 5.5 }); else if (goat) shape([[-98, -h - 50], [-124, -h - 82], [-90, -h - 72]], col, { w: 5 }); else { line([[-106, -h - 50], [-134, -h - 10], [-128, -h + 30]], INK, 12); ell(-128, -h + 36, 9, 15, "#f3ddb0", 4.5); }
  shape([[-108, -h - 44], [-84, -h - 78], [-10, -h - 72], [66, -h - 82], [100, -h - 50], [92, -h - 2], [40, -h + 16], [-50, -h + 18], [-100, -h]], col, { w: 7 });
  if (k.kind === "goldcow") { shape([[-50, -h - 70], [0, -h - 72], [10, -h - 40], [-30, -h - 28], [-60, -h - 46]], "#efe6d4", { w: 0, sh: 0 }); }
  leg(-84, 3.5, col); leg(80, 0, col);
  const n = horse ? 74 : 30, hx = horse ? 150 : 138, hy = -h - 74 - n * 0.7; // neck, then head
  shape([[56, -h - 70], [hx - 36, hy - 24], [hx + 2, hy + 4], [104, -h - 26], [84, -h - 10]], col, { w: 6.5 });
  if (horse) for (let i = 0; i < 6; i++) { const u = i / 5, x = 58 + u * 62, y = -h - 74 - u * 78; shape([[x - 4, y - 8], [x + 20, y - 14], [x + 6, y + 40], [x - 20, y + 50]], "#f3ddb0", { w: 4.5, sh: 0.15 }); }
  if (goat) for (const s of [0, 1]) { const q: P2[] = [[hx - 16 + s * 14, hy - 28], [hx - 36 + s * 14, hy - 68], [hx - 74 + s * 14, hy - 58], [hx - 76 + s * 14, hy - 34]]; line(q, INK, 19); line(q, s ? "#8b7a66" : "#6d5e4e", 10); }
  if (k.kind === "goldcow") for (const s of [0, 1]) { const q: P2[] = [[hx - 18 + s * 22, hy - 26], [hx - 34 + s * 50, hy - 54], [hx - 20 + s * 40, hy - 84]]; line(q, INK, 20); line(q, GOLD, 11); }
  shape([[hx - 40, hy - 24], [hx - 60, hy - (horse ? 58 : 20)], [hx - 26, hy - 34]], dark, { w: 4.5 });
  shape([[hx - 42, hy - 26], [hx - 10, hy - 40], [hx + 34, hy - 20], [hx + 66, hy + 10], [hx + 60, hy + 34], [hx + 22, hy + 36], [hx - 30, hy + 20]], col, { w: 6.5 });
  ell(hx + 52, hy + 16, 15, 17, k.kind === "goldcow" ? "#e8b0a0" : dark, 4.5); dot(hx + 58, hy + 11, 3, INK); line([[hx + 22, hy + 25], [hx + 40, hy + 27]], INK, 4);
  if (goat) shape([[hx + 14, hy + 32], [hx + 40, hy + 32], [hx + 22, hy + 74]], dark, { w: 4.5 });
  if (k.blink > 0.5) line([[hx - 6, hy - 6], [hx + 4, hy - 2], [hx + 14, hy - 7]], INK, 5); else { ell(hx + 4, hy - 8, 7, 9, horse || k.kind === "goldcow" ? "#fff" : INK, 3); if (horse || k.kind === "goldcow") dot(hx + 6, hy - 7, 3.6, INK); }
};
export const BEASTS: Record<Beast["kind"], string> = { goat: "Thor's goat 1", goat2: "Thor's goat 2", horse: "Thrym's horse", goldcow: "Gold-horned cow" };

export type WeddingName = "freyja" | "freyjaHome" | "freyjaBurst" | "heimdall" | "thrym" | "giantRed" | "giantBald";
const F = { size: 1, carries: [null, null] as Entry["carries"], keep: "two thick copper braids with gold ends, white flowers, sea-green dress, broad gold neck-ring with amber drops, falcon-feather cloak", never: "armour, wings, blond film look (Sif is the blonde)", source: "Thrymskvitha 3, 12 (feather cloak, necklace of the Brisings). Hair, face and dress are not described anywhere: ours." };
const G = { never: "stone skin (that is Hrungnir), horned helmet, ice crystals" };
export const WEDDING: Record<WeddingName, Entry> = {
  freyja: { ...F, name: "Freyja", look: freyja("cloak") }, freyjaHome: { ...F, name: "Freyja, no cloak", look: freyja("home") }, freyjaBurst: { ...F, name: "Freyja, necklace burst", look: freyja("burst") },
  heimdall: { name: "Heimdall", look: heimdall, carries: [null, "gjallarhorn"], size: 1.03, keep: "all white and pale blond, golden teeth, white cloak, big curved horn", never: "gold armour, big sword, dark clothes", source: "Thrymskvitha 14 (whitest of the gods), Gylfaginning 25 (gold teeth, Gjallarhorn). The rest is ours." },
  thrym: { ...G, name: "Thrym", look: giant({ skin: "#8fc0c4", hair: "#3b3f78", dark: "#252850", robe: "#5a4a8a", fur: "#efe3cf", king: true }), carries: [null, "comb"], size: 1.6, keep: "blue-green skin, long combed indigo hair, tied beard with a red bow, gold crown, plum cloak, comb", source: "Thrymskvitha 5, 23 (lord of giants, gold, grooms his horses). His looks are not described: ours." },
  giantRed: { ...G, name: "Wedding guest 1", look: giant({ skin: "#c9a08a", hair: "#7a5a3c", dark: "#4f3825", robe: "#6f7f45", fur: "#b98a5c" }), carries: [null, "jug"], size: 1.4, keep: "brown shaggy hair and beard, olive robe", source: "Thrymskvitha 24 (giants at the feast). Ours." },
  giantBald: { ...G, name: "Wedding guest 2", look: giant({ skin: "#a9b57c", hair: "#a9b57c", dark: "#5f6d3a", robe: "#a5553a", fur: "#6d5e4e", bald: true, tusk: true }), carries: [null, null], size: 1.35, keep: "bald, big ears, two small tusks, rust robe", source: "Thrymskvitha 24. Ours." },
};
