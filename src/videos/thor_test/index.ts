// Entry of the private test (use this file in place of src/index.ts). Not registered in src/index.ts on purpose.
// ThorTest = 1080x1920 for checks, ThorTest2K = 1440x2560 for a final render (same picture, every size follows the height),
// ThorTestThumb = the picture under the thumbnail, ThorOpenTest = the opening (craziest moment first) and 3 s of the story.
import React from "react";
import { Composition, registerRoot } from "remotion";
import { ThorTest, ThorOpenTest, ThorTestThumb, THOR_OPEN_FRAMES, THOR_TEST_FRAMES } from "./ThorTest";

const same = { component: ThorTest, durationInFrames: THOR_TEST_FRAMES, fps: 30 };
registerRoot(() => React.createElement(React.Fragment, null,
  React.createElement(Composition, { id: "ThorTest", ...same, width: 1080, height: 1920 }),
  React.createElement(Composition, { id: "ThorTest2K", ...same, width: 1440, height: 2560 }),
  React.createElement(Composition, { id: "ThorOpenTest", component: ThorOpenTest, durationInFrames: THOR_OPEN_FRAMES, fps: 30, width: 1080, height: 1920 }),
  React.createElement(Composition, { id: "ThorTestThumb", component: ThorTestThumb, durationInFrames: 1, fps: 30, width: 1080, height: 1920 })));
