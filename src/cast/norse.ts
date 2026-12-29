// More Norse figures for the character bible (first used in the short about Thor's hammer). Same rules as bible.ts, which
// re-exports everything here: import figures from bible.ts. Thor, Odin and Loki live in bible.ts itself.
import type { Entry } from "./bible";
import { INK, P2, G2, Look, Prop, shape, line, tube, dot, ell, glow, torso, useContext2D } from "./rig";

const WHEAT = "#e9b949", METAL = "#ffd23e", IRON = "#6b7480", LEATHER = "#7a4a2a";

// ---------------- props ----------------
export const NORSE_PROPS: Record<string, Prop> = {
  awl: { // Sindri's awl: a wooden knob with a steel spike
    tip: [0, -74],
    draw() {
      shape([[-5, -22], [5, -22], [2, -66], [0, -76], [-2, -66]], "#d5dde6", { sm: false, w: 4, sh: 0.15 });
      shape([[-10, 18], [-14, 4], [-8, -18], [8, -18], [14, 4], [10, 18]], "#a8683a", { w: 4.5 }); tube([[-7, -20], [7, -20]], IRON, 5, 3, false);
    },
  },
  knife: {
    tip: [0, -84],
    draw() { shape([[-7, -18], [9, -18], [10, -58], [0, -88], [-7, -60]], "#d5dde6", { sm: false, w: 4, sh: 0.2 }); shape([[-8, 20], [-9, -16], [10, -16], [9, 20]], "#6a3f22", { sm: false, w: 4 }); },
  },
  shears: { // old sheep shears: two blades on one bent spring
    tip: [0, -92],
    draw() {
      line([[-9, -22], [-20, 18], [0, 34], [20, 18], [9, -22]], INK, 15); line([[-9, -22], [-20, 18], [0, 34], [20, 18], [9, -22]], IRON, 7);
      for (const s of [-1, 1]) shape([[s * 14, -20], [s * 2, -20], [s * 5, -92], [s * 17, -46]], "#c9d3dd", { sm: false, w: 4, sh: 0.15 });
    },
  },
  sledge: { // the smith's own hammer, plain, so that nobody mistakes it for Thor's
    tip: [0, -78],
    draw() { tube([[0, 40], [0, -70]], "#9a6a3c", 8, 4, false); shape([[-28, -92], [28, -92], [28, -64], [-28, -64]], "#565d69", { sm: false, w: 5 }); },
  },
  tongs: {
    tip: [0, -104],
    draw() { for (const s of [-1, 1]) { line([[s * 11, 34], [s * -5, -40], [s * 13, -70], [s * 3, -104]], INK, 13, false); line([[s * 11, 34], [s * -5, -40], [s * 13, -70], [s * 3, -104]], "#7c8592", 5.5, false); } dot(0, -28, 5, "#c7d0da", 3); },
  },
  antler: { // Freyr's weapon
    tip: [30, -128],
    draw() {
      const parts: P2[][] = [[[0, 24], [-4, -30], [8, -80], [30, -128]], [[-3, -34], [28, -52], [36, -78]], [[4, -72], [-22, -92], [-24, -118]]];
      for (const [col, w] of [[INK, 17], ["#e8dcc0", 9]] as const) for (const p of parts) line(p, col, w);
    },
  },
  ring: { tip: [0, -20], draw() { ell(0, -20, 19, 19, "rgba(0,0,0,0)"); line(circle(0, -20, 18), INK, 15); line(circle(0, -20, 18), METAL, 8); line([[-12, -30], [-3, -36]], "#fff6cf", 3.5, false); } },
};
function circle(x: number, y: number, r: number) { const o: P2[] = []; for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI * 2; o.push([x + r * Math.cos(a), y + r * Math.sin(a)]); } return o; }

// ---------------- Sif ----------------
/** long = her own hair, shorn = after Loki, gold = the dwarves' hair of real gold */
export type SifHair = "long" | "shorn" | "gold";
const sif = (hair: SifHair): Look => {
  const col = hair === "gold" ? METAL : WHEAT, dark = hair === "gold" ? "#c98a12" : "#b9812c";
  return {
    skin: "#f6cfa8", brow: "#a8742c", browW: 5.5, pants: "#f6cfa8", boot: "#7a4a2a", sleeve: "#a63d52", hand: "#f6cfa8", cuff: "#e7b94c", tw: 0.8, limb: 10,
    cape(p) { // the long hair falls behind the body and swings against the lean
      if (hair === "shorn") return;
      const k = p.lean * -70, q = (x: number, y: number): P2 => [x + k * Math.max(0, (y + 150) / 150), y];
      if (hair === "gold") glow(-6, -90, 190, "255,214,90", 0.5);
      shape([q(-44, -178), q(-62, -120), q(-60, -60), q(-76, -8), q(-64, 44), q(-40, 34), q(-22, 52), q(2, 36), q(26, 50), q(44, 32), q(64, 38), q(68, -20), q(56, -70), q(62, -130), q(48, -178)], col, { w: 6 });
      for (const [x, z] of [[-50, -62], [-46, -44], [50, 56]] as P2[]) line([q(x, -120), q(x, -50), q(z, 26)], dark, 4);
      if (hair === "gold") for (const [x, y] of [[-56, -76], [-64, -4], [60, -40], [56, 18]] as P2[]) { const [X, Y] = q(x, y); line([[X - 9, Y], [X + 9, Y]], "#fffbe6", 3.5, false); line([[X, Y - 13], [X, Y + 13]], "#fffbe6", 3.5, false); }
    },
    back() {
      if (hair === "shorn") { shape([[-44, 8], [-56, -4], [-50, -20], [-60, -38], [-40, -44], [-32, -64], [-12, -54], [4, -70], [18, -54], [38, -60], [42, -40], [56, -30], [48, 4]], WHEAT, { sm: false, w: 5 }); return; }
      shape([[-46, 22], [-60, 6], [-58, -24], [-36, -54], [4, -64], [42, -50], [58, -20], [56, 20], [44, 40], [-34, 44]], col, { w: 6 });
    },
    top() {
      if (hair === "shorn") { shape([[-50, -8], [-48, -34], [-26, -52], [2, -57], [32, -50], [50, -26], [44, -22], [34, -34], [24, -22], [12, -36], [0, -24], [-12, -36], [-22, -20], [-32, -30], [-38, -8]], WHEAT, { sm: false, w: 4.5, sh: 0.1 }); return; }
      shape([[-54, 26], [-56, -14], [-34, -50], [4, -60], [40, -46], [54, -8], [50, 18], [40, -14], [14, -34], [-8, -22], [-34, -8], [-40, 24]], col, { w: 5, sh: 0.1 });
      line([[-50, -20], [2, -38], [50, -20]], "#a63d52", 6.5); dot(6, -37, 5.5, "#8fd8ea", 3);
      if (hair === "gold") line([[-30, -40], [-10, -50]], "#fffbe6", 5);
    },
    beard(m) { m(); for (const s of [-1, 1]) ell(5 + s * 31, 15, 8, 5, "rgba(230,100,80,.38)"); },
    body(p) {
      const d = Math.max(0, p.crouch - 10), k = p.lean * -46, y = Math.max(34, 94 - d * 0.9), c1 = "#a63d52";
      shape([[-28, -6], [32, -6], [48 + k * 0.5, y * 0.55], [54 + k, y - 4], [18 + k, y + 3], [-16 + k, y + 3], [-44 + k, y - 4]], c1, { sm: false });
      line([[-41 + k, y - 13], [51 + k, y - 13]], "#e7b94c", 7, false); shape(torso(0.8), c1);
      shape([[-22, -88], [24, -88], [34, y - 24], [-22, y - 24]], "#f1e6cf", { sm: false, w: 4.5 }); // the apron dress with its two brooches
      for (const s of [-1, 1]) ell(1 + s * 20, -86, 9, 11, "#e7b94c", 4); line([[-19, -80], [1, -66], [21, -80]], "#8fd8ea", 5);
      line([[-30, -18], [34, -18]], "#7a4a2a", 7, false);
    },
  };
};

// ---------------- dwarves ----------------
const dwarf = (o: { hair: string; dark: string; tunic: string; braid: boolean; bald: boolean; nose: string }): Look => ({
  skin: "#d99a72", brow: o.hair, browW: 10, pants: "#4a3a3c", boot: "#2f2428", sleeve: o.tunic, hand: "#d99a72", handR: 13, cuff: LEATHER, tw: 1.26, limb: 15, long: 0.62, chunky: true,
  back() {
    if (o.bald) shape([[-40, -8], [-62, -14], [-58, 6], [-72, 18], [-54, 30], [-40, 44], [44, 40], [56, 24], [52, -4]], o.hair, { sm: false });
    else shape([[-46, 24], [-64, 6], [-58, -22], [-44, -52], [-16, -66], [20, -68], [50, -44], [54, 10]], o.hair, { w: 6 });
    for (const s of [-1, 1]) ell(4 + s * 52, 2, 11, 14, "#d99a72", 5); // big ears
  },
  top() {
    if (o.bald) line([[-22, -42], [-4, -48]], "rgba(255,255,255,.55)", 6);
    else { shape([[-50, -2], [-52, -30], [-24, -56], [12, -60], [46, -40], [52, -12], [30, -30], [4, -34], [-26, -26]], o.hair, { sm: false, w: 4.5, sh: 0.1 }); shape([[-52, -22], [2, -36], [54, -22], [52, -8], [2, -22], [-50, -8]], LEATHER, { sm: false, w: 4.5, sh: 0.15 }); }
  },
  beard(m) {
    if (o.braid) {
      shape([[-46, 6], [-52, 36], [-34, 66], [4, 78], [40, 64], [54, 34], [48, 4], [28, 18], [6, 12], [-22, 18]], o.hair, { sm: false });
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) shape([[4 + s * 20 - 11, 62 + i * 17], [4 + s * 20 + 11, 62 + i * 17], [4 + s * 22 + 7, 82 + i * 17], [4 + s * 22 - 7, 82 + i * 17]], i === 3 ? "#d98a3c" : o.hair, { w: 4, sh: 0.15 });
    } else {
      shape([[-46, 4], [-62, 34], [-50, 56], [-58, 82], [-34, 92], [-24, 124], [0, 108], [20, 128], [32, 98], [58, 88], [52, 56], [64, 32], [48, 2], [28, 18], [6, 12], [-22, 18]], o.hair, { sm: false });
      for (const k of [-26, 4, 32]) line([[k, 50], [4 + (k - 4) * 0.8, 92]], o.dark, 4);
    }
    m(); line([[-24, 19], [4, 11], [34, 18]], o.dark, 9); ell(12, 11, 11.5, 9, o.nose, 4.5); // the nose sits on the moustache
  },
  body() {
    shape([[-50, -10], [50, -10], [56, 26], [-54, 26]], o.tunic, { sm: false }); shape(torso(1.26), o.tunic);
    shape([[-30, -92], [32, -92], [44, -30], [46, 34], [-42, 34], [-42, -30]], LEATHER, { sm: false }); // the smith's apron, with burns
    for (const [x, y] of [[-20, -4], [26, 14], [30, -44]] as P2[]) ell(x, y, 5, 4, "#4a2a18"); line([[-52, -26], [52, -26]], "#3d2a22", 10, false); shape([[-8, -34], [14, -34], [14, -17], [-8, -17]], "#d98a3c", { sm: false, w: 4 });
  },
});
const brokk = dwarf({ hair: "#2b2430", dark: "#51465a", tunic: "#4f6b4a", braid: false, bald: true, nose: "#c97f5c" });
const sindri = dwarf({ hair: "#c9562c", dark: "#8f3517", tunic: "#3f5a78", braid: true, bald: false, nose: "#cf8360" });

// ---------------- Freyr ----------------
const freyr: Look = {
  skin: "#f3c496", brow: "#b07a2a", browW: 7, nose: true, pants: "#7a6a3a", boot: "#5a4028", sleeve: "#5f9a4a", hand: "#f3c496", cuff: "#e7b94c", tw: 0.98,
  back() { shape([[-44, 24], [-62, 20], [-58, -2], [-68, -20], [-48, -34], [-38, -58], [-10, -58], [20, -64], [44, -44], [56, -18], [46, 16]], "#dba84a"); },
  top() {
    shape([[-49, 2], [-52, -26], [-28, -52], [6, -57], [38, -46], [51, -16], [34, -26], [18, -20], [2, -32], [-16, -20], [-34, -14]], "#dba84a", { w: 4.5, sh: 0.1 });
    for (let i = 0; i < 7; i++) { const a = Math.PI * (1.1 + i * 0.133), x = 2 + 50 * Math.cos(a), y = 50 * Math.sin(a) - 2; ell(x, y, 13, 5.5, i % 2 ? "#f4d873" : "#7fb552", 3.5, a + (i % 2 ? 0 : 0.7)); } // barley and leaves
  },
  beard(m) { shape([[-36, 20], [-26, 44], [4, 60], [34, 44], [44, 18], [28, 26], [6, 20], [-18, 26]], "#dba84a", { w: 4.5 }); m(); },
  body() {
    shape([[-42, -8], [42, -8], [52, 44], [20, 36], [2, 46], [-18, 36], [-50, 44]], "#5f9a4a", { sm: false }); shape(torso(0.98), "#5f9a4a");
    line([[2, -106], [2, -30]], "#e7b94c", 7, false); line([[-46, 32], [-18, 25], [2, 34], [20, 25], [48, 32]], "#e7b94c", 6, false);
    line([[-40, -22], [41, -22]], LEATHER, 11, false); for (const k of [-1, 0, 1]) { tube([[24, -20], [27 + k * 11, 14]], "#d9b34a", 3, 2.5, false); ell(28 + k * 13, 20, 5, 10, "#f4d873", 3, -k * 0.3); }
  },
};

// ---------------- creatures ----------------
export type Fly = { flap: number; mood: "sly" | "bite" };
/** Loki as a fly, about 150 units wide, facing +x, centred on (0, 0): his red and black, his two hair points, his smirk */
export const drawFly = (g: G2, lightSide: number, k: Fly) => {
  useContext2D(g, lightSide);
  const f = Math.sin(k.flap * Math.PI * 2);
  for (const [r, a] of [[-0.5, 0.5], [-1, 0.75]] as P2[]) { g.save(); g.translate(-8, -22); g.rotate(r + 0.42 * f - 0.6); ell(58, 0, 56, 19, `rgba(214,236,250,${a})`, 4); line([[8, 0], [96, -4]], "rgba(60,60,90,.5)", 2.5, false); g.restore(); }
  for (let i = 0; i < 3; i++) line([[-24 + i * 18, 20], [-30 + i * 20, 44], [-20 + i * 22, 58]], INK, 5, false);
  shape([[-14, -26], [-56, -30], [-86, -6], [-80, 20], [-46, 30], [-10, 24]], "#2b2030", { w: 5.5 });
  for (const x of [-34, -56]) line([[x, -26], [x - 6, 0], [x, 25]], "#8e2f3e", 8); line([[-14, -22], [-18, 0], [-12, 22]], "#f0a53a", 5);
  ell(4, 0, 26, 27, "#8e2f3e", 5.5);
  shape([[14, -10], [8, -34], [18, -62], [34, -44], [58, -66], [62, -38], [74, -20], [60, 0]], "#5a2a20", { sm: false, w: 5 });
  ell(44, 2, 34, 32, "#f4cda6", 5.5);
  for (const x of [36, 62]) { ell(x, -4, 12, 14, "#d8344a", 4); dot(x + 4, -2, 4, INK); dot(x - 3, -9, 3, "#fff"); }
  line([[22, -24], [44, -17]], INK, 6, false); line([[76, -24], [56, -17]], INK, 6, false);
  if (k.mood === "bite") { shape([[38, 14], [66, 12], [62, 28], [42, 28]], "#fff", { sm: false, w: 4, sh: 0 }); line([[52, 14], [52, 27]], INK, 2.5, false); } else line([[36, 18], [52, 22], [68, 12]], INK, 4.5);
};

export type Boar = { step: number; shine: number; blink: number };
/** Gullinbursti, the golden boar: about 300 units long, facing +x, standing on (0, 0) */
export const drawBoar = (g: G2, lightSide: number, k: Boar) => {
  useContext2D(g, lightSide);
  glow(0, -110, 260, "255,205,80", 0.35 + 0.2 * k.shine);
  const leg = (x: number, ph: number, col: string) => {
    const s = Math.sin(k.step * Math.PI * 2 + ph), up = Math.max(0, Math.cos(k.step * Math.PI * 2 + ph)) * 22;
    tube([[x, -66], [x + 10 * s, -38 - up * 0.4], [x + 32 * s, -14 - up]], col, 21, 5, false); shape([[x + 32 * s - 14, -16 - up], [x + 32 * s + 14, -16 - up], [x + 32 * s + 18, -up], [x + 32 * s - 15, -up]], "#5a3416", { sm: false, w: 4.5 });
  };
  leg(-66, 0.4, "#b87a1c"); leg(62, 3.4, "#b87a1c");
  line([[-126, -122], [-154, -138], [-148, -112], [-164, -104]], INK, 12); line([[-126, -122], [-154, -138], [-148, -112], [-164, -104]], "#e0a02c", 5);
  const ridge: P2[] = [[-124, -120]]; for (let i = 0; i < 12; i++) { const x = -118 + i * 20, y = -158 - 30 * Math.sin((i / 11) * Math.PI * 0.8 + 0.4); ridge.push([x - 6, y - 36 - (i % 2) * 14], [x + 9, y]); } ridge.push([110, -110]);
  shape(ridge, "#fff0a0", { sm: false, w: 5, sh: 0 }); // the shining bristles
  shape([[-134, -112], [-104, -160], [-30, -180], [54, -186], [112, -158], [118, -90], [70, -58], [-30, -48], [-108, -62]], "#e9ac34", { w: 7 });
  for (let i = 0; i < 9; i++) { const x = -96 + (i % 5) * 38 + (i > 4 ? 16 : 0), y = i > 4 ? -92 : -134; line([[x, y], [x - 14, y + 13]], "#fff0a0", 4.5, false); }
  leg(-88, 3.5, "#e9ac34"); leg(82, 0, "#e9ac34");
  shape([[82, -172], [70, -214], [104, -196], [112, -168]], "#c98a20", { sm: false, w: 5 });
  shape([[80, -168], [120, -176], [160, -140], [198, -112], [200, -82], [164, -72], [110, -66], [78, -96]], "#e9ac34", { w: 6.5 });
  ell(200, -97, 12, 18, "#c97a4a", 5); dot(201, -103, 3, INK); dot(201, -91, 3, INK);
  line([[128, -84], [158, -80], [182, -84]], INK, 4.5); shape([[158, -84], [176, -84], [180, -120], [168, -108]], "#fdf6e3", { w: 4, sh: 0 });
  if (k.blink > 0.5) line([[128, -132], [138, -128], [148, -133]], INK, 5); else { ell(138, -132, 6, 8, INK); dot(140, -135, 2.3, "#fff"); } line([[122, -152], [150, -144]], "#8a5a14", 7, false);
};

export type NorseName = "sif" | "sifShorn" | "sifGold" | "brokk" | "sindri" | "freyr";
const SIF = { carries: [null, null] as Entry["carries"], size: 0.98, never: "armour, sword, film costume" };
export const NORSE: Record<NorseName, Entry> = {
  sif: { ...SIF, name: "Sif", look: sif("long"), keep: "very long wheat-gold hair, dark red dress with a cream apron and two gold brooches", source: "Skaldskaparmal (the hair). Dress after Viking-age apron dresses, general knowledge; the colours are ours." },
  sifShorn: { ...SIF, name: "Sif, after Loki", look: sif("shorn"), keep: "the same dress, ragged short tufts", source: "Skaldskaparmal: Loki cut off all her hair." },
  sifGold: { ...SIF, name: "Sif, new hair", look: sif("gold"), keep: "the same dress, longer shining hair of real gold", source: "Skaldskaparmal: hair of gold that grows like other hair." },
  brokk: { name: "Brokk", look: brokk, carries: [null, "awl"], size: 0.86, keep: "bald, wild black beard, green tunic, leather apron, big nose", never: "axe, horned helmet, red pointed hat", source: "Skaldskaparmal (works the bellows, sews Loki's lips). His looks are our invention." },
  sindri: { name: "Sindri", look: sindri, carries: ["sledge", null], size: 0.86, keep: "rust-red hair, two beard braids with copper rings, headband, blue tunic, leather apron", never: "axe, horned helmet, red pointed hat", source: "Skaldskaparmal (the smith; other texts call him Eitri). His looks are our invention." },
  freyr: { name: "Freyr", look: freyr, carries: [null, "antler"], size: 1.02, keep: "blond curls, crown of barley and leaves, green tunic, antler", never: "Thor's hammer, armour", source: "Gylfaginning (god of harvest; fights with a hart's horn), general knowledge, not re-read. His looks are our invention." },
};
