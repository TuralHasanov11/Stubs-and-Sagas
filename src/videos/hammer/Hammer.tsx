// How Thor got his hammer. Same picture chain as the other shorts:
// ink lines -> lens blur -> bloom -> tone map -> colour grade, captions on top.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, getInputProps, useCurrentFrame, Audio, staticFile, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { World } from "./world";
import { InkPass, noInkFallback } from "./ink";
import { LensBlur } from "./lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "./grade";
import { TOTAL, FPS, THUMB, OPENING, setThumb, setOpening, storyTime, dofAt, lightAt, whiteAt } from "./stage";
import { Captions } from "./Captions";

export const HAMMER_FRAMES = TOTAL;

type PostToggles = { ink: boolean; lens: boolean; pre: boolean; bloom: boolean; grade: boolean; captions: boolean; audio: boolean };
const toggles = (): PostToggles => ({ ink: true, lens: true, pre: true, bloom: true, grade: true, captions: true, audio: false,
  ...((getInputProps() as { post?: Partial<PostToggles> }).post ?? {}) });

const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
  const mip = b.mipmapBlurPass;
  const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};

const fwd = new THREE.Vector3(), fpt = new THREE.Vector3();

const Inner: React.FC<{ still?: number }> = ({ still }) => {
  const now = useCurrentFrame(), f = still ?? now;
  const { height } = useVideoConfig();
  const { camera, scene } = useThree();
  const w = useMemo(() => new World(), []);
  const on = useMemo(toggles, []);
  const fx = useMemo(() => ({
    ink: new InkPass(scene, camera as THREE.PerspectiveCamera),
    lens: new LensBlur({ maxCoC: 24, nearScale: 1.2 }),
    bloom: makeBloom(),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    grade: new GradeEffect(GRADES.day, GRADE_STRENGTH.day),
  }), [camera, scene]);
  useEffect(() => () => fx.ink.dispose(), [fx]);
  const post = useMemo(() => (
    <EffectComposer multisampling={4}>
      {on.ink ? <primitive object={fx.ink} dispose={null} /> : null}
      {on.lens && on.pre ? <primitive object={fx.lens.pre} dispose={null} /> : null}
      {on.lens ? <primitive object={fx.lens.main} dispose={null} /> : null}
      {on.bloom ? <primitive object={fx.bloom} dispose={null} /> : null}
      <primitive object={fx.tone} dispose={null} />
      {on.grade ? <primitive object={fx.grade} dispose={null} /> : null}
    </EffectComposer>
  ), [fx, on]);
  const cam = camera as THREE.PerspectiveCamera;
  const t = storyTime(f / FPS);
  w.update(t * FPS, cam, scene, height);
  noInkFallback(w.root);
  const d = dofAt(t);
  cam.getWorldDirection(fwd);
  fpt.set(-d.focus[0], d.focus[1], d.focus[2]);
  fx.lens.focus = Math.max(0.3, fpt.sub(cam.position).dot(fwd));
  fx.lens.cInf = d.cInf;
  gradeFor(fx.grade, lightAt(t));
  return (
    <>
      <primitive object={w.root} dispose={null} />
      {post}
    </>
  );
};

/** the short: it opens on the dwarf sewing Loki's mouth shut (OPENING in stage.ts), then goes back to the beginning */
export const HammerShort: React.FC = () => {
  setThumb(false);
  setOpening(true);
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const on = useMemo(toggles, []);
  const white = whiteAt(storyTime(f / FPS));
  return (
    <AbsoluteFill style={{ background: "#141a38" }}>
      <ThreeCanvas width={width} height={height} shadows gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
        camera={{ fov: 40, near: 0.2, far: 1500 }}>
        <Inner />
      </ThreeCanvas>
      {white > 0 && <AbsoluteFill style={{ background: "#ffffff", opacity: white }} />}
      {on.captions ? <Captions /> : null}
      {on.audio ? <Audio src={staticFile("hammer/mix.wav")} /> : null}
    </AbsoluteFill>
  );
};

/** the picture under the thumbnail: no captions, no flash; scripts/thumbnail.py adds the words */
export const HammerThumb: React.FC = () => {
  setThumb(true);
  setOpening(false);
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: "#141a38" }}>
      <ThreeCanvas width={width} height={height} shadows gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
        camera={{ fov: 40, near: 0.2, far: 1500 }}>
        <Inner still={Math.round(THUMB.t * FPS)} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
