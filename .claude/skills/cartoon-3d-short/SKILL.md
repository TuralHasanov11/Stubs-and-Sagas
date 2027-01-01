---
name: cartoon-3d-short
description: Make a vertical cartoon story short (as long as the story needs, under the 3-minute YouTube Shorts limit, with word-by-word English captions) in the "2D characters in a colourful 3D world" style (flat bean-head cartoon cards with ink outlines, painted 3D town/world with black ink lines, saturated sky, depth-of-field backgrounds, gliding cameras, voice narration, synthesized SFX + march-style music), rendered with three.js inside Remotion. New shorts use the "Saga style" (fixed character designs, posable bodies, real fights, light on the figures; approved 2026-12-27), first proven on the bridge short (2026-10-31). Use when the user asks for another video "like the bridge video", "like the soldiers/bridge short", "in that cartoon 3D style", a history/science story short with cartoon characters in 3D, or says "use the cartoon short skill".
---

# Cartoon 3D story short (three.js + Remotion)

**New shorts use the "Saga style" below**, with `src/videos/thor_test/` as the example code.

First example, in the older look: **The Bridge That Fell for a Song**. It is an original 67 s short about the 1831 Broughton bridge and 74 soldiers marching in step.
- Code: `src/videos/bridge/` of your Remotion project (composition `BridgeShort`, 1080x1920, 30 fps).
- Script, voice and sound: `~/bridge-short/`.
- Style research: `references/`.

The style reference is a channel studied privately (`references/`: STYLE_BIBLE.md, reports/*.md, frames/).
- Those videos are private study material. Never upload, publish or send them.
- Never copy their scripts, characters or shots. Story, characters and voice are always OUR OWN.
- Never say the channel's name in a voice-over or description.

User rules that apply:
- **Captions are mandatory in every video, without exception.** Word-by-word, in the reference style, always in English (see step 9). A video without captions from the first word to the last is unfinished: never deliver it, never call it final, and never skip captions to save time. The gate in step 11 proves they are there.
- **Every video ends with the "Like and Subscribe" scene, without exception** (see step 12). A video without it is unfinished.
- No other labels or on-screen text, apart from that closing scene.
- **English is the only video language:** one English voice, one English caption track, one final mp4. Never generate, plan or offer voices, dubs, captions or video versions in other languages. German, Russian and Turkish are used only for the YouTube title and description, which the `generate-video-title` and `generate-video-description` skills write.
- Length follows the story. A Short may run past 80 s, but must stay under YouTube's 3-minute Shorts limit (aim for at most 170 s including the 4.4 s closing scene).
- Never speed up the voice or squeeze its pauses to hit a length. If the story runs too long, cut lines from the script.
- Voice: one steady tone.
- Jokes are researched real facts.
- Standard mix: music +3 dB, SFX -6 dB, voice unchanged.
- Final export 2K vertical: 1440x2560, `--scale 1.3333`.
- Opus max verifies every check.
- Save after every step.
- **Every video opens on the craziest moment of its story** (approved 2026-12-27, see "The opening" below). The picture must be clear even with the sound off. **Voice and captions start at once** (owner's rule, 2026-12-30): the first caption is on screen in the first frame, never after a silent second. **The opening line names its character** (owner's rule, 2027-01-01): "Zeus asked for this.", not "To be fair, he asked for this."
- Every published video is delivered with a thumbnail (see step 13), and with 3 titles and a description in four languages (see step 14).
- "Just do it" once the script is approved.

## Saga style: the default for every new short (the owner approved it on 2026-12-27)
Example to copy: `src/videos/thor_test/` (Thor against Hrungnir, a private test: copy its code, never publish or re-use
its story or video). Finished shorts stay as they are: never restyle or re-render them. Where an older bridge rule below
disagrees with this section, this section wins.

| Part | File | What it does |
|---|---|---|
| Character bible | `src/cast/bible.ts` | ONE fixed design per figure: look, props, size, what must stay (`keep`), what to avoid (`never`), source. Import figures from here, never redraw one inside a video folder |
| Body | `src/cast/rig.ts` | Skeleton with bending arms and legs, faces, drawing helpers |
| Acting | `src/cast/actions.ts` | `POSE` library, `play` (poses over time), `run`, `walk`, `alive` (breathing, blinking), `mustTouch` |
| Light on figures | `src/cast/light.ts` | Scene colour, bright edge light, one local light (fire, lightning), white hit flash |
| Cards and effects | `src/cast/cards.ts` | `CardStage` draws everything flat; `burstCard`: hit, ring, dust, stones, sparks, stars, speed |
| Story of the example | `thor_test/stage.ts` | Beats, who does what when, flying props, effects, light, camera. This is the file you rewrite most |
| Place of the example | `thor_test/world.ts` | Sky, weather, ground, scenery |

**Figures**
- Keep each figure recognisable by its silhouette and its own object (Thor's short hammer, Zeus's bolt, Odin's hat, one
  eye and raven). Designs come from the myths, with a source, never from films, comics or games.
- A figure that is not in the bible yet: look up its attributes, add it to `bible.ts`, run
  `node scripts/cast_sheet.mjs cast out/cast/cast.png`, look at it, and send the sheet to the owner. Wait for their OK
  before animating it. Figures already in the bible need no new approval.
- After changing a pose run `node scripts/cast_sheet.mjs poses out/cast/poses.png`. Hands and props must not cover eyes or
  mouth (use `front` and `elbow`), and feet stand on the ground.

**Movement**
- Everyone on screen does something, also the one who is not speaking: reacts, pulls, looks, breathes.
- A blow has five parts: ready, wind-up (held 8-12 frames), strike (2 frames), contact (3 frames frozen), and a reaction
  bigger than the blow. Flash, ring, debris, camera kick and sound all start on the contact frame.
- Compute contacts, do not guess them: take the prop's position from the hand (`tipOf`, `handOf`) and prove each hit and
  grip with `mustTouch`. If it stops the video with "contact missed", move the figure; do not widen the limit.
- The hit lands 0.1-0.2 s before the word that names it. Never narrate what the picture already shows.
- Follow the action with the camera. When the voice names a thing, that thing is in the picture. No glide over empty
  ground: keep opponents about 8 m apart, and let the camera fly with a thrown object.
- Long glides, few cuts. Lightning or a dust cloud (at most 0.4 s of full cover) can hide a change of place.

**Light:** two or three clearly different light moods per short (`lights.ts`: golden, storm, day). Strong figures get edge
light plus one local light. White flashes at most 0.55 strong, for 4 frames.

**Lessons from the Sekhmet short** (`src/videos/sekhmet/`, the first published-style short in this look; good second example):
- Camera: a push straight in hardly moves the background. Add a slow arc of the lens around the figures to every shot (`arc` in its
  `stage.ts`): the background slides behind them and no hold looks still.
- `arms()` in its `stage.ts` picks the elbow side, so that arms do not cross faces. Use it for every figure.
- An action must read without words: "drinking" first looked like swimming, until a big tongue and a stained chin were added.
- No drawn letters in the picture either: sleep is shown with a snore bubble, not with "Z".
- Egyptian figures (Ra, Hathor, Sekhmet, Shu, Geb, Nut, four humans, the heavenly cow) are in `src/cast/egyptians.ts`.
  `node scripts/cast_sheet.mjs cast <out.png> ra,hathor` draws only the named figures.
- Voice: a failing name is best fixed by recording 2-3 spellings with 2 seeds each and reading their sounds. Taken from cache, joining takes seconds.

**Speed:** the time of a frame is almost only the number of pixels painted for cards. Always draw through `CardStage`, and
give every glow, shadow and trail a small `max` (256-512). At 1440x2560 expect 0.3-0.9 s per frame on this PC. If it is
much slower, count the painted pixels first; the graphics card and the scenery were not the cause last time.

## The opening: craziest moment first, explained later
Most people decide in the first seconds, often with the sound off. So the video starts in the middle of its strangest
moment, and then goes back to explain how it came to that.

| Time | What happens |
|---|---|
| 0-3 s | The craziest moment, already moving in the first frame, with its sound effects. The narrator starts at once with ONE short line about it that starts with the character's name ("Thor is losing to a leg."), so the first caption, on screen from the first frame, is that name. The line adds what the picture cannot say, or makes it funnier; it never describes the picture |
| about 3-4.5 s | Hard cut before the outcome is visible, back to the beginning of the story |
| later | The story reaches that moment again, from another camera, and now we see how it ends |

**Choosing the moment** (before the script is written):
- Write down three candidates from the sources. For each: what is seen, what is strange about it, what question it raises.
- Take the one a stranger understands without words. One clear action, one or two main figures, impossible or absurd at first
  sight. A god standing, talking or posing is never an opening; neither is a landscape.
- It must really happen in the myth or the history, at the place in the story where we return to it.
- It must not give away the ending or the last joke. Thor under the giant's leg: yes. The baby who lifts it: no.
- Put the chosen moment, its opening line, the other two and the reason in `SCRIPT.md`, and show them with the script when you ask for approval.

**Writing the line: the name comes first**
- Shape: [name] + [what is strange]. "Zeus asked for this." "Thor is losing to a leg." Captions show one word at a time, so only a
  name at the very start is on screen in the first second. At most one short word may stand before it ("Poor Zeus", "The Minotaur").
- Name the figure the opening moment is about. With two figures, start with the one more people know.
- Use the name people know, as written in `src/cast/` and the story. If history left no name, use what they were: "Seventy-four
  soldiers ...".
- If a draft starts with "he", "she", "they", "somebody", "this is" or a run-up such as "To be fair" or "Believe it or not", put the
  name in that place and cut the run-up.
- The voice must say the name correctly here above all: give segment 1 a `say` spelling when the name needs one. The caption keeps the
  normal spelling from `text`.

**Making it**
- Script: the opening line is segment 1 and starts with the name. Do not add a `lead` to `voice/script.json`: without it `voice_pauses.py` cuts the silence
  before the first word to 0.1 s, so the voice starts at once. (`lead` = seconds of silence before the first word; only if the owner
  asks for it.) Segment 1 gets a `pause` of about 0.4-1.0, so the picture has a moment alone after the line.
- Segment 2 starts the story. A short bridge is fine ("It started with a horse race."), "let me explain" is not.
- Picture: `OPENING` in `stage.ts` (example in `thor_test`). It shows the real story moment early (`from`, `len`) through its own
  camera (`cam`), so nothing is animated twice. Set `back: OPENING.len`, call `setOpening(true)` in the main composition, and
  let the story's own first beat start at `OPENING.len`. `T("...")` also counts the words of the opening line: use its second
  argument when the same words come again.
- Camera: closer or from another side than the later shot, all main figures inside the picture, a slow push in. The
  strange thing sits in the middle, above the caption band.
- Sound: `beats.mjs` passes the opening on, and `saga_audio.py` plays that moment's effects early by itself. Give the opening
  its own music section in `SEC`, and let the music change at the cut.
- When the story gets back there, do not repeat the opening line. Go on to the outcome.

**Checking it** (before the rest is animated, and again on the final video):
- Render the opening as a moving test and run `py -3.12 scripts/opening_check.py <video> out/<name>/opening/sheet.jpg --words src/videos/<name>/timing.ts --name "Zeus"`
  with the name from the opening line. It must print `PASS`; `name` in its answer means the name is missing or comes after 0.6 s: rewrite the line.
- Then look at the sheet as a stranger would and write one sentence: who is there, and what is strange? If that sentence
  needs the script, change the camera, the pose or the moment.

## Pipeline
1. **Topic and facts.** Pick one surprising true story with a physical cause and effect (it should be visual), plus a simple everyday analogy that explains it.
   - Write the facts with their source at the top of `SCRIPT.md`.
2. **Script** (natural speaking pace; length set by the story, under 3 minutes). Beat formula from the bridge short:
   - **Hook:** the opening described above: the craziest moment as a picture, with one short line about it that starts with the character's name. Pick the moment before you write the rest.
   - **Setting:** year, place, pride.
   - **Action:** escalation over three or four beats, each a little bigger.
   - **Snap:** the moment it breaks. Usually this is where the opening's moment comes back, this time with its outcome.
   - **Deadpan double line:** "Luckily ... / Unluckily ...".
   - **Explanation:** one physics idea through an everyday analogy (the kid on a swing).
   - **Consequence:** the rule it created.
   - **Callback twist:** the ending.
   - Never describe on screen what the viewer already sees.
   - Leave room for action: a segment in `voice/script.json` may have `"pause": 1.3`, the seconds of silent action after that line. Use it around the big moments, about 0.3-1.6 s each.
3. **Voice.** Record or generate `voice.wav`, then make its word timings `words.json` (any speech-to-text with word times).
   - For local narration, save a JSON script at `voice/script.json` with `segments`, each containing one short sentence in `text` and optional `say` (alternate spoken wording/pronunciation). Run `node scripts/voice.mjs voice/script.json [kokoro-voice]`; it writes `voice.wav` (48 kHz mono) and `words.json` in the same folder using Kokoro TTS and local Whisper.
   - If the skill includes `references/voices/voice1.mp3`, use it as the default narrator reference: run `node scripts/voice.mjs voice/script.json --reference <skill-root>/references/voices/voice1.mp3`. Reference mode uses local Chatterbox-Turbo voice cloning and Whisper alignment; it does not upload the sample. Use only a voice the user owns or has permission to reproduce.
   - Reference mode needs Python 3.11 with `chatterbox-tts`, PyTorch, torchaudio, and ffmpeg in a separate environment. Set `VOICE_PYTHON` to that environment's Python executable when it is not the system default. If the reference model or dependencies are unavailable, report the blocker and ask before falling back to Kokoro's male `am_michael` preset.
   - Without a supplied reference, default to the male Kokoro voice `am_michael` (not `af_heart`); an explicitly requested Kokoro voice may override it.
   - The first run downloads the selected speech model and Whisper model. Install ffmpeg and run the command from the project root.
   - Treat the generated transcript and timings as a draft: the helper warns if the transcript differs from the requested speech, but always hand-check pronunciation and every word boundary before animating.
   - Recording your own voice and aligning it with another speech-to-text tool remains supported. Put audio and timings in the project folder, e.g. `~/bridge-short/voice/`.
   - **Caption timings:** once the voice is final, run `python scripts/caption_video.py align voice/voice.wav voice/script.json src/videos/<name>/timing.ts`. It finds every script word in the sound itself, so it is more exact than Whisper's words.json and keeps the script's spelling of names. Use these times for the animation too. It needs the same Python as voice cloning (torch, torchaudio, numpy, Pillow); set `TORCH_HOME` to a drive with space (360 MB model, first run only).
   - **Silences** (always run this step: it also makes the voice start at once): align the new voice to `raw.json`, run `py -3.12 scripts/voice_pauses.py out/<name>/voice out/<name>/voice/raw.json`, then align the new voice.wav to `timing.ts`. It adds silence between lines and trims the silence before the first word; the voice itself is never changed.
   - A sentence marked `LISTEN` in its table is probably not spoken as written: listen and fix it before going on.
   - Everything is timed to that file. It must come from the exact voice.wav that goes into the mix. If the voice is edited after alignment (trimmed, re-cut), run the alignment again on the edited file; old timings drift and the captions and shots go out of sync.
   - Keep the voice at its natural speed. Never apply a tempo change (no rubberband/atempo speed-up).
4. **Shot plan** in `stage.ts`: copy `src/videos/thor_test/` to `src/videos/<name>/` and rename. Register `<Name>` (1080x1920, for checks) and `<Name>2K` (1440x2560, for the final) in `src/index.ts`, as for Egypt. Sound goes in `public/<name>/`.
   - Rewrite the beats (`T("words")` finds the time of a phrase), the actors, flying props, bursts, `CAM` keys, `KICK` and `dofAt`. The scenery goes in `world.ts`.
   - Render the first 10 seconds as a moving test (`npx remotion render src/index.ts <Name> out/<name>/test10.mp4 --frames=0-299 --scale 0.5 --gl=angle --concurrency=1`) and fix stiff or unclear moments before you build the rest.
   - Every visual reaction lands 0-3 frames before its word.
   - Keep the caption band (about 64-76 % of the frame height) clear of the key action, such as a prop being handed over or a face reacting. Characters' lower bodies may sit behind it, as in the reference.
5. **World.**
   - `lights.ts`: LIGHTS plus the LOOK sky/river/cloud palette per light.
   - `shade.ts`: two-tone shading and `untone()`.
   - `build.ts`: town, houses and Kenney CC0 kit props, recoloured, with sight-line culling of anything blocking a camera.
   - `paint.ts`: HD Canvas2D painted textures with seams painted in as dark tints.
   - `world.ts`: sky shader, fog = horizon colour, river, per-frame posing, sun frozen per shot and camera-relative.
6. **Characters:** from `src/cast/`, see "Saga style" above. (`toon.ts`, `cast.ts` and `cardshade.ts` in `templates/bridge/` belong to the old look; do not use them for new shorts.)
7. **Post** (`ThorTest.tsx` in the Saga style, `Bridge.tsx` in the old one, + `ink.ts` + `lensblur.ts` + `grade.ts`).
   - Composer order: ink → lens pre → lens main → bloom → NEUTRAL tone map → grade (MSAA 4).
   - Every pixel parameter scales with output height / 1920.
8. **Sound** (`~/bridge-short/audio/`: timeline.py, sfx_gen.py, sfx.py, music.py, instruments.py, dsp.py, mix.py).
   - Saga style: copy `templates/audio/saga_audio.py`, `dsp.py`, `instruments.py` and `sfx_gen.py` to `out/<name>/audio/`. First run `node scripts/beats.mjs src/videos/<name>/stage.ts out/<name>/audio/beats.json`, so every effect uses the picture's own beat times. Run both again after any timing change, then copy mix.wav to `public/<name>/`.
   - Event table → synthesized SFX plus an original score ducked under the voice.
   - Output: mix.wav (48 kHz, exact length), stems and cues.md.
   - Lock the picture's time constants before the sound is made. Any later timing change means re-running the sound.
9. **Captions** (mandatory; `Captions.tsx` + `timing.ts`, already wired into `ThorTest.tsx`, an overlay above the 3D canvas, so ink, lens blur and grade never touch it).
   - Keep `<Captions />` as the last layer of the composition when you rename or rewrite that file. The template stops the render while `timing.ts` is empty or the font is missing: fill in the timings, never remove the component.
   - Font: `public/prometheus/caption.ttf` (Arial Black). If `public/` is copied to another machine or a cloud workspace, the font must go with it.
   - Source: `timing.ts`, made from the final voice in step 3. Show the words exactly as spoken in the script, with the script's spelling and capitals.
   - Style, from the reference frames: one word at a time, white (#FFFFFF), bold heavy sans-serif, thin black outline, no box or shadow, centred horizontally, text centre at about 70 % of the frame height, letters about 3.5 % of the frame height tall. The reference measures the caption at rows 662-694 of 960 and 874-934 of 1280.
   - Timing: the first caption, the character's name, is on screen from frame 0. Every other word appears on its start frame and stays until the next word starts (hard swap, no fade, no pop animation). Hold the last word until the voice ends. In a silent action pause the word leaves the screen about 0.5 s after it was said (already in the example's `Captions.tsx`).
   - Words shorter than 6 frames (0.2 s), usually "a", "of", "to", "the": join them with the next word, so 2-3 words show together. Never show more than 3 words at once.
   - Keep punctuation off, except apostrophes and question marks.
   - Every pixel size scales with output height / 1920, like the post effects.
   - Check: render stills at 3-4 caption changes and compare them with `references/frames/` in a side-by-side sheet.
10. **Look checks.** Run `node scripts/stills.mjs <Comp> out/<name>/x_ 100,400 0.5` to render several frames from any composition in one bundle.
   - Set `REMOTION_ENTRY=src/sandboxes/<n>/index.tsx` to render a sandbox copy instead of the main project entry. `node scripts/bridge-stills.mjs out/<name>/x_ 100,400 0.5` remains available for `BridgeShort` sandboxes.
   - Set `REMOTION_TMP` to a folder on a drive with enough free space before rendering; set `CHROME_PATH` to use an installed browser instead of Remotion's managed browser.
   - Make side-by-sides against reference frames with `python scripts/sbs_sheet.py out.jpg --ours ... --ref ...`.
   - Send them to an Opus max verifier: 1-3 images, a ≤200-word verdict.
11. **Final render.**
    - On this PC: `bash scripts/render_chunks.sh src/index.ts <Name>2K out/<name>/render/v1 <total frames> out/<name>/audio/mix.wav`, in the background. It renders in chunks, joins them and adds the sound.
    - By hand: `npx remotion render src/index.ts <Comp> out/<name>/video.mp4 --codec h264 --crf 16 --scale 1.3333`, then mux with `-map 0:v:0 -map 1:a:0` (Remotion writes a silent audio track).
    - QA: `python scripts/short_qa.py final.mp4 out/<name>/qa shots.json` checks every frame for black, white, frozen and pop frames, plus loudness and sheets.
    - **Motion check (required, before the outro):** `py -3.12 scripts/motion_qa.py final.mp4`. Targets: almost still under 20 %, camera moving over 45 %, separate movement over 55 %. On `LOOK AGAIN`, fix the still spans it lists; if a calm moment is on purpose, say so in the delivery message.
    - **Opening check (required, before the outro):** `py -3.12 scripts/opening_check.py final.mp4 out/<name>/opening/sheet.jpg --words src/videos/<name>/timing.ts --name "<name in the opening line>"` must print `PASS`, and the sheet must be clear without words. Without `--name` the name is not checked, and the opening check does not count as done.
    - Look at the whole video as contact sheets, 4 frames per second: no empty frames, covered faces, figures cut by the edge, or hits that miss.
    - **Caption gate (required, also for cloud renders):** `python scripts/caption_video.py check final.mp4 voice/script.json`. It looks for every caption on screen and must print `PASS`. If it prints `FAIL`, the video is not finished.
    - **Rescue without a 3D re-render:** `python scripts/caption_video.py burn final.mp4 voice/script.json final_captioned.mp4` times the words from the video's own sound, draws the same captions onto it, copies the sound untouched and runs the gate. Use it only on a video that has no captions yet, or they will be doubled.
    - Fix anything it finds, then run a deep Opus audit.
12. **Like and Subscribe outro (required, always the last step of the edit, also for cloud renders).**
    - `python scripts/add_outro.py add final.mp4 final_outro.mp4` appends the ready-made scene `templates/outro/outro.mp4`, matches size, frame rate, colour range and loudness, and runs its gate. It must print `PASS`. Do it once, after the caption gate passed on the story; running it twice adds the scene twice. `add_outro.py check <video>` repeats the gate alone.
    - The scene (4.4 s, channel-banner style): SAGA MINUTES title, LIKE and SUBSCRIBE buttons, the four banner characters. The Viking's hammer hits LIKE and Zeus's bolt hits SUBSCRIBE on the spoken words "Like, and subscribe, for more Saga Minutes."
    - Use the same file in every video so the channel stays recognisable: do not redraw it, re-voice it or leave it out. Do not write "like and subscribe" into the story script as well, and do not add word captions over it, because its buttons and title already show the words.
    - Let the story finish first: keep the last line and about 1 s of its picture before the outro.
    - To change the scene (only when the user asks): edit `templates/outro/` (`Outro.tsx` picture and timing, `figures.ts` characters, `outro_audio.py` sound, `voice.wav` line), then from the project root:
      `python <skill-root>/templates/outro/outro_audio.py out/outro/mix.wav`,
      `npx remotion render <skill-root>/templates/outro/index.tsx SagaOutro out/outro/video.mp4 --codec h264 --crf 14`,
      `ffmpeg -i out/outro/video.mp4 -i out/outro/mix.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 320k -movflags +faststart <skill-root>/templates/outro/outro.mp4`.
      `LIKE_AT`, `SUB_AT` and `NAME_AT` in `Outro.tsx` and the times at the top of `outro_audio.py` must stay the same as the spoken words.
13. **Thumbnail (required for every video that will be published; skip it for private tests).** One 1080x1920 picture, the same for YouTube and Instagram.
    - Pick the strongest moment of the story, usually the same one as the opening, so people see at once what they clicked on: one big figure (at most two) with a clear face and a strong pose. Do not take a frame of the video as it is. In `stage.ts` fill in `THUMB`: the time (light and sky), the figures with their own exaggerated pose, and a close camera. Leave the top 45 % free for the words, and keep the prop that tells the story inside the picture. Example: `THUMB` and `ThorTestThumb` in `src/videos/thor_test/`.
    - Register `<Name>Thumb` (1 frame, 1080x1920) and render it: `npx remotion still src/index.ts <Name>Thumb out/<name>/thumb/still.png --gl=angle`.
    - Add 2-4 words: `py -3.12 scripts/thumbnail.py out/<name>/thumb/still.png "TWO TO FOUR WORDS" out/<name>/thumb/thumbnail.jpg --accent WORD`. The words add to the title instead of repeating it, and must be true to the story. English only.
    - Look at the picture and at `thumbnail_check.jpg` (phone size and Instagram's 3:4 grid). At phone size you must see at once who it is, what is happening, and read the words. Move the camera and render again until that works.
    - For `metadata.json`, note `thumbnailMs`: the moment of the finished video that looks most like the thumbnail, in milliseconds.
14. **Titles and description (required for every video that will be published; skip it for private tests).** Once the outro check printed `PASS`, without asking first:
    - Call the `generate-video-title` skill with the video's name. It writes 3 titles in English, German, Russian and Turkish and marks the recommended one.
    - Then call the `generate-video-description` skill for the recommended title. It writes one description in the same four languages.
    - Both read `out/<name>/SCRIPT.md` and save to `out/<name>/youtube-titles-and-descriptions.md`. Check that the file has the `## Titles`, `## Description A` and `## Before uploading` sections.
    - If the user later picks another title, call `generate-video-description` again for that title.
    - In the daily session, `automation/session-prompt.md` part 4 asks for these texts: make them once, and build `metadata.json` from this file.
15. **Deliver.** Only after the opening, motion, caption and outro checks printed `PASS` (or a calm moment is explained); quote the `OPENING`, `MOTION`, `CAPTIONS n/n` and `OUTRO` lines in the delivery message. SendUserFile the final mp4 (the one with the outro) and the thumbnail. In the same message give the 3 English titles (recommended one marked), the English description, the path of the titles file and its "Before uploading" to-dos. Then update memory, write notes.

## Final look values (bridge after 4 verifier rounds; all in `templates/bridge/`)
These values are still the base of ink, lens blur, bloom and grade in the Saga style, which starts from
`src/videos/thor_test/`. The character lines below describe the old look. Opus max scores at the end: colour day 7, golden 5-6,
lighting 5-6, ink 6, textures 5-6, characters 7, depth 6-7, composition 6-7 (from 5/3/4/5/4/7/4/6 at the start).
- **Light presets** (`lights.ts`, sun camera-relative and frozen per shot):
  - day: az 75 / el 48, lit [1.58,1.5,1.33], shade [.30,.29,.36], lift [.05,.06,.11] (cool tint ONLY in shade), sky
    top #3e7fd2 → horizon #b8d0ec, fog = horizon, 25→300 m, uSat 1.08, ~15 % blue haze past 60 m.
  - golden: az 6 / el 7 (backlit low sun), key toward #FFB36B ×1.5, violet-blue shade (facade ≈ #444380), sky
    #ffc47c → #8a6f8a, peach fog only past 50 m, sun disc #ffcf9e + bloom, contact blobs + real card shadows.
- **Albedos** (`paint.ts`/`build.ts`): muted brick / cream / ochre / terracotta houses with plinth, cornice, sills,
  hoods, door step, chimney + pot, heights 7 / 8.4 / 9.8 m; warm grey/beige stone (saturation −35 % from "storybook");
  ochre wood deck C* ~51-58 with near-black seams; iron dark and desaturated. Never lemon, never lavender lit faces.
- **Ink** (`ink.ts`): #030303, 5.1 px near (6 m) → 3.3 px far (90 m) at 1080x1920, creases ×0.8 from 35°, depth
  jumps from 1 %, fog tint 0.3 only far; character cards on layer `NOINK` (they carry their own plum ink).
- **Lens** (`lensblur.ts` + `dofAt` in story.ts): cInf px at 1080: hook/river CU 15-16, close-ups 12-14, MS 10-12,
  park 7, golden sway 5, wides/aerials 0. Focus on the eyes of the front row.
- **Post** (`Bridge.tsx`): ink → lens pre → lens main → bloom (thr 1.0, int .5, 6 levels, radius .6) → NEUTRAL tone
  map → grade; MSAA 4. Film grain exists but is OFF (reference measures no grain; it quadruples the file size).
- **Characters** (`toon.ts`/`cast.ts`/`cardshade.ts`): bean heads h/w .94, plum ink #241726, eyes .26 W apart, no blush,
  14 expressions; adults 3.5 head-heights; walk bob 5 %, lean 1-7°, planted 0.8 m stride; blinks 0.5-2.3 s; tight
  contact shadow ~.5 under the feet + sun-direction tail by day; golden rim inner only (never an offset outer copy).
- **Camera** (`story.ts`): cuts on big jumps, smootherstep glides 18-40 f, every hold creeps (no static hold ≥4 f),
  flip kicks decaying over 7 f on impacts, 4-4.6° rolls, foreground props (`FOREGROUND`) in ~1/3 of shots.

## Look targets (measured from the reference; see references/reports/)
- **Ink:**
  - World lines: about 3 px at 1080 wide, near-black #0b0a0c, nearly constant with distance. Silhouettes, depth jumps and normal creases only. No line on wall/floor joins or the horizon. Character cards are never outlined by the world ink.
  - Character ink: dark plum #201628-#2f1d28, thicker on the bottom/shadow side.
- **Colour:**
  - Day median luma ~.57. Non-ink p5 ~.23 (no crushed blacks). Lit chroma C* p90 ~55. Day sky top ~#5e93d9, horizon 1.28x brighter.
  - Golden: peach horizon #ffd08a, violet-blue shadows (never brown), backlit sun.
- **Depth:**
  - DOF on about 1/3 of screen time (CU, MS, inserts), cInf 10-16 px at 1080, focus on the eyes. Establishing and wide shots stay sharp.
  - Fog = horizon colour, 25→420 m day, 20→360 m golden.
  - Bloom only on HDR emissives: threshold 1.0.
- **Camera:**
  - Hard cuts on big jumps. Everything else is a smootherstep glide of 18-40 f, peak ≤ 25 px/f at 720p.
  - Every hold pushes in 0.15-0.35 %/f, with 0.6 %/f on punch words.
  - Rolls of 4-5°.
  - No hand-held float. Impact shakes flip sign every frame and decay over 7 f.
- **Characters:**
  - About 3.5 head-heights tall, legs 1.4 HH.
  - Stick limbs about 0.055 of head width, ink-dot hands.
  - Bean head (h/w ~0.93, narrower chin, pointier crown).
  - No blush or eye highlights. Faces at brightness ~.93.
  - Walk bob 3-7 %, lean 1-7°, planted feet.
  - Blinks every 0.5-2.3 s, lasting 4 f.

## Look-match loop (how the bridge look was reached; reuse for any "make it look like X" pass)
1. **Measure the reference first.** One analysis agent per topic (motion, depth, textures, characters, lighting, outlines, grade), each writing numbers, not adjectives, to `references/reports/<topic>.md`. Shared brief: `compare/CONTEXT.md`. Reports are the source of truth for every agent after.
2. **Sandboxes, one owner per file.** Copy the project folder to `src/videos/<name>_{cam,world,mat,char,post}` with entries `src/sandboxes/<n>/index.tsx` (same `index.tsx` as main, only the import path changed). Ownership used for the bridge:
   - cam: story.ts (camera keys, cuts, kicks, DOF table, foreground props)
   - world: world.ts, lights.ts, shade.ts, grade.ts (sun, sky, fog, river, colour, grade)
   - mat: paint.ts, build.ts (painted textures, buildings, props)
   - char: toon.ts, cast.ts, cardshade.ts (character drawing, posing, card lighting, fx cards)
   - post: ink.ts, Bridge.tsx, lensblur.ts (outline pass, composer, lens blur, bloom)
   Agents only edit their own files in their own sandbox and render stills with `BRIDGE_ENTRY=src/sandboxes/<n>/index.tsx node scripts/bridge-stills.mjs out/<name>/<n>/x_ <frames> 0.5`.
3. **Merge** with `python scripts/bridge_merge.py [cam,world,mat,char,post]` (backs main up to `backup/bridge_<time>/`, copies owned files only). Then `npx tsc --noEmit` (filter to the project folder), then **re-sync every sandbox from main** (`cp -f src/videos/<name>/* src/videos/<name>_<n>/`) before the next round.
4. **Verify** with a fresh Opus max agent: side-by-side sheets (`python scripts/sbs_sheet.py out.jpg --ours a b --ref r1 r2`), score each area out of 10 (colour day / golden, lighting, ink, textures, characters, depth, composition) plus a numbered fix list with frame numbers. Map each fix to the file owner and resume that owner's agent with SendMessage (keeps its context). Bridge scores: round 1 5/3/4/5/4/7/4/6 → round 2 5/4/5/6/4/7/6/6 → round 3 see notes.
5. Contracts between owners live in exported constants (e.g. `NOINK` layer from ink.ts, `dofAt`/`FOREGROUND` from story.ts, `LIGHTS`/`LOOK` from lights.ts). Changing a contract means telling every owner that reads it.

## Gotchas
- Kenney nature-kit materials are teal: recolour them by material name in build.ts.
- Cameras end up inside houses: the sight-line culler in build.ts/world.ts removes anything blocking any camera ray.
- Ink in the same merged effect pass as DOF gets overwritten. Ink must be its own pass before the blur.
- Pixel-sized post parameters must scale with resolution: stills are at 0.5, the final at 1.333. R3F clamps dpr to ≥ 1, so `--scale 0.5` stills still render a 1080x1920 buffer.
- **Disk:** every Remotion bundle copies `public/` (~1.3 GB) into `the temp folder\remotion-webpack-bundle-*` and never deletes it. 60+ GB filled the system drive during the bridge passes and a render died with ENOSPC. Always render with `export TEMP='<big drive>/remotion-tmp' TMP='<big drive>/remotion-tmp'` (bridge-stills.mjs sets it itself) and ask the user before deleting old bundle folders in the shared the temp folder (auto mode blocks the sweep). <big drive>/remotion-tmp fills too (~500 folders / 110 GB after the 4 bridge rounds): when a project is finished and nothing is rendering, delete its `remotion-webpack-bundle-*` and `puppeteer_dev_chrome_profile-*` folders there.
- The Norse short (2026-12-14) was delivered without captions: this file described them, but the template had no caption code and nothing checked. Its voice was also shortened (82 s to 70 s) after words.json was made, so the old timings were up to 12 s off. Hence the wired-in template, the gate, and timing from the final sound only.
- A render prompt handed to a cloud workspace must list `public/` with the caption font, one test still showing a caption, the caption gate, and then the outro step (`scripts/add_outro.py` and `templates/outro/outro.mp4` must be copied too).
- In JS strings write `"<big drive>/remotion-tmp"`, never `"<big drive>\remotion-tmp"` (`\r` becomes a carriage return).
- Remotion writes a silent audio track: mux with `-map 0:v:0 -map 1:a:0`.
- Sub-agents can't write report files in this harness: ask them for a ≤150-word final message and save it yourself to `out/<name>/<n>/REPORT.md`.
- Scratch `.ts` files inside `out/` break `tsc`: name them `.txt`.
- 2K renders run ~4 fps (≈10 min for 67 s). Stills at 0.5 take 3-8 s each after a ~40 s bundle.
- Film grain at 2.5 % made the 2K file 910 MB instead of ~250 MB and will turn to mush on YouTube; the reference has none. Keep it off.

## Readability traps the verifier caught (check every new prop/shot for these)
- **A swing drawn as one rope that disappears behind the kid reads as a HANGING.** Always two ropes to a wide plank
  with the kid between them (`swingKid` in toon.ts), and a frame whose legs clear the arc (A-frame at each end).
- Props or flotsam closer than ~2 m to a lens become huge cut-off blobs at the frame edge. When a camera moves, re-check
  every prop near its new position (the river cameras moved into the floating hats).
- A foreground bush cut by the frame edge reads as a "green ball"; a foreground prop must be recognisable or gone.
- Flags: red + yellow star/diamond reads as Vietnam's. Use a period-correct flag (St George's cross for England 1831).
- Painted signs lit by a side sun go grey-blue and unreadable: give the sign face an unlit material.
- Golden rim light done as an offset outer copy turns every hat into a picture frame: inner rim only, head/torso only.
- Balcony/railing rails at chest height through characters: put the lens ~2.5 m up so rails cross legs, not torsos.
- Flat holds read as freezes in QA (frozen span ≥12 f): every hold needs a creeping push-in.
