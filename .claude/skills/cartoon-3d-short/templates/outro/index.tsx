// Entry for rendering the outro on its own (see SKILL.md, "Like and Subscribe outro").
import React from "react";
import { Composition, registerRoot } from "remotion";
import { OUTRO_FRAMES, SagaOutro } from "./Outro";

registerRoot(() => <Composition id="SagaOutro" component={SagaOutro} durationInFrames={OUTRO_FRAMES} fps={30} width={1440} height={2560} />);
