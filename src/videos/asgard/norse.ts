// Our own Norse cast for "The Fortification of Asgard", on the toon.ts construction (bean heads, stick limbs, plum
// thick-thin ink, painted crescents, deadpan faces): the gods, the builder (and his mountain-giant form), trolls, the
// three horses (Svadilfari, the mare, Sleipnir), and the effect cards (sun / moon icons, snow, hearts, oath glow).
// Every drawing works in the 600 x 1000 body design space (soles at y = 975) or the 1000 x 1000 wide space.
import { Pen, bodyFront, frontGeom, INK, Outfit, Expr, mul, shade, mix, fxBurst, fxPuff, fxStars, fxNote } from "./toon";

type P2 = [number, number];
const rad = (d: number) => (d * Math.PI) / 180;
const rnd = (seed: number, k: number) => { const x = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const ellPts = (cx: number, cy: number, rx: number, ry: number, a0 = 0, a1 = 360, n = 40): P2[] =>
  Array.from({ length: n + 1 }, (_, i) => { const a = rad(a0 + ((a1 - a0) * i) / n); return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)] as P2; });

// ---------------- cast ----------------
export type Who = "odin" | "thor" | "loki" | "freyja" | "heimdall" | "tyr" | "builder" | "giant" | "troll" | "jotun";
type Look = Outfit & { beard?: string; beardLong?: boolean; odinHat?: boolean; braids?: boolean; necklace?: boolean; apron?: string;
  goatee?: string; rocky?: boolean; tusks?: boolean; helm?: boolean; cloak?: string };
const BOOT = "#5a3e2c";
export const LOOKS: Record<Who, Look> = {
  // the Allfather: grey wanderer's cloak, wide-brimmed hat, one eye, long grey beard
  odin: { jacket: "#4f5f86", pants: "#3a4258", boots: BOOT, skin: "#efc6a0", hat: "hair", hair: "#cfd2d8", beard: "#d9dce2", beardLong: true, odinHat: true, cloak: "#5d6a8c", sash: "#c9a24a", build: "stout" },
  // the thunder god: red hair and beard, blue tunic, iron belt, the short-handled hammer
  thor: { jacket: "#3f6fb0", pants: "#4a3a30", boots: BOOT, skin: "#efc09a", hat: "hair", hair: "#d0552a", beard: "#d0552a", sash: "#5b636e", build: "stout" },
  // the trickster: lean, green and gold, slick black hair, pointed goatee
  loki: { jacket: "#2f8a4a", pants: "#1f2a26", boots: "#1f2a26", skin: "#f3d0ae", hat: "hair", hair: "#1c1a1e", goatee: "#1c1a1e", sash: "#e0b84a" },
  // the goddess: golden braids, rose dress, the gold necklace
  freyja: { jacket: "#d9577a", pants: "#a83e5c", boots: "#c99a4a", skin: "#f6d6b8", hat: "hair", hair: "#f0c95a", dress: "#e0607f", braids: true, necklace: true },
  heimdall: { jacket: "#f0ead8", pants: "#b9b09a", boots: "#c8a14a", skin: "#e6b48c", hat: "hair", hair: "#e9d27a", beard: "#e9d27a", sash: "#d9b24a" },
  tyr: { jacket: "#8a5a3a", pants: "#4c3e36", boots: BOOT, skin: "#dca275", hat: "hair", hair: "#3b2a22", beard: "#3b2a22", sash: "#5b636e", build: "stout", helm: true },
  // the builder in disguise: a burly mason, leather apron, black beard
  builder: { jacket: "#9a7a58", pants: "#5a4636", boots: "#3d2f2a", skin: "#d9a27c", hat: "hair", hair: "#2a1e1c", beard: "#2a1e1c", apron: "#6e4a30", build: "stout" },
  // ...and what he really was: a mountain giant, stone-grey skin, frost beard, mossy rocks on his shoulders
  giant: { jacket: "#6f7684", pants: "#545a66", boots: "#3e434e", skin: "#a3acba", hat: "hair", hair: "#5e6676", beard: "#e3e9f0", rocky: true, tusks: true, build: "stout" },
  // the eastern trolls Thor was busy with
  troll: { jacket: "#7a8a4a", pants: "#5a6436", boots: "#4a5230", skin: "#9db070", hat: "hair", hair: "#4a5a2a", rocky: true, tusks: true, build: "stout" },
  // giants on the far mountains (scowling neighbours)
  jotun: { jacket: "#7a8494", pants: "#596070", boots: "#3e434e", skin: "#b4bdca", hat: "hair", hair: "#e8eef4", beard: "#e8eef4", rocky: true, build: "stout" },
};

export type Pose = {
  expr?: Expr; mode?: "stand" | "stroll" | "sit"; phase?: number; facing?: -1 | 0 | 1; blink?: number; wave?: number; tilt?: number; headTilt?: number;
  look?: number; light: number; seed: number;
  /** what the raised (wave) or right hand holds */
  hold?: "hammer" | "hammerUp" | "spear" | "horn" | "rock" | "rope" | "finger" | "oath" | "fist" | "club" | null;
  /** extra overlay at the face */
  extra?: "sweat" | "zzz" | "steam" | "hearts" | "stars" | "tear" | null;
};

const beardOn = (p: Pen, o: Look, g: ReturnType<typeof frontGeom>, facing: number) => {
  const { hc, H, HH, u } = g, a = H.a, b = H.b, cx = 300 + 5 * u * facing, col = o.beard!, mx = 300 + 8 * u * facing;
  const top = hc + 0.22 * b, bot = hc + b + (o.beardLong ? 0.75 : 0.36) * HH, pts: P2[] = [];
  for (let i = 0; i <= 20; i++) {
    const t = i / 20, ang = rad(180 - 180 * t), r = 1 - 0.08 * Math.sin(Math.PI * t);
    const narrow = o.beardLong ? 1 - 0.35 * Math.sin(Math.PI * t) ** 4 : 1;
    pts.push([cx + Math.cos(ang) * 0.97 * a * r * narrow, top + Math.sin(Math.PI * t) ** 0.8 * (bot - top)]);
  }
  pts.push([cx + 0.72 * a, hc + 0.4 * b], [mx + 0.3 * a, hc + 0.66 * b], [mx, hc + 0.7 * b], [mx - 0.3 * a, hc + 0.66 * b], [cx - 0.72 * a, hc + 0.4 * b]);
  p.shadedFill(pts, col, mul(col, [0.82, 0.8, 0.86]), rad(-120), a, 0.35);
  p.poly(pts, null, 4.2 * u);
  const rows = o.beardLong ? 7 : 4;
  for (let i = 0; i < rows; i++) p.arc(cx + ((i % 4) - 1.5) * 0.36 * a, hc + 0.95 * b + (i % 2) * 0.2 * b + Math.floor(i / 4) * 0.35 * HH, 7 * u, 5 * u, 20, 160, 1.8 * u, mix(col, INK, 0.45));
  if (o.beardLong) for (const s of [-1, 1]) p.band([[cx + s * 0.25 * a, bot - 0.2 * HH], [cx + s * 0.2 * a, bot - 0.05 * HH]], "#c9a24a", 6 * u, 1.6 * u); // two beard rings
  for (const s of [-1, 1]) {
    const pa: P2 = [mx + s * 2 * u, hc + 0.3 * b], pb: P2 = [mx + s * 21 * u, hc + 0.42 * b];
    const dx = pb[0] - pa[0], dy = pb[1] - pa[1], l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l, wa = 8 * u, wb = 3 * u;
    p.poly([[pa[0] + nx * wa / 2, pa[1] + ny * wa / 2], [pb[0] + nx * wb / 2, pb[1] + ny * wb / 2], [pb[0] - nx * wb / 2, pb[1] - ny * wb / 2], [pa[0] - nx * wa / 2, pa[1] - ny * wa / 2]], col, 2.2 * u);
  }
};

/** Odin's wide-brimmed wanderer's hat and the patch over his right eye (screen left) */
const odinHatOn = (p: Pen, g: ReturnType<typeof frontGeom>, facing: number) => {
  const { hc, H, HH, u } = g, a = H.a, b = H.b, HAT = "#4a4f63";
  const brimY = hc - 0.42 * b;
  p.ell(300 + 3 * u * facing, brimY, 1.55 * a, 0.2 * HH, HAT, 4 * u);
  const crown: P2[] = [[300 - 0.78 * a, brimY], [300 - 0.6 * a, brimY - 0.55 * HH], [300 + 0.1 * a, brimY - 0.78 * HH], [300 + 0.62 * a, brimY - 0.5 * HH], [300 + 0.8 * a, brimY]];
  p.shadedFill(crown, HAT, mul(HAT, [0.75, 0.75, 0.82]), rad(-120), a, 0.35); p.poly(crown, null, 4 * u);
  p.band([[300 - 0.76 * a, brimY - 0.08 * HH], [300 + 0.78 * a, brimY - 0.08 * HH]], "#2e3242", 7 * u, 0);
  // eye patch: a dark disc over the left (screen) eye, strap across the brow
  const ex = 300 - 13 * u + 6 * u * facing, ey = hc - 0.02 * b;
  p.stroke([[300 - 0.95 * a, hc - 0.32 * b], [300 + 0.9 * a, hc - 0.36 * b]], 2.6 * u, INK);
  p.ell(ex, ey, 9.5 * u, 8.5 * u, "#1f1a22", 2 * u);
};

const braidsOn = (p: Pen, o: Look, g: ReturnType<typeof frontGeom>) => {
  const { hc, H, u, chin, HH } = g, a = H.a, col = o.hair!;
  for (const s of [-1, 1]) {
    const x = 300 + s * 0.98 * a;
    for (let i = 0; i < 6; i++) p.ell(x + s * (i % 2 ? 3 : -3) * u, hc + 0.2 * H.b + i * 0.13 * HH, 10 * u, 9 * u, i % 2 ? col : shade(col, 0.88), 2.6 * u);
    p.ell(x, hc + 0.2 * H.b + 6 * 0.13 * HH, 6 * u, 4 * u, "#e0607f", 2 * u);
  }
  void chin;
};
const necklaceOn = (p: Pen, g: ReturnType<typeof frontGeom>) => {
  const { chin, HH, u, tcx, Ta } = g;
  p.arc(tcx, chin + 0.04 * HH, 0.62 * Ta, 0.16 * HH, 20, 160, 3.2 * u, "#d9b24a");
  for (let i = 0; i < 5; i++) { const a = rad(30 + i * 30); p.ell(tcx + Math.cos(a) * 0.62 * Ta, chin + 0.04 * HH + Math.sin(a) * 0.16 * HH, 4.5 * u, 4.5 * u, i === 2 ? "#ffd86a" : "#d9b24a", 1.6 * u); }
};
const goateeOn = (p: Pen, o: Look, g: ReturnType<typeof frontGeom>, facing: number) => {
  const { hc, H, HH, u } = g, mx = 300 + 8 * u * facing, b = H.b;
  p.poly([[mx - 10 * u, hc + 0.78 * b], [mx + 10 * u, hc + 0.78 * b], [mx + 2 * u, hc + b + 0.16 * HH]], o.goatee!, 2.4 * u);
  for (const s of [-1, 1]) p.stroke([[mx + s * 3 * u, hc + 0.36 * b], [mx + s * 17 * u, hc + 0.3 * b]], 3 * u, o.goatee!);
};
const helmOn = (p: Pen, g: ReturnType<typeof frontGeom>) => {
  // plain round iron helm with a nose guard (no horns: Viking-age helmets had none)
  const { hc, H, u } = g, a = H.a, b = H.b, IRON = "#8c96a3";
  const dome = ellPts(300, hc - 0.35 * b, 1.03 * a, 0.72 * b, 180, 360);
  dome.push([300 + 1.03 * a, hc - 0.25 * b], [300 - 1.03 * a, hc - 0.25 * b]);
  p.shadedFill(dome, IRON, mul(IRON, [0.66, 0.66, 0.72]), rad(-120), a, 0.35); p.poly(dome, null, 4 * u);
  p.band([[300 - a, hc - 0.3 * b], [300 + a, hc - 0.3 * b]], "#6c737c", 6 * u, 1.5 * u);
  p.band([[300, hc - 0.32 * b], [300, hc + 0.1 * b]], "#6c737c", 6 * u, 1.5 * u);
};
const apronOn = (p: Pen, o: Look, g: ReturnType<typeof frontGeom>) => {
  const { chin, torsoBot, HH, Ta, tcx, u } = g;
  p.poly([[tcx - 0.7 * Ta, chin + 0.25 * HH], [tcx + 0.7 * Ta, chin + 0.25 * HH], [tcx + 0.95 * Ta, torsoBot + 0.35 * HH], [tcx - 0.95 * Ta, torsoBot + 0.35 * HH]], o.apron!, 3.4 * u);
  p.stroke([[tcx - 0.6 * Ta, chin + 0.26 * HH], [tcx - 0.25 * Ta, chin + 0.02 * HH]], 3 * u, shade(o.apron!, 0.6));
  p.stroke([[tcx + 0.6 * Ta, chin + 0.26 * HH], [tcx + 0.25 * Ta, chin + 0.02 * HH]], 3 * u, shade(o.apron!, 0.6));
  p.ell(tcx + 0.4 * Ta, torsoBot - 0.05 * HH, 12 * u, 9 * u, shade(o.apron!, 0.8), 2.2 * u); // pocket
};
/** mossy boulders on the shoulders and cracks on the skin (giants, trolls) */
const rockyOn = (p: Pen, o: Look, g: ReturnType<typeof frontGeom>) => {
  const { chin, HH, Ta, tcx, u, hc, H } = g;
  for (const s of [-1, 1]) {
    const pts: P2[] = [[tcx + s * 0.75 * Ta, chin + 0.12 * HH], [tcx + s * 1.05 * Ta, chin - 0.06 * HH], [tcx + s * 1.4 * Ta, chin + 0.02 * HH], [tcx + s * 1.45 * Ta, chin + 0.22 * HH], [tcx + s * 1.0 * Ta, chin + 0.3 * HH]];
    p.shadedFill(pts, shade(o.jacket, 1.15), shade(o.jacket, 0.75), rad(-120), Ta, 0.35); p.poly(pts, null, 3.6 * u);
    p.ell(tcx + s * 1.15 * Ta, chin + 0.0 * HH, 10 * u, 5 * u, "#6f9a4a", 0);
  }
  p.stroke([[300 + 0.3 * H.a, hc - 0.6 * H.b], [300 + 0.42 * H.a, hc - 0.45 * H.b], [300 + 0.36 * H.a, hc - 0.32 * H.b]], 2 * u, mix(o.skin!, INK, 0.5));
};
const tusksOn = (p: Pen, g: ReturnType<typeof frontGeom>, facing: number) => {
  const { hc, H, u } = g, mx = 300 + 8 * u * facing, y = hc + 0.5 * H.b;
  for (const s of [-1, 1]) p.poly([[mx + s * 7 * u, y], [mx + s * 13 * u, y], [mx + s * 10 * u, y - 11 * u]], "#f4efe2", 1.8 * u);
};

/** held things, drawn at a hand point [hx, hy] in design units; u = 1 % of the head width */
const holdAt = (p: Pen, what: NonNullable<Pose["hold"]>, hx: number, hy: number, u: number) => {
  switch (what) {
    case "hammer": case "hammerUp": {
      // Mjolnir: short handle, wide iron head with knotwork band
      // a chunky block head (taller than a sign would be), dark iron, on a short thick leather-wrapped handle
      const up = what === "hammerUp";
      const hy2 = up ? hy - 34 * u : hy + 30 * u;
      p.band([[hx, hy + (up ? 12 : -12) * u], [hx, hy2]], "#5a3c26", 10 * u, 2.4 * u, "round");
      const top = up ? hy2 - 44 * u : hy2 - 4 * u, bot = up ? hy2 + 4 * u : hy2 + 44 * u;
      const head: P2[] = [[hx - 27 * u, top + 4 * u], [hx - 23 * u, top], [hx + 23 * u, top], [hx + 27 * u, top + 4 * u], [hx + 27 * u, bot - 4 * u], [hx + 23 * u, bot], [hx - 23 * u, bot], [hx - 27 * u, bot - 4 * u]];
      p.shadedFill(head, "#6c737c", "#3e434c", rad(-120), 27 * u, 0.35); p.poly(head, null, 4 * u);
      p.ell(hx, (top + bot) / 2, 9 * u, 9 * u, "#c9a24a", 2 * u);
      for (const s2 of [-1, 1]) p.stroke([[hx + s2 * 17 * u, top + 8 * u], [hx + s2 * 17 * u, bot - 8 * u]], 2.4 * u, "#4a5058");
      p.dot(hx, hy, 6 * u); break;
    }
    case "spear":
      p.band([[hx, hy + 150 * u], [hx, hy - 170 * u]], "#8a6038", 4.5 * u, 1.4 * u, "round");
      p.poly([[hx, hy - 215 * u], [hx + 11 * u, hy - 176 * u], [hx, hy - 166 * u], [hx - 11 * u, hy - 176 * u]], "#e3c35a", 2 * u);
      p.dot(hx, hy, 6 * u); break;
    case "horn":
      p.band([[hx - 6 * u, hy + 6 * u], [hx + 30 * u, hy - 30 * u], [hx + 50 * u, hy - 70 * u]], "#efe2c0", 10 * u, 2 * u, "round");
      p.ell(hx + 52 * u, hy - 74 * u, 10 * u, 7 * u, "#d9b24a", 2 * u);
      p.dot(hx, hy, 6 * u); break;
    case "rock": {
      const r = ellPts(hx - 10 * u, hy - 30 * u, 48 * u, 36 * u, 0, 360, 9);
      p.shadedFill(r, "#8f8574", "#5f584a", rad(-120), 48 * u, 0.35); p.poly(r, null, 3.5 * u);
      p.stroke([[hx - 30 * u, hy - 44 * u], [hx - 12 * u, hy - 30 * u], [hx - 16 * u, hy - 12 * u]], 2.6 * u, "#3e382e"); // crack: a stone, not a bubble
      p.dot(hx, hy, 6 * u); break;
    }
    case "rope":
      p.stroke([[hx, hy], [hx + 60 * u, hy + 30 * u], [hx + 120 * u, hy + 20 * u]], 3 * u, "#c9a46a");
      p.dot(hx, hy, 6 * u); break;
    case "finger":
      p.stroke([[hx, hy], [hx + 2 * u, hy - 18 * u]], 4.5 * u);
      p.dot(hx, hy, 6 * u); break;
    case "oath":
      // open palm raised: a small fan of finger strokes
      for (let i = -2; i <= 2; i++) p.stroke([[hx, hy], [hx + i * 4 * u, hy - 16 * u]], 3.4 * u);
      p.dot(hx, hy, 6.5 * u); break;
    case "fist": p.dot(hx, hy, 8.5 * u); break;
    case "club":
      p.band([[hx, hy + 14 * u], [hx + 8 * u, hy - 90 * u]], "#7a5a3a", 12 * u, 2.4 * u, "round");
      p.ell(hx + 10 * u, hy - 96 * u, 18 * u, 22 * u, "#7a5a3a", 3 * u);
      p.dot(hx, hy, 6.5 * u); break;
  }
};

/** a whole character, front / 3-4 view, with this short's overlays */
export const drawWho = (p: Pen, o: Look, s: Pose) => {
  const facing = s.facing ?? 0, mode = s.mode ?? "stand";
  const raise = s.hold === "hammerUp" || s.hold === "spear" || s.hold === "finger" || s.hold === "oath" || s.hold === "horn" || s.hold === "club";
  const wave = s.wave ?? (raise ? (s.hold === "spear" || s.hold === "club" ? 0.1 : 0.55) : undefined);
  const g = frontGeom(o, s.seed, facing, mode === "sit" ? "sit" : "stand");
  // cloak behind the body (Odin)
  if (o.cloak && mode !== "sit") {
    const { chin, HH, Ta, tcx, u } = g;
    const cl: P2[] = [[tcx - 1.1 * Ta, chin + 0.05 * HH], [tcx + 1.1 * Ta, chin + 0.05 * HH], [tcx + 1.55 * Ta, 975 - 0.25 * HH], [tcx - 1.55 * Ta, 975 - 0.25 * HH]];
    p.shadedFill(cl, o.cloak, mul(o.cloak, [0.7, 0.7, 0.78]), rad(-120), Ta, 0.35); p.poly(cl, null, 4 * u);
  }
  bodyFront(p, o, { mode: mode === "sit" ? "sit" : mode, phase: s.phase ?? 0, expr: s.expr ?? "neutral", facing, blink: s.blink ?? 0, wave, tilt: s.tilt ?? 0,
    headTilt: s.headTilt ?? 0, look: s.look ?? 0, light: s.light, seed: s.seed, lift: 40 });
  if (o.apron && mode !== "sit") apronOn(p, o, g);
  if (o.rocky) rockyOn(p, o, g);
  if (o.braids) braidsOn(p, o, g);
  if (o.necklace) necklaceOn(p, g);
  if (o.beard) beardOn(p, o, g, facing);
  if (o.goatee) goateeOn(p, o, g, facing);
  if (o.tusks) tusksOn(p, g, facing);
  if (o.helm) helmOn(p, g);
  if (o.odinHat) odinHatOn(p, g, facing);
  if (s.hold) {
    const [hx, hy] = wave !== undefined ? g.waveHand(wave) : g.hangHand(1);
    holdAt(p, s.hold, hx, hy, g.u);
  }
  const u = g.u;
  if (s.extra === "sweat") p.ell(300 + 0.95 * g.H.a, g.hc - 0.5 * g.H.b, 3 * u, 5 * u, "#9fd4ff", 2 * u);
  if (s.extra === "tear") for (const sd of [-1, 1]) p.ell(300 + sd * 13 * u, g.hc + 0.25 * g.H.b, 2.6 * u, 4.6 * u, "#9fd4ff", 1.6 * u);
  if (s.extra === "zzz") for (let i = 0; i < 3; i++) {
    const x = 300 + g.H.a * (0.9 + 0.35 * i), y = g.hc - g.H.b * (0.9 + 0.5 * i), z = (10 + 4 * i) * u;
    p.stroke([[x - z, y - z], [x + z, y - z], [x - z, y + z], [x + z, y + z]], 3 * u, "#3a3a6a");
  }
  if (s.extra === "steam") for (const sd of [-1, 1]) for (let i = 0; i < 2; i++) {
    const x = 300 + sd * (g.H.a * 0.9 + i * 14 * u), y = g.crown + 10 * u - i * 20 * u;
    for (const [dx, dy, rr] of [[0, 0, 1], [-9, 5, 0.75], [9, 4, 0.7], [0, -8, 0.6]] as const) p.ell(x + dx * u, y + dy * u, 11 * rr * u, 9 * rr * u, "#f4f4f8", 0);
    p.stroke([[x - 14 * u, y + 2 * u], [x - 6 * u, y - 10 * u], [x + 8 * u, y - 9 * u], [x + 15 * u, y + 3 * u]], 2 * u, "#9aa0b0"); // a puff of steam
  }
  if (s.extra === "hearts") for (let i = 0; i < 2; i++) heartAt(p, 300 + (i ? 1 : -1) * g.H.a * 1.05, g.crown + 6 * u - i * 18 * u, 11 * u);
  if (s.extra === "stars") for (let i = 0; i < 3; i++) { const a = rad(200 + i * 70); starAt(p, 300 + Math.cos(a) * g.H.a * 1.1, g.crown + 10 * u + Math.sin(a) * 18 * u, 10 * u, "#ffe36a"); }
  return g;
};

const heartAt = (p: Pen, x: number, y: number, r: number) => {
  const pts: P2[] = [];
  for (let i = 0; i <= 30; i++) { const t = (i / 30) * Math.PI * 2; pts.push([x + r * Math.sin(t) ** 3, y - (r / 16) * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]); }
  p.poly(pts, "#e8485e", r * 0.22);
};
const starAt = (p: Pen, x: number, y: number, r: number, col: string) => {
  const pts: P2[] = [];
  for (let i = 0; i < 10; i++) { const a = rad(-90 + i * 36), k = i % 2 ? 0.45 : 1; pts.push([x + Math.cos(a) * r * k, y + Math.sin(a) * r * k]); }
  p.poly(pts, col, r * 0.2);
};

// ---------------- horses (wide 1000 x 1000 card, hooves at y = 975, facing screen LEFT) ----------------
export type Horse = "stallion" | "mare" | "sleipnir" | "foal";
export type HorseState = { light: number; gait?: number; run?: boolean; blink?: number; expr?: "calm" | "love" | "strain" | "happy" | "sly"; haul?: number; rearing?: boolean };
/** gait 0..1 cycles the legs; run = gallop stretch; haul = load behind (0 none, 1-3 boulders on a sledge) */
export const drawHorse = (p: Pen, kind: Horse, s: HorseState) => {
  const L = s.light;
  const C = kind === "stallion" ? "#4a3428" : kind === "mare" ? "#c8824a" : "#aab0b8";
  const MANE = kind === "stallion" ? "#1e1714" : kind === "mare" ? "#f4e2b8" : "#e8eaee";
  const small = kind === "foal";
  const k = small ? 0.62 : 1, ox = small ? 200 : 0, oy = small ? 975 * (1 - 0.62) : 0;
  const X = (x: number) => ox + x * k + (small ? 120 : 0), Y = (y: number) => oy + y * k;
  const g = s.gait ?? 0, two = Math.PI * 2;
  // load behind the horse (wooden sledge + boulders) with traces to the collar
  if (s.haul && s.haul > 0) {
    const sx = 740, sy = 930;
    p.stroke([[X(600), Y(690)], [X(sx + 40), Y(sy - 40)]], 5 * k, "#7a5434");
    p.stroke([[X(610), Y(720)], [X(sx + 40), Y(sy - 10)]], 5 * k, "#7a5434");
    const boulders: [number, number, number][] = [[sx + 100, sy - 80, 95], [sx + 190, sy - 70, 80], [sx + 150, sy - 175, 75]];
    for (let i = 0; i < Math.min(3, s.haul); i++) {
      const [bx, by, br] = boulders[i], pts = ellPts(X(bx), Y(by), br * k, br * 0.82 * k, 0, 360, 8);
      p.shadedFill(pts, "#a39886", "#6f685a", L, br * k, 0.35); p.poly(pts, null, 7 * k);
    }
    p.poly([[X(sx + 10), Y(sy)], [X(sx + 280), Y(sy)], [X(sx + 290), Y(sy + 30)], [X(sx), Y(sy + 30)]], "#8a6040", 6 * k);
    p.stroke([[X(sx - 20), Y(sy + 38)], [X(sx + 300), Y(sy + 38)], [X(sx + 320), Y(sy + 20)]], 7 * k, "#5a3c26");
  }
  // legs: 4 (or Sleipnir's 8: two sets offset), with hooves
  const legSets = kind === "sleipnir" || kind === "foal" ? [[-22, 0.5], [22, 0]] : [[0, 0]];
  const hipY = 720, legBot = 960;
  const leg = (x: number, ph: number, front: boolean, back: boolean) => {
    const sw = s.run ? 70 * Math.sin(two * (g + ph)) : 18 * Math.sin(two * (g + ph));
    const lift = Math.max(0, Math.sin(two * (g + ph))) * (s.run ? 60 : 20);
    const top: P2 = [X(x), Y(hipY)], knee: P2 = [X(x + sw * 0.5 + (front ? -6 : 8)), Y(840 - lift * 0.4)], foot: P2 = [X(x + sw), Y(legBot - lift)];
    const col = back ? shade(C, 0.72) : shade(C, 0.9);
    p.stroke([top, knee, foot], 34 * k, INK); p.stroke([top, knee, foot], 24 * k, col);
    p.poly([[foot[0] - 15 * k, foot[1] - 6 * k], [foot[0] + 15 * k, foot[1] - 6 * k], [foot[0] + 17 * k, foot[1] + 14 * k], [foot[0] - 17 * k, foot[1] + 14 * k]], "#2a2220", 4 * k);
  };
  // far legs first
  for (const [dx, ph] of legSets) { leg(330 + dx, 0.5 + ph, true, true); leg(620 + dx, 0 + ph, false, true); }
  // tail
  const tw = s.run ? -0.5 : 0.15 * Math.sin(two * g);
  const tail: P2[] = [[X(690), Y(600)], [X(780), Y(620 + 60 * tw)], [X(820), Y(760 + 40 * tw)], [X(790), Y(820)], [X(745), Y(700)], [X(690), Y(640)]];
  p.shadedFill(tail, MANE, shade(MANE, 0.8), L, 80 * k, 0.35); p.poly(tail, null, 7 * k);
  // body
  const body = ellPts(X(500), Y(660), 230 * k, 110 * k);
  p.shadedFill(body, C, mul(C, [0.72, 0.68, 0.76]), L, 230 * k, 0.35); p.poly(body, null, 10 * k);
  // neck + head (rearing lifts it)
  const rr = s.rearing ? -40 : 0;
  const neck: P2[] = [[X(380), Y(600)], [X(300), Y(430 + rr)], [X(230), Y(410 + rr)], [X(200), Y(470 + rr)], [X(290), Y(640)], [X(340), Y(700)]];
  p.shadedFill(neck, C, mul(C, [0.74, 0.7, 0.78]), L, 120 * k, 0.35); p.poly(neck, null, 9 * k);
  const head: P2[] = [[X(270), Y(410 + rr)], [X(200), Y(380 + rr)], [X(110), Y(470 + rr)], [X(95), Y(520 + rr)], [X(130), Y(545 + rr)], [X(195), Y(520 + rr)], [X(260), Y(480 + rr)]];
  p.shadedFill(head, C, mul(C, [0.78, 0.74, 0.8]), L, 110 * k, 0.35); p.poly(head, null, 9 * k);
  p.ell(X(112), Y(520 + rr), 9 * k, 7 * k, INK, 0); // nostril
  if (kind === "stallion" || kind === "mare") p.ell(X(190), Y(430 + rr), 20 * k, 9 * k, "#efe4cc", 0); // blaze
  // ears
  p.poly([[X(235), Y(395 + rr)], [X(245), Y(335 + rr)], [X(265), Y(400 + rr)]], C, 6 * k);
  p.poly([[X(255), Y(400 + rr)], [X(272), Y(345 + rr)], [X(285), Y(408 + rr)]], shade(C, 0.85), 6 * k);
  // mane along the neck
  for (let i = 0; i < 6; i++) {
    const t = i / 5, x = 300 + t * 90, y = 420 + rr + t * (590 - 420 - rr);
    p.ell(X(x + 18), Y(y), 26 * k, 34 * k, MANE, 5 * k, 0, 360, -30);
  }
  // eye + expression
  const ex = X(200), ey = Y(440 + rr), e = s.expr ?? "calm";
  if (s.blink && s.blink > 0.6) p.stroke([[ex - 12 * k, ey], [ex + 12 * k, ey]], 6 * k);
  else if (e === "love") heartAt(p, ex, ey, 16 * k);
  else if (e === "happy") p.arc(ex, ey + 4 * k, 12 * k, 9 * k, 200, 340, 6 * k);
  else if (e === "strain") { p.stroke([[ex - 12 * k, ey - 8 * k], [ex + 4 * k, ey], [ex - 12 * k, ey + 8 * k]], 6 * k); p.ell(X(250), Y(380 + rr), 6 * k, 10 * k, "#9fd4ff", 3 * k); }
  else if (e === "sly") { p.ell(ex, ey, 11 * k, 11 * k, "#ffffff", 4 * k, 0, 360); p.ell(ex - 2 * k, ey + 2 * k, 6 * k, 7 * k, "#2f8a4a", 0); p.stroke([[ex - 14 * k, ey - 6 * k], [ex + 12 * k, ey - 12 * k]], 6 * k); }
  else { p.ell(ex, ey, 8 * k, 10 * k, INK, 0); }
  // mare: a green-and-gold ribbon in the mane (Loki's colours, the clue)
  if (kind === "mare") { p.ell(X(330), Y(440 + rr), 22 * k, 12 * k, "#2f8a4a", 4 * k); p.ell(X(330), Y(440 + rr), 7 * k, 7 * k, "#e0b84a", 2.4 * k); }
  // collar for the working stallion
  if (kind === "stallion" && s.haul && s.haul > 0) p.band([[X(330), Y(540)], [X(360), Y(700)]], "#7a5434", 26 * k, 5 * k);
  // near legs last
  for (const [dx, ph] of legSets) { leg(360 + dx, 0 + ph, true, false); leg(650 + dx, 0.5 + ph, false, false); }
};

// ---------------- effect cards (256 x 256 unless noted) ----------------
export const fxSunIcon = (p: Pen, t = 0) => {
  for (let i = 0; i < 12; i++) { const a = rad(i * 30 + t * 40); p.band([[128 + Math.cos(a) * 70, 128 + Math.sin(a) * 70], [128 + Math.cos(a) * 112, 128 + Math.sin(a) * 112]], "#ffc23a", 16, 4, "round"); }
  p.ell(128, 128, 62, 62, "#ffd84a", 7); p.ell(108, 108, 18, 12, "#fff6c0", 0, 0, 360, -30);
};
export const fxMoonIcon = (p: Pen) => {
  const pts: P2[] = [];
  for (let i = 0; i <= 30; i++) { const a = rad(60 + (i / 30) * 240); pts.push([128 + Math.cos(a) * 100, 128 + Math.sin(a) * 100]); }
  for (let i = 30; i >= 0; i--) { const a = rad(60 + (i / 30) * 240); pts.push([158 + Math.cos(a) * 78, 118 + Math.sin(a) * 82]); }
  p.poly(pts, "#f4eebc", 7);
};
export const fxSnow = (p: Pen, seed: number) => {
  for (let i = 0; i < 26; i++) p.ell(rnd(seed, i) * 256, rnd(seed, i + 40) * 256, 3 + rnd(seed, i + 80) * 4, 3 + rnd(seed, i + 80) * 4, "#ffffff", 0);
};
export const fxHeart = (p: Pen) => heartAt(p, 128, 128, 100);
export const fxStar = (p: Pen, col = "#ffe36a") => starAt(p, 128, 128, 110, col);
export const fxMoon = (p: Pen) => { p.ell(128, 128, 110, 110, "#f4f2e4", 0); for (const [x, y, r] of [[95, 100, 18], [160, 150, 12], [120, 170, 9]] as const) p.ell(x, y, r, r, "#dedbc8", 0); };
export const fxSpark = (p: Pen, t: number, col = "#fff3b0") => {
  const s = 0.4 + 0.6 * Math.abs(Math.sin(t * 6));
  p.poly([[128, 128 - 110 * s], [150, 106], [128 + 110 * s, 128], [150, 150], [128, 128 + 110 * s], [106, 150], [128 - 110 * s, 128], [106, 106]], col, 6);
};
export const fxBolt = (p: Pen, seed: number) => {
  const pts: P2[] = [[100, 0]];
  for (let i = 1; i <= 7; i++) pts.push([100 + (i % 2 ? 1 : -1) * (35 + rnd(seed, i) * 30), i * 110]);
  const Lp: P2[] = [], R: P2[] = [];
  pts.forEach(([x, y], i) => { const w = 26 * (1 - i / 8) + 4; Lp.push([x - w, y]); R.push([x + w, y]); });
  p.poly([...Lp, ...R.reverse()], "#fff4a8", 9);
  p.stroke(pts, 8, "#ffffff");
};
export const fxDust = (p: Pen, seed: number) => {
  for (let i = 0; i < 6; i++) p.ell(70 + rnd(seed, i) * 120, 90 + rnd(seed, i + 9) * 100, 34 + rnd(seed, i + 3) * 26, 28 + rnd(seed, i + 5) * 20, i % 2 ? "#d8cbb4" : "#c4b59c", 0);
};
/** a speech-free "NEIGH" stand-in: three bouncing music notes */
export const fxNeigh = (p: Pen, k: number) => fxNote(p, k);
export const fxGlowBall = (p: Pen, col = "255,214,120") => {
  const gr = p.g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, `rgba(${col},0.95)`); gr.addColorStop(0.4, `rgba(${col},0.35)`); gr.addColorStop(1, `rgba(${col},0)`);
  p.g.fillStyle = gr; p.g.fillRect(0, 0, 256, 256);
};
export { fxBurst, fxPuff, fxStars };
