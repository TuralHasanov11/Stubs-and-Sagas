// Entry of the private test (REMOTION_ENTRY=src/videos/thor_test/index.ts). Not registered in src/index.ts on purpose.
import React from "react";
import { Composition, registerRoot } from "remotion";
import { ThorTest, THOR_TEST_FRAMES } from "./ThorTest";

registerRoot(() => React.createElement(Composition, { id: "ThorTest", component: ThorTest, durationInFrames: THOR_TEST_FRAMES, fps: 30, width: 1080, height: 1920 }));
