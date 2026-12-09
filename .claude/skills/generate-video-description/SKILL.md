---
name: generate-video-description
description: Write the YouTube description for a Saga Minutes video (mythology or history story), in English, German, Russian and Turkish, for a Short or a long compiled video. Use this whenever the user asks for a video description, YouTube description, "desc", upload text, or the text that goes under a video, even if they don't say "description", for example "what do I write under the creation short?" or "prep the upload text for the Hercules video".
---

# Generate Video Description

Write the text that goes under a Saga Minutes video on YouTube. The user has confirmed that the channel is called Saga Minutes. Older documents such as `docs/business-overview.md` still say "Stub & Saga", so don't ask about the name. The channel tells mythology and history stories as short animated videos. The audience is everyone, from mythology fans to casual viewers. Entertainment comes first.

## 1. Find the video

Work out which video the description is for:

- The user names it, or gives a title or a folder.
- Otherwise, take the most recently changed folder in `out/` that has a `SCRIPT.md`. Tell the user which one you picked.

Read these files from the video's folder:

- `SCRIPT.md`: the narration (what the viewer hears) and the source notes. This is the only source of story facts.
- `cues.md`: the sections and their start times, if the file exists.

Ask the user for the video's title if they haven't given one. The description must match the title they actually upload.

**Short or long?** A video under 3 minutes is a Short. A video made by joining several Shorts is a long video. If you can't tell, ask.

## 2. Accuracy rule

Use only facts that are in the narration or the source notes. Do not add story details, dates, numbers or quotes from memory, even if they're correct, because the viewer will check the description against the video. Do not invent view counts, release plans or links.

## 3. Write the English description

### Short

Keep it to 2–4 lines plus the links. On a phone, people see only the first line or so.

1. **Hook line.** One sentence that makes someone want to watch. Use the strangest or funniest moment in the story, but don't give away the ending or the final joke.
2. **Teaser.** 1–2 sentences on what happens, written in the narration's tone (funny, dramatic or dark, matching the script).
3. **Subscribe line.** One line, for example "Subscribe to Saga Minutes for a new myth every week". Don't promise a schedule unless the user has confirmed one. Without a schedule: "Subscribe to Saga Minutes for more myths and legends."
4. **Links.** See section 5.

### Long video

1. **Hook line and teaser**, as for a Short. The first 1–2 lines show above the "...more" fold, so they need to do the work.
2. **Summary.** 1 short paragraph that names the stories in the video, in order.
3. **Chapters.** Use only real timestamps from `cues.md` or from the user. YouTube only shows chapters if the first one is `0:00`, there are at least 3, and each one lasts at least 10 seconds. Without real timestamps, leave chapters out and tell the user they can send the times.
4. **Subscribe line**, then **links**.

The whole description must stay under 5,000 characters, which is YouTube's limit.

## 4. Translate into German, Russian and Turkish

Write each version as a native speaker would, not word for word. Keep the joke or the drama, even if the wording changes.

- Use the usual local spelling of names, for example Zeus / Зевс / Zeus, Cronus / Kronos / Кронос / Kronos.
- Keep "Saga Minutes" and the links unchanged.
- Translate the subscribe line.
- Chapter titles are translated, and the timestamps stay the same.

## 5. Channel links

Add these at the end of every language version, one per line:

```
Instagram: [INSTAGRAM LINK]
TikTok: [TIKTOK LINK]
```

These are placeholders until the accounts exist. Copy the lines exactly as written here. While a line still has square brackets, list it under `## Before uploading` so the user replaces it. When the user sends the real links, put them in this section in place of the placeholders.

## 6. Save the descriptions

Save the descriptions in the video's output folder, in `out/<video>/youtube-titles-and-descriptions.md`. The generate-video-title skill writes its translated titles to the same file, so the user has everything for the upload in one place.

- If the file doesn't exist, create it with a heading `# <Video name>: YouTube titles and descriptions` and a one-line note on the video's length and where the story facts come from.
- If the file exists, keep the `## Titles` section exactly as it is. Replace only the description sections and the `## Before uploading` section.
- Add a `## Before uploading` section with the to-dos, such as link placeholders and missing timestamps.
- Give each description its own section, named after the title it goes with, for example `## Description A: for title 1, "The Greek God Who Ate His Own Kids"`. Put one `### <language>` heading per language, each with a code block, in the format below.
- When there are several candidate titles, write one description per title the user picked. If they haven't picked one, write one for the recommended title.

Then tell the user where you saved the file and show the whole file in chat.

## 7. Output format

Inside each description section, give one block per language, so the user can copy each one:

````
### English
```
<description>
```

### Deutsch
```
<description>
```

### Русский
```
<description>
```

### Türkçe
```
<description>
```
````

In chat, after the file, list in 1–3 lines anything the user needs to do: a missing link, missing timestamps, or a title you assumed.

## Example (Short, English only)

Video: "How the Greek World Began". The narration opens with "the world began with nothing, and nearly ended with a dad eating his kids".

```
The Greek world began with nothing... and nearly ended with a dad eating his kids.

Chaos, a giant sickle, a baby swapped for a rock, and ten years of gods against Titans. This is how Zeus came to rule the sky.

Subscribe to Saga Minutes for more myths and legends.
```

The example ends before the final joke ("Swallowing family runs in the family") so viewers still get the punchline in the video.
