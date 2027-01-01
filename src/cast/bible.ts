// The character bible: ONE design per figure, shared by every future Saga Minutes video. Import a character from here,
// never redraw it inside a video folder. Each entry says what must stay the same (`keep`), what it must never look like
// (`never`) and where its attributes come from. Drawn from the myths, not from films, comics or games.
// To change a design: change it here, render the model sheet (scripts/cast_sheet.mjs), and show the sheet to the user.
import { INK, P2, Look, Prop, shape, line, tube, dot, ell, clipTo, glow, torso } from "./rig";
import { EGYPT, EGYPT_PROPS, EgyptName } from "./egyptians";
import { NORSE, NORSE_PROPS, NorseName } from "./norse";
import { WEDDING, WEDDING_PROPS, WeddingName, bride, maid, feathered } from "./wedding";
import { FENRIR, FenrirName } from "./fenrir";
import { GREEKS, GREEK_PROPS, GreekName, cracked, bandaged } from "./greeks";
export { drawCow } from "./egyptians";
export { drawFly, drawBoar } from "./norse";
export type { Fly, Boar } from "./norse";
export type { Cow } from "./egyptians";
export { drawBeast, BEASTS } from "./wedding";
export type { Beast } from "./wedding";
export { drawWolf, wolfMouth, WOLF, WOLVES, drawCritter, CRITTERS, chain } from "./fenrir";
export type { Wolf, WolfMood, Fetter, Critter } from "./fenrir";

// ---------------- props: drawn at the hand, shaft pointing up at angle 0 ----------------
export const PROPS: Record<string, Prop> = {
  ...EGYPT_PROPS,
  ...NORSE_PROPS,
  ...WEDDING_PROPS,
  ...GREEK_PROPS,
  mjolnir: {
    tip: [0, -66],
    draw() {
      tube([[0, 12], [0, -40]], "#7a4d2c", 9);
      for (let i = 0; i < 4; i++) line([[-5, 4 - i * 11], [5, -1 - i * 11]], "#3d2416", 2.5, false);
      shape([[-46, -86], [-34, -92], [34, -92], [46, -86], [50, -64], [42, -42], [30, -38], [-30, -38], [-42, -42], [-50, -64]], "#94a0ae", { sm: false, w: 6 });
      line([[-24, -90], [-24, -40]], "#4a5361", 4, false); line([[24, -90], [24, -40]], "#4a5361", 4, false);
      const k: P2[] = []; for (let i = 0; i <= 28; i++) { const a = (i / 28) * Math.PI * 2; k.push([16 * Math.sin(a), -65 + 11 * Math.sin(2 * a)]); }
      line(k, "#e7b94c", 4.5); dot(0, 19, 7, "#7a4d2c", 4);
    },
  },
  hone: {
    tip: [2, -150],
    draw() {
      shape([[-14, 40], [14, 40], [20, 20], [24, -150], [4, -172], [-20, -154], [-20, 18]], "#6d7a86", { sm: false, w: 6 });
      line([[-9, 20], [-7, -140]], "#a9b6c0", 5, false); line([[9, -20], [15, -60], [7, -90]], "#3f4954", 3, false);
    },
  },
  bolt: { // two-ended thunderbolt: a jagged fork at each end of a gold grip
    tip: [0, -96],
    draw() {
      glow(0, 0, 120, "255,226,120", 0.5);
      for (const s of [-1, 1]) for (const k of [-1, 1, 0]) {
        const x = k * 20, l = k ? 74 : 104;
        shape([[k * 5 - 7, s * 8], [x - 10, s * 40], [x - 1, s * 38], [x * 1.5 - 9, s * (l - 26)], [x * 1.5, s * (l - 28)], [x * 2, s * l], [x * 1.5 + 13, s * (l - 44)], [x * 1.3 + 3, s * (l - 42)], [x + 10, s * 26], [k * 5 + 7, s * 8]],
          k ? "#ffb52e" : "#fff0a0", { sm: false, w: 4, sh: 0 });
      }
      tube([[0, -10], [0, 10]], "#b5791e", 17); line([[-7, 0], [7, 0]], "#ffe27a", 3, false);
    },
  },
  sceptre: {
    tip: [0, -150],
    draw() {
      tube([[0, 128], [0, -120]], "#d9a63a", 7); // an eagle with raised wings
      shape([[0, -166], [10, -152], [36, -172], [24, -140], [9, -122], [-9, -122], [-24, -140], [-36, -172], [-10, -152]], "#f0c659", { sm: false, w: 4, sh: 0.2 });
      dot(3, -158, 2.5, INK);
    },
  },
  gungnir: {
    tip: [0, -215],
    draw() {
      tube([[0, 128], [0, -150]], "#7c5a3a", 7);
      shape([[0, -218], [18, -178], [7, -150], [-7, -150], [-18, -178]], "#c9d3dd", { sm: false, w: 5 });
      line([[0, -204], [0, -156]], "#6e7b88", 3, false); tube([[-9, -146], [9, -146]], "#e0b24a", 6, 3, false);
    },
  },
  trident: {
    tip: [0, -190],
    draw() {
      tube([[0, 128], [0, -110]], "#3f8f8a", 7);
      for (const [col, w] of [[INK, 15], ["#ffd36b", 7]] as const) for (const k of [-1, 0, 1]) line([[0, -108], [k * 26, -118], [k * 28, -160 - (k ? 0 : 14)]], col, w, false);
      for (const k of [-1, 0, 1]) { const y = k ? 0 : 14; shape([[k * 28 - 10, -158 - y], [k * 28, -188 - y], [k * 28 + 10, -158 - y]], "#ffd36b", { sm: false, w: 4, sh: 0 }); }
    },
  },
  net: {
    tip: [4, 74],
    draw() {
      shape([[0, -6], [20, 20], [26, 60], [6, 78], [-18, 66], [-20, 22]], "#caa56a", { w: 4, sh: 0.2 });
      for (let i = 0; i < 4; i++) { line([[-16 + i * 10, 12], [-6 + i * 8, 72]], "#6b4a25", 2.5, false); line([[-16, 22 + i * 13], [22, 16 + i * 14]], "#6b4a25", 2.5, false); }
    },
  },
};

const curls = (col: string, pts: P2[], w = 6) => shape(pts, col, { w });
const raven = (x: number, y: number, s: number, f = 1) => {
  const q = (p: P2): P2 => [x + p[0] * s * f, y + p[1] * s];
  shape(([[-34, 8], [-14, -8], [-4, -28], [12, -32], [20, -25], [34, -20], [19, -16], [13, 4], [-4, 16]] as P2[]).map(q), "#2b2a3a", { sm: false, w: 4, sh: 0 });
  line([q([-20, 4]), q([4, -2])], "#565470", 3); dot(...q([12, -23]), 2.8 * s, "#fff"); line([q([-2, 16]), q([-2, 25])], INK, 4, false);
};

// ---------------- figures ----------------
export type Entry = { name: string; look: Look; carries: [string | null, string | null]; size: number; keep: string; never: string; source: string };

const thor: Look = {
  skin: "#f2b98d", brow: "#a93a16", browW: 10, glowEyes: "120,220,255", nose: true, pants: "#5b4436", boot: "#3f2c20", sleeve: "#3d7fc1", hand: "#8f9aa6", handR: 12, cuff: "#6b7480", tw: 1.12,
  back() { shape([[-46, 20], [-68, 2], [-52, -8], [-78, -28], [-54, -32], [-66, -62], [-38, -52], [-30, -82], [-8, -60], [16, -84], [24, -56], [50, -62], [46, -30], [56, -6], [40, 24]], "#d9481c", { sm: false, w: 6 }); },
  top() { shape([[-49, -4], [-52, -30], [-30, -54], [-4, -50], [14, -60], [34, -48], [50, -22], [47, -10], [26, -26], [10, -20], [-8, -30], [-24, -16], [-36, -20]], "#d9481c", { sm: false, w: 4, sh: 0.12 }); },
  beard(m) {
    shape([[-44, 6], [-40, 22], [-46, 44], [-30, 58], [-26, 84], [-12, 66], [2, 76], [14, 66], [30, 84], [32, 56], [48, 42], [42, 20], [46, 4], [28, 16], [6, 10], [-22, 16]], "#d9481c", { sm: false, w: 5 });
    m(); line([[-20, 17], [4, 12], [30, 16]], "#a93a16", 9);
    for (const s of [-1, 1]) tube([[s * 26 + 3, 64], [s * 26 + 3, 68]], "#e7b94c", 10, 3, false);
  },
  body() {
    shape([[-46, -12], [46, -12], [56, 20], [32, 13], [4, 22], [-26, 13], [-56, 20]], "#3d7fc1", { sm: false });
    shape(torso(1.12), "#3d7fc1");
    for (const s of [-1, 1]) line([[s * 10, -98], [s * 4, -34]], "#e7b94c", 4, false);
    for (let i = 0; i < 4; i++) line([[-5, -86 + i * 14], [7, -80 + i * 14]], "#e7b94c", 3.5, false);
    shape([[-48, -96], [-34, -114], [0, -106], [34, -114], [48, -96], [34, -84], [18, -92], [0, -82], [-18, -92], [-34, -84]], "#8a6240", { sm: false, w: 4.5 });
    shape([[-46, -34], [46, -34], [47, -11], [-47, -11]], "#6b7480", { sm: false });
    ell(4, -23, 16, 15, "#c7d0da", 4); ell(4, -23, 6.5, 6.5, "#e7b94c", 2);
  },
};

const STONE: P2[] = [[-46, -34], [-22, -50], [22, -52], [48, -32], [52, 6], [36, 42], [0, 54], [-34, 44], [-52, 8]];
const hrungnir: Look = {
  skin: "#a09bb8", brow: "#5f8a45", browW: 14, pants: "#5a5574", boot: "#3f3c54", sleeve: "#8b86a6", hand: "#a09bb8", handR: 17, tw: 1.5, limb: 20, long: 1.12, chunky: true, headPts: STONE,
  back() { /* bare stone */ },
  top() {
    line([[-30, -34], [-16, -20], [-24, -8]], "#4d495f", 4, false); line([[40, 2], [30, 12], [36, 24]], "#4d495f", 4, false);
    shape([[-46, -32], [-22, -54], [4, -48], [26, -56], [47, -32], [22, -38], [2, -32], [-20, -40]], "#6f9a4f", { sm: false, w: 4.5, sh: 0.15 });
  },
  beard(m) { m(); shape([[-22, 40], [-14, 62], [-4, 44], [6, 68], [14, 44], [26, 60], [30, 38]], "#5f8a45", { sm: false, w: 4.5 }); },
  body() {
    for (const s of [-1, 1]) shape([[s * 44, -120], [s * 66, -140], [s * 98, -118], [s * 100, -86], [s * 66, -78]], "#a7a2bd", { sm: false, w: 6 });
    shape([[-70, -104], [-44, -118], [44, -118], [72, -102], [62, -50], [56, 14], [-54, 14], [-62, -50]], "#8b86a6", { sm: false, w: 7 });
    line([[-46, -20], [-30, -34], [-36, -52]], "#4d495f", 4, false); line([[44, -14], [30, -30]], "#4d495f", 4, false);
    glow(2, -62, 62, "255,130,60", 0.85);
    const h: P2[] = []; for (let i = 0; i < 6; i++) { const r = i % 2 ? 12 : 36, a = -Math.PI / 2 + (i * Math.PI) / 3; h.push([2 + r * Math.cos(a), -60 + r * Math.sin(a)]); }
    shape(h, "#ff7a3c", { sm: false, sh: 0 });
  },
};

const odin: Look = {
  skin: "#e9bd97", brow: "#aab0ba", browW: 9, oneEye: true, nose: true, pants: "#3a4258", boot: "#2f2a30", sleeve: "#2f4a7a", hand: "#e9bd97", tw: 0.98,
  cape(p) { const k = p.lean * -40, d = Math.max(0, p.crouch - 14); shape([[-32, -112], [36, -112], [60, -20], [68 + k, 96 - d], [40 + k, 84 - d], [14 + k, 100 - d], [-18 + k, 86 - d], [-48 + k, 102 - d], [-76 + k, 88 - d], [-56, -20]], "#27406b", { sm: false, w: 6 }); },
  back() { shape([[-44, -10], [-56, 30], [-46, 66], [0, 40], [46, 62], [54, 20], [44, -10]], "#c4c9d2"); },
  top() { // broad traveller's hat with a dented flat crown, pulled down over the lost eye
    shape([[-92, -14], [-52, -30], [0, -36], [52, -32], [96, -4], [54, -12], [0, -16], [-52, -12]], "#59627c", { w: 6 });
    shape([[-42, -26], [-40, -56], [-26, -68], [2, -60], [28, -68], [42, -54], [44, -26], [0, -20]], "#59627c", { sm: false, w: 6 });
    line([[-41, -33], [2, -27], [43, -33]], "#c9a24a", 8);
  },
  beard(m) {
    shape([[-42, 8], [-46, 40], [-36, 76], [-14, 100], [4, 120], [16, 98], [36, 74], [48, 36], [44, 6], [26, 20], [4, 14], [-20, 20]], "#d8dce3", { sm: false });
    m(); line([[-20, 18], [4, 13], [30, 18]], "#aab0ba", 9); for (const k of [-16, 4, 22]) line([[k, 46], [k + (4 - k) * 0.3, 88]], "#9aa1ad", 3);
  },
  body() { shape([[-40, 4], [40, 4], [48, 52], [18, 44], [-6, 54], [-48, 48]], "#2f4a7a", { sm: false }); shape(torso(0.98), "#2f4a7a"); line([[-40, -22], [40, -22]], "#c9a24a", 10, false); },
  extra() { raven(-62, -124, 1.3, -1); },
};

const loki: Look = {
  skin: "#f4cda6", brow: "#3a1c18", browW: 6, pants: "#3b2230", boot: "#251720", sleeve: "#8e2f3e", hand: "#f4cda6", tw: 0.78,
  back() { shape([[-44, 16], [-60, 0], [-72, -24], [-54, -24], [-62, -52], [-36, -46], [0, -62], [44, -30], [44, 10]], "#5a2a20", { sm: false }); },
  top() { shape([[-49, -4], [-48, -32], [-22, -54], [14, -58], [46, -36], [72, -54], [64, -28], [46, -14], [28, -30], [-4, -36], [-32, -18]], "#5a2a20", { sm: false, w: 4.5, sh: 0.1 }); },
  beard(m) { m(); for (let i = -2; i < 3; i++) line([[8 + i * 7, 19], [9 + i * 7, 33]], "#b8604a", 3, false); },
  body() {
    const t = torso(0.78);
    shape([[-30, 4], [30, 4], [40, 42], [16, 24], [2, 40], [-14, 22], [-40, 44]], "#8e2f3e", { sm: false });
    shape(t, "#8e2f3e"); clipTo(t, true, () => { shape([[4, -130], [80, -130], [80, 40], [-10, 40]], "#2b2030", { sm: false, w: 0, sh: 0 }); }); shape(t, "rgba(0,0,0,0)", { sh: 0 });
    line([[4, -106], [-5, 8]], "#f0a53a", 4, false); line([[-31, -26], [31, -22]], "#f0a53a", 8, false);
  },
};

/** Loki before the dwarf's needle: no scars. For every story that happens before Thor's hammer was made. */
const lokiClean: Look = { ...loki, beard(m) { m(); } };
/** Loki with his mouth sewn shut: the thread is drawn instead of a mouth, so he cannot open it in any mood */
const lokiSewn: Look = {
  ...loki,
  beard() {
    line([[-14, 26], [-4, 23], [8, 27], [20, 23], [31, 26]], INK, 5);
    for (let i = 0; i < 4; i++) { const x = -8 + i * 11; for (const [col, w] of [[INK, 8], ["#fff1cc", 3.6]] as const) { line([[x - 4, 17], [x + 4, 33]], col, w, false); line([[x + 4, 17], [x - 4, 33]], col, w, false); } }
    line([[33, 27], [42, 36], [39, 50]], INK, 6.5); line([[33, 27], [42, 36], [39, 50]], "#f3e3bd", 3);
  },
};

const zeus: Look = {
  skin: "#e5a878", brow: "#3b2b2e", browW: 9, nose: true, pants: "#e5a878", boot: "#b5791e", sleeve: "#e5a878", hand: "#e5a878", tw: 1.12,
  back() { curls("#3b2b2e", [[-46, 26], [-62, 14], [-60, -10], [-66, -34], [-46, -44], [-30, -66], [0, -62], [28, -66], [50, -40], [48, 10]]); },
  top() {
    shape([[-49, 0], [-50, -28], [-26, -54], [8, -58], [40, -44], [50, -14], [30, -28], [4, -32], [-24, -26], [-38, -8]], "#3b2b2e", { w: 4.5, sh: 0.1 });
    for (let i = 0; i < 7; i++) { const a = Math.PI * (1.08 + i * 0.14); ell(50 * Math.cos(a), 50 * Math.sin(a) + 2, 14, 6.5, "#f0c659", 3.5, a + 1.9); }
  },
  beard(m) {
    shape([[-44, 6], [-46, 30], [-34, 52], [-22, 62], [-10, 58], [2, 72], [14, 58], [28, 62], [40, 46], [48, 24], [44, 4], [28, 18], [6, 12], [-20, 18]], "#3b2b2e");
    m(); line([[-20, 19], [4, 13], [30, 18]], "#5a4448", 8); line([[-22, 34], [-16, 48]], "#8d8490", 4); line([[26, 36], [22, 48]], "#8d8490", 4);
  },
  body(p) {
    shape(torso(1.12), "#e5a878"); line([[-20, -66], [-6, -60], [4, -66]], INK, 3.5); line([[14, -66], [24, -60], [32, -68]], INK, 3.5);
    shape([[-48, -90], [-30, -112], [-8, -106], [30, -52], [48, -30], [54, 58], [26, 46], [4, 62], [-22, 48], [-52, 60], [-48, -20], [8, -24], [-22, -66]], "#f7f3ea", { sm: false });
    line([[-40, -94], [-6, -54], [38, -24]], "#7b3fa0", 7, false); line([[-50, 52], [-22, 40], [4, 54], [26, 38], [52, 50]], "#7b3fa0", 7, false);
    const b = p.belly ?? 0; // after he has swallowed Metis
    if (b > 0.05) { ell(6, -24, 40 + 24 * b, 32 + 18 * b, "#f7f3ea", 5); line([[-30 - 18 * b, -40], [6, -16 + 8 * b], [44 + 18 * b, -38]], "#7b3fa0", 7); line([[20, -42 - 8 * b], [32 + 8 * b, -34 - 4 * b]], "#ffffff", 5); }
  },
};

const poseidon: Look = {
  skin: "#c98f6b", brow: "#17474c", browW: 9, nose: true, pants: "#c98f6b", boot: "#1f6d70", sleeve: "#c98f6b", hand: "#c98f6b", tw: 1.1,
  back() { curls("#1d5a60", [[-44, 30], [-64, 34], [-56, 10], [-74, -2], [-54, -18], [-66, -42], [-36, -46], [-10, -64], [22, -60], [48, -34], [48, 14]]); },
  top() {
    shape([[-49, 0], [-52, -28], [-24, -54], [10, -58], [46, -38], [49, -12], [26, -30], [4, -22], [-14, -32], [-34, -10]], "#1d5a60", { w: 4.5, sh: 0.1 });
    for (let i = 0; i < 5; i++) { const x = -34 + i * 17, u = Math.sin(i * 0.8); shape([[x - 9, -40 - 8 * u], [x, -68 - 10 * u], [x + 9, -40 - 8 * u]], i % 2 ? "#ff8f6b" : "#ffb08e", { sm: false, w: 4, sh: 0 }); }
  },
  beard(m) {
    shape([[-44, 6], [-50, 28], [-36, 42], [-44, 66], [-22, 62], [-20, 86], [-2, 70], [12, 88], [20, 64], [42, 68], [36, 44], [50, 28], [44, 4], [28, 18], [6, 12], [-20, 18]], "#1d5a60");
    m(); line([[-20, 19], [4, 13], [30, 18]], "#123c40", 9);
  },
  body() {
    shape(torso(1.1), "#c98f6b"); line([[-20, -66], [-6, -60], [4, -66]], INK, 3.5); line([[14, -66], [24, -60], [32, -68]], INK, 3.5);
    shape([[-48, -34], [48, -34], [56, 30], [34, 20], [16, 34], [-4, 20], [-24, 34], [-56, 24]], "#2aa39b", { sm: false });
    for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) { const x = -30 + k * 20 + (i % 2) * 8, y = -18 + i * 13; line([[x - 8, y], [x - 4, y + 7], [x + 4, y + 7], [x + 8, y]], "#157570", 3); }
    shape([[-48, -40], [48, -40], [48, -26], [-48, -26]], "#ffd36b", { sm: false, w: 4, sh: 0.15 });
  },
};

const magni: Look = { // Thor's three-night-old son: his father's hair, a swaddling cloth, no beard, no belt, no gloves
  ...thor, glowEyes: undefined, browW: 7, pants: "#f2b98d", boot: "#f2b98d", sleeve: "#f2b98d", hand: "#f2b98d", handR: 8, cuff: undefined, tw: 0.9, limb: 12, long: 0.72,
  back() { shape([[-46, 14], [-60, -4], [-52, -30], [-62, -52], [-36, -50], [-24, -78], [-6, -58], [14, -80], [24, -56], [48, -56], [50, -8]], "#e85a26", { sm: false, w: 6 }); },
  top() { shape([[-48, -14], [-40, -44], [-6, -54], [26, -54], [49, -20], [26, -34], [6, -24], [-14, -36], [-32, -22]], "#e85a26", { sm: false, w: 4, sh: 0.1 }); },
  beard(m) { m(); for (const s of [-1, 1]) ell(4 + s * 32, 16, 8, 5, "rgba(230,90,70,.45)"); },
  body() {
    shape(torso(0.9), "#f2b98d");
    shape([[-40, -34], [40, -34], [44, 12], [18, 30], [-18, 30], [-44, 12]], "#f4efe2"); line([[-36, -22], [-4, 2], [6, 24]], "#c9c0ab", 4); line([[37, -22], [10, 2]], "#c9c0ab", 4); dot(2, 2, 6, "#e7b94c", 3.5);
  },
};

export type CastName = "thor" | "hrungnir" | "odin" | "loki" | "zeus" | "poseidon" | "magni" | "lokiClean" | "lokiSewn" | "lokiFeather" | "lokiMaid" | "thorBride" | "thorBrideUp" | EgyptName | NorseName | WeddingName | FenrirName | GreekName | "zeusCracked" | "zeusBandaged";
export const BIBLE: Record<CastName, Entry> = {
  thor: { name: "Thor", look: thor, carries: [null, "mjolnir"], size: 1, keep: "spiky red hair, forked red beard with two gold rings, huge grey belt, iron gloves, blue tunic, short-handled hammer",
    never: "blond, clean-shaven, winged helmet, red cape, scale armour", source: "Prose Edda, Gylfaginning 21 (hammer, girdle of might, iron gloves). The red beard is from later sagas." },
  hrungnir: { name: "Hrungnir", look: hrungnir, carries: [null, "hone"], size: 1.75, keep: "square stone head, moss for hair and beard, glowing three-cornered heart, whetstone weapon",
    never: "soft skin, horns, a club", source: "Prose Edda, Skaldskaparmal 24 (stone head, three-cornered stone heart, hone)." },
  odin: { name: "Odin", look: odin, carries: [null, "gungnir"], size: 1.04, keep: "broad hat, one eye with a scar, long grey beard, blue cloak, raven on the shoulder, spear",
    never: "pointed wizard hat, metal eye patch, gold armour", source: "General knowledge; not checked against a source yet." },
  loki: { name: "Loki", look: loki, carries: ["net", null], size: 0.98, keep: "red-brown swept hair with two points, half red and half black tunic, sewn-lip scars, fishing net",
    never: "green and gold, horned helmet", source: "Gylfaginning 33 and Reginsmal (net); the Snaptun stone may show his sewn lips." },
  lokiClean: { name: "Loki, lips whole", look: lokiClean, carries: [null, "shears"], size: 0.98, keep: "as Loki, without scars: before the dwarf sewed his mouth", never: "green and gold, horned helmet", source: "Skaldskaparmal (the sewing comes at the end of the story of the hammer)." },
  lokiSewn: { name: "Loki, sewn", look: lokiSewn, carries: [null, null], size: 0.98, keep: "as Loki, five stitches of thick pale thread, loose end", never: "blood", source: "Skaldskaparmal (Brokk sews his lips together)." },
  zeus: { name: "Zeus", look: zeus, carries: ["sceptre", "bolt"], size: 1.05, keep: "dark curly beard with grey streaks, gold laurel, white robe with purple edge, two-ended bolt, eagle sceptre",
    never: "white beard, cloud body", source: "theoi.com (dark beard, bolt, sceptre, eagle)." },
  poseidon: { name: "Poseidon", look: poseidon, carries: [null, "trident"], size: 1.05, keep: "sea-green wavy hair and beard, coral crown, scale kilt, trident", never: "fish tail, Zeus's robe",
    source: "theoi.com (sturdy, dark beard, trident). The coral crown and green hair are our invention." },
  magni: { name: "Magni", look: magni, carries: [null, null], size: 0.62, keep: "Thor's spiky red hair, swaddling cloth with a gold pin, bare feet", never: "beard, hammer, glowing eyes",
    source: "Skaldskaparmal 24 (Thor's son, three nights old). His looks are our invention." },
  lokiFeather: { name: "Loki, feather cloak", look: feathered(loki), carries: [null, null], size: 0.98, keep: "as Loki with his scars, Freyja's cloak of falcon feathers", never: "green and gold, horned helmet", source: "Thrymskvitha 3-8 (he borrows the feather-dress and flies)." },
  lokiMaid: { name: "Loki, the maid", look: maid(loki), carries: [null, "jug"], size: 0.98, keep: "white kerchief with his two hair points sticking out, scars, red dress, white apron", never: "make-up jokes, padding", source: "Thrymskvitha 20 (he goes along as the bride's maid-servant). The clothes are ours." },
  thorBride: { name: "Thor, the bride", look: bride(thor, 1), carries: [null, null], size: 1, keep: "red beard under a sheer veil, iron gloves, flowered red cap, cream dress to the knees, keys, two brooches, Freyja's neck-ring", never: "make-up, padding, high heels", source: "Thrymskvitha 15-19 (veil, necklace, rattling keys, dress to the knees, gems, cap)." },
  thorBrideUp: { name: "Thor, veil lifted", look: bride(thor, 0), carries: [null, null], size: 1, keep: "as the bride, veil thrown back, burning eyes", never: "make-up, padding, high heels", source: "Thrymskvitha 27 (the terrible eyes)." },
  ...EGYPT,
  ...NORSE,
  ...WEDDING,
  ...FENRIR,
  ...GREEKS,
  zeusCracked: { name: "Zeus, split", look: cracked(zeus), carries: [null, null], size: 1.05, keep: "as Zeus, a crack of golden light in the head", never: "blood, a wound", source: "Pindar, Olympian 7; Apollodorus 1.3.6 (the axe). The light is our way to show it without blood." },
  zeusBandaged: { name: "Zeus, bandaged", look: bandaged(zeus), carries: [null, null], size: 1.05, keep: "as Zeus, a linen bandage round the head", never: "blood", source: "Our joke; no source mentions a bandage." },
};
