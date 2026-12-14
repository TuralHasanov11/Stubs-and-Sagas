import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { pipeline } from "@huggingface/transformers";
import { KokoroTTS } from "kokoro-js";

const args = process.argv.slice(2);
const inputArg = args.shift();
let voice = "am_michael";
let referencePath;
while (args.length) {
  const arg = args.shift();
  if (arg === "--reference") {
    referencePath = args.shift();
    if (!referencePath) throw new Error("--reference needs an audio file path.");
  } else if (arg.startsWith("--")) {
    throw new Error(`Unknown option "${arg}".`);
  } else {
    voice = arg;
  }
}

if (!inputArg) {
  console.error("Usage: node scripts/voice.mjs <voice-script.json> [kokoro-voice] [--reference audio-file]");
  process.exit(1);
}

const inputPath = path.resolve(inputArg);
const outputDir = path.dirname(inputPath);
const voicePath = path.join(outputDir, "voice.wav");
const wordsPath = path.join(outputDir, "words.json");
const sourcePath = path.join(outputDir, ".voice-24000.wav");
const convertedPath = path.join(outputDir, ".voice-48000.wav");
const segmentPath = path.join(outputDir, ".voice-segments.json");

function runFfmpeg(args, label) {
  const result = spawnSync("ffmpeg", args, { maxBuffer: 16 * 1024 * 1024 });
  if (result.error) throw new Error(`${label}: ${result.error.message}`);
  if (result.status !== 0) {
    throw new Error(`${label}: ${result.stderr?.toString("utf8") || `ffmpeg exited ${result.status}`}`);
  }
  return result.stdout;
}

function writePcm16Wav(filePath, samples, sampleRate) {
  const data = Buffer.alloc(samples.length * 2);
  for (let i = 0; i < samples.length; i++) {
    const sample = Math.max(-1, Math.min(1, samples[i]));
    data.writeInt16LE(Math.round(sample * (sample < 0 ? 32768 : 32767)), i * 2);
  }

  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(data.length, 40);
  fs.writeFileSync(filePath, Buffer.concat([header, data]));
}

function spokenWords(text) {
  const tokens = text.toLocaleLowerCase("en").match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu) ?? [];
  const numberWords = new Map([
    ["zero", 0], ["one", 1], ["two", 2], ["three", 3], ["four", 4], ["five", 5],
    ["six", 6], ["seven", 7], ["eight", 8], ["nine", 9], ["ten", 10],
    ["eleven", 11], ["twelve", 12], ["thirteen", 13], ["fourteen", 14],
    ["fifteen", 15], ["sixteen", 16], ["seventeen", 17], ["eighteen", 18],
    ["nineteen", 19], ["twenty", 20], ["thirty", 30], ["forty", 40],
    ["fifty", 50], ["sixty", 60], ["seventy", 70], ["eighty", 80], ["ninety", 90],
  ]);
  const normalized = [];

  for (let i = 0; i < tokens.length; i++) {
    const value = numberWords.get(tokens[i]);
    if (value === undefined && !/^\d+$/.test(tokens[i])) {
      normalized.push(tokens[i]);
      continue;
    }

    if (/^\d+$/.test(tokens[i])) {
      normalized.push(`number:${Number(tokens[i])}`);
      continue;
    }

    let number = value;
    if (value >= 20 && value % 10 === 0 && numberWords.has(tokens[i + 1]) &&
        numberWords.get(tokens[i + 1]) < 10) {
      number += numberWords.get(tokens[++i]);
    }
    normalized.push(`number:${number}`);
  }
  return normalized;
}

function compareTranscript(expected, actual) {
  const expectedWords = spokenWords(expected);
  const actualWords = spokenWords(actual);
  const commonLength = Math.min(expectedWords.length, actualWords.length);
  let firstMismatch = commonLength;
  for (let i = 0; i < commonLength; i++) {
    if (expectedWords[i] !== actualWords[i]) {
      firstMismatch = i;
      break;
    }
  }

  if (firstMismatch === expectedWords.length && firstMismatch === actualWords.length) return;
  console.warn("\nReview required: Whisper's transcript differs from the intended narration.");
  console.warn(`Expected: ${expected}`);
  console.warn(`Heard:    ${actual}`);
  console.warn("Whisper often mishears rare names, so a name here is not proof of an error.");
  console.warn("Run `python scripts/names.py check voice/script.json` for the name check, then review words.json timings.");
}

function runVoiceReference(scriptPath, reference, outputPath, segmentsPath, expectedSegmentCount) {
  const helperPath = fileURLToPath(new URL("./voice_reference.py", import.meta.url));
  const python = process.env.VOICE_PYTHON || (process.platform === "win32" ? "py" : "python3");
  const result = spawnSync(python, [helperPath, scriptPath, reference, outputPath, segmentsPath], {
    stdio: "inherit",
    maxBuffer: 16 * 1024 * 1024,
  });
  if (result.error) throw new Error(`Reference voice generation: ${result.error.message}`);
  if (result.status !== 0) throw new Error(`Reference voice generation exited with status ${result.status}.`);
  const metadata = JSON.parse(fs.readFileSync(segmentsPath, "utf8"));
  if (!Array.isArray(metadata.segments) || metadata.segments.length !== expectedSegmentCount) {
    throw new Error("Reference voice helper returned an unexpected number of segment timings.");
  }
  for (const [index, segment] of metadata.segments.entries()) {
    if (!Number.isFinite(segment.offset) || segment.offset < 0 ||
        !Number.isFinite(segment.duration) || segment.duration <= 0 || segment.duration > 25) {
      throw new Error(`Reference voice helper returned invalid timing for segment ${index + 1}.`);
    }
  }
  return metadata.segments;
}

try {
  const script = JSON.parse(fs.readFileSync(inputPath, "utf8"));
  if (!Array.isArray(script.segments) || script.segments.length === 0) {
    throw new Error("The input JSON must contain a non-empty 'segments' array.");
  }

  for (const [index, segment] of script.segments.entries()) {
    if (typeof segment.text !== "string" || !segment.text.trim()) {
      throw new Error(`Segment ${index + 1} needs a non-empty 'text' string.`);
    }
    if (segment.say !== undefined && (typeof segment.say !== "string" || !segment.say.trim())) {
      throw new Error(`Segment ${index + 1} 'say' must be a non-empty string when provided.`);
    }
  }

  // Compare Whisper with the real spelling, not the respelling: hearing "Prometheus"
  // is a good sign; a respelling like "pruh-meeth-ee-us" never matches word for word.
  const expectedText = script.segments.map((segment) => segment.text.trim()).join(" ");
  const generatedSegments = [];
  if (referencePath) {
    generatedSegments.push(...runVoiceReference(
      inputPath,
      path.resolve(referencePath),
      sourcePath,
      segmentPath,
      script.segments.length,
    ));
  } else {
    console.log("Loading local Kokoro TTS model (first run downloads model files)...");
    const tts = await KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX", {
      dtype: "q8",
      device: "cpu",
    });
    if (!(voice in tts.voices)) {
      throw new Error(`Unknown Kokoro voice "${voice}". Available voices: ${Object.keys(tts.voices).join(", ")}`);
    }

    const pieces = [];
    let sampleOffset = 0;
    let sampleRate;
    for (const [index, segment] of script.segments.entries()) {
      const spokenText = (segment.say ?? segment.text).trim();
      console.log(`Generating segment ${index + 1}/${script.segments.length}...`);
      const audio = await tts.generate(spokenText, { voice });
      if (!audio.audio.length || !Number.isFinite(audio.sampling_rate) || audio.sampling_rate <= 0) {
        throw new Error(`Kokoro returned invalid audio for segment ${index + 1}.`);
      }
      if (sampleRate !== undefined && sampleRate !== audio.sampling_rate) {
        throw new Error("Kokoro returned inconsistent sample rates between segments.");
      }
      sampleRate = audio.sampling_rate;
      const duration = audio.audio.length / sampleRate;
      if (duration > 25) {
        throw new Error(`Segment ${index + 1} is over 25 seconds; split it into shorter sentences for reliable alignment.`);
      }
      generatedSegments.push({ offset: sampleOffset / sampleRate, duration });
      pieces.push(audio.audio);
      sampleOffset += audio.audio.length;
      if (index < script.segments.length - 1) {
        const pause = new Float32Array(Math.round(sampleRate * 0.18));
        pieces.push(pause);
        sampleOffset += pause.length;
      }
    }

    const samples = new Float32Array(pieces.reduce((length, part) => length + part.length, 0));
    let offset = 0;
    for (const piece of pieces) {
      samples.set(piece, offset);
      offset += piece.length;
    }
    writePcm16Wav(sourcePath, samples, sampleRate);
  }
  runFfmpeg([
    "-y", "-v", "error", "-i", sourcePath, "-ar", "48000", "-ac", "1",
    "-c:a", "pcm_s16le", convertedPath,
  ], "Converting voice to 48 kHz");
  fs.renameSync(convertedPath, voicePath);
  fs.rmSync(sourcePath, { force: true });
  fs.rmSync(segmentPath, { force: true });

  console.log("Loading local Whisper word-timing model (first run downloads model files)...");
  const transcriber = await pipeline("automatic-speech-recognition", "Xenova/whisper-tiny.en", {
    device: "cpu",
    dtype: "q8",
  });
  const pcm = runFfmpeg([
    "-v", "error", "-i", voicePath, "-ar", "16000", "-ac", "1", "-f", "f32le", "-",
  ], "Preparing audio for Whisper");
  if (pcm.length === 0 || pcm.length % 4 !== 0) {
    throw new Error("ffmpeg returned invalid 16 kHz audio for Whisper.");
  }
  const samples16k = new Float32Array(pcm.length / 4);
  for (let i = 0; i < samples16k.length; i++) samples16k[i] = pcm.readFloatLE(i * 4);

  const words = [];
  const transcripts = [];
  for (const [segmentIndex, segment] of generatedSegments.entries()) {
    const startSample = Math.round(segment.offset * 16000);
    const endSample = Math.round((segment.offset + segment.duration) * 16000);
    const audio = samples16k.slice(startSample, endSample);
    const result = await transcriber(audio, {
      sampling_rate: 16000,
      return_timestamps: "word",
    });
    if (!result || !Array.isArray(result.chunks) || result.chunks.length === 0) {
      throw new Error(`Whisper did not return word-level timestamps for segment ${segmentIndex + 1}.`);
    }
    transcripts.push(result.text);
    for (const [wordIndex, chunk] of result.chunks.entries()) {
      const [start, end] = chunk.timestamp ?? [];
      if (typeof start !== "number" || typeof end !== "number" || !Number.isFinite(start) ||
          !Number.isFinite(end) || start < 0 || end < start || !chunk.text.trim()) {
        throw new Error(`Whisper returned an invalid timestamp for segment ${segmentIndex + 1}, word ${wordIndex + 1}.`);
      }
      words.push({ w: chunk.text.trim(), s: start + segment.offset, e: end + segment.offset });
    }
    console.log(`Aligned segment ${segmentIndex + 1}/${generatedSegments.length}.`);
  }

  fs.writeFileSync(wordsPath, `${JSON.stringify(words, null, 2)}\n`, "utf8");
  compareTranscript(expectedText, transcripts.join(" "));
  console.log(`Wrote ${voicePath} (48 kHz mono) and ${wordsPath} (${words.length} timed words).`);
} catch (error) {
  fs.rmSync(sourcePath, { force: true });
  fs.rmSync(convertedPath, { force: true });
  fs.rmSync(segmentPath, { force: true });
  throw error;
}
