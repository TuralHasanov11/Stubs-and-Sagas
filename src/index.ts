import React from "react";
import { Composition, registerRoot } from "remotion";
import { BridgeShort, BRIDGE_FRAMES } from "./videos/bridge/Bridge";
import { PrometheusShort, PROMETHEUS_FRAMES } from "./videos/prometheus/Prometheus";
import { AsgardShort, ASGARD_FRAMES } from "./videos/asgard/Asgard";
import { PandoraShort, PANDORA_FRAMES } from "./videos/pandora/Pandora";
import { DeucalionShort, DEUCALION_FRAMES } from "./videos/deucalion/Deucalion";
import { EgyptShort, EGYPT_FRAMES } from "./videos/egypt/Egypt";
import { SekhmetShort, SekhmetThumb, SEKHMET_FRAMES } from "./videos/sekhmet/Sekhmet";
import { HammerShort, HammerThumb, HAMMER_FRAMES } from "./videos/hammer/Hammer";
import { BrideShort, BrideThumb, BRIDE_FRAMES } from "./videos/bride/Bride";
import { FenrirShort, FenrirThumb, FENRIR_FRAMES } from "./videos/fenrir/Fenrir";
import { AthenaShort, AthenaThumb, ATHENA_FRAMES } from "./videos/athena/Athena";

const Root: React.FC = () => React.createElement(
  React.Fragment,
  null,
  React.createElement(Composition, {
    id: "Shot",
    component: BridgeShort,
    durationInFrames: BRIDGE_FRAMES,
    fps: 30,
    width: 1080,
    height: 1920,
  }),
  React.createElement(Composition, {
    id: "PrometheusShort",
    component: PrometheusShort,
    durationInFrames: PROMETHEUS_FRAMES,
    fps: 30,
    width: 1080,
    height: 1920,
  }),
  React.createElement(Composition, {
    id: "AsgardShort",
    component: AsgardShort,
    durationInFrames: ASGARD_FRAMES,
    fps: 30,
    width: 1080,
    height: 1920,
  }),
  React.createElement(Composition, {
    id: "AsgardShort2K",
    component: AsgardShort,
    durationInFrames: ASGARD_FRAMES,
    fps: 30,
    width: 1440,
    height: 2560,
  }),
  // Deucalion: 1080x1920 for stills; DeucalionShort2K is the 1440x2560 delivery size
  React.createElement(Composition, {
    id: "DeucalionShort",
    component: DeucalionShort,
    durationInFrames: DEUCALION_FRAMES,
    fps: 30,
    width: 1080,
    height: 1920,
  }),
  React.createElement(Composition, {
    id: "DeucalionShort2K",
    component: DeucalionShort,
    durationInFrames: DEUCALION_FRAMES,
    fps: 30,
    width: 1440,
    height: 2560,
  }),
  // Egypt: 1080x1920 for stills; EgyptShort2K is the 1440x2560 delivery size
  React.createElement(Composition, {
    id: "EgyptShort",
    component: EgyptShort,
    durationInFrames: EGYPT_FRAMES,
    fps: 30,
    width: 1080,
    height: 1920,
  }),
  React.createElement(Composition, {
    id: "EgyptShort2K",
    component: EgyptShort,
    durationInFrames: EGYPT_FRAMES,
    fps: 30,
    width: 1440,
    height: 2560,
  }),
  // Sekhmet: 1080x1920 for checks; Sekhmet2K is the 1440x2560 delivery size; SekhmetThumb is the picture under the thumbnail
  React.createElement(Composition, { id: "Sekhmet", component: SekhmetShort, durationInFrames: SEKHMET_FRAMES, fps: 30, width: 1080, height: 1920 }),
  React.createElement(Composition, { id: "Sekhmet2K", component: SekhmetShort, durationInFrames: SEKHMET_FRAMES, fps: 30, width: 1440, height: 2560 }),
  React.createElement(Composition, { id: "SekhmetThumb", component: SekhmetThumb, durationInFrames: 1, fps: 30, width: 1080, height: 1920 }),
  // How Thor got his hammer: Hammer for checks, Hammer2K for delivery, HammerThumb for the thumbnail
  React.createElement(Composition, { id: "Hammer", component: HammerShort, durationInFrames: HAMMER_FRAMES, fps: 30, width: 1080, height: 1920 }),
  React.createElement(Composition, { id: "Hammer2K", component: HammerShort, durationInFrames: HAMMER_FRAMES, fps: 30, width: 1440, height: 2560 }),
  React.createElement(Composition, { id: "HammerThumb", component: HammerThumb, durationInFrames: 1, fps: 30, width: 1080, height: 1920 }),
  // Thor as a bride: Bride for checks, Bride2K for delivery, BrideThumb for the thumbnail
  React.createElement(Composition, { id: "Bride", component: BrideShort, durationInFrames: BRIDE_FRAMES, fps: 30, width: 1080, height: 1920 }),
  React.createElement(Composition, { id: "Bride2K", component: BrideShort, durationInFrames: BRIDE_FRAMES, fps: 30, width: 1440, height: 2560 }),
  React.createElement(Composition, { id: "BrideThumb", component: BrideThumb, durationInFrames: 1, fps: 30, width: 1080, height: 1920 }),
  // Fenrir and the ribbon: Fenrir for checks, Fenrir2K for delivery, FenrirThumb for the thumbnail
  React.createElement(Composition, { id: "Fenrir", component: FenrirShort, durationInFrames: FENRIR_FRAMES, fps: 30, width: 1080, height: 1920 }),
  React.createElement(Composition, { id: "Fenrir2K", component: FenrirShort, durationInFrames: FENRIR_FRAMES, fps: 30, width: 1440, height: 2560 }),
  React.createElement(Composition, { id: "FenrirThumb", component: FenrirThumb, durationInFrames: 1, fps: 30, width: 1080, height: 1920 }),
  // The birth of Athena: Athena for checks, Athena2K for delivery, AthenaThumb for the thumbnail
  React.createElement(Composition, { id: "Athena", component: AthenaShort, durationInFrames: ATHENA_FRAMES, fps: 30, width: 1080, height: 1920 }),
  React.createElement(Composition, { id: "Athena2K", component: AthenaShort, durationInFrames: ATHENA_FRAMES, fps: 30, width: 1440, height: 2560 }),
  React.createElement(Composition, { id: "AthenaThumb", component: AthenaThumb, durationInFrames: 1, fps: 30, width: 1080, height: 1920 }),
  // Pandora: 1080x1920 for stills; PandoraShort2K is the 1440x2560 delivery size (--scale 1.3333 gives 2559.94 px, which the encoder refuses)
  React.createElement(Composition, {
    id: "PandoraShort",
    component: PandoraShort,
    durationInFrames: PANDORA_FRAMES,
    fps: 30,
    width: 1080,
    height: 1920,
  }),
  React.createElement(Composition, {
    id: "PandoraShort2K",
    component: PandoraShort,
    durationInFrames: PANDORA_FRAMES,
    fps: 30,
    width: 1440,
    height: 2560,
  }),
  // final 2K export (1440x2560): same composition at the delivery size; every pixel parameter scales with height/1920
  React.createElement(Composition, {
    id: "PrometheusShort2K",
    component: PrometheusShort,
    durationInFrames: PROMETHEUS_FRAMES,
    fps: 30,
    width: 1440,
    height: 2560,
  }),
);

registerRoot(Root);
