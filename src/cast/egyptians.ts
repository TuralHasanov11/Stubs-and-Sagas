// The Egyptian part of the character bible (first used in the Sekhmet short). Same rules as bible.ts, which re-exports
// everything here: import figures from bible.ts. Gods keep the colours they had in the first Egypt video.
import type { Entry } from "./bible";
import { INK, P2, G2, Look, Pose, Prop, shape, line, tube, dot, ell, clipTo, glow, torso, ctx, useContext2D } from "./rig";

const GOLD = "#e8b23c", LAPIS = "#2a4fae", LINEN = "#f3ecdb", RED = "#c8322e", BLACK = "#231c2c", TURQ = "#35a99c";

// ---------------- props ----------------
export const EGYPT_PROPS: Record<string, Prop> = {
  was: { // the gods' sceptre: an animal head on top, a fork at the foot. Ra leans on it like a walking stick
    tip: [0, -120],
    draw() {
      tube([[0, 96], [0, -96]], "#8a5a34", 7, 4, false);
      tube([[-9, 112], [0, 96], [9, 112]], "#8a5a34", 5, 3.5, false);
      shape([[-7, -92], [-9, -112], [-18, -134], [-4, -122], [8, -124], [30, -108], [26, -100], [8, -104], [7, -92]], GOLD, { sm: false, w: 4.5, sh: 0.2 });
      dot(6, -114, 2.6, INK);
    },
  },
  sistrum: { // Hathor's rattle
    tip: [0, -78],
    draw() {
      tube([[0, 22], [0, -26]], GOLD, 8, 4, false);
      line([[-13, -28], [-20, -60], [0, -88], [20, -60], [13, -28]], INK, 15); line([[-13, -28], [-20, -60], [0, -88], [20, -60], [13, -28]], GOLD, 7);
      for (let i = 0; i < 3; i++) { line([[-24, -42 - i * 13], [24, -46 - i * 13]], INK, 4, false); dot(-6 + i * 6, -43 - i * 13, 4.5, "#f6d680", 2.5); }
    },
  },
  jar: { // a beer jar, carried by the neck and shoulder; it pours from the mouth (the tip)
    tip: [0, -52],
    draw() {
      shape([[-13, -44], [13, -44], [12, -30], [30, -8], [29, 26], [13, 54], [-13, 54], [-29, 26], [-30, -8], [-12, -30]], "#b9683c", { w: 5 });
      shape([[-17, -54], [17, -54], [16, -42], [-16, -42]], "#d48a55", { sm: false, w: 4.5, sh: 0.2 });
      line([[-25, 4], [0, 9], [25, 4]], "#6f3520", 4); line([[-23, 18], [0, 23], [23, 18]], "#6f3520", 4);
    },
  },
  drum: { // a round frame drum, beaten with the other hand
    tip: [0, -34],
    draw() { ell(0, -34, 36, 38, "#a3522f", 5); ell(4, -34, 29, 32, "#f1dfb8", 4); ell(4, -34, 12, 13, "rgba(200,60,46,.75)"); },
  },
  hoe: { // the Egyptian farmer's hoe: an A of wood
    tip: [44, -92],
    draw() { tube([[0, 60], [0, -100]], "#9a6a3c", 7, 4, false); tube([[0, -98], [46, -60]], "#7d5430", 9, 4, false); line([[1, -34], [28, -74]], "#e0c48a", 4, false); },
  },
};

// ---------------- shared parts ----------------
/** sun disc with the rearing cobra in front; x, y = its middle */
const sun = (x: number, y: number, r: number, col = "#ff7d2e") => {
  glow(x, y, r * 2.1, "255,170,70", 0.45); ell(x, y, r, r, col, 5.5); ell(x - r * 0.25, y - r * 0.3, r * 0.42, r * 0.3, "rgba(255,240,190,.45)");
};
const cobra = (x: number, y: number, s = 1) => {
  const q = (a: number, b: number): P2 => [x + a * s, y + b * s];
  line([q(-8, 10), q(6, 4), q(2, -8)], INK, 11 * s); line([q(-8, 10), q(6, 4), q(2, -8)], GOLD, 5 * s);
  shape([q(-9, -10), q(-3, -26), q(8, -28), q(13, -12), q(5, 0), q(-4, 0)], GOLD, { w: 3.5, sh: 0.15 }); dot(...q(6, -20), 2.2 * s, INK);
};
/** black eye paint: the wing behind and in front of each eye */
const kohl = (col = INK) => { line([[29, -1], [41, -5]], col, 4, false); line([[-17, -1], [-29, -5]], col, 4, false); };
const collar = (w: number, a: string, b: string) => {
  shape([[-34 * w, -106], [-10, -114], [12, -114], [36 * w, -106], [30 * w, -84], [2, -72], [-28 * w, -84]], a, { w: 4.5, sh: 0.15 });
  line([[-27 * w, -98], [2, -84], [29 * w, -98]], b, 5);
};
/** a long narrow dress; it gets shorter when the figure crouches, so it never sinks into the ground */
const dress = (w: number, col: string, trim: string, p: Pose) => {
  const d = Math.max(0, p.crouch - 10), k = p.lean * -46, y = Math.max(34, 92 - d * 0.9);
  shape([[-36 * w, -6], [40 * w, -6], [58 * w + k * 0.5, y * 0.55], [60 * w + k, y - 6], [22 * w + k, y + 2], [-18 * w + k, y + 2], [-48 * w + k, y - 6]], col, { sm: false });
  line([[-45 * w + k, y - 14], [57 * w + k, y - 14]], trim, 6, false);
  shape(torso(w), col);
  for (const s of [-1, 1]) line([[s * 26 * w, -102], [s * 12 * w, -54]], trim, 5, false);
  shape([[-39 * w, -22], [40 * w, -22], [41 * w, -8], [-41 * w, -8]], trim, { sm: false, w: 4, sh: 0.15 });
};
const kilt = (w: number, col: string, belt: string) => {
  shape([[-41 * w, -26], [41 * w, -26], [50 * w, 44], [14, 40], [4, 48], [-8, 40], [-48 * w, 44]], col, { sm: false });
  for (const x of [-26, -12, 22, 34]) line([[x * 0.8 * w, -8], [x * w, 34]], "rgba(60,40,70,.35)", 3, false);
  shape([[-43 * w, -34], [43 * w, -34], [43 * w, -20], [-43 * w, -20]], belt, { sm: false, w: 4, sh: 0.15 });
};
const chest = () => { line([[-20, -64], [-6, -58], [4, -64]], INK, 3); line([[14, -64], [24, -58], [32, -66]], INK, 3); };
/** straight Egyptian hair: `len` = how far it falls below the chin */
const wigBack = (col: string, len: number) => shape(len > 20
  ? [[-50, -30], [-60, 20], [-58, 48 + len], [-28, 52 + len], [-20, 44], [30, 44], [34, 46 + len * 0.8], [56, 40 + len * 0.7], [54, -20], [0, -56]] // long: two locks, the collar shows between them
  : [[-50, -30], [-58, 20], [-54, 46 + len], [-20, 50 + len], [30, 48 + len], [48, 40 + len * 0.6], [52, -20], [0, -56]], col, { sm: false, w: 6 });
const wigTop = (col: string, band?: string) => {
  shape([[-52, 26], [-56, -14], [-36, -48], [2, -60], [38, -48], [55, -16], [50, -14], [30, -24], [-18, -24], [-32, -8], [-34, 28]], col, { sm: false, w: 5, sh: 0.12 });
  if (band) line([[-50, -26], [2, -36], [50, -26]], band, 7);
};
const star = (x: number, y: number, r: number, col = "#fff1b8") => {
  const g = ctx(); g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4 - Math.PI / 2, q = i % 2 ? r * 0.36 : r; g.lineTo(x + q * Math.cos(a), y + q * Math.sin(a)); } g.closePath(); g.fillStyle = col; g.fill();
};

// ---------------- gods ----------------
const ra: Look = { // the text: bones of silver, flesh of gold, hair of real lapis lazuli
  skin: GOLD, brow: LAPIS, browW: 11, nose: true, pants: GOLD, boot: "#8a5a34", sleeve: GOLD, hand: GOLD, cuff: LAPIS, tw: 1.06,
  back() { sun(-2, -88, 40); wigBack(LAPIS, 14); },
  top() {
    wigTop(LAPIS, "#dfe6ee"); cobra(14, -48, 1.1);
    line([[34, 8], [42, 12]], "#9a6a1c", 3, false); line([[32, 14], [40, 20]], "#9a6a1c", 3, false); line([[-22, 10], [-30, 14]], "#9a6a1c", 3, false);
  },
  beard(m) { shape([[-22, 40], [30, 40], [22, 66], [20, 104], [32, 124], [12, 122], [-2, 104], [-8, 66]], LAPIS, { sm: false }); for (let i = 0; i < 4; i++) line([[-4, 62 + i * 13], [20, 60 + i * 13]], "#6d8fe0", 3, false); m(); },
  body() {
    shape(torso(1.06), GOLD);
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const y = -70 + i * 13; line([[s * 34, y - 4], [s * 12, y + 4]], INK, 9); line([[s * 34, y - 4], [s * 12, y + 4]], "#e6edf5", 4.5); } // silver ribs showing through
    kilt(1.06, LINEN, LAPIS); collar(1.06, LAPIS, "#dfe6ee");
  },
};

const HAT = (y: number) => { // cow horns around the sun
  sun(2, y - 34, 27, "#ff6a2e");
  for (const s of [-1, 1]) shape([[2 + s * 8, y - 2], [2 + s * 34, y - 14], [2 + s * 42, y - 44], [2 + s * 34, y - 78], [2 + s * 56, y - 46], [2 + s * 46, y - 4], [2 + s * 14, y + 8]], "#efe6d2", { w: 4.5, sh: 0.2 });
};
const hathor: Look = {
  skin: "#c98552", brow: BLACK, browW: 6, pants: "#c98552", boot: GOLD, sleeve: "#c98552", hand: "#c98552", cuff: TURQ, tw: 0.8, limb: 10,
  back() { wigBack(BLACK, 38); HAT(-52); },
  top() { wigTop(BLACK, GOLD); kohl(); for (const s of [-1, 1]) dot(4 + s * 48, 26, 7, GOLD, 3.5); },
  beard(m) { m(); for (const s of [-1, 1]) ell(5 + s * 30, 15, 8, 5, "rgba(214,70,60,.4)"); },
  body(p) { dress(0.8, TURQ, GOLD, p); collar(0.8, GOLD, RED); },
};

const LION: P2[] = [[-46, -30], [-24, -48], [4, -53], [32, -48], [52, -28], [54, 2], [40, 30], [22, 46], [-10, 46], [-32, 32], [-48, 4]];
const sekhmet: Look = {
  skin: "#dba04e", brow: "#7a4316", browW: 9, glowEyes: "255,90,40", pants: "#dba04e", boot: "#dba04e", sleeve: "#dba04e", hand: "#dba04e", handR: 11, cuff: GOLD, tw: 0.98, limb: 13, headPts: LION,
  back() {
    sun(2, -86, 40); wigBack("#8c2f22", 36);
    for (const s of [-1, 1]) { shape([[4 + s * 24, -40], [4 + s * 34, -70], [4 + s * 54, -66], [4 + s * 56, -38], [4 + s * 42, -20]], "#dba04e", { w: 5 }); ell(4 + s * 43, -48, 7, 10, "#7a3a24", 0, s * 0.4); }
  },
  top() {
    cobra(2, -44, 1.15); kohl("#3a1c18");
    for (const s of [-1, 1]) for (const k of [0, 1]) line([[5 + s * 27, 19 + k * 7], [5 + s * 54, 15 + k * 12]], "#fff3dc", 2.6, false);
  },
  beard(m) { // muzzle first, then the mouth on it, then the nose
    shape([[-20, 12], [-8, 6], [5, 9], [18, 6], [31, 12], [34, 28], [26, 46], [6, 53], [-15, 46], [-23, 28]], "#f6dcae", { w: 4, sh: 0.12 });
    m(); shape([[-5, 6], [16, 6], [12, 14], [5, 18], [-1, 14]], "#6a2a22", { sm: false, w: 3.5, sh: 0 });
  },
  body(p) {
    dress(0.98, RED, GOLD, p);
    const b = p.belly ?? 0;
    if (b > 0.02) { ell(6 + 16 * b, -26, 38 + 26 * b, 32 + 24 * b, RED, 5); ell(-4 + 14 * b, -38, 13 * b, 8 * b, "rgba(255,255,255,.28)", 0, -0.5); line([[-26 + 4 * b, -8 + 14 * b], [8 + 16 * b, 2 + 22 * b], [42 + 24 * b, -10 + 14 * b]], GOLD, 7); }
    collar(0.98, GOLD, LAPIS);
  },
  extra() { // tail
    line([[-34, 4], [-78, 40], [-116, 26], [-112, -14]], INK, 16); line([[-34, 4], [-78, 40], [-116, 26], [-112, -14]], "#dba04e", 8);
    shape([[-122, -10], [-126, -34], [-112, -48], [-101, -30], [-104, -10]], "#7a4316", { w: 4 });
  },
};

const shu: Look = {
  skin: "#e3a870", brow: "#1f2438", browW: 7, nose: true, pants: "#e3a870", boot: "#8a5a34", sleeve: "#e3a870", hand: "#e3a870", cuff: TURQ, tw: 0.92,
  back() { shape([[-22, -46], [-30, -84], [-16, -124], [6, -140], [12, -108], [2, -72], [-6, -46]], "#f7f3ea", { w: 5 }); line([[-14, -48], [-8, -94], [4, -130]], "#7fa9c4", 4); for (let i = 0; i < 3; i++) line([[-11 + i * 3, -72 - i * 18], [-24 + i * 5, -84 - i * 18]], "#7fa9c4", 3, false); wigBack("#1f2438", 0); },
  top() { wigTop("#1f2438", "#8fc8e8"); kohl(); },
  beard(m) { m(); },
  body() { shape(torso(0.92), "#e3a870"); chest(); kilt(0.92, "#8fc8e8", TURQ); collar(0.92, TURQ, "#f7f3ea"); },
};
const geb: Look = {
  skin: "#6fa84e", brow: "#2e3a22", browW: 11, nose: true, pants: "#6fa84e", boot: "#5a4028", sleeve: "#6fa84e", hand: "#6fa84e", handR: 11, tw: 1.22, limb: 14,
  back() { wigBack("#2e3a22", 6); },
  top() {
    wigTop("#2e3a22");
    for (let i = 0; i < 5; i++) { const a = Math.PI * (1.14 + i * 0.18); ell(2 + 50 * Math.cos(a), 50 * Math.sin(a) - 4, 15, 7, i % 2 ? "#9fd15f" : "#83bd4c", 3.5, a); }
  },
  beard(m) { shape([[-36, 22], [-26, 46], [4, 66], [34, 46], [44, 22], [26, 28], [4, 24], [-18, 28]], "#2e3a22"); m(); },
  body() { shape(torso(1.22), "#6fa84e"); chest(); kilt(1.22, "#c99a5a", "#8a5a34"); for (const x of [-34, -8, 20, 40]) ell(x, -28, 8, 5, "#9fd15f", 3, 0.5); },
};
const NIGHT = "#24367e";
const nut: Look = {
  skin: "#6f8fd6", brow: "#141a3c", browW: 6, pants: "#6f8fd6", boot: GOLD, sleeve: "#6f8fd6", hand: "#6f8fd6", cuff: GOLD, tw: 0.8, limb: 10,
  back() { wigBack("#141a3c", 40); star(-44, 56, 7); star(-36, 20, 5); star(40, 40, 6); },
  top() { wigTop("#141a3c", GOLD); star(2, -44, 9); star(-30, -34, 5); star(32, -36, 5); kohl(); },
  beard(m) { m(); },
  body(p) { dress(0.8, NIGHT, GOLD, p); for (const [x, y, r] of [[-14, -40, 7], [14, -62, 5], [20, -34, 5], [-16, 28, 6], [12, 12, 8], [22, 48, 6], [-8, 58, 5]]) star(x, y, r); collar(0.8, GOLD, NIGHT); },
};

// ---------------- humans ----------------
const man = (skin: string, hair: string | null, cloth: string, belt: string, w = 0.9, stubble = false): Look => ({
  skin, brow: BLACK, browW: 6, nose: true, pants: skin, boot: "#8a5a34", sleeve: skin, hand: skin, tw: w,
  back() { if (hair) shape([[-50, -20], [-56, 22], [-40, 34], [30, 30], [50, 10], [50, -20]], hair, { sm: false }); },
  top() { if (hair) wigTop(hair); else { line([[-34, -36], [-18, -44]], "rgba(255,255,255,.55)", 6); ell(-49, 4, 8, 11, skin, 4.5); } },
  beard(m) { if (stubble) shape([[-32, 26], [-22, 46], [4, 58], [30, 46], [40, 24], [22, 34], [4, 32], [-14, 34]], BLACK, { w: 4 }); m(); },
  body() { shape(torso(w), skin); chest(); kilt(w, cloth, belt); },
});
const farmer = man("#b9763f", null, LINEN, "#b9683c");
const scribe = man("#c98a55", BLACK, LINEN, LAPIS, 0.84);
const brewer = man("#a5653a", BLACK, "#e2c48a", "#7a4316", 1.12, true);
const weaver: Look = {
  skin: "#c48350", brow: BLACK, browW: 5.5, pants: "#c48350", boot: "#8a5a34", sleeve: "#c48350", hand: "#c48350", tw: 0.78, limb: 10,
  back() { wigBack(BLACK, 26); }, top() { wigTop(BLACK, "#f2a65a"); kohl(); }, beard(m) { m(); }, body(p) { dress(0.78, LINEN, "#e58a4a", p); },
};

// ---------------- the cow ----------------
export type Cow = { step: number; head: number; blink: number; tail: number };
/** Nut as the cow that carries Ra into the sky: about 330 units to the back, facing +x, standing on (0, 0) */
export const drawCow = (g: G2, lightSide: number, k: Cow) => {
  useContext2D(g, lightSide);
  const S = "#4c6cc4", leg = (x: number, ph: number, col: string) => {
    const s = Math.sin(k.step * Math.PI * 2 + ph), up = Math.max(0, Math.cos(k.step * Math.PI * 2 + ph)) * 26;
    tube([[x, -170], [x + 16 * s + 8, -92 - up * 0.4], [x + 46 * s, -20 - up]], col, 30, 5, false);
    shape([[x + 46 * s - 19, -24 - up], [x + 46 * s + 19, -24 - up], [x + 46 * s + 24, 0 - up], [x + 46 * s - 21, 0 - up]], "#141a3c", { sm: false, w: 5 });
  };
  leg(-118, 0.4, "#3a56a6"); leg(134, 2.9, "#3a56a6");
  const sw = 18 * Math.sin(k.tail);
  line([[-198, -286], [-240, -250], [-236 + sw, -170]], INK, 18); line([[-198, -286], [-240, -250], [-236 + sw, -170]], S, 9);
  shape([[-250 + sw, -176], [-224 + sw, -176], [-222 + sw, -128], [-238 + sw, -108], [-254 + sw, -128]], "#141a3c", { w: 5 });
  const body: P2[] = [[-196, -304], [-90, -322], [60, -318], [176, -330], [214, -270], [190, -176], [90, -140], [-60, -132], [-170, -154], [-214, -230]];
  shape(body, S, { w: 8 });
  clipTo(body, true, () => { shape([[-220, -190], [-60, -170], [100, -176], [220, -210], [220, -100], [-220, -100]], NIGHT, { w: 0, sh: 0 }); });
  const st = [[-150, -262, 15], [-92, -286, 9], [-60, -216, 18], [-120, -190, 10], [6, -282, 12], [34, -204, 11], [84, -262, 18], [130, -196, 13], [160, -284, 9], [-10, -166, 9]];
  for (const [x, y, r] of st) star(x, y, r);
  shape(body, "rgba(0,0,0,0)", { w: 8, sh: 0 });
  leg(-84, 3.5, S); leg(166, 0, S);
  g.save(); g.translate(206, -300); g.rotate(k.head);
  shape([[-44, 46], [-34, -26], [10, -62], [40, -40], [34, 20], [-4, 64]], S, { w: 7 });
  sun(38, -150, 34, "#ff7d2e");
  for (const s of [-1, 1]) shape([[38 + s * 14, -98], [38 + s * 44, -118], [38 + s * 52, -156], [38 + s * 40, -196], [38 + s * 72, -152], [38 + s * 58, -98], [38 + s * 20, -82]], "#efe6d2", { w: 5.5, sh: 0.2 });
  shape([[-4, -80], [-44, -96], [-62, -74], [-34, -56], [-2, -58]], "#3a56a6", { w: 6 }); // ear
  shape([[0, -90], [40, -100], [76, -86], [104, -40], [128, -12], [122, 18], [92, 26], [48, 8], [8, -26]], S, { w: 7 });
  shape([[92, -38], [122, -20], [134, 2], [122, 24], [90, 28], [74, 8], [78, -20]], "#c9b2d9", { w: 5.5, sh: 0.15 });
  dot(112, -4, 4.5, INK); line([[82, 8], [98, 19], [120, 14]], INK, 4);
  star(30, -62, 9);
  if (k.blink > 0.5) line([[48, -54], [58, -50], [69, -55]], INK, 5); else { ell(59, -54, 7, 9.5, INK); dot(61, -58, 2.6, "#fff"); line([[45, -66], [58, -74], [72, -64]], INK, 4.5); line([[46, -66], [38, -74]], INK, 4, false); line([[55, -71], [50, -81]], INK, 4, false); }
  g.restore();
};

export type EgyptName = "ra" | "hathor" | "sekhmet" | "shu" | "geb" | "nut" | "farmer" | "scribe" | "brewer" | "weaver";
const human = (name: string, look: Look, carries: Entry["carries"], keep: string): Entry => ({ name, look, carries, size: 0.88, keep, never: "god's crown, sun disc, armour", source: "Ordinary Egyptians; linen and reed colours. Their looks are our invention." });
export const EGYPT: Record<EgyptName, Entry> = {
  ra: { name: "Ra", look: ra, carries: ["was", null], size: 1.05, keep: "gold skin, lapis-blue hair and long beard, silver ribs, sun disc with cobra, was sceptre used as a walking stick", never: "falcon head in this series, young, white beard",
    source: "Book of the Heavenly Cow (silver bones, gold flesh, lapis hair). Sun disc and cobra: Wikipedia, Ra. Egyptian art often gives Ra a falcon head; we use the old king of this text." },
  hathor: { name: "Hathor", look: hathor, carries: [null, "sistrum"], size: 1, keep: "cow horns around a sun disc, long black hair, turquoise dress, sistrum rattle", never: "lioness features, red dress (that is Sekhmet)", source: "Wikipedia, Hathor (horns with sun disc). The turquoise dress is our choice." },
  sekhmet: { name: "Sekhmet", look: sekhmet, carries: [null, null], size: 1.35, keep: "lioness head, sun disc with cobra, red dress, dark red hair, tail", never: "a man's mane, cat-like cuteness, weapons", source: "Wikipedia, Sekhmet (lioness head, sun disc, cobra, red linen). The tail is our invention." },
  shu: { name: "Shu", look: shu, carries: [null, null], size: 0.98, keep: "tall white feather, light blue kilt", never: "wings", source: "As in the first Egypt video (feather)." },
  geb: { name: "Geb", look: geb, carries: [null, null], size: 1.06, keep: "green skin, leaves in his hair, broad", never: "blue, thin", source: "As in the first Egypt video." },
  nut: { name: "Nut", look: nut, carries: [null, null], size: 1, keep: "blue skin, night-blue dress and hair full of stars", never: "wings", source: "As in the first Egypt video; she becomes the cow (Book of the Heavenly Cow)." },
  farmer: human("Farmer", farmer, [null, "hoe"], "bald, white kilt, hoe"),
  scribe: human("Scribe", scribe, [null, null], "short black hair, white kilt, blue belt"),
  brewer: human("Brewer", brewer, [null, "jar"], "broad, black beard, straw-coloured kilt"),
  weaver: human("Weaver", weaver, [null, null], "long black hair, orange band, white dress"),
};
