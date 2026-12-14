// The "Like and Subscribe" scene that ends every Saga Minutes video. Drawn like the channel banner: night sky, golden
// sunburst, Greek key, the SAGA MINUTES title and the four banner characters. The Viking throws his hammer at LIKE on the
// spoken "Like", Zeus throws his bolt at SUBSCRIBE on the spoken "subscribe", then everybody cheers.
// Designed at 1080x1920. Text, buttons and impacts stay inside x 60-900 / y 200-1500, clear of the Shorts buttons.
import React, { useEffect, useState } from "react";
import { AbsoluteFill, cancelRender, continueRender, delayRender, useCurrentFrame } from "remotion";
import fontUrl from "./LilitaOne.ttf";
import { Act, bell, bolt, CREAM, GOLD, hammer, hourglass, INK, meander, NIGHT_DK, pharaoh, rays, RED, spartan, star, thumb, viking, zeus } from "./figures";

export const OUTRO_FRAMES = 132;
/** frames of the spoken words: voice.wav starts at 0.70 s (see outro_audio.py) */
export const LIKE_AT = 25, SUB_AT = 43, NAME_AT = 86;

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); };
/** 0 -> 1 with one overshoot */
const pop = (t: number) => t <= 0 ? 0 : 1 - Math.exp(-t * 0.28) * Math.cos(t * 0.42);
/** squash that rings out after a hit */
const hit = (t: number) => t < 0 ? 0 : Math.exp(-t * 0.17) * Math.cos(t * 0.62);
const rnd = (i: number) => { const s = Math.sin(i * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };
const Svg: React.FC<{ s: string; t?: string; o?: number }> = ({ s, t, o }) => <g transform={t} opacity={o} dangerouslySetInnerHTML={{ __html: s }} />;

const LIKE = { x: 350, y: 850 }, SUB = { x: 540, y: 1072 }, GROUND = 1600, S = 1.08;
const CAST = [
  { x: 135, draw: pharaoh, hand: [72, -196] as const, flip: 1, phase: 0 },
  { x: 375, draw: viking, hand: [-74, -200] as const, flip: 1, phase: 3 },
  { x: 655, draw: zeus, hand: [74, -246] as const, flip: 1, phase: 5 },
  { x: 915, draw: spartan, hand: [78, -205] as const, flip: 1, phase: 2 },
];

/** stars and a ring flying out of a button when it is hit */
const Burst: React.FC<{ x: number; y: number; t: number; seed: number }> = ({ x, y, t, seed }) => {
  if (t < 0 || t > 26) return null;
  const k = 1 - Math.exp(-t * 0.16), o = clamp((26 - t) / 10);
  return (
    <g transform={`translate(${x},${y})`} opacity={o}>
      <ellipse rx={150 + 260 * k} ry={70 + 170 * k} fill="none" stroke="#ffe9a8" strokeWidth={16 * (1 - k) + 1} />
      {Array.from({ length: 14 }, (_, i) => {
        const a = (i / 14) * Math.PI * 2 + rnd(seed + i), d = (190 + 190 * rnd(seed + i + 40)) * k;
        return <path key={i} d={star(16 + 16 * rnd(seed + i + 80))} transform={`translate(${d * Math.cos(a) * 1.15},${d * Math.sin(a) * 0.8 + t * t * 0.18}) rotate(${t * 9 * (i % 2 ? 1 : -1)})`} fill={i % 3 ? "#ffe25a" : CREAM} stroke={INK} strokeWidth={5} strokeLinejoin="round" />;
      })}
    </g>
  );
};

const text = (size: number, stroke: number, fill: string): React.CSSProperties => ({ fontFamily: "OutroLilita", fontSize: size, textAnchor: "middle", paintOrder: "stroke", stroke: INK, strokeWidth: stroke, strokeLinejoin: "round", fill });

const Button: React.FC<{ x: number; y: number; w: number; h: number; fill: string; t: number; enter: number; children: React.ReactNode }> = ({ x, y, w, h, fill, t, enter, children }) => {
  const q = hit(t), lit = t >= 0 ? 1 : 0, down = 14 * Math.max(0, q);
  return (
    <g transform={`translate(${x},${y}) scale(${enter * (1 + 0.1 * q)},${enter * (1 - 0.2 * q)})`}>
      {lit ? <rect x={-w / 2 - 22} y={-h / 2 - 22} width={w + 44} height={h + 60} rx={h / 2 + 20} fill="#ffd76a" opacity={0.5 + 0.18 * Math.sin(t * 0.35)} /> : null}
      <rect x={-w / 2} y={-h / 2 + 18} width={w} height={h} rx={h / 2.6} fill={INK} stroke={INK} strokeWidth={14} />
      <g transform={`translate(0,${down})`}>
        <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={h / 2.6} fill={fill} stroke={INK} strokeWidth={12} />
        <path d={`M${-w / 2 + h / 2.6},${-h / 2 + 20}H${w / 2 - h / 2.6}`} stroke="#fff" strokeWidth={9} strokeLinecap="round" opacity={0.35} />
        {children}
      </g>
    </g>
  );
};

export const SagaOutro: React.FC = () => {
  const f = useCurrentFrame();
  const [font] = useState(() => delayRender("outro font"));
  useEffect(() => { new FontFace("OutroLilita", `url(${fontUrl})`).load().then((x) => { document.fonts.add(x); continueRender(font); }).catch((e) => cancelRender(e)); }, [font]);

  const shake = (t0: number, amp: number) => { const t = f - t0; return t >= 0 && t < 7 ? amp * (1 - t / 7) * (t % 2 ? -1 : 1) : 0; };
  const sx = shake(LIKE_AT, 9) + shake(SUB_AT, 14), flash = Math.max([1, 0.7, 0.4, 0.15][f] ?? 0, [0.4, 0.2, 0.08][f - SUB_AT] ?? 0);
  const push = 1 + 0.035 * ease(f / OUTRO_FRAMES);
  const cheerOf = (p: number) => ease((f - SUB_AT - 4 - p) / 6);

  // thrown props: from the hand to the button in 8 frames, landing exactly on the word
  const fly = (t0: number, from: readonly [number, number], to: { x: number; y: number }) => {
    const t = (f - (t0 - 8)) / 8;
    return t < 0 ? null : t <= 1 ? { x: from[0] + (to.x - from[0]) * t, y: from[1] + (to.y - from[1]) * t - 90 * Math.sin(Math.PI * t), t } : null;
  };
  const worldHand = (i: number): [number, number] => [CAST[i].x + CAST[i].hand[0] * S, GROUND + CAST[i].hand[1] * S];
  const ham = fly(LIKE_AT, worldHand(1), { x: LIKE.x + 60, y: LIKE.y - 40 }), blt = fly(SUB_AT, worldHand(2), { x: SUB.x + 190, y: SUB.y - 30 });
  const back = f - LIKE_AT;           // the hammer bounces off and drops out of the frame behind the cast
  const name = 1 + 0.06 * Math.max(0, hit(f - NAME_AT));

  return (
    <AbsoluteFill style={{ background: NIGHT_DK }}>
      <svg viewBox="0 0 1080 1920" width="100%" height="100%">
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={NIGHT_DK} /><stop offset=".5" stopColor="#2c4a72" /><stop offset="1" stopColor={NIGHT_DK} /></linearGradient>
          <radialGradient id="glow"><stop offset="0" stopColor="#ffd76a" stopOpacity=".8" /><stop offset=".6" stopColor="#ffb43a" stopOpacity=".22" /><stop offset="1" stopColor="#ffb43a" stopOpacity="0" /></radialGradient>
        </defs>
        <rect width="1080" height="1920" fill="url(#sky)" />
        <g transform={`translate(${540 + sx},960) scale(${push}) translate(-540,-960)`}>
          <Svg s={rays(1700, 32, 0.13)} t={`translate(540,800) rotate(${f * 0.32})`} />
          <ellipse cx="540" cy="800" rx="760" ry="720" fill="url(#glow)" />
          {Array.from({ length: 70 }, (_, i) => <circle key={i} cx={rnd(i) * 1080} cy={rnd(i + 200) * 1920} r={1.5 + 3 * rnd(i + 400)} fill={CREAM} opacity={0.3 + 0.5 * Math.abs(Math.sin(f * 0.09 + i))} />)}
          <Svg s={meander(-60 - ((f * 0.8) % 56), 1140, 190, 14, 5)} />

          {/* title, as on the banner */}
          <g transform={`translate(540,${470 - 620 * (1 - pop(f + 1))}) scale(${name})`}>
            <Svg s={hourglass} t={`translate(0,-206) scale(1.15) rotate(${180 * ease((f - 62) / 16)})`} />
            <text y={-10 + 12} style={text(176, 34, INK)}>SAGA</text><text y={-10} style={text(176, 30, CREAM)}>SAGA</text>
            <text y={150 + 12} style={text(176, 34, INK)}>MINUTES</text><text y={150} style={text(176, 30, CREAM)}>MINUTES</text>
          </g>

          <Button x={540} y={LIKE.y} w={520} h={160} fill={f >= LIKE_AT ? "#3f7fd0" : "#31588f"} t={f - LIKE_AT} enter={pop(f - 3)}>
            <Svg s={thumb} t={`translate(-150,0) rotate(${-16 * Math.max(0, hit(f - LIKE_AT))}) scale(.92)`} />
            <text x={70} y={36} style={text(108, 18, CREAM)}>LIKE</text>
          </Button>
          <Button x={SUB.x} y={SUB.y} w={730} h={170} fill={f >= SUB_AT ? "#e0312f" : RED} t={f - SUB_AT} enter={pop(f - 6)}>
            <Svg s={bell} t={`translate(-280,-2) rotate(${f > SUB_AT ? 24 * Math.sin((f - SUB_AT) * 0.9) * Math.exp(-(f - SUB_AT) * 0.035) : 0})`} />
            <text x={55} y={36} style={text(108, 18, CREAM)}>SUBSCRIBE</text>
          </Button>

          {/* the cast */}
          <rect x="-100" y={GROUND} width="1280" height="500" fill="#16233b" /><path d={`M-100,${GROUND + 2}H1180`} stroke={INK} strokeWidth="10" />
          <Svg s={meander(-60, 1140, 1700, 14, 5)} />
          {CAST.map((c, i) => {
            const c01 = cheerOf(c.phase), up = 520 * (1 - pop(f - 1 - i * 2)), beat = ((f + c.phase * 3) % 16) / 16;
            const jump = c01 * 46 * Math.sin(Math.PI * beat), breathe = 1 + 0.012 * Math.sin(f * 0.3 + i);
            const throwAt = i === 1 ? LIKE_AT : i === 2 ? SUB_AT : 999, w = f - (throwAt - 8);
            const wind = throwAt < 999 ? ease((w + 7) / 6) * (w < 0 ? 1 : 0) : 0, thrown = throwAt < 999 ? ease(w / 4) : 0;
            const dir = Math.sign(c.hand[0]);
            const act: Act = {
              hand: [c.hand[0] + dir * (12 * wind - 14 * thrown), c.hand[1] + 26 * wind - 70 * Math.max(thrown, throwAt === 999 ? 0 : c01) - (throwAt === 999 ? 34 * c01 : 0)],
              cheer: c01, blink: (f + i * 17) % 47 < 4, prop: throwAt === 999 || w < 0,
            };
            return (
              <g key={i}>
                <ellipse cx={c.x} cy={GROUND + 4} rx={64 - jump * 0.5} ry="9" fill="#0a1120" opacity=".55" />
                <Svg s={c.draw(act)} t={`translate(${c.x},${GROUND - jump + up}) rotate(${-dir * 5 * wind + dir * 4 * thrown * (1 - c01)}) scale(${S / Math.sqrt(breathe)},${S * breathe})`} />
              </g>
            );
          })}

          {ham ? <Svg s={hammer} t={`translate(${ham.x},${ham.y}) rotate(${-720 * ham.t - 10}) scale(${S})`} /> : null}
          {back > 0 && back < 34 ? <Svg s={hammer} t={`translate(${LIKE.x + 60 - back * 13},${LIKE.y - 40 - back * 16 + back * back * 1.15}) rotate(${-back * 24}) scale(${S})`} /> : null}
          {blt ? <Svg s={bolt} t={`translate(${blt.x},${blt.y}) rotate(${-30 * blt.t}) scale(${S + 0.5 * blt.t})`} /> : null}
          <Burst x={LIKE.x + 60} y={LIKE.y - 30} t={f - LIKE_AT} seed={1} />
          <Burst x={SUB.x + 170} y={SUB.y - 20} t={f - SUB_AT} seed={60} />
        </g>
      </svg>
      {flash > 0 ? <AbsoluteFill style={{ background: "#fff", opacity: flash }} /> : null}
    </AbsoluteFill>
  );
};
