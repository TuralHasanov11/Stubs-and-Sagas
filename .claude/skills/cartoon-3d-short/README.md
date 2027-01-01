# Claude Animated Shorts

The free Claude skill from the video **"How to Make Viral Animated Shorts Using Claude (Full Workflow)"**.

It makes 55-70 s vertical animated story shorts: 2D characters in a colourful 3D world, with ink outlines, a painted town, lens blur, gliding cameras, a march score and sound effects. Everything is rendered with three.js inside Remotion on your own PC, with no AI video generator.

Proven on **The Bridge That Fell for a Song**, a 67 s short about the 1831 Broughton bridge.

## What's inside
| Path | What it is |
|---|---|
| `SKILL.md` | The skill: the full pipeline, every rule, every fix, and the final look values |
| `templates/bridge/` | The full source of the bridge short: world, characters, ink, lens blur, grade, story/camera, word-by-word captions |
| `templates/outro/` | The "Like and Subscribe" scene that closes every video: the ready `outro.mp4` plus its source (picture, characters, sound, voice line) |
| `templates/audio/` | The synthesized sound: SFX, march music, the mix with ducking and loudness |
| `templates/scripts/` | Local Kokoro/Chatterbox voice generation and Whisper timing, batch stills, side-by-side sheets, shot merge, frame-by-frame QA helpers, and `caption_video.py` (word timing, burning captions onto a finished video, and the check that they are there), `add_outro.py` (adds the closing scene and checks it), and `opening_check.py` (checks the first seconds, and that the character's name is on screen in them) |
| `references/STYLE_BIBLE.md` | The script and visual formula measured from 20 reference shorts |
| `references/reports/` | Seven measured reports: motion, depth, textures, characters, lighting, outlines, grade |
| `references/frames/` | 38 full-size reference frames (540x960) to compare your frames against |
| `references/sheets/` | 20 contact sheets, one per reference short, 60 frames each (1,200 frames) |

## Install
1. Copy this folder to `~/.claude/skills/cartoon-3d-short/` (clone it there, or download the ZIP).
2. Run `npm install`. You need Node.js 20+, Python 3 with numpy and Pillow, and ffmpeg.
3. In Claude Code, say: *"Use the cartoon short skill and make a short about …"*.

Claude then follows `SKILL.md`: topic and facts, then script, then voice, then the shot plan in `story.ts`, then stills, then renders. Agents check your frames against the reports and the frames, and you get the final 2K render and sound mix.

## Local voice and previews

Put a short sentence in each `segments` entry; optional `say` text replaces `text` for speech when a name or phrase needs a pronunciation-friendly spelling:

```json
{
  "segments": [
    { "text": "Seventy-four soldiers crossed the bridge." },
    { "text": "They reached Broughton.", "say": "They reached Braw-ton." }
  ]
}
```

Save this as `voice/script.json`, then run `node scripts/voice.mjs voice/script.json` (default voice: male Kokoro `am_michael`). To use the supplied voice sample, run `node scripts/voice.mjs voice/script.json --reference <skill-root>/references/voices/voice1.mp3`. This clones from the local reference with Chatterbox-Turbo; the audio is not uploaded. Use only a voice you own or have permission to reproduce.

Reference mode requires Python 3.11, `chatterbox-tts`, and its PyTorch/torchaudio dependencies in a Python environment, plus ffmpeg. Set `VOICE_PYTHON` to that environment's Python executable if it is not the system default. The first run downloads model files. The helper creates 48 kHz mono `voice.wav` and word-level `words.json`; hand-review the pronunciation and timing before animating. For batch stills, run `node scripts/stills.mjs <Comp> out/<name>/x_ 100,400 0.5`.

## Notes
- Set `REMOTION_TMP` to a folder on a big drive. Every Remotion bundle copies `public/` (~1.3 GB) into the temp folder.
- Story and characters should always be original. Use reference voices only with permission; use visual references for the look, not the content.

## License
The code and docs are MIT (see `LICENSE`). The reference frames are included for style study only.
