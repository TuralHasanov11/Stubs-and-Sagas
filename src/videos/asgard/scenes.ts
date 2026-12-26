// Who stands where in every shot of "The Fortification of Asgard", with expressions, held props, blinks and effect
// cards. Pure function of (shot id, time); world.ts turns the result into cards. propState() drives the world side
// (how much of the wall stands, winter snow).
import * as THREE from "three";
import { Stage, Place, FxPlace, blob, lidAt, light2D, q } from "./cards";
import { drawWho, drawHorse, LOOKS, Pose, Who, Horse, HorseState, fxSunIcon, fxMoonIcon, fxSnow, fxHeart, fxStar, fxBolt, fxDust, fxNeigh, fxGlowBall, fxSpark, fxBurst, fxPuff } from "./norse";
import { T, TE, V3, FPS, smooth, clamp01, SHOTS, add, GATE, COUNCIL, SPOT } from "./story";
import { LightName } from "./lights";
import { Expr } from "./toon";

export type Ctx = { pos: THREE.Vector3; right: THREE.Vector3; sun: THREE.Vector3; light: LightName };
export type PropState = { wall?: number; snow?: boolean };

const G = GATE, C = COUNCIL, O: V3 = [0, 0, 0];
const SC: Partial<Record<Who, number>> = { odin: 1.25, thor: 1.25, builder: 1.35, giant: 5.0, troll: 1.45, jotun: 6.0, tyr: 1.2, heimdall: 1.15, loki: 1.1, freyja: 1.08 };
const LEAD = 2 / FPS;
const exprAt = (t: number, base: Expr, ch: [number, Expr][]) => { let e = base; for (const [t0, x] of ch) if (t >= t0 - LEAD) e = x; return e; };

/** the gods' places at the council in front of the hall */
const GODS: Record<"odin" | "freyja" | "loki" | "heimdall" | "tyr", V3> = {
  odin: add(C, [0.2, 0, 1.6]), freyja: add(C, [-2.2, 0, 1.0]), loki: add(C, [2.4, 0, 2.0]), heimdall: add(C, [-4.0, 0, 2.2]), tyr: add(C, [4.2, 0, 2.6]),
};
const BUILDER_AT: V3 = add(C, [0.3, 0, -5.4]);

class Builder {
  out: Stage = { places: [], fx: [] };
  constructor(public t: number, public c: Ctx) {}
  who(i: number, who: Who, at: V3, pose: Omit<Pose, "light" | "seed">, opts: { scale?: number; shadow?: boolean; swaps?: number[] } = {}) {
    const look = LOOKS[who];
    const sc = opts.scale ?? SC[who] ?? 1.1;
    const light = light2D(this.c.sun, this.c.right);
    const seed = (who.length * 7 + i * 3) % 7 + 1;
    const p: Pose = { ...pose, light, seed, blink: pose.blink ?? lidAt(this.t, i, opts.swaps ?? []) };
    const key = `${who}|${JSON.stringify(p, (_k, v) => (typeof v === "number" ? q(v) : v))}`;
    this.out.places.push({ key, draw: (pen) => drawWho(pen, look, p), x: at[0], y: at[1], z: at[2], scale: sc });
    if (opts.shadow !== false) blob(this.out, this.c.light, this.c.sun, at[0], at[1], at[2], sc);
  }
  horse(kind: Horse, at: V3, s: Omit<HorseState, "light">, scale = 1.5, extra: Partial<Place> = {}, i = 9) {
    const light = light2D(this.c.sun, this.c.right, !!extra.mirror);
    const hs: HorseState = { ...s, light, blink: s.blink ?? lidAt(this.t, i) };
    this.out.places.push({ key: `${kind}|${JSON.stringify(hs, (_k, v) => (typeof v === "number" ? q(v) : v))}`, draw: (p) => drawHorse(p, kind, hs), x: at[0], y: at[1], z: at[2], scale, wide: true, ...extra });
    blob(this.out, this.c.light, this.c.sun, at[0], at[1], at[2], scale * 2.2);
  }
  fx(p: FxPlace) { this.out.fx.push(p); }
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
  /** an icon that pops in at t0 (overshoot) and stays */
  pop(key: string, draw: (p: import("./toon").Pen) => void, at: V3, t0: number, size: number, mode: FxPlace["mode"] = "hard", t1 = 1e9) {
    if (this.t < t0 - LEAD || this.t > t1) return;
    const u = clamp01((this.t - t0 + LEAD) / 0.2), s = size * (u < 1 ? 0.3 + 0.95 * smooth(u) : 1 + 0.04 * Math.sin((this.t - t0) * 5));
    this.fx({ key, cw: 256, ch: 256, draw, x: at[0], y: at[1], z: at[2], w: s, h: s, mode });
  }
  sparkle(at: V3, i: number, size = 0.35, col = "#fff3b0") {
    const k = Math.floor((this.t * 8 + i * 2.3) % 4);
    this.fx({ key: `spark|${k}|${col}`, cw: 256, ch: 256, draw: (p) => fxSpark(p, k * 0.26 + 0.3, col), x: at[0], y: at[1], z: at[2], w: size, h: size, mode: "glow" });
  }
  snow(center: V3, n = 8, span = 9) {
    for (let i = 0; i < n; i++) {
      const u = (this.t * 0.18 + i * 0.37) % 1;
      const x = center[0] + ((i * 0.618) % 1 - 0.5) * span, z = center[2] + ((i * 0.381) % 1 - 0.5) * span * 0.6;
      this.fx({ key: `snow|${i % 3}`, cw: 256, ch: 256, draw: (p) => fxSnow(p, i % 3), x: x + 0.3 * Math.sin(this.t + i), y: 7 - 7 * u, z, w: 1.8, h: 1.8, mode: "soft" });
    }
  }
  hearts(at: V3, n = 3, size = 0.3) {
    for (let i = 0; i < n; i++) {
      const u = (this.t * 0.6 + i / n) % 1;
      this.fx({ key: "heart", cw: 256, ch: 256, draw: (p) => fxHeart(p), x: at[0] + 0.3 * Math.sin(i * 2 + this.t * 2), y: at[1] + 0.9 * u, z: at[2], w: size * (1 - 0.4 * u), h: size * (1 - 0.4 * u) });
    }
  }
}

/** the gods in their council line; per-god pose overrides */
const council = (B: Builder, base: Omit<Pose, "light" | "seed">, per: Partial<Record<keyof typeof GODS, Partial<Omit<Pose, "light" | "seed">>>> = {}, swaps: number[] = []) => {
  (Object.keys(GODS) as (keyof typeof GODS)[]).forEach((g, i) => B.who(i, g, GODS[g], { ...base, ...(per[g] ?? {}) }, { swaps }));
};

export const stageFor = (id: number, t: number, c: Ctx): Stage => {
  const B = new Builder(t, c);
  const shot = SHOTS[id - 1], t0 = shot.a / FPS;
  switch (id) {
    case 1: {
      // the almost-finished wall at sunset; the builder at the gate gap, gods inside; "hammer": Thor swings
      const ham = T("hammer");
      B.who(0, "builder", SPOT.gateOut, { expr: t > ham - LEAD ? "shock" : exprAt(t, "grin", [[T("promised"), "laugh"]]), hold: "finger", facing: -1 }, { swaps: [ham, T("promised")] });
      B.who(1, "odin", add(G, [-1.2, 0, 2.2]), { expr: "smile", facing: 1, hold: "spear" });
      B.who(2, "loki", add(G, [1.3, 0, 2.6]), { expr: "grin", facing: -1 });
      if (t > ham - LEAD) {
        B.who(3, "thor", add(G, [-1.4, 0, -4.4]), { expr: "stern", hold: "hammerUp", facing: -1, tilt: 6 });
        B.burst(add(G, [-1.4, 2.9, -4.5]), ham, 1.4, "#ffffff");
      }
      for (const [w, at] of [[T("the sun"), add(G, [-1.0, 4.4, -3.6])], [T("the moon"), add(G, [0.9, 4.6, -3.6])]] as const) {
        B.pop(w === T("the sun") ? "sunIcon" : "moonIcon", w === T("the sun") ? (p) => fxSunIcon(p) : (p) => fxMoonIcon(p), at, w, 0.8, "hard", ham - 0.1);
      }
      B.pop("goddessHeart", (p) => fxHeart(p), add(G, [0, 5.1, -3.6]), T("a goddess"), 0.55, "hard", ham - 0.1);
      break;
    }
    case 2: {
      // the plateau with no wall; the gods tiny at the hall
      council(B, { expr: "neutral" });
      break;
    }
    case 3: {
      // giants scowling over the ridge
      const nf = T("not friendly");
      B.who(0, "jotun", [-11, 0, 64], { expr: t > nf - LEAD ? "stern" : "neutral", hold: "club", facing: 1 }, { scale: 7.5, shadow: false, swaps: [nf] });
      B.who(1, "jotun", [10, 0, 67], { expr: t > nf - LEAD ? "grin" : "neutral", facing: -1, hold: "fist" }, { scale: 8, shadow: false, swaps: [nf] });
      break;
    }
    case 4: {
      // the stranger walks in from the plain to the council
      const u = clamp01((t - t0) / 3.0);
      const at = add(C, [3.6 - 3.3 * u, 0, -7.0 + 1.6 * u]);
      B.who(9, "builder", at, { expr: "smile", mode: u < 1 ? "stroll" : "stand", phase: (t * 1.1) % 1, facing: 1 });
      council(B, { expr: "neutral", look: -0.5 });
      break;
    }
    case 5: {
      const fr = T("Freyja"), sun = T("Plus the sun"), moon = T("And the moon");
      B.who(9, "builder", BUILDER_AT, { expr: exprAt(t, "grin", [[sun, "laugh"]]), hold: "finger", facing: 1 }, { swaps: [sun] });
      council(B, { expr: "neutral", look: -0.4 }, { freyja: { expr: t > fr - LEAD ? "shock" : "neutral", extra: t > fr + 0.3 ? "sweat" : null } }, [fr]);
      B.pop("sunIcon", (p) => fxSunIcon(p), add(BUILDER_AT, [-1.0, 4.2, 0]), sun + 0.2, 0.9);
      B.pop("moonIcon", (p) => fxMoonIcon(p), add(BUILDER_AT, [1.1, 4.3, 0]), moon + 0.2, 0.85);
      B.pop("goddessHeart", (p) => fxHeart(p), add(BUILDER_AT, [0.05, 4.8, 0]), fr, 0.55);
      break;
    }
    case 6: {
      // huddle, smug: they think the terms are impossible
      const huddle: [Who, V3][] = [["odin", add(C, [0, 0, 1.4])], ["freyja", add(C, [-1.25, 0, 0.8])], ["loki", add(C, [1.3, 0, 0.9])], ["heimdall", add(C, [-2.2, 0, 1.7])], ["tyr", add(C, [2.3, 0, 1.8])]];
      huddle.forEach(([w, at], i) => B.who(i, w, at, { expr: w === "freyja" ? "nervous" : exprAt(t, "smile", [[T("never meet"), "grin"]]), facing: at[0] < 0 ? 1 : at[0] > 0 ? -1 : 0, look: at[0] < 0 ? 1 : -1 }, { swaps: [T("never meet")] }));
      break;
    }
    case 7: {
      const nh = T("No help"), ip = T("If any part"), no = T("he'd get nothing");
      B.who(0, "odin", GODS.odin, { expr: exprAt(t, "stern", [[ip, "neutral"], [no, "grin"]]), hold: t > nh - LEAD && t < ip - LEAD ? "oath" : "finger", facing: 0 }, { swaps: [nh, ip, no] });
      B.who(1, "freyja", GODS.freyja, { expr: "nervous", look: 1 });
      B.who(2, "loki", GODS.loki, { expr: "grin", look: -1 });
      if (t < nh) B.snow(add(GODS.odin, [0, 0, -1.2]), 10, 7);
      break;
    }
    case 8: {
      const hh = T("his horse");
      B.who(9, "builder", BUILDER_AT, { expr: exprAt(t, "smile", [[T("just one thing"), "grin"]]), hold: t > hh - LEAD ? null : "finger", facing: 1, wave: t > hh - LEAD ? 0.3 : undefined }, { swaps: [hh] });
      if (t > hh - LEAD) B.horse("stallion", add(C, [3.0, 0, -4.4]), { gait: 0, expr: "calm" }, 1.9, { mirror: true });
      council(B, { expr: t > hh - LEAD ? "shock" : "neutral", look: -0.4 }, { loki: { expr: t > hh - LEAD ? "grin" : "smile" } }, [hh]);
      break;
    }
    case 9: {
      const wc = T("What can");
      B.who(2, "loki", GODS.loki, { expr: exprAt(t, "grin", [[T("sure"), "smile"], [wc, "laugh"]]), look: -1, facing: -1, wave: t > T("sure") - LEAD ? 0.35 : undefined, hold: t > T("sure") - LEAD ? "oath" : null }, { swaps: [T("sure"), wc] });
      B.who(1, "odin", GODS.odin, { expr: "neutral", look: 1 });
      break;
    }
    case 10: {
      // the oath: hands raised, a gold glow; Thor's name makes the builder smile wider
      const sw = T("swear");
      B.who(9, "builder", BUILDER_AT, { expr: exprAt(t, "smile", [[T("even if Thor"), "grin"]]), facing: 1, hold: "finger" }, { swaps: [T("even if Thor")] });
      council(B, { expr: "smile", hold: t > sw - LEAD ? "oath" : null, look: -0.5 }, { freyja: { expr: "nervous" } }, [sw]);
      if (t > sw) (Object.values(GODS)).forEach((g, i) => B.sparkle(add(g, [0.9, 2.9 + 0.1 * (i % 2), -0.1]), i, 0.3, "#ffe9a8"));
      break;
    }
    case 11: {
      // the east: Thor knocking trolls about
      const ft = T("fighting trolls");
      const swing = Math.floor(t * 2.2) % 2 === 0;
      B.who(0, "thor", [0, 0, 2.0], { expr: "grin", hold: swing ? "hammerUp" : "hammer", wave: swing ? 0.55 : undefined, facing: 1 });
      B.who(1, "troll", [-2.2, 0, 3.6], { expr: t > ft - LEAD ? "dazed" : "stern", hold: "club", extra: t > ft ? "stars" : null, tilt: t > ft ? -12 : 0 }, { swaps: [ft] });
      B.who(2, "troll", [2.4, 0, 3.4], { expr: "shock", facing: -1, extra: "sweat" });
      B.burst([-1.6, 3.0, 3.2], ft, 1.2, "#ffffff");
      B.burst([0.9, 3.2, 2.6], t0 + 0.4, 0.8);
      break;
    }
    case 12: {
      // night, snow: the stallion hauls a sledge of boulders along the rising wall; the builder carries one rock
      const u = (t - t0) / 6;
      B.horse("stallion", add(SPOT.lane, [-3.0 + 3.5 * u, 0, 0]), { gait: (t * 0.9) % 1, haul: 3, expr: "happy" }, 1.7, {}, 3);
      B.who(9, "builder", add(SPOT.lane, [-1.0 + 1.2 * u, 0, 2.6]), { expr: "nervous", hold: "rock", mode: "stroll", phase: (t * 1.1) % 1, extra: "sweat" });
      B.snow(add(SPOT.lane, [0, 0, 0]), 7, 14);
      break;
    }
    case 13: {
      const ab = T("as the builder");
      B.who(9, "builder", add(G, [-0.7, 0, 6.4]), { expr: t > ab - LEAD ? "pained" : "nervous", hold: "rock", extra: "sweat" }, { swaps: [ab] });
      B.horse("stallion", add(G, [1.9, 0, 7.8]), { gait: (t * 0.9) % 1, haul: 3, expr: "happy" }, 1.7);
      B.snow(add(G, [2.4, 0, 6.6]), 8, 10);
      break;
    }
    case 14: {
      // golden: the wall done but the gap; the builder at the gap, very pleased
      B.who(9, "builder", add(G, [1.0, 0, -2.0]), { expr: "grin", facing: -1 });
      B.horse("stallion", add(G, [4.5, 0, -4.0]), { gait: 0, expr: "happy" }, 1.7);
      break;
    }
    case 15: {
      const wg = T("Who had gambled");
      council(B, { expr: "shock", extra: "sweat" }, { freyja: { expr: t > wg - LEAD ? "pained" : "shock", extra: t > wg ? "tear" : "sweat" }, odin: { expr: "stern" } }, [wg]);
      B.pop("sunIcon", (p) => fxSunIcon(p), add(GODS.freyja, [-0.9, 3.2, -0.2]), T("the sun", 3), 0.45);
      B.pop("moonIcon", (p) => fxMoonIcon(p), add(GODS.freyja, [0.9, 3.25, -0.2]), T("the moon", 3), 0.42);
      break;
    }
    case 16: {
      const lk = T("Loki", 2);
      council(B, { expr: "stern", look: 1, facing: 1 }, { tyr: { expr: "stern", look: -1, facing: -1 }, loki: { expr: t > lk - LEAD ? "shock" : "nervous", extra: t > lk ? "sweat" : null, look: -1, facing: -1 } }, [lk]);
      break;
    }
    case 17: {
      const od = T("or die");
      B.who(0, "odin", GODS.odin, { expr: "stern", hold: "spear", wave: 0.85, facing: 1, look: 1 });
      B.who(2, "loki", GODS.loki, { expr: t > od - LEAD ? "shock" : "nervous", extra: "sweat", look: -1, facing: -1 }, { swaps: [od] });
      B.who(1, "freyja", GODS.freyja, { expr: "stern", look: 1, facing: 1 });
      break;
    }
    case 18: {
      // night forest track: the builder leads the stallion left; the mare trots out of the woods on the left
      const mr = T("a mare"), ne = T("neighed");
      const u = clamp01((t - t0) / 4);
      const bx = -3.4 + 2.4 * u;
      B.who(9, "builder", [bx, 0, 0.2], { expr: "smile", mode: u < 1 ? "stroll" : "stand", phase: (t * 1.1) % 1, hold: "rope", facing: 1 });
      B.horse("stallion", [bx - 2.2, 0, 0.6], { gait: u < 1 ? (t * 0.9) % 1 : 0, expr: t > ne - LEAD ? "love" : "calm" }, 1.7, {}, 3);
      if (t > mr - 0.4) {
        const m = clamp01((t - mr + 0.4) / 1.0);
        B.horse("mare", [6.0 - 2.6 * smooth(m), 0, 1.8 - 2.2 * smooth(m)], { gait: m < 1 ? (t * 1.4) % 1 : 0, expr: "sly", rearing: t > ne && t < ne + 0.6 }, 1.45, { mirror: true }, 5);
      }
      if (t > ne) for (let i = 0; i < 3; i++) {
        const v = (t - ne) * 1.2 + i * 0.33;
        if (v % 1 < 0.9) B.fx({ key: `note|${i % 2}`, cw: 256, ch: 256, draw: (p) => fxNeigh(p, i % 2), x: 3.4 - 0.5 * i, y: 2.6 + 0.6 * (v % 1), z: -0.4, w: 0.36, h: 0.36 });
      }
      break;
    }
    case 19: {
      const an = T("All night long");
      if (t < an - LEAD) {
        const u = (t - t0) / 2.2;
        B.horse("mare", [3.4 + 3.0 * u, 0, 0.8], { gait: (t * 2.0) % 1, run: true, expr: "sly" }, 1.45, { mirror: false }, 5);
        B.horse("stallion", [0.0 + 3.0 * u, 0, 0.2], { gait: (t * 2.0) % 1, run: true, expr: "love" }, 1.7, {}, 3);
        B.who(9, "builder", [-1.8, 0, 0.0], { expr: "shock", hold: "rope", facing: 1, wave: 0.6 });
        for (let i = 0; i < 2; i++) B.fx({ key: `dust|${i}`, cw: 256, ch: 256, draw: (p) => fxDust(p, i + 3), x: -1.4 + 3.0 * u - i * 0.8, y: 0.4, z: 0.4, w: 1.1, h: 1.1, mode: "soft" });
        B.hearts([1.2 + 3.0 * u, 2.8, 0.2], 2, 0.3);
      } else {
        B.who(9, "builder", [-2.0, 0, 0.0], { expr: exprAt(t, "stern", [[an + 0.9, "pained"]]), hold: "rope", facing: 1, extra: t > an + 0.9 ? "steam" : null }, { swaps: [an + 0.9] });
      }
      break;
    }
    case 20: {
      // dawn: the builder stares at the gap
      B.who(9, "builder", SPOT.gateOut, { expr: exprAt(t, "nervous", [[T("in time"), "shock"]]), facing: 1, extra: "sweat" }, { swaps: [T("in time")] });
      break;
    }
    case 21: {
      const lt = T("lost his temper"), mg = T("a mountain giant");
      if (t < mg - LEAD) B.who(9, "builder", SPOT.gateOut, { expr: t > lt - LEAD ? "stern" : "nervous", extra: t > lt ? "steam" : null, hold: "fist", wave: t > lt ? 0.7 : undefined }, { swaps: [lt] });
      else B.who(9, "giant", SPOT.gateOut, { expr: exprAt(t, "stern", [[mg + 0.6, "laugh"]]), hold: "fist", wave: 0.9 }, { swaps: [mg + 0.6] });
      B.puff(add(SPOT.gateOut, [0, 2.4, -0.3]), mg - 0.05, 4.5);
      B.burst(add(SPOT.gateOut, [0, 6.0, -0.4]), mg, 5.5, "#ffffff");
      break;
    }
    case 22: {
      const ro = T("Remember that oath");
      const IN = add(G, [-0.5, 0, 9]);
      B.who(3, "heimdall", add(IN, [-0.2, 0, 0.4]), { expr: t < ro ? "stern" : "nervous", hold: t < ro ? "horn" : "oath", extra: t > ro ? "sweat" : null }, { swaps: [ro] });
      B.who(0, "odin", add(IN, [0.9, 0, 0.8]), { expr: t < ro ? "stern" : "nervous", hold: t > ro ? "oath" : "spear", extra: t > ro ? "sweat" : null }, { swaps: [ro] });
      B.who(1, "freyja", add(IN, [2.0, 0, 0.2]), { expr: t < ro ? "nervous" : "smile", hold: t > ro ? "oath" : null });
      B.who(2, "loki", add(IN, [3.0, 0, 0.6]), { expr: t < ro ? "nervous" : "grin", hold: t > ro ? "oath" : null, extra: "sweat" });
      if (t < ro) for (let i = 0; i < 3; i++) B.fx({ key: `note|${i % 2}`, cw: 256, ch: 256, draw: (p) => fxNeigh(p, i % 2), x: IN[0] + 0.2 + 0.4 * i, y: 3.4 + 0.5 * (((t - t0) * 1.2 + i * 0.33) % 1), z: IN[2] + 0.4, w: 0.34, h: 0.34 });
      break;
    }
    case 23: {
      // Thor lands in a flash; the giant turns
      const th = T("Thor came home", 3);
      const k = Math.floor(t * 15) % 3;
      if (t > th - 0.25 && t < th + 0.1 && k !== 2) B.fx({ key: `bolt|${k}`, cw: 200, ch: 800, draw: (p) => fxBolt(p, k + 1), x: G[0] + 0.2, y: 4.2, z: G[2] - 10.5, w: 1.0, h: 4.0, mode: "glow" });
      if (t > th - LEAD) B.who(3, "thor", add(G, [0.2, 0, -10.5]), { expr: "grin", hold: "hammer", facing: 1 });
      B.burst(add(G, [0.2, 1.0, -10.6]), th, 2.2, "#ffffff");
      B.who(9, "giant", SPOT.gateOut, { expr: t > th ? "shock" : "laugh", look: -1, extra: t > th + 0.3 ? "sweat" : null }, { swaps: [th] });
      break;
    }
    case 24: {
      const ns = T("Not with the sun"), wh = T("With his hammer"), hit = T("hammer", 2);
      const swing = t > hit - 0.12;
      B.who(3, "thor", add(G, [0.2, 0, -10.5]), { expr: swing ? "stern" : "grin", hold: t > wh - LEAD ? "hammerUp" : "hammer", wave: t > wh - LEAD ? (swing ? 0.95 : 0.55) : undefined, facing: 1, tilt: swing ? 8 : 0 }, { swaps: [wh] });
      B.who(9, "giant", SPOT.gateOut, { expr: t > hit ? "dazed" : t > ns ? "nervous" : "shock", extra: t > hit + 0.1 ? "stars" : "sweat", tilt: t > hit ? -10 * smooth((t - hit) / 0.6) : 0 }, { swaps: [ns, hit] });
      B.pop("sunIcon", (p) => fxSunIcon(p), add(SPOT.gateOut, [-2.4, 6.0, -0.9]), ns + 0.45, 1.5, "hard", T("and the moon", 3) + 0.5);
      B.pop("moonIcon", (p) => fxMoonIcon(p), add(SPOT.gateOut, [2.4, 6.1, -0.9]), T("and the moon", 3) + 0.15, 1.4, "hard", T("and the moon", 3) + 0.5);
      B.puff(add(SPOT.gateOut, [0, 6.0, -1.0]), T("and the moon", 3) + 0.45, 4.2);
      B.burst(add(SPOT.gateOut, [0, 7.6, -0.5]), hit, 3.6, "#ffffff");
      break;
    }
    case 25: {
      // the gods at the gap, grinning; the gate still open
      const ng = T("never gets done");
      B.who(0, "odin", add(G, [0, 0, 2.6]), { expr: exprAt(t, "smile", [[ng, "laugh"]]), hold: "spear" }, { swaps: [ng] });
      B.who(1, "freyja", add(G, [-1.5, 0, 2.2]), { expr: "smile_closed" });
      B.who(2, "loki", add(G, [1.5, 0, 2.0]), { expr: exprAt(t, "grin", [[ng, "laugh"]]), facing: -1 }, { swaps: [ng] });
      B.who(3, "thor", add(G, [2.4, 0, 3.4]), { expr: "grin", hold: "hammer", facing: -1 });
      break;
    }
    case 26: {
      // spring meadow: the mare and the foal; "eight legs": the foal's legs wobble
      const el = T("eight legs");
      B.horse("mare", [-0.6, 0, 2.4], { gait: 0, expr: "happy" }, 1.45, { mirror: false }, 5);
      B.horse("foal", [1.2, 0, 2.4], { gait: t > el ? (t * 0.8) % 1 : 0, expr: t > el ? "happy" : "calm" }, 1.3, { mirror: true }, 6);
      if (t > el) B.burst([1.1, 0.5, 2.2], el, 1.3);
      break;
    }
    case 27: {
      // Odin on Sleipnir, golden light; slow canter across the meadow
      const u = (t - t0) / 5;
      const x = -3.0 + 3.6 * u;
      B.horse("sleipnir", [x, 0, 3.0], { gait: (t * 1.3) % 1, run: true, expr: "happy" }, 1.75, { mirror: false }, 7);
      B.who(0, "odin", [x + 0.05, 1.15, 2.85], { expr: "smile", mode: "sit", hold: "spear", wave: 0.1 }, { shadow: false, scale: 1.1 });
      break;
    }
    case 28: {
      // the mare turns out to be Loki
      const lk = T("Loki", 3);
      if (t < lk - LEAD) B.horse("mare", [-0.6, 0, 2.2], { gait: 0, expr: "sly" }, 1.45, { mirror: false }, 5);
      else B.who(2, "loki", [-0.4, 0, 2.2], { expr: exprAt(t, "shock", [[lk + 0.6, "nervous"]]), extra: "sweat" }, { swaps: [lk + 0.6] });
      B.horse("foal", [1.4, 0, 2.4], { gait: 0, expr: "happy" }, 1.3, { mirror: true }, 6);
      B.puff([-0.5, 1.4, 2.0], lk - 0.05, 2.4);
      break;
    }
    case 29: {
      const mo = T("mother");
      B.who(2, "loki", [-0.4, 0, 2.2], { expr: exprAt(t, "grin", [[T("It also made"), "nervous"], [mo, "dazed"]]), extra: t > mo ? "hearts" : null, look: 1 }, { swaps: [T("It also made"), mo] });
      B.horse("foal", [0.9, 0, 2.3], { gait: 0, expr: "love" }, 1.3, { mirror: true }, 6);
      if (t > mo) B.hearts([0.7, 1.6, 2.1], 3, 0.28);
      break;
    }
  }
  return B.out;
};

/** world-side state per shot: how much of the wall stands (0..1, gate never), winter snow */
export const propState = (id: number, t: number): PropState => {
  if (id === 12) return { wall: 0.28 + 0.06 * clamp01((t - SHOTS[11].a / FPS) / 6), snow: true };
  if (id === 13) return { wall: 0.62, snow: true };
  if (id === 1 || (id >= 14 && id <= 25) || id === 20) return { wall: 1 };
  return { wall: 0 };
};
void TE; void fxStar; void fxGlowBall;
