// Who stands where in every shot of the Pandora short, with their expressions, held props, blinks and the effect
// cards (fire, sparkles, plagues, Hope, bolt, the sheet, the little box). Pure function of (shot id, time); world.ts turns the result into cards.
import * as THREE from "three";
import { Stage, Place, FxPlace, blob, lidAt, light2D, q } from "./cards";
import { drawWho, drawBeast, humanLook, LOOKS, Pose, Who, Beast, fxFire, fxBolt, fxSpark, fxHeart, fxGlowBall, fxBurst, fxPuff, fxPlague, fxHope, fxSheet, fxBoxSmall } from "./greek";
import { SET, T, TE, V3, FPS, smooth, clamp01, SHOTS } from "./story";
import { LightName } from "./lights";
import { Expr } from "./toon";

export type Ctx = { pos: THREE.Vector3; right: THREE.Vector3; sun: THREE.Vector3; light: LightName };
export type PropState = { forgeLit?: boolean; chains?: [V3, V3][]; lidUp?: number; lidTilt?: number; lidHeld?: boolean };

const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const { camp: CA, forge: FO, feast: FE, house: HO, study: ST } = SET;
const SC: Partial<Record<Who, number>> = { prometheus: 1.3, zeus: 1.3, heracles: 1.15, hephaestus: 1.15, erasmus: 1.1, scholar: 1.1, scholar2: 1.1 };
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


const JAR_L: V3 = [-3.0, 0, -0.6];                 // the jar, house-local
const MOUTH = add(HO, [-3.0, 1.78, -0.6]);        // world position of the jar's mouth
const PAN_JAR = add(HO, [-1.95, 0, -1.25]);       // Pandora's place beside the jar (screen left of it)
const HUMANS: [number, number][] = [[-1.4, 1.0], [1.0, 1.5], [-0.3, 1.9], [1.9, 0.4]];

/** a plague creature card (camera-facing, floating) */
const plague = (B: Builder, at: V3, k: number, size = 0.5) => {
  const ph = Math.floor(B.t * 8 + k) % 4;
  B.fx({ key: `plague|${k % 4}|${ph}`, cw: 256, ch: 256, draw: (p) => fxPlague(p, k, ph * 0.4), x: at[0], y: at[1], z: at[2], w: size, h: size });
};
/** plagues streaming up out of the jar from t0, one every 0.22 s */
const swarm = (B: Builder, t0: number, n = 12) => {
  for (let i = 0; i < n; i++) {
    const u = (B.t - (t0 + i * 0.22)) / 2.2;
    if (u < 0) continue;
    const e = Math.min(u, 1), a = i * 2.39 + e * 2.2, r = 0.2 + 2.2 * e;
    plague(B, [MOUTH[0] + Math.cos(a) * r, MOUTH[1] + 0.2 + 2.6 * e + 0.15 * Math.sin(B.t * 3 + i), MOUTH[2] - 0.4 + Math.sin(a) * r * 0.6], i, 0.45 + 0.35 * e);
  }
};
const hope = (B: Builder, at: V3, size = 0.3) => {
  const k = Math.floor(B.t * 6) % 3;
  B.fx({ key: "glowball", cw: 256, ch: 256, draw: (p) => fxGlowBall(p), x: at[0], y: at[1], z: at[2] + 0.02, w: size * 3, h: size * 3, mode: "soft" });
  B.fx({ key: `hope|${k}`, cw: 256, ch: 256, draw: (p) => fxHope(p, k * 0.35), x: at[0], y: at[1], z: at[2], w: size, h: size });
};
const littleBox = (B: Builder, at: V3, size = 0.34) =>
  B.fx({ key: "pyxis", cw: 256, ch: 256, draw: (p) => fxBoxSmall(p), x: at[0], y: at[1] + size * 0.4, z: at[2], w: size, h: size });
const humansCamp = (B: Builder, sick: boolean) => HUMANS.forEach(([x, z], i) => B.who(i + 1, "humanV", add(CA, [x, 0, z]), sick
  ? { expr: i === 0 ? "pained" : i === 2 ? "nervous" : "dazed", extra: i === 1 ? "shiver" : "sweat", mode: i === 3 ? "sit" : "stand" }
  : { expr: i === 2 ? "relief" : "smile_closed", mode: i === 1 ? "stand" : "sit", extra: i === 3 ? "zzz" : null, blink: i === 3 ? 1 : undefined }, { v: i }));

export const stageFor = (id: number, t: number, c: Ctx): Stage => {
  const B = new Builder(t, c);
  switch (id) {
    case 1: {
      const lid = T("lid");
      B.who(0, "pandora", PAN_JAR, { expr: t > lid - LEAD ? "shock" : "smile", facing: -1, look: -1 }, { swaps: [lid] });
      // two pairs of beady eyes peek out under the rattling lid
      if (t > lid - 0.1) for (const k of [0, 1]) plague(B, add(MOUTH, [k ? 0.2 : -0.18, 0.1, -0.42]), k, 0.26);
      break;
    }
    case 2: {
      const u = clamp01((t - T("Remember Prometheus")) / 2.6);
      B.who(0, "prometheus", add(FO, [-2.5 + 2.0 * u, 0, 1.2]), { expr: "smile", mode: "stroll", phase: (t * 1.1) % 1, hold: "flame", facing: 1, look: 1 });
      B.fire(add(FO, [-3.2, 0.75, 2.86]), 0.8);
      break;
    }
    case 3: {
      B.who(0, "zeus", add(FE, [0, 0.45, 3.85]), { expr: "stern", mode: "sit", hold: "finger" });
      const k = Math.floor(t * 15) % 3;
      if (k !== 2) B.fx({ key: `bolt|${k}`, cw: 200, ch: 800, draw: (p) => fxBolt(p, k + 1), x: FE[0] - 0.75, y: FE[1] + 2.35, z: FE[2] + 3.9, w: 0.3, h: 1.2, mode: "glow" });
      break;
    }
    case 4: {
      const mx = T("mix earth");
      B.who(0, "zeus", add(FO, [0.15, 0, 0.9]), { expr: "stern", hold: "finger", facing: 1, look: 1 });
      B.who(1, "hephaestus", add(FO, [1.55, 0, 0.9]), { expr: t > mx ? "smile" : "nervous", hold: "clay", facing: -1 }, { swaps: [mx] });
      B.fire(add(FO, [-3.2, 0.75, 2.86]), 0.8);
      if (t > mx) for (let i = 0; i < 3; i++) B.fx({ key: "drop", cw: 64, ch: 96, draw: (p) => p.ell(32, 48, 18, 28, "#7fc8ee", 5), x: FO[0] + 1.9 + 0.08 * i, y: FO[1] + 2.0 - ((t - mx) * 1.5 + i * 0.25) % 0.7, z: FO[2] + 0.7, w: 0.08, h: 0.12 });
      break;
    }
    case 5: {
      const yw = T("young woman");
      const alive = t > yw - LEAD;
      B.who(0, alive ? "pandora" : "clayP", add(FO, [0.6, 0, 2.0]), { expr: alive ? "relief_open" : "neutral", blink: alive ? undefined : 1 }, { swaps: [yw] });
      B.who(1, "hephaestus", add(FO, [2.0, 0, 2.5]), { expr: alive ? "laugh" : "smile", hold: "hammer", facing: -1 }, { swaps: [yw] });
      B.puff(add(FO, [0.6, 1.2, 1.9]), yw - 0.05, 1.8);
      for (let i = 0; i < 4; i++) if (alive) B.sparkle(add(FO, [0.6 + 0.45 * Math.cos(i * 1.7 + t), 1.0 + 0.35 * i, 1.8]), i, 0.22);
      break;
    }
    case 6: {
      B.who(0, "athena", add(FO, [4.45, 0, -0.4]), { expr: "smile", facing: 1, look: 1, wave: 0.45 });
      B.who(1, "pandora", add(FO, [5.75, 0, -0.5]), { expr: "smile", facing: -1, look: -1 });
      break;
    }
    case 7: {
      const gr = T("grace");
      B.who(0, "aphrodite", add(FE, [-0.4, 0, -3.0]), { expr: "smile_closed", facing: 1, look: 1, wave: t > gr - 0.3 ? 0.7 : 0.3 });
      B.who(1, "pandora", add(FE, [0.9, 0, -3.1]), { expr: t > gr ? "smile_closed" : "smile", facing: -1 }, { swaps: [gr] });
      if (t > gr - 0.1) {
        for (let i = 0; i < 6; i++) B.sparkle(add(FE, [0.9 + 0.55 * Math.cos(i * 1.05 + t * 1.5), 1.0 + 0.3 * i, -3.3]), i, 0.24, "#ffd6e6");
        for (let i = 0; i < 2; i++) { const u = (t * 0.6 + i / 2) % 1; B.fx({ key: "heart", cw: 256, ch: 256, draw: (p) => fxHeart(p), x: FE[0] + 0.9 + 0.3 * Math.sin(i * 2 + t * 2), y: 2.4 + 0.7 * u, z: FE[2] - 3.2, w: 0.2 * (1 - 0.4 * u), h: 0.2 * (1 - 0.4 * u) }); }
      }
      break;
    }
    case 8: {
      const sh = T("shameless");
      B.who(0, "hermes", add(FE, [-0.55, 0, -3.3]), { expr: t > sh ? "grin" : "smile", hold: "wand", facing: 1, look: 1 }, { swaps: [sh] });
      B.who(1, "pandora", add(FE, [0.65, 0, -3.2]), { expr: t > sh - LEAD ? "grin" : "smile", facing: -1, look: -1 }, { swaps: [sh] });
      B.puff(add(FE, [0.65, 2.25, -3.3]), sh - 0.05, 0.7);
      break;
    }
    case 9: {
      const pan = T("Pandora"), crowned = t > pan - LEAD;
      const gods: [Who, number][] = [["hephaestus", 2.3], ["athena", 1.15], ["aphrodite", -1.15], ["hermes", -2.3]];
      gods.forEach(([w, x], i) => B.who(i + 1, w, add(FE, [x, 0, -3.0]), { expr: crowned ? "laugh" : "smile", facing: x > 0 ? -1 : 1, look: x > 0 ? -1 : 1, wave: 0.5 }));
      B.who(0, crowned ? "pandoraC" : "pandora", add(FE, [0, 0, -3.2]), { expr: crowned ? "relief_open" : "smile" }, { swaps: [pan] });
      B.who(5, "zeus", add(FE, [0, 0.45, 4.45]), { expr: "grin", mode: "sit" });
      // streams of gifts (sparkles) flowing from each god to Pandora
      gods.forEach(([, x], i) => { for (let j = 0; j < 3; j++) { const u = (t * 1.1 + j / 3 + i * 0.13) % 1; B.sparkle(add(FE, [x * (1 - u), 1.8 - 0.2 * Math.sin(Math.PI * u) + 0.4 * Math.sin(Math.PI * u), -3.1]), i * 3 + j, 0.22); } });
      B.burst(add(FE, [0, 2.1, -3.3]), pan, 1.4);
      break;
    }
    case 10: {
      const be = T("beautiful evil");
      B.who(0, "zeus", add(FE, [0, 0.45, 4.0]), { expr: t > be - LEAD ? "grin" : "smile", mode: "sit", hold: t > be - LEAD ? "finger" : null, look: 0.5 }, { swaps: [be] });
      break;
    }
    case 11: {
      const nev = T("never to accept");
      B.who(0, "prometheus", add(HO, [-0.55, 0, -0.7]), { expr: t > nev ? "stern" : "neutral", hold: "finger", wave: 0.3 + 0.25 * Math.sin(t * 10), facing: 1 }, { swaps: [nev] });
      B.who(1, "epimetheus", add(HO, [0.8, 0, -0.3]), { expr: "grin", facing: -1, look: -1 });
      break;
    }
    case 12: {
      const lt = T("later");
      B.who(0, "epimetheus", add(HO, [1.2, 0, 0.3]), { expr: t > lt ? "nervous" : "relief_open", facing: -1, extra: t > lt ? "sweat" : null }, { swaps: [lt] });
      B.who(1, "pandoraC", add(HO, [-0.5, 0, 0.1]), { expr: "smile_closed", facing: 1 });
      if (t < lt) for (let i = 0; i < 3; i++) {
        const u = (t * 0.6 + i / 3) % 1;
        B.fx({ key: "heart", cw: 256, ch: 256, draw: (p) => fxHeart(p), x: HO[0] + 1.5 + 0.25 * Math.sin(i * 2 + t * 2), y: 2.0 + 0.9 * u, z: HO[2] + 0.2, w: 0.22 * (1 - 0.4 * u), h: 0.22 * (1 - 0.4 * u) });
      }
      break;
    }
    case 13: humansCamp(B, false); B.fire(add(CA, [0, 0, 0]), 0.9); break;
    case 14: break; // the jar alone
    case 15: {
      const lf = T("lifted");
      B.who(0, "pandoraC", PAN_JAR, { expr: t > lf ? "smile_closed" : "smile", facing: -1, look: -1, hold: t > lf + 0.15 ? "lid" : null, wave: t > lf - 0.2 && t <= lf + 0.15 ? 0.3 : undefined }, { swaps: [lf] });
      break;
    }
    case 16: B.who(0, "pandoraC", PAN_JAR, { expr: exprAt(t, "neutral", [[T("Only that"), "smile_closed"]]), hold: "lid", headTilt: 6 }, { swaps: [T("Only that")] }); break;
    case 17: {
      B.who(0, "pandoraC", PAN_JAR, { expr: "shock", hold: "lid", facing: -1, look: -1 });
      swarm(B, SHOTS[16].a / FPS + 0.1, 14);
      break;
    }
    case 18: case 19: {
      humansCamp(B, true);
      const n = id === 18 ? 6 : 2;
      for (let i = 0; i < n; i++) {
        const [hx, hz] = HUMANS[i % 4];
        const at: V3 = id === 18 ? add(CA, [hx + 0.6 * Math.sin(t * 0.8 + i), 2.2 + 0.2 * Math.sin(t * 2 + i), hz - 0.3]) : add(CA, [-1.4 + 0.5 - 0.3 * i, 2.0 + 0.08 * Math.sin(t * 3), 1.3]);
        plague(B, at, i, id === 18 ? 0.6 : 0.6);
      }
      break;
    }
    case 20: {
      const bo = T("back on");
      B.who(0, "pandoraC", PAN_JAR, { expr: t > bo ? "relief" : "nervous", hold: t > bo ? null : "lid", facing: -1, look: -1, extra: t > bo ? null : "sweat" }, { swaps: [bo] });
      if (t < bo) swarm(B, SHOTS[19].a / FPS - 1.2, 4);
      B.burst(add(MOUTH, [0, 0.1, -0.5]), bo, 0.9, "#ffffff");
      break;
    }
    case 21: {
      const hp = T("Hope");
      hope(B, add(MOUTH, [0, 0.02, -0.22]), t > hp - LEAD ? 0.32 : 0.22);
      break;
    }
    case 22: {
      const bl = T("blessing"), cu = T("curse");
      B.who(0, "scholar", add(ST, [-0.62, 0, 0.3]), { expr: t > bl ? "smile" : "neutral", hold: "finger", facing: -1, look: -1, wave: t > bl ? 0.8 : 0.4 }, { swaps: [bl] });
      B.who(1, "scholar2", add(ST, [0.62, 0, 0.3]), { expr: t > cu ? "stern" : "neutral", hold: "finger", facing: 1, look: 1, wave: t > cu ? 0.8 : 0.4 }, { swaps: [cu] });
      break;
    }
    case 23: B.who(0, "pandoraC", PAN_JAR, { expr: "nervous", facing: 0, headTilt: -6 }); break;
    case 24: {
      B.who(0, "erasmus", add(ST, [0, 0.0, 2.45]), { expr: "smile", hold: "quill" });
      B.fire(add(ST, [0.95, 1.36, 1.5]), 0.18, "candle");
      break;
    }
    case 25: {
      const bx = T("became a box");
      B.fx({ key: `sheet|${t > bx - LEAD ? 1 : 0}`, cw: 512, ch: 512, draw: (p) => fxSheet(p, t > bx - LEAD ? 1 : 0), x: ST[0], y: 1.45, z: ST[2] + 1.45, w: 0.8, h: 0.8 });
      B.burst(add(ST, [0.1, 1.35, 1.4]), bx, 0.7);
      break;
    }
    case 26: {
      B.who(0, "erasmus", add(ST, [0, 0.0, 2.45]), { expr: "grin", hold: "quill", headTilt: 5 });
      B.fire(add(ST, [0.95, 1.36, 1.5]), 0.18, "candle");
      break;
    }
    case 27: case 28: {
      const po = T("Pandora opened");
      B.who(0, "pandoraC", PAN_JAR, { expr: id === 28 ? "smile" : t > po ? "grin" : "neutral", hold: id === 27 && t > po ? "finger" : null, facing: -1, look: -1, wave: id === 27 && t > po ? 0.15 : undefined }, { swaps: [po] });
      littleBox(B, add(HO, [-2.45, 0, -2.0]), 0.5);
      break;
    }
  }
  return B.out;
};

/** world-side state per shot: the jar's lid (rattling, lifted, held, peeking), forge glow */
export const propState = (id: number, t: number): PropState => {
  const s: PropState = { forgeLit: true, chains: [] };
  switch (id) {
    case 1: { const lid = T("lid"), hop = t > lid - 0.1 && t < lid + 0.4 ? 0.12 : 0; s.lidUp = 0.02 + 0.03 * Math.abs(Math.sin(t * 22)) + hop; s.lidTilt = 0.12 * Math.sin(t * 17) + (hop ? 0.3 : 0); break; }
    case 15: { const lf = T("lifted"); s.lidUp = 0.5 * smooth((t - (lf - 0.2)) / 0.3); s.lidHeld = t > lf + 0.15; break; }
    case 16: case 17: s.lidHeld = true; break;
    case 20: { const bo = T("back on"); s.lidHeld = t < bo; s.lidUp = t < bo + 0.05 ? 0.06 : 0; break; }
    case 21: s.lidUp = 0.32; s.lidTilt = 0.4; break;
  }
  return s;
};
