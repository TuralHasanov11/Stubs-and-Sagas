# Voice

Settings below are starting points for ElevenLabs. Other services work the same way in principle; test by ear on a phone.

- **Design an original narrator** from a written description (age, accent, warmth, energy, "like a friend telling a crazy story, clear
  studio recording"). Make several, pick one, keep it for the channel.
- Expressive model, stability about 35 %, similarity about 65 %. High stability sounds lifeless.
- **One request per sentence**, with the neighbouring sentences sent as context. A whole script in one request comes out flat.
- Emotion tags such as `[excited]` can help. Strip them from captions.
- Join the sentences with short gaps (around 0.18 s), trim long pauses (around 0.15 s), and speed up about 1.24x to reach
  3.7 words a second. Short punch lines only about 1.05x.
- Even out fading sentence ends with gentle compression. Lines that end on a stressed word fade less.
- **Check every word** with Whisper against the script. Re-roll only bad sentences and keep the old takes.
- Respell hard names and write out long numbers for the voice only.
- **Save the start and end time of every word.** Captions, cuts and reactions all hang on them, so a re-recorded line retimes
  the rest.

The user approves by ear before any scene is built.
