# Workshop

## Two routes
- **A, code only (Remotion + React Three Fiber):** sets, light, camera, captions and sound in one TypeScript project, straight to MP4.
  Runs on any recent PC with a decent graphics card.
- **B, full 3D (Blender driven by Python):** bigger worlds, real light and depth. Frames go back to Remotion for captions, dissolves
  and sound. Needs a strong graphics card.

Ask once which one, recommend A when unsure, save it in the rules file. Route B includes everything in A.

## Crew
Claude Code, ElevenLabs (voice, music, effects), an image model (ChatGPT Image or Codex), Whisper, ffmpeg, and Blender for route B.
Explain costs and licences. Install from official sources only, telling the user before each step. Finish with a three-second vertical test
video, a contact sheet of it, and a list of what was installed and what failed.

## Folders
```
videos/<name>/   narration, script notes with sources, voice takes, sound list, picture prompts
out/<name>/      renders and review cuts
upload/<name>/   the final package only
CLAUDE.md        the rules file
.env             keys, filled in by the user
```
One script per shot, so one shot can be re-rendered alone. Back up before big changes.

## Build the base one piece at a time
1. The project and the rules file.
2. One character of the user's own, from simple shapes, seen from four sides.
3. One room, one lamp, a three-second walk with the camera following.
4. The checks in `finish.md`, then a ten-second test with one spoken line.
Only then the first real video. Plan about a week. One request for "the whole system" gives something nobody can judge.
