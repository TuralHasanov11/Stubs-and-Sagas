import React from "react";
import { Composition, registerRoot } from "remotion";
import { BridgeShort, BRIDGE_FRAMES } from "./videos/bridge/Bridge";
import { HerculesShort, HERCULES_FRAMES } from "./videos/hercules/Hercules";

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
    id: "HerculesDeath",
    component: HerculesShort,
    durationInFrames: HERCULES_FRAMES,
    fps: 30,
    width: 1080,
    height: 1920,
  }),
);

registerRoot(Root);
