// The Egyptian cast, built on the toon.ts construction (bean heads, stick limbs, plum thick-thin ink): Atum, Shu, Tefnut,
// Geb, Nut, Thoth, the Moon, the five children, the first humans; the walking Eye, the cobra, Nut arched as the sky, Geb
// lying as the earth; and the effect cards (sneeze spray, teardrops, orbs, halos, question marks, sparkles).
// Characters are drawn in the 600 x 1000 body space (soles at y = 975) shrunk by KD about the soles, so tall crowns,
// feathers and raised arms fit the card; scenes.ts scales the card back up by 1 / KD.
import { Pen, bodyFront, frontGeom, INK, Outfit, Expr, mul, shade, mix, fxBurst, fxPuff } from "./toon";

type P2 = [number, number];
export const KD = 0.72;
const rad = (d: number) => (d * Math.PI) / 180;
const rnd = (seed: number, k: number) => { const x = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const ellPts = (cx: number, cy: number, rx: number, ry: number, a0 = 0, a1 = 360, n = 40): P2[] =>
  Array.from({ length: n + 1 }, (_, i) => { const a = rad(a0 + ((a1 - a0) * i) / n); return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)] as P2; });
const GOLD = "#e2b24c", TURQ = "#2f9a9a", LAPIS = "#2f4fa0", LINEN = "#f4efe2", LK = rad(-120);

// ---------------- cast ----------------
export type Who = "atum" | "shu" | "tefnut" | "geb" | "nut" | "nutP" | "thoth" | "moon" | "osiris" | "horus" | "set" | "isis" | "nephthys" | "gebC" | "nutC" | "priest";
type Look = Outfit & {
  kilt?: string; collar?: string; goatee?: string; wig?: string; stripe?: string; pschent?: boolean; white?: boolean; feather?: boolean; disc?: boolean;
  lioness?: boolean; ibis?: boolean; falcon?: boolean; seth?: boolean; lunar?: boolean; goose?: boolean; leaves?: boolean; stars?: boolean; belly?: boolean; throne?: boolean; house?: boolean;
};
const bare = (skin: string): Pick<Look, "jacket" | "pants" | "boots" | "skin" | "buttons"> => ({ jacket: skin, pants: shade(skin, 0.72), boots: shade(skin, 0.86), skin, buttons: "none" });
const gown = (skin: string, dress: string): Pick<Look, "jacket" | "pants" | "boots" | "skin" | "buttons" | "dress"> => ({ jacket: dress, pants: shade(skin, 0.72), boots: GOLD, skin, buttons: "none", dress });
export const LOOKS: Record<Who, Look> = {
  // the creator and sun god: double crown of Egypt, gold collar, curved false beard
  atum: { ...bare("#d9965a"), hat: null, kilt: LINEN, collar: GOLD, goatee: "#2f4fa0", pschent: true, build: "stout" },
  // air: slim, sky-blue kilt, one tall ostrich feather on his head
  shu: { ...bare("#e3a870"), hat: null, kilt: "#8fc8e8", collar: TURQ, wig: "#1f2438", feather: true },
  // moisture: a lioness with a sun disc, sea-green gown
  tefnut: { ...gown("#e0ad62", "#2f9a8a"), hat: null, collar: GOLD, lioness: true, disc: true },
  // earth: green-skinned, leaf marks, his goose on his head
  geb: { ...bare("#6fa84e"), hat: null, kilt: "#c99a5a", collar: "#8a5a34", wig: "#2e3a22", leaves: true, goose: true, build: "stout" },
  // sky: deep blue gown covered in stars
  nut: { ...gown("#6f8fd6", "#24367e"), hat: null, collar: GOLD, wig: "#141a3c", stars: true },
  nutP: { ...gown("#6f8fd6", "#24367e"), hat: null, collar: GOLD, wig: "#141a3c", stars: true, belly: true },
  // wisdom: the ibis head, long curved beak
  thoth: { ...bare("#c4d3dc"), jacket: "#c4d3dc", hat: null, kilt: LINEN, collar: LAPIS, wig: "#2f4fa0", stripe: GOLD, ibis: true },
  // the Moon: a pale round face with craters, silver-blue gown
  moon: { ...gown("#f2f0e2", "#8f9fd0"), hat: null, collar: "#cfd6ea", lunar: true },
  osiris: { ...bare("#5f9a58"), jacket: "#e4d3ac", hat: null, white: true, goatee: "#1f2438", collar: GOLD, build: "kid" },
  horus: { ...bare("#c99a62"), hat: null, kilt: LINEN, collar: TURQ, wig: "#1f2438", falcon: true, build: "kid" },
  set: { ...bare("#b8583e"), hat: null, kilt: "#3a2a30", collar: "#8a2a2a", seth: true, build: "kid" },
  isis: { ...gown("#dba06a", "#d0453c"), hat: null, collar: GOLD, wig: "#1a1a26", throne: true, build: "kid" },
  nephthys: { ...gown("#dba06a", "#8a4a9a"), hat: null, collar: TURQ, wig: "#1a1a26", house: true, build: "kid" },
  gebC: { ...bare("#6fa84e"), hat: null, kilt: "#c99a5a", wig: "#2e3a22", leaves: true, build: "kid" },
  nutC: { ...gown("#6f8fd6", "#24367e"), hat: null, wig: "#141a3c", stars: true, build: "kid" },
  priest: { ...bare("#c8895a"), hat: null, kilt: LINEN, collar: TURQ },
};
const SKINS = ["#c8895a", "#a86a42", "#dba06a", "#8a5636", "#c27c4c"];
/** the first humans and later Egyptians: linen kilts / dresses, black bobs */
export const humanLook = (v: number): Look => {
  const sk = SKINS[v % 5];
  return v % 2 ? { ...gown(sk, LINEN), boots: shade(sk, 0.86), hat: null, wig: "#1f1a1e", collar: TURQ } : { ...bare(sk), hat: null, kilt: LINEN, wig: v % 4 ? "#1f1a1e" : undefined };
};

export type Hold = "eye" | "finger" | "staff" | "piece" | "orb" | "scroll" | "pointer";
export type Pose = {
  expr?: Expr; mode?: "stand" | "stroll"; phase?: number; facing?: -1 | 0 | 1; blink?: number; wave?: number; wave2?: number; armsUp?: boolean; shrug?: boolean; look?: number;
  light: number; seed: number; hold?: Hold | null;
  /** sweat drop, streaming tears */
  extra?: "sweat" | "tears" | null;
  /** Atum has taken his (canvas-right) eye out */
  eyeOut?: boolean;
  /** the cobra on Atum's brow: 0 none, 1 worn (its hood sways with `sway`) */
  uraeus?: boolean; sway?: number;
  /** how much of the Moon's light is gone 0..1 */
  dark?: number;
};
type G = ReturnType<typeof frontGeom>;

const kiltOn = (p: Pen, c: string, g: G) => {
  const { torsoBot, HH, Ta, tcx, u } = g, y0 = torsoBot - 0.34 * HH, y1 = torsoBot + 0.42 * HH;
  const k: P2[] = [[tcx - 0.97 * Ta, y0], [tcx + 0.97 * Ta, y0], [tcx + 1.12 * Ta, y1 - 0.05 * HH], [tcx + 0.3 * Ta, y1 + 0.03 * HH], [tcx - 1.12 * Ta, y1 - 0.05 * HH]];
  p.shadedFill(k, c, mul(c, [0.8, 0.78, 0.86]), LK, Ta, 0.35); p.poly(k, null, 4 * u);
  for (let i = -2; i <= 2; i++) p.stroke([[tcx + i * 0.3 * Ta, y0 + 0.16 * HH], [tcx + i * 0.38 * Ta, y1 - 0.08 * HH]], 1.6 * u, mix(c, INK, 0.3));
  p.band([[tcx - 0.97 * Ta, y0 + 0.03 * HH], [tcx + 0.97 * Ta, y0 + 0.03 * HH]], GOLD, 6 * u, 1.6 * u);
};
const collarOn = (p: Pen, c: string, g: G) => {
  const { chin, HH, Ta, tcx, u } = g, r = Math.min(0.8 * Ta, 0.4 * g.W);
  const out = ellPts(tcx, chin - 0.03 * HH, r, 0.34 * HH, 0, 180);
  p.poly(out, c, 3 * u);
  p.poly(ellPts(tcx, chin - 0.03 * HH, r * 0.78, 0.25 * HH, 0, 180), c === GOLD ? TURQ : GOLD, 1.8 * u);
  p.poly(ellPts(tcx, chin - 0.03 * HH, r * 0.55, 0.16 * HH, 0, 180), "#c4483c", 1.8 * u);
};
const wigOn = (p: Pen, c: string, g: G, stripe?: string) => {
  const { hc, H, HH, u, chin } = g, a = H.a, b = H.b;
  const v = ellPts(300, hc - 0.16 * b, 1.13 * a, 0.98 * b, 180, 360);
  v.push([300 + 1.2 * a, chin + 0.12 * HH], [300 + 0.84 * a, chin + 0.14 * HH], [300 + 0.8 * a, hc - 0.62 * b], [300 - 0.8 * a, hc - 0.62 * b], [300 - 0.84 * a, chin + 0.14 * HH], [300 - 1.2 * a, chin + 0.12 * HH]);
  p.shadedFill(v, c, mul(c, [0.7, 0.7, 0.78]), LK, a, 0.35);
  if (stripe) for (let i = 0; i < 5; i++) for (const s of [-1, 1]) p.stroke([[300 + s * 0.86 * a, hc - 0.35 * b + i * 0.32 * b], [300 + s * 1.13 * a, hc - 0.3 * b + i * 0.32 * b]], 3.4 * u, stripe);
  p.poly(v, null, 4 * u);
  p.band([[300 - 0.98 * a, hc - 0.68 * b], [300 + 0.98 * a, hc - 0.68 * b]], stripe ?? GOLD, 4 * u, 1.4 * u);
};
/** the gods' plaited false beard: a slim tapering braid whose tip curls forward */
const goateeOn = (p: Pen, c: string, g: G, facing: number) => {
  const { chin, HH, u } = g, x = 300 + 5 * u * facing, y = chin - 0.03 * HH, l = 0.3 * HH, L: P2[] = [], R: P2[] = [];
  for (let i = 0; i <= 10; i++) { const t = i / 10, cx = x + 9 * u * t * t * t, w = (5.6 - 2.6 * t) * u; L.push([cx - w, y + l * t]); R.push([cx + w, y + l * t - 3 * u * t]); }
  p.poly([...L, [x + 13 * u, y + l + 1.5 * u], ...R.reverse()], c, 2.8 * u);
  for (let i = 1; i < 5; i++) { const t = i / 5.4, cx = x + 9 * u * t * t * t, w = (4 - 2 * t) * u; p.stroke([[cx - w, y + l * t - 2 * u], [cx, y + l * t + 1.5 * u], [cx + w, y + l * t - 2 * u]], 1.3 * u, "#7d8fc4"); }
};
/** the double crown: red crown with its tall back piece and curl, the white bulb inside */
const pschentOn = (p: Pen, g: G) => {
  const { hc, H, HH, u } = g, a = H.a, b = H.b, y0 = hc - 0.6 * b, RED = "#c8402f", WH = "#f6f1e4";
  const bulb: P2[] = [[300 - 0.52 * a, y0 - 0.3 * HH], [300 - 0.42 * a, y0 - 0.66 * HH], [300 - 0.2 * a, y0 - 0.98 * HH], [300 - 0.13 * a, y0 - 1.12 * HH], [300, y0 - 1.18 * HH], [300 + 0.13 * a, y0 - 1.12 * HH], [300 + 0.2 * a, y0 - 0.98 * HH], [300 + 0.42 * a, y0 - 0.66 * HH], [300 + 0.52 * a, y0 - 0.3 * HH]];
  p.shadedFill(bulb, WH, "#cfc6b4", LK, a, 0.3); p.poly(bulb, null, 4 * u);
  const red: P2[] = [[300 - 1.04 * a, y0 + 0.02 * HH], [300 - 1.0 * a, y0 - 0.42 * HH], [300 - 0.5 * a, y0 - 0.36 * HH], [300 + 0.6 * a, y0 - 0.4 * HH], [300 + 0.7 * a, y0 - 0.98 * HH], [300 + 0.98 * a, y0 - 1.0 * HH], [300 + 1.04 * a, y0 + 0.02 * HH]];
  p.shadedFill(red, RED, mul(RED, [0.7, 0.62, 0.72]), LK, a, 0.35); p.poly(red, null, 4 * u);
  { const cl: P2[] = [[300 + 0.55 * a, y0 - 0.42 * HH], [300 + 0.34 * a, y0 - 0.6 * HH]], cx = 300 + 0.12 * a, cy = y0 - 0.7 * HH; // the crown's coil
    for (let i = 0; i <= 22; i++) { const q2 = i / 22, an = 0.7 - q2 * 8.6, rr = (0.24 - 0.17 * q2) * a; cl.push([cx + Math.cos(an) * rr, cy + Math.sin(an) * rr]); }
    p.stroke(cl, 6.4 * u); p.stroke(cl, 3.2 * u, GOLD); }
  p.band([[300 - 1.04 * a, y0], [300 + 1.04 * a, y0]], GOLD, 6 * u, 1.8 * u);
};
const whiteOn = (p: Pen, g: G) => {
  const { hc, H, HH, u } = g, a = H.a, y0 = hc - 0.55 * H.b;
  const c: P2[] = [[300 - 1.02 * a, y0], [300 - 0.86 * a, y0 - 0.4 * HH], [300 - 0.4 * a, y0 - 0.78 * HH], [300 - 0.18 * a, y0 - 1.0 * HH], [300, y0 - 1.07 * HH], [300 + 0.18 * a, y0 - 1.0 * HH], [300 + 0.4 * a, y0 - 0.78 * HH], [300 + 0.86 * a, y0 - 0.4 * HH], [300 + 1.02 * a, y0]];
  p.shadedFill(c, "#f6f1e4", "#cfc6b4", LK, a, 0.3); p.poly(c, null, 4 * u);
  for (const s of [-1, 1]) { const f: P2[] = [[300 + s * 0.95 * a, y0 - 0.02 * HH], [300 + s * 1.3 * a, y0 - 0.4 * HH], [300 + s * 1.1 * a, y0 - 0.78 * HH], [300 + s * 0.72 * a, y0 - 0.5 * HH]]; p.poly(f, "#d9a441", 3 * u); p.stroke([[300 + s * 0.95 * a, y0 - 0.06 * HH], [300 + s * 1.05 * a, y0 - 0.66 * HH]], 2 * u); }
};
const featherOn = (p: Pen, g: G) => {
  const { hc, H, HH, u } = g, y0 = hc - 0.85 * H.b, x = 300;
  const f: P2[] = [[x - 5 * u, y0], [x - 20 * u, y0 - 0.4 * HH], [x - 17 * u, y0 - 0.8 * HH], [x + 2 * u, y0 - 1.0 * HH], [x + 26 * u, y0 - 0.96 * HH], [x + 30 * u, y0 - 0.82 * HH], [x + 18 * u, y0 - 0.7 * HH], [x + 17 * u, y0 - 0.35 * HH], [x + 5 * u, y0]];
  p.shadedFill(f, "#fbf8f0", "#cfd8e6", LK, 30 * u, 0.3); p.poly(f, null, 3.6 * u);
  p.stroke([[x, y0], [x - 1 * u, y0 - 0.5 * HH], [x + 8 * u, y0 - 0.88 * HH]], 2.4 * u, "#8a7a5a");
  for (let i = 1; i < 6; i++) p.stroke([[x - 2 * u, y0 - i * 0.14 * HH], [x - 13 * u, y0 - i * 0.14 * HH - 7 * u]], 1.6 * u, "#a9b4c6");
};
const discOn = (p: Pen, g: G, y = -1.0) => { const { hc, H, u } = g; p.ell(300, hc + y * H.b - 26 * u, 29 * u, 29 * u, "#f0913a", 4 * u); p.ell(292, hc + y * H.b - 33 * u, 14 * u, 13 * u, "#ffc266", 0); };
const lionessBack = (p: Pen, g: G) => { const { hc, H, u } = g; for (const s of [-1, 1]) { p.ell(300 + s * 0.8 * H.a, hc - 0.76 * H.b, 19 * u, 19 * u, "#e0ad62", 4.5 * u); p.ell(300 + s * 0.8 * H.a, hc - 0.74 * H.b, 10 * u, 11 * u, "#b8763e", 0); } };
const lionessOn = (p: Pen, g: G, facing: number) => {
  const { hc, u } = g, x = 300 + 8 * u * facing;
  p.poly([[x - 9 * u, hc + 7 * u], [x + 9 * u, hc + 7 * u], [x, hc + 15 * u]], "#5a2f2a", 2.4 * u);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) p.stroke([[x + s * 17 * u, hc + (13 + i * 5) * u], [x + s * 38 * u, hc + (9 + i * 8) * u]], 1.8 * u);
};
const ibisOn = (p: Pen, g: G, facing: number) => {
  const { hc, u } = g, s = facing || 1, x = 300 + 5 * u * facing;
  p.ell(x, hc + 20 * u, 19 * u, 13 * u, "#c4d3dc", 0);
  // centre line: a quarter-circle-like sickle (x out, y down), width tapering to the tip
  const top: P2[] = [], bot: P2[] = [], mid: P2[] = [], N = 20;
  const C = (t: number): P2 => [x + s * 80 * Math.sin(t * 1.35) * u, hc + (17 + 80 * (1 - Math.cos(t * 1.35))) * u];
  for (let i = 0; i <= N; i++) {
    const t = i / N, a = C(Math.max(0, t - 0.02)), b = C(Math.min(1, t + 0.02)), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, w = (9.5 * Math.pow(1 - t, 0.8) + 2) * u, c = C(t);
    top.push([c[0] + (dy / l) * w, c[1] - (dx / l) * w]); bot.push([c[0] - (dy / l) * w, c[1] + (dx / l) * w]); mid.push(c);
  }
  p.ell(x, hc + 17 * u, 10.5 * u, 11 * u, "#4a4454", 3.4 * u);
  p.poly([...top, ...bot.reverse()], "#4a4454", 3.4 * u); p.ell(x + s * 2 * u, hc + 17 * u, 9 * u, 9.3 * u, "#4a4454", 0);
  p.stroke(mid.slice(1, N - 3), 2 * u, "#1c1822");
  p.ell(x + s * 8 * u, hc + 13 * u, 2.6 * u, 1.8 * u, "#1c1822", 0);
};
const falconOn = (p: Pen, g: G, facing: number) => {
  const { hc, u } = g, x = 300 + 8 * u * facing;
  p.ell(x, hc + 20 * u, 17 * u, 12 * u, "#c99a62", 0);
  p.poly([[x - 12 * u, hc + 8 * u], [x + 12 * u, hc + 8 * u], [x + 7 * u, hc + 24 * u], [x, hc + 34 * u], [x - 7 * u, hc + 24 * u]], "#e8b23c", 3 * u);
  p.ell(x, hc + 26 * u, 4 * u, 6 * u, "#3a3038", 0);
  for (const s of [-1, 1]) p.poly([[x + s * 15 * u, hc + 9 * u], [x + s * 25 * u, hc + 9 * u], [x + s * 22 * u, hc + 32 * u]], "#4a3128", 0);
};
const sethBack = (p: Pen, g: G) => { const { hc, H, HH, u } = g; for (const s of [-1, 1]) { const x = 300 + s * 0.6 * H.a, y = hc - 0.7 * H.b; p.poly([[x - 10 * u, y], [x + 10 * u, y], [x + s * 8 * u + 15 * u, y - 0.72 * HH], [x + s * 8 * u - 15 * u, y - 0.72 * HH]], "#8a3a2c", 4 * u); } };
const sethOn = (p: Pen, g: G, facing: number) => {
  const { hc, u } = g, s = facing || 1, x = 300 + 6 * u * facing;
  const sn: P2[] = [[x - 12 * u, hc + 6 * u], [x + 12 * u, hc + 4 * u], [x + s * 26 * u, hc + 26 * u], [x + s * 24 * u, hc + 47 * u], [x + s * 6 * u, hc + 44 * u], [x - s * 10 * u, hc + 24 * u]];
  p.shadedFill(sn, "#cc6547", "#a34a35", LK, 30 * u, 0.3); p.poly(sn, null, 3.4 * u);
  p.dot(x + s * 19 * u, hc + 39 * u, 3 * u); p.stroke([[x + s * 6 * u, hc + 40 * u], [x + s * 14 * u, hc + 36 * u]], 2 * u);
};
const lunarOn = (p: Pen, g: G, dark: number) => {
  const { hc, H, u } = g, a = H.a, b = H.b;
  for (const [x, y, r] of [[-0.55, -0.55, 11], [0.5, -0.66, 8], [0.66, 0.34, 9], [-0.6, 0.45, 7], [0.05, -0.8, 5]] as const) p.ell(300 + x * a, hc + y * b, r * u, r * 0.85 * u, "#d9d4bc", 0);
  if (dark > 0) {
    const w = 2 * a * dark, disc = ellPts(300, hc, a * 0.985, b * 0.985);
    p.clip(disc, () => { const s: P2[] = [[300 - 1.3 * a, hc - 1.3 * b]]; for (let i = 0; i <= 20; i++) { const t = -1 + i / 10; s.push([300 - a + w * (1.0 - 0.0 * t) - 0.5 * a * (1 - Math.sqrt(Math.max(0, 1 - t * t))) , hc + t * 1.1 * b]); } s.push([300 - 1.3 * a, hc + 1.3 * b]); p.poly(s, "rgba(44,52,110,0.72)", 0); });
  }
};
const gooseOn = (p: Pen, g: G) => {
  const { hc, H, u } = g, y = hc - H.b - 14 * u, x = 300;
  const b = ellPts(x + 4 * u, y - 8 * u, 34 * u, 20 * u); p.shadedFill(b, "#f4f0e6", "#c9c2b2", LK, 34 * u, 0.3); p.poly(b, null, 3.4 * u);
  p.band([[x - 20 * u, y - 14 * u], [x - 32 * u, y - 34 * u], [x - 28 * u, y - 52 * u]], "#f4f0e6", 10 * u, 2.6 * u, "round");
  p.ell(x - 30 * u, y - 56 * u, 11 * u, 9 * u, "#f4f0e6", 3 * u); p.poly([[x - 39 * u, y - 59 * u], [x - 56 * u, y - 52 * u], [x - 39 * u, y - 50 * u]], "#f09a2c", 2.4 * u); p.dot(x - 32 * u, y - 58 * u, 2.4 * u);
  p.poly([[x + 6 * u, y - 14 * u], [x + 46 * u, y - 24 * u], [x + 28 * u, y + 2 * u]], "#d9d2c2", 2.6 * u);
};
const leavesOn = (p: Pen, g: G) => { const { chin, HH, Ta, tcx, u, hc, H } = g; for (const [x, y, r] of [[-0.5, 0.52, 20], [0.45, 0.6, -30], [0.0, 0.72, 10]] as const) p.ell(tcx + x * Ta, chin + y * HH, 9 * u, 4 * u, "#3f7a34", 1.6 * u, 0, 360, r); p.ell(300 + 0.7 * H.a, hc + 0.42 * H.b, 7 * u, 3.4 * u, "#3f7a34", 1.4 * u, 0, 360, -40); };
const star = (p: Pen, x: number, y: number, r: number, c = "#ffe28a") => { const s: P2[] = []; for (let i = 0; i < 10; i++) { const a = rad(-90 + i * 36), q = i % 2 ? r * 0.42 : r; s.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); } p.poly(s, c, 0); };
const starsOn = (p: Pen, g: G) => { const { chin, HH, W, u } = g, bot = 975 - 0.42 * HH; for (let i = 0; i < 12; i++) { const y = chin + 0.42 * HH + ((bot - chin - 0.5 * HH) * i) / 12, w = W * (0.2 + (0.2 * i) / 12); star(p, 300 + (i % 2 ? 1 : -1) * w * (0.35 + 0.6 * rnd(i, 3)), y, (5.5 + 3 * rnd(i, 4)) * u); } };
const bellyOn = (p: Pen, g: G, facing: number) => { const { torsoBot, HH, W, u } = g, x = 300 + 12 * u * facing, y = torsoBot - 0.18 * HH, b = ellPts(x, y, 0.47 * W, 0.44 * HH); p.shadedFill(b, "#2e4494", "#1a2860", LK, 0.47 * W, 0.35); p.poly(b, null, 4.5 * u); for (const [dx, dy, r] of [[-20, -14, 7], [16, -20, 6], [2, 6, 8], [26, 10, 6], [-24, 18, 6], [6, 28, 5]] as const) star(p, x + dx * u, y + dy * u, r * u); };
const throneOn = (p: Pen, g: G) => { const { hc, H, u } = g, y = hc - 1.05 * H.b; p.poly([[300 - 24 * u, y], [300 - 24 * u, y - 62 * u], [300 - 6 * u, y - 62 * u], [300 - 6 * u, y - 30 * u], [300 + 24 * u, y - 30 * u], [300 + 24 * u, y]], GOLD, 3.6 * u); };
const houseOn = (p: Pen, g: G) => { const { hc, H, u } = g, y = hc - 1.05 * H.b; p.poly([[300 - 15 * u, y], [300 - 15 * u, y - 40 * u], [300 + 15 * u, y - 40 * u], [300 + 15 * u, y]], GOLD, 3.4 * u); p.poly([[300 - 12 * u, y - 42 * u], [300 - 26 * u, y - 64 * u], [300 + 26 * u, y - 64 * u], [300 + 12 * u, y - 42 * u]], "#d9853c", 3.4 * u); };

/** a rearing cobra, base of the neck at (x, y); r = head-to-base height */
export const cobraShape = (p: Pen, x: number, y: number, r: number, sway = 0, angry = true) => {
  const k = r / 100, sx = sway * 10 * k, C = "#3f9a6a";
  const hood: P2[] = [[x - 12 * k, y], [x - 20 * k + sx * 0.4, y - 26 * k], [x - 36 * k + sx, y - 56 * k], [x - 27 * k + sx, y - 86 * k], [x + sx, y - 100 * k], [x + 27 * k + sx, y - 86 * k], [x + 36 * k + sx, y - 56 * k], [x + 20 * k + sx * 0.4, y - 26 * k], [x + 12 * k, y]];
  p.shadedFill(hood, C, mul(C, [0.62, 0.66, 0.78]), LK, 36 * k, 0.35); p.poly(hood, null, 5 * k);
  p.poly([[x - 7 * k, y], [x - 12 * k + sx, y - 58 * k], [x + 12 * k + sx, y - 58 * k], [x + 7 * k, y]], "#e8c45a", 0);
  for (let i = 0; i < 5; i++) p.stroke([[x - 9 * k + sx * (i / 5), y - (6 + i * 11) * k], [x + 9 * k + sx * (i / 5), y - (6 + i * 11) * k]], 2.4 * k, "#a8782c");
  const hy = y - 90 * k; p.ell(x + sx, hy, 21 * k, 17 * k, C, 5 * k);
  for (const s of [-1, 1]) { p.ell(x + sx + s * 9 * k, hy - 1 * k, 6 * k, 6 * k, "#fff2b0", 2 * k); p.dot(x + sx + s * 8 * k, hy, 2.6 * k); if (angry) p.stroke([[x + sx + s * 17 * k, hy - 12 * k], [x + sx + s * 3 * k, hy - 5 * k]], 4 * k); }
  p.stroke([[x + sx, hy + 12 * k], [x + sx, hy + 22 * k]], 2.6 * k, "#d8344a");
};

const holdAt = (p: Pen, what: Hold, hx: number, hy: number, u: number) => {
  switch (what) {
    case "eye": eyeBall(p, hx, hy - 26 * u, 27 * u, "calm"); break;
    case "finger": p.stroke([[hx, hy], [hx + 2 * u, hy - 18 * u]], 4.5 * u); break;
    case "staff": p.band([[hx, hy + 150 * u], [hx, hy - 100 * u]], GOLD, 5 * u, 1.5 * u, "round"); p.poly([[hx - 4 * u, hy - 96 * u], [hx + 24 * u, hy - 112 * u], [hx + 6 * u, hy - 118 * u], [hx - 10 * u, hy - 108 * u]], GOLD, 2.4 * u); break;
    case "piece": p.poly([[hx - 12 * u, hy - 4 * u], [hx + 12 * u, hy - 4 * u], [hx + 6 * u, hy - 26 * u], [hx - 6 * u, hy - 26 * u]], "#e8743c", 2.6 * u); p.ell(hx, hy - 30 * u, 8 * u, 7 * u, "#e8743c", 2.6 * u); break;
    case "orb": p.ell(hx, hy - 22 * u, 17 * u, 17 * u, "#fdfbe6", 2.6 * u); p.ell(hx - 4 * u, hy - 27 * u, 6 * u, 5 * u, "#ffffff", 0); break;
    case "scroll": p.poly([[hx - 26 * u, hy - 44 * u], [hx + 26 * u, hy - 44 * u], [hx + 26 * u, hy + 4 * u], [hx - 26 * u, hy + 4 * u]], "#efe0b4", 2.6 * u); for (let i = 0; i < 4; i++) p.stroke([[hx - 17 * u, hy - 34 * u + i * 9 * u], [hx + (i % 2 ? 8 : 17) * u, hy - 34 * u + i * 9 * u]], 1.8 * u, "#6a5434"); for (const y of [-44, 4]) p.band([[hx - 30 * u, hy + y * u], [hx + 30 * u, hy + y * u]], "#c99a4a", 6 * u, 1.6 * u, "round"); break;
    case "pointer": p.band([[hx - 4 * u, hy + 24 * u], [hx + 34 * u, hy - 92 * u]], "#8a5a34", 4 * u, 1.3 * u, "round"); break;
  }
  p.dot(hx, hy, 5.5 * u);
};

/** a whole character with this short's overlays */
export const drawWho = (p: Pen, o: Look, s: Pose) => {
  const gx = p.g; gx.save(); gx.translate(300, 975); gx.scale(KD, KD); gx.translate(-300, -975);
  const facing = s.facing ?? 0, g = frontGeom(o, s.seed, facing), { H, u, hc } = g;
  const wave = s.wave ?? (s.hold ? 0.55 : undefined);
  if (o.seth) sethBack(p, g);
  if (o.lioness) lionessBack(p, g);
  bodyFront(p, o, { mode: s.mode ?? "stand", phase: s.phase ?? 0, expr: s.expr ?? "neutral", facing, blink: s.blink ?? 0, wave, wave2: s.wave2, armsUp: s.armsUp, shrug: s.shrug, look: s.look ?? 0, light: s.light, seed: s.seed, lift: 40 });
  if (o.kilt) kiltOn(p, o.kilt, g);
  if (o.stars) starsOn(p, g);
  if (o.belly) bellyOn(p, g, facing);
  if (o.leaves) leavesOn(p, g);
  if (o.collar) { p.g.save(); collarOn(p, o.collar, g); p.g.restore(); redrawChin(p, o, g, s.light); }
  if (o.lunar) lunarOn(p, g, s.dark ?? 0);
  if (o.falcon) falconOn(p, g, facing);
  if (o.seth) sethOn(p, g, facing);
  if (o.lioness) lionessOn(p, g, facing);
  if (s.eyeOut) { const x = 300 + 7 * u * facing + 13 * u; p.ell(x, hc, 13 * u, 11 * u, o.skin!, 0); p.arc(x, hc - 3 * u, 9 * u, 6 * u, 20, 160, 3.8 * u); }
  if (o.goatee) goateeOn(p, o.goatee, g, facing);
  if (o.wig) wigOn(p, o.wig, g, o.stripe);
  if (o.ibis) ibisOn(p, g, facing);
  if (o.pschent) pschentOn(p, g);
  if (o.white) whiteOn(p, g);
  if (o.feather) featherOn(p, g);
  if (o.disc) discOn(p, g);
  if (o.goose) gooseOn(p, g);
  if (o.throne) throneOn(p, g);
  if (o.house) houseOn(p, g);
  if (s.uraeus) cobraShape(p, 300, hc - 0.5 * H.b, 62 * u, s.sway ?? 0);
  if (s.hold) { const [hx, hy] = g.waveHand(wave ?? 0.55); holdAt(p, s.hold, hx, hy, u); }
  if (s.extra === "sweat") p.ell(300 + 0.98 * H.a, hc - 0.4 * H.b, 5 * u, 8 * u, "#9fd4ff", 2.2 * u);
  if (s.extra === "tears") for (const sd of [-1, 1]) { const x = 300 + 7 * u * facing + sd * 15 * u; p.poly([[x - 4 * u, hc + 5 * u], [x + 4 * u, hc + 5 * u], [x + sd * 4 * u + 6 * u, hc + 0.9 * H.b], [x + sd * 4 * u - 6 * u, hc + 0.9 * H.b]], "#8fd0ff", 2.2 * u); p.stroke([[x, hc + 9 * u], [x + sd * 3 * u, hc + 0.78 * H.b]], 2 * u, "#e6f6ff"); }
  gx.restore();
};
/** the collar is painted over the torso; put the bottom of the head back on top of it */
const redrawChin = (p: Pen, o: Look, g: G, light: number) => {
  const { hc, H, u } = g, jaw = ellPts(300, hc, H.a * 0.93, H.b * 0.985, 38, 142);
  p.stroke(jaw, 5 * u); // same two-tone shading as the head, clipped to the chin, so no seam crosses the cheek
  const pt = ellPts(300, hc, H.a * 0.9, H.b * 0.955, 40, 140); p.g.save(); p.g.beginPath(); pt.forEach(([x, y], i) => (i ? p.g.lineTo(x, y) : p.g.moveTo(x, y))); p.g.closePath(); p.g.clip();
  p.shadedFill(ellPts(300, hc, H.a, H.b), o.skin!, mul(o.skin!, [0.96, 0.86, 0.84]), light, H.a); p.g.restore();
};

// ---------------- the Eye ----------------
export type EyeMood = "calm" | "happy" | "shock" | "angry" | "determined";
/** the eyeball of Atum with the kohl marking of the Eye of Ra */
export const eyeBall = (p: Pen, x: number, y: number, r: number, mood: EyeMood, look = 0) => {
  const C = mood === "angry" ? "#ffd9cf" : "#fdfaf0", b = ellPts(x, y, r, r * 0.95);
  p.shadedFill(b, C, mix(C, "#a9a2c0", 0.45), LK, r, 0.35); p.poly(b, null, r * 0.075);
  if (mood === "angry") for (let i = 0; i < 9; i++) { const a = rad(i * 40 + 12), q = 0.62 + 0.1 * (i % 2); p.stroke([[x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.86], [x + Math.cos(a + 0.12) * r * 0.76, y + Math.sin(a + 0.12) * r * 0.72], [x + Math.cos(a - 0.06) * r * q, y + Math.sin(a - 0.06) * r * q]], r * 0.035, "#d8344a"); }
  const ir = mood === "shock" ? 0.3 : 0.45, ix = x + look * r * 0.22;
  p.ell(ix, y + r * 0.04, r * ir, r * ir, mood === "angry" ? "#d8542c" : "#e09a2c", r * 0.06); p.ell(ix, y + r * 0.04, r * ir * 0.52, r * ir * 0.52, INK, 0); p.ell(ix - r * 0.13, y - r * 0.12, r * 0.09, r * 0.09, "#ffffff", 0);
  const lid = (k: number, tilt: number) => p.clip(b, () => { const yy = y - r + 2 * r * k; p.poly([[x - 1.2 * r, y - 1.3 * r], [x + 1.2 * r, y - 1.3 * r], [x + 1.2 * r, yy - tilt * r], [x, yy + tilt * r], [x - 1.2 * r, yy - tilt * r]], "#c98a50", r * 0.075); });
  if (mood === "calm") lid(0.2, 0); if (mood === "determined") lid(0.24, 0.1); if (mood === "angry") lid(0.24, 0.2);
  if (mood === "happy") { lid(0.16, -0.06); p.clip(b, () => p.ell(x, y + 1.25 * r, r * 1.3, r * 0.72, "#c98a50", r * 0.075)); }
};
/** Atum's eye on its own two legs; lantern = carries a light, phase = walk cycle */
export const drawEye = (p: Pen, s: { mood: EyeMood; phase?: number; lantern?: boolean; look?: number; armsUp?: boolean; flare?: number }) => {
  const x = 300, r = 150, ph = (s.phase ?? 0) * Math.PI * 2, bob = s.phase !== undefined ? 14 * Math.cos(2 * ph) : 0, y = 620 + bob;
  [-1, 1].forEach((sd, i) => { const up = s.phase !== undefined ? Math.max(0, Math.sin(ph + i * Math.PI)) * 46 : 0, fy = 962 - up; p.stroke([[x + sd * 48, y + r * 0.8], [x + sd * 60, (y + r + fy) / 2], [x + sd * 56, fy]], 15, "#5a3a30"); p.stroke([[x + sd * 48, fy], [x + sd * 48 + 46, fy + 2]], 20, "#5a3a30"); });
  const arm = (sd: number, hx: number, hy: number) => { p.stroke([[x + sd * r * 0.9, y + 30], [x + sd * (r + 44), (y + 30 + hy) / 2 + 10], [hx, hy]], 13, "#5a3a30"); p.dot(hx, hy, 13); };
  if (s.armsUp) { arm(-1, x - r - 78, y - 110); arm(1, x + r + 78, y - 110); }
  else if (s.mood === "angry") { arm(-1, x - r - 26, y + 128); arm(1, x + r + 26, y + 128); }
  else { arm(-1, x - r - 52, y + 126); if (s.lantern) arm(1, x + r + 70, y + 10); else arm(1, x + r + 52, y + 126); }
  // kohl: brow stroke, tail and the falcon's tear mark
  p.stroke([[x - r * 1.02, y - r * 0.98 + (s.mood === "angry" ? -26 : 10)], [x, y - r * 1.24 + (s.mood === "angry" ? 44 : 0)], [x + r * 1.02, y - r * 0.98 + (s.mood === "angry" ? -26 : 10)]], 24, "#1f3a6a");
  p.stroke([[x + r * 0.9, y + 26], [x + r * 1.36, y + 56]], 18, "#1f3a6a");
  eyeBall(p, x, y, r, s.mood, s.look ?? 0);
  if (s.lantern) { const hx = x + r + 70, hy = y + 10; p.stroke([[hx, hy], [hx, hy + 26]], 6); p.poly([[hx - 26, hy + 26], [hx + 26, hy + 26], [hx + 32, hy + 92], [hx - 32, hy + 92]], "#ffd66a", 8); p.ell(hx, hy + 62, 13, 20, "#fff8d8", 0); }
};
export const drawCobra = (p: Pen, sway: number) => {
  for (let i = 0; i < 3; i++) { const y = 940 - i * 44, w = 170 - i * 36; p.ell(300, y, w, 34, i % 2 ? "#3f9a6a" : "#4aa878", 9); p.arc(300, y, w * 0.7, 18, 20, 160, 6, "#e8c45a"); }
  cobraShape(p, 300, 850, 430, sway);
};

// ---------------- Nut as the sky, Geb as the earth (wide 1000 x 1000 card, ground at y = 975) ----------------
/** small free face: two eyes and a mouth, for the lying / arched bodies */
const miniFace = (p: Pen, x: number, y: number, w: number, kind: "smile" | "sad" | "shock", dir = 0) => {
  const u = w / 100;
  for (const s of [-1, 1]) { const ex = x + (s * 15 + dir * 8) * u; if (kind === "shock") { p.ell(ex, y, 10 * u, 10 * u, "#ffffff", 2.6 * u); p.dot(ex, y, 3.4 * u); } else p.ell(ex, y, 4.4 * u, 6 * u, INK, 0); p.stroke([[ex - 8 * u, y - 17 * u - (kind === "sad" ? s * 4 : 0) * u], [ex + 8 * u, y - 17 * u - (kind === "sad" ? s * -4 : 0) * u]], 4 * u); }
  const mx = x + dir * 9 * u, my = y + 21 * u;
  if (kind === "smile") p.arc(mx, my - 4 * u, 9 * u, 6 * u, 15, 165, 4 * u); else if (kind === "sad") p.arc(mx, my + 4 * u, 8 * u, 5 * u, 200, 340, 4 * u); else p.ell(mx, my + 2 * u, 7 * u, 9 * u, "#5a1f2a", 3 * u);
};
/** Nut on hands and feet over the world; lift 0..1 = how high Shu has pushed her */
export const drawNutArch = (p: Pen, lift: number, kind: "smile" | "sad" | "shock") => {
  const top = 520 - 330 * lift, C = "#24367e", SK = "#6f8fd6", pts: P2[] = [];
  // legs (screen right) and arms (screen left)
  p.band([[846, 968], [870, (968 + top) / 2 + 40], [812, top + 60]], SK, 46, 7, "round"); p.band([[846, 966], [904, 968]], GOLD, 26, 6, "round");
  p.band([[150, 968], [118, (968 + top) / 2 + 30], [206, top + 76]], SK, 38, 7, "round"); p.dot(150, 968, 24);
  for (let i = 0; i <= 24; i++) { const t = i / 24, a = Math.PI * (1 - t); pts.push([510 + 340 * Math.cos(a), top + 90 - 90 * Math.sin(a)]); }
  p.band(pts, C, 132, 8, "round");
  for (let i = 0; i < 22; i++) { const t = (i + 0.5) / 22, a = Math.PI * (1 - t); star(p, 510 + 340 * Math.cos(a), top + 90 - 90 * Math.sin(a) + (rnd(i, 1) - 0.5) * 84, 9 + 7 * rnd(i, 2)); }
  // head hanging at the shoulders, wig falling down
  const hx = 214, hy = top + 178, a = 84, b = 80;
  const wig: P2[] = [...ellPts(hx, hy - 12, a * 1.18, b * 1.12, 180, 360), [hx + a * 1.22, hy + 86], [hx + a * 0.8, hy + 90], [hx + a * 0.76, hy - 44], [hx - a * 0.76, hy - 44], [hx - a * 0.8, hy + 90], [hx - a * 1.22, hy + 86]];
  const hd = ellPts(hx, hy, a, b); p.shadedFill(hd, SK, mul(SK, [0.78, 0.78, 0.86]), LK, a, 0.35); p.poly(hd, null, 9);
  miniFace(p, hx, hy + 6, 150, kind, 0.4); p.poly(wig, "#141a3c", 9); p.band([[hx - a * 0.95, hy - 50], [hx + a * 0.95, hy - 50]], GOLD, 9, 3);
};
/** Geb lying on his side, one knee up, grass growing on him */
export const drawGebLie = (p: Pen, kind: "smile" | "sad" | "shock") => {
  const C = "#6fa84e", D = "#4a7a36";
  p.band([[640, 900], [740, 770], [830, 948]], C, 54, 8, "round"); p.band([[620, 930], [780, 946], [900, 950]], C, 54, 8, "round"); p.band([[900, 950], [936, 938]], D, 30, 7, "round");
  p.band([[330, 868], [480, 890], [640, 915]], C, 140, 9, "round"); p.band([[560, 868], [660, 885]], "#c99a5a", 150, 8);
  p.band([[330, 880], [262, 950], [180, 958]], C, 40, 7, "round"); p.band([[370, 850], [430, 925], [520, 952]], C, 38, 7, "round");
  for (let i = 0; i < 9; i++) { const x = 380 + i * 34, y = 806 + i * 5; if (x > 555 && x < 670) continue; for (const k of [-1, 0, 1]) p.stroke([[x, y], [x + k * 11, y - 30 - 8 * rnd(i, k + 2)]], 7, i % 2 ? "#3f7a34" : "#5a9a3c"); }
  const hx = 214, hy = 780, a = 92, b = 86, hd = ellPts(hx, hy, a, b); p.shadedFill(hd, C, mul(C, [0.72, 0.76, 0.8]), LK, a, 0.35); p.poly(hd, null, 9);
  miniFace(p, hx, hy + 8, 165, kind, 0.4);
  p.poly([...ellPts(hx, hy - 10, a * 1.06, b * 1.02, 184, 356), [hx + a * 0.7, hy - 50], [hx - a * 0.7, hy - 50]], "#2e3a22", 8);
  for (const k of [-1, 0, 1]) p.stroke([[hx + 10, hy - 92], [hx + 10 + k * 18, hy - 130]], 8, "#5a9a3c");
};

// ---------------- effects ----------------
/** sneeze / spit spray, blown to screen right (dir 1) or left (-1); k = 0..1 */
export const fxSpray = (p: Pen, k: number, dir = 1, wet = false) => {
  const X = (x: number) => (dir > 0 ? x : 600 - x);
  p.g.globalAlpha = Math.max(0, 1 - 0.75 * k * k);
  for (let i = 0; i < 4; i++) { const y = 200 + (i - 1.5) * 34, r = 60 + 420 * k; p.stroke([[X(30 + 0.55 * r), y + (i - 1.5) * 26 * k], [X(30 + r), y + (i - 1.5) * 70 * k]], 11, "#ffffff"); }
  for (let i = 0; i < 22; i++) { const a = (rnd(i, 1) - 0.5) * 1.1, d = (0.25 + 0.75 * rnd(i, 2)) * 560 * k, s = (wet ? 15 : 9) * (0.6 + 0.8 * rnd(i, 3)); p.ell(X(20 + Math.cos(a) * d), 200 + Math.sin(a) * d * 0.62 + 90 * k * k * rnd(i, 4), s, s, wet ? "#8fd8e8" : "#e8f6ff", 3.5); }
  p.g.globalAlpha = 1;
};
/** a teardrop, 256 x 320; face: null plain, else little eyes and a mouth. sq = squash 0..1 on landing */
export const fxTear = (p: Pen, face: "shock" | "smile" | "blink" | null, sq = 0) => {
  const cx = 128, w = 78 * (1 + 0.35 * sq), top = 26 + 90 * sq, bot = 296, pts: P2[] = [[cx, top]];
  for (let i = 0; i <= 24; i++) { const a = rad(-35 + (250 * i) / 24); pts.push([cx + Math.cos(a) * w, bot - 76 + Math.sin(a) * 76]); }
  p.shadedFill(pts, "#8fd4ff", "#4f9fe0", LK, 80, 0.35); p.poly(pts, null, 8);
  p.ell(cx - 34, bot - 110, 12, 20, "#eaf8ff", 0, 0, 360, 20);
  if (face) { const y = bot - 84; for (const s of [-1, 1]) { const x = cx + s * 25; if (face === "shock") { p.ell(x, y, 15, 15, "#ffffff", 5); p.dot(x, y, 5.5); } else if (face === "blink") p.stroke([[x - 11, y], [x + 11, y]], 6); else p.ell(x, y, 7, 10, INK, 0); } if (face === "shock") p.ell(cx, y + 36, 9, 11, "#5a1f2a", 4); else p.arc(cx, y + 24, 14, 10, 15, 165, 6); }
};
export const fxOrb = (p: Pen) => { p.ell(128, 128, 60, 60, "#fdfbe0", 7); p.ell(110, 108, 20, 16, "#ffffff", 0); };
export const fxHalo = (p: Pen, rgb: string) => {
  const gr = p.g.createRadialGradient(128, 128, 0, 128, 128, 126);
  for (let i = 0; i <= 12; i++) { const t = i / 12; gr.addColorStop(t, `rgba(${rgb},${(0.8 * Math.pow(1 - t, 2.2)).toFixed(3)})`); }
  p.g.fillStyle = gr; p.g.fillRect(0, 0, 256, 256);
};
export const fxQuestion = (p: Pen) => { for (const [w, c] of [[52, INK], [30, "#ffe28a"]] as const) { p.arc(128, 92, 46, 46, 190, 400, w, c); p.stroke([[160, 126], [128, 156], [128, 180]], w, c); p.ell(128, 224, w * 0.5, w * 0.5, c, 0); } };
export const fxSpark = (p: Pen, t: number, col = "#fff3b0") => { const s = 0.4 + 0.6 * Math.abs(Math.sin(t * 6)); p.poly([[128, 128 - 110 * s], [150, 106], [128 + 110 * s, 128], [150, 150], [128, 128 + 110 * s], [106, 150], [128 - 110 * s, 128], [106, 106]], col, 6); };
export const fxHeart = (p: Pen) => { const pts: P2[] = []; for (let i = 0; i <= 40; i++) { const t = (i / 40) * Math.PI * 2; pts.push([128 + 95 * Math.sin(t) ** 3, 118 - (78 * Math.cos(t) - 30 * Math.cos(2 * t) - 12 * Math.cos(3 * t) - 6 * Math.cos(4 * t))]); } p.poly(pts, "#e8485e", 10); p.ell(95, 85, 18, 11, "#ff9aa8", 0, 0, 360, -30); };
export const fxBolt = (p: Pen, seed: number, col = "#c88aff") => { const L: P2[] = [], R: P2[] = [], pts: P2[] = [[100, 0]]; for (let i = 1; i <= 7; i++) pts.push([100 + (i % 2 ? 1 : -1) * (35 + rnd(seed, i) * 30), i * 110]); pts.forEach(([x, y], i) => { const w = 24 * (1 - i / 8) + 5; L.push([x - w, y]); R.push([x + w, y]); }); p.poly([...L, ...R.reverse()], col, 9); p.stroke(pts, 8, "#ffffff"); };
/** opaque puffs drawn as one cloud (outline first, fill on top), shrinking away instead of fading so overlaps never show */
export const fxSteam = (p: Pen, k: number) => {
  const sz = k < 0.25 ? 0.5 + 2 * k : 1 - (k - 0.25) * 1.1, L = [[70, 0, 30], [118, -24, 40], [168, -4, 34], [120, 12, 32]];
  for (const pass of [0, 1]) for (const [x, y, r] of L) { const rr = r * Math.max(0.05, sz); p.ell(x, 130 - 50 * k + y, rr + (pass ? 0 : 6), rr * 0.86 + (pass ? 0 : 6), pass ? "#f7f3f6" : INK, 0); }
};
/** water splash, k = 0..1: a low bank of foam that swells and sinks, with teardrop-shaped drops thrown up and out */
export const fxSplash = (p: Pen, k: number) => {
  const base = 404, C = "#dcecfb", f = Math.sin(Math.PI * Math.min(1, 0.25 + 0.75 * k)), foam = [[-118, 30], [-66, 46], [0, 58], [64, 44], [120, 28]];
  for (const pass of [0, 1]) for (const [x, r] of foam) { const rr = r * (0.35 + 0.65 * f), sx = 0.75 + 0.5 * k; p.ell(256 + x * sx, base - rr * 0.35, rr + (pass ? 0 : 6), rr * 0.72 + (pass ? 0 : 6), pass ? C : INK, 0); }
  for (let i = 0; i < 8; i++) {
    const a = rad(-160 + i * 20), v = 300 * (0.72 + 0.28 * ((i * 5) % 3) / 2), x = 256 + Math.cos(a) * v * 0.62 * k, y = base - 50 + Math.sin(a) * v * k * 1.05 + 260 * k * k, r = 15 * (1 - 0.5 * k);
    const dx = Math.cos(a) * 0.62, dy = Math.sin(a) * 1.05 + (520 * k) / v, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, d: P2[] = [[x - ux * r * 2.3, y - uy * r * 2.3]];
    for (let q = 0; q <= 10; q++) { const t = -1.25 + (2.5 * q) / 10; d.push([x + (ux * Math.cos(t) - uy * Math.sin(t)) * r, y + (uy * Math.cos(t) + ux * Math.sin(t)) * r]); }
    p.poly(d, C, 5);
  }
};
/** ripple rings where a body meets the water (512 x 128), k = 0..1 widening and thinning */
export const fxRipple = (p: Pen, k: number) => {
  for (const [r, w] of [[0.62 + 0.36 * k, 7 * (1 - k)], [0.5 + 0.2 * k, 6]] as const) { const pts: P2[] = []; for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2; pts.push([256 + Math.cos(a) * 246 * r, 64 + Math.sin(a) * 44 * r]); } if (w > 0.4) p.stroke(pts, w, "#7ea6d8"); }
  p.ell(256, 64, 118, 15, "#9fc0e6", 0);
};
/** pop: a ring of short rounded dashes flying outward behind a character (500 x 500) */
export const fxPop = (p: Pen, k: number, col = "#ffe28a") => {
  const e = 1 - (1 - k) * (1 - k), r0 = 118 + 85 * e, r1 = r0 + 48 * (1 - 0.8 * k);
  for (const pass of [0, 1]) for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + 0.13, q = i % 2 ? 1 : 0.86; p.stroke([[250 + Math.cos(a) * r0 * q, 250 + Math.sin(a) * r0 * q], [250 + Math.cos(a) * r1 * q, 250 + Math.sin(a) * r1 * q]], (pass ? 11 : 20) * (1 - 0.55 * k), pass ? col : INK); }
};
export const fxBubble = (p: Pen) => { p.ell(64, 64, 44, 44, "rgba(150,190,230,0.35)", 6); p.ell(48, 46, 10, 8, "#ffffff", 0); };
export { fxBurst, fxPuff };
