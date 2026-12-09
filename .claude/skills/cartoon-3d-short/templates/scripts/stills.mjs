import fs from "node:fs";
import path from "node:path";

const [compositionId, prefix, framesArg, scaleArg = "0.5"] = process.argv.slice(2);
if (!compositionId || !prefix || !framesArg) {
  console.error("Usage: node scripts/stills.mjs <compositionId> <outPrefix> <frame,frame,...> [scale]");
  process.exit(1);
}

const frameValues = framesArg.split(",");
if (frameValues.some((frame) => !frame.trim())) {
  throw new Error("Provide a comma-separated list of frame numbers without empty entries.");
}
const frames = frameValues.map((frame) => Number(frame));
const scale = Number(scaleArg);
if (frames.some((frame) => !Number.isInteger(frame) || frame < 0) || !Number.isFinite(scale) || scale <= 0) {
  throw new Error("Frames must be non-negative integers and scale must be a positive number.");
}

if (process.env.REMOTION_TMP) {
  fs.mkdirSync(process.env.REMOTION_TMP, { recursive: true });
  process.env.TEMP = process.env.TMP = process.env.REMOTION_TMP;
}
fs.mkdirSync(path.dirname(path.resolve(prefix)), { recursive: true });

const { bundle } = await import("@remotion/bundler");
const { renderStill, selectComposition } = await import("@remotion/renderer");
const entryPoint = path.resolve(process.env.REMOTION_ENTRY || "src/index.ts");
const browserExecutable = process.env.CHROME_PATH || null;
const chromiumOptions = { gl: "angle" };
const serveUrl = await bundle({
  entryPoint,
  publicDir: path.resolve("public"),
});
const composition = await selectComposition({
  serveUrl,
  id: compositionId,
  browserExecutable,
  chromiumOptions,
});
const onBrowserLog = (log) => {
  if (log.type === "error" || log.type === "warning") {
    console.log(`[${log.type}]`, log.text.slice(0, 300));
  }
};

for (const frame of frames) {
  if (frame >= composition.durationInFrames) {
    throw new Error(`Frame ${frame} is outside ${compositionId}'s duration (${composition.durationInFrames} frames).`);
  }
  const output = `${prefix}${frame}.jpg`;
  const started = Date.now();
  await renderStill({
    composition,
    serveUrl,
    frame,
    output,
    imageFormat: "jpeg",
    jpegQuality: 88,
    scale,
    browserExecutable,
    chromiumOptions,
    timeoutInMilliseconds: 180000,
    onBrowserLog,
  });
  console.log("still", output, `${((Date.now() - started) / 1000).toFixed(1)}s`);
}
