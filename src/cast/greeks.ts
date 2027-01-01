// The figures of "The birth of Athena" (first used there). Same rules as bible.ts, which re-exports everything here:
// import figures from bible.ts. Zeus himself, whole, lives in bible.ts; his cracked and bandaged heads are built from him.
import type { Entry } from "./bible";
import { INK, P2, Look, Pose, Prop, shape, line, tube, dot, ell, glow, torso } from "./rig";

const GOLD = "#ffcf45", DARK_GOLD = "#b5791e", LINEN = "#fbf6ea", BRONZE = "#d08a3c", STEEL = "#c9d3dd";

// ---------------- props ----------------
export const GREEK_PROPS: Record<string, Prop> = {
  axe: { // the smith's two-bladed bronze axe
    tip: [52, -118],
    draw() {
      tube([[0, 62], [0, -146]], "#7a4d2c", 9);
      for (const s of [-1, 1]) {
        shape([[s * 4, -132], [s * 30, -146], [s * 52, -164], [s * 60, -118], [s * 52, -72], [s * 30, -90], [s * 4, -104]], BRONZE, { sm: false, w: 5.5 });
        line([[s * 49, -154], [s * 55, -118], [s * 49, -82]], "#ffe6b0", 5);
      }
      tube([[0, -134], [0, -102]], DARK_GOLD, 15, 4, false); dot(0, 64, 7, "#7a4d2c", 4);
    },
  },
  athenaSpear: {
    tip: [0, -196],
    draw() {
      tube([[0, 124], [0, -140]], "#8a5a34", 7);
      shape([[0, -200], [15, -166], [6, -138], [-6, -138], [-15, -166]], STEEL, { sm: false, w: 5 }); line([[0, -188], [0, -144]], "#6e7b88", 3, false);
      tube([[-8, -134], [8, -134]], GOLD, 6, 3, false);
    },
  },
  aspis: { // her round shield. No Medusa on it: that head comes much later, from Perseus
    tip: [0, -60],
    draw() {
      ell(0, 0, 56, 60, GOLD, 6); ell(0, 0, 43, 47, "#3f66b5", 4.5);
      for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283, b = a + 0.3, d = a - 0.3; shape([[11 * Math.cos(d), 12 * Math.sin(d)], [36 * Math.cos(a), 39 * Math.sin(a)], [11 * Math.cos(b), 12 * Math.sin(b)]], GOLD, { sm: false, w: 2.5, sh: 0 }); }
      ell(0, 0, 11, 12, GOLD, 4); line([[-38, -30], [-22, -46]], "#fff3c4", 5);
    },
  },
  sickle: {
    tip: [60, -96],
    draw() {
      tube([[0, 24], [0, -34]], "#6a4630", 10);
      shape([[-7, -34], [-16, -84], [14, -128], [62, -124], [84, -92], [54, -102], [22, -94], [8, -66], [9, -34]], "#aab4bf", { w: 5.5 });
    },
  },
  fork: {
    tip: [0, -92],
    draw() { for (const [c, w] of [[INK, 14], ["#c9d3dd", 6]] as const) { line([[0, 30], [0, -52]], c, w, false); line([[-15, -92], [-15, -62], [0, -50], [15, -62], [15, -92]], c, w - 1, false); line([[0, -52], [0, -92]], c, w - 1, false); } },
  },
  knife: {
    tip: [0, -96],
    draw() { tube([[0, 30], [0, -14]], "#7a4d2c", 8); shape([[-7, -16], [-9, -88], [4, -100], [13, -76], [10, -16]], "#c9d3dd", { sm: false, w: 4.5 }); },
  },
  flower: {
    tip: [0, -70],
    draw() { line([[0, 24], [0, -50]], INK, 11); line([[0, 24], [0, -50]], "#5d9444", 5); for (let i = 0; i < 6; i++) { const q = (i / 6) * 6.283; ell(17 * Math.cos(q), -62 + 17 * Math.sin(q), 12, 12, "#ff7f9c", 4); } dot(0, -62, 10, "#ffe27a", 3.5); },
  },
};

// ---------------- shared pieces ----------------
/** a long robe whose hem stays above the ground when the knees bend */
const robe = (col: string, hem: string, y0: number, half: number, p: Pose) => {
  const k = p.lean * -46, y = Math.max(30, y0 - Math.max(0, p.crouch - 10) * 0.9);
  shape([[-half * 0.66, -10], [half * 0.72, -10], [half * 0.94 + k * 0.5, y * 0.55], [half * 1.08 + k, y - 4], [half * 0.36 + k, y + 4], [-half * 0.32 + k, y + 4], [-half + k, y - 4]], col, { sm: false });
  for (const u of [-0.42, 0.06, 0.52]) line([[half * u * 0.7, 14], [half * u + k, y - 16]], "rgba(36,23,38,.28)", 4, false);
  line([[-half * 0.96 + k, y - 12], [half * 1.02 + k, y - 12]], hem, 8, false);
};
const cheeks = () => { for (const s of [-1, 1]) ell(5 + s * 31, 15, 8, 5, "rgba(230,100,80,.38)"); };

// ---------------- Metis ----------------
const SEA = "#27507f";
const metis: Look = {
  skin: "#f2c8a0", brow: "#1b3a60", browW: 6, pants: "#f2c8a0", boot: DARK_GOLD, sleeve: "#f2c8a0", hand: "#f2c8a0", cuff: "#ff9a7a", tw: 0.84, limb: 10,
  back() { shape([[-46, -20], [-66, 14], [-54, 42], [-76, 72], [-58, 106], [-30, 92], [-4, 104], [22, 90], [50, 104], [70, 72], [54, 42], [66, 10], [48, -24], [4, -60]], SEA, { w: 6 }); },
  top() {
    shape([[-53, 20], [-57, -14], [-36, -52], [6, -62], [44, -48], [57, -10], [51, 18], [40, -14], [16, -34], [-4, -30], [-28, -18], [-42, 18]], SEA, { w: 5, sh: 0.1 });
    line([[-36, -40], [-14, -50], [8, -46]], "#4f86bd", 4);
    for (let i = 0; i < 7; i++) { const a = Math.PI * (1.14 + i * 0.12); dot(4 + 50 * Math.cos(a), -2 + 50 * Math.sin(a), 6, "#fff8ec", 3.2); }
    shape([[-12, -48], [-15, -70], [4, -80], [23, -70], [20, -48], [4, -43]], "#ff9a7a", { w: 4.5, sh: 0.15 }); for (const x of [-5, 4, 13]) line([[4 + (x - 4) * 0.3, -48], [x, -70]], "#c95f48", 3, false); // a scallop shell
  },
  beard(m) { cheeks(); m(); },
  body(p) {
    const b = p.belly ?? 1;
    robe("#8fd6d2", "#ff9a7a", 98, 52, p); shape(torso(0.84), "#8fd6d2");
    if (b > 0.05) shape([[2, -66], [26 + 16 * b, -60], [36 + 26 * b, -32], [30 + 20 * b, -4], [4, 6]], "#8fd6d2", { w: 5 }); // expecting Athena
    if (b > 0.05) line([[6, -64], [34 + 8 * b, -56]], "#8fd6d2", 7);
    line([[-31, -70], [0, -66], [34, -70]], "#ff9a7a", 7); line([[-28, -102], [2, -84], [30, -102]], "#ff9a7a", 6);
    for (const s of [-1, 1]) dot(s * 29, -102, 7, GOLD, 4);
  },
};

// ---------------- Hephaestus ----------------
const hephaestus: Look = {
  skin: "#c98a5e", brow: "#2a1e1c", browW: 11, nose: true, pants: "#c98a5e", boot: "#4a3226", sleeve: "#c98a5e", hand: "#c98a5e", handR: 12, cuff: "#6b4a2c", tw: 1.3, limb: 15, long: 0.94,
  back() { shape([[-46, 26], [-62, 20], [-58, -12], [-48, -40], [0, -56], [44, -42], [54, -8], [50, 26]], "#2a1e1c", { w: 6 }); },
  top() { // the workman's felt cap
    shape([[-54, -18], [-46, -42], [-22, -74], [6, -92], [30, -72], [52, -40], [58, -16], [30, -26], [4, -29], [-28, -26]], "#b5452f", { w: 6 });
    line([[-54, -19], [-26, -28], [4, -31], [32, -28], [58, -18]], INK, 14); line([[-54, -19], [-26, -28], [4, -31], [32, -28], [58, -18]], "#e0a04a", 7);
  },
  beard(m) {
    shape([[-46, 4], [-50, 30], [-40, 46], [-34, 66], [-16, 64], [-2, 80], [14, 66], [34, 66], [40, 46], [54, 28], [48, 2], [28, 18], [6, 11], [-20, 18]], "#2a1e1c", { w: 5.5 });
    m(); line([[-22, 19], [4, 12], [32, 18]], "#4a3630", 10);
    ell(-31, 4, 9, 5, "rgba(36,23,38,.4)", 0, 0.4); ell(37, -2, 7, 4, "rgba(36,23,38,.4)", 0, -0.5); // soot
  },
  body() {
    shape(torso(1.3), "#c98a5e"); line([[12, -72], [26, -64], [38, -72]], INK, 3.5);
    shape([[-56, -96], [-34, -113], [-12, -108], [26, -50], [57, -24], [62, 40], [28, 32], [4, 46], [-24, 32], [-60, 42], [-57, -20]], "#8a5a3c", { sm: false }); // one shoulder bare
    line([[-10, -104], [26, -48], [54, -24]], "#e0a04a", 6, false);
    shape([[-26, -14], [32, -14], [40, 62], [4, 70], [-32, 62]], "#5a3a28", { sm: false }); for (const [x, y] of [[-12, 30], [14, 44], [2, 18]] as P2[]) dot(x, y, 3.5, "#ff8a3c");
    line([[-56, -18], [58, -18]], INK, 20, false); line([[-56, -18], [58, -18]], "#3f2c20", 12, false); ell(2, -18, 14, 13, BRONZE, 4.5);
    tube([[-42, -10], [-46, 28]], "#9aa6b2", 5, 3, false); tube([[-36, -10], [-30, 28]], "#9aa6b2", 5, 3, false); // tongs in the belt
  },
};

// ---------------- Athena ----------------
const athena: Look = {
  skin: "#f4cfae", brow: "#4a2f2a", browW: 7, pants: "#f4cfae", boot: GOLD, sleeve: "#f4cfae", hand: "#f4cfae", cuff: GOLD, tw: 0.92, limb: 11,
  cape(p) { const k = p.lean * -50, d = Math.max(0, p.crouch - 14); shape([[-30, -112], [34, -112], [56, -20], [64 + k, 74 - d], [28 + k, 64 - d], [-4 + k, 80 - d], [-38 + k, 64 - d], [-72 + k, 78 - d], [-54, -20]], "#c8394a", { sm: false, w: 6 }); },
  back() {
    shape([[-44, 0], [-60, 34], [-50, 72], [-28, 62], [0, 40], [34, 60], [52, 40], [50, 0]], "#6b3f2a", { w: 5.5 });
    shape([[40, -88], [26, -112], [-6, -122], [-44, -112], [-74, -84], [-90, -44], [-92, 4], [-78, 30], [-66, -4], [-56, -38], [-34, -64], [0, -76]], "#c8394a", { w: 6 }); // the crest
    for (let i = 0; i < 6; i++) { const a = Math.PI * (1.02 + i * 0.1); line([[64 * Math.cos(a) - 6, 64 * Math.sin(a) - 12], [84 * Math.cos(a) - 8, 88 * Math.sin(a) - 18]], "#8a2233", 4, false); }
  },
  top() { // crested helmet pushed up so the face stays open
    shape([[-56, 22], [-58, -16], [-40, -56], [2, -74], [44, -60], [62, -20], [58, 20], [46, 24], [42, -8], [30, -24], [12, -28], [6, -10], [-2, -28], [-24, -22], [-36, -4], [-38, 24]], GOLD, { sm: false, w: 5.5, sh: 0.2 });
    line([[-50, -20], [-22, -38], [4, -42], [32, -38], [56, -20]], DARK_GOLD, 5); line([[-30, -52], [-8, -62]], "#fff3c4", 5);
  },
  beard(m) { m(); },
  body(p) {
    robe("#4f72b8", GOLD, 64, 50, p);
    shape(torso(0.92), GOLD);
    line([[-24, -74], [-12, -62], [0, -70], [14, -62], [28, -74]], DARK_GOLD, 5); line([[2, -66], [2, -30]], DARK_GOLD, 4, false); line([[-16, -46], [-6, -42]], DARK_GOLD, 4, false); line([[10, -42], [20, -46]], DARK_GOLD, 4, false);
    for (const s of [-1, 1]) { shape([[s * 20, -114], [s * 46, -110], [s * 52, -88], [s * 32, -84]], GOLD, { sm: false, w: 5 }); dot(s * 37, -99, 4, DARK_GOLD); }
    for (let i = 0; i < 5; i++) shape([[-36 + i * 15, -12], [-22 + i * 15, -12], [-20 + i * 16, 24], [-38 + i * 16, 24]], i % 2 ? "#a5622f" : "#c27a3c", { sm: false, w: 4, sh: 0.1 });
    line([[-38, -14], [40, -14]], INK, 17, false); line([[-38, -14], [40, -14]], "#c8394a", 9, false);
  },
};

// ---------------- Cronus ----------------
const cronus: Look = {
  skin: "#b9a08c", brow: "#77757f", browW: 13, nose: true, pants: "#4b3b52", boot: "#2f2536", sleeve: "#b9a08c", hand: "#b9a08c", handR: 14, cuff: "#6a5a70", tw: 1.4, limb: 17, long: 1.05, chunky: true,
  back() { shape([[-48, 44], [-70, 50], [-62, 10], [-74, -16], [-52, -40], [-20, -64], [26, -62], [56, -36], [72, -12], [60, 14], [68, 50], [46, 44]], "#a5a3ad", { sm: false, w: 6.5 }); },
  top() {
    shape([[-54, -4], [-54, -30], [-26, -56], [8, -60], [44, -46], [57, -6], [38, -28], [6, -36], [-32, -28]], "#a5a3ad", { w: 5, sh: 0.12 });
    shape([[-50, -28], [-56, -62], [-32, -48], [-18, -80], [4, -54], [26, -80], [38, -48], [62, -62], [56, -28], [4, -42]], "#6e6478", { sm: false, w: 5.5 });
  },
  beard(m) { shape([[-48, 4], [-54, 36], [-36, 50], [-34, 78], [-12, 70], [4, 94], [20, 70], [40, 78], [42, 50], [58, 34], [50, 2], [30, 18], [6, 11], [-22, 18]], "#a5a3ad", { sm: false, w: 5.5 }); m(); line([[-24, 19], [4, 11], [34, 18]], "#77757f", 11); },
  body() {
    shape([[-54, -12], [56, -12], [70, 52], [34, 42], [4, 58], [-28, 42], [-66, 54]], "#5b4566", { sm: false, w: 6.5 }); shape(torso(1.4), "#5b4566", { w: 6.5 });
    shape([[-58, -98], [-34, -118], [0, -108], [36, -118], [60, -98], [42, -80], [20, -92], [0, -78], [-22, -92], [-44, -80]], "#3c2f48", { sm: false }); line([[-56, -18], [58, -18]], INK, 20, false); line([[-56, -18], [58, -18]], "#a98c4a", 11, false);
  },
};

// ---------------- Zeus after the axe ----------------
/** the blow shown without blood: a crack full of golden light */
export const cracked = (zeus: Look): Look => ({
  ...zeus,
  top() {
    zeus.top(); glow(4, -56, 74, "255,232,130", 0.95);
    const k: P2[] = [[-20, -72], [-4, -50], [-12, -38], [2, -14], [6, -36], [16, -46], [10, -54], [28, -74]];
    shape(k, "#fff6c8", { sm: false, w: 5, sh: 0 }); for (const s of [-1, 0, 1]) line([[4 + s * 24, -84], [4 + s * 44, -116 - (s ? 0 : 12)]], "#ffe27a", 7, false);
  },
});
export const bandaged = (zeus: Look): Look => ({
  ...zeus,
  top() {
    zeus.top();
    shape([[-55, -14], [-54, -36], [-28, -44], [4, -48], [36, -44], [58, -34], [58, -12], [32, -25], [4, -29], [-26, -25]], LINEN, { sm: false, w: 5, sh: 0.18 });
    line([[-50, -24], [4, -39], [54, -23]], "#cfc6b4", 3); shape([[-30, -44], [-10, -78], [22, -80], [40, -46], [22, -50], [10, -62], [-6, -60], [-12, -46]], LINEN, { sm: false, w: 5, sh: 0.18 });
    for (const s of [-1, 1]) shape([[56, -24], [78, -24 + s * 16 - 5], [84, -24 + s * 9 + 5]], LINEN, { sm: false, w: 4, sh: 0 });
  },
});

export type GreekName = "metis" | "hephaestus" | "athena" | "cronus";
export const GREEKS: Record<GreekName, Entry> = {
  metis: { name: "Metis", look: metis, carries: [null, null], size: 0.97, keep: "long sea-blue hair, pearls and a scallop shell, pale aqua robe with coral edge, round belly (pose.belly, 0 = not pregnant)", never: "fish tail, crown, Poseidon's trident",
    source: "Theogony 886 ff. and 924 ff. on theoi.com (daughter of Oceanus, fair-faced, wisest of all). Clothes, hair and shell are our invention." },
  hephaestus: { name: "Hephaestus", look: hephaestus, carries: [null, "axe"], size: 0.98, keep: "red felt workman's cap, big black beard, one bare shoulder, leather apron, tongs in the belt, soot, huge arms", never: "Thor's hammer, flames for hair, clean-shaven",
    source: "theoi.com, Hephaistos (bearded, smith's tools); Pindar, Olympian 7 (the bronze axe). Cap colour and apron are our choice." },
  athena: { name: "Athena", look: athena, carries: ["aspis", "athenaSpear"], size: 1, keep: "gold crested helmet pushed up, red crest and cloak, gold breastplate over a blue dress, spear, round shield", never: "Medusa's head on the shield (comes later), owl at her birth, bare midriff",
    source: "Homeric Hymn 28 (golden armour, sharp spear); theoi.com, Athena (crested helmet, shield, spear). The blue dress is from our Pandora short." },
  cronus: { name: "Cronus", look: cronus, carries: [null, "sickle"], size: 1.3, keep: "grey mane and beard, dark jagged crown, dusty purple robe, sickle", never: "hourglass, wings, white robe", source: "Theogony (the sickle; he swallowed his children). His looks are our invention." },
};
