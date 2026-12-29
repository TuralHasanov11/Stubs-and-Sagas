// Light presets per time of day. The sun is CAMERA-RELATIVE and frozen per shot (world.ts update()):
// az = degrees from the shot camera's forward axis (0 = sun straight ahead = backlight, +90 = screen right,
// 180 = behind camera), el = elevation. lit/shade/lift are LINEAR RGB multipliers for shade.ts (may exceed 1).
// Field names follow lighting.md 9.1 exactly (the CHAR and POST agents read them); values are tuned on renders.
type C3 = [number, number, number];
export type LightPreset = {
  az: number; el: number;
  lit: C3; shade: C3; lift: C3; lambert: number; sideK: number; term: number;      // world two-tone (shade.ts)
  charTint: C3; charShade: number; charGrad: number; bodyGrad: number; sideTint: C3; // character cards (cast.ts)
  blob: C3; actorShadow: boolean;                                                    // contact blobs / card shadows
  top: string; hor: string; skyCurve: C3; fog: string; fogNear: number; fogFar: number; sunDisc: string; // depth.md 6.5
  sunCol: string; sunI: number; sky: string; ground: string; hemiI: number;         // three lights (unpatched mats only)
  bias: number; normalBias: number;
};
export type LightName = "day" | "golden" | "night" | "storm" | "nun" | "rage";
export const LIGHTS: Record<LightName, LightPreset> = {
  day: {
    az: 75, el: 48,
    lit: [1.58, 1.5, 1.33], shade: [0.3, 0.29, 0.36], lift: [0.05, 0.06, 0.11], lambert: 0.35, sideK: 0.84, term: 0.2,
    charTint: [1.0, 0.94, 0.92], charShade: 0.86, charGrad: 0.07, bodyGrad: 0.2, sideTint: [0.92, 0.90, 0.96],
    blob: [0.62, 0.58, 0.58], actorShadow: false,
    top: "#3e7fd2", hor: "#b8d0ec", skyCurve: [0.0, 0.5, 0.6], fog: "#b8d0ec", fogNear: 25, fogFar: 300, sunDisc: "#000000",
    sunCol: "#fff3e0", sunI: 2.8, sky: "#dcecff", ground: "#b49a78", hemiI: 0.55,
    bias: -0.00025, normalBias: 0.015,
  },
  golden: {
    az: 6, el: 7,
    lit: [1.5, 0.68, 0.24], shade: [0.15, 0.15, 0.3], lift: [0.04, 0.06, 0.17], lambert: 0.35, sideK: 0.82, term: 0.07,
    charTint: [1.0, 0.78, 0.56], charShade: 0.88, charGrad: 0.1, bodyGrad: 0.25, sideTint: [0.85, 0.80, 0.95],
    blob: [0.75, 0.74, 0.9], actorShadow: true,
    top: "#6a4f8c", hor: "#ffd08a", skyCurve: [0.05, 0.6, 1.0], fog: "#efb489", fogNear: 50, fogFar: 380, sunDisc: "#ffcf9e",
    sunCol: "#ffab5e", sunI: 5.5, sky: "#d8b0b8", ground: "#8a6a60", hemiI: 0.5,
    bias: -0.0006, normalBias: 0.03,
  },
  night: {
    // moonlit night (Prometheus short: "every night, it grew back", the fennel-stalk theft): cool key from high
    // front-left, deep blue shade, characters kept readable (faces ~.75)
    az: 55, el: 38,
    lit: [0.62, 0.74, 1.12], shade: [0.11, 0.12, 0.26], lift: [0.03, 0.04, 0.12], lambert: 0.35, sideK: 0.84, term: 0.15,
    charTint: [0.74, 0.82, 1.0], charShade: 0.84, charGrad: 0.08, bodyGrad: 0.22, sideTint: [0.8, 0.82, 1.0],
    blob: [0.6, 0.62, 0.8], actorShadow: false,
    top: "#0e1736", hor: "#3d5288", skyCurve: [0.0, 0.5, 0.8], fog: "#33467a", fogNear: 30, fogFar: 320, sunDisc: "#e8eeff",
    sunCol: "#a9c0ff", sunI: 2.0, sky: "#33467a", ground: "#2a2a44", hemiI: 0.4,
    bias: -0.00025, normalBias: 0.015,
  },
  nun: {
    // the dark water before creation: no sun, no moon, no stars. A deep teal-violet void, the cast lit by a soft cool
    // key from high front-left so every face stays readable (~.85)
    az: 60, el: 48,
    lit: [0.86, 0.92, 1.16], shade: [0.16, 0.17, 0.32], lift: [0.04, 0.05, 0.13], lambert: 0.35, sideK: 0.84, term: 0.15,
    charTint: [0.94, 0.94, 1.0], charShade: 0.84, charGrad: 0.08, bodyGrad: 0.22, sideTint: [0.8, 0.84, 1.0],
    blob: [0.6, 0.62, 0.8], actorShadow: false,
    top: "#0a1026", hor: "#2c3f6a", skyCurve: [0.0, 0.5, 0.8], fog: "#263a62", fogNear: 14, fogFar: 170, sunDisc: "#e8eeff",
    sunCol: "#b8c8ff", sunI: 2.0, sky: "#33467a", ground: "#2a2a44", hemiI: 0.4,
    bias: -0.00025, normalBias: 0.015,
  },
  rage: {
    // the Eye let loose: a huge low sun behind red dust; the figures stay readable against it
    az: -12, el: 11,
    lit: [1.62, 0.62, 0.3], shade: [0.26, 0.12, 0.17], lift: [0.09, 0.03, 0.06], lambert: 0.35, sideK: 0.82, term: 0.09,
    charTint: [1.0, 0.78, 0.6], charShade: 0.88, charGrad: 0.1, bodyGrad: 0.25, sideTint: [0.95, 0.80, 0.85],
    blob: [0.75, 0.74, 0.9], actorShadow: true,
    top: "#5c1826", hor: "#ff8a3c", skyCurve: [0.05, 0.6, 1.0], fog: "#e0703a", fogNear: 24, fogFar: 260, sunDisc: "#ffcf9e",
    sunCol: "#ff8a4e", sunI: 5.0, sky: "#d87858", ground: "#8a4a40", hemiI: 0.5,
    bias: -0.0006, normalBias: 0.03,
  },
  storm: {
    // thunder at dusk: deep blue, a cool key from high behind, fire bowls and lightning do the rest
    az: 35, el: 42,
    lit: [0.62, 0.76, 1.16], shade: [0.15, 0.17, 0.34], lift: [0.03, 0.045, 0.12], lambert: 0.35, sideK: 0.84, term: 0.18,
    charTint: [0.8, 0.88, 1.0], charShade: 0.88, charGrad: 0.06, bodyGrad: 0.18, sideTint: [0.88, 0.9, 0.98],
    blob: [0.6, 0.62, 0.7], actorShadow: false,
    top: "#1b2350", hor: "#5b6fb0", skyCurve: [0.0, 0.5, 0.6], fog: "#44568f", fogNear: 14, fogFar: 260, sunDisc: "#000000",
    sunCol: "#b8c8ff", sunI: 2.0, sky: "#5a6aa8", ground: "#3a3a58", hemiI: 0.5,
    bias: -0.00025, normalBias: 0.015,
  },
};

/** world-only look per light (sky stops by elevation in degrees, river colours, cloud palette). All colours are
 *  ON-SCREEN targets under the current PBR-Neutral tone map; world.ts pre-inverts the tone map (shade.ts untone). */
export type WorldLook = {
  sky: { c: string[]; e: number[] };                         // 5 stops: c[i] at elevation e[i] (deg), smoothstep between
  water: { near: string; mid: string; far: string; crest: string; trough: string; glint: string; shade: C3 };
  bounce: C3;                                                 // shade.ts uBounce: albedo x bounce on shaded faces turned to the lens
  sat: number;                                                // shade.ts uSat: world albedo saturation (1 = as painted)
  cloud: { lit: string; mid: string; shade: string };
};
export const LOOK: Record<LightName, WorldLook> = {
  day: {
    // depth.md 2.2: horizon #9fb6e6 just above the skyline, upper sky #5e93d9 at ~20 deg (grade: frame top #5997e2)
    sky: { c: ["#b8d0ec", "#9cbfea", "#6a9fe0", "#4f8cdb", "#3373cc"], e: [0, 3, 8, 16, 40] },
    water: { near: "#22a7b6", mid: "#167fb2", far: "#1a5596", crest: "#7ddfe8", trough: "#0e4a80", glint: "#ffffff", shade: [0.5, 0.56, 0.72] },
    cloud: { lit: "#fbf8f1", mid: "#e1e5f3", shade: "#c3cbe9" },
    bounce: [0, 0, 0],
    sat: 1.08,
  },
  golden: {
    // sunset, not dusk: #ffd08a horizon, peach/orange through ~10 deg, warm rose at 20, muted warm mauve only near the top
    // (the golden grade adds ~+11/255 blue to shadows/mids, so these lean warm)
    sky: { c: ["#ffc47c", "#f7ae78", "#e8967c", "#c4848e", "#8a6f8a"], e: [0, 4, 10, 20, 40] },
    water: { near: "#1e3a6e", mid: "#355f96", far: "#d4a48e", crest: "#d9a088", trough: "#16294f", glint: "#ffe2b0", shade: [0.42, 0.46, 0.72] },
    cloud: { lit: "#ffd2a8", mid: "#f2a08f", shade: "#a98fc4" },
    bounce: [0.04, 0.02, 0.0],
    sat: 1.1,
  },
  rage: {
    sky: { c: ["#ffa03e", "#f5742f", "#d6452c", "#9c2a30", "#54182c"], e: [0, 4, 11, 23, 42] },
    water: { near: "#7a2020", mid: "#a83a2a", far: "#d4683e", crest: "#ffb080", trough: "#4a1418", glint: "#ffe2b0", shade: [0.5, 0.36, 0.42] },
    cloud: { lit: "#ff9a5a", mid: "#c8503a", shade: "#7a2838" },
    bounce: [0.05, 0.02, 0.0],
    sat: 1.1,
  },
  storm: {
    sky: { c: ["#6478b8", "#4c5fa0", "#36467f", "#273262", "#171d42"], e: [0, 4, 11, 22, 42] },
    water: { near: "#3e6a7a", mid: "#2f5568", far: "#5a7486", crest: "#b8ccd6", trough: "#1e3a4a", glint: "#e8eef4", shade: [0.45, 0.5, 0.62] },
    cloud: { lit: "#6f7fb8", mid: "#4a5890", shade: "#2f3a6a" },
    bounce: [0, 0, 0],
    sat: 1.0,
  },
  nun: {
    sky: { c: ["#2c3f6a", "#223358", "#182546", "#101a36", "#090f22"], e: [0, 4, 10, 20, 40] },
    water: { near: "#16325a", mid: "#1c3c66", far: "#2a4470", crest: "#7fa6d0", trough: "#0c1a34", glint: "#dfe8ff", shade: [0.4, 0.45, 0.7] },
    cloud: { lit: "#4a5a88", mid: "#33426c", shade: "#222e52" },
    bounce: [0, 0, 0],
    sat: 1.0,
  },
  night: {
    sky: { c: ["#41568c", "#33477c", "#24356a", "#182654", "#0c1432"], e: [0, 4, 10, 20, 40] },
    water: { near: "#1a2c5c", mid: "#223a70", far: "#3a5088", crest: "#8fa6dc", trough: "#0e1838", glint: "#e8eeff", shade: [0.4, 0.45, 0.7] },
    cloud: { lit: "#9aa8d2", mid: "#6c7cae", shade: "#3c4a7c" },
    bounce: [0, 0, 0],
    sat: 1.0,
  },
};
