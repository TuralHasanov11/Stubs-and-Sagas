---
name: ricks-method-free
description: Rick's Method, free version. Guides the user through making a 60-second vertical animated story video entirely in code - a strange story with a twist, a tight script, a voice recorded one sentence at a time, flat drawn characters in 3D sets, a camera that keeps moving, word-by-word captions, music, effects, checks and an upload package. Use when the user wants to find a topic, write a script, record the voice, build scenes, mix sound or package a video with Rick's Method.
---

# Rick's Method (free version)

The method in text: how the videos are made, step by step, with the numbers. It contains no code, artwork, engine or finished
character set. You build those with the user from zero, and the character designs are the user's own.

Talk to the user in their language. The videos are in English unless they ask for another language.

## What a finished video is
- 1080 x 1920, 30 fps, about 60 seconds, 220 to 240 spoken words. (Longer or landscape works too: same steps, more scenes.)
- One story: someone does something strange, everyone doubts them, and the twist lands on the last word.
- Flat drawn characters standing in real 3D sets, one ink line for everything.
- The camera keeps moving, with a new framing every 2 to 3 seconds.
- Captions one to three words at a time, a quiet music bed, a sound on every cut and reaction.
- Everything visual is built in code. Nothing is stock footage.

## How to work
- The user directs and judges, you build. End each step with something to look at or listen to, and wait for their OK.
- Work in batches: three topics, three sentences of scenes, one picture job.
- Correct in the cheapest place: the script before the voice, the model sheet before the shots, stills before full renders.
- Look at every result yourself before showing it.
- Write every correction into the rules file (`CLAUDE.md` / `AGENTS.md`) with its reason. End sessions with a short handover.
- Keep every approved take and number versions.
- Ask before installing, spending credits or publishing. The user puts API keys in `.env` by hand, never in the chat.

## The steps
| Step | Ends with | Read |
|---|---|---|
| 0. Workshop (once) | a test render | `references/start.md` |
| 1. Topic, 2. Script | an approved narration with shot notes | `references/story.md` |
| 3. Voice | an approved voice and word timings | `references/voice.md` |
| 4. Cast, sets and pictures | model sheet, test still, picture review sheet | `references/look.md` |
| 5. Scenes | review cuts, three sentences at a time | `references/motion.md` |
| 6. Sound | an approved mix with captions | `references/sound.md` |
| 7. Check and upload | one upload folder | `references/finish.md` |

Read only the file for the current step. If the user starts in the middle, start there.

## Hard rules
- The user invents their own characters and channel. Never copy another channel's characters, logo, footage or narration, and
  never clone a real person's voice.
- Check facts against real sources. Keep a list of sources and of every exaggeration.
- Every video gets its own story, lead and sets. No template with only the words changed.
- Use only music, voices, models and pictures whose licence allows publishing.
