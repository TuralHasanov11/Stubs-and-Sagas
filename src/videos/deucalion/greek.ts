// Our own Greek cast for the Prometheus short, built on the toon.ts construction (bean heads, stick limbs, plum
// thick-thin ink, painted crescents, deadpan faces): Titans, gods, the first humans, animals, and the effect cards
// (fire, fennel stalk, the two Mecone piles, eagle, lightning, chains, sparkles, hearts, smoke, moon).
// Every drawing works in the 600 x 1000 body design space (soles at y = 975) or the 1000 x 1000 wide space.
import { Pen, bodyFront, frontGeom, INK, Outfit, Expr, mul, shade, mix, fxBurst, fxPuff, fxStars } from "./toon";

type P2 = [number, number];
const rad = (d: number) => (d * Math.PI) / 180;
const rnd = (seed: number, k: number) => { const x = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const ellPts = (cx: number, cy: number, rx: number, ry: number, a0 = 0, a1 = 360, n = 40): P2[] =>
  Array.from({ length: n + 1 }, (_, i) => { const a = rad(a0 + ((a1 - a0) * i) / n); return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)] as P2; });

// ---------------- cast ----------------
export type Who = "prometheus" | "epimetheus" | "zeus" | "athena" | "hephaestus" | "heracles" | "pandora" | "pandoraC" | "human" | "clay" | "clayP"
  | "aphrodite" | "hermes" | "erasmus" | "scholar" | "scholar2"
  | "deucalion" | "pyrrha" | "pyrrhaV" | "deucalionV" | "lycaon" | "zeusD" | "poseidon" | "themis" | "stoneM" | "stoneW" | "baby";
type Look = Outfit & { beard?: string; laurel?: boolean; helm?: boolean; lion?: boolean; loin?: string; flowers?: boolean; rose?: boolean; wingcap?: boolean; biretta?: boolean; fur?: boolean; crown?: boolean; hood?: string; veil?: string; scales?: boolean };
const SANDAL = "#7a5434";
export const LOOKS: Record<Who, Look> = {
  // Forethought: a big Titan in a fire-red tunic with a gold belt, dark curls and beard
  prometheus: { jacket: "#c4552f", pants: "#7a4a32", boots: SANDAL, skin: "#e9b386", hat: "hair", hair: "#3a2724", beard: "#3a2724", sash: "#e2b24c", build: "stout" },
  // Afterthought: the younger brother, leaf-green tunic, ginger mop, no beard
  epimetheus: { jacket: "#79ad48", pants: "#4f6b3a", boots: SANDAL, skin: "#f3c9a0", hat: "hair", hair: "#cc6b2c", sash: "#c9a15a" },
  zeus: { jacket: "#f1ede2", pants: "#b9b2a2", boots: "#c8a14a", skin: "#efc39b", hat: "hair", hair: "#f4f2ec", beard: "#f4f2ec", laurel: true, sash: "#6c4ca8", build: "stout" },
  athena: { jacket: "#4f72b8", pants: "#3c4a6e", boots: SANDAL, skin: "#f4cfae", hat: "hair", hair: "#4a2f2a", dress: "#4f72b8", helm: true },
  hephaestus: { jacket: "#6e5a4c", pants: "#4c3e36", boots: "#3d2f2a", skin: "#c88a5e", hat: "hair", hair: "#2a1e1c", beard: "#2a1e1c", sash: "#8f5a32", build: "stout" },
  heracles: { jacket: "#c79a4e", pants: "#7c5a34", boots: SANDAL, skin: "#dca275", hat: "hair", hair: "#3b2a22", beard: "#3b2a22", lion: true, build: "stout" },
  pandora: { jacket: "#e7a3b9", pants: "#9a5a72", boots: "#c99a4a", skin: "#f6d3b4", hat: "hair", hair: "#e3b75e", dress: "#eea7bd" },
  // Pandora after every god gave a gift: the Hours' crown of spring flowers (Works and Days 75)
  pandoraC: { jacket: "#e7a3b9", pants: "#9a5a72", boots: "#c99a4a", skin: "#f6d3b4", hat: "hair", hair: "#e3b75e", dress: "#eea7bd", flowers: true },
  // the woman still clay on Hephaestus's bench: one earthy colour, a clay dress
  clayP: { jacket: "#b9744a", pants: "#9a5e3c", boots: "#a8673f", skin: "#c27e51", hat: "hair", hair: "#a8673f", dress: "#b06e46" },
  // goddess of love: white gown, rose sash, auburn hair with a red rose
  aphrodite: { jacket: "#f6f2ea", pants: "#d8cfc0", boots: "#d9b24a", skin: "#f6d3b4", hat: "hair", hair: "#a8402e", dress: "#f6f2ea", sash: "#e0607a", rose: true },
  // messenger god: sky-blue tunic, gold belt, winged cap
  hermes: { jacket: "#5aa7c8", pants: "#3e6f86", boots: "#d9b24a", skin: "#efbf94", hat: "hair", hair: "#7a4a2a", sash: "#e2b24c", wingcap: true },
  // the Renaissance scholar (Erasmus, 1508): black gown, fur collar, black cap, clean-shaven
  erasmus: { jacket: "#2e2c34", pants: "#211f26", boots: "#2a2020", skin: "#f0c9a4", hat: "hair", hair: "#6a5040", biretta: true, fur: true },
  // a modern-ish scholar who argues about Hope: red gown, grey hair and beard
  scholar2: { jacket: "#3e5a7a", pants: "#2c3e56", boots: "#2a2020", skin: "#c98d62", hat: "hair", hair: "#2b1f1c", fur: true },
  scholar: { jacket: "#8a3440", pants: "#5a2a30", boots: "#2a2020", skin: "#e8b68e", hat: "hair", hair: "#cfc8bc", beard: "#cfc8bc", fur: true },
  // the first men: bare, barefoot, a plain loincloth (Hesiod: women come later, with Pandora)
  human: { jacket: "#f1c49b", pants: "#c48d66", boots: "#e8b48a", skin: "#f1c49b", hat: "hair", hair: "#4a3328", loin: "#a7835a" },
  // Deucalion's flood: Prometheus's son (brown tunic, greying beard) and Pyrrha, Pandora's daughter ("pyrrha" = flame-red hair)
  deucalion: { jacket: "#3f5f9a", pants: "#2c4270", boots: SANDAL, skin: "#e9b386", hat: "hair", hair: "#6a5446", beard: "#8a7a6c", sash: "#d9b24a", build: "stout" },
  pyrrha: { jacket: "#3f8f86", pants: "#2c6460", boots: "#c99a4a", skin: "#f4cfae", hat: "hair", hair: "#d0482c", dress: "#3f8f86" },
  // the same two with veiled heads at Themis's oracle
  deucalionV: { jacket: "#3f5f9a", pants: "#2c4270", boots: SANDAL, skin: "#e9b386", hat: "hair", hair: "#6a5446", beard: "#8a7a6c", sash: "#c4552f", build: "stout", veil: "#e8dfcc" },
  pyrrhaV: { jacket: "#3f8f86", pants: "#2c6460", boots: "#c99a4a", skin: "#f4cfae", hat: "hair", hair: "#d0482c", dress: "#3f8f86", veil: "#e8dfcc" },
  // King Lycaon of Arcadia: purple robe, gold crown, black pointed beard
  lycaon: { jacket: "#6a3a8a", pants: "#462660", boots: "#3d2f2a", skin: "#e2a87a", hat: "hair", hair: "#2b1f1c", beard: "#2b1f1c", sash: "#d9b24a", crown: true, build: "stout" },
  // Zeus in disguise as a traveller: a brown hooded cloak over the white robe, the white beard still showing
  zeusD: { jacket: "#8a6a4a", pants: "#6a5038", boots: "#5a4030", skin: "#efc39b", hat: "hair", hair: "#f4f2ec", beard: "#f4f2ec", hood: "#7a5a3c", build: "stout" },
  poseidon: { jacket: "#2f8a8a", pants: "#1f5e64", boots: SANDAL, skin: "#d9a57c", hat: "hair", hair: "#2e4c5a", beard: "#2e4c5a", sash: "#d9b24a", build: "stout" },
  // Themis, goddess of divine order and oracles: white gown, gold sash, dark hair, holds the scales
  themis: { jacket: "#f6f2ea", pants: "#d8cfc0", boots: "#d9b24a", skin: "#eec7a4", hat: "hair", hair: "#3a2a22", dress: "#f6f2ea", sash: "#d9b24a", laurel: true },
  // the people who grew from the thrown stones: grey stone skin with a few cracks, plain loincloth / dress
  stoneM: { jacket: "#a8a29a", pants: "#8a847c", boots: "#9a948c", skin: "#b4aea6", hat: "hair", hair: "#6c6862", loin: "#8a7a62" },
  stoneW: { jacket: "#a8a29a", pants: "#8a847c", boots: "#9a948c", skin: "#b4aea6", hat: "hair", hair: "#6c6862", dress: "#9c9488" },
  // baby Hellen
  baby: { jacket: "#f4efe2", pants: "#e8dcc4", boots: "#f1c49b", skin: "#f4d1ae", hat: "hair", hair: "#a0703e", build: "kid" },
  // a man still made of clay: one earthy colour, eyes shut
  clay: { jacket: "#b9744a", pants: "#9a5e3c", boots: "#a8673f", skin: "#c27e51", hat: null, loin: "#a8673f" },
};
const HUMAN_SKINS = ["#f1c49b", "#e2a87a", "#c98d62", "#f4d1ae", "#b77a52"];
const HUMAN_HAIR = ["#4a3328", "#2b1f1c", "#7a4a2a", "#3a2a22", "#1f1a18"];
export const humanLook = (v: number): Look => ({ ...LOOKS.human, skin: HUMAN_SKINS[v % 5], jacket: HUMAN_SKINS[v % 5], boots: shade(HUMAN_SKINS[v % 5], 0.9), hair: HUMAN_HAIR[(v * 3) % 5] });

const TUNICS = ["#c4552f", "#4f72b8", "#79ad48", "#d9a441", "#8a5a9a", "#2f8a8a"];
/** clothed Greeks (tunics / dresses) for the town and the crowd of Hellenes */
export const greekLook = (v: number): Look => {
  const sk = HUMAN_SKINS[v % 5], c = TUNICS[v % 6];
  return { jacket: c, pants: shade(c, 0.7), boots: SANDAL, skin: sk, hat: "hair", hair: HUMAN_HAIR[(v * 3) % 5], ...(v % 2 ? { dress: c } : { sash: "#e2b24c" }), ...(v % 3 === 2 && !(v % 2) ? { beard: HUMAN_HAIR[(v * 3) % 5] } : {}) };
};

export type Pose = {
  expr?: Expr; mode?: "stand" | "stroll" | "sit"; phase?: number; facing?: -1 | 0 | 1; blink?: number; wave?: number; tilt?: number; headTilt?: number;
  look?: number; light: number; seed: number;
  /** what the raised (wave) or right hand holds */
  hold?: "flame" | "stalk" | "sack" | "sackDown" | "hammer" | "spear" | "bow" | "jar" | "knife" | "clay" | "meat" | "finger" | "chiselDown" | "quill" | "lid" | "wand" | "trident" | "scales" | "stone" | "bolt" | "cloud" | "platter" | "staff" | null;
  /** extra overlay at the face: sweat drop, hearts eyes, zzz */
  extra?: "sweat" | "zzz" | "shiver" | null;
};

const beardOn = (p: Pen, o: Look, g: ReturnType<typeof frontGeom>, facing: number) => {
  const { hc, H, HH, u } = g, a = H.a, b = H.b, cx = 300 + 5 * u * facing, col = o.beard!, mx = 300 + 8 * u * facing;
  // full beard on the jaw: sideburns from the cheekbones, a rounded spade below the chin, the upper edge dipping under
  // the mouth so the mouth (drawn by bodyFront) stays visible
  const top = hc + 0.22 * b, bot = hc + b + 0.36 * HH, pts: P2[] = [];
  for (let i = 0; i <= 20; i++) {
    const t = i / 20, ang = rad(180 - 180 * t), r = 1 - 0.08 * Math.sin(Math.PI * t);
    pts.push([cx + Math.cos(ang) * 0.97 * a * r, top + Math.sin(Math.PI * t) ** 0.8 * (bot - top)]);
  }
  pts.push([cx + 0.72 * a, hc + 0.4 * b], [mx + 0.3 * a, hc + 0.66 * b], [mx, hc + 0.7 * b], [mx - 0.3 * a, hc + 0.66 * b], [cx - 0.72 * a, hc + 0.4 * b]);
  p.shadedFill(pts, col, mul(col, [0.82, 0.8, 0.86]), rad(-120), a, 0.35);
  p.poly(pts, null, 4.2 * u);
  for (let i = 0; i < 4; i++) p.arc(cx + (i - 1.5) * 0.36 * a, hc + 0.95 * b + (i % 2) * 0.2 * b, 7 * u, 5 * u, 20, 160, 1.8 * u, mix(col, INK, 0.45));
  // moustache: two tapered wings above the mouth
  for (const s of [-1, 1]) {
    const pa: P2 = [mx + s * 2 * u, hc + 0.3 * b], pb: P2 = [mx + s * 21 * u, hc + 0.42 * b];
    const dx = pb[0] - pa[0], dy = pb[1] - pa[1], l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l, wa = 8 * u, wb = 3 * u;
    const wing: P2[] = [[pa[0] + nx * wa / 2, pa[1] + ny * wa / 2], [pb[0] + nx * wb / 2, pb[1] + ny * wb / 2], [pb[0] - nx * wb / 2, pb[1] - ny * wb / 2], [pa[0] - nx * wa / 2, pa[1] - ny * wa / 2]];
    p.poly(wing, col, 2.2 * u);
  }
};

const laurelOn = (p: Pen, g: ReturnType<typeof frontGeom>) => {
  const { hc, H, u } = g;
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) {
    const ang = rad(-90 + s * (25 + i * 16)), r = H.a * 0.98;
    const x = 300 + Math.cos(ang) * r, y = hc - 0.1 * H.b + Math.sin(ang) * H.b * 0.95;
    p.ell(x, y, 10 * u, 5 * u, i % 2 ? "#e3b94a" : "#cfa23a", 1.6 * u, 0, 360, (ang * 180) / Math.PI + 90 * s);
  }
};

const helmOn = (p: Pen, g: ReturnType<typeof frontGeom>, facing: number) => {
  const { hc, H, HH, u } = g, a = H.a, b = H.b, BRONZE = "#d6a646";
  // crest: red horsehair arc over the crown
  const crest: P2[] = [];
  for (let i = 0; i <= 20; i++) { const t = i / 20; crest.push([300 - 0.7 * a + 1.4 * a * t, hc - b - 0.28 * HH * Math.sin(Math.PI * t) - 10 * u]); }
  for (let i = 20; i >= 0; i--) { const t = i / 20; crest.push([300 - 0.62 * a + 1.24 * a * t, hc - b + 4 * u - 0.12 * HH * Math.sin(Math.PI * t)]); }
  p.shadedFill(crest, "#c4383a", "#8a2630", rad(-120), a, 0.3);
  p.poly(crest, null, 3.6 * u);
  // dome pushed up on the head (Athena's helmet worn raised), cheek guards left open
  const dome = ellPts(300, hc - 0.45 * b, 1.02 * a, 0.62 * b, 180, 360);
  dome.push([300 + 1.02 * a, hc - 0.2 * b], [300 - 1.02 * a, hc - 0.2 * b]);
  p.shadedFill(dome, BRONZE, mul(BRONZE, [0.7, 0.66, 0.7]), rad(-120), a, 0.35);
  p.poly(dome, null, 4 * u);
  p.band([[300 - 1.0 * a, hc - 0.24 * b], [300 + 1.0 * a, hc - 0.24 * b]], "#b98a34", 5 * u, 1.5 * u);
  p.stroke([[300 + 8 * u * facing, hc - 0.95 * b], [300 + 8 * u * facing, hc - 0.32 * b]], 2 * u, mix(BRONZE, INK, 0.4));
};

const lionOn = (p: Pen, g: ReturnType<typeof frontGeom>) => {
  const { hc, H, HH, u, chin, Ta, tcx } = g, a = H.a, b = H.b, PELT = "#d09a48", MANE = "#a8682c";
  // pelt over the shoulders (front paws knotted on the chest)
  p.poly([[tcx - 1.2 * Ta, chin + 0.12 * HH], [tcx - 0.2 * Ta, chin + 0.42 * HH], [tcx + 0.2 * Ta, chin + 0.42 * HH], [tcx + 1.2 * Ta, chin + 0.12 * HH],
    [tcx + 0.9 * Ta, chin - 0.02 * HH], [tcx - 0.9 * Ta, chin - 0.02 * HH]], PELT, 4 * u);
  p.ell(tcx, chin + 0.4 * HH, 9 * u, 7 * u, shade(PELT, 0.85), 3 * u);
  // the lion's head as a hood: mane fringe over the brow, ears, a snout peak
  const hood = ellPts(300, hc - 0.38 * b, 1.12 * a, 0.72 * b, 180, 360);
  hood.push([300 + 1.12 * a, hc + 0.1 * b], [300 + 0.95 * a, hc - 0.05 * b], [300 - 0.95 * a, hc - 0.05 * b], [300 - 1.12 * a, hc + 0.1 * b]);
  p.shadedFill(hood, MANE, mul(MANE, [0.72, 0.68, 0.72]), rad(-120), a, 0.35);
  p.poly(hood, null, 4 * u);
  for (const s of [-1, 1]) p.ell(300 + s * 0.68 * a, hc - 0.98 * b, 13 * u, 15 * u, PELT, 3.5 * u);
  p.poly([[300 - 0.35 * a, hc - 0.55 * b], [300 + 0.35 * a, hc - 0.55 * b], [300 + 0.22 * a, hc - 1.1 * b], [300 - 0.22 * a, hc - 1.1 * b]], PELT, 3.5 * u);
  for (const s of [-1, 1]) p.dot(300 + s * 0.14 * a, hc - 0.92 * b, 3.5 * u);
  for (let i = 0; i < 7; i++) p.arc(300 - 0.8 * a + i * 0.27 * a, hc - 0.08 * b, 9 * u, 8 * u, 10, 170, 3 * u, shade(MANE, 0.7));
};

const loinOn = (p: Pen, o: Look, g: ReturnType<typeof frontGeom>) => {
  const { torsoBot, HH, Ta, tcx, u } = g, y = torsoBot - 0.1 * HH;
  p.poly([[tcx - 0.98 * Ta, y - 0.1 * HH], [tcx + 0.98 * Ta, y - 0.1 * HH], [tcx + 0.8 * Ta, y + 0.16 * HH], [tcx, y + 0.24 * HH], [tcx - 0.8 * Ta, y + 0.16 * HH]], o.loin!, 3.5 * u);
};

const flowersOn = (p: Pen, g: ReturnType<typeof frontGeom>) => {
  const { hc, H, u } = g, cols = ["#f4d03f", "#ffffff", "#e46a8a", "#8a7ad8", "#f29a4a"];
  for (let i = 0; i < 9; i++) {
    const ang = rad(-170 + i * 20), x = 300 + Math.cos(ang) * H.a * 0.98, y = hc - 0.12 * H.b + Math.sin(ang) * H.b * 0.98;
    p.ell(x, y, 9 * u, 9 * u, cols[i % 5], 1.8 * u);
    p.dot(x, y, 2.6 * u, "#e3a02a");
  }
};
const roseOn = (p: Pen, g: ReturnType<typeof frontGeom>) => {
  const { hc, H, u } = g, x = 300 - 0.82 * H.a, y = hc - 0.55 * H.b;
  p.ell(x, y, 15 * u, 14 * u, "#d63a4a", 2.6 * u);
  p.arc(x, y, 8 * u, 7 * u, 0, 300, 2 * u, "#8e1f2e");
  p.poly([[x + 8 * u, y + 10 * u], [x + 24 * u, y + 16 * u], [x + 12 * u, y + 20 * u]], "#5f9a44", 1.8 * u);
};
const wingcapOn = (p: Pen, g: ReturnType<typeof frontGeom>) => {
  const { hc, H, u } = g, a = H.a, b = H.b;
  // low round petasos-style cap with a narrow brim and two white wings
  const dome = ellPts(300, hc - 0.62 * b, 0.9 * a, 0.5 * b, 180, 360);
  p.shadedFill(dome, "#d9b24a", "#a8822e", rad(-120), a, 0.35); p.poly(dome, null, 3.6 * u);
  p.band([[300 - 1.02 * a, hc - 0.62 * b], [300 + 1.02 * a, hc - 0.62 * b]], "#c9a23e", 7 * u, 2.4 * u, "round");
  for (const sd of [-1, 1]) {
    const x0 = 300 + sd * 0.85 * a, y0 = hc - 0.78 * b;
    const w: P2[] = [[x0, y0], [x0 + sd * 46 * u, y0 - 34 * u], [x0 + sd * 38 * u, y0 - 18 * u], [x0 + sd * 50 * u, y0 - 14 * u], [x0 + sd * 34 * u, y0 - 2 * u], [x0 + sd * 40 * u, y0 + 6 * u], [x0, y0 + 10 * u]];
    p.poly(w, "#f8f6f0", 3 * u);
  }
};
const birettaOn = (p: Pen, g: ReturnType<typeof frontGeom>) => {
  const { hc, H, u } = g, a = H.a, b = H.b;
  // the soft flat black scholar's cap of Erasmus's portraits, pulled down over the ears
  const cap: P2[] = [[300 - 1.06 * a, hc - 0.3 * b], [300 - 0.98 * a, hc - 0.86 * b], [300 - 0.5 * a, hc - 1.12 * b], [300 + 0.5 * a, hc - 1.12 * b], [300 + 0.98 * a, hc - 0.86 * b], [300 + 1.06 * a, hc - 0.3 * b], [300 + 0.8 * a, hc - 0.42 * b], [300 - 0.8 * a, hc - 0.42 * b]];
  p.shadedFill(cap, "#26242c", "#141218", rad(-120), a, 0.3); p.poly(cap, null, 3.6 * u);
  p.arc(300, hc - 0.9 * b, 0.6 * a, 0.12 * b, 200, 340, 2 * u, "#4a4652");
};
const furOn = (p: Pen, g: ReturnType<typeof frontGeom>) => {
  const { chin, HH, Ta, tcx, u } = g, FUR = "#8a5e3c";
  for (const sd of [-1, 1]) {
    const pts: P2[] = [[tcx + sd * 0.1 * Ta, chin + 0.05 * HH], [tcx + sd * 1.15 * Ta, chin + 0.12 * HH], [tcx + sd * 0.95 * Ta, chin + 0.95 * HH], [tcx + sd * 0.5 * Ta, chin + 1.0 * HH], [tcx + sd * 0.35 * Ta, chin + 0.25 * HH]];
    p.shadedFill(pts, FUR, shade(FUR, 0.75), rad(-120), Ta, 0.3); p.poly(pts, null, 3.4 * u);
    for (let i = 0; i < 4; i++) p.arc(tcx + sd * (0.55 + 0.1 * (i % 2)) * Ta, chin + (0.25 + i * 0.18) * HH, 6 * u, 4 * u, 20, 160, 1.6 * u, shade(FUR, 0.6));
  }
};

const crownOn = (p: Pen, g: ReturnType<typeof frontGeom>) => {
  const { hc, H, u } = g, a = H.a, b = H.b, y0 = hc - 0.78 * b, GOLD = "#e2b24c";
  const pts: P2[] = [[300 - 0.72 * a, y0], [300 - 0.78 * a, y0 - 44 * u], [300 - 0.42 * a, y0 - 20 * u], [300, y0 - 54 * u], [300 + 0.42 * a, y0 - 20 * u], [300 + 0.78 * a, y0 - 44 * u], [300 + 0.72 * a, y0]];
  p.shadedFill(pts, GOLD, mul(GOLD, [0.75, 0.7, 0.6]), rad(-120), a, 0.3); p.poly(pts, null, 3.4 * u);
  for (const x of [-0.78, 0, 0.78]) p.ell(300 + x * a, y0 - (x ? 44 : 54) * u, 6 * u, 6 * u, "#c4383a", 2 * u);
};
/** a traveller's hood framing the face (Zeus in disguise) */
const hoodOn = (p: Pen, col: string, g: ReturnType<typeof frontGeom>) => {
  const { hc, H, HH, u, chin, Ta, tcx } = g, a = H.a, b = H.b;
  const hood = ellPts(300, hc - 0.1 * b, 1.18 * a, 1.08 * b, 180, 360);
  hood.push([300 + 1.18 * a, hc + 0.5 * b], [tcx + 1.25 * Ta, chin + 0.3 * HH], [300 + 0.9 * a, hc + 0.2 * b], [300 + 0.92 * a, hc - 0.45 * b],
    [300, hc - 0.82 * b], [300 - 0.92 * a, hc - 0.45 * b], [300 - 0.9 * a, hc + 0.2 * b], [tcx - 1.25 * Ta, chin + 0.3 * HH], [300 - 1.18 * a, hc + 0.5 * b]);
  p.shadedFill(hood, col, mul(col, [0.7, 0.66, 0.7]), rad(-120), a, 0.35); p.poly(hood, null, 4 * u);
};
/** a cloth veil over the head (the oracle: "veil your brows") */
const veilOn = (p: Pen, col: string, g: ReturnType<typeof frontGeom>) => {
  const { hc, H, HH, u, chin, Ta, tcx } = g, a = H.a, b = H.b;
  const v = ellPts(300, hc - 0.2 * b, 1.1 * a, 0.95 * b, 180, 360);
  v.push([300 + 1.12 * a, hc + 0.3 * b], [tcx + 1.2 * Ta, chin + 0.35 * HH], [300 + 0.86 * a, hc + 0.1 * b], [300 + 0.8 * a, hc - 0.5 * b],
    [300 - 0.8 * a, hc - 0.5 * b], [300 - 0.86 * a, hc + 0.1 * b], [tcx - 1.2 * Ta, chin + 0.35 * HH], [300 - 1.12 * a, hc + 0.3 * b]);
  p.shadedFill(v, col, mul(col, [0.82, 0.8, 0.84]), rad(-120), a, 0.3); p.poly(v, null, 3.6 * u);
};
const cracksOn = (p: Pen, g: ReturnType<typeof frontGeom>) => {
  const { hc, H, u, chin, HH, tcx, Ta } = g;
  p.stroke([[300 + 0.45 * H.a, hc - 0.7 * H.b], [300 + 0.3 * H.a, hc - 0.45 * H.b], [300 + 0.42 * H.a, hc - 0.3 * H.b]], 2 * u, "#6c6862");
  p.stroke([[tcx - 0.5 * Ta, chin + 0.3 * HH], [tcx - 0.3 * Ta, chin + 0.5 * HH], [tcx - 0.45 * Ta, chin + 0.65 * HH]], 2 * u, "#6c6862");
};

/** held things, drawn at a hand point [hx, hy] in design units; u = 1 % of the head width */
const holdAt = (p: Pen, what: NonNullable<Pose["hold"]>, hx: number, hy: number, u: number) => {
  switch (what) {
    case "flame": flameShape(p, hx, hy - 30 * u, 28 * u, 0); p.dot(hx, hy, 5.5 * u); break;
    case "stalk": {
      p.band([[hx - 8 * u, hy + 60 * u], [hx + 10 * u, hy - 120 * u]], "#7fa24a", 6 * u, 1.6 * u, "round");
      for (const k of [0.25, 0.55, 0.8]) p.stroke([[hx - 8 * u + 18 * u * k, hy + 60 * u - 180 * u * k - 4 * u], [hx - 8 * u + 18 * u * k + 7 * u, hy + 60 * u - 180 * u * k - 4 * u]], 2 * u);
      p.ell(hx + 10 * u, hy - 122 * u, 6 * u, 4 * u, "#ffb24a", 1.5 * u);
      p.dot(hx, hy, 5.5 * u); break;
    }
    case "sack": case "sackDown": {
      const down = what === "sackDown", sy = down ? hy + 10 * u : hy + 50 * u;
      if (down) {
        p.poly([[hx - 30 * u, hy], [hx + 30 * u, hy], [hx + 42 * u, hy - 62 * u], [hx - 42 * u, hy - 62 * u]], "#c9a46a", 3.5 * u);
        p.ell(hx, hy - 64 * u, 42 * u, 9 * u, "#5a4026", 3 * u);
      } else {
        p.poly([[hx - 8 * u, hy], [hx + 8 * u, hy], [hx + 40 * u, sy + 30 * u], [hx + 30 * u, sy + 70 * u], [hx - 30 * u, sy + 70 * u], [hx - 40 * u, sy + 30 * u]], "#c9a46a", 3.5 * u);
        p.stroke([[hx - 9 * u, hy + 8 * u], [hx + 9 * u, hy + 8 * u]], 3.5 * u, "#7a5434");
      }
      p.dot(hx, hy, 5.5 * u); break;
    }
    case "hammer":
      p.band([[hx, hy + 14 * u], [hx, hy - 50 * u]], "#8a5a34", 5 * u, 1.5 * u, "round");
      p.poly([[hx - 16 * u, hy - 66 * u], [hx + 22 * u, hy - 66 * u], [hx + 22 * u, hy - 46 * u], [hx - 16 * u, hy - 46 * u]], "#6c737c", 2.2 * u);
      p.dot(hx, hy, 5.5 * u); break;
    case "spear":
      p.band([[hx, hy + 140 * u], [hx, hy - 170 * u]], "#8a6038", 4 * u, 1.4 * u, "round");
      p.poly([[hx, hy - 205 * u], [hx + 9 * u, hy - 172 * u], [hx, hy - 165 * u], [hx - 9 * u, hy - 172 * u]], "#cfd3d8", 2 * u);
      p.dot(hx, hy, 5.5 * u); break;
    case "bow":
      p.arc(hx - 12 * u, hy, 30 * u, 95 * u, -80, 80, 6 * u, "#8a5a34");
      p.stroke([[hx - 7 * u, hy - 94 * u], [hx - 7 * u, hy + 94 * u]], 1.5 * u, "#efe6d2");
      p.dot(hx, hy, 5.5 * u); break;
    case "jar":
      p.poly([[hx - 20 * u, hy - 8 * u], [hx + 20 * u, hy - 8 * u], [hx + 30 * u, hy + 30 * u], [hx + 18 * u, hy + 66 * u], [hx - 18 * u, hy + 66 * u], [hx - 30 * u, hy + 30 * u]], "#c98a4e", 3 * u);
      p.band([[hx - 27 * u, hy + 26 * u], [hx + 27 * u, hy + 26 * u]], "#2a1e1c", 4 * u, 0);
      p.ell(hx, hy - 10 * u, 16 * u, 5 * u, "#a8703c", 2.5 * u);
      p.dot(hx, hy + 6 * u, 5.5 * u); break;
    case "knife":
      p.band([[hx, hy + 10 * u], [hx, hy - 12 * u]], "#5a3c26", 5 * u, 1.4 * u);
      p.poly([[hx - 5 * u, hy - 12 * u], [hx + 5 * u, hy - 12 * u], [hx + 3 * u, hy - 58 * u], [hx - 6 * u, hy - 46 * u]], "#d4d8de", 2 * u);
      p.dot(hx, hy, 5.5 * u); break;
    case "clay":
      p.ell(hx, hy - 6 * u, 20 * u, 15 * u, "#b9744a", 3 * u);
      p.dot(hx, hy, 5.5 * u); break;
    case "meat":
      p.band([[hx - 4 * u, hy + 12 * u], [hx + 4 * u, hy - 70 * u]], "#c9a46a", 3 * u, 1.2 * u, "round");
      for (const k of [0, 1, 2]) p.ell(hx + 2 * u + k * 0.5 * u, hy - 26 * u - k * 16 * u, 11 * u, 8 * u, k % 2 ? "#9c4a3a" : "#b8603e", 2.2 * u);
      p.dot(hx, hy, 5.5 * u); break;
    case "finger":
      p.stroke([[hx, hy], [hx + 2 * u, hy - 18 * u]], 4.5 * u);
      p.dot(hx, hy, 5.5 * u); break;
    case "chiselDown": p.dot(hx, hy, 5.5 * u); break;
    case "quill": {
      // a white goose feather, tip down
      const vane: P2[] = [[hx + 2 * u, hy + 4 * u], [hx + 40 * u, hy - 40 * u], [hx + 52 * u, hy - 105 * u], [hx + 30 * u, hy - 120 * u], [hx + 8 * u, hy - 70 * u], [hx - 6 * u, hy - 20 * u]];
      p.poly(vane, "#f4f2ec", 2.4 * u);
      p.stroke([[hx - 2 * u, hy + 16 * u], [hx + 34 * u, hy - 112 * u]], 2.4 * u, "#9a9488");
      for (let j = 1; j < 7; j++) { const y = hy - j * 15 * u, x = hx + j * 4.4 * u; p.stroke([[x, y], [x + 14 * u, y - 10 * u]], 1.4 * u, "#b8b2a6"); p.stroke([[x, y], [x - 10 * u, y - 9 * u]], 1.4 * u, "#b8b2a6"); }
      p.ell(hx - 1 * u, hy + 18 * u, 3 * u, 6 * u, "#1a1420", 0);   // ink on the nib
      p.dot(hx, hy, 5.5 * u); break;
    }
    case "lid": {
      // the jar's round clay lid held up by its knob
      p.ell(hx, hy - 12 * u, 46 * u, 13 * u, "#b9774a", 3 * u);
      p.ell(hx, hy - 16 * u, 46 * u, 9 * u, "#cf8c58", 0);
      p.ell(hx, hy - 24 * u, 9 * u, 7 * u, "#a8673f", 2.4 * u);
      p.dot(hx, hy, 5.5 * u); break;
    }
    case "trident": {
      p.band([[hx, hy + 150 * u], [hx, hy - 80 * u]], "#d9b24a", 5 * u, 1.5 * u, "round");
      p.band([[hx - 28 * u, hy - 80 * u], [hx + 28 * u, hy - 80 * u]], "#d9b24a", 5 * u, 1.5 * u, "round");
      for (const dx of [-28, 0, 28]) p.poly([[hx + dx * u - 6 * u, hy - 80 * u], [hx + dx * u, hy - 115 * u], [hx + dx * u + 6 * u, hy - 80 * u]], "#e8c45a", 2 * u);
      p.dot(hx, hy, 5.5 * u); break;
    }
    case "scales": {
      hx += 34 * u;
      p.band([[hx, hy + 4 * u], [hx, hy - 70 * u]], "#d9b24a", 4 * u, 1.3 * u, "round");
      p.band([[hx - 50 * u, hy - 64 * u], [hx + 50 * u, hy - 64 * u]], "#d9b24a", 4 * u, 1.3 * u, "round");
      for (const sd of [-1, 1]) {
        p.stroke([[hx + sd * 50 * u, hy - 64 * u], [hx + sd * 38 * u, hy - 20 * u]], 1.6 * u, "#8a6a2a");
        p.stroke([[hx + sd * 50 * u, hy - 64 * u], [hx + sd * 62 * u, hy - 20 * u]], 1.6 * u, "#8a6a2a");
        p.ell(hx + sd * 50 * u, hy - 18 * u, 18 * u, 6 * u, "#e2b24c", 2.4 * u, 0, 180);
      }
      p.dot(hx, hy, 5.5 * u); break;
    }
    case "stone":
      p.poly([[hx - 22 * u, hy - 4 * u], [hx - 10 * u, hy - 30 * u], [hx + 16 * u, hy - 32 * u], [hx + 26 * u, hy - 8 * u], [hx + 12 * u, hy + 8 * u], [hx - 14 * u, hy + 8 * u]], "#9a948a", 3 * u);
      p.arc(hx + 2 * u, hy - 18 * u, 8 * u, 5 * u, 200, 320, 2 * u, "#6c6862");
      p.dot(hx, hy, 5.5 * u); break;
    case "bolt": {
      const pts: P2[] = [[hx + 10 * u, hy - 150 * u], [hx - 16 * u, hy - 92 * u], [hx + 8 * u, hy - 86 * u], [hx - 12 * u, hy - 20 * u], [hx + 26 * u, hy - 100 * u], [hx + 2 * u, hy - 104 * u], [hx + 30 * u, hy - 150 * u]];
      p.poly(pts, "#fff4a8", 3 * u);
      p.dot(hx, hy, 5.5 * u); break;
    }
    case "cloud": {
      for (const [dx, dy, r] of [[0, -40, 30], [-28, -26, 22], [28, -24, 24], [0, -20, 26]] as const) p.ell(hx + dx * u, hy + dy * u, r * u, r * 0.85 * u, "#e8edf6", 3 * u);
      for (const [dx, dy, r] of [[0, -40, 27], [-28, -26, 19], [28, -24, 21], [0, -20, 23]] as const) p.ell(hx + dx * u, hy + dy * u, r * u, r * 0.85 * u, "#e8edf6", 0);
      for (const dx of [-20, 0, 20]) p.stroke([[hx + dx * u, hy + 4 * u], [hx + dx * u - 4 * u, hy + 22 * u]], 2.4 * u, "#5aa7e8");
      p.dot(hx, hy - 6 * u, 5.5 * u); break;
    }
    case "platter": {
      // a silver platter under a domed cover (what is under it is never shown)
      p.ell(hx, hy - 4 * u, 60 * u, 12 * u, "#c9ccd2", 3 * u);
      const dome = ellPts(hx, hy - 8 * u, 50 * u, 44 * u, 180, 360);
      p.shadedFill(dome, "#dfe2e8", "#9aa0aa", rad(-120), 50 * u, 0.35); p.poly(dome, null, 3 * u);
      p.ell(hx, hy - 54 * u, 7 * u, 6 * u, "#c9ccd2", 2.4 * u);
      p.dot(hx, hy, 5.5 * u); break;
    }
    case "staff":
      p.band([[hx, hy + 150 * u], [hx + 6 * u, hy - 120 * u]], "#8a6038", 5 * u, 1.5 * u, "round");
      p.dot(hx, hy, 5.5 * u); break;
    case "wand": {
      // Hermes's herald staff (kerykeion): gold rod, two little wings at the top
      p.band([[hx, hy + 40 * u], [hx, hy - 90 * u]], "#d9b24a", 5 * u, 1.5 * u, "round");
      for (const sd of [-1, 1]) p.poly([[hx, hy - 86 * u], [hx + sd * 26 * u, hy - 100 * u], [hx + sd * 20 * u, hy - 84 * u]], "#f6f2ea", 2 * u);
      p.ell(hx, hy - 92 * u, 7 * u, 7 * u, "#e2b24c", 2 * u);
      p.dot(hx, hy, 5.5 * u); break;
    }
  }
};

/** a whole character, front / 3-4 view, with this short's overlays */
export const drawWho = (p: Pen, o: Look, s: Pose) => {
  const facing = s.facing ?? 0, mode = s.mode ?? "stand";
  const raise = s.hold === "flame" || s.hold === "stalk" || s.hold === "hammer" || s.hold === "spear" || s.hold === "finger" || s.hold === "meat" || s.hold === "knife" || s.hold === "bow" || s.hold === "quill" || s.hold === "lid" || s.hold === "wand"
    || s.hold === "trident" || s.hold === "scales" || s.hold === "stone" || s.hold === "bolt" || s.hold === "cloud" || s.hold === "staff";
  const wave = s.wave ?? (raise ? (s.hold === "spear" || s.hold === "bow" ? 0.1 : 0.55) : s.hold === "sackDown" ? 0.95 : undefined);
  const g = frontGeom(o, s.seed, facing, mode === "sit" ? "sit" : "stand");
  bodyFront(p, o, { mode: mode === "sit" ? "sit" : mode, phase: s.phase ?? 0, expr: s.expr ?? "neutral", facing, blink: s.blink ?? 0, wave, tilt: s.tilt ?? 0,
    headTilt: s.headTilt ?? 0, look: s.look ?? 0, light: s.light, seed: s.seed, lift: 40 });
  if (o.loin && mode !== "sit") loinOn(p, o, g);
  if (o.beard) beardOn(p, o, g, facing);
  if (o.laurel) laurelOn(p, g);
  if (o.helm) helmOn(p, g, facing);
  if (o.lion) lionOn(p, g);
  if (o.fur) furOn(p, g);
  if (o.flowers) flowersOn(p, g);
  if (o.rose) roseOn(p, g);
  if (o.wingcap) wingcapOn(p, g);
  if (o.biretta) birettaOn(p, g);
  if (o.crown) crownOn(p, g);
  if (o.hood) hoodOn(p, o.hood, g);
  if (o.veil) veilOn(p, o.veil, g);
  if (o.skin === "#b4aea6") cracksOn(p, g);
  if (s.hold) {
    const [hx, hy] = wave !== undefined ? g.waveHand(wave) : g.hangHand(1);
    holdAt(p, s.hold, hx, hy, g.u);
  }
  if (s.extra === "sweat") p.ell(300 + 0.95 * g.H.a, g.hc - 0.5 * g.H.b, 3 * g.u, 5 * g.u, "#9fd4ff", 2 * g.u);
  if (s.extra === "zzz") for (let i = 0; i < 3; i++) {
    const x = 300 + g.H.a * (0.9 + 0.35 * i), y = g.hc - g.H.b * (0.9 + 0.5 * i), z = (10 + 4 * i) * g.u;
    p.stroke([[x - z, y - z], [x + z, y - z], [x - z, y + z], [x + z, y + z]], 3 * g.u, "#3a3a6a");
  }
  if (s.extra === "shiver") for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) {
    const x = 300 + sd * (g.Ta * 1.6 + 8 * g.u), y = g.chin + 0.2 * g.HH + i * 22 * g.u;
    p.stroke([[x, y], [x + sd * 9 * g.u, y + 4 * g.u], [x, y + 8 * g.u]], 2.4 * g.u, "#6aa2d8");
  }
  return g;
};

// ---------------- animals (wide 1000 x 1000 card, base at y = 975) ----------------
const legs4 = (p: Pen, xs: number[], top: number, bot: number, w: number, col: string) => {
  for (const x of xs) { p.stroke([[x, top], [x, bot]], w + 6, INK); p.stroke([[x, top], [x, bot]], w, col); }
};
export type Beast = "lion" | "sheep" | "bird" | "tortoise" | "ox" | "eagle" | "wolf" | "wolfKing" | "dolphin";
/** gifted: the lion has its claws (and mane), the sheep its fleece */
export const drawBeast = (p: Pen, kind: Beast, s: { gifted?: boolean; light: number; blink?: number; flap?: number; happy?: boolean }) => {
  const L = s.light, eye = (x: number, y: number, r = 7) => (s.blink && s.blink > 0.6 ? p.stroke([[x - r, y], [x + r, y]], 5) : p.ell(x, y, r * 0.75, r, INK, 0));
  switch (kind) {
    case "lion": {
      const C = "#d6a24e";
      legs4(p, [380, 440, 610, 670], 760, 960, 22, shade(C, 0.8));
      if (s.gifted) for (const x of [380, 440, 610, 670]) for (const k of [-1, 0, 1]) p.poly([[x + k * 9 - 4, 962], [x + k * 9 + 4, 962], [x + k * 9 + 8, 980]], "#f4f0e6", 2.5);
      else for (const x of [380, 440, 610, 670]) p.ell(x, 965, 16, 9, shade(C, 0.8), 4);
      const body = ellPts(530, 740, 190, 95);
      p.shadedFill(body, C, mul(C, [0.72, 0.68, 0.74]), L, 190, 0.35); p.poly(body, null, 9);
      p.stroke([[715, 720], [790, 650], [815, 640]], 9, INK); p.ell(820, 636, 18, 14, "#8a5228", 5);
      if (s.gifted) { const m = ellPts(330, 610, 135, 130); p.shadedFill(m, "#9a5a26", "#6e3e1e", L, 130, 0.35); p.poly(m, null, 9); }
      const hd = ellPts(330, 615, 92, 86); p.shadedFill(hd, C, mul(C, [0.8, 0.76, 0.8]), L, 90, 0.35); p.poly(hd, null, 8);
      for (const sd of [-1, 1]) p.ell(330 + sd * 64, 545, 20, 20, C, 6);
      eye(298, 600); eye(362, 600);
      p.poly([[315, 640], [345, 640], [330, 656]], "#4a2a2a", 3); p.arc(330, 668, 22, 10, 20, 160, 5);
      break;
    }
    case "sheep": {
      legs4(p, [400, 450, 590, 640], 790, 960, 16, "#3a2e2e");
      if (s.gifted) {
        for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; p.ell(520 + Math.cos(a) * 150, 740 + Math.sin(a) * 80, 62, 54, "#f7f3ea", 6); }
        p.ell(520, 740, 165, 92, "#f7f3ea", 0);
        for (let i = 0; i < 9; i++) p.arc(420 + (i % 5) * 50, 705 + Math.floor(i / 5) * 55, 18, 12, 200, 340, 3, "#c9c2b6");
      } else {
        const b = ellPts(520, 750, 150, 72); p.shadedFill(b, "#f2b9b0", "#d08f8a", L, 150, 0.35); p.poly(b, null, 8);
        for (let i = 0; i < 4; i++) p.stroke([[470 + i * 30, 700], [478 + i * 30, 712]], 3, "#b77a74"); // goosebumps
      }
      const hd = ellPts(345, 690, 62, 70); p.shadedFill(hd, "#3d3232", "#241c1c", L, 66, 0.35); p.poly(hd, null, 7);
      for (const sd of [-1, 1]) p.ell(345 + sd * 66, 668, 26, 12, "#3d3232", 6, 0, 360, sd * 18);
      p.ell(322, 680, 10, 10, "#ffffff", 3); p.ell(368, 680, 10, 10, "#ffffff", 3); p.dot(324, 682, 4.5); p.dot(366, 682, 4.5);
      if (!s.gifted) p.ell(400, 640, 7, 11, "#9fd4ff", 3);
      break;
    }
    case "bird": {
      const C = "#4f8fd6", f = s.flap ?? 0;
      p.stroke([[495, 900], [495, 960]], 6); p.stroke([[525, 900], [525, 960]], 6);
      const b = ellPts(510, 840, 70, 62); p.shadedFill(b, C, mul(C, [0.7, 0.72, 0.8]), L, 70, 0.35); p.poly(b, null, 7);
      for (const sd of [-1, 1]) p.poly([[510 + sd * 50, 830], [510 + sd * 150, 790 - 70 * f], [510 + sd * 120, 850 - 20 * f]], shade(C, 0.85), 6);
      p.poly([[560, 830], [600, 842], [560, 852]], "#f0b030", 4); eye(540, 820, 6);
      break;
    }
    case "tortoise": {
      legs4(p, [400, 460, 580, 640], 880, 960, 24, "#7d9a54");
      const sh = ellPts(520, 880, 160, 95, 180, 360); sh.push([680, 900], [360, 900]);
      p.shadedFill(sh, "#7a6a3a", "#55482a", L, 160, 0.35); p.poly(sh, null, 8);
      for (const x of [450, 520, 590]) p.poly([[x - 30, 850], [x, 820], [x + 30, 850], [x, 880]], null, 4);
      const hd = ellPts(330, 880, 45, 38); p.shadedFill(hd, "#8aa85e", "#6a8446", L, 45, 0.35); p.poly(hd, null, 6); eye(318, 872, 6);
      break;
    }
    case "ox": {
      const C = "#8a5a3c";
      legs4(p, [330, 400, 640, 710], 760, 960, 30, shade(C, 0.75));
      const body = ellPts(520, 700, 250, 120); p.shadedFill(body, C, mul(C, [0.7, 0.68, 0.76]), L, 250, 0.35); p.poly(body, null, 10);
      p.ell(560, 690, 60, 40, shade(C, 1.25), 0);
      const hd = ellPts(250, 620, 85, 95); p.shadedFill(hd, C, mul(C, [0.75, 0.72, 0.8]), L, 90, 0.35); p.poly(hd, null, 9);
      for (const sd of [-1, 1]) p.poly([[250 + sd * 60, 550], [250 + sd * 130, 500], [250 + sd * 150, 440], [250 + sd * 100, 520], [250 + sd * 50, 570]], "#efe4c8", 6);
      p.ell(250, 680, 50, 32, "#c89a84", 6); p.dot(232, 680, 6); p.dot(268, 680, 6);
      eye(215, 600); eye(285, 600);
      p.stroke([[770, 700], [820, 760], [830, 830]], 9); p.ell(832, 840, 14, 22, "#3a2a22", 4);
      break;
    }
    case "wolf": case "wolfKing": {
      // side view, facing screen left: grey wolf; the king version keeps Lycaon's crown and purple robe scrap
      const C = "#8a8e96", king = kind === "wolfKing";
      legs4(p, [360, 410, 620, 670], 780, 960, 18, shade(C, 0.8));
      p.stroke([[730, 730], [810, 690], [850, 700]], 14, INK); p.stroke([[730, 730], [810, 690], [850, 700]], 8, shade(C, 1.1));
      const body = ellPts(520, 730, 200, 80); p.shadedFill(body, C, mul(C, [0.72, 0.72, 0.8]), L, 200, 0.35); p.poly(body, null, 9);
      if (king) { const cape: P2[] = [[440, 660], [640, 660], [660, 760], [420, 760]]; p.poly(cape, "#6a3a8a", 6); }
      const hd: P2[] = [[360, 560], [300, 600], [200, 640], [210, 680], [300, 690], [380, 700], [420, 640]];
      p.shadedFill(hd, C, mul(C, [0.78, 0.78, 0.84]), L, 120, 0.35); p.poly(hd, null, 8);
      for (const x of [330, 380]) p.poly([[x - 20, 590], [x, 520], [x + 18, 585]], shade(C, 0.9), 6);
      p.ell(212, 650, 12, 10, INK, 0);
      eye(300, 618, 8); p.stroke([[280, 600], [318, 608]], 5);
      p.stroke([[220, 680], [300, 684]], 4);
      if (king) {
        const y0 = 545, pts: P2[] = [[315, y0], [312, y0 - 36], [335, y0 - 16], [355, y0 - 44], [375, y0 - 16], [398, y0 - 36], [395, y0]];
        p.poly(pts, "#e2b24c", 5); p.ell(355, y0 - 44, 6, 6, "#c4383a", 2);
      }
      break;
    }
    case "dolphin": {
      // leaping arc, nose to screen left; flap bends the tail
      const C = "#7a9ab8", f = s.flap ?? 0;
      const body: P2[] = [[160, 640], [260, 560], [420, 520], [600, 540], [740, 610], [820, 680 + 20 * f], [760, 660], [600, 640], [420, 640], [280, 660]];
      p.shadedFill(body, C, mul(C, [0.7, 0.74, 0.82]), L, 330, 0.35); p.poly(body, null, 9);
      p.poly([[300, 640], [420, 632], [600, 632], [560, 600], [380, 600]], "#dfe8f0", 0);
      p.poly([[440, 525], [480, 440], [540, 530]], shade(C, 0.9), 7);
      p.poly([[800, 670 + 20 * f], [870, 610 + 20 * f], [860, 690 + 20 * f], [900, 740 + 20 * f], [810, 700 + 20 * f]], shade(C, 0.9), 7);
      p.poly([[420, 630], [380, 700], [470, 640]], shade(C, 0.85), 6);
      p.ell(118, 650, 46, 16, C, 7);
      eye(250, 590, 8); p.arc(200, 640, 40, 16, 10, 150, 5);
      break;
    }
    case "eagle": {
      // side view, flying toward screen left; flap 0 = wings up, 1 = wings down
      const C = "#6b4a32", f = s.flap ?? 0.5;
      const wingY = 560 - 260 * (1 - f);
      p.poly([[520, 600], [300, wingY - 40], [180, wingY + 20], [330, wingY + 60], [250, wingY + 110], [470, 650]], shade(C, 0.8), 9);
      for (let i = 0; i < 4; i++) p.stroke([[300 - i * 25, wingY - 10 + i * 30], [360 - i * 10, wingY + 40 + i * 22]], 4, shade(C, 0.55));
      p.poly([[760, 640], [870, 600], [880, 700], [770, 690]], shade(C, 0.9), 8);
      const b = ellPts(560, 660, 210, 85); p.shadedFill(b, C, mul(C, [0.72, 0.7, 0.78]), L, 210, 0.35); p.poly(b, null, 10);
      const hd = ellPts(360, 600, 75, 68); p.shadedFill(hd, "#f6f1e6", "#cfc7b8", L, 72, 0.35); p.poly(hd, null, 8);
      p.poly([[300, 590], [235, 610], [250, 650], [300, 628]], "#f0b030", 6);
      p.ell(352, 585, 10, 10, "#f0c040", 3); p.dot(349, 586, 5);
      p.stroke([[330, 565], [380, 575]], 7); // stern brow
      p.poly([[620 + 120 * (1 - f) * 0, 560], [430, wingY], [520, 600]], shade(C, 0.9), 8);
      for (const x of [520, 600]) { p.stroke([[x, 740], [x - 10, 800]], 8, "#f0b030"); for (const k of [-1, 0, 1]) p.stroke([[x - 10, 800], [x - 10 + k * 14, 822]], 4); }
      break;
    }
  }
};

// ---------------- effects ----------------
/** layered flame: outer orange, inner yellow, white core; `t` animates the flicker */
export const flameShape = (p: Pen, cx: number, cy: number, r: number, t: number) => {
  const layer = (k: number, col: string, ol: number) => {
    const pts: P2[] = [];
    for (let i = 0; i <= 24; i++) {
      const a = (i / 24) * Math.PI * 2, s = Math.sin(a), c = Math.cos(a);
      const tip = s < 0 ? 1 + 1.1 * (-s) ** 3 * (1 + 0.18 * Math.sin(t * 9 + k * 3)) : 1;
      const wob = 1 + 0.06 * Math.sin(t * 13 + i * 1.7 + k);
      pts.push([cx + c * r * k * wob * (s < 0 ? 1 - 0.55 * (-s) ** 2 : 1), cy + s * r * k * tip + (s < 0 ? 0 : 0)]);
    }
    p.poly(pts, col, ol);
  };
  layer(1, "#f2642c", r * 0.12); layer(0.7, "#ffb02e", 0); layer(0.4, "#fff2b0", 0);
};
export const fxFire = (p: Pen, t: number, n = 3) => {
  for (let i = 0; i < n; i++) flameShape(p, 128 + (i - (n - 1) / 2) * 70, 170 - (i % 2) * 20, 60 - Math.abs(i - (n - 1) / 2) * 12, t + i * 0.7);
};
export const fxStalk = (p: Pen, t: number, glow: boolean) => {
  p.band([[40, 980], [70, 60]], "#7fa24a", 26, 6, "round");
  for (const y of [760, 520, 300]) p.stroke([[30, y], [80, y - 4]], 7);
  if (glow) { p.ell(70, 56, 30, 22, "#ffb24a", 6); p.ell(70, 52, 16, 10, "#fff2b0", 0); flameShape(p, 70, 40, 14 + 2 * Math.sin(t * 10), t); }
};
/** the two Mecone piles. A: lumpy ox stomach with meat peeking out. B: glistening white fat with bone ends + sparkles */
export const fxPile = (p: Pen, which: "stomach" | "fat", t = 0, light = rad(-120)) => {
  if (which === "stomach") {
    // an ox stomach tied shut like a lumpy grey-green sack, red steaks bulging out of the open neck, stink lines
    const st: P2[] = [];
    for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2; const r = 1 + 0.1 * Math.sin(a * 5 + 1) + 0.06 * Math.sin(a * 11); st.push([500 + Math.cos(a) * 250 * r, 800 + Math.sin(a) * 165 * r]); }
    p.shadedFill(st, "#9a9670", "#666248", light, 250, 0.35); p.poly(st, null, 10);
    for (let i = 0; i < 14; i++) { const x = 330 + (i % 5) * 80 + (Math.floor(i / 5) % 2) * 40, y = 760 + Math.floor(i / 5) * 55; p.arc(x, y, 22, 14, 20, 160, 5, "#6c6848"); }
    // the neck and the meat inside it
    p.poly([[420, 660], [580, 660], [610, 600], [390, 600]], "#8c8864", 8);
    for (const [x, y, r] of [[440, 590, 52], [540, 575, 58], [490, 535, 48]] as const) {
      p.ell(x, y, r, r * 0.72, "#c4473c", 7); p.arc(x - 6, y - 4, r * 0.55, r * 0.32, 200, 340, 5, "#f2d6c8"); p.ell(x + r * 0.3, y + r * 0.15, 6, 4, "#f2d6c8", 0);
    }
    p.band([[400, 640], [600, 640]], "#7a5434", 10, 3);
    for (let i = 0; i < 3; i++) { const x = 300 + i * 200; p.stroke(Array.from({ length: 9 }, (_, k) => [x + 14 * Math.sin(k * 1.4 + t * 6), 560 - k * 22] as P2), 6, "#7d9a54"); }
  } else {
    for (const [x, y, a] of [[250, 760, -20], [760, 760, 20], [330, 900, -40], [690, 900, 35]] as const) {
      const dx = Math.cos(rad(a)) * 70, dy = Math.sin(rad(a)) * 70;
      p.band([[x, y], [x - dx, y - dy]], "#f4efe2", 18, 5, "round");
      for (const sd of [-1, 1]) p.ell(x - dx + sd * 10, y - dy, 15, 15, "#f4efe2", 5);
    }
    const st: P2[] = [];
    for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; const r = 1 + 0.04 * Math.sin(a * 4); st.push([505 + Math.cos(a) * 250 * r, 800 + Math.sin(a) * 160 * r]); }
    p.shadedFill(st, "#fffbea", "#e6dcc2", light, 250, 0.35); p.poly(st, null, 10);
    p.ell(430, 730, 90, 34, "#ffffff", 0, 0, 360, -12); p.ell(600, 860, 40, 14, "#ffffff", 0, 0, 360, -12);
    for (let i = 0; i < 4; i++) {
      const k = (t * 1.3 + i * 0.25) % 1, s = Math.sin(Math.PI * k), x = 330 + i * 120, y = 640 + (i % 2) * 260;
      p.poly([[x, y - 46 * s], [x + 11 * s, y - 11 * s], [x + 46 * s, y], [x + 11 * s, y + 11 * s], [x, y + 46 * s], [x - 11 * s, y + 11 * s], [x - 46 * s, y], [x - 11 * s, y - 11 * s]], "#fff7c0", 3 * s);
    }
  }
};
export const fxBolt = (p: Pen, seed: number) => {
  const pts: P2[] = [[100, 0]];
  for (let i = 1; i <= 7; i++) pts.push([100 + (i % 2 ? 1 : -1) * (35 + rnd(seed, i) * 30), i * 110]);
  const L: P2[] = [], R: P2[] = [];
  pts.forEach(([x, y], i) => { const w = 26 * (1 - i / 8) + 4; L.push([x - w, y]); R.push([x + w, y]); });
  p.poly([...L, ...R.reverse()], "#fff4a8", 9);
  p.stroke(pts, 8, "#ffffff");
};
export const fxChain = (p: Pen, n: number, broken = false) => {
  for (let i = 0; i < n; i++) {
    if (broken && i === Math.floor(n / 2)) continue;
    const y = 40 + i * 90, w = i % 2 ? 18 : 40;
    p.ell(64, y + 45, w, 52, null, 0);
    p.ell(64, y + 45, w, 52, "#7b8592", 11);
    p.ell(64, y + 45, Math.max(4, w - 20), 30, "#1d1a22", 0);
  }
};
export const fxSpark = (p: Pen, t: number, col = "#fff3b0") => {
  const s = 0.4 + 0.6 * Math.abs(Math.sin(t * 6));
  p.poly([[128, 128 - 110 * s], [150, 106], [128 + 110 * s, 128], [150, 150], [128, 128 + 110 * s], [106, 150], [128 - 110 * s, 128], [106, 106]], col, 6);
};
export const fxHeart = (p: Pen) => {
  const pts: P2[] = [];
  for (let i = 0; i <= 40; i++) { const t = (i / 40) * Math.PI * 2; pts.push([128 + 95 * Math.sin(t) ** 3, 118 - (78 * Math.cos(t) - 30 * Math.cos(2 * t) - 12 * Math.cos(3 * t) - 6 * Math.cos(4 * t))]); }
  p.poly(pts, "#e8485e", 10);
  p.ell(95, 85, 18, 11, "#ff9aa8", 0, 0, 360, -30);
};
export const fxMoon = (p: Pen) => { p.ell(128, 128, 110, 110, "#f4f2e4", 0); for (const [x, y, r] of [[95, 100, 18], [160, 150, 12], [120, 170, 9]] as const) p.ell(x, y, r, r, "#dedbc8", 0); };
export const fxSmoke = (p: Pen, seed: number) => {
  for (let i = 0; i < 6; i++) p.ell(70 + rnd(seed, i) * 120, 60 + rnd(seed, i + 9) * 130, 40 + rnd(seed, i + 3) * 30, 34 + rnd(seed, i + 5) * 24, i % 2 ? "#b9b4bc" : "#a29ca8", 0);
};
export const fxAltarFire = (p: Pen, t: number) => {
  for (let i = 0; i < 5; i++) p.band([[60 + i * 30, 230], [200 - i * 22, 200]], "#f4efe2", 10, 3, "round");
  fxFire(p, t, 3);
};
export const fxGlowBall = (p: Pen) => {
  p.g.globalAlpha = 1;
  const gr = p.g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, "rgba(255,190,90,0.9)"); gr.addColorStop(0.4, "rgba(255,140,50,0.35)"); gr.addColorStop(1, "rgba(255,120,40,0)");
  p.g.fillStyle = gr; p.g.fillRect(0, 0, 256, 256);
};
export { fxBurst, fxPuff, fxStars };


// ---------------- Pandora short: plagues, Hope, Erasmus's sheet ----------------
const PLAGUE_COLS = ["#8fa06a", "#9a86a8", "#8a9488", "#a8a26a"];
/** a sickness: a lumpy grey-green cloud creature with beady eyes, frowning brows, stubby arms and NO mouth
 *  (Works and Days 104: Zeus "took away speech from them", so they come silently). k = variant, t = wiggle phase. */
export const fxPlague = (p: Pen, k: number, t = 0) => {
  const col = PLAGUE_COLS[k % 4], dk = shade(col, 0.72), cx = 128, cy = 136;
  const blobs: [number, number, number][] = [[0, 0, 62], [-46, 10, 40], [46, 12, 42], [-22, -40, 38], [26, -38, 36], [0, 44, 38]];
  for (const [dx, dy, r] of blobs) p.ell(cx + dx, cy + dy, r, r * 0.92, col, 6);
  for (const [dx, dy, r] of blobs) p.ell(cx + dx, cy + dy, r - 4, r * 0.92 - 4, col, 0);
  p.ell(cx + 10, cy + 58, 44, 14, dk, 0);   // belly shade only, low: no mouth
  for (const sd of [-1, 1]) {
    const w = Math.sin(t * 6 + sd) * 8;
    p.stroke([[cx + sd * 60, cy + 18], [cx + sd * 86, cy + 2 + w], [cx + sd * 96, cy - 10 + w]], 5);
    p.dot(cx + sd * 96, cy - 10 + w, 6);
    p.ell(cx + sd * 22, cy - 6, 11, 13, "#ffffff", 3.5);
    p.dot(cx + sd * 20, cy - 3, 5.5);
    p.stroke([[cx + sd * 36, cy - 30], [cx + sd * 10, cy - 20]], 5);
  }
};
/** Hope: a tiny glowing golden sprite with little wings and a shy smile */
export const fxHope = (p: Pen, t = 0) => {
  const cx = 128, cy = 132;
  for (const sd of [-1, 1]) {
    const f = Math.sin(t * 9) * 6;
    p.poly([[cx + sd * 18, cy - 4], [cx + sd * 64, cy - 36 - f], [cx + sd * 58, cy - 10], [cx + sd * 66, cy + 4 + f / 2], [cx + sd * 22, cy + 12]], "#fff6d8", 4);
  }
  p.ell(cx, cy, 34, 40, "#ffe27a", 5);
  p.ell(cx, cy - 8, 22, 22, "#fff3b8", 0);
  for (const sd of [-1, 1]) p.arc(cx + sd * 11, cy - 6, 6, 5, 200, 340, 3.2);
  p.arc(cx, cy + 8, 9, 6, 20, 160, 3);
};
/** Erasmus's sheet: k = 0 a sketch of the tall jar, k = 1 the jar crossed out and a small lidded box drawn beside it */
export const fxSheet = (p: Pen, k: number) => {
  p.poly([[30, 20], [480, 30], [470, 490], [24, 480]], "#f3e8c8", 5);
  for (let i = 0; i < 6; i++) p.stroke([[70, 380 + i * 16], [190 + (i % 3) * 40, 380 + i * 16]], 2.4, "#8a7a5a");
  const jar: P2[] = [[150, 110], [200, 110], [205, 130], [250, 175], [262, 250], [235, 320], [170, 340], [110, 320], [88, 250], [100, 175], [145, 130]];
  p.stroke([...jar, jar[0]], 6);
  p.stroke([[110, 175], [242, 175]], 3);
  if (k >= 1) {
    p.stroke([[80, 100], [270, 350]], 10, "#b83a3a"); p.stroke([[270, 100], [80, 350]], 10, "#b83a3a");
    p.stroke([[310, 250], [430, 250], [430, 330], [310, 330], [310, 250]], 6);
    p.stroke([[300, 230], [440, 230], [430, 250], [310, 250], [300, 230]], 6);
    p.stroke([[356, 230], [362, 220], [378, 220], [384, 230]], 4);
  }
};

/** the little lidded box (pyxis) that the story wrongly gave Pandora: dark wood, brass corners, shaded for 3/4 view */
export const fxBoxSmall = (p: Pen) => {
  p.poly([[40, 120], [176, 120], [176, 220], [40, 220]], "#8a5a34", 6);
  p.poly([[176, 120], [222, 96], [222, 192], [176, 220]], "#6a4428", 6);
  p.poly([[30, 104], [182, 104], [230, 80], [78, 80]], "#a8703c", 6);
  p.poly([[30, 104], [182, 104], [182, 124], [30, 124]], "#9a6234", 5);
  p.ell(108, 168, 12, 12, "#d9b24a", 4);
  for (const [x, y] of [[44, 208], [170, 208], [44, 132], [170, 132]] as const) p.ell(x, y, 7, 7, "#d9b24a", 3);
};


// ---------------- Deucalion short: rain, the south wind, splash, a rock ----------------
/** rain streaks over a 256 x 512 card, k = 0..3 animation phase */
export const fxRain = (p: Pen, k: number) => {
  for (let i = 0; i < 70; i++) {
    const x = rnd(i, 1) * 256, y = ((rnd(i, 2) * 512 + k * 128) % 560) - 40, L = 18 + rnd(i, 3) * 22;
    p.stroke([[x, y], [x - L * 0.18, y + L]], 1.1, "rgba(225,235,250,0.55)");
  }
};
/** the South Wind as a puffing grey cloud face blowing to screen left (Ovid: "He bade the Southwind blow") */
export const fxWind = (p: Pen, t = 0) => {
  const cx = 300, cy = 250, col = "#9aa4b4";
  for (const [dx, dy, r] of [[0, 0, 120], [-90, 40, 80], [100, 30, 90], [40, -80, 80], [-60, -70, 70], [150, -40, 60]] as const) p.ell(cx + dx, cy + dy, r, r * 0.9, col, 8);
  for (const [dx, dy, r] of [[0, 0, 116], [-90, 40, 76], [100, 30, 86], [40, -80, 76], [-60, -70, 66], [150, -40, 56]] as const) p.ell(cx + dx, cy + dy, r, r * 0.9, col, 0);
  p.ell(cx - 20, cy + 20, 70, 40, shade(col, 0.88), 0);
  for (const sd of [-1, 1]) { p.ell(cx - 20 + sd * 40, cy - 30, 14, 16, "#ffffff", 4); p.dot(cx - 26 + sd * 40, cy - 28, 7); p.stroke([[cx - 20 + sd * 40 - 20, cy - 62 + sd * 6], [cx - 20 + sd * 40 + 20, cy - 58 - sd * 6]], 7); }
  p.ell(cx - 100, cy + 40, 26, 22, "#4a4652", 6);   // puffed "O" mouth, blowing left
  for (let i = 0; i < 3; i++) { const y = cy + 10 + i * 34, w = Math.sin(t * 8 + i) * 10; p.stroke([[cx - 140, y], [cx - 200, y - 6 + w], [cx - 280, y + w]], 7, "rgba(240,244,250,0.95)"); }
};
/** a white water splash (k = 0..1 growth) */
export const fxSplash = (p: Pen, k: number) => {
  const r = 60 + 160 * k, a = Math.max(0, 1 - k * 0.8);
  p.g.globalAlpha = a;
  for (let i = 0; i < 9; i++) { const ang = rad(200 + i * 17.5), x = 256 + Math.cos(ang) * r, y = 380 + Math.sin(ang) * r * 1.2; p.ell(x, y, 22 - k * 8, 30 - k * 10, "#f2f8ff", 5); }
  p.ell(256, 390, 120 + 60 * k, 26, "#e6f2ff", 5);
  p.g.globalAlpha = 1;
};
/** a stone lying on the ground or in flight */
export const fxStone = (p: Pen, v = 0) => {
  const pts: P2[] = [[40, 160], [60, 90], [130, 60], [200, 84], [220, 150], [170, 196], [80, 200]].map(([x, y]) => [x + rnd(v, x) * 14 - 7, y + rnd(v, y) * 14 - 7] as P2);
  p.shadedFill(pts, "#a8a29a", "#7a746c", rad(-120), 90, 0.35); p.poly(pts, null, 7);
  p.arc(120, 130, 30, 16, 200, 330, 4, "#6c6862");
};
