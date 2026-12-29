from __future__ import annotations

import hashlib
import json
import subprocess
import sys
import tempfile
from pathlib import Path
from typing import Any

import torch
import torchaudio

MODEL_LABEL = "chatterbox-turbo"


def effective_seed(segment: dict[str, Any]):
    """An explicit integer `seed`, else one derived from the segment text.

    names.py uses the same rule, so `names.py check --fix` can move a failing
    segment to the next seed. Deriving from the text keeps seeds stable when
    segments are added or removed elsewhere in the script.
    """
    if isinstance(segment.get("seed"), int):
        return segment["seed"]
    return int(hashlib.sha256(segment["text"].strip().encode("utf-8")).hexdigest()[:8], 16)


def file_sha256(path: Path):
    digest = hashlib.sha256()
    with open(path, "rb") as handle:
        for block in iter(lambda: handle.read(1 << 20), b""):
            digest.update(block)
    return digest.hexdigest()


def main():
    if len(sys.argv) != 5:
        raise SystemExit(
            "Usage: voice_reference.py <voice-script.json> <reference-audio> "
            "<output-wav> <segment-timings.json>"
        )

    script_path, reference_path, output_path, timings_path = map(Path, sys.argv[1:])
    if not script_path.is_file():
        raise FileNotFoundError(f"Voice script not found: {script_path}")
    if not reference_path.is_file():
        raise FileNotFoundError(f"Reference audio not found: {reference_path}")

    script = json.loads(script_path.read_text(encoding="utf-8"))
    segments = script.get("segments")
    if not isinstance(segments, list) or not segments:
        raise ValueError("The input JSON must contain a non-empty 'segments' array.")
    for index, segment in enumerate(segments, start=1):
        if not isinstance(segment.get("text"), str) or not segment["text"].strip():
            raise ValueError(f"Segment {index} needs a non-empty 'text' string.")
        if "say" in segment and (not isinstance(segment["say"], str) or not segment["say"].strip()):
            raise ValueError(f"Segment {index} 'say' must be a non-empty string when provided.")
        if "seed" in segment and (not isinstance(segment["seed"], int) or isinstance(segment["seed"], bool)):
            raise ValueError(f"Segment {index} 'seed' must be an integer when provided.")

    # Sampling settings: script.json "tts": {"temperature": 0.8, "top_p": 0.95}.
    # Chatterbox-Turbo ignores cfg_weight and exaggeration, so they are not offered.
    tts = script.get("tts", {})
    temperature = float(tts.get("temperature", 0.8))
    top_p = float(tts.get("top_p", 0.95))

    output_path.parent.mkdir(parents=True, exist_ok=True)
    # Each segment's audio is cached under a key built from everything that
    # shapes it. Re-running after `names.py check --fix` regenerates only the
    # segments whose seed or text changed; the rest are reused exactly.
    cache_dir = output_path.parent / ".voice-cache"
    cache_dir.mkdir(exist_ok=True)
    reference_hash = file_sha256(reference_path)

    plan = []
    for segment in segments:
        text = (segment.get("say") or segment["text"]).strip()
        seed = effective_seed(segment)
        key = hashlib.sha256(json.dumps({
            "model": MODEL_LABEL, "text": text, "seed": seed, "temperature": temperature,
            "top_p": top_p, "reference": reference_hash,
        }, sort_keys=True).encode("utf-8")).hexdigest()[:24]
        plan.append((text, seed, cache_dir / f"{key}.wav"))

    model = None
    sample_rate = 0
    parts = []
    timings = []
    sample_offset = 0
    with tempfile.TemporaryDirectory(prefix="cartoon-short-voice-") as temp_dir:
        prompt_path = Path(temp_dir) / "reference.wav"
        for index, (text, seed, cached) in enumerate(plan):
            if cached.is_file():
                audio, sr = torchaudio.load(str(cached))
                print(f"Segment {index + 1}/{len(plan)}: reused from cache (seed {seed}).", flush=True)
            else:
                if model is None:
                    # Load the model only when a segment actually needs generating.
                    from chatterbox.tts_turbo import ChatterboxTurboTTS

                    subprocess.run(
                        [
                            "ffmpeg", "-y", "-v", "error", "-i", str(reference_path.resolve()),
                            "-ar", "24000", "-ac", "1", "-c:a", "pcm_s16le", str(prompt_path),
                        ],
                        check=True,
                    )
                    device = "cuda" if torch.cuda.is_available() else "cpu"
                    model = ChatterboxTurboTTS.from_pretrained(device=device)
                    # numpy 2 turns the loudness-matched sample into float64, which the model refuses: back to float32.
                    match_loudness = model.norm_loudness
                    model.norm_loudness = lambda wav, sr, *a, **k: match_loudness(wav, sr, *a, **k).astype("float32")
                    # Same conditioning as generate(audio_prompt_path=...) applies, done once.
                    model.prepare_conditionals(str(prompt_path), exaggeration=0.0)
                print(f"Generating reference-voice segment {index + 1}/{len(plan)} (seed {seed})...", flush=True)
                torch.manual_seed(seed)
                audio = model.generate(text, temperature=temperature, top_p=top_p).detach().cpu()
                if audio.ndim == 1:
                    audio = audio.unsqueeze(0)
                sr = model.sr
                if audio.ndim != 2 or audio.shape[0] != 1 or audio.shape[1] == 0:
                    raise ValueError(f"Voice model returned invalid audio for segment {index + 1}.")
                torchaudio.save(str(cached), audio, sr)

            if not sample_rate:
                sample_rate = sr
            elif sr != sample_rate:
                raise ValueError("Cached segments have different sample rates; delete voice/.voice-cache.")
            duration = audio.shape[1] / sample_rate
            if duration > 25:
                raise ValueError(
                    f"Segment {index + 1} is over 25 seconds; split it into shorter sentences "
                    "for reliable alignment."
                )
            timings.append({"offset": sample_offset / sample_rate, "duration": duration, "seed": seed})
            parts.append(audio)
            sample_offset += audio.shape[1]
            if index < len(plan) - 1:
                pause = torch.zeros((1, round(sample_rate * 0.18)))
                parts.append(pause)
                sample_offset += pause.shape[1]

    torchaudio.save(str(output_path), torch.cat(parts, dim=1), sample_rate)
    timings_path.write_text(
        json.dumps({"segments": timings}, indent=2) + "\n",
        encoding="utf-8",
    )


if __name__ == "__main__":
    main()
