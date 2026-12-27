// Writes the beat times of a short (its stage.ts BEATS and TOTAL) to a JSON file, so sound and picture share one source.
//   node scripts/beats.mjs src/videos/<name>/stage.ts out/<name>/audio/beats.json
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
const [src, out] = process.argv.slice(2);
if (!src || !out) { console.error("Usage: node scripts/beats.mjs <stage.ts> <beats.json>"); process.exit(1); }
const tmp = path.resolve(path.dirname(out), ".beats.mjs");
await build({ entryPoints: [src], bundle: true, platform: "node", format: "esm", outfile: tmp, logLevel: "error" });
const m = await import(pathToFileURL(tmp).href);
fs.writeFileSync(out, JSON.stringify({ total: m.TOTAL, ...m.BEATS }, null, 1));
fs.rmSync(tmp);
console.log(`wrote ${out}: ${m.TOTAL} frames`);
