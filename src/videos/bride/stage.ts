// Thor as a bride: who does what, when, and where the camera is.
// Stage coordinates: X to the screen's right, Y up, Z away from the camera, metres. Beats hang on the words in timing.ts.
import { SW, VOICE_END } from "./timing";
import { LightName } from "./lights";
import { Pose, pose, P2, INK, mouthAt, headAt, ctx, shape, line, dot, ell, glow, drawWho } from "../../cast/rig";
import { CastName, BIBLE, PROPS, drawBeast, Beast } from "../../cast/bible";
import { POSE, PoseKey, play, alive, walk, WALK_STRIDE, SU, handOf, mustTouch, clamp01, Placed } from "../../cast/actions";
import { CardLight, V3 } from "../../cast/light";
import { Burst, Card } from "../../cast/cards";

export const FPS = 30;
const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9']/g, "");
export const T = (phrase: string, nth = 1) => {
  const p = phrase.split(" ").map(norm);
  let n = 0;
  for (let i = 0; i + p.length <= SW.length; i++) if (p.every((w, k) => norm(SW[i + k].w) === w) && ++n === nth) return SW[i].s;
  throw new Error(`stage.ts: "${phrase}" is not in the narration`);
};
const smooth = (u: number) => { const x = clamp01(u); return x * x * (3 - 2 * x); };
const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const between = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
const L = (a: number, b: number, u: number) => a + (b - a) * u;
const rnd = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

// ---------------- places ----------------
export const SET = { bed: 0, freyja: 45, yard: 90, mound: 160, road: 184, feast: 250, bench: 232, gold: 270, deep: -70, sea: -300 };
/** the cut through the earth: grass at `top`, the hammer at `y` */
export const DEEP = { top: 32, y: 2.6 };
const B = SET.bed, V = SET.freyja, Y = SET.yard, M = SET.mound, R = SET.road, F = SET.feast, K = SET.bench, J = SET.gold, D = SET.deep, O = SET.sea;
/** the torches on the posts of the feast hall */
export const FIRES: { x: number; y: number; z: number; s: number }[] = Array.from({ length: 13 }, (_, i) => ({ x: F - 27.4 + i * 4.57, y: 2.75, z: 4.6, s: 0.5 }));

// ---------------- beats (seconds) ----------------
const back = T("It started") - 0.12; // the story begins here, right after the opening
const wake = T("woke up"), gone = T("was gone") - 0.05;
const cutCoat = T("So Loki borrowed") - 0.25, coat = T("coat of") - 0.1, wear = T("feathers") + 0.45, cutFly = T("and flew") - 0.05;
const cutLand = T("In the land") - 0.25, land = cutLand + 1.55, king = T("he found") - 0.1, ask = T("Did you") - 0.1, yes = T("Yes") - 0.08;
const cutDeep = T("He had buried") - 0.2, dive = T("buried it") + 0.45, deepAt = T("miles underground") + 0.75, cutWish = T("And he would") - 0.25, wish = T("if Freyja") - 0.15;
const cutFrey = T("They asked") - 0.3, swell = T("They asked") + 0.95, snort = T("snorted"), burst = T("necklace burst") + 0.35, no = T("That was a") - 0.1;
const cutHeim = T("Then Heimdall") - 0.25, idea = T("an idea") - 0.1, send = T("Send him") - 0.1, notF = T("Just not") - 0.05, laugh = T("Thor said") - 0.1;
const cutReason = T("Without that") - 0.25, cutHouse = T("the giants will") - 0.15;
const cutDress = T("So Thor got a") - 0.25, veilIn = T("a veil") - 0.1, neckIn = T("a necklace") - 0.05, dressIn = T("a very nice") - 0.1, reveal = T("nice dress") + 0.32;
const maidIn = T("Loki went") - 0.1, curtsy = T("the maid") - 0.1, cutRoad = T("Nobody had") - 0.15;
const cutGold = T("Thrym was so") - 0.25, jewels = T("jewels") - 0.1, cows = T("and cows") - 0.1, cutMeet = T("All he was") - 0.15, meet = T("missing was") - 0.1;
const cutDine = T("Then came") - 0.25, eat = T("dinner") - 0.1, ate = T("an ox") + 0.45, salmon = T("eight salmon") - 0.12, snacks = T("all the snacks") - 0.05;
const mead = T("Then she drank") - 0.1, burp = T("of mead") + 0.75, cutStare = T("Thrym had") - 0.25, cutMaid = T("She was so") - 0.2, ate8 = T("she hasn't eaten") - 0.05;
const cutLove = T("Thrym thought") - 0.25, lean = T("So he lifted") - 0.1, lift = T("the veil for") - 0.05, eyes = T("a kiss") + 0.75, leap = eyes + 0.55, crash = leap + 0.62;
const cutPeek = T("Why are") - 0.35, cutEyes = T("eyes on") - 0.05, well = T("Well") - 0.1, drop = well + 0.25, slept = T("she hasn't slept") - 0.05, cutBelieve = T("And Thrym") - 0.2;
const cutBench = T("Now the wedding") - 0.3, sentFor = T("sent for") - 0.1, carry = T("something holy") - 0.35, lap = T("right in") + 0.15, slide = T("bride's lap") + 0.62;
const grip = T("It was the") + 0.45, smile = T("the hammer", 2) + 0.35, rise = smile + 0.75, wind = T("wedding ended") - 0.3, hit1 = T("wedding ended") + 1.15, hit2 = hit1 + 0.95, hit3 = hit2 + 0.95, crown = hit3 + 0.85;
const cutHome = T("So Thor got his") - 0.2, worry = T("only one worry") - 0.1, dress = T("about the dress") - 0.1, caughtThem = T("about the dress") + 0.42, cutPoem = T("They wrote") - 0.2, poem = T("a poem") - 0.05;
export const TOTAL = Math.ceil((VOICE_END + 1.45) * FPS);
export const BEATS = { back, wake, gone, cutCoat, coat, wear, cutFly, cutLand, land, king, ask, yes, cutDeep, dive, deepAt, cutWish, wish, cutFrey, swell, snort, burst, no, cutHeim, idea, send, notF, laugh, cutReason, cutHouse,
  cutDress, veilIn, neckIn, dressIn, reveal, maidIn, curtsy, cutRoad, cutGold, jewels, cows, cutMeet, meet, cutDine, eat, ate, salmon, snacks, mead, burp, cutStare, cutMaid, ate8, cutLove, lean, lift, eyes, leap, crash,
  cutPeek, cutEyes, well, drop, slept, cutBelieve, cutBench, sentFor, carry, lap, slide, grip, smile, rise, wind, hit1, hit2, hit3, crown, cutHome, worry, dress, caughtThem, cutPoem, poem };
/** the opening is the ox on a clock of its own: story seconds from here on mean "seconds into the meal" */
const OXT = 1000;

export const lightAt = (t: number): LightName => (t >= OXT ? "forge" : t < cutLand ? "day" : t >= cutDeep && t < cutWish ? "golden" : t < cutFrey ? "storm" : t < cutRoad ? "day" : t < cutGold ? "storm" : t < cutHome ? "forge" : "golden");
const BOLTS = [cutRoad + 0.9, rise, hit1, hit2, hit3];
export const flashAt = (t: number) => { let a = 0; for (const b of BOLTS) { const d = t - b; if (d >= 0 && d < 0.6) a = Math.max(a, d < 0.07 ? 1 : 0.8 * Math.exp(-(d - 0.07) * 7)); } return a; };
export const whiteAt = (t: number) => { let a = 0; for (const [at, k] of [[snort, 0.25], [eyes, 0.3], [rise, 0.45], [hit1, 0.4], [hit2, 0.3], [hit3, 0.4]]) { const d = Math.round((t - at) * FPS); if (d >= 0 && d < 4) a = k * [1, 0.7, 0.35, 0.12][d]; } return a; };
/** how hard a torch burns */
export const fireAt = (t: number) => 0.9 + 0.09 * Math.sin(t * 11) + 0.05 * Math.sin(t * 23);

// ---------------- cast on stage ----------------
export type Actor = Placed & { z: number; seed: number; shadow?: number; flash?: number; floor?: number; dark?: boolean };
const P = POSE, keys = (t: number, k: PoseKey[]) => play(k, t);
const hold = (prop: string, angle: number, scale = 1) => ({ prop, angle, scale }), MJ = (angle: number, scale = 1) => hold("mjolnir", angle, scale);
type Opt = Partial<Omit<Actor, "who" | "x" | "p">> & { still?: number };
/** elbows bend outward and down, so a raised or folded arm never crosses the face */
const arms = (who: CastName, p: Pose): Pose => {
  const lk = BIBLE[who].look, tw = lk.tw, c = Math.cos(p.lean), s = Math.sin(p.lean);
  const side = (i: 0 | 1) => { const m = i ? 1 : -1, sx = m * 36 * tw * c + 92 * s, sy = m * 36 * tw * s - 92 * c + p.crouch * (lk.long ?? 1), dx = (p.hands[i][0] - sx) * m, dy = p.hands[i][1] - sy; return (dy > 0.6 * dx ? -1 : 1) * m; };
  return { ...p, elbow: [side(0), side(1)] };
};
const A = (t: number, who: CastName, x: number, p: Pose, o: Opt = {}): Actor => ({ who, x, y: 0, z: 0, seed: 0, ...o, p: arms(who, alive(p, t, (who.charCodeAt(1) % 9) + (o.seed ?? 0), o.still ?? 1)) });
const KS = (who: CastName) => BIBLE[who].size * SU;
const place = (a: Actor, q: P2): P2 => { const k = SU * (a.scale ?? BIBLE[a.who].size); return [a.x + (a.flip ? -1 : 1) * q[0] * k, a.y - q[1] * k]; };
const headOf = (a: Actor): P2 => place(a, headAt(BIBLE[a.who].look, a.p));
const mouthOf = (a: Actor): P2 => place(a, mouthAt(BIBLE[a.who].look, a.p));
/** the hand position (in pose units) that brings a hand of `who`, standing at (x, y), to a spot in the world */
const to = (who: CastName, x: number, spot: P2, flip = false, y = 0): P2 => [((spot[0] - x) * (flip ? -1 : 1)) / KS(who), 130 * (BIBLE[who].look.long ?? 1) - (spot[1] - y) / KS(who)];
const FREEZE = pose({ lean: -0.12, crouch: 14, feet: [[-34, 0], [34, 0]], hands: [[-70, -96], [72, -104]], mood: "shock" });
const talk = (t: number, k = 1) => 12 * k * Math.sin(t * 9);

// ---- Thor's room ----
const STAND_AT: P2 = [B + 1.95, 0.98];
const wakeAt = (t: number): Actor[] => {
  const s = Math.sin(t * 13), x = B + 0.55;
  if (t < wake - 0.02) return [A(t, "thor", B + 0.1, pose({ spin: -Math.PI / 2, crouch: 0, feet: [[-18, 0], [22, 0]], hands: [[-50, -20], [70, -40]], mood: "sleep", blink: 1, squash: 0.03 * Math.sin(t * 3) }), { z: 1.0, y: 0.72, shadow: 0, still: 0.4 })];
  const grope = pose({ lean: 0.34, crouch: 44, hands: [[-60, -40], to("thor", x, [STAND_AT[0] + 0.12 * s, STAND_AT[1] + 0.12 + 0.05 * Math.abs(s)], false, 0.22)], mood: "calm", head: -0.1 });
  const p = keys(t, [{ t: 0, p: pose({ lean: -0.1, crouch: 40, hands: [[-80, -120], [76, -130]], mood: "grin", blink: t < wake + 0.35 ? 1 : 0 }) }, { t: wake + 0.75, p: grope, dur: 0.35 }, { t: gone - 0.25, p: { ...grope, head: 0.12, mood: "worried" }, dur: 0.2 },
    { t: gone + 0.12, p: pose({ lean: -0.08, crouch: 32, hands: [[-54 + 5 * s, -196], [58 - 5 * s, -196]], front: 2, mood: "shock" }), dur: 0.12, ease: "back" }, { t: gone + 0.6, p: pose({ lean: 0.06 * s, crouch: 34, hands: [[-54, -190 + 8 * s], [58, -190 - 8 * s]], front: 2, head: -0.12, mood: "roar" }), dur: 0.14, ease: "back" }]);
  return [A(t, "thor", x, p, { z: 0.95, y: 0.22, shadow: 0, still: 0.6 })];
};
// ---- the coat of feathers ----
const coatAt = (t: number): Actor[] => {
  const s = Math.sin(t * 5), on = t > wear;
  const f = keys(t, [{ t: 0, p: pose({ hands: [[-58, -10], [56, -30 + talk(t)]], mood: "calm" }) }, { t: coat - 0.12, p: pose({ lean: -0.14, crouch: 10, hands: [[-40, -110], [36, -112]], front: 2, mood: "calm" }), dur: 0.3 }, { t: coat + 0.04, p: pose({ lean: 0.2, crouch: 8, hands: [[60, -120], [104, -130]], mood: "grin" }), dur: 0.1, ease: "snap" }, { t: wear + 0.2, p: pose({ lean: 0, hands: [[-30, -56], [34, -60]], front: 2, mood: "smug", head: 0.05 * s }), dur: 0.3 }]);
  const l = keys(t, [{ t: 0, p: pose({ lean: 0.12, crouch: 18, hands: [[-24, -78 + 4 * s], [34, -82 - 4 * s]], front: 2, mood: "grin" }) }, { t: coat + 0.2, p: pose({ lean: -0.08, crouch: 14, hands: [[-60, -150], [70, -160]], mood: "shock" }), dur: 0.2 }, { t: wear + 0.1, p: pose({ lean: 0, crouch: 6, hands: [[-108, -110], [108, -112]], mood: "grin" }), dur: 0.14, ease: "back" }, { t: cutFly - 0.02, p: pose({ lean: 0.1, crouch: 40, hands: [[-100, -20], [100, -24]], mood: "smug" }), dur: 0.35 }]);
  return [A(t, on ? "lokiFeather" : "loki", V - 0.78, l, { z: 0 }), A(t, t < coat ? "freyja" : "freyjaHome", V + 0.72, f, { z: 0.1, flip: true })];
};
const FLY0 = O + 10, fx = (t: number) => FLY0 + 6.5 * (t - cutFly), fy = (t: number) => 3.6 + 0.9 * smooth(between(t, cutFly, cutFly + 1)) + 0.32 * Math.sin(t * 2.6);
const flapPose = (t: number, k = 1, o: Partial<Pose> = {}): Pose => { const a = Math.sin(t * 13); return pose({ lean: 0.92, crouch: 0, head: -0.5, feet: [[-104, -58 + 9 * a], [-88, -84 - 9 * a]], toe: [0.9, 0.9], hands: [[40, -130 - 70 * a * k], [104, -104 - 78 * a * k]], front: 0, mood: "grin", ...o }); };
const flyAt = (t: number): Actor[] => [A(t, "lokiFeather", fx(t), flapPose(t, 1, { mood: Math.sin(t * 2.4) > 0.3 ? "worried" : "grin" }), { z: 0, y: fy(t), shadow: 0, still: 0 })];
// ---- the king and his horse ----
const HX = M + 0.35, HZ = 0.05, HS = 0.9, TK = M + 0.12, LK = M - 1.62;
const combSpot = (t: number): P2 => { const q = (t / 1.1) % 1, k = q < 0.65 ? smooth(q / 0.65) : 1 - smooth((q - 0.65) / 0.35); return [HX + 0.86 - 0.16 * k, 2.36 - 0.5 * k]; };
const lokiLand = (t: number): Actor => {
  if (t < land) { const u = between(t, cutLand - 0.1, land); return A(t, "lokiFeather", L(LK - 4.6, LK, smooth(u)), u < 0.86 ? flapPose(t) : pose({ lean: -0.2, crouch: 10, hands: [[-106, -150], [104, -154]], mood: "strain", feet: [[-20, 0], [34, -10]] }), { z: -0.15, y: 3.4 * (1 - u * u) + 0.02, shadow: 0.5, still: 0 }); }
  const p = keys(t, [{ t: land, p: pose({ lean: 0.24, crouch: 48, hands: [[-90, -60], [86, -60]], mood: "strain" }) }, { t: land + 0.4, p: pose({ lean: 0, head: -0.16, hands: [[-56, -14], [58, -20]], mood: "calm" }), dur: 0.3 }, { t: king + 0.6, p: pose({ lean: 0.1, head: -0.12, hands: [[-58, -10], [40, -108]], mood: "worried" }), dur: 0.3 },
    { t: ask, p: pose({ lean: 0.1, crouch: 8, head: -0.24, hands: [[-60, -30], [96, -96 + talk(t)]], mood: "angry" }), dur: 0.2, ease: "back" }, { t: yes + 0.25, p: pose({ lean: -0.14, crouch: 10, head: -0.1, hands: [[-76, -80], [78, -84]], mood: "shock" }), dur: 0.15, ease: "back" }]);
  return A(t, "lokiFeather", LK, p, { z: -0.15 });
};
const thrymComb = (t: number): Actor => {
  const c = combSpot(t), base = (o: Partial<Pose>) => pose({ lean: 0.08, crouch: 8, hands: [[-92, -30], to("thrym", TK, c)], hold: [null, hold("comb", 1.75, 0.8)], mood: "calm", ...o }), nod = 0.16 * Math.max(0, Math.sin((t - yes) * 11));
  return A(t, "thrym", TK, keys(t, [{ t: 0, p: base({ mood: "calm", head: 0.08 }) }, { t: ask + 0.4, p: base({ lean: 0.02, head: -0.12, mood: "calm" }), dur: 0.3 }, { t: yes, p: base({ head: nod, mood: "grin" }), dur: 0.14 }]), { z: 0.75, still: 0.4 });
};
const kingAt = (t: number): Actor[] => [thrymComb(t), lokiLand(t)];
const deepCast = (t: number): Actor[] => [A(t, "thrym", D + 0.2, pose({ lean: 0.05, crouch: 10 + 8 * Math.abs(Math.sin(t * 9)), feet: [[-46, 0], [50, -44 * Math.max(0, Math.sin(t * 9))]], hands: [[-90, -40], [90, -44]], mood: "smug" }), { z: 2.9, y: DEEP.top, shadow: 0 })];
const wishAt = (t: number): Actor[] => {
  const s = Math.sin(t * 4), c = combSpot(t);
  const th = keys(t, [{ t: 0, p: pose({ lean: 0.08, hands: [[-92, -30], to("thrym", TK, c)], hold: [null, hold("comb", 1.75, 0.8)], mood: "smug" }) }, { t: wish, p: pose({ lean: 0.09 * s, crouch: 10 + 4 * Math.abs(s), head: 0.1 * s, hands: [[8, -84], [36, -88]], front: 2, hold: [null, hold("comb", 0.5, 0.8)], mood: "grin", blink: 1 }), dur: 0.3, ease: "back" }]);
  return [A(t, "thrym", TK, th, { z: 0.75 }), A(t, "lokiFeather", LK, keys(t, [{ t: 0, p: pose({ lean: 0.02, head: -0.2, hands: [[-58, -10], [58, -16]], mood: "worried" }) }, { t: wish + 0.45, p: pose({ lean: -0.16, crouch: 14, head: -0.16, hands: [[-24, -112], [30, -116]], front: 2, mood: "shock" }), dur: 0.16, ease: "back" }]), { z: -0.15 })];
};
// ---- they asked Freyja ----
const freyjaAt = (t: number): Actor[] => {
  const blown = smooth(between(t, snort + 0.03, snort + 0.25)), sh = t > swell && t < snort ? Math.sin(t * 55) * between(t, swell, snort) : 0, x = V + 0.88;
  const f = keys(t, [{ t: 0, p: pose({ hands: [[-54, -10], [56, -14]], mood: "calm" }) }, { t: swell, p: pose({ lean: -0.04, crouch: 2, hands: [[-60, 0], [60, 0]], mood: "worried" }), dur: 0.2 }, { t: snort - 0.15, p: pose({ lean: -0.28 + 0.02 * sh, crouch: 0, head: -0.1 + 0.05 * sh, hands: [[-74, 6 + 5 * sh], [74, 6 - 5 * sh]], mood: "angry", squash: -0.05 }), dur: 1.2 },
    { t: snort, p: pose({ lean: 0.42, crouch: 18, head: 0.05, feet: [[-60, 0], [44, 0]], hands: [[-96, -50], [70, 4]], mood: "roar" }), dur: 0.07, ease: "snap" }, { t: burst, p: pose({ lean: 0.34, crouch: 16, feet: [[-60, 0], [44, 0]], hands: [[-96, -80], [88, -90]], mood: "roar" }), dur: 0.2 }, { t: no - 0.1, p: pose({ lean: -0.02, crouch: 6, head: -0.1, hands: [[-30, -50], [34, -54]], front: 2, mood: "angry" }), dur: 0.35 }]);
  const flutter = t > snort && t < snort + 1.5 ? Math.sin(t * 38) * 5 : 0;
  const th = keys(t, [{ t: 0, p: pose({ lean: 0.1, hands: [[-60, -10], [72, -60 + talk(t)]], mood: "grin" }) }, { t: swell + 0.4, p: pose({ lean: -0.02, hands: [[-60, -20], [60, -40]], mood: "worried" }), dur: 0.3 }, { t: snort + 0.1, p: pose({ lean: -0.5, crouch: 26, feet: [[-50, 0], [60, 0]], hands: [[-104, -70 + flutter], [80, -150 + flutter]], mood: "strain" }), dur: 0.1, ease: "snap" }, { t: no - 0.3, p: pose({ lean: -0.04, crouch: 12, hands: [[-60, -10], [60, -10]], mood: "dazed" }), dur: 0.4 }, { t: no + 0.45, p: pose({ lean: 0, head: 0.16, hands: [[-58, -6], [54, -190]], mood: "worried" }), dur: 0.25 }]);
  const lk = keys(t, [{ t: 0, p: pose({ lean: 0.08, hands: [[-24, -80], [34, -84]], front: 2, mood: "grin" }) }, { t: swell + 0.3, p: pose({ lean: -0.1, hands: [[-60, -40], [60, -44]], mood: "worried" }), dur: 0.3 }, { t: snort + 0.1, p: pose({ lean: -0.6, crouch: 34, feet: [[-50, 0], [66, 0]], hands: [[-110, -80 + flutter], [70, -150 + flutter]], mood: "pain" }), dur: 0.1, ease: "snap" }, { t: no - 0.2, p: pose({ lean: 0.03, crouch: 10, hands: [[-58, -10], [58, -14]], mood: "dazed" }), dur: 0.35 }, { t: no + 0.55, p: pose({ ...P.shrug }), dur: 0.25, ease: "back" }]);
  return [A(t, "loki", V - 1.35 - 0.1 * blown, lk, { z: 0.55 }), A(t, "thor", V - 0.55 - 0.18 * blown, th, { z: 0 }), A(t, t < burst ? "freyjaHome" : "freyjaBurst", x, f, { z: 0, flip: true })];
};
// ---- the watchman's idea ----
const gods = (t: number, mood: Pose["mood"], at: number, o: { sif?: boolean } = {}): Actor[] => {
  const s = (i: number) => Math.sin(t * 13 + i * 2), p = (i: number) => keys(t, [{ t: 0, p: pose({ hands: [[-54, -10], [56, -40 + 8 * Math.sin(t * 5 + i)]], mood: "calm" }) }, { t: at + 0.08 * i, p: mood === "grin" ? pose({ lean: 0.08 * s(i), crouch: 10 + 6 * Math.abs(s(i)), hands: [[-40, -60], [22, -112]], front: 1, mood }) : pose({ lean: 0.06, hands: [[-56, -16], [84, -40]], mood }), dur: 0.2 }]);
  return [A(t, "odin", Y - 1.3, p(0), { z: 2.7, y: 0.5, shadow: 0 }), A(t, "freyr", Y + 1.3, p(1), { z: 2.7, y: 0.5, flip: true, shadow: 0 }), ...(o.sif ? [A(t, "sifGold", Y, p(2), { z: 3.0, y: 0.5, shadow: 0 })] : [])];
};
const heimAt = (t: number): Actor[] => {
  const h = keys(t, [{ t: 0, p: pose({ lean: -0.08, head: -0.1, hands: [[-58, -10], [52, -104]], hold: [null, hold("gjallarhorn", 0.1)], mood: "calm" }) }, { t: idea - 0.55, p: pose({ lean: -0.02, head: 0.12, hands: [[-56, 0], [66, -30]], hold: [null, hold("gjallarhorn", 0.2)], mood: "calm" }), dur: 0.4 }, { t: idea + 0.1, p: pose({ lean: 0, crouch: 0, head: -0.1, hands: [[-60, -196], [66, -30]], hold: [null, hold("gjallarhorn", 0.2)], mood: "grin" }), dur: 0.16, ease: "back" },
    { t: send + 0.1, p: pose({ lean: 0.06, hands: [[-74, -80 + talk(t)], [76, -60]], hold: [null, hold("gjallarhorn", 0.4)], mood: "grin" }), dur: 0.2 }, { t: notF + 0.15, p: pose({ lean: 0.2, crouch: 8, hands: [[-60, -10], [104, -98]], hold: [null, hold("gjallarhorn", 1.2)], mood: "smug" }), dur: 0.2, ease: "back" }, { t: laugh + 0.3, p: pose({ lean: 0.04, hands: [[-56, -10], [60, -40]], hold: [null, hold("gjallarhorn", 0.3)], mood: "grin" }), dur: 0.3 }]);
  const th = keys(t, [{ t: 0, p: pose({ hands: [[-58, -10], [40, -86]], mood: "worried" }) }, { t: idea + 0.2, p: pose({ lean: 0.08, hands: [[-58, -20], [62, -50]], mood: "grin" }), dur: 0.25 }, { t: notF + 0.4, p: pose({ lean: -0.04, head: 0.02, hands: [[-60, -20], [30, -80]], mood: "calm", look: 1 }), dur: 0.2 }, { t: notF + 0.95, p: pose({ ...FREEZE, lean: -0.16 }), dur: 0.12, ease: "back" },
    { t: laugh + 0.15, p: pose({ lean: 0.06, crouch: 10, hands: [[-96, -96 + 18 * Math.sin(t * 14)], [96, -100 - 18 * Math.sin(t * 14)]], mood: "roar" }), dur: 0.16, ease: "back" }]);
  return [...gods(t, "grin", notF + 0.9), A(t, "heimdall", Y - 0.78, h, { z: 0 }), A(t, "thor", Y + 0.78, th, { z: 0.05, flip: !(t > notF + 0.4 && t < notF + 0.95) })];
};
const reasonAt = (t: number): Actor[] => [
  A(t, "loki", Y - 0.55, keys(t, [{ t: 0, p: pose({ lean: 0.12, hands: [[-60, -30], [84, -84 + talk(t)]], mood: "smug" }) }, { t: cutReason + 1.3, p: pose({ lean: 0.2, crouch: 10, hands: [[-78, -90], [96, -110 + talk(t)]], mood: "worried" }), dur: 0.25 }]), { z: 0 }),
  A(t, "thor", Y + 0.72, pose({ lean: -0.04, crouch: 8, head: -0.06 + 0.05 * Math.sin(t * 7), hands: [[24, -46], [-22, -52]], front: 2, mood: "angry" }), { z: 0.05, flip: true }), ...gods(t, "calm", 0)];
const houseAt = (t: number): Actor[] => {
  const s = Math.sin(t * 6), g = (t * 1.4) % 1;
  return [A(t, "giantBald", B - 0.35, pose({ lean: -0.12 + 0.04 * s, crouch: 74, feet: [[60, -44], [96, -40]], toe: [-0.6, -0.6], hands: [[-60, -60], [40, 6]], mood: "grin", head: 0.08 * s }), { z: 0.9, y: 0.42, shadow: 0 }),
    A(t, "giantRed", B + 1.25, pose({ lean: -0.16, crouch: 8, head: -0.2, hands: [[-80, -10], [L(40, 34, g), L(-60, -112, smooth(Math.min(1, g * 2)))]], hold: [null, hold("jug", L(0.2, -0.9, smooth(Math.min(1, g * 2))), 0.9)], mood: "roar" }), { z: -0.2, flip: true })];
};
// ---- the dress ----
const curtainY = (t: number) => 0.62 - 1.6 * smooth(between(t, reveal, reveal + 0.22));
const dressAt = (t: number): Actor[] => {
  const done = t > reveal, s = Math.sin(t * 19), hy = -88 - 14 * Math.sin(t * 9);
  const helper = (m: number) => keys(t, [{ t: 0, p: pose({ lean: 0.05, crouch: 8, hands: [[24, hy], [56, hy - 4]], front: 2, mood: "strain" }) }, { t: reveal + 0.3, p: pose({ lean: -0.06, hands: [[-40, -76 + 12 * Math.sin(t * 15 + m)], [40, -80 - 12 * Math.sin(t * 15 + m)]], front: 2, mood: "grin" }), dur: 0.2 }]);
  const push = t > veilIn && t < reveal;
  const b = keys(t, [{ t: 0, p: pose({ lean: push ? 0.12 * s : 0.04 * s, crouch: 8, hands: [[-60, -60], [60, -60]], mood: t > dressIn ? "pain" : t > neckIn ? "angry" : "worried" }) }, { t: reveal + 0.02, p: pose({ lean: 0, crouch: 14, hands: [[-60, 0], [60, 0]], mood: "angry" }), dur: 0.02 }, { t: reveal + 0.35, p: pose({ lean: 0, crouch: 4, hands: [[-74, 0], [74, 0]], mood: "angry" }), dur: 0.2, ease: "back" },
    { t: reveal + 1.35, p: pose({ lean: 0.14 * Math.sin(t * 5), crouch: 12, head: 0.2, hands: [[-54, 24], [58, 24]], mood: "worried" }), dur: 0.3 }, { t: maidIn + 0.3, p: pose({ lean: -0.05, head: 0.04, hands: [[-60, 4], [60, 4]], mood: "angry" }), dur: 0.25 }]);
  const c = [A(t, "sifGold", Y - 1.18 - 0.1 * smooth(between(t, reveal, reveal + 0.4)), helper(0), { z: 0.75 }), A(t, done ? "thorBride" : "thor", Y - 0.05 - 0.38 * smooth(between(t, maidIn - 0.1, maidIn + 0.3)), b, { z: 0.35, still: 0.4 })];
  const away = smooth(between(t, maidIn - 0.35, maidIn + 0.15)); if (away < 1) c.push(A(t, "freyr", Y + 1.12 + 2.4 * away, helper(1), { z: 0.75, flip: away === 0 }));
  if (t > maidIn - 0.05) { const u = between(t, maidIn - 0.05, maidIn + 0.45), sp = t > curtsy ? 0.1 * Math.sin((t - curtsy) * 9) : 0; c.push(A(t, "lokiMaid", L(Y + 2.6, Y + 0.72, smooth(u)), keys(t, [{ t: 0, p: pose({ lean: -0.1, crouch: 4, hands: [[-86, -90], [86, -96]], mood: "grin", feet: [[-30, -16], [30, -6]] }) }, { t: maidIn + 0.5, p: pose({ crouch: 8, hands: [[-60, -10], [60, -10]], mood: "grin" }), dur: 0.1 }, { t: curtsy + 0.15, p: pose({ lean: 0.16 + sp, crouch: 34, feet: [[-40, 0], [30, 0]], hands: [[-84, 34], [84, 34]], mood: "smug", blink: 1 }), dur: 0.22, ease: "back" }, { t: curtsy + 0.85, p: pose({ lean: 0.05, crouch: 6, hands: [[-64, 6], [54, -176]], mood: "grin" }), dur: 0.22 }]), { z: 0, flip: true, y: 0.4 * Math.abs(Math.sin(u * Math.PI * 2)) * (u < 1 ? 1 : 0) })); }
  return c;
};
// ---- the road ----
const VR = 4.6, wx = (t: number) => R - 6 + VR * (t - cutRoad), jolt = (t: number, i = 0) => 0.07 * Math.abs(Math.sin(t * 15 + i));
const roadAt = (t: number): Actor[] => { const s = Math.sin(t * 7.5); return [
  A(t, "thorBride", wx(t) - 0.52, pose({ lean: -0.12 + 0.05 * s, crouch: 24, hands: [[-54, -30], [24, -24]], front: 2, mood: "angry" }), { z: 0.2, y: 0.42 + jolt(t), shadow: 0, still: 0.3 }),
  A(t, "lokiMaid", wx(t) - 1.3, pose({ lean: 0.08 - 0.06 * s, crouch: 20, hands: [[-80, -150 + 16 * s], [50, -40]], mood: "grin", head: 0.08 * s }), { z: 0.34, y: 0.42 + jolt(t, 1), shadow: 0, still: 0.3 })]; };
// ---- Thrym is happy ----
const goldAt = (t: number): Actor[] => {
  const s = Math.sin(t * 8), hop = 0.16 * Math.abs(s), show = t > jewels && t < cows;
  const p = t > cows + 0.1 ? pose({ lean: -0.06, crouch: 8, hands: [[-92, -40], [116, -110 + 10 * s]], mood: "grin" }) : pose({ lean: 0.1 * s, crouch: 8, hands: show ? [[-70, -150 - 14 * s], [80, -160 + 14 * s]] : [[-104, -110 + 40 * s], [104, -110 - 40 * s]], mood: "grin" });
  return [A(t, "thrym", J + 0.1, p, { z: 0.7, y: t < cows ? hop : 0, still: 0.4 })];
};
const meetAt = (t: number): Actor[] => {
  const x0 = K + 7.3, s = Math.sin(t * 5), bx = L(x0 - 2.6, x0 - 0.86, smooth(between(t, cutMeet - 0.1, meet))), w = t < meet, u = (bx - x0) / (WALK_STRIDE * SU);
  return [A(t, "lokiMaid", bx - 0.72, w ? walk(u + 0.3, { mood: "grin", hands: [[-50, -20], [70, -70]] }) : pose({ lean: 0.12, hands: [[-54, -10], [92, -90 + 6 * s]], mood: "grin" }), { z: 0.5 }),
    A(t, "thorBride", bx, w ? walk(u, { mood: "angry", lean: 0.16, hands: [[-62, 0], [62, 0]], crouch: 14 }) : keys(t, [{ t: 0, p: pose({ hands: [[-60, 4], [60, 4]], mood: "angry" }) }, { t: meet + 0.75, p: pose({ lean: -0.16, crouch: 8, head: -0.06, hands: [[-60, -10], [60, -20]], mood: "worried" }), dur: 0.2 }]), { z: 0 }),
    A(t, "thrym", x0 + 0.95, keys(t, [{ t: 0, p: pose({ lean: -0.04, hands: [[-90, -60], [90, -70]], mood: "shock" }) }, { t: meet + 0.2, p: pose({ lean: 0.24 + 0.03 * s, crouch: 24, head: 0.04, hands: [[0, -70], [28, -76]], front: 2, mood: "grin", blink: t > meet + 0.7 ? 1 : 0 }), dur: 0.3, ease: "back" }]), { z: 0.3, flip: true })];
};
// ---- dinner: u runs from "the ox is lifted" ----
const BR = F - 0.66, GR = F + 1.05, LO = F - 1.55, OUT = -1.2; // OUT = which way the food comes to the mouth, up and a little to the right
const step = (u: number, per: number) => Math.floor(u / per) + smooth(((u / per) % 1) / 0.45);
/** 0 = the whole ox is still outside, 1 = it is gone */
const oxIn = (t: number) => (t >= OXT ? 0.16 + 0.1 * step(t - OXT + 0.12, 0.58) : clamp01(0.3 + 0.18 * step(Math.max(0, t - eat), (ate - eat) / 4)));
const wide = (t: number) => t >= OXT || (t > cutDine && t < ate) || (t > salmon && t < salmon + 1.25) || (t > snacks && t < snacks + 1.1) || (t > mead + 0.15 && t < mead + 2.05);
const brideEats = (t: number): Actor => {
  const b = Math.sin(t * 10.8), up = pose({ lean: -0.2, crouch: 6 + 5 * Math.abs(b), head: -0.78, mood: "calm" }), look = BIBLE.thorBride.look;
  const grip2 = (d: number, w: number): [P2, P2] => { const m = mouthAt(look, up), c = Math.cos(OUT), s = Math.sin(OUT); return [[m[0] + d * c + w * s, m[1] + d * s - w * c + 130], [m[0] + d * c - w * s, m[1] + d * s + w * c + 130]]; };
  const feed = { ...up, hands: grip2(44, 40), front: 2 }, grab: Pose = { ...up, hands: [[-60 - 20 * b, -40], [70 + 30 * b, -50 - 30 * b]], front: 1 };
  if (t >= OXT || t < ate) return A(t, "thorBride", BR, feed, { z: 0.35, shadow: 0, still: 0 });
  const calm = pose({ lean: 0.02, crouch: 8, hands: [[-56, -30], [60, -34]], mood: "calm" });
  return A(t, "thorBride", BR, keys(t, [{ t: 0, p: feed }, { t: ate + 0.22, p: { ...calm, mood: "grin" }, dur: 0.2 }, { t: salmon, p: grab, dur: 0.2 }, { t: snacks + 0.05, p: { ...up, hands: [[-60, -40], [78, -170]], front: 1 }, dur: 0.18 }, { t: snacks + 1.35, p: calm, dur: 0.25 }, { t: mead + 0.12, p: { ...up, hands: grip2(40, 46), front: 2 }, dur: 0.25 }, { t: mead + 2.15, p: pose({ lean: -0.05, hands: [[-58, -10], [30, -104]], mood: "calm" }), dur: 0.2 }, { t: burp, p: pose({ lean: 0.16, crouch: 14, head: -0.04, hands: [[-60, -10], [34, -60]], mood: "roar" }), dur: 0.08, ease: "snap" }, { t: burp + 0.55, p: { ...calm, hands: [[-60, -20], [26, -64]], mood: "calm" }, dur: 0.25 }]), { z: 0.35, shadow: 0, still: 0.4 });
};
const guests = (t: number, scared: number): Actor[] => {
  const s = Math.sin(t * 7), eatg = pose({ lean: 0.05, crouch: 10, hands: [[-70, -40], [48, -80 - 24 * s]], hold: [null, hold("jug", 0.1, 0.8)], mood: "grin" }), wow = pose({ lean: -0.1, crouch: 12, hands: [[-80, -80], [80, -90]], mood: "shock" });
  return [A(t, "giantRed", F + 2.3, keys(t, [{ t: 0, p: eatg }, { t: scared, p: wow, dur: 0.15, ease: "back" }]), { z: 2.7 }), A(t, "giantBald", F - 2.0, keys(t, [{ t: 0, p: { ...eatg, hold: [null, null], hands: [[-70, -40], [70, -60 + 18 * s]] } }, { t: scared + 0.12, p: wow, dur: 0.15, ease: "back" }]), { z: 2.5 })];
};
const dineAt = (t: number): Actor[] => {
  const o = t >= OXT, u = o ? t - OXT : 0;
  const stare = pose({ lean: -0.1, crouch: 6, hands: [[-86, -40], [90, -70]], mood: "shock" });
  const g = o ? keys(u, [{ t: 0, p: { ...stare, lean: 0.12, head: 0.1, mood: "worried" } }, { t: 0.9, p: { ...stare, look: 0.3 }, dur: 0.18, ease: "back" }, { t: 2.0, p: pose({ lean: 0.18, crouch: 14, head: -0.1, hands: [[-80, -20], [70, -40]], mood: "worried" }), dur: 0.3 }])
    : keys(t, [{ t: 0, p: pose({ lean: 0.06, hands: [[-86, -30], [56, -60]], mood: "grin" }) }, { t: ate - 0.75, p: stare, dur: 0.2, ease: "back" }, { t: salmon + 0.6, p: pose({ lean: 0.14, crouch: 12, hands: [[-84, -30], [40, -88]], mood: "worried" }), dur: 0.3 }, { t: snacks + 0.5, p: { ...stare, hands: [[-60, -190], [66, -194]], front: 2 }, dur: 0.2, ease: "back" }, { t: mead + 0.5, p: { ...stare, lean: -0.16 }, dur: 0.3 }, { t: burp + 0.06, p: pose({ lean: -0.34, crouch: 16, head: -0.2, hands: [[-100, -90], [96, -110]], mood: "strain" }), dur: 0.08, ease: "snap" }, { t: burp + 0.75, p: { ...stare, lean: -0.04 }, dur: 0.3 }]);
  const lo = o ? pose({ lean: 0.06, hands: [[-24, -56], [32, -60]], front: 2, mood: "worried", sweat: (u * 0.8) % 1 }) : keys(t, [{ t: 0, p: pose({ hands: [[-54, -10], [50, -70]], hold: [null, hold("jug", 0.1, 0.8)], mood: "grin" }) }, { t: ate - 0.4, p: pose({ lean: -0.04, hands: [[-40, -60], [48, -76]], hold: [null, hold("jug", 0.2, 0.8)], mood: "worried" }), dur: 0.25 }, { t: snacks - 0.6, p: pose({ lean: 0.0, hands: [[-54, -10], [34, -34]], mood: "smug" }), dur: 0.25 }, { t: snacks + 0.45, p: pose({ lean: -0.08, hands: [[-60, -60], [34, -34]], mood: "shock" }), dur: 0.15, ease: "back" }, { t: mead + 0.4, p: pose({ lean: 0.02, hands: [[-24, -110], [32, -112]], front: 2, mood: "worried", sweat: (t * 0.8) % 1 }), dur: 0.3 }]);
  return [...guests(o ? 1 : t, o ? 0.4 : ate - 0.5), A(t, "lokiMaid", LO, lo, { z: 0.6, shadow: 0 }), A(t, "thrym", GR, g, { z: 0.6, flip: true, shadow: 0 }), brideEats(t)];
};
const stareAt = (t: number): Actor[] => {
  const s = Math.sin(t * 3), near = smooth(between(t, cutStare + 0.6, cutStare + 1.8));
  return [...guests(t, 0), A(t, "lokiMaid", LO, pose({ lean: 0.02, hands: [[-24, -56], [32, -60]], front: 2, mood: "worried", sweat: (t * 0.8) % 1 }), { z: 0.6, shadow: 0 }), A(t, "thrym", GR, pose({ lean: 0.02 + 0.3 * near, crouch: 8 + 26 * near, head: -0.06 + 0.12 * s, hands: [[-86, -20], [64, L(-60, -30, near)]], mood: near > 0.5 ? "worried" : "shock" }), { z: 0.6, flip: true, shadow: 0 }),
    A(t, "thorBride", BR, pose({ lean: -0.04 - 0.1 * near, crouch: 8, hands: [[-56, -24], [22 + 5 * Math.sin(t * 11), -98]], mood: "calm", look: near }), { z: 0.35, shadow: 0 })];
};
const LM = F + 0.02; // where the maid pops up between the two
const maidAt = (t: number): Actor[] => {
  const up = smooth(between(t, cutMaid + 0.05, cutMaid + 0.3)), l = keys(t, [{ t: 0, p: pose({ crouch: 6, hands: [[-80, -110 + talk(t)], [80, -112 - talk(t)]], mood: "grin" }) }, { t: T("said the maid") - 0.1, p: pose({ lean: 0.1, hands: [[-60, -40], [60, -80 + talk(t)]], mood: "smug" }), dur: 0.25 }, { t: ate8, p: pose({ lean: -0.04, crouch: 12, head: 0.1, hands: [[-18, -26], [30, -30 + 5 * Math.sin(t * 8)]], front: 2, mood: "worried" }), dur: 0.25 }, { t: T("eight days") - 0.1, p: pose({ lean: 0.04, hands: [[-74, -124], [74, -126]], mood: "grin" }), dur: 0.2, ease: "back" }]);
  return [A(t, "thrym", GR + 0.25, keys(t, [{ t: 0, p: pose({ lean: 0.1, crouch: 14, hands: [[-86, -20], [60, -20]], mood: "worried" }) }, { t: T("excited") + 0.3, p: pose({ lean: 0.04, hands: [[-84, -20], [64, -24]], mood: "calm" }), dur: 0.3 }, { t: T("eight days"), p: pose({ lean: 0.14, crouch: 10, head: 0.12, hands: [[6, -80], [34, -84]], front: 2, mood: "grin" }), dur: 0.3 }]), { z: 0.75, flip: true, shadow: 0 }),
    A(t, "thorBride", BR - 0.2, keys(t, [{ t: 0, p: pose({ hands: [[-56, -20], [58, -24]], mood: "calm" }) }, { t: T("excited"), p: pose({ lean: -0.04, head: 0.1, hands: [[-56, -20], [58, -24]], mood: "angry" }), dur: 0.2 }, { t: ate8 + 0.6, p: pose({ lean: 0.02, crouch: 10, head: 0.12, hands: [[-60, -10], [16, -24 + 10 * Math.sin(t * 6)]], mood: "worried" }), dur: 0.3 }]), { z: 0.4, shadow: 0 }),
    A(t, "lokiMaid", LM, l, { z: 0.2, y: -1.5 * (1 - up), shadow: 0 })];
};
// ---- the veil ----
const flightX = (t: number) => { const u = between(t, leap, crash); return L(GR, F + 7.0, u); };
const veilPoint = (t: number): P2 => { const u = smooth(between(t, lift, eyes)); return [L(BR + 0.3, BR + 0.12, u), L(1.42, 2.02, u)]; };
const veilAt = (t: number): Actor[] => {
  const out: Actor[] = [...guests(t, eyes + 0.2)], near = smooth(between(t, lean, lift)), s = Math.sin(t * 5);
  out.push(A(t, t < eyes - 0.12 ? "thorBride" : "thorBrideUp", BR, keys(t, [{ t: 0, p: pose({ head: 0.05, hands: [[-56, -20], [58, -24]], mood: "calm" }) }, { t: lift, p: pose({ lean: -0.14, crouch: 8, head: -0.04, hands: [[-64, -20], [60, -30]], mood: "worried" }), dur: 0.4 }, { t: eyes, p: pose({ lean: 0.1, crouch: 10, head: 0.02, hands: [[-74, -20], [72, -24]], mood: "angry" }), dur: 0.1, ease: "back" }]), { z: 0.35, shadow: 0 }));
  if (t < leap) { const x = L(GR, GR - 0.12, near), ln = L(0.06, 0.34, near), hand = t > lean ? to("thrym", x, veilPoint(t), true) : ([34, -84] as P2);
    const base = pose({ lean: ln + 0.02 * s, crouch: L(8, 34, near), head: L(0.1, 0.02, near), hands: [[t > lean ? -80 : 6, -30 - (t > lean ? 0 : 50)], hand], front: t > lean ? 1 : 2, mood: "grin", blink: 1 });
    out.push(A(t, "thrym", x, t > eyes + 0.05 ? { ...base, mood: "shock", blink: 0, lean: 0.24 } : base, { z: 0.45, flip: true, shadow: 0, still: 0.3 })); }
  else { const u = between(t, leap, crash); out.push(A(t, "thrym", flightX(t), pose({ ...P.hit, lean: -0.7, feet: [[60, -70], [100, -90]], hands: [[-70, -150], [110, -150]], mood: "shock" }), { z: 0.2, flip: true, y: 0.1 + 1.5 * Math.sin(Math.PI * u), shadow: 0.5, still: 0 })); }
  return out;
};
const PX = F + 7.0;
const peekAt = (t: number): Actor[] => [A(t, "thrym", PX, pose({ lean: -0.08 + 0.02 * Math.sin(t * 30), crouch: 54, feet: [[-60, 0], [64, 0]], hands: [[-84, -50], [118, -86 + 5 * Math.sin(t * 24)]], mood: "shock" }), { z: 0.2, flip: true })];
const eyesAt = (t: number): Actor[] => {
  const pull = smooth(between(t, drop, drop + 0.25)), on = t > drop + 0.2, s = Math.sin(t * 9), x = F + 0.12, spot: P2 = [BR + 0.24, L(2.0, 1.5, pull)];
  const l = keys(t, [{ t: 0, p: pose({ lean: -0.12, hands: [[-60, -60], [66, -70]], mood: "shock" }) }, { t: drop, p: pose({ lean: 0.12, hands: [[-60, -40], to("lokiMaid", x, spot, true)], mood: "worried" }), dur: 0.2 }, { t: slept - 0.5, p: pose({ lean: 0.04, hands: [[-70, -70], [66, -74 + talk(t)]], mood: "grin", sweat: (t * 0.8) % 1 }), dur: 0.25 }, { t: slept + 0.2, p: pose({ lean: 0, head: 0.22 + 0.04 * s, hands: [[34, -88], [62, -92]], front: 2, mood: "sleep", blink: 1 }), dur: 0.25 }, { t: T("days either") - 0.1, p: pose({ lean: 0.02, hands: [[-76, -110], [76, -112]], mood: "grin", sweat: (t * 0.8) % 1 }), dur: 0.2, ease: "back" }]);
  return [...guests(t, 0).slice(1), A(t, on ? "thorBride" : "thorBrideUp", BR, keys(t, [{ t: 0, p: pose({ lean: 0.06, crouch: 10, head: 0.03 * s, hands: [[-74, -16], [74, -20]], mood: "angry" }) }, { t: slept + 0.5, p: pose({ lean: 0.05 * Math.sin(t * 2), crouch: 12, head: 0.2, hands: [[-58, 0], [58, 0]], mood: "worried" }), dur: 0.3 }]), { z: 0.35, shadow: 0 }), A(t, "lokiMaid", x, l, { z: 0.2, flip: true, shadow: 0 })];
};
const believeAt = (t: number): Actor[] => { const s = Math.sin(t * 5); return [A(t, "thrym", PX - 0.1, keys(t, [{ t: 0, p: pose({ crouch: 20, hands: [[-80, -40], [40, -90]], mood: "worried" }) }, { t: cutBelieve + 0.75, p: pose({ lean: 0.08 * s, crouch: 8, head: 0.12 + 0.05 * s, hands: [[6, -84], [34, -88]], front: 2, mood: "grin", blink: 1 }), dur: 0.35, ease: "back" }]), { z: 0.2, flip: true })]; };
// ---- the blessing ----
const SEAT = { crouch: 52, feet: [[44, 0], [74, 0]] as [P2, P2], toe: [0, 0] as [number, number] }, BK = K, LAP: P2 = [BK + 0.27, 0.66];
const bearerX = (t: number) => L(K + 5.2, K + 1.42, smooth(between(t, carry - 0.7, lap - 0.25)));
const benchAt = (t: number): Actor[] => {
  const s = Math.sin(t * 6), x = bearerX(t), u = (K + 5.2 - x) / (WALK_STRIDE * SU * 1.35), given = smooth(between(t, lap - 0.3, lap)), spot: P2 = [L(x - 0.78, LAP[0] + 0.05, given), L(0.95, 0.78, given)];
  const heavy = pose({ ...walk(u * 1.0), lean: 0.3, crouch: 22 + 5 * Math.abs(Math.sin(u * 6.28)), hands: [to("giantBald", x, [spot[0] + 0.12, spot[1] - 0.05], true), to("giantBald", x, [spot[0] - 0.05, spot[1] - 0.08], true)], front: 2, mood: "strain", sweat: (t * 0.9) % 1 });
  const bald = keys(t, [{ t: 0, p: heavy }, { t: lap + 0.5, p: pose({ lean: -0.12, hands: [[-80, -20], [50, -150]], mood: "dazed" }), dur: 0.35 }]);
  const bride = keys(t, [{ t: 0, p: pose({ ...SEAT, hands: [[-30, 20], [34, 22]], front: 2, mood: "calm", head: 0.05 * s }) }, { t: sentFor, p: pose({ ...SEAT, lean: -0.04, hands: [[-40, 14], [48, 16]], front: 2, mood: "worried" }), dur: 0.3 }, { t: lap + 0.05, p: pose({ ...SEAT, crouch: 62, lean: 0.06, hands: [[-44, 0], [66, -10]], front: 2, mood: "shock" }), dur: 0.1, ease: "back" }, { t: slide + 0.3, p: pose({ ...SEAT, lean: 0.12, head: 0.2, hands: [[-44, 0], [70, -4]], front: 2, mood: "shock" }), dur: 0.25 },
    { t: grip, p: pose({ ...SEAT, lean: 0.12, head: 0.2, hands: [[-44, 10], to("thorBride", BK, [LAP[0] - 0.02, LAP[1] + 0.02])], front: 2, mood: "calm" }), dur: 0.35 }, { t: smile, p: pose({ ...SEAT, lean: 0.02, head: -0.02, hands: [[-44, 10], to("thorBride", BK, [LAP[0] - 0.02, LAP[1] + 0.02])], front: 2, mood: "grin" }), dur: 0.5 }]);
  const thr = keys(t, [{ t: 0, p: pose({ lean: 0.08 * s, hands: [[10, -80], [36, -84]], front: 2, mood: "grin" }) }, { t: sentFor + 0.1, p: pose({ lean: -0.04, crouch: 4, hands: [[-90, -30], [108, -150 + 8 * s]], mood: "grin" }), dur: 0.25, ease: "back" }, { t: lap + 0.6, p: pose({ lean: 0.1, crouch: 14, hands: [[8, -86], [36, -90]], front: 2, mood: "grin", blink: 1 }), dur: 0.35 }]);
  return [A(t, "thrym", K - 1.5, thr, { z: 0.85 }), A(t, "lokiMaid", K + 1.2, keys(t, [{ t: 0, p: pose({ hands: [[-24, -56], [32, -60]], front: 2, mood: "grin" }) }, { t: slide + 0.35, p: pose({ lean: -0.1, hands: [[-24, -110], [32, -112]], front: 2, mood: "shock" }), dur: 0.15, ease: "back" }, { t: smile + 0.2, p: pose({ lean: -0.16, crouch: 16, hands: [[-66, -60], [70, -70]], mood: "worried", sweat: (t * 0.9) % 1 }), dur: 0.25 }]), { z: 1.5, flip: true }), A(t, "thorBride", BK, bride, { z: 0.55, shadow: 0, still: 0.4 }), ...(t < smile ? [A(t, "giantBald", x + (t > lap ? 0.25 * smooth(between(t, lap, lap + 0.5)) : 0), bald, { z: 0.15, flip: true, still: 0.3 })] : [])];
};
// ---- the wedding ends early ----
const swing = (at: number): PoseKey[] => [{ t: at - 0.3, p: pose({ ...P.windup, hold: [null, MJ(-1.0, 1.1)] }), dur: 0.26 }, { t: at, p: pose({ ...P.strike, hold: [null, MJ(1.35, 1.1)] }), dur: 0.07, ease: "snap" }, { t: at + 0.1, p: pose({ ...P.strike, hold: [null, MJ(1.35, 1.1)] }), dur: 0.02 }];
const fightBride = (t: number): Actor => {
  const flip = t < hit1 + 0.3 || t > hit2 + 0.35, up = pose({ lean: -0.04, crouch: 2, feet: [[-50, 0], [46, 0]], hands: [[-74, -30], [62, -196]], hold: [null, MJ(0.05, 1.2)], mood: "roar" });
  return A(t, "thorBrideUp", BK, keys(t, [{ t: 0, p: pose({ ...SEAT, hands: [[-44, 10], [48, 0]], hold: [null, MJ(0.4, 1.1)], mood: "grin" }) }, { t: rise, p: up, dur: 0.12, ease: "snap" }, { t: wind, p: pose({ ...up, lean: 0.02, mood: "grin" }), dur: 0.3 }, { t: wind + 0.5, p: pose({ ...P.windup, hold: [null, MJ(-1.0, 1.1)], mood: "roar" }), dur: 0.3 }, ...swing(hit1).slice(1), ...swing(hit2), ...swing(hit3), { t: hit3 + 0.55, p: pose({ lean: -0.02, crouch: 6, feet: [[-44, 0], [42, 0]], hands: [[-70, 0], [84, -30]], hold: [null, MJ(0.7, 1.1)], mood: "grin" }), dur: 0.3 }]), { z: 0.2, flip, still: 0.3 });
};
const flung = (t: number, at: number, who: CastName, x: number, vx: number, vy: number, spin: number, z: number): Actor | null => { const u = t - at - 0.1; return u < 0 ? null : u > 0.9 ? null : A(t, who, x + vx * u, pose({ ...P.hit, mood: "pain", spin: spin * Math.min(1, u * 2) }), { z, y: 0.05 + vy * u, flip: vx > 0, shadow: 0, still: 0 }); };
const fightAt = (t: number): Actor[] => {
  const out: Actor[] = [], s = Math.sin(t * 24), fear = pose({ lean: -0.2 + 0.02 * s, crouch: 16, hands: [[-84, -100 + 6 * s], [84, -106 - 6 * s]], mood: "shock" }), hurt = pose({ ...P.hit, mood: "pain" });
  const thr = flung(t, hit1, "thrym", K - 1.5, -8.5, 5.5, 1.2, 0.5); if (thr) out.push(thr); else if (t < hit1 + 0.11) out.push(A(t, "thrym", K - 1.5, t < rise + 0.1 ? pose({ hands: [[8, -86], [36, -90]], front: 2, mood: "grin" }) : t < hit1 ? fear : hurt, { z: 0.5, flash: t > hit1 ? 0.7 : 0 }));
  const bald = flung(t, hit2, "giantBald", K + 1.45, 5.5, 9, -1.4, 0.5), bx = L(K + 3.8, K + 1.45, smooth(between(t, hit1 - 0.1, hit2 - 0.1))); if (bald) out.push(bald); else if (t > hit1 - 0.1 && t < hit2 + 0.11) out.push(A(t, "giantBald", bx, t < hit2 ? pose({ ...walk((K + 4 - bx) / (WALK_STRIDE * SU * 1.35)), lean: 0.2, hands: [[-110, -130], [100, -140]], mood: "roar" }) : hurt, { z: 0.5, flip: true, flash: t > hit2 ? 0.7 : 0 }));
  const red = flung(t, hit3, "giantRed", K - 1.35, -9, 6.5, 1.4, 0.5), rx = L(K - 3.9, K - 1.35, smooth(between(t, hit2 - 0.1, hit3 - 0.1))); if (red) out.push(red); else if (t > hit2 - 0.1 && t < hit3 + 0.11) out.push(A(t, "giantRed", rx, t < hit3 ? pose({ ...walk((rx - K + 4) / (WALK_STRIDE * SU * 1.4)), lean: 0.2, hands: [[-100, -110], [100, -150]], hold: [null, hold("jug", 0.6)], mood: "roar" }) : hurt, { z: 0.5, flash: t > hit3 ? 0.7 : 0 }));
  out.push(A(t, "lokiMaid", K + 1.2, keys(t, [{ t: 0, p: pose({ lean: -0.16, crouch: 16, hands: [[-66, -60], [70, -70]], mood: "worried" }) }, { t: rise + 0.3, p: pose({ lean: 0.1, crouch: 60, hands: [[-34, -92], [40, -94]], front: 2, mood: "pain" }), dur: 0.2 }, { t: crown, p: pose({ lean: 0.04, crouch: 10, hands: [[-60, -20], [60, -80]], mood: "grin" }), dur: 0.3 }]), { z: 1.6, flip: true }), fightBride(t));
  return out;
};
// ---- home ----
const homeAt = (t: number): Actor[] => {
  const s = (i: number) => Math.sin(t * 15 + i * 2.1), giggle = (i: number) => keys(t, [{ t: 0, p: pose({ hands: [[-54, -10], [56, -30]], mood: "calm" }) }, { t: worry + 0.25 * i, p: pose({ lean: 0.07 * s(i), crouch: 12 + 6 * Math.abs(s(i)), hands: [[-44, -40], [20, -112]], front: 1, mood: "grin", blink: 1 }), dur: 0.25 }, { t: caughtThem + 0.08, p: pose({ lean: 0, head: -0.2, hands: [[-56, -4], [56, -4]], mood: "calm", look: 1 }), dur: 0.08 }]);
  const th = keys(t, [{ t: 0, p: pose({ lean: 0, crouch: 20, hands: [[-60, -20], [50, -60]], hold: [null, MJ(0.4, 1.15)], mood: "grin" }) }, { t: cutHome + 0.5, p: pose({ lean: -0.08, crouch: 4, feet: [[-50, 0], [44, 0]], hands: [[-70, -20], [58, -196]], hold: [null, MJ(0.05, 1.2)], mood: "roar" }), dur: 0.22, ease: "back" }, { t: worry - 0.35, p: pose({ lean: 0.02, hands: [[-62, 0], [66, -20]], hold: [null, MJ(0.9, 1.15)], mood: "grin" }), dur: 0.4 }, { t: worry + 0.7, p: pose({ lean: 0.1, crouch: 10, head: 0.26, hands: [[-62, 30], [66, 0]], hold: [null, MJ(1.6, 1.15)], mood: "worried" }), dur: 0.35 },
    { t: dress - 0.15, p: pose({ lean: 0.05 * Math.sin(t * 7), crouch: 10, head: 0.1, hands: [[-66, 26], [66, 0]], hold: [null, MJ(1.6, 1.15)], mood: "worried" }), dur: 0.3 }, { t: caughtThem, p: pose({ lean: 0.1, crouch: 14, hands: [[-80, -40], [84, -50]], hold: [null, MJ(0.8, 1.15)], mood: "roar" }), dur: 0.12, ease: "back" }]);
  return [A(t, "odin", Y - 1.28, giggle(0), { z: 1.9 }), A(t, "sifGold", Y - 0.55, giggle(1), { z: 2.3 }), A(t, "heimdall", Y + 0.62, giggle(2), { z: 2.3, flip: true }), A(t, "freyr", Y + 1.32, giggle(3), { z: 1.9, flip: true }), A(t, "thorBrideUp", Y, th, { z: 0, flip: t > caughtThem - 0.06 })];
};
const poemAt = (t: number): Actor[] => {
  const s = (i: number) => Math.sin(t * 14 + i * 2.1), ha = (i: number): Pose => pose({ lean: -0.08 + 0.09 * s(i), crouch: 10 + 7 * Math.abs(s(i)), head: -0.1, hands: [[-30, -40], [34, -44 + 8 * s(i)]], front: 2, mood: "grin", blink: s(i) > 0 ? 1 : 0 });
  return [A(t, "freyja", Y - 1.5, ha(1), { z: 1.6 }), A(t, "heimdall", Y + 0.12, ha(2), { z: 2.3, flip: true }), A(t, "lokiMaid", Y + 1.7, ha(3), { z: 1.5, flip: true }), A(t, "odin", Y - 0.62, pose({ lean: -0.02 + 0.03 * s(0), crouch: 6, head: 0.06, hands: [[-30, -46], [54, -52]], front: 2, mood: "roar" }), { z: 0.5, still: 0.5 }),
    A(t, "thorBrideUp", Y + 0.86, keys(t, [{ t: 0, p: pose({ hands: [[-60, 0], [60, 0]], mood: "shock" }) }, { t: poem + 0.35, p: pose({ lean: 0.1, crouch: 16, head: 0.24, hands: [[-60, 6], [22, -146]], front: 1, mood: "pain" }), dur: 0.25, ease: "back" }]), { z: -0.1, flip: true })];
};

export const castAt = (t: number): Actor[] => {
  if (thumbOn) return THUMB.cast();
  if (t >= OXT) return dineAt(t);
  return t < cutCoat ? wakeAt(Math.max(t, back)) : t < cutFly ? coatAt(t) : t < cutLand ? flyAt(t) : t < cutDeep ? kingAt(t) : t < cutWish ? deepCast(t) : t < cutFrey ? wishAt(t) : t < cutHeim ? freyjaAt(t) : t < cutReason ? heimAt(t) : t < cutHouse ? reasonAt(t) : t < cutDress ? houseAt(t) : t < cutRoad ? dressAt(t) : t < cutGold ? roadAt(t) : t < cutMeet ? goldAt(t) : t < cutDine ? meetAt(t)
    : t < cutStare ? dineAt(t) : t < cutMaid ? stareAt(t) : t < cutLove ? maidAt(t) : t < cutPeek ? veilAt(t) : t < cutEyes ? peekAt(t) : t < cutBelieve ? eyesAt(t) : t < cutBench ? believeAt(t) : t < rise ? benchAt(t) : t < cutHome ? fightAt(t) : t < cutPoem ? homeAt(t) : poemAt(t);
};

// ---------------- things: every other drawing, 100 units = 1 metre, (0,0) at (x, y) ----------------
const thing = (x: number, y: number, z: number, size: number, draw: () => void, o: Partial<Card> = {}): Card => ({ mode: "lit", x, y, z, size, units: size * 100, ox: size * 50, oy: size * 50, draw, ...o });
const scaled = (k: number, fn: () => void, rot = 0) => () => { const g = ctx(); g.save(); g.rotate(rot); g.scale(k, k); fn(); g.restore(); };
const prop = (name: string, x: number, y: number, z: number, rot: number, s = 1, o: Partial<Card> = {}): Card => thing(x, y, z, 2.2 * s, scaled(0.55 * s, () => PROPS[name].draw(), rot), o);
const beast = (kind: Beast["kind"], x: number, z: number, s: number, st: number, o: Partial<Card> & { blink?: number; y?: number } = {}): Card => ({ mode: "lit", x, y: o.y ?? 0, z, size: 4.4 * s, units: 440, ox: 200, oy: 380, draw: () => drawBeast(ctx(), 1, { step: st, blink: o.blink ?? 0, kind }), ...(o.flip ? { flip: true } : {}) });
const bigMouth = (a: Actor, open: number): Card => { const m = mouthOf(a), r = a.p.lean * 0.6 + a.p.head; return thing(m[0], m[1], a.z - 0.02, 0.6, scaled(0.55, () => { ell(0, 0, 25, 25 * open + 3, "#5a1420", 5); if (open > 0.4) { shape([[-17, -19 * open], [17, -19 * open], [13, -10 * open], [-13, -10 * open]], "#fff", { sm: false, w: 3, sh: 0 }); ell(1, 14 * open, 12, 6 * open, "#e4596a"); } }, r), { mode: "hard" }); };
/** the ox on its way in: its far part is as big as ever, the part near the mouth is squeezed to fit */
const oxCard = (a: Actor, k: number): Card => {
  const m = mouthOf(a);
  return thing(m[0], m[1], a.z - 0.04, 5, () => {
    const g = ctx(), o = 88 - k * 234; g.save(); g.rotate(OUT);
    for (let i = 0; i < 38; i++) { const x = i * 2, wide = i === 37 ? 400 : 2.5, q = L(0.26, 1, smooth((x + 1) / 74)); g.save(); g.beginPath(); g.rect(x, -140, wide, 280); g.clip(); g.translate(o, 0); g.scale(0.8, 0.8 * q); PROPS.ox.draw(); g.restore(); }
    g.restore();
  });
};
const eyesFire = (a: Actor, t: number, k = 1): Card[] => { // two small fires where her eyes are
  const h = headOf(a), r = a.p.lean * 0.6 + a.p.head;
  return [thing(h[0], h[1], a.z - 0.05, 1.7, () => { const g = ctx(); g.save(); g.scale(0.55, 0.55); g.rotate(r); for (const x of [-11, 23]) { g.save(); g.translate(x, -4); g.rotate(-r); for (const [q0, c] of [[1, "#ff6a1e"], [0.66, "#ffb53a"], [0.34, "#fff3b0"]] as [number, string][]) { const q = q0 * k * (1 + 0.12 * Math.sin(t * 21 + x)), n = (j: number) => 3.5 * Math.sin(t * (15 + 4 * j) + j + x); shape([[-11 * q, 6 * q], [-13 * q, -6 * q], [-7 * q + n(1), -24 * q], [-2 * q, -14 * q], [n(2), -44 * q], [5 * q, -15 * q], [9 * q + n(3), -27 * q], [13 * q, -6 * q], [10 * q, 7 * q]], c, { w: q0 === 1 ? 4 : 0, sh: 0 }); } g.restore(); } g.restore(); }, { mode: "hard" }),
    thing(h[0], h[1], a.z - 0.06, 2.4, () => glow(0, 0, 116, "255,120,40", 0.42 * k * (0.9 + 0.1 * Math.sin(t * 17))), { mode: "add", max: 256 })];
};
const heartDraw = (c: string) => shape([[0, 34], [-38, -2], [-34, -32], [-12, -34], [0, -16], [12, -34], [34, -32], [38, -2]], c, { w: 5 });
const hearts = (t: number, at: number, x: number, y: number, z: number, n = 5): Card[] => Array.from({ length: n }, (_, i) => { const u = ((t - at) * 0.55 + i / n) % 1; return { i, u }; }).filter(({ i, u }) => t - at > 0 && (t - at) * 0.55 >= u * 1 - 0.001 + (i > 9 ? 1 : 0)).map(({ i, u }) => thing(x + (rnd(i, 3) - 0.5) * 1.5 + 0.1 * Math.sin(u * 9 + i), y + 1.15 * u, z, 0.7, scaled(0.42 * Math.sin(Math.PI * Math.min(1, u * 1.15 + 0.1)) + 0.02, () => heartDraw(i % 2 ? "#ff5d7e" : "#ff8aa2")), { mode: "hard" }));
const feather = (i: number) => { shape([[-4, 26], [-11, 4], [-7, -22], [0, -34], [8, -20], [10, 6], [3, 26]], i % 2 ? "#a77c55" : "#e9d3ac", { w: 4, sh: 0.15 }); line([[0, 34], [0, -20]], INK, 2.5, false); };
const coatDraw = () => { const g = ctx(); g.save(); g.translate(0, 0); BIBLE.freyja.look.cape!(pose({})); g.restore(); };
const beads = (t: number, at: number, x: number, y: number): Card[] => Array.from({ length: 16 }, (_, i) => { const u = t - at; if (u < 0) return null; const vx = -2.6 + 4.6 * rnd(i, 1), vy = 1.4 + 2.6 * rnd(i, 2), h = y + vy * u - 4.5 * u * u, t0 = (vy + Math.sqrt(vy * vy + 18 * (y - 0.08))) / 9, b = u > t0 ? 0.22 * Math.abs(Math.sin((u - t0) * 9)) * Math.exp(-(u - t0) * 3.2) : 0; return thing(x + vx * Math.min(u, t0 + 0.35), u > t0 ? 0.08 + b : h, -0.2 - 0.02 * i, 0.4, i % 3 ? () => ell(0, 0, 6, 6, "#ffcf45", 3) : () => ell(0, 0, 6.5, 8.5, "#ff8a2a", 3)); }).filter((c): c is Card => !!c);
const wagon = (t: number): Card => thing(wx(t) - 0.95, 0.75, 0.1, 3, () => {
  const j = -100 * jolt(t), g = ctx(), wheel = (x: number) => { g.save(); g.translate(x, 40); g.rotate((wx(t) / 0.36) % 6.283); ell(0, 0, 35, 35, "#6d452a", 6); ell(0, 0, 25, 25, "#c99a66", 4); for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; line([[0, 0], [28 * Math.cos(a), 28 * Math.sin(a)]], "#6d452a", 7, false); } dot(0, 0, 8, "#ffcf45", 4); g.restore(); };
  line([[70, 10 + j], [150, 4]], INK, 13, false); line([[70, 10 + j], [150, 4]], "#8d5a34", 6, false);
  shape([[-92, -38 + j], [84, -38 + j], [96, -56 + j], [104, -48 + j], [78, 22 + j], [-78, 22 + j], [-104, -52 + j], [-98, -60 + j]], "#a5683a", { sm: false, w: 6 }); line([[-90, -22 + j], [84, -22 + j]], "#ffcf45", 6, false); for (const x of [-56, -14, 28, 62]) { ell(x, 0 + j, 10, 10, x % 4 ? "#c8443a" : "#3d6fae", 4); }
  wheel(-48); wheel(48);
});
const snackDraw = (i: number) => (i % 3 === 0 ? () => { shape([[-11, 6], [-9, -6], [0, -11], [9, -6], [11, 6]], "#e7a24a", { w: 3.5 }); dot(0, -10, 3.5, "#e2475a", 2); } : i % 3 === 1 ? () => { ell(0, 0, 10, 10, "#c98a4a", 3.5); dot(0, 0, 3.5, "#5a3a26"); } : () => ell(0, 0, 8, 8, "#e2475a", 3.5));
const bundle = (u: number) => { const k = 1 - u; shape([[-40 - 8 * u, 24], [-36, -10 * k], [-18, -34 * k], [6, -40 * k], [28, -30 * k], [38, -6 * k], [42 + 10 * u, 24], [14, 18], [-12, 26]], "#c93a4e", { w: 5 }); line([[-20, -24 * k], [-26, 16]], "#8e2438", 3.5); line([[10, -32 * k], [14, 12]], "#8e2438", 3.5); line([[-38, 18], [-12, 20], [14, 12], [40, 18]], "#ffcf45", 4); };
const crownDraw = () => { shape([[-48, 20], [-56, -24], [-30, -4], [-16, -38], [2, -8], [20, -38], [34, -4], [60, -24], [52, 20]], "#ffcf45", { sm: false, w: 5 }); for (const x of [-26, 2, 30]) dot(x, 8, 6, x === 2 ? "#4aa3e0" : "#e2475a", 3); };
/** a long scroll: no letters, only small pictures and rows of strokes */
const scroll = (t: number, k: number): (() => void) => () => {
  const h = 40 + 150 * k, w = 40, sway = 5 * Math.sin(t * 5); shape([[-w, -30], [w, -30], [w + sway * 0.4, h * 0.5], [w + sway, h], [-w + sway, h], [-w + sway * 0.4, h * 0.5]], "#f6ead0", { sm: false, w: 5, sh: 0.12 }); line([[-w - 9, -30], [w + 9, -30]], INK, 17, false); line([[-w - 9, -30], [w + 9, -30]], "#8d5a34", 9, false);
  const g = ctx(); g.save(); g.beginPath(); g.rect(-w, -20, 2 * w + 10, h + 12); g.clip(); g.translate(0, 8); g.scale(0.32, 0.32); shape([[-40, 20], [-56, 60], [0, 66], [56, 60], [40, 20], [30, -30], [-30, -30]], "#fffdf6", { w: 9 }); dot(0, -20, 26, "#f2b98d", 8); shape([[-24, -10], [0, 34], [24, -10], [0, 0]], "#d9481c", { w: 8 }); g.restore();
  for (let i = 0; i < 7; i++) { const y = 50 + i * 18; if (y > h - 8) break; for (let j = 0; j < 4; j++) { const x = -29 + j * 17 + (sway * y) / h; line([[x, y], [x + 5, y - 3 + 4 * rnd(i, j)], [x + 11 - 4 * rnd(j, i), y]], "#8a6a4a", 3); } }
};
const redGlow = (x: number, y: number, z: number, r: number, a: number, rgb = "190,225,255"): Card => thing(x, y, z, r * 2, () => glow(0, 0, r * 98, rgb, a), { mode: "add", max: 256 });

export const thingsAt = (t0: number): Card[] => {
  const o: Card[] = [], t = t0;
  if (thumbOn) return THUMB.things();
  const eater = (a: Actor) => { const ox = t >= OXT || t < ate; if (wide(t)) o.push(bigMouth(a, ox ? 0.85 + 0.15 * Math.sin(t * 10.8) : 0.55 + 0.45 * Math.sin(t * 26))); if (ox && oxIn(t) < 0.995) o.push(oxCard(a, oxIn(t))); };
  if (t >= OXT) { eater(brideEats(t)); return o; }
  if (t < cutCoat) {
    if (t < wake) { const s = 4 * Math.sin(t * 3), u = (t * 0.7) % 1; o.push(thing(B - 0.15, 0.85, 0.5, 3.4, () => { shape([[-74, 24], [-80, -14 - s], [-30, -34 - s], [40, -32 - s], [118, -20], [136, 0], [138, 24]], "#c8443a", { w: 6 }); line([[-70, 0 - s], [20, -14 - s], [132, 4]], "#e3b144", 6); })); const m = 0.1 + 0.3 * Math.sin(Math.PI * u); const h = headOf(wakeAt(t)[0]); o.push(thing(h[0] + 0.32 + 0.5 * m, h[1] + 0.3 + 0.5 * m, 0.4, 1, () => { ell(0, 0, 60 * m, 60 * m, "rgba(210,235,255,.75)", 4); ell(-20 * m, -20 * m, 9 * m, 14 * m, "#fff"); }, { mode: "soft" })); }
    else { const fall = smooth(between(t, wake, wake + 0.3)); o.push(thing(B - 0.1, 0.72, 0.4, 3.4, () => { shape([[-128, 30], [-126, -8], [-60, -20 - 8 * fall], [30, -26 - 6 * fall], [110, -14], [134, 6], [136, 30]], "#c8443a", { w: 6 }); line([[-120, 6], [20, -8], [130, 10]], "#e3b144", 6); })); }
    if (t > gone - 0.4) o.push(thing(STAND_AT[0], STAND_AT[1] + 0.36, 0.7, 1.2, () => { const g = ctx(); g.save(); g.setLineDash([9, 8]); g.lineWidth = 5; g.strokeStyle = "rgba(255,255,255,.95)"; g.strokeRect(-26, -34, 52, 28); g.strokeRect(-5, -6, 10, 34); g.restore(); }, { mode: "hard" }));
  }
  if (t > coat - 0.02 && t < wear) { const u = between(t, coat, wear); o.push(thing(L(V + 0.55, V - 0.76, smooth(u)), 1.0 + 0.9 * Math.sin(Math.PI * u) + 0.05, L(0.0, 0.05, u), 2.6, scaled(0.55, coatDraw, -0.5 * Math.sin(Math.PI * u) - 6.283 * smooth(u) * 0))); }
  if (t > wear - 0.1 && t < cutFly) for (let i = 0; i < 8; i++) { const u = t - wear + 0.1; o.push(thing(V - 0.78 + (rnd(i) - 0.5) * 2.2 * Math.min(1, u * 3), 1.9 + rnd(i, 2) * 0.7 - 0.75 * u + 0.06 * Math.sin(t * 5 + i), -0.2, 0.7, scaled(0.4, () => feather(i)), { rot: Math.sin(t * 3 + i) })); }
  if (t >= cutFly && t < cutLand) for (let i = 0; i < 9; i++) { const a = cutFly + i * 0.28, u = t - a; if (u > 0) o.push(thing(fx(a) - 0.5 + 0.2 * Math.sin(u * 4 + i), fy(a) + 0.4 - 0.9 * u, 0.15, 0.8, scaled(0.45, () => feather(i)), { rot: u * 2 + i })); }
  if (t >= cutLand && t < cutFrey && !(t >= cutDeep && t < cutWish)) {
    o.push(beast("horse", HX, HZ, HS, 0.02 * Math.sin(t * 2), { blink: (t % 2.3) < 0.14 ? 1 : 0 }));
    for (let i = 0; i < (t > T("horse's hair") ? 3 : 2); i++) o.push(thing(HX + 0.6 + i * 0.22, 1.86 + i * 0.26, HZ - 0.03, 0.5, () => { for (const m of [-1, 1]) shape([[0, 0], [m * 14, -9], [m * 14, 9]], "#e2475a", { sm: false, w: 3.5, sh: 0 }); dot(0, 0, 4, "#ffcf45", 2.5); }));
    if (t > wish) { const u = smooth(between(t, wish, wish + 0.35)); o.push(thing(M - 0.78, 3.62 + 0.05 * Math.sin(t * 3), 0.1, 2.4, scaled(u, () => { const g = ctx(); g.save(); g.scale(2.5, 2.3); heartDraw("#ffc2d0"); g.restore(); g.save(); g.translate(0, 58); g.scale(0.42, 0.42); drawWho(BIBLE.freyja.look, PROPS, pose({ lean: 0.05 * Math.sin(t * 4), hands: [[-54, -10], [56, -60]], mood: "grin" })); g.restore(); }), { mode: "hard" })); for (const [x, y, r] of [[-0.3, 2.72, 8], [-0.16, 2.6, 5]]) o.push(thing(M + x - 0.1, y + 0.2, 0.1, 0.4, () => ell(0, 0, r * u, r * u, "#ffc2d0", 3.5), { mode: "hard" })); }
  }
  if (t >= cutDeep && t < cutWish) { o.push(redGlow(D, DEEP.y + 0.1, 2.75, 1.7, 0.55 + 0.1 * Math.sin(t * 6)), prop("mjolnir", D + 0.05, DEEP.y - 0.25, 2.6, 0.35 + 0.02 * Math.sin(t * 5), 1.7)); for (let i = 0; i < 2; i++) { const y = DEEP.top - 5.2 - i * 9, w = t * 6 + i; o.push(thing(D + (i ? -1.0 : 1.0), y, 2.7, 1.6, () => { const q: P2[] = []; for (let k = 0; k <= 8; k++) q.push([-44 + k * 11, 9 * Math.sin(k * 0.9 + w)]); line(q, INK, 21); line(q, "#f08aa8", 12); const e = q[8]; dot(e[0], e[1] - 4, 7, "#fff", 3); dot(e[0] + 2, e[1] - 4, 3, INK); }, { mode: "hard" })); } }
  if (t > burst && t < cutHeim) o.push(...beads(t, burst, V + 0.66, 1.25));
  if (t >= cutDress && t < reveal + 0.25) {
    o.push(thing(Y - 0.02, curtainY(t), 0.1, 2.6, () => { const s = 5 * Math.sin(t * 17), k = t > veilIn ? 1 : 0.4; shape([[-88, -58], [-40, -54 + s * k], [10, -58 - s * k], [50, -54], [88, -58], [84 + s * k, 0], [90, 56], [40, 50 + s], [0, 58], [-44, 50 - s], [-90, 56], [-84 - s * k, 0]], "#3d6fae", { sm: false, w: 6 }); for (const x of [-50, -8, 40]) line([[x, -50], [x + s * k, 0], [x - 4, 46]], "#2b5284", 5); line([[-86, 44], [86, 44]], "#ffcf45", 7, false); }));
    const toss = (at: number, from: P2, draw: () => void, k: number) => { const u = between(t, at - 0.15, at + 0.4); if (u > 0 && u < 1) o.push(thing(L(from[0], Y - 0.02, u), L(from[1], 1.0, u) + 1.25 * Math.sin(Math.PI * u), u < 0.75 ? 0.05 : 0.2, 2.2, scaled(k, draw), { rot: 5 * u })); };
    toss(veilIn, [Y - 1.7, 1.4], () => { shape([[-40, -50], [0, -62], [40, -50], [60, 40], [20, 30], [0, 48], [-24, 30], [-58, 42]], "#fffdf6", { w: 6 }); shape([[-34, -44], [0, -66], [34, -44], [0, -34]], "#c93a4e", { w: 5 }); }, 0.62);
    toss(neckIn, [Y + 1.7, 1.4], () => { const q: P2[] = Array.from({ length: 13 }, (_, i): P2 => { const a = 0.35 + (i / 12) * 5.6; return [46 * Math.sin(a), 40 * Math.cos(a)]; }); line(q, INK, 24); line(q, "#ffcf45", 14); for (const i of [0, 2, 10, 12]) ell(q[i][0], q[i][1] + 14, 11, 14, "#ff8a2a", 4.5); }, 0.62);
    toss(dressIn + 0.1, [Y - 1.7, 1.2], () => { shape([[-30, -70], [30, -70], [58, -40], [44, -22], [32, -34], [60, 70], [-60, 70], [-32, -34], [-44, -22], [-58, -40]], "#fbf6ea", { sm: false, w: 6 }); shape([[-14, -70], [14, -70], [22, 62], [-22, 62]], "#c93a4e", { sm: false, w: 5 }); }, 0.7);
  }
  if (t >= cutRoad && t < cutGold) { o.push(beast("goat2", wx(t) + 1.42, 0.35, 0.6, t * 2.6 + 0.4), beast("goat", wx(t) + 1.0, 0.0, 0.62, t * 2.6), wagon(t)); }
  if (t >= cutGold && t < cutMeet) {
    if (t > jewels && t < cows + 0.4) for (let i = 0; i < 14; i++) { const a = jewels + 0.03 * i, u = t - a; if (u > 0 && u < 1.3) o.push(thing(J + (rnd(i, 1) - 0.5) * (1.2 + 2 * u), 2.0 + (2.6 + rnd(i, 2)) * u - 4 * u * u, 0.1, 0.5, () => { const c = ["#e2475a", "#4aa3e0", "#ffcf45", "#5fc27a"][i % 4]; shape([[-12, -5], [-6, -13], [6, -13], [12, -5], [0, 13]], c, { sm: false, w: 3.5 }); line([[-5, -7], [3, -9]], "#fff", 2.5, false); }, { rot: u * 5 + i })); }
    for (let i = 0; i < 3; i++) { const x = J + 4.6 + i * 2.1 - 2.55 * Math.max(0, t - cows + 0.1); if (t > cows - 0.3 && Math.abs(x - J) < 6) o.push(beast("goldcow", x, i % 2 ? 0.25 : -0.15, 0.72, -(t * 1.5) + i * 0.3, { flip: true, blink: i === 1 && t % 1.4 < 0.2 ? 1 : 0 })); }
  }
  if (t > meet + 0.15 && t < cutDine) o.push(...hearts(t, meet + 0.15, K + 7.9, 2.6, -0.1));
  if (t >= cutDine && t < cutStare) {
    const b = brideEats(t), m = mouthOf(b); eater(b);
    const plate = (x: number, y: number, r: number) => o.push(thing(x, y, 0.0, 1.2, scaled(1, () => { ell(0, 0, 34, 8, "#c7d0da", 4.5); ell(0, -2, 24, 4, "#8f9aa6"); }, r), { order: 1 }));
    for (let i = 0; i < 8; i++) { const a = salmon + 0.13 * i, u = between(t, a, a + 0.36), p0: P2 = [F + 0.45 - 0.05 * (i % 4), 0.98 + 0.05 * Math.floor(i / 3)]; if (t > ate + 0.1 && u < 1) o.push(prop("salmon", L(p0[0], m[0] + 0.02, u), L(p0[1], m[1], u) + 1.15 * Math.sin(Math.PI * u) * (u > 0 ? 1 : 0), 0.02 - 0.01 * i, u > 0 ? L(-0.4, -3.4, u) : -1.5 + 0.1 * i, 0.72 * (u > 0.8 ? 1.5 - 0.6 * u / 0.8 * 1 : 1))); }
    if (t > snacks - 0.9) { const l = dineAt(t).find((a) => a.who === "lokiMaid")!, h = handOf(l, 1); plate(h[0] + 0.05, h[1] + 0.08, 0.1 * smooth(between(t, snacks, snacks + 0.3))); for (let i = 0; i < 14; i++) { const a = snacks + 0.06 * i, u = between(t, a, a + 0.3), q: P2 = [h[0] + 0.05 + 0.1 * ((i % 5) - 2), h[1] + 0.16 + 0.09 * Math.floor(i / 5)]; if (u < 1) o.push(thing(L(q[0], m[0], u), L(q[1], m[1], u) + 0.5 * Math.sin(Math.PI * u), -0.03, 0.4, snackDraw(i), { rot: u * 6 })); } }
    if (t > mead - 0.3) for (let i = 0; i < 3; i++) { // three barrels: lifted, emptied, thrown over the shoulder
      const a = mead + 0.1 + 0.66 * i, home: P2 = [F + 0.1 + 0.4 * i, 1.0], c: P2 = [m[0] + 0.42 * Math.cos(OUT) + 0.05, m[1] - 0.42 * Math.sin(OUT) + 0.1], end: P2 = [F - 1.5 + 0.42 * i, i === 1 ? 1.15 : 0.98];
      if (t < a - 0.12) o.push(prop("barrel", home[0], home[1], 0.12 - 0.02 * i, 0, 0.68)); else if (t < a + 0.55) { const u = smooth(between(t, a - 0.12, a + 0.08)); o.push(prop("barrel", L(home[0], c[0], u), L(home[1], c[1], u) + 0.03 * Math.sin(t * 40), b.z - 0.05, L(0, -2.5, u), 0.68)); }
      else { const u = between(t, a + 0.55, a + 1.05); o.push(prop("barrel", L(c[0], end[0], u), L(c[1], end[1], u) + 0.7 * Math.sin(Math.PI * u), L(b.z - 0.05, 0.05 - 0.03 * i, u), L(-2.5, -7.85, u), 0.68)); }
    }
  }
  if (t >= cutStare && t < cutPeek) for (let i = 0; i < 3; i++) o.push(prop("barrel", F - 1.5 + 0.42 * i, i === 1 ? 1.15 : 0.98, 0.05 - 0.03 * i, -7.85, 0.68));
  if (t > cutLove + 0.2 && t < eyes) o.push(...hearts(t, cutLove + 0.2, GR - 0.1, 2.5, 0.2));
  if (t >= eyes && t < cutPeek) o.push(...eyesFire(veilAt(t).find((a) => a.who === "thorBrideUp")!, t, smooth(between(t, eyes, eyes + 0.12))));
  if (t >= cutEyes && t < cutBelieve) { const b = eyesAt(t).find((a) => a.who.startsWith("thorBride"))!; if (b.who === "thorBrideUp") o.push(...eyesFire(b, t, 1.05)); else if (t < drop + 1.6) for (let i = 0; i < 3; i++) { const u = (t * 0.8 + i / 3) % 1, h = headOf(b); o.push(thing(h[0] - 0.1 + 0.12 * i, h[1] + 0.2 + 0.7 * u, 0.2, 0.8, () => ell(0, 0, 9 + 14 * u, 8 + 11 * u, `rgba(120,110,120,${0.6 * (1 - u)})`), { mode: "soft", max: 128 })); } }
  if (t > cutPeek - 0.01 && t < cutEyes) o.push(prop("barrel", PX - 1.1, 0.38, 0.0, 1.5, 0.7), prop("barrel", PX + 0.95, 0.42, 0.5, 0.2, 0.75));
  if (t > cutBelieve + 0.6 && t < cutBench) o.push(...hearts(t, cutBelieve + 0.6, PX - 0.1, 2.6, -0.1));
  if (t >= cutBench && t < rise) {
    const x = bearerX(t), given = smooth(between(t, lap - 0.3, lap)), off = smooth(between(t, slide, slide + 0.55)), px = L(x - 0.72, LAP[0], given), py = L(1.05, LAP[1] + 0.12, given);
    if (t > slide - 0.05) { const h = grip < t ? smooth(between(t, grip, smile)) : 0; o.push(redGlow(LAP[0] + 0.05, LAP[1] + 0.1, 0.3, 0.85, (0.3 + 0.18 * h) * off), prop("mjolnir", LAP[0] + 0.02, LAP[1] + 0.02, 0.35, 1.45, 1.05)); }
    if (t > carry - 0.7 && off < 1) o.push(thing(px + 0.75 * off, py - 0.65 * off * off, 0.08, 1.6, scaled(0.8, () => bundle(off * 0.7)), { rot: 0.7 * off }));
  }
  if (t > hit1 + 0.15 && t < cutHome) { const u = t - hit1 - 0.15, d = crown - hit1 - 0.15, q = between(u, 0, d), land0: P2 = [K + 0.02, 2.02], after = t - crown; if (after < 0) o.push(thing(L(K - 1.7, land0[0], q), 2.6 + 3.4 * Math.sin(Math.PI * q) - 0.58 * q, 0.0, 1.4, scaled(0.8, crownDraw), { rot: q * 12 })); else { const h = headOf(fightBride(t)); o.push(thing(h[0] - 0.02, h[1] + 0.5 + 0.08 * Math.abs(Math.sin(after * 9)) * Math.exp(-after * 4), 0.0, 1.2, scaled(0.62, crownDraw), { rot: 0.16 })); } }
  if (t >= cutPoem) { const od = poemAt(t).find((a) => a.who === "odin")!, a = handOf(od, 0), b = handOf(od, 1), k = smooth(between(t, cutPoem + 0.1, poem + 0.5)); o.push(thing((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.12, 0.3, 4.4, scaled(0.62, scroll(t, k)))); }
  return o;
};

// ---------------- effects ----------------
export const burstsAt = (t0: number): Burst[] => {
  const out: Burst[] = [], add = (kind: Burst["kind"], at: number, life: number, x: number, y: number, z: number, r: number, o: Partial<Burst> = {}) => { if (t0 >= at && t0 < at + life) out.push({ kind, x, y, z, r, t: (t0 - at) / life, seed: Math.round(at * 100), ...o }); };
  if (t0 >= OXT) return out;
  add("ring", wake, 0.35, B + 0.5, 1.5, 0.3, 1.2, { col: "255,240,200" }); add("dust", gone + 0.05, 0.5, STAND_AT[0], 1.05, 0.6, 0.35);
  add("sparks", wear, 0.45, V - 0.78, 1.3, -0.25, 1.5, { n: 18 }); add("ring", wear, 0.4, V - 0.78, 1.3, -0.2, 1.6, { col: "255,235,180" });
  add("dust", land, 0.6, LK, 0.05, -0.2, 1.1); add("ring", yes, 0.35, M + 0.1, 2.7, 0.3, 1.0, { col: "200,225,255" });
  for (let i = 0; i < 4; i++) add("dust", cutDeep + 0.1 + 0.35 * i, 0.4, D + 0.55, DEEP.top + 0.05, 2.6, 0.5); add("ring", deepAt - 0.1, 0.6, D, DEEP.y + 0.1, 2.5, 2.0, { col: "190,225,255" }); add("sparks", deepAt - 0.1, 0.6, D, DEEP.y + 0.1, 2.45, 1.7, { n: 16 });
  for (let i = 0; i < 5; i++) add("dust", snort + 0.06 * i, 0.55, V + 0.5 - 0.3 * i, 1.42 + 0.05 * Math.sin(i * 2), 0.3 + 0.02 * i, 0.26 + 0.06 * i, { n: 5 }); add("ring", snort, 0.5, V + 0.55, 1.45, -0.2, 2.8, { col: "255,255,255" }); add("hit", burst, 0.24, V + 0.66, 1.25, -0.3, 0.6); add("sparks", burst, 0.5, V + 0.66, 1.25, -0.32, 1.7, { n: 20 });
  if (t0 > snort + 0.5 && t0 < no) for (const x of [V - 0.72, V - 1.42]) out.push({ kind: "stars", x, y: 2.1, z: -0.2, r: 0.36, t: t0, seed: 4 });
  add("ring", idea + 0.05, 0.4, Y - 1.1, 2.2, -0.2, 0.9, { col: "255,235,180" }); add("sparks", idea + 0.05, 0.4, Y - 1.1, 2.2, -0.2, 1.0, { n: 12 });
  if (t0 > veilIn && t0 < reveal) for (let i = 0; i < 8; i++) add("dust", veilIn + 0.25 + i * 0.28, 0.36, Y + (i % 2 ? 0.55 : -0.55) + 0.3 * (rnd(i) - 0.5), 1.0 + 0.3 * rnd(i, 4), 0.0, 0.34, { n: 4 });
  add("sparks", reveal + 0.08, 0.6, Y, 1.2, -0.1, 2.2, { n: 26 }); add("ring", reveal + 0.08, 0.5, Y, 1.2, -0.1, 2.4, { col: "255,240,200" }); add("dust", reveal + 0.12, 0.6, Y, 0.05, -0.1, 1.5); add("dust", maidIn + 0.42, 0.4, Y + 0.7, 0.05, -0.1, 0.6);
  if (t0 >= cutRoad && t0 < cutGold) for (let i = 0; i < 40; i++) { const a = cutRoad + i * 0.09; if (a < cutGold) { add("dust", a, 0.5, wx(a) - 1.4, 0.05, 0.1, 0.7); if (i % 3 === 0) add("sparks", a, 0.35, wx(a) - 1.0, 0.12, -0.1, 0.7, { n: 8 }); } }
  add("sparks", jewels, 0.6, J, 2.2, 0, 1.8, { n: 24 }); 
  add("ring", burp, 0.5, BR + 0.35, 1.45, 0.1, 2.2, { col: "230,255,190" }); add("speed", burp, 0.35, BR + 0.7, 1.5, 0.1, 1.0); for (let i = 0; i < 3; i++) add("dust", mead + 1.15 + 0.66 * i, 0.45, F - 1.5 + 0.42 * i, 0.85, -0.05, 0.5);
  add("dust", cutMaid + 0.05, 0.4, LM, 0.85, 0.1, 0.6);
  add("ring", eyes, 0.45, BR + 0.05, 1.6, 0.2, 2.2, { col: "255,150,70" }); add("sparks", eyes, 0.5, BR + 0.05, 1.6, 0.2, 1.9, { n: 24 }); add("dust", leap, 0.5, GR, 0.9, 0.3, 1.2);
  add("hit", crash, 0.28, F + 7.4, 1.4, -0.1, 1.5); add("dust", crash, 0.6, F + 7.2, 0.05, 0.5, 1.3); add("stones", crash, 0.8, F + 7.2, 1.6, 0.6, 1.9, { n: 12 });
  add("dust", lap, 0.5, LAP[0], 0.4, 0.2, 0.7); add("ring", lap, 0.35, LAP[0], 0.7, 0.2, 1.1, { col: "255,220,170" }); add("ring", slide + 0.3, 0.6, LAP[0], 0.75, 0.25, 2.0, { col: "190,225,255" }); add("sparks", grip, 0.45, LAP[0], 0.72, 0.2, 1.2, { n: 14 });
  add("ring", rise, 0.5, K + 0.1, 1.5, 0, 3.2, { col: "170,205,255" }); add("sparks", rise, 0.5, K + 0.35, 2.2, -0.1, 2.2, { n: 26 });
  for (const [a, x, y] of [[hit1, K - 0.85, 1.35], [hit2, K + 0.85, 1.35], [hit3, K - 0.85, 1.35]]) { add("speed", a - 0.04, 0.26, x, y, -0.15, 1.2); add("hit", a, 0.24, x, y + 0.2, -0.2, 0.95); add("ring", a, 0.5, x, y, -0.2, 3.0, { col: "170,205,255" }); add("stones", a, 0.8, x, y - 0.4, -0.1, 1.9, { n: 10 }); add("dust", a, 0.6, x, 0.05, 0.9, 1.3); }
  add("sparks", crown, 0.4, K, 2.1, -0.1, 1.0, { n: 12 });
  add("ring", cutHome + 0.45, 0.45, Y + 0.3, 2.1, -0.1, 1.8, { col: "190,225,255" }); add("sparks", cutHome + 0.45, 0.45, Y + 0.3, 2.1, -0.1, 1.4, { n: 14 }); add("speed", caughtThem - 0.05, 0.25, Y, 1.3, -0.1, 1.0);
  return out;
};

// ---------------- light on the cast ----------------
export const cardLight = (a: { x?: number; flash?: number; dark?: boolean }, t: number): CardLight => {
  const name = lightAt(t), f = flashAt(t), x = a.x ?? 0;
  if (name === "day") return { amb: [1.04, 1.0, 0.95], rim: [1.3, 1.05, 0.6], rimDir: [0.7, 0.7], rimW: 9, flash: a.flash };
  if (name === "golden") return { amb: [1.02, 0.9, 0.82], rim: [2.1, 1.15, 0.45], rimDir: [0.6, 0.7], rimW: 12, flash: a.flash };
  if (name === "storm") return { amb: [0.84 + 0.7 * f, 0.9 + 0.7 * f, 1.08 + 0.7 * f], rim: [0.8 + f, 1.1 + f, 1.9 + f], rimDir: [-0.5, 0.8], rimW: 11, flash: a.flash };
  const n = Math.sin(t * 13) * 0.5 + Math.sin(t * 29) * 0.3; let q = FIRES[0]; for (const k of FIRES) if (Math.abs(k.x - x) < Math.abs(q.x - x)) q = k;
  return { amb: [1.0 + 0.4 * f, 0.87 + 0.5 * f, 0.8 + 0.7 * f], rim: [2.1, 1.05, 0.4], rimDir: [q.x > x ? 0.7 : -0.7, 0.6], rimW: 11, key: { at: [q.x, 2.6, 0], col: [0.5 + 0.07 * n, 0.26 + 0.03 * n, 0.07], r: 2.6 }, flash: a.flash };
};

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = { x: number; y: number; d: number; z?: number; px?: number; py?: number; fov?: number; roll?: number };
/** look at (x, y, z) from d metres; px, py move the lens sideways and up for a slanted view */
const S = (o: Shot): Cam => ({ look: [o.x, o.y, o.z ?? 0], pos: [o.x + (o.px ?? 0), Math.max(0.35, o.y + (o.py ?? 0)), (o.z ?? 0) - o.d], fov: o.fov ?? 42, roll: o.roll ?? 0 });
type CamKey = { t: number; d: number; s: (t: number) => Cam };
const mixCam = (a: Cam, b: Cam, u: number): Cam => ({ pos: a.pos.map((v, i) => L(v, b.pos[i], u)) as V3, look: a.look.map((v, i) => L(v, b.look[i], u)) as V3, fov: L(a.fov, b.fov, u), roll: L(a.roll, b.roll, u) });
const drift = (t: number, a: number, rate: number) => Math.exp(-rate * Math.max(0, t - a)); // every hold creeps in
const hold2 = (a: number, x: number, y: number, d: number, px: number, py: number, roll: number, rate = 0.06, z = 0) => (t: number) => S({ x, y, z, d: d * drift(t, a, rate), px, py, roll });
const cut = (t: number, x: number, y: number, d: number, px: number, py: number, roll: number, rate = 0.06, z = 0): CamKey => ({ t, d: 0, s: hold2(t, x, y, d, px, py, roll, rate, z) });
const go = (t: number, dur: number, x: number, y: number, d: number, px: number, py: number, roll: number, rate = 0.06, z = 0): CamKey => ({ t, d: dur, s: hold2(t + dur * 0.7, x, y, d, px, py, roll, rate, z) });
const deepY = (t: number) => L(DEEP.top + 1.2, DEEP.y + 0.15, glide(between(t, dive, deepAt)));
/** t = the move starts, d = its length; a key with d 0 is a cut */
const CAM: CamKey[] = [
  cut(0, B - 0.1, 1.25, 7.4, 1.2, 0.7, 0.03), go(wake - 0.15, 0.6, B + 1.0, 1.55, 6.9, -0.6, 0.1, -0.03), go(gone - 0.1, 0.4, B + 1.15, 1.6, 6.2, 0.4, -0.1, 0.04, 0.09),
  cut(cutCoat, V, 1.4, 7.0, -0.9, 0.1, 0.03), go(coat - 0.2, 0.8, V - 0.05, 1.45, 6.5, 0.6, -0.1, -0.03),
  { t: cutFly, d: 0, s: (t) => S({ x: fx(t) + 0.3, y: fy(t) + 0.65, d: 6.4, px: 0.9, py: -0.5, roll: -0.05 }) },
  cut(cutLand, M - 1.75, 1.8, 8.4, -1.0, -0.5, -0.04), go(king - 0.3, 1.3, M + 0.62, 1.85, 8.9, 0.9, -0.3, 0.03, 0.04), go(ask - 0.45, 0.8, M - 0.62, 1.75, 8.3, -0.7, -0.2, -0.03, 0.04), go(yes - 0.15, 0.5, M + 0.25, 2.25, 6.2, 0.5, -0.3, 0.03),
  { t: cutDeep, d: 0, s: (t) => S({ x: D + 0.1, y: deepY(t) + 0.2, z: 3, d: L(8.2, 5.8, smooth(between(t, deepAt - 0.6, deepAt + 0.8))), px: 0.5, py: 0.1, roll: 0.03 * Math.sin((t - dive) * 2) }) },
  cut(cutWish, M - 0.65, 2.15, 9.0, 0.8, -0.4, 0.03), go(wish - 0.1, 0.7, M - 0.62, 2.35, 8.7, -0.6, -0.4, -0.03),
  cut(cutFrey, V - 0.2, 1.4, 7.6, 1.0, 0, 0.03), go(swell, 0.8, V + 0.32, 1.45, 6.6, -0.5, -0.1, -0.03, 0.1), go(snort - 0.02, 0.18, V - 0.2, 1.4, 7.8, 0.5, -0.1, 0.05), go(burst - 0.15, 0.4, V + 0.15, 1.35, 7.0, -0.4, 0, -0.03), go(no - 0.5, 0.7, V - 0.25, 1.35, 7.4, 0.7, 0, 0.03),
  cut(cutHeim, Y - 0.05, 1.5, 7.2, -0.9, -0.2, 0.03), go(idea - 0.4, 0.6, Y - 0.12, 1.55, 6.9, 0.5, -0.2, -0.03), go(send, 0.7, Y, 1.5, 7.2, -0.6, -0.1, 0.03), go(notF + 0.25, 0.5, Y + 0.42, 1.45, 5.8, 0.4, -0.1, -0.04, 0.08), go(laugh + 0.1, 0.7, Y + 0.12, 1.55, 7.4, -0.6, -0.1, 0.03),
  cut(cutReason, Y + 0.05, 1.4, 6.2, 0.9, 0, -0.03, 0.08), cut(cutHouse, B + 0.45, 1.55, 8.4, -0.9, 0.2, 0.04, 0.05), go(T("in our house"), 0.7, B + 0.4, 1.6, 7.8, 0.5, 0.1, -0.03, 0.08),
  cut(cutDress, Y, 1.45, 7.4, -1.0, 0.1, 0.03), go(neckIn, 0.7, Y, 1.5, 7.0, 0.6, -0.1, -0.03), go(reveal - 0.05, 0.35, Y, 1.25, 6.6, -0.3, -0.4, 0.04, 0.07), go(reveal + 1.0, 0.8, Y - 0.05, 1.3, 5.6, 0.4, -0.1, -0.02), go(maidIn - 0.2, 0.6, Y + 0.08, 1.35, 6.9, -0.5, 0, 0.03),
  { t: cutRoad, d: 0, s: (t) => S({ x: wx(t) + 0.45, y: 1.6, d: 11.8 * drift(t, cutRoad, 0.05), px: 1.0, py: -0.5, roll: -0.05 }) },
  cut(cutGold, J, 1.75, 8.6, -1.0, 0, 0.03, 0.05), go(cows - 0.1, 0.8, J + 0.2, 1.65, 9.0, 0.7, -0.1, -0.03, 0.04), cut(cutMeet, K + 7.0, 1.65, 9.0, -0.9, -0.1, 0.03, 0.05), go(meet, 0.7, K + 7.12, 1.7, 8.6, 0.6, -0.2, -0.03),
  cut(cutDine, F - 0.3, 1.95, 8.4, 0.9, 0, 0.03, 0.04), go(ate - 0.1, 0.6, F - 0.3, 1.75, 8.1, -0.6, 0, -0.03, 0.04), go(snacks - 0.4, 0.7, F - 0.3, 1.7, 7.7, 0.5, 0, 0.03, 0.04), go(mead - 0.2, 0.7, F - 0.3, 1.85, 8.3, -0.6, 0, -0.03, 0.04), go(burp - 0.1, 0.3, F - 0.25, 1.7, 8.0, 0.3, 0, 0.04),
  cut(cutStare, F + 0.3, 1.95, 6.9, -0.8, -0.1, 0.03, 0.05), cut(cutMaid, F + 0.12, 1.65, 7.6, 0.9, 0, -0.03, 0.03), go(ate8 - 0.3, 0.9, F + 0.05, 1.65, 6.9, -0.5, 0, 0.03, 0.04),
  cut(cutLove, F + 0.35, 1.95, 7.2, -0.9, -0.1, 0.03, 0.05), go(lean, 0.9, F - 0.05, 1.8, 6.2, 0.4, -0.1, -0.03, 0.05), go(eyes - 0.1, 0.25, F - 0.2, 1.75, 5.7, -0.2, -0.1, 0.05, 0.08),
  { t: leap - 0.02, d: 0.25, s: (t) => S({ x: Math.max(F + 0.3, flightX(t) - 0.5), y: 1.8, d: 8.0, px: -0.8, py: -0.2, roll: -0.04 }) },
  cut(cutPeek, PX - 0.1, 1.5, 6.6, 0.8, -0.1, 0.05, 0.1), cut(cutEyes, F - 0.52, 1.6, 4.1, -0.4, 0, -0.04, 0.12), go(drop - 0.2, 0.6, F - 0.28, 1.5, 5.6, 0.5, 0, 0.03), go(slept + 0.6, 0.9, F - 0.26, 1.48, 5.3, -0.4, 0, -0.03),
  cut(cutBelieve, PX - 0.1, 1.95, 6.9, -0.7, -0.2, 0.03, 0.09),
  cut(cutBench, K - 0.25, 1.65, 8.4, 0.9, 0.1, 0.03, 0.04), go(sentFor - 0.1, 0.7, K - 0.5, 1.85, 8.2, -0.6, -0.1, -0.03, 0.04), go(carry - 0.25, 0.8, K + 1.9, 1.5, 7.8, 0.7, -0.1, 0.03, 0.03), go(lap - 1.0, 0.95, K + 0.35, 1.45, 8.2, -0.5, 0, -0.03, 0.04), go(slide - 0.35, 0.7, K + 0.12, 1.1, 4.9, 0.3, 0.4, 0.03, 0.08), go(grip + 0.15, 0.9, K + 0.04, 1.25, 3.9, -0.3, 0, -0.03, 0.1),
  { t: rise - 0.04, d: 0.25, s: hold2(rise, K - 0.1, 1.65, 7.4, 0.5, -0.7, 0.05, 0.05) }, go(hit1 - 0.35, 0.3, K - 0.75, 1.6, 7.8, -0.6, -0.4, -0.04), go(hit2 - 0.4, 0.4, K + 0.7, 1.7, 7.8, 0.6, -0.5, 0.05), go(hit3 - 0.4, 0.4, K - 0.7, 1.6, 7.8, -0.5, -0.4, -0.05), go(crown - 0.45, 0.5, K + 0.12, 1.55, 6.0, 0.3, -0.3, 0.03, 0.1),
  cut(cutHome, Y, 1.7, 6.9, -0.8, -0.6, 0.03), go(worry, 0.9, Y, 1.4, 6.8, 0.6, 0, -0.03, 0.04), go(caughtThem - 0.1, 0.3, Y, 1.45, 6.4, -0.3, 0, 0.05),
  cut(cutPoem, Y + 0.08, 1.45, 8.8, 0.9, 0, 0.03, 0.04), go(poem + 0.6, 1.2, Y + 0.08, 1.45, 8.5, -0.4, 0, -0.02, 0.04),
];
const KICK: [number, number][] = [[wake, 0.4], [gone + 0.55, 0.5], [wear, 0.3], [land, 0.5], [deepAt, 0.6], [snort, 1.4], [burst, 0.9], [idea, 0.3], [reveal, 0.6], [maidIn + 0.42, 0.3], [ate, 0.5], [burp, 1.0], [eyes, 0.9], [crash, 1.5], [lap, 0.7], [grip, 0.3], [rise, 1.3], [hit1, 1.6], [hit2, 1.4], [hit3, 1.6], [crown, 0.3], [cutHome + 0.45, 0.5], [caughtThem, 0.4]];

let thumbOn = false;
export const setThumb = (on: boolean) => { thumbOn = on; };
const thumbBride = () => A(1, "thorBrideUp", K + 0.05, pose({ lean: 0.04, crouch: 8, head: 0.04, feet: [[-44, 0], [42, 0]], hands: [[-74, -20], [66, -92]], hold: [null, MJ(0.28, 1.5)], mood: "angry" }), { z: -0.2, still: 0 });
/** The thumbnail: the bride with the hammer, and a groom who has not noticed anything */
export const THUMB = {
  t: cutBench + 1,
  cast: (): Actor[] => [A(1, "thrym", K - 0.98, pose({ lean: 0.2, crouch: 44, head: 0.04, hands: [[-6, -28], [30, -32]], front: 2, mood: "grin", blink: 1 }), { z: 0.7, still: 0 }), thumbBride()],
  things: (): Card[] => [...[[K - 1.5, 2.95, 0.62], [K - 0.12, 2.75, 0.5]].map(([x, y, k]) => thing(x, y, 0.1, 0.9, scaled(k, () => heartDraw("#ff5d7e")), { mode: "hard" })), redGlow(K + 0.5, 1.75, -0.1, 1.0, 0.5), ...eyesFire(thumbBride(), 1.3, 1.1)],
  cam: S({ x: K - 0.2, y: 2.42, d: 5.2, px: 0.3, py: -0.4, roll: 0.03, fov: 46 }),
};

/** The opening: the bride swallows a whole ox. It runs on its own clock, so it can last as long as its line. */
export const OPENING = {
  from: cutDine, len: back, back,
  cam: (u: number): Cam => S({ x: F - 0.28, y: 2.0, d: 7.3 - 0.3 * u, px: -0.9 + 0.55 * u, py: -0.1, roll: -0.04 + 0.02 * u }),
};
let openOn = false, openAt: number | null = null;
export const setOpening = (on: boolean) => { openOn = on; };
/** the story second shown at second `t` of the video; call it once per frame, before anything is drawn */
export const storyTime = (t: number) => { openAt = openOn && t < OPENING.len - 1e-6 ? t : null; return openAt !== null ? OXT + openAt : t; };

/** the lens always travels slowly on an arc around the figures, so the background slides behind them; -1..1, turning softly every 4 s */
const arc = (t: number) => Math.asin(0.96 * Math.sin((t - 2.2) * (Math.PI / 4))) / Math.asin(0.96);
export const camAt = (t: number): Cam => {
  if (thumbOn) return THUMB.cam;
  let c = CAM[0].s(t);
  for (let i = 1; i < CAM.length; i++) { const k = CAM[i]; if (t < k.t) break; c = k.d ? mixCam(c, k.s(t), glide((t - k.t) / k.d)) : k.s(t); }
  if (openAt !== null) c = OPENING.cam(openAt);
  else c = { ...c, pos: [c.pos[0] + 0.27 * Math.abs(c.look[2] - c.pos[2]) * arc(t), c.pos[1], c.pos[2]] };
  let a = 0;
  for (const [at, g] of KICK) { const n = Math.floor((t - at) * FPS + 1e-6); if (n >= 0 && n < 9) a += g * (n % 2 ? -1 : 1) * (1 - n / 9) ** 1.5; }
  const wob = 0.035, m = 0.012 * a * Math.abs(c.look[2] - c.pos[2]);
  return { ...c, pos: [c.pos[0] + wob * Math.sin(t * 1.3), c.pos[1] + wob * Math.sin(t * 1.7 + 1), c.pos[2]], look: [c.look[0] + 0.6 * m, c.look[1] + m, c.look[2]], roll: c.roll + a * 0.008 };
};
/** background blur: strong when we are close, none in the wide shots */
export const dofAt = (t: number) => { const c = camAt(t), d = Math.abs(c.look[2] - c.pos[2]); return { cInf: clamp01((8.2 - d) / 4.5) * 11, focus: c.look }; };

// ---------------- proof that hands and tools are where they must be (runs once when the video loads) ----------------
export const checkContacts = () => {
  const c = thrymComb(17), s = combSpot(17); mustTouch("the comb is in the mane", handOf(c, 1), s, 0.25);
  for (const u of [0.3, 1.5, 2.8]) { const b = brideEats(OXT + u), m = mouthOf(b); for (const i of [0, 1] as const) mustTouch("the bride holds the ox at her mouth", handOf(b, i), [m[0] + 0.1, m[1] + 0.22], 0.34); }
  const v = veilAt(eyes - 0.3), th = v.find((a) => a.who === "thrym")!; mustTouch("Thrym lifts the veil", handOf(th, 1), veilPoint(eyes - 0.3), 0.2);
  const e = eyesAt(drop + 0.12).find((a) => a.who === "lokiMaid")!; mustTouch("the maid pulls the veil down", handOf(e, 1), [BR + 0.24, 1.75], 0.45);
  const g = benchAt(lap), bald = g.find((a) => a.who === "giantBald")!; mustTouch("the holy thing lands in the lap", handOf(bald, 1), LAP, 0.35);
  const h = benchAt(smile), br = h.find((a) => a.who === "thorBride")!; mustTouch("her hand closes on the hammer", handOf(br, 1), LAP, 0.2);
};
export type { V3, CastName, Pose, Burst };
