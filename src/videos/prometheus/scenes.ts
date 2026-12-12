// Who stands where in every shot of the Prometheus short, with their expressions, held props, blinks and the effect
// cards (fire, sparkles, eagle, bolt, smoke). Pure function of (shot id, time); world.ts turns the result into cards.
import * as THREE from "three";
import { Stage, Place, FxPlace, blob, lidAt, light2D, q } from "./cards";
import { drawWho, drawBeast, humanLook, LOOKS, Pose, Who, Beast, fxFire, fxStalk, fxPile, fxBolt, fxSpark, fxHeart, fxSmoke, fxAltarFire, fxGlowBall, fxBurst, fxPuff, flameShape } from "./greek";
import { SET, T, TE, V3, FPS, smooth, clamp01, SHOTS } from "./story";
import { LightName } from "./lights";
import { Expr } from "./toon";

export type Ctx = { pos: THREE.Vector3; right: THREE.Vector3; sun: THREE.Vector3; light: LightName };
export type PropState = { forgeLit?: boolean; chains?: [V3, V3][]; campfire?: boolean; altar?: boolean };

const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const { valley: VA, meadow: ME, camp: CA, forge: FO, feast: FE, crag: CR, house: HO } = SET;
const PRO_CRAG = add(CR, [0, 0, 0.65]);
const RINGS: V3[] = [add(CR, [-1.25, 2.85, 1.5]), add(CR, [1.25, 2.85, 1.5])];
const SC: Partial<Record<Who, number>> = { prometheus: 1.3, zeus: 1.3, heracles: 1.15, hephaestus: 1.15 };
const LEAD = 2 / FPS;
/** expression that switches at word onsets (2 frames early): [[phrase start time, expr], ...] */
const exprAt = (t: number, base: Expr, ch: [number, Expr][]) => { let e = base; for (const [t0, x] of ch) if (t >= t0 - LEAD) e = x; return e; };

class Builder {
  out: Stage = { places: [], fx: [] };
  constructor(public t: number, public c: Ctx) {}
  /** a character card + its contact shadow */
  who(i: number, who: Who | "humanV", at: V3, pose: Omit<Pose, "light" | "seed">, opts: { v?: number; scale?: number; shadow?: boolean; swaps?: number[] } = {}) {
    const look = who === "humanV" ? humanLook(opts.v ?? 0) : LOOKS[who];
    const name = who === "humanV" ? `human${opts.v ?? 0}` : who;
    const sc = opts.scale ?? (who === "humanV" ? 0.95 : SC[who] ?? 1);
    const light = light2D(this.c.sun, this.c.right);
    const seed = (name.length * 7 + (opts.v ?? 0) * 3) % 7 + 1;
    const p: Pose = { ...pose, light, seed, blink: pose.blink ?? lidAt(this.t, i, opts.swaps ?? []) };
    const key = `${name}|${JSON.stringify(p, (_k, v) => (typeof v === "number" ? q(v) : v))}`;
    this.out.places.push({ key, draw: (pen) => drawWho(pen, look, p), x: at[0], y: at[1], z: at[2], scale: sc });
    if (opts.shadow !== false) blob(this.out, this.c.light, this.c.sun, at[0], at[1], at[2], sc);
  }
  beast(kind: Beast, at: V3, s: { gifted?: boolean; flap?: number; blink?: number }, scale = 1, extra: Partial<Place> = {}, shadow = true) {
    const light = light2D(this.c.sun, this.c.right);
    const ps = { ...s, light };
    this.out.places.push({ key: `${kind}|${JSON.stringify(ps, (_k, v) => (typeof v === "number" ? q(v) : v))}`, draw: (p) => drawBeast(p, kind, ps), x: at[0], y: at[1], z: at[2], scale, wide: true, ...extra });
    if (shadow) blob(this.out, this.c.light, this.c.sun, at[0], at[1], at[2], scale * 1.8);
  }
  fx(p: FxPlace) { this.out.fx.push(p); }
  fire(at: V3, size = 1, key = "fire") {
    const k = Math.floor(this.t * 12) % 6;
    this.fx({ key: `${key}|${k}`, cw: 256, ch: 256, draw: (p) => fxFire(p, k * 0.5, 3), x: at[0], y: at[1] + 0.45 * size, z: at[2], w: 1.0 * size, h: 1.0 * size, mode: "glow" });
    this.fx({ key: "glowball", cw: 256, ch: 256, draw: (p) => fxGlowBall(p), x: at[0], y: at[1] + 0.4 * size, z: at[2] + 0.05, w: 3.0 * size, h: 3.0 * size, mode: "soft" });
  }
  burst(at: V3, t0: number, size = 1, col = "#fff3b0") {
    const u = (this.t - t0) / 0.35;
    if (u < 0 || u > 1) return;
    const k = Math.round(u * 8) / 8;
    this.fx({ key: `burst|${k}|${col}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, k, col), x: at[0], y: at[1], z: at[2], w: size, h: size });
  }
  puff(at: V3, t0: number, size = 1) {
    const u = (this.t - t0) / 0.6;
    if (u < 0 || u > 1) return;
    const k = Math.round(u * 10) / 10;
    this.fx({ key: `puff|${k}`, cw: 300, ch: 300, draw: (p) => fxPuff(p, k), x: at[0], y: at[1], z: at[2], w: size, h: size, mode: "soft" });
  }
  sparkle(at: V3, i: number, size = 0.35, col = "#fff3b0") {
    const k = Math.floor((this.t * 8 + i * 2.3) % 4);
    this.fx({ key: `spark|${k}|${col}`, cw: 256, ch: 256, draw: (p) => fxSpark(p, k * 0.26 + 0.3, col), x: at[0], y: at[1], z: at[2], w: size, h: size, mode: "glow" });
  }
}

// ---------------- chained Prometheus + eagle (shots 1, 2, 22-25) ----------------
const eagleAt = (t: number, land: number): { pos: V3; flap: number; roll: number } => {
  // perched on Prometheus's right shoulder, pecking down at his side (never near the chain rings)
  const perch = add(PRO_CRAG, [0.62, 0.98, -0.14]);
  if (t >= land) {
    const peck = Math.max(0, Math.sin((t - land) * 9)) ** 3;
    return { pos: add(perch, [-0.06 * peck, -0.05 * peck, 0]), flap: 0.55 + 0.1 * Math.sin(t * 3), roll: 0.18 * peck };
  }
  const u = clamp01(1 - (land - t) / 1.4), e = smooth(u);
  const from = add(CR, [7, 7, -2]);
  return { pos: [from[0] + (perch[0] - from[0]) * e, from[1] + (perch[1] - from[1]) * e + 0.6 * Math.sin(Math.PI * e), from[2] + (perch[2] - from[2]) * e], flap: 0.5 + 0.5 * Math.sin(t * 14), roll: -0.15 };
};

/** iron cuffs on both wrists, so the chains read as locked on, not held */
const cuffs = (B: Builder) => {
  for (const sd of [-1, 1]) {
    const w = add(PRO_CRAG, [sd * 0.36, 1.12, -0.12]);
    B.fx({ key: "cuff", cw: 128, ch: 96, draw: (p) => { p.poly([[14, 22], [114, 22], [114, 74], [14, 74]], "#5b636e", 7); p.stroke([[20, 36], [108, 36]], 4, "#8c96a3"); }, x: w[0], y: w[1] - 0.06, z: w[2], w: 0.2, h: 0.15 });
  }
};

export const stageFor = (id: number, t: number, c: Ctx): Stage => {
  const B = new Builder(t, c);
  const shot = SHOTS[id - 1];
  switch (id) {
    case 1: case 2: {
      const land = T("liver") - 0.25;
      const pained = t >= land;
      B.who(0, "prometheus", PRO_CRAG, { expr: pained ? "pained" : "stern", look: -0.6 }, { swaps: [land] });
      cuffs(B);
      const e = eagleAt(t, land);
      if (t > land - 1.4) B.beast("eagle", e.pos, { flap: e.flap }, 0.85, { roll: e.roll, mirror: false }, false);
      if (id === 2) for (const w of [T("single"), T("day")]) B.burst(add(CR, [0.45, 1.85, 0.2]), w, 0.45);
      break;
    }
    case 3: B.who(0, "prometheus", add(VA, [0, 0, 4.2]), { expr: exprAt(t, "neutral", [[T("Forethought"), "smile"]]), facing: 1 }); break;
    case 4: {
      // kneeling at the pit, a lump of clay in hand; the jar on its own
      B.who(0, "prometheus", add(VA, [1.2, 0.05, 4.9]), { expr: "smile", mode: "sit", hold: "clay", facing: 1 });
      const w = T("water");
      if (t > w) for (let i = 0; i < 3; i++) B.fx({ key: "drop", cw: 64, ch: 96, draw: (p) => p.ell(32, 48, 18, 28, "#7fc8ee", 5), x: 3.2 + 0.1 * i, y: 0.95 - ((t - w) * 1.5 + i * 0.25) % 0.8, z: 4.2, w: 0.08, h: 0.12 });
      break;
    }
    case 5: {
      B.who(0, "prometheus", add(VA, [0.4, 0, 4.4]), { expr: "smile", facing: -1, hold: "clay" });
      [-2.6, -1.6, -0.6].forEach((x, i) => B.who(i + 1, "clay", add(VA, [x, 0, 5.0]), { expr: "neutral", blink: 1, facing: 0 }, { scale: 0.92 }));
      break;
    }
    case 6: {
      const up = T("sky");
      [-2.6, -1.6, -0.6].forEach((x, i) => B.who(i + 1, "humanV", add(VA, [x, 0, 5.0]), { expr: t > up - LEAD ? "relief_open" : "smile", headTilt: t > up - LEAD ? -6 : 0, look: 0 }, { v: i, swaps: [up] }));
      break;
    }
    case 7: B.who(0, "epimetheus", add(ME, [0, 0, 0.2]), { expr: exprAt(t, "grin", [[T("Afterthought"), "laugh"]]), hold: "sack", facing: 1 }, { swaps: [T("Afterthought")] }); break;
    case 8: case 9: {
      B.who(0, "epimetheus", add(ME, [0, 0, 0.2]), { expr: "grin", hold: "sack", facing: 1 });
      const claws = T("Claws"), fur = T("Fur");
      B.beast("lion", add(ME, [3.0, 0, 2.0]), { gifted: t > claws + 0.15 }, 1.0);
      B.beast("sheep", add(ME, [5.5, 0, 2.4]), { gifted: t > fur + 0.15 }, 0.9);
      B.beast("bird", add(ME, [7.6, 0, 2.0]), { gifted: true, flap: id === 8 ? 0.5 + 0.5 * Math.sin(t * 12) : 0.3 }, 0.6);
      B.beast("tortoise", add(ME, [9.2, 0, 2.6]), { gifted: true }, 0.8);
      if (id === 9) { B.burst(add(ME, [3.0, 0.3, 1.7]), claws + 0.05, 0.9); B.burst(add(ME, [5.5, 0.8, 2.1]), fur + 0.05, 1.1); }
      break;
    }
    case 10: case 11: {
      const gone = T("And the gifts");
      const empty = id === 11 || t > gone - LEAD;
      B.who(0, "epimetheus", add(ME, [0, 0, 0.2]), { expr: empty ? "nervous" : "grin", hold: empty ? "sackDown" : "sack", facing: -1, extra: empty ? "sweat" : null }, { swaps: [gone] });
      if (empty && id === 10) B.puff(add(ME, [0.55, 2.1, 0.1]), gone + 0.1, 0.7);
      [-1.6, -2.4, -3.2].forEach((x, i) => B.who(i + 1, "humanV", add(ME, [x, 0, 1.5 + 0.1 * i]), {
        expr: id === 11 ? (i === 1 ? "nervous" : "neutral") : "smile", facing: 1, extra: id === 11 ? "shiver" : null,
        wave: id === 11 && t > T("No weapons") - LEAD && i === 1 ? 0.6 : undefined,
      }, { v: i + 3 }));
      break;
    }
    case 12: {
      const un = T("Unluckily");
      B.who(0, "prometheus", add(VA, [0, 0, 4.2]), { expr: t > un - LEAD ? "smile" : "grin", look: t > un - LEAD ? -1 : 0, facing: t > un - LEAD ? -1 : 0 }, { swaps: [un] });
      break;
    }
    case 13: {
      const u = clamp01((t - T("He stole fire")) / 3.2);
      B.who(0, "prometheus", add(FO, [-2.5 + 2.2 * u, 0, 1.2]), { expr: "smile", mode: "stroll", phase: (t * 1.1) % 1, hold: "flame", facing: 1, look: 1 });
      B.fire(add(FO, [-3.2, 0.75, 2.86]), 0.8);
      B.who(1, "hephaestus", add(FO, [2.4, 0, 2.6]), { expr: "neutral", mode: "sit", blink: 1, hold: "hammer", extra: "zzz" });
      B.who(2, "athena", add(FO, [4.8, 0, 1.5]), { expr: "neutral", blink: 1, hold: "spear", extra: "zzz", facing: -1 });
      break;
    }
    case 14: {
      const carve = T("carved");
      B.who(0, "zeus", add(FE, [0, 0.45, 4.45]), { expr: "smile", mode: "sit" });
      B.who(1, "athena", add(FE, [-2.2, 0, 2.6]), { expr: "neutral" });

      B.who(3, "prometheus", add(FE, [3.6, 0, -2.6]), { expr: t > carve ? "grin" : "smile", hold: "knife", facing: -1 });
      if (t < carve + 0.5) B.beast("ox", add(FE, [1.9, 0, -2.2]), {}, 1.25);
      if (t > carve + 0.3) B.puff(add(FE, [1.9, 1.0, -2.4]), carve + 0.3, 1.8);
      if (t >= carve + 0.5) { pile(B, "stomach", -1.2); pile(B, "fat", 1.2); }
      break;
    }
    case 15: case 16: pile(B, "stomach", -1.2); pile(B, "fat", 1.2); break;
    case 17: {
      const pick = T("Zeus picked") + 0.4;
      pile(B, "stomach", -1.2); pile(B, "fat", 1.2);
      B.who(0, "zeus", add(FE, [0.55, 0, -0.3]), { expr: t > pick ? "grin" : "smile", hold: t > pick ? "finger" : null, facing: 1 }, { swaps: [pick] });
      B.who(1, "prometheus", add(FE, [-2.0, 0, -0.9]), { expr: "smile", facing: 1, look: 1 });
      break;
    }
    case 18: {
      B.fx({ key: `altar|${Math.floor(t * 10) % 6}`, cw: 256, ch: 256, draw: (p) => fxAltarFire(p, (Math.floor(t * 10) % 6) * 0.5), x: CA[0] + 1.9, y: 1.35, z: CA[2] + 0.6, w: 0.9, h: 0.9, mode: "glow" });
      for (let i = 0; i < 2; i++) { const u = (t * 0.35 + i * 0.5) % 1; B.fx({ key: `smoke|${i}`, cw: 256, ch: 256, draw: (p) => fxSmoke(p, i + 3), x: CA[0] + 1.9 + 0.3 * u, y: 1.9 + 1.8 * u, z: CA[2] + 0.6, w: 0.8 + u, h: 0.8 + u, mode: "soft" }); }
      B.fire(add(CA, [0, 0, 0]), 0.9);
      [[-1.4, 1.0], [1.0, 1.5], [-0.3, 1.9]].forEach(([x, z], i) => B.who(i + 1, "humanV", add(CA, [x, 0, z]), { expr: i === 1 ? "grin" : "lick", hold: "meat" }, { v: i }));
      break;
    }
    case 19: {
      B.who(0, "zeus", add(FE, [0, 0.45, 3.85]), { expr: "stern", mode: "sit", hold: "finger" });
      const k = Math.floor(t * 15) % 3;
      if (k !== 2) B.fx({ key: `bolt|${k}`, cw: 200, ch: 800, draw: (p) => fxBolt(p, k + 1), x: FE[0] - 0.75, y: FE[1] + 2.35, z: FE[2] + 3.9, w: 0.3, h: 1.2, mode: "glow" });
      break;
    }
    case 20: {
      const hit = T("away");
      if (t < hit) B.fire(add(CA, [0, 0, 0]), 0.9);
      if (t > hit - 0.15 && t < hit + 0.1) B.fx({ key: "bolt|9", cw: 200, ch: 800, draw: (p) => fxBolt(p, 9), x: CA[0], y: 3.6, z: CA[2] + 0.6, w: 0.7, h: 2.8, mode: "glow" });
      B.puff(add(CA, [0, 0.5, -0.1]), hit + 0.05, 1.6);
      if (t > hit + 0.4) for (let i = 0; i < 2; i++) { const u = (t * 0.5 + i * 0.5) % 1; B.fx({ key: `smoke|${i}`, cw: 256, ch: 256, draw: (p) => fxSmoke(p, i + 7), x: CA[0] + 0.1, y: 0.5 + 1.4 * u, z: CA[2], w: 0.5 + 0.6 * u, h: 0.5 + 0.6 * u, mode: "soft" }); }
      [[-1.4, 1.0], [1.0, 1.5], [-0.3, 1.9]].forEach(([x, z], i) => B.who(i + 1, "humanV", add(CA, [x, 0, z]), { expr: t > hit ? "shock" : "smile", extra: t > hit + 0.5 ? "shiver" : null }, { v: i, swaps: [hit] }));
      break;
    }
    case 21: {
      const fen = T("fennel"), lit = TE("hollow fennel stalk") + 0.3;
      const u = clamp01((t - shot.a / FPS) / 2.2);
      const pp = add(CA, [-2.6 + 1.0 * u, 0, -0.2]);
      B.who(0, "prometheus", pp, { expr: "smile", mode: u < 1 ? "stroll" : "stand", phase: (t * 1.1) % 1, hold: "stalk", facing: 1, look: 1 });
      // the stalk's ember (glow card) at the stalk tip: design units (505, 33) on the 1.3-scale card, offset along the
      // camera's right axis because the card faces the camera
      const tipX = (505 - 300) * 0.00216 * 1.3, tipY = (975 - 33) * 0.00216 * 1.3;
      const kf = Math.floor(t * 12) % 4;
      B.fx({ key: `ember|${kf}`, cw: 256, ch: 256, draw: (p) => flameShape(p, 128, 160, 55, kf * 0.6), x: pp[0] + c.right.x * tipX, y: pp[1] + tipY + 0.04, z: pp[2] + c.right.z * tipX - 0.03, w: 0.26, h: 0.26, mode: "glow" });
      if (t > lit) B.fire(add(CA, [0, 0, 0]), 0.9 * smooth((t - lit) / 0.5));
      [[-1.4, 1.0], [1.0, 1.5], [-0.3, 1.9]].forEach(([x, z], i) => B.who(i + 1, "humanV", add(CA, [x, 0, z]), { expr: t > lit ? "relief_open" : "nervous", extra: t > lit ? null : "shiver" }, { v: i, swaps: [lit] }));
      void fen;
      break;
    }
    case 22: case 23: case 24: case 25: {
      const chainT = T("chained"), killT = T("killed"), freeT = T("set him free");
      let expr: Expr = "stern";
      if (id === 22) expr = t > chainT ? "shock" : "stern";
      if (id === 23) expr = "pained";
      if (id === 24) expr = "relief";
      if (id === 25) expr = t > freeT ? "relief_open" : "pained";
      B.who(0, "prometheus", PRO_CRAG, { expr, look: -0.4 }, { swaps: [chainT, freeT] });
      if ((id !== 22 || t > chainT) && (id !== 25 || t < freeT)) cuffs(B);
      if (id === 22) for (const r of RINGS) B.burst(r, chainT + 0.02, 0.6);
      if (id === 23) { const e = eagleAt(t, T("ate") - 0.25); B.beast("eagle", e.pos, { flap: e.flap }, 0.85, { roll: e.roll }, false); B.burst(add(CR, [0.45, 1.75, 0.2]), T("liver", 2), 0.45); }
      if (id === 24) for (let i = 0; i < 3; i++) B.sparkle(add(CR, [-0.15 + 0.15 * i, 1.35 + 0.12 * (i % 2), 0.45]), i, 0.22, "#ffe9a8");
      if (id === 25) {
        B.who(1, "heracles", add(CR, [2.0, 0, -2.4]), { expr: t > killT ? "grin" : "stern", hold: "bow", facing: -1 }, { swaps: [killT] });
        if (t < killT) { const e = eagleAt(t, -10); B.beast("eagle", e.pos, { flap: e.flap }, 0.85, { roll: e.roll }, false); }
        else B.puff(add(CR, [0.95, 2.6, 0.35]), killT, 1.4);
        B.burst(add(CR, [0.95, 2.6, 0.3]), killT, 0.9, "#ffffff");
        if (t > killT - 0.25 && t < killT) {
          const u = (t - (killT - 0.25)) / 0.25, a = add(CR, [1.7, 1.6, -2.4]), b = add(CR, [0.95, 2.6, 0.35]);
          B.fx({ key: "arrow", cw: 256, ch: 64, draw: (p) => { p.band([[10, 32], [230, 32]], "#8a5a34", 8, 3); p.poly([[230, 20], [252, 32], [230, 44]], "#cfd3d8", 3); }, x: a[0] + (b[0] - a[0]) * u, y: a[1] + (b[1] - a[1]) * u, z: a[2] + (b[2] - a[2]) * u, w: 0.55, h: 0.14, rot: 0.45 });
        }
        for (const r of RINGS) B.burst(add(r, [0, -0.5, -0.1]), freeT + 0.05, 0.5);
      }
      break;
    }
    case 26: {
      const pan = T("Pandora");
      B.who(0, "zeus", add(FE, [0.9, 0, 0.9]), { expr: "grin", hold: "finger", facing: -1 });
      B.who(1, "pandora", add(FE, [-0.9, 0, 0.6]), { expr: t > pan ? "smile_closed" : "smile", hold: "jar" }, { swaps: [pan] });
      for (let i = 0; i < 4; i++) B.sparkle(add(FE, [-0.9 + 0.5 * Math.cos(i * 1.7 + t), 0.8 + 0.4 * i, 0.4]), i, 0.25);
      break;
    }
    case 27: {
      const nev = T("never accept");
      B.who(0, "prometheus", add(HO, [-0.55, 0, -0.7]), { expr: t > nev ? "stern" : "neutral", hold: "finger", wave: 0.3 + 0.25 * Math.sin(t * 10), facing: 1 }, { swaps: [nev] });
      B.who(1, "epimetheus", add(HO, [0.8, 0, -0.3]), { expr: "grin", facing: -1, look: -1 });
      break;
    }
    case 28: case 29: {
      const acc = T("accepted");
      B.who(0, "epimetheus", add(HO, [1.2, 0, 0.3]), { expr: id === 29 ? "laugh" : t > acc ? "relief_open" : "grin", hold: id === 29 ? "jar" : null, facing: -1 }, { swaps: [acc] });
      B.who(1, "pandora", add(HO, [-0.5, 0, 0.1]), { expr: "smile_closed", hold: id === 29 ? null : "jar", facing: 1 });
      for (let i = 0; i < 3; i++) {
        const u = (t * 0.6 + i / 3) % 1;
        B.fx({ key: "heart", cw: 256, ch: 256, draw: (p) => fxHeart(p), x: HO[0] + 1.5 + 0.25 * Math.sin(i * 2 + t * 2), y: 2.0 + 0.9 * u, z: HO[2] + 0.2, w: 0.22 * (1 - 0.4 * u), h: 0.22 * (1 - 0.4 * u) });
      }
      break;
    }
  }
  return B.out;
};

const pile = (B: Builder, which: "stomach" | "fat", dx: number) => {
  const at = add(FE, [dx, 0.25, -1.4]);
  const k = which === "fat" ? Math.floor(B.t * 8) % 4 : 0, light = light2D(B.c.sun, B.c.right);
  B.out.places.push({ key: `pile|${which}|${k}|${q(light)}`, draw: (p) => fxPile(p, which, k * 0.25, light), x: at[0], y: at[1], z: at[2], scale: 0.62, wide: true });
  blob(B.out, B.c.light, B.c.sun, at[0], at[1], at[2], 1.2);
};

/** world-side state per shot: chains between the rock rings and Prometheus's wrists, forge glow */
export const propState = (id: number, t: number): PropState => {
  const wrist = (s: number): V3 => add(PRO_CRAG, [s * 0.36, 1.12, -0.08]);
  const chained = (id === 1 || id === 2 || id === 23 || id === 24 || (id === 22 && t > T("chained") - LEAD) || (id === 25 && t < T("set him free")));
  return {
    forgeLit: true,
    chains: chained ? [[RINGS[0], wrist(-1)], [RINGS[1], wrist(1)]] : [],
  };
};
