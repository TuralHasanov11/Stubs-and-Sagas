// Who stands where in every shot of the Egypt short, with expressions, held props, blinks and effect cards (sneeze spray,
// tears, splashes, orbs, halos). Pure function of (shot id, time); world.ts turns the result into cards.
import * as THREE from "three";
import { Stage, Place, FxPlace, blob, lidAt, light2D, q } from "./cards";
import { drawWho, drawEye, drawCobra, drawNutArch, drawGebLie, humanLook, LOOKS, KD, Pose, Who, EyeMood, fxSpray, fxTear, fxOrb, fxHalo, fxQuestion, fxSpark, fxHeart, fxBolt, fxSteam, fxSplash, fxRipple, fxBubble, fxPop } from "./cast";
import { SET, MOUND, T, TE, V3, FPS, smooth, clamp01, SHOTS, BABIES, BABY_X } from "./story";
import { LightName } from "./lights";
import { Expr } from "./toon";

export type Ctx = { pos: THREE.Vector3; right: THREE.Vector3; sun: THREE.Vector3; light: LightName };
/** world-side state per shot: the mound's height offset, the game table, crosses on the calendar, the five extra tiles */
export type PropState = { mound?: number; table?: boolean; pieces?: number; hop?: number; crosses?: number; extra?: number[] };

const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const { nun: NU, egypt: EG, heaven: HV, wall: CW } = SET;
const M = MOUND, LEAD = 2 / FPS;
const SC: Partial<Record<Who, number>> = { atum: 1.3, geb: 1.1, thoth: 1.08, moon: 1.05 };
const SEEDS: Partial<Record<Who, number>> = { atum: 1, shu: 3, tefnut: 5, geb: 2, nut: 4, nutP: 4, thoth: 6, moon: 1 };
const ease = (t: number, t0: number, d: number) => smooth((t - t0) / d);
/** pop-in scale with a small overshoot */
const pop = (t: number, t0: number, d = 0.28) => { const u = clamp01((t - t0) / d); return u <= 0 ? 0 : u >= 1 ? 1 : 1 + 1.7 * (u - 1) ** 3 + 0.7 * (u - 1) ** 2; };

type WhoOpts = { v?: number; scale?: number; shadow?: boolean; swaps?: number[]; roll?: number };
class Builder {
  out: Stage = { places: [], fx: [] };
  constructor(public t: number, public c: Ctx) {}
  who(i: number, who: Who | "human", at: V3, pose: Omit<Pose, "light" | "seed">, o: WhoOpts = {}) {
    const look = who === "human" ? humanLook(o.v ?? 0) : LOOKS[who], sc = o.scale ?? (who === "human" ? 0.95 : SC[who] ?? 1);
    if (sc < 0.02) return;
    const seed = who === "human" ? ((o.v ?? 0) % 6) + 1 : SEEDS[who] ?? (who.length % 6) + 1;
    const p: Pose = { ...pose, light: light2D(this.c.sun, this.c.right), seed, blink: pose.blink ?? lidAt(this.t, i, o.swaps ?? []) };
    const key = `${who}${o.v ?? 0}|${JSON.stringify(p, (_k, v) => (typeof v === "number" ? q(v, 60) : v))}`;
    this.out.places.push({ key, draw: (pen) => drawWho(pen, look, p), x: at[0], y: at[1], z: at[2], scale: sc / KD, roll: o.roll });
    if (o.shadow !== false) blob(this.out, this.c.light, this.c.sun, at[0], at[1], at[2], sc);
  }
  card(key: string, at: V3, scale: number, draw: Place["draw"], extra: Partial<Place> = {}, shadow = 1) {
    this.out.places.push({ key, draw, x: at[0], y: at[1], z: at[2], scale, ...extra });
    if (shadow) blob(this.out, this.c.light, this.c.sun, at[0], at[1], at[2], scale * shadow);
  }
  eye(at: V3, s: Parameters<typeof drawEye>[1], scale = 0.8, extra: Partial<Place> = {}, shadow = 1.2) {
    const k = { ...s, phase: s.phase === undefined ? undefined : Math.round((s.phase % 1) * 16) / 16, look: q(s.look ?? 0, 10) };
    this.card(`eye|${JSON.stringify(k)}`, at, scale, (p) => drawEye(p, k), extra, shadow);
  }
  fx(p: FxPlace) { this.out.fx.push(p); }
  anim(name: string, at: V3, t0: number, dur: number, w: number, h: number, cw: number, ch: number, draw: (p: Parameters<FxPlace["draw"]>[0], k: number) => void, mode: FxPlace["mode"] = "soft", n = 12) {
    const u = (this.t - t0) / dur; if (u < 0 || u > 1) return;
    const k = Math.round(u * n) / n;
    this.fx({ key: `${name}|${k}`, cw, ch, draw: (p) => draw(p, k), x: at[0], y: at[1], z: at[2], w, h, mode });
  }
  burst(at: V3, t0: number, size = 1, col = "#ffe28a") { this.anim(`pop|${col}`, at, t0, 0.4, size, size, 500, 500, (p, k) => fxPop(p, k, col), "soft", 10); }
  puff(at: V3, t0: number, size = 1) { this.anim("steam", at, t0, 0.5, size, size * 0.78, 256, 200, fxSteam, "soft", 10); }
  splash(at: V3, t0: number, size = 1.4) { this.anim("splash", [at[0], at[1] + size * 0.28, at[2]], t0, 0.55, size, size, 512, 512, fxSplash, "soft", 10); }
  ripple(x: number, z: number, w: number) { const k = q((this.t * 0.7) % 1, 12); this.fx({ key: `ripple|${k}`, cw: 512, ch: 128, draw: (p) => fxRipple(p, k), x, y: 0.03, z: z - 0.05, w, h: w * 0.25, mode: "soft" }); }
  spray(at: V3, t0: number, dir: number, size = 2.2, wet = false) { this.anim(`spray|${dir}|${wet}`, at, t0, 0.55, size, size * 0.667, 600, 400, (p, k) => fxSpray(p, k, dir, wet), "soft", 14); }
  tear(at: V3, size: number, face: Parameters<typeof fxTear>[1] = null, sq = 0) { const s = q(sq, 8); this.fx({ key: `tear|${face}|${s}`, cw: 256, ch: 320, draw: (p) => fxTear(p, face, s), x: at[0], y: at[1], z: at[2], w: size * 0.8, h: size }); }
  sparkle(at: V3, i: number, size = 0.35, col = "#fff3b0") { const k = Math.floor((this.t * 8 + i * 2.3) % 4); this.fx({ key: `spark|${k}|${col}`, cw: 256, ch: 256, draw: (p) => fxSpark(p, k * 0.26 + 0.3, col), x: at[0], y: at[1], z: at[2], w: size, h: size, mode: "glow" }); }
  /** a soft glow; always placed behind the subject (camera looks toward +z) */
  halo(at: V3, size: number, rgb: string) { this.fx({ key: `halo|${rgb}`, cw: 256, ch: 256, draw: (p) => fxHalo(p, rgb), x: at[0], y: at[1], z: at[2], w: size, h: size, mode: "soft" }); }
  orb(at: V3, size = 0.32) { this.halo([at[0], at[1], at[2] + 0.02], size * 3, "250,248,215"); this.fx({ key: "orb", cw: 256, ch: 256, draw: fxOrb, x: at[0], y: at[1], z: at[2], w: size * 2, h: size * 2 }); }
}

/** Atum on the mound */
const ATUM: V3 = [0, M, 0];
/** a newborn god flies from the mouth `from` to the ground `to` during [t0, t1], spinning, and lands with a puff */
const fling = (B: Builder, i: number, who: Who, from: V3, to: V3, t0: number, t1: number, scale: number, pose: Omit<Pose, "light" | "seed">, dir: number) => {
  const u = clamp01((B.t - t0) / (t1 - t0)); if (B.t < t0) return;
  if (u < 1) B.who(i, who, [from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * u + 0.9 * Math.sin(Math.PI * u), to[2] - 0.1], { expr: "shock", wave: 0.9, wave2: 0.9 }, { scale: scale * (0.25 + 0.75 * u), shadow: false, roll: dir * 0.5 * Math.sin((1 - u) * 9) * (1 - u) });
  else { B.who(i, who, to, pose, { scale }); B.puff([to[0], to[1] + 0.25, to[2] - 0.2], t1, 1.3); }
};
const TABLE = { thoth: [0.82, 0, 2.1] as V3, moon: [-0.82, 0, 2.1] as V3 };
const moonDark = (t: number) => 0.62 * clamp01((t - T("won a little")) / (T("until he had") - T("won a little")));
const game = (B: Builder, thoth: Omit<Pose, "light" | "seed">, moon: Omit<Pose, "light" | "seed">, dark: number) => {
  B.halo(add(HV, [TABLE.moon[0], 1.5, 2.5]), 3.4 * (1 - 0.6 * dark), "214,224,255");
  B.who(0, "thoth", add(HV, TABLE.thoth), { facing: 1, look: 1, ...thoth });
  B.who(1, "moon", add(HV, TABLE.moon), { facing: -1, look: -1, dark, ...moon });
};

export const stageFor = (id: number, t: number, c: Ctx): Stage => {
  const B = new Builder(t, c), t0 = SHOTS[id - 1].a / FPS;
  switch (id) {
    case 1: {
      const sn = T("a sneeze"), pre = T("the universe"), tick = (a: number, b: number) => t > a && t < b; // two false starts keep the opening alive
      const e: Expr = t > sn + 0.55 ? "dazed" : t > sn - LEAD ? "sneeze" : t > pre ? "presneeze" : tick(0.3, 0.95) || tick(1.35, 1.8) ? "presneeze" : t > 0.95 ? "nervous" : "neutral";
      const tease = 0.075 * Math.sin(Math.PI * clamp01((t - 0.3) / 0.75)) + 0.06 * Math.sin(Math.PI * clamp01((t - 1.35) / 0.55));
      B.who(0, "atum", ATUM, { expr: e, facing: t > sn - LEAD ? 1 : 0, look: t > 0.95 && t < 1.35 ? 1 : 0, wave: t > 0.3 && t < sn + 0.5 ? 0.0 : undefined }, { swaps: [0.95, pre], roll: t > sn - LEAD ? -0.16 * Math.exp(-(t - sn) * 3) : tease + 0.09 * ease(t, pre, sn - pre) });
      B.spray([-1.35, M + 1.62, -0.35], sn - LEAD, 1, 2.4);
      for (let i = 0; i < 7; i++) if (t > sn + 0.1) { const u = 1 - (1 - Math.min(1, (t - sn - 0.1) / 0.9)) ** 2, a = -0.75 + i * 0.36, d = (0.55 + 0.22 * (i % 3)) * u; B.sparkle([-0.55 - d * Math.cos(a) * 0.95, M + 1.62 + 1.25 * d * Math.sin(a), -0.3], i, 0.2 + 0.09 * (i % 3)); }
      break;
    }
    case 2: {
      const ld = T("teardrop") - LEAD, u = clamp01((t - t0) / (ld - t0)), y = M + 0.42 + 1.15 * (1 - u * u);
      if (t < ld) B.tear([0, y, -1.2], 0.8, "shock"); else { const sq = Math.exp(-(t - ld) * 9) * Math.abs(Math.cos((t - ld) * 16)); B.tear([0, M + 0.42, -1.2], 0.85, Math.floor((t - ld) * 30) % 26 > 21 ? "blink" : t > ld + 0.25 ? "smile" : "shock", sq); }
      B.splash([0.52, M + 0.02, -1.1], ld, 0.6); B.splash([-0.52, M + 0.02, -1.1], ld, 0.6);
      break;
    }
    case 3: for (let i = 0; i < 7; i++) { const u = (t * 0.5 + i * 0.31) % 1; B.fx({ key: "bubble", cw: 128, ch: 128, draw: fxBubble, x: 60 + 0.9 * Math.sin(i * 2.1), y: 0.04 + 0.12 * u, z: -1 + i * 0.35, w: 0.12 + 0.16 * u, h: 0.12 + 0.16 * u, mode: "soft" }); } break;
    case 4: {
      const up = T("Atum created") - 0.1, im = T("Which is impressive"), y = -3.0 + 2.02 * pop(t, up, 0.45) + 0.03 * Math.sin(t * 2.2);
      if (t < up + 0.1) for (let i = 0; i < 6; i++) { const u = (t * 1.6 + i * 0.29) % 1; B.fx({ key: "bubble", cw: 128, ch: 128, draw: fxBubble, x: 60 + 0.42 * Math.sin(i * 2.4), y: 0.05 + 0.16 * u, z: -0.2, w: 0.14 + 0.2 * u, h: 0.14 + 0.2 * u, mode: "soft" }); }
      if (t > up - 0.05) B.who(0, "atum", [60, y, 0], { expr: t > im - LEAD ? "grin" : "smile", wave: t > im - LEAD ? 0.8 : 0.3, wave2: t > im - LEAD ? 0.8 : 0.3 }, { shadow: false, swaps: [im] });
      if (t > up + 0.45) B.ripple(60, 0, 1.9);
      B.splash([60, 0.05, 0.3], up + 0.08, 3.2); B.splash([59.0, 0.05, -0.3], up + 0.16, 1.2); B.splash([61.0, 0.05, -0.3], up + 0.2, 1.2);
      if (t > im) for (let i = 0; i < 4; i++) B.sparkle([60 + (i % 2 ? 0.95 : -0.95), 1.0 + 0.5 * Math.floor(i / 2), -0.1], i, 0.28);
      break;
    }
    case 5: {
      const y = -1.32 + 0.1 * Math.sin(t * 5) - 0.18 * clamp01((t - t0) / 1.6);
      B.who(0, "atum", [60, y, 0], { expr: t > T("nowhere") ? "shock" : "nervous", wave: 0.5 + 0.5 * Math.sin(t * 13), wave2: 0.5 - 0.5 * Math.sin(t * 13), extra: "sweat" }, { shadow: false, swaps: [T("nowhere")] });
      B.ripple(60, 0, 1.9);
      B.splash([60.7, 0.02, -0.3], t0 + 0.15, 1.1); B.splash([59.3, 0.02, -0.3], t0 + 0.55, 1.1); B.splash([60.7, 0.02, -0.3], t0 + 0.95, 1.1);
      break;
    }
    case 6: {
      const mr = T("a mound"), top = M + moundOff(t);
      B.who(0, "atum", [0, Math.max(-1.35, top), 0], { expr: t > mr + 0.9 ? "grin" : t > mr ? "shock" : "nervous", wave: t > mr + 0.9 ? 0.8 : 0.5, wave2: 0.5 }, { shadow: top > 0, swaps: [mr + 0.9] });
      // the flat top breaks the surface all at once: a wide wall of foam hides that moment
      for (const x of [-2.4, -0.8, 0.8, 2.4]) B.splash([x, 0.05, -3.0], mr + 0.42 + 0.03 * Math.abs(x), 2.9);
      for (const [x, z, d] of [[-3.6, -3.8, 0.1], [3.6, -3.8, 0.25], [0, -4.6, 0.45], [-4.6, -2.5, 0.6], [4.4, -2.7, 0.7]] as const) B.splash([x, 0.05, z], mr + d, 2.6);
      break;
    }
    case 7: {
      B.who(0, "human", add(EG, [4.3, 0, -10.5]), { expr: "smile", hold: "finger", wave: 0.7, facing: 1, look: 1 }, { v: 0 });
      B.who(1, "human", add(EG, [3.2, 0, -10.0]), { expr: "smile_closed", facing: -1, look: -1 }, { v: 1 });
      for (let i = 0; i < 3; i++) if (t > T("the pyramids")) B.sparkle(add(EG, [(i - 1) * 2.2, 25.6 + (i % 2) * 1.6, 58]), i, 2.2);
      break;
    }
    case 8: B.who(0, "atum", ATUM, { expr: t > T("alone", 1) ? "nervous" : "neutral", look: Math.sin(t * 2.4) > 0 ? 1 : -1 }); break;
    case 9: {
      const sn = T("sneezed out"), la = Math.max(sn + 0.45, T("a son")), nm = T("Shu the air");
      B.who(0, "atum", [0.72, M, 0.3], { expr: t > la + 0.15 ? "shock" : t > sn - LEAD ? "sneeze" : "presneeze", facing: 1, look: 1 }, { swaps: [la + 0.15], roll: t > sn - LEAD ? -0.15 * Math.exp(-(t - sn) * 4) : 0.08 });
      B.spray([-0.55, M + 1.62, -0.1], sn - LEAD, 1, 2.0);
      fling(B, 1, "shu", [0.1, M + 1.4, 0], [-0.72, M, 0], sn, la, 0.78, { expr: t > nm - LEAD ? "grin" : "dazed", wave: t > nm - LEAD ? 0.7 + 0.25 * Math.sin(t * 11) : undefined }, -1);
      if (t > nm) B.anim("whoosh", [-0.72, M + 1.0, 0.1], nm, 0.55, 1.8, 1.2, 600, 400, (p, k) => fxSpray(p, k, 1), "soft", 14);
      break;
    }
    case 10: {
      const sp = T("spat out"), la = Math.max(sp + 0.45, T("a daughter")), nm = T("Tefnut the moisture");
      B.who(0, "atum", [-0.72, M, 0.3], { expr: t > la + 0.15 ? "relief_open" : t > sp - LEAD ? "whistle" : "neutral", facing: -1, look: -1 }, { swaps: [la + 0.15], roll: t > sp - LEAD ? 0.12 * Math.exp(-(t - sp) * 4) : -0.05 });
      B.spray([0.55, M + 1.6, -0.1], sp - LEAD, -1, 1.9, true);
      fling(B, 1, "tefnut", [-0.1, M + 1.4, 0], [0.72, M, 0], sp, la, 0.78, { expr: t > nm - LEAD ? "grin" : "dazed", wave: t > nm - LEAD ? 0.6 : undefined }, 1);
      if (t > nm) for (let i = 0; i < 5; i++) { const u = (t * 1.3 + i * 0.2) % 1, a = i * 1.26; B.tear([0.72 + Math.cos(a) * 0.5, M + 0.7 + 0.75 * u, -0.1], 0.13 * (1 - 0.5 * u)); }
      break;
    }
    case 11: {
      const u = t - t0, lo = T("lost"); B.ripple(60.75 + 0.16 * u, 0, 1.1); B.ripple(59.25 - 0.16 * u, 0.5, 1.1);
      const ex: Expr = t > lo - LEAD ? "shock" : "nervous";
      B.who(0, "shu", [60.75 + 0.16 * u, -0.42 + 0.05 * Math.sin(t * 2.3), 0], { expr: ex, look: 1, facing: 1, wave: 0.5 + 0.2 * Math.sin(t * 7) }, { scale: 0.8, shadow: false, swaps: [lo] });
      B.who(1, "tefnut", [59.25 - 0.16 * u, -0.42 + 0.05 * Math.sin(t * 2.0 + 2), 0.5], { expr: ex, look: -1, facing: -1, extra: "sweat" }, { scale: 0.8, shadow: false, swaps: [lo] });
      for (let i = 0; i < 2; i++) { const s = 0.42 * pop(t, lo + i * 0.12); if (s > 0) B.fx({ key: "question", cw: 256, ch: 256, draw: fxQuestion, x: (i ? 59.25 - 0.16 * u : 60.75 + 0.16 * u), y: 1.75 + (i ? 0 : 0.18) + 0.04 * Math.sin(t * 4 + i), z: 0.1, w: s, h: s }); }
      break;
    }
    case 12: {
      const oe = T("own eye");
      B.who(0, "atum", ATUM, { expr: t > oe - 0.1 ? "smile" : "stern", hold: t > oe - 0.1 ? "eye" : null, eyeOut: t > oe - 0.1, wave: t > oe - 0.1 ? 0.35 : 0.0 }, { swaps: [oe] });
      B.burst([-0.35, M + 1.85, -0.2], oe - 0.1, 0.9);
      break;
    }
    case 13: {
      const x = 61.4 - 0.78 * (t - t0);
      B.eye([x, 0.0, 0], { mood: "determined", phase: t * 1.7, lantern: true, look: 0.6 }, 0.82, {}, 0);
      B.halo([x - 0.4, 0.9, 0.35], 2.5, "255,206,110");
      break;
    }
    case 14: {
      const bt = T("both of them");
      B.eye([0, M, -0.15], { mood: "happy", armsUp: true }, 0.82);
      B.who(1, "shu", [0.8, M, 0.35], { expr: t > bt - LEAD ? "laugh" : "relief_open", wave: 0.6 + 0.25 * Math.sin(t * 9) }, { scale: 0.78 });
      B.who(2, "tefnut", [-0.8, M, 0.35], { expr: t > bt - LEAD ? "laugh" : "relief_open", wave: 0.5 + 0.25 * Math.sin(t * 9 + 1.5) }, { scale: 0.78 });
      break;
    }
    case 15: {
      const nw = T("a new one"), gr = T("Atum had");
      B.who(0, "atum", [-0.6, M, 1.0], { expr: t > nw ? "smile" : "nervous", facing: -1, look: -1, extra: "sweat", hold: t > nw - LEAD ? "finger" : null, wave: t > nw - LEAD ? -0.2 : undefined, blink: t > nw - 0.2 ? 0 : undefined }, { swaps: [nw] });
      B.eye([0.66, M, 0.5], { mood: t > gr ? "shock" : "happy", look: 0.8, armsUp: t < gr }, 0.72);
      if (t > nw - 0.05) B.sparkle([-0.36, M + 1.88, 0.7], 0, 0.22, "#ffffff");
      break;
    }
    case 16: {
      const fu = T("was furious"), a = t > fu ? 0.022 * Math.sin(t * 95) : 0;
      B.eye([a, M, 0], { mood: "angry" }, 0.95);
      B.halo([0, M + 0.8, 0.3], 3.2, "255,90,50");
      if (t > fu) for (const s of [-1, 1]) for (let k = 0; k < 2; k++) B.anim(`steam`, [s * 0.5, M + 1.08, -0.1], fu + k * 0.4, 0.5, 0.42, 0.33, 256, 200, fxSteam, "soft", 10);
      break;
    }
    case 17: {
      const co = T("a cobra"), sw = q(Math.sin(t * 4), 8);
      if (t < co) B.eye([0.02 * Math.sin(t * 80), M, 0], { mood: t > co - 0.35 ? "shock" : "angry" }, 0.95);
      else B.card(`cobra|${sw}`, [0, M, 0], 0.98 * pop(t, co - 0.03, 0.22) + 0.01, (p) => drawCobra(p, sw));
      B.puff([0, M + 0.8, -0.3], co - 0.12, 2.2); for (let i = 0; i < 4; i++) if (t > co) B.sparkle([0.8 * Math.cos(i * 1.6 + t), M + 0.9 + 0.5 * Math.sin(i * 1.6 + t), -0.2], i, 0.26, "#b8ffcf");
      break;
    }
    case 18: B.who(0, "atum", ATUM, { expr: t > T("forehead") ? "grin" : "smile_closed", uraeus: true, sway: q(Math.sin(t * 4), 8), wave: 0.2, hold: "finger" }); break;
    case 19: {
      B.who(0, "atum", ATUM, { expr: "cry", uraeus: true, sway: q(Math.sin(t * 5), 8), extra: t > T("cried") - 0.15 ? "tears" : null });
      if (t > T("cried")) for (let i = 0; i < 6; i++) { const u = (t * 1.5 + i / 6) % 1, s = i % 2 ? 1 : -1; B.tear([s * (0.28 + 0.22 * u), M + 1.45 - 1.2 * u * u, -0.35], 0.15); }
      break;
    }
    case 20: {
      const w = T("why"), up = t > w - 0.25;
      B.who(0, "shu", [0.52, M, 0], { expr: up ? "neutral" : "nervous", facing: up ? 0 : 1, look: up ? 0 : 1, shrug: up }, { scale: 0.78, swaps: [w - 0.25] });
      B.who(1, "tefnut", [-0.52, M, 0], { expr: up ? "neutral" : "nervous", facing: up ? 0 : -1, look: up ? 0 : -1, shrug: up }, { scale: 0.78, swaps: [w - 0.25] });
      break;
    }
    case 21: {
      const a = T("his tears"), b = TE("first humans"), L: [number, number][] = [[-0.8, -0.6], [0.75, -0.7], [-0.22, -1.1], [-1.12, 0.55], [1.12, 0.45], [0.42, 0.1]];
      B.who(0, "atum", [0, M, 2.0], { expr: "cry", uraeus: true, extra: "tears" }, { scale: 1.75 });
      L.forEach(([x, z], i) => { const tl = a + 0.15 + (i / 6) * (b - a - 0.25), u = clamp01((t - tl + 0.4) / 0.4);
        if (u > 0 && u < 1) B.tear([x * (0.3 + 0.7 * u), M + 2.6 - 2.3 * u * u, z], 0.42);
        if (u >= 1) { B.who(i + 1, "human", [x, M, z], { expr: t < tl + 0.45 ? "dazed" : i % 3 === 0 ? "shock" : i % 3 === 1 ? "smile" : "nervous", look: i % 2 ? 1 : -1 }, { v: i, scale: 0.78 * (0.35 + 0.65 * pop(t, tl)), swaps: [tl + 0.45] }); B.splash([x, M + 0.05, z - 0.2], tl, 1.1); } });
      break;
    }
    case 22: {
      const tw = T("two children");
      B.who(0, "shu", add(EG, [0.8, 0, 0.3]), { expr: "smile", facing: 1, look: 1 });
      B.who(1, "tefnut", add(EG, [-0.8, 0, 0.3]), { expr: "smile_closed", facing: -1, look: -1 });
      for (const [i, w, x] of [[2, "gebC", 0.32], [3, "nutC", -0.32]] as const) { B.who(i, w, add(EG, [x, 0, -0.4]), { expr: "laugh", wave: 0.6 + 0.2 * Math.sin(t * 9 + i) }, { scale: 0.62 * pop(t, tw + (i - 2) * 0.15) }); B.burst(add(EG, [x, 0.5, -0.5]), tw + (i - 2) * 0.15, 1.0); }
      break;
    }
    case 23: B.who(0, "geb", add(EG, [0, 0, 0]), { expr: "grin", wave: 0.5 }); break;
    case 24: { B.who(0, "nut", add(EG, [0, 0, 0]), { expr: "smile_closed", wave: 0.5 }); for (let i = 0; i < 6; i++) B.sparkle(add(EG, [0.85 * Math.cos(i * 1.05 + 0.4), 1.4 + 0.8 * Math.sin(i * 1.05 + 0.4), 0.2]), i, 0.24); break; }
    case 25: {
      const u = ease(t, t0 + 0.2, 0.7), x = 0.62 - 0.3 * u;
      B.who(0, "geb", add(EG, [x, 0, 0]), { expr: "smile_closed", facing: 1, look: 1 }, { roll: -0.06 * u }); B.who(1, "nut", add(EG, [-x, 0, 0]), { expr: "smile_closed", facing: -1, look: -1 }, { roll: 0.06 * u });
      for (let i = 0; i < 4; i++) { const k = (t * 0.7 + i / 4) % 1; B.fx({ key: "heart", cw: 256, ch: 256, draw: fxHeart, x: EG[0] + 0.45 * Math.sin(i * 2.2 + t), y: 1.75 + 0.75 * k, z: -0.2, w: 0.26 * (1 - 0.5 * k), h: 0.26 * (1 - 0.5 * k) }); }
      break;
    }
    case 26: {
      const s = 0.012 * Math.sin(t * 60);
      B.who(2, "human", add(EG, [s, 0, 0.02]), { expr: t > T("anything") ? "pained" : "shock", wave: 0.9, wave2: 0.9 }, { v: 2, scale: 0.8, shadow: false, swaps: [T("anything")] });
      B.who(0, "geb", add(EG, [0.5, 0, -0.1]), { expr: "smile_closed", facing: 1, look: 1 }, { roll: -0.07 }); B.who(1, "nut", add(EG, [-0.5, 0, -0.12]), { expr: "smile_closed", facing: -1, look: -1 }, { roll: 0.07 });
      break;
    }
    case 27: case 28: {
      const pu = T("pushed them"), hu = T("held up"), l = id === 27 ? 0.02 + 0.6 * ease(t, pu, 0.9) : 0.62 + 0.38 * ease(t, hu, 0.6), k = q(l, 40);
      const mood = id === 27 && t > pu ? "shock" : "sad", up = l * 0.0;
      B.card(`nutA|${k}|${mood}`, add(EG, [0, up, 0.4]), 2.25, (p) => drawNutArch(p, k, mood), { wide: true }, 0);
      B.card(`gebL|${mood}`, add(EG, [-0.15, 0, -0.9]), 1.15, (p) => drawGebLie(p, mood), { wide: true }, 0);
      // Shu grows until his hands meet her belly (card: belly underside at y = top + 156, 2.25 x 2.16 m per 1000 units)
      const belly = (975 - (520 - 330 * k + 72)) * 0.00216 * 2.25;
      B.who(0, "shu", add(EG, [-0.1, 0, 0.1]), { expr: t > hu ? "pained" : "stern", armsUp: true, extra: "sweat" }, { scale: belly / 1.80 });
      if (id === 28) { B.who(3, "human", add(EG, [1.35, 0, -1.9]), { expr: "relief_open", wave: 0.8, wave2: 0.8 }, { v: 1, scale: 0.62 }); B.who(4, "human", add(EG, [-1.35, 0, -1.9]), { expr: "laugh", wave: 0.7 }, { v: 2, scale: 0.62 }); }
      break;
    }
    case 29: { const pr = T("pregnant"); B.who(0, "nutP", add(HV, [0, 0, 0]), { expr: t > pr - LEAD ? "nervous" : "smile_closed", facing: 1, look: t > pr ? 0 : 1, wave: t > pr - LEAD ? 0.0 : undefined }, { swaps: [pr] }); B.burst(add(HV, [0, 1.2, 0.3]), pr, 2.5); break; }
    case 30: { const nh = T("not happy"); B.halo(add(HV, [0, 2.1, 0.6]), 5.2, "255,190,70"); B.who(0, "atum", add(HV, ATUM.map((v, i) => (i === 1 ? 0 : v)) as V3), { expr: t > nh - LEAD ? "angry" : "stern", uraeus: true, sway: q(Math.sin(t * 5), 8) }, { swaps: [nh] }); for (const s of [-1, 1]) B.anim("steam", add(HV, [s * 0.62, 2.0, -0.1]), nh, 0.6, 0.7, 0.55, 256, 200, fxSteam, "soft", 10); break; }
    case 31: {
      const cu = T("cursed her");
      B.who(0, "atum", add(HV, [0.68, 0, 0.3]), { expr: "angry", facing: 1, look: 1, hold: "finger", wave: -0.1, uraeus: true, sway: q(Math.sin(t * 6), 8) });
      B.who(1, "nutP", add(HV, [-0.72, 0, 0]), { expr: "shock", facing: -1, look: -1, wave: 0.6, wave2: 0.6 });
      if (t > cu - LEAD) { const k = Math.floor(t * 15) % 3; B.fx({ key: `curse|${k}`, cw: 200, ch: 800, draw: (p) => fxBolt(p, k + 1), x: HV[0] - 0.22, y: 1.66, z: HV[2] - 0.3, w: 0.3, h: 0.8, rot: Math.PI / 2, mode: "glow" }); B.halo(add(HV, [-0.72, 1.0, 0.3]), 3.4, "190,110,255"); }
      B.burst(add(HV, [-0.72, 1.2, 0.2]), cu, 2.6, "#d9b0ff");
      break;
    }
    case 32: B.who(0, "nutP", add(CW, [0, 0, 0]), { expr: t > T("any day") ? "pained" : "shock", look: Math.sin(t * 3) > 0 ? 1 : -1, wave: 0.2, wave2: 0.2 }, { swaps: [T("any day")] }); break;
    case 33: { B.who(0, "priest", add(CW, [1.25, 0, -0.2]), { expr: "neutral", hold: "pointer", wave: 0.6 + 0.15 * Math.sin(t * 5), facing: 1, look: 1 }); B.who(1, "human", add(CW, [-1.0, 0, -0.2]), { expr: "dazed" }, { v: 2 }); break; }
    case 34: {
      const lo = T("a loophole");
      B.halo(add(HV, [0, 1.6, 0.5]), 3.6, "150,170,255");
      B.who(0, "thoth", add(HV, [0, 0, 0]), { expr: t > lo - LEAD ? "scheme" : "neutral", facing: 1, look: 0, hold: t > lo - LEAD ? "finger" : "scroll", wave: t > lo - LEAD ? 0.5 : 0.1 }, { swaps: [lo] });
      B.burst(add(HV, [-0.41, 1.75, 0.2]), lo - LEAD, 1.5); B.puff(add(HV, [-0.41, 1.75, -0.2]), lo - LEAD, 0.75); if (t > lo) for (let i = 0; i < 3; i++) B.sparkle(add(HV, [-0.45 + 0.3 * Math.cos(i * 2.1 + t * 2), 2.05 + 0.25 * Math.sin(i * 2.1 + t * 2), -0.1]), i, 0.22);
      break;
    }
    case 35: { const mo = T("the Moon", 1); game(B, { expr: "scheme", hold: "piece", wave: -0.4 + 0.3 * Math.sin(t * 5) }, { expr: t > mo - LEAD ? "grin" : "smile", wave: t > mo - LEAD ? 0.5 : undefined }, 0); break; }
    case 36: {
      const a = T("won a little"), b = T("until he had"), n = 5, k = clamp01((t - a) / (b - a)) * n;
      game(B, { expr: "scheme", wave: 0.1 + 0.2 * Math.abs(Math.sin(k * Math.PI)) }, { expr: k > 3 ? "shock" : k > 1.6 ? "nervous" : "neutral", extra: k > 2 ? "sweat" : null, wave: 0.2 * Math.sin(t * 9) }, moonDark(t));
      const u = k % 1, fl = Math.floor(k);
      for (let i = 0; i < Math.min(n, fl); i++) B.orb(add(HV, [1.0 - i * 0.24, 2.35 + 0.1 * Math.sin(i * 1.7 + t * 2) + 0.12 * (i % 2), 1.8]), 0.1);
      if (k < n && u > 0.1) B.orb(add(HV, [TABLE.moon[0] + (1.0 - fl * 0.24 - TABLE.moon[0]) * smooth(u), 1.7 + 0.65 * smooth(u) + 0.45 * Math.sin(Math.PI * u), 1.5]), 0.13);
      break;
    }
    case 37: { game(B, { expr: "scheme", facing: 0, look: 0, wave: 0.7, wave2: 0.7 }, { expr: "shock", extra: "sweat" }, 0.62); for (let i = 0; i < 5; i++) { const s = pop(t, T("five extra") + i * 0.09); if (s > 0) B.orb(add(HV, [0.82 + (2 - i) * 0.24, 2.12 + 0.22 * Math.sin((i / 4) * Math.PI) + 0.03 * Math.sin(t * 5 + i), 1.6]), 0.13 * s); } break; }
    case 38: for (let i = 0; i < 5; i++) { const ti = extraAt(i); B.burst(add(CW, [1.8 - i * 0.9, 8.15, 2.8]), ti, 1.5); if (t > ti) B.sparkle(add(CW, [1.8 - i * 0.9 + 0.3, 8.45, 2.8]), i, 0.3); } break;
    case 39: {
      const co = T("count");
      B.halo(add(HV, [0.55, 2.0, 0.8]), 4.2, "255,190,70");
      B.who(0, "atum", add(HV, [0.55, 0, 0.3]), { expr: t > co - 0.1 ? "shock" : "angry", facing: 1, look: 1, uraeus: true, sway: q(Math.sin(t * 5), 8) }, { swaps: [co - 0.1], scale: 1.2 });
      B.who(1, "thoth", add(HV, [-0.6, 0, 0]), { expr: "scheme", facing: -1, look: -1, shrug: true });
      break;
    }
    case 40: { B.who(0, "nutP", add(HV, [0, 0, 0]), { expr: "laugh", wave: 0.8, wave2: 0.8 }); for (let i = 0; i < 6; i++) B.sparkle(add(HV, [0.9 * Math.cos(i * 1.05 + t), 1.3 + 0.8 * Math.sin(i * 1.05 + t), 0.2]), i, 0.24); break; }
    case 41: {
      const W: Who[] = ["osiris", "horus", "set", "isis", "nephthys"], E: Expr[] = ["smile_closed", "stern", "angry", "smile", "smile_closed"];
      W.forEach((w, i) => { const ti = T(BABIES[i]) - 0.06; B.who(i, w, add(HV, [BABY_X[i], 0, 0]), { expr: t < ti + 0.2 ? "shock" : E[i], wave: i === 2 ? undefined : 0.5 + 0.2 * Math.sin(t * 8 + i) }, { scale: 0.84 * pop(t, ti), swaps: [ti + 0.2] }); B.burst(add(HV, [BABY_X[i], 0.95, 0.3]), ti, 2.5, i === 2 ? "#ff9a7a" : "#ffe28a"); });
      break;
    }
    case 42: {
      const W: Who[] = ["osiris", "horus", "set", "isis", "nephthys"];
      W.forEach((w, i) => B.who(i, w, add(CW, [1.5 - i * 0.75, 0, -0.4]), { expr: i === 2 ? "stern" : "laugh", wave: i === 2 ? undefined : 0.6 + 0.3 * Math.sin(t * 8 + i) }, { scale: 0.8 }));
      B.who(6, "nut", add(CW, [-0.45, 0, 0.7]), { expr: "relief_open", wave: 0.7 }); B.who(7, "thoth", add(CW, [0.55, 0, 0.7]), { expr: "scheme", facing: 1 });
      for (let i = 0; i < 5; i++) if (t > T("sixty-five days")) B.sparkle(add(CW, [1.8 - i * 0.9 + 0.32, 8.5, 2.8]), i, 0.34);
      break;
    }
    case 43: {
      const st = T("stop gambling"), g = 0.35 + 0.35 * Math.sin(t * 4);
      game(B, { expr: t > st ? "smile_closed" : "scheme", wave: -0.4 }, { expr: t > TE("gambling") ? "grin" : "nervous", hold: "piece", wave: -0.4 + g * 0.5, facing: -1, look: t > TE("gambling") ? 0 : -1 }, 0.8);
      break;
    }
  }
  return B.out;
};
const moundOff = (t: number) => -3.3 * (1 - ease(t, T("a mound") - 0.05, 1.15));
const extraAt = (i: number) => T("Those days") + 0.35 + i * 0.36;

export const propState = (id: number, t: number): PropState => {
  switch (id) {
    case 6: return { mound: moundOff(t) };
    case 1: case 2: case 8: case 9: case 10: case 12: case 14: case 15: case 16: case 17: case 18: case 19: case 20: case 21: return { mound: 0 };
    case 32: return { crosses: 360 * clamp01((t - T("she could not")) / (TE("of the year") - T("she could not"))) };
    case 33: return { crosses: 360 };
    case 35: return { table: true, pieces: 0 };
    case 36: { const k = 5 * clamp01((t - T("won a little")) / (T("until he had") - T("won a little"))); return { table: true, pieces: Math.floor(k) + smooth((k % 1) * 2), hop: k % 1 < 0.5 ? Math.floor(k) % 6 : undefined }; }
    case 37: return { table: true, pieces: 5 };
    case 38: return { crosses: 360, extra: [0, 1, 2, 3, 4].map((i) => pop(t, extraAt(i))) };
    case 42: return { crosses: 0, extra: [1, 1, 1, 1, 1] };
    case 43: return { table: true, pieces: 5 + 0.6 * ease(t, T("stop gambling"), 0.5) };
  }
  return {};
};
