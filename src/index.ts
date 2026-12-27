import React from "react";
import { Composition, registerRoot } from "remotion";
import { BridgeShort, BRIDGE_FRAMES } from "./videos/bridge/Bridge";
import { PrometheusShort, PROMETHEUS_FRAMES } from "./videos/prometheus/Prometheus";
import { AsgardShort, ASGARD_FRAMES } from "./videos/asgard/Asgard";
import { PandoraShort, PANDORA_FRAMES } from "./videos/pandora/Pandora";
import { DeucalionShort, DEUCALION_FRAMES } from "./videos/deucalion/Deucalion";
import { EgyptShort, EGYPT_FRAMES } from "./videos/egypt/Egypt";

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
