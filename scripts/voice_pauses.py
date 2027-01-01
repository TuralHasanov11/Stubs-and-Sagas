# Adds the silences a script asks for: a segment's "pause" = seconds of silence after that line. The voice starts at once: silence
# before the first word is cut to 0.1 s. Only a script with a "lead" (the second at which the first word is spoken) starts later.
# Only silence changes: the voice is never sped up, stretched or cut. Order of work:
#   1. node scripts/voice.mjs ...                                  makes voice.wav
#   2. caption_video.py align voice.wav script.json raw.json       times every word
#   3. py -3.12 scripts/voice_pauses.py <voice folder> raw.json    puts the pauses in (keeps voice_raw.wav)
#   4. caption_video.py align voice.wav script.json timing.ts      final times, used by captions, picture and sound
import json
import os
import shutil
import sys
import wave

import numpy as np

folder, raw = sys.argv[1], sys.argv[2]
path = lambda n: os.path.join(folder, n)
source = json.load(open(path("script.json"), encoding="utf-8"))
script, lead = source["segments"], float(source.get("lead", 0))
words = json.load(open(raw, encoding="utf-8"))
words = words["words"] if isinstance(words, dict) else words
shutil.copyfile(path("voice.wav"), path("voice_raw.wav"))
with wave.open(path("voice_raw.wav"), "rb") as f:
    par = f.getparams()
    if par.sampwidth != 2:
        raise SystemExit("voice.wav must be 16-bit.")
    x = np.frombuffer(f.readframes(par.nframes), np.int16).reshape(-1, par.nchannels)
sr, at = par.framerate, 0
first = min(w["s"] for w in words)
START = 0.1                                             # breath left before the first word when there is no "lead"
if not lead:
    at = round(max(0.0, first - START) * sr)
out = [np.zeros((round(max(0.0, lead - first) * sr), par.nchannels), np.int16)]
at0 = at / sr
level = np.abs(x.astype(np.int32)).max(1)
for k, seg in enumerate(script):
    if k + 1 < len(script):
        a = max(w["e"] for w in words if w["seg"] == k)
        b = min(w["s"] for w in words if w["seg"] == k + 1)
        # cut at the quietest 10 ms between the two lines, so no breath or word tail is split
        i0, i1, n = round(a * sr), max(round(b * sr), round(a * sr) + sr // 50), sr // 100
        end = min(range(i0, i1 - n + 1, n // 2), key=lambda i: int(level[i:i + n].max())) + n // 2
    else:
        end = len(x)
    out += [x[at:end], np.zeros((round(float(seg.get("pause", 0)) * sr), par.nchannels), np.int16)]
    at = end
y = np.concatenate(out)
with wave.open(path("voice.wav"), "wb") as f:
    f.setparams(par)
    f.writeframes(y.tobytes())
print(f"voice {len(x) / sr:.2f} s -> {len(y) / sr:.2f} s with pauses, first word at {max(lead, first - (0 if lead else at0)):.2f} s")
