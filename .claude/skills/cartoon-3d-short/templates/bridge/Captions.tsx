// Word-by-word captions in the reference style, in a DOM overlay above the 3D canvas (no ink, lens blur or grade).
// One word at a time, white, heavy sans, thin black outline, no box or shadow, centred, text centre at 70 % of the
// frame height, letters ~3.5 % of the frame height. Each group appears on its start frame and holds until the next
// starts (hard swap). Words shorter than 6 frames join the next word (at most 3 words at once). Punctuation off except
// apostrophes and question marks. Sizes scale with the output height / 1920.
import React, { useEffect, useState } from "react";
import { AbsoluteFill, cancelRender, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { SW, VOICE_END } from "./timing";
import { FPS } from "./story";

/** heavy caption face inside public/ (the project already has this copy of Arial Black from the Prometheus short) */
const CAPTION_FONT = "prometheus/caption.ttf";

type Group = { text: string; a: number; b: number };
const clean = (w: string) => w.replace(/[^A-Za-z0-9'’?-]/g, "").replace(/^-+|-+$/g, "");

export const GROUPS: Group[] = (() => {
  if (!SW.length) throw new Error("No caption timings: run `python scripts/caption_video.py align <voice.wav> <script.json> <this folder>/timing.ts`.");
  const words = SW.map((w) => ({ text: clean(w.w), a: Math.round(w.s * FPS), e: Math.round(w.e * FPS) })).filter((w) => w.text);
  const out: Group[] = [];
  let cur: { text: string[]; a: number } | null = null;
  for (let i = 0; i < words.length; i++) {
    const w = words[i], next = words[i + 1];
    if (!cur) cur = { text: [], a: w.a };
    cur.text.push(w.text);
    const short = (next ? next.a : w.e) - w.a < 6;
    if (!(short && next && cur.text.length < 3)) { out.push({ text: cur.text.join(" "), a: cur.a, b: 0 }); cur = null; }
  }
  // voice and captions start at once: the first caption is already on screen in the first frame
  if (out.length && out[0].a <= FPS * 0.5) out[0].a = 0;
  const end = Math.round(VOICE_END * FPS);
  out.forEach((g, i) => (g.b = i + 1 < out.length ? out[i + 1].a : end));
  return out;
})();

/** loads the caption face before the first frame; a missing font stops the render instead of falling back silently */
const useCaptionFont = () => {
  const [handle] = useState(() => delayRender("caption font"));
  useEffect(() => {
    const face = new FontFace("CaptionHeavy", `url(${staticFile(CAPTION_FONT)})`);
    face.load().then((ff) => { document.fonts.add(ff); continueRender(handle); }).catch((e) => cancelRender(new Error(`Caption font public/${CAPTION_FONT} did not load: ${e}`)));
  }, [handle]);
};
/** thin black outline as 16 hard text-shadows (no blur): survives every browser, no stroke eating into the letters */
const outline = (r: number) => Array.from({ length: 16 }, (_, i) => {
  const a = (i / 16) * Math.PI * 2;
  return `${(r * Math.cos(a)).toFixed(2)}px ${(r * Math.sin(a)).toFixed(2)}px 0 #000`;
}).join(", ");

export const Captions: React.FC = () => {
  useCaptionFont();
  const f = useCurrentFrame();
  const { height } = useVideoConfig();
  const g = GROUPS.find((x) => f >= x.a && f < x.b);
  if (!g) return null;
  const k = height / 1920, size = 84 * k;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{
        position: "absolute", left: 0, right: 0, top: 0.7 * height - size * 0.6, textAlign: "center",
        fontFamily: "CaptionHeavy, 'Arial Black', sans-serif", fontWeight: 900, fontSize: size, lineHeight: `${size * 1.2}px`,
        color: "#FFFFFF", textShadow: outline(3.2 * k), letterSpacing: `${0.5 * k}px`,
        whiteSpace: "nowrap",
      }}>{g.text}</div>
    </AbsoluteFill>
  );
};
