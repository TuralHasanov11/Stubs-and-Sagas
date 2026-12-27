from __future__ import annotations

import json
import subprocess
import sys
import tempfile
from pathlib import Path

import torch
import torchaudio
from chatterbox.tts_turbo import ChatterboxTurboTTS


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

    output_path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="cartoon-short-voice-") as temp_dir:
        prompt_path = Path(temp_dir) / "reference.wav"
        subprocess.run(
            [
                "ffmpeg", "-y", "-v", "error", "-i", str(reference_path.resolve()),
                "-ar", "24000", "-ac", "1", "-c:a", "pcm_s16le", str(prompt_path),
            ],
            check=True,
        )

        device = "cuda" if torch.cuda.is_available() else "cpu"
        model = ChatterboxTurboTTS.from_pretrained(device=device)
        parts = []
        timings = []
        sample_offset = 0
        sample_rate = model.sr
        for index, segment in enumerate(segments):
            text = (segment.get("say") or segment["text"]).strip()
            print(f"Generating reference-voice segment {index + 1}/{len(segments)}...", flush=True)
            audio = model.generate(text, audio_prompt_path=str(prompt_path)).detach().cpu()
            if audio.ndim == 1:
                audio = audio.unsqueeze(0)
            if audio.ndim != 2 or audio.shape[0] != 1 or audio.shape[1] == 0:
                raise ValueError(f"Voice model returned invalid audio for segment {index + 1}.")

            duration = audio.shape[1] / sample_rate
            if duration > 25:
                raise ValueError(
                    f"Segment {index + 1} is over 25 seconds; split it into shorter sentences "
                    "for reliable alignment."
                )
            timings.append({"offset": sample_offset / sample_rate, "duration": duration})
            parts.append(audio)
            sample_offset += audio.shape[1]
            if index < len(segments) - 1:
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
