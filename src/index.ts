import React from "react";
import { Composition, registerRoot } from "remotion";
import { BridgeShort, BRIDGE_FRAMES } from "./videos/bridge/Bridge";
import { PrometheusShort, PROMETHEUS_FRAMES } from "./videos/prometheus/Prometheus";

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
