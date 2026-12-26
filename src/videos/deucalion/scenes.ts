// Who stands where in every shot of the Deucalion short, with their expressions, held props, blinks and the effect
// cards (rain, wind, bolts, fire, smoke, splashes, plagues, stones, sparkles). Pure function of (shot id, time); world.ts turns the result into cards.
import * as THREE from "three";
import { Stage, Place, FxPlace, blob, lidAt, light2D, q } from "./cards";
import { drawWho, drawBeast, humanLook, greekLook, LOOKS, Pose, Who, Beast, fxFire, fxBolt, fxSpark, fxHeart, fxGlowBall, fxBurst, fxPuff, fxPlague, fxSmoke, fxRain, fxWind, fxSplash, fxStone } from "./greek";
import { SET, WATER, SEA, T, TE, V3, FPS, smooth, clamp01, SHOTS } from "./story";
import { LightName } from "./lights";
import { Expr } from "./toon";

export type Ctx = { pos: THREE.Vector3; right: THREE.Vector3; sun: THREE.Vector3; light: LightName };
export type ChestPose = { pos: V3; yaw?: number; roll?: number; pitch?: number; lid?: number };
export type PropState = { chains?: [V3, V3][]; water?: number; chest?: ChestPose; scorch?: boolean };

const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const { town: TW, hall: HA, sky: SK, crag: CR, mount: MT } = SET;
const SC: Partial<Record<Who, number>> = { prometheus: 1.3, zeus: 1.3, zeusD: 1.3, poseidon: 1.25, lycaon: 1.15, deucalion: 1.08, deucalionV: 1.08, themis: 1.12, baby: 0.5 };
const LEAD = 2 / FPS;
/** expression that switches at word onsets (2 frames early): [[phrase start time, expr], ...] */
const exprAt = (t: number, base: Expr, ch: [number, Expr][]) => { let e = base; for (const [t0, x] of ch) if (t >= t0 - LEAD) e = x; return e; };

class Builder {
  out: Stage = { places: [], fx: [] };
  constructor(public t: number, public c: Ctx) {}
  /** a character card + its contact shadow */
  who(i: number, who: Who | "humanV" | "greekV", at: V3, pose: Omit<Pose, "light" | "seed">, opts: { v?: number; scale?: number; shadow?: boolean; swaps?: number[] } = {}) {
    const look = who === "humanV" ? humanLook(opts.v ?? 0) : who === "greekV" ? greekLook(opts.v ?? 0) : LOOKS[who];
    const name = who === "humanV" || who === "greekV" ? `${who}${opts.v ?? 0}` : who;
    const sc = opts.scale ?? (who === "humanV" || who === "greekV" ? 0.95 : SC[who] ?? 1);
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



// ---------------- helpers ----------------
const add3 = add;
/** chest (3D prop) floating: bob + roll on the water */
const floatChest = (t: number, at: V3, lid = 0, yaw = 0): ChestPose => ({ pos: [at[0], at[1] - 0.38 + 0.05 * Math.sin(t * 2.1), at[2]], roll: 0.05 * Math.sin(t * 1.7), pitch: 0.04 * Math.sin(t * 1.3 + 1), yaw, lid });
/** the two survivors peeking out of the chest at [x, water, z]: their soles sit low so only heads and shoulders clear the rim */
const inChest = (B: Builder, at: V3, e1: Expr, e2: Expr, opts: { veil?: boolean } = {}) => {
  const y = at[1] - 0.38 + 0.05 * Math.sin(B.t * 2.1) + 0.95 - 1.2;
  B.who(0, "deucalion", [at[0] + 0.42, y, at[2] + 0.1], { expr: e1, facing: -1, look: -1 }, { shadow: false });
  B.who(1, "pyrrha", [at[0] - 0.42, y + 0.08, at[2] + 0.05], { expr: e2, facing: 1, look: 1 }, { shadow: false });
};
const rain = (B: Builder, c: V3, w = 7, h = 10, n = 3) => {
  const k = Math.floor(B.t * 15) % 4;
  for (let i = 0; i < n; i++) B.fx({ key: `rain|${(k + i) % 4}`, cw: 256, ch: 512, draw: (p) => fxRain(p, (k + i) % 4), x: c[0] + (i - (n - 1) / 2) * w * 0.55, y: c[1], z: c[2] + 1.5 + i * 1.6, w, h, mode: "soft" });
};
const plague = (B: Builder, at: V3, k: number, size = 0.5) => {
  const ph = Math.floor(B.t * 8 + k) % 4;
  B.fx({ key: `plague|${k % 4}|${ph}`, cw: 256, ch: 256, draw: (p) => fxPlague(p, k, ph * 0.4), x: at[0], y: at[1], z: at[2], w: size, h: size });
};
const splash = (B: Builder, at: V3, t0: number, size = 1.2) => {
  const u = (B.t - t0) / 0.5; if (u < 0 || u > 1) return;
  const k = Math.round(u * 8) / 8;
  B.fx({ key: `splash|${k}`, cw: 512, ch: 512, draw: (p) => fxSplash(p, k), x: at[0], y: at[1] + size * 0.2, z: at[2], w: size, h: size });
};
const stone = (B: Builder, at: V3, v = 0, size = 0.24) => B.fx({ key: `stone|${v}`, cw: 256, ch: 256, draw: (p) => fxStone(p, v), x: at[0], y: at[1], z: at[2], w: size, h: size });
const bolt = (B: Builder, at: V3, k: number, h = 2.4) => B.fx({ key: `bolt|${k}`, cw: 200, ch: 800, draw: (p) => fxBolt(p, k + 1), x: at[0], y: at[1], z: at[2], w: h / 4, h, mode: "glow" });
/** a stone thrown over the shoulder from `from` to `to` during [t0, t0 + 0.7], then a person pops up there */
const throwPop = (B: Builder, i: number, from: V3, to: V3, t0: number, who: Who, expr: Expr, v: number) => {
  const u = (B.t - t0) / 0.7;
  if (u >= 0 && u < 1) stone(B, [from[0] + (to[0] - from[0]) * u, from[1] + (to[1] + 0.3 - from[1]) * u + 1.6 * Math.sin(Math.PI * u), from[2] + (to[2] - from[2]) * u], v);
  if (u >= 1) { B.who(i, who, to, { expr: B.t - t0 > 1.0 ? expr : "dazed", facing: 0 }, { v, scale: Math.min(1, 0.4 + 0.6 * smooth((B.t - t0 - 0.7) / 0.25)) }); B.puff([to[0], to[1] + 0.9, to[2] - 0.1], t0 + 0.68, 1.6); }
};

// cast places
const PLAZA_FOLK: [number, number, Expr][] = [[-2.6, 3.0, "stern"], [-1.2, 2.6, "grin"], [1.4, 1.8, "shock"], [2.9, 2.4, "stern"], [-3.9, 5.0, "pained"], [4.4, 5.2, "grin"]];
const CHEST_TOWN = (t: number): V3 => [0.6 - 0.12 * t + 1.2, WATER.town, 2.0];
const DOOR: V3 = add(TW, [-8.8, 0, 8.2]);   // in front of Deucalion's door (house at -9, 12)
const SUMMIT_CHEST: V3 = add(MT, [-0.9, -1.5, -9.0]);
const DEU_M: V3 = add(MT, [-0.8, 0, 4.6]), PYR_M: V3 = add(MT, [0.75, 0, 4.6]);

export const stageFor = (id: number, t: number, c: Ctx): Stage => {
  const B = new Builder(t, c);
  switch (id) {
    case 1: rain(B, add(TW, [1.0, WATER.town + 2.5, -3.0]), 6, 9); break;
    case 2: {
      inChest(B, CHEST_TOWN(t), t > T("Prometheus's son") - LEAD ? "relief_open" : "nervous", t > T("Pandora's daughter") - LEAD ? "relief_open" : "nervous");
      rain(B, add(TW, [0.6, WATER.town + 1.8, -0.4]), 3.6, 6);
      break;
    }
    case 3: {
      PLAZA_FOLK.forEach(([x, z, e], i) => B.who(i, "greekV", add(TW, [x, 0, z]), { expr: e, facing: x > 0 ? 1 : -1, look: x > 0 ? 1 : -1, hold: i === 1 ? "jar" : i === 3 ? "finger" : null, wave: i === 3 ? 0.4 + 0.3 * Math.sin(t * 9) : undefined }, { v: i + 1 }));
      for (let i = 0; i < 5; i++) plague(B, add(TW, [-3 + i * 1.5 + 0.4 * Math.sin(t + i), 3.0 + 0.3 * Math.sin(t * 2 + i), 4 + (i % 2)]), i, 0.55);
      break;
    }
    case 4: {
      const rb = T("Really bad");
      B.who(0, "greekV", add(TW, [1.25, 0, 2.4]), { expr: t > rb ? "grin" : "smile", hold: t > rb ? "jar" : null, facing: -1, look: 1 }, { v: 2 });
      B.who(1, "greekV", add(TW, [-0.1, 0, 2.6]), { expr: t > rb ? "shock" : "neutral", hold: t > rb ? null : "jar", facing: 1, look: 1 }, { v: 1, swaps: [rb] });
      plague(B, add(TW, [0.6, 2.6, 3.4]), 1, 0.5);
      break;
    }
    case 5: {
      const u = clamp01((t - SHOTS[4].a / FPS) / 3.2);
      B.who(0, "zeusD", add(TW, [1.9 - 1.9 * u, 0, 1.2]), { expr: "stern", mode: u < 1 ? "stroll" : "stand", phase: (t * 1.1) % 1, hold: "staff", facing: 1, look: u < 1 ? 1 : 0 });
      // the bolt badly hidden under the cloak
      const z = add(TW, [1.9 - 1.9 * u - 0.32, 1.55, 1.15]);
      B.fx({ key: "bolt|2", cw: 200, ch: 800, draw: (p) => fxBolt(p, 2), x: z[0], y: z[1], z: z[2], w: 0.16, h: 0.62, rot: -0.4, mode: "glow" });
      B.who(1, "greekV", add(TW, [-2.4, 0, 3.4]), { expr: "nervous", facing: -1, look: -1 }, { v: 4 });
      B.who(2, "greekV", add(TW, [3.6, 0, 4.0]), { expr: "stern", facing: 1, look: 1 }, { v: 5 });
      break;
    }
    case 6: {
      const tg = T("really a god");
      B.who(0, "lycaon", add(HA, [0, 0.6, 4.45]), { expr: t > tg - LEAD ? "grin" : "stern", mode: "sit", hold: t > tg - LEAD ? "finger" : null, look: 1 }, { swaps: [tg] });
      B.who(1, "zeusD", add(HA, [1.4, 0, 0.6]), { expr: "neutral", facing: -1, look: -1 });
      break;
    }
    case 7: {
      const dn = T("for dinner");
      B.who(0, "lycaon", add(HA, [-0.35, 0, 0.25]), { expr: "grin", hold: "platter", facing: -1, look: -1 });
      B.who(1, "zeusD", add(HA, [1.15, 0, 0.35]), { expr: t > dn - LEAD ? "shock" : "smile", facing: -1, look: -1 }, { swaps: [dn] });
      break;
    }
    case 8: {
      const tb = T("thunderbolts");
      B.who(0, "zeus", add(HA, [1.3, 0, 0.4]), { expr: "stern", hold: "bolt", facing: -1, look: -1 });
      B.who(1, "lycaon", add(HA, [-0.9, 0, 2.6]), { expr: t > tb - 0.3 ? "shock" : "nervous", facing: 1, look: 1, extra: "sweat" });
      if (t > tb - 0.1) {
        for (const [x, z, k] of [[-1.6, 3.4, 0], [1.9, 4.2, 1], [0.2, 5.6, 2]] as const) {
          const on = Math.floor(t * 15 + k) % 3 !== 2 && t < tb + 1.2;
          if (on) bolt(B, add(HA, [x, 2.0, z]), k);
          B.burst(add(HA, [x, 0.8, z]), tb + k * 0.12, 1.6);
          B.fire(add(HA, [x, 0, z - 0.3]), 0.9, `fire${k}`);
        }
      }
      break;
    }
    case 9: {
      const wf = T("a wolf");
      if (t < wf - LEAD) B.who(0, "lycaon", add(HA, [-0.9, 0, -0.6]), { expr: "shock", facing: 0 });
      else B.beast("wolfKing", add(HA, [-0.9 + 1.6 * Math.max(0, t - wf - 0.6), 0, -0.6]), {}, 0.85);
      B.puff(add(HA, [-0.6, 0.9, -0.9]), wf - 0.15, 1.1);
      B.fire(add(HA, [-2.6, 0, 3.8]), 0.8, "fire0");
      break;
    }
    case 10: B.who(0, "zeus", add(SK, [0, 0.6, 4.4]), { expr: "stern", mode: "sit", look: 0 }); break;
    case 11: {
      const fz = T("ablaze");
      B.who(0, "zeus", add(SK, [0, 0, 3.6]), { expr: t > fz - LEAD ? "nervous" : "smile", hold: "bolt", extra: t > fz ? "sweat" : null }, { swaps: [fz] });
      if (t > fz - 0.2) for (let i = 0; i < 6; i++) {
        const a = i * 1.05, u = clamp01((t - fz) / 1.5);
        B.fx({ key: `smoke|${i % 3}`, cw: 256, ch: 256, draw: (p) => fxSmoke(p, i % 3), x: SK[0] + Math.cos(a) * 1.6, y: SK[1] + 3.3 + 0.5 * Math.sin(a) + 0.6 * u, z: SK[2] + 3.8, w: 0.9 + 0.8 * u, h: 0.9 + 0.8 * u, mode: "soft" });
        if (i % 2 === 0) B.fire(add(SK, [Math.cos(a) * 1.3, 3.0 + 0.4 * Math.sin(a), 3.9]), 0.45, `sf${i}`);
      }
      break;
    }
    case 12: {
      const wt = T("water");
      B.who(0, "zeus", add(SK, [0, 0, 3.6]), { expr: t > wt - LEAD ? "grin" : "neutral", hold: t > wt - LEAD ? "cloud" : null }, { swaps: [wt] });
      B.burst(add(SK, [-0.55, 2.4, 3.5]), wt, 0.8, "#cfe6ff");
      break;
    }
    case 13: {
      const w = clamp01((t - SHOTS[12].a / FPS) / 2.5);
      B.fx({ key: `wind|${Math.floor(t * 6) % 4}`, cw: 600, ch: 500, draw: (p) => fxWind(p, (Math.floor(t * 6) % 4) * 0.4), x: TW[0] - 5.5, y: 7.5 + 0.2 * Math.sin(t * 2), z: TW[2] + 10, w: 6, h: 5 });
      for (let i = 0; i < 3; i++) B.who(i, "greekV", add(TW, [-1.5 + i * 1.8 + 0.8 * w, 0, 3 + (i % 2)]), { expr: i === 1 ? "shock" : "nervous", mode: "stroll", phase: (t * 1.6 + i * 0.3) % 1, facing: -1 }, { v: i + 2 });
      rain(B, add(TW, [0, 4.0, -2.0]), 7, 10);
      break;
    }
    case 14: {
      const er = T("every river");
      B.who(0, "poseidon", add(TW, [4.2, 0.55, -27.4]), { expr: t > er - LEAD ? "grin" : "stern", hold: "trident", wave: t > er - 0.3 ? 0.9 : 0.4 });
      for (const [x, k] of [[2.0, 0], [5.6, 0.12], [7.8, 0.25]] as const) splash(B, add(TW, [x, 0.1, -30.4]), er + k, 2.2);
      if (t > er) splash(B, add(TW, [3.8, 0.1, -30.2]), er + 0.5, 2.6);
      rain(B, add(TW, [3.6, 3.0, -25.5]), 5, 7);
      break;
    }
    case 15: {
      const t0 = SHOTS[14].a / FPS;
      for (let k = 0; k < 2; k++) {
        const u = ((t - t0) * 0.5 + k * 0.45) % 1, x = -20.5 - 5 * u - k * 2.0, y = WATER.grove - 0.75 + 1.6 * Math.sin(Math.PI * u), z = -6.5 + 1.8 * k;
        B.beast("dolphin", add(TW, [x, y, z]), { flap: Math.sin(t * 8) * 0.5 + 0.5 }, 1.5, { roll: 0.9 * (u - 0.5) }, false);
        if (u < 0.12) splash(B, add(TW, [x, WATER.grove, z]), t - u * 2, 1.4);
      }
      break;
    }
    case 16: {
      const y = WATER.town - 0.3 + 0.04 * Math.sin(t * 2.4);
      B.beast("sheep", add(TW, [0.5, y, 2.0]), { gifted: true }, 0.8, {}, false);
      B.beast("wolf", add(TW, [-0.6, y + 0.02, 2.2]), {}, 0.82, {}, false);
      for (const x of [0.2, -0.95]) B.fx({ key: "sweat", cw: 64, ch: 96, draw: (p) => p.ell(32, 48, 18, 28, "#9fd4ff", 5), x: TW[0] + x, y: WATER.town + 0.75, z: TW[2] + 1.9, w: 0.08, h: 0.12 });
      rain(B, add(TW, [0, WATER.town + 2, 0.2]), 3.5, 5);
      break;
    }
    case 17: {
      const op = T("one piece");
      B.who(0, "prometheus", add(DOOR, [-0.75, 0, 0.1]), { expr: t > op - LEAD ? "stern" : "smile", hold: "finger", facing: 1, look: 1, wave: t > op ? 0.3 + 0.25 * Math.sin(t * 10) : 0.4 }, { swaps: [op] });
      B.who(1, "deucalion", add(DOOR, [0.7, 0, 0]), { expr: "neutral", facing: -1, look: -1 });
      break;
    }
    case 18: {
      const hit = Math.floor(t * 4) % 2;
      B.who(0, "deucalion", add(TW, [-7.6, 0, 6.6]), { expr: "smile", hold: "hammer", wave: hit ? 0.2 : 0.8, facing: 1, look: 1 });
      B.who(1, "prometheus", add(TW, [-9.9, 0, 7.6]), { expr: "grin", hold: "finger", facing: 1, look: 1 });
      B.who(2, "pyrrha", add(TW, [-10.4, 0, 6.2]), { expr: "smile", facing: 1, look: 1 });
      break;
    }
    case 19: inChest(B, add(SEA, [0, WATER.mount, 1.5]), "nervous", t > T("Pyrrha") - LEAD ? "smile" : "nervous"); rain(B, add(SEA, [0.4, WATER.mount + 1.8, -0.6]), 3.6, 6); break;
    case 20: break;
    case 21: {
      const bm = T("bumped");
      if (t > bm) inChest(B, SUMMIT_CHEST, "shock", "shock");
      B.burst(add(SUMMIT_CHEST, [0, 0.8, -0.6]), bm, 1.4);
      break;
    }
    case 22: {
      const lk = T("Luckily");
      B.who(0, "deucalion", add(MT, [-1.35, 0, -6.6]), { expr: "relief_open", wave: 0.6 + 0.2 * Math.sin(t * 6) });
      B.who(1, "pyrrha", add(MT, [0.1, 0, -6.4]), { expr: t > lk + 0.4 ? "laugh" : "relief_open", wave: 0.7 });
      break;
    }
    case 23: {
      B.who(0, "deucalion", add(MT, [-1.35, 0, -6.6]), { expr: "nervous", facing: 0 });
      B.who(1, "pyrrha", add(MT, [0.1, 0, -6.4]), { expr: "nervous", facing: 0, extra: "sweat" });
      break;
    }
    case 24: {
      const th = T("Themis");
      B.who(0, "deucalion", add(MT, [-0.8, 0, 4.2]), { expr: "nervous", facing: 1, look: 1 });
      B.who(1, "pyrrha", add(MT, [0.8, 0, 4.25]), { expr: "neutral", facing: -1, look: -1 });
      if (t > th - LEAD) B.who(2, "themis", add(MT, [0, 0, 5.9]), { expr: "smile_closed", hold: "scales" }, { scale: 1.35 * smooth((t - th + LEAD) / 0.3) + 0.01 });
      B.burst(add(MT, [0, 2.0, 5.8]), th, 2.2, "#fff3b0");
      for (let i = 0; i < 4; i++) if (t > th) B.sparkle(add(MT, [Math.cos(i * 1.6 + t) * 0.9, 1.4 + 0.4 * i, 5.7]), i, 0.22);
      break;
    }
    case 25: {
      const cv = T("Cover");
      B.who(2, "themis", add(MT, [0, 0, 5.9]), { expr: "neutral", hold: "scales" }, { scale: 1.35 });
      const veil = t > cv - LEAD;
      B.who(0, veil ? "deucalionV" : "deucalion", DEU_M, { expr: t > T("great mother") - LEAD ? "shock" : "neutral", facing: 1, look: 1 });
      B.who(1, veil ? "pyrrhaV" : "pyrrha", PYR_M, { expr: t > T("great mother") - LEAD ? "shock" : "neutral", facing: -1, look: -1 });
      break;
    }
    case 26: {
      B.who(1, "pyrrhaV", PYR_M, { expr: "stern", facing: -1, headTilt: 7 * Math.sin(t * 9) });
      B.who(0, "deucalionV", DEU_M, { expr: "nervous", facing: 1, look: 1, extra: "sweat" });
      break;
    }
    case 27: {
      const fg = T("figured"), er = T("the Earth");
      B.who(0, "deucalionV", DEU_M, { expr: t > fg - LEAD ? "relief_open" : "dazed", hold: t > er - LEAD ? "finger" : null, wave: t > er - LEAD ? 0.1 : undefined, facing: 1 }, { swaps: [fg] });
      B.who(1, "pyrrhaV", PYR_M, { expr: "stern", facing: -1, look: -1 });
      B.burst(add(DEU_M, [0, 2.5, -0.1]), fg, 0.8);
      break;
    }
    case 28: {
      const st = T("the stones");
      B.who(0, "deucalionV", DEU_M, { expr: t > st - LEAD ? "grin" : "smile", hold: "stone", facing: 1, look: 1 }, { swaps: [st] });
      B.who(1, "pyrrhaV", PYR_M, { expr: t > st ? "relief_open" : "stern", facing: -1, look: -1 }, { swaps: [st] });
      break;
    }
    case 29: case 30: {
      const he = id === 29, t0 = T(he ? "Every stone he" : "Every stone she") + 0.5, ma = T(he ? "became a man" : "became a woman");
      const thrower = add(MT, [he ? -1.0 : 1.0, 0, 0.4]);
      B.who(0, he ? "deucalionV" : "pyrrhaV", thrower, { expr: "smile_closed", hold: B.t < t0 ? "stone" : null, wave: B.t < t0 ? 0.9 : 0.2, facing: he ? 1 : -1 });
      throwPop(B, 1, add(thrower, [0, 2.1, 0]), add(MT, [he ? 0.15 : -0.15, 0, 1.65]), Math.min(t0, ma - 0.75), he ? "stoneM" : "stoneW", "smile", he ? 0 : 1);
      break;
    }
    case 31: {
      const wm = T("We're made");
      const crowd: [Who, number, number][] = [["stoneM", -1.6, 0.6], ["stoneW", -0.5, 0.4], ["stoneM", 0.7, 0.7], ["stoneW", 1.8, 0.9], ["stoneM", -2.6, 1.6], ["stoneW", 2.8, 1.8], ["stoneM", 0.1, 2.0]];
      crowd.forEach(([w, x, z], i) => B.who(i, w, add(MT, [x, 0, z]), { expr: i === 2 && t > wm ? "grin" : i % 2 ? "smile" : "grin", hold: i === 2 && t > wm - 0.3 ? "finger" : null, wave: i === 2 && t > wm - 0.3 ? 1.1 : i % 3 === 0 ? 0.5 : undefined }, { v: i }));
      B.burst(add(MT, [0.7, 2.45, 0.6]), T("rock"), 0.7, "#ffffff");
      break;
    }
    case 32: {
      const hl = T("Hellen");
      B.who(0, "deucalion", add(TW, [-0.9, 0, 2.4]), { expr: "smile", facing: 1, look: 1 });
      B.who(1, "pyrrha", add(TW, [1.1, 0, 2.5]), { expr: "smile_closed", facing: -1, look: -1 });
      B.who(2, "baby", add(TW, [0.15, 0, 2.0]), { expr: t > hl - LEAD ? "laugh" : "smile", wave: 0.6 }, { swaps: [hl], scale: 0.75 });
      B.burst(add(TW, [0.15, 1.2, 1.9]), hl, 1.0);
      for (let i = 0; i < 2; i++) { const u = (t * 0.6 + i / 2) % 1; B.fx({ key: "heart", cw: 256, ch: 256, draw: (p) => fxHeart(p), x: TW[0] + 0.15 + 0.3 * Math.sin(i * 2 + t * 2), y: 1.3 + 0.7 * u, z: TW[2] + 1.5, w: 0.18 * (1 - 0.4 * u), h: 0.18 * (1 - 0.4 * u) }); }
      break;
    }
    case 33: {
      const hs = T("Hellenes");
      for (let i = 0; i < 9; i++) {
        const x = -3.2 + i * 0.8, z = 2.2 + (i % 3) * 0.7;
        B.who(i, "greekV", add(TW, [x, 0, z]), { expr: t > hs - LEAD ? "laugh" : "smile", wave: t > hs - LEAD ? 0.6 + 0.3 * Math.sin(t * 8 + i) : undefined, facing: x > 0 ? -1 : 1 }, { v: i + 3, swaps: [hs] });
      }
      B.who(9, "baby", add(TW, [0.3, 0, 1.3]), { expr: "laugh", wave: 0.6 });
      break;
    }
    case 34: {
      // facepalm: Zeus standing before his throne, his palm over his eyes
      B.who(0, "zeus", add(SK, [0, 0, 3.6]), { expr: "pained", headTilt: -8 });
      if (t > T("wiped out") + 0.3) B.fx({ key: "palm", cw: 256, ch: 256, draw: (p) => { p.ell(128, 150, 70, 58, "#efc39b", 7); for (const dx of [-48, -16, 16, 48]) p.ell(128 + dx, 86, 15, 34, "#efc39b", 6); p.ell(128, 150, 66, 54, "#efc39b", 0); }, x: SK[0] - 0.05, y: SK[1] + 1.93, z: SK[2] + 3.45, w: 0.42, h: 0.42 });
      break;
    }
    case 35: {
      const fi = T("stole his fire");
      B.who(0, "prometheus", add(CR, [0, 0, 1.0]), { expr: t > fi - LEAD ? "laugh" : "grin" }, { swaps: [fi] });
      if (t > fi) B.fire(add(CR, [0.9, 1.0, 0.6]), 0.4);
      break;
    }
  }
  return B.out;
};

/** world-side state per shot: flood height, the chest, the hall's scorch marks, Prometheus's chains */
export const propState = (id: number, t: number): PropState => {
  const s: PropState = {};
  switch (id) {
    case 1: s.water = WATER.town; s.chest = floatChest(t, CHEST_TOWN(t), 0, 0.2); break;
    case 2: s.water = WATER.town; s.chest = floatChest(t, CHEST_TOWN(t), 1.1, 0.2); break;
    case 8: s.scorch = t > T("thunderbolts"); break;
    case 9: s.scorch = true; break;
    case 13: { const u = clamp01((t - SHOTS[12].a / FPS) / 3); s.water = 0.04 + 0.35 * u; break; }
    case 14: { const u = clamp01((t - T("every river")) / 2.5); s.water = -0.2 + 0.6 * u; break; }
    case 15: s.water = WATER.grove; break;
    case 16: s.water = WATER.town; break;
    case 18: s.chest = { pos: add(TW, [-8.7, 0, 6.6]), yaw: 0.3, lid: 1.4 }; break;
    case 19: s.water = WATER.mount; s.chest = floatChest(t, add(SEA, [0, WATER.mount, 1.5]), 1.0, -0.15); break;
    case 20: s.water = WATER.mount; s.chest = floatChest(t, add(SEA, [0, WATER.mount, 1.5]), 0, -0.15); break;
    case 21: {
      const bm = T("bumped"), u = clamp01((t - SHOTS[20].a / FPS) / Math.max(0.5, bm - SHOTS[20].a / FPS));
      s.water = WATER.mount;
      const z = SUMMIT_CHEST[2] - 3.0 * (1 - u) - (t > bm ? 0.12 * Math.exp(-(t - bm) * 5) : 0);
      s.chest = { ...floatChest(t, [SUMMIT_CHEST[0], WATER.mount, z], t > bm ? 1.1 : 0, 0.1) };
      break;
    }
    case 22: case 23: s.water = WATER.mount; s.chest = { pos: [SUMMIT_CHEST[0] - 0.4, WATER.mount - 0.3, SUMMIT_CHEST[2] - 0.2], yaw: 0.25, roll: 0.06, lid: 1.5 }; break;
    case 24: case 25: case 26: case 27: case 28: case 29: case 30: case 31: s.water = WATER.mount; break;
    case 35: {
      const o = CR, w = 0.42;
      s.chains = [[add(o, [-1.25, 2.85, 1.55]), add(o, [-w, 0.95, 1.02])], [add(o, [1.25, 2.85, 1.55]), add(o, [w, 0.95, 1.02])]];
      break;
    }
  }
  return s;
};
