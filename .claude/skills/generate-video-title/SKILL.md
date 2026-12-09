---
name: generate-video-title
description: Generate 3 YouTube titles for a video. The titles should be enticing, relevant to the content, and under 55 characters.
---

# Generate Video Title

The video is about a brief summary of the video's content, focusing on key themes and messages.

Write 3 titles for it. A great title makes my viewer think "that's interesting for me, and I want to see that." It tells them it's for them, promises something they really enjoy viewing, and gives them a reason to click now like it should be enticing. It's short enough to read in a second on a phone, about 70 characters or less.

## Popular title patterns

1. Direct questions - Strong pattern
   Examples:

- “Can You Put the Chickens in the RIGHT Order?!”
- “Can You Guess What's on Their Foreheads?!”
- Structure:
  Can You [Do Something / Guess Something]?

Why it works:

- Invites viewers to participate.
- Makes the video feel like a game.
- Creates curiosity before the video starts.

2. Unexpected situations
   Examples:

- “Lil Bro’s BBQ Gone Wrong!”
- “A Horse Popped Its Head Into the Cat House”
- “Turns out re-fueling a space ship is expensive”
- Structure:
  [Character / Subject] + [Unexpected Event]!

Why it works:

- Promises a story rather than just a topic.
- Suggests something surprising is about to happen.
- Makes viewers want to see the outcome.

3. Emotional reactions
   Examples:

- “A Sound That Makes Everyone Happy”
- “Toddler Watches the Rain for the First Time”
- “Bro is missing summer break”
- Structure:
  [Character] + [Emotional Experience / Reaction]

Why it works:

- Connects the title to a recognizable feeling.
- Makes the content relatable.
- Gives viewers an emotional reason to watch.

4. Mystery and discovery
   Strong pattern
   Examples:

- “Mysterious Stars Hiding in the Grass!”
- “WHEN A CAT BECOMES THE HERO”
- “A Horse Popped Its Head Into the Cat House”
- Structure:
  [Mysterious / Unexpected Thing] + [Location or Situation]

Why it works:

- Opens a question in the viewer's mind.
- Suggests discovery and exploration.
- Works particularly well with visually interesting subjects.

5. Contrast and contradiction
   Examples:

- “with friends like these, who needs enemies”
- “Courage has its limits”
- Structure:
  [Unexpected Contrast / Contradictory Statement]

Why it works:

- Makes viewers wonder what happened.
- Suggests humor or an unusual relationship.
- Gives the title a distinctive personality.

6. Character-centered storytelling
   Examples:

- “Bro is missing summer break”
- “Lil Bro’s BBQ Gone Wrong!”
- “WHEN A CAT BECOMES THE HERO”
- Structure:
  [Character Identity] + [Situation / Problem / Achievement]

Why it works:

- Gives viewers a character to connect with.
- Helps establish recognizable recurring characters.
- Can encourage viewers to watch more videos featuring the same character.
  For Saga Minutes:

7. Short, dramatic statements
   Examples:

- “Courage has its limits”
- “LOST, BUT NEVER ALONE”
- “A Sound That Makes Everyone Happy”
- Structure:
  [Short Emotional or Dramatic Statement]

Why it works:

- Easy to read quickly.
- Creates an emotional atmosphere.
- Leaves room for the thumbnail to communicate the visual story.

I recommend building titles around these templates:

| Template                       | Example                             |
| ------------------------------ | ----------------------------------- |
| Can You + Action?              | Can You Find the Hidden Star?       |
| Who + Mystery?                 | Who Made These Tiny Footprints?     |
| [Character] + Unexpected Event | Robo Found a Very Strange Button!   |
| [Character] + First Experience | Max Sees Snow for the First Time!   |
| The [Unexpected] + [Discovery] | The Tiny Creature Nobody Noticed!   |
| What Happens When + Situation? | What Happens When Robo Meets a Bee? |
| [Character]'s + Funny Problem  | Robo's Hilarious Robot Problem!     |

## Translate every title

The channel publishes in English, German, Russian and Turkish, so give each title in all four languages.

- Translate the idea, not the words. Keep the joke, the question or the mystery, even if the wording changes.
- Each translation must also fit in about 55 characters, because German and Russian run longer than English. If a translation runs long, shorten it. Don't cut the hook.
- Use the usual local spelling of names, for example Zeus / Зевс / Zeus, Cronus / Kronos / Кронос / Kronos.
- Follow each language's own capitalization: German capitalizes nouns, Russian uses sentence case, and Turkish YouTube titles usually use title case.
- Count characters with a script, not by eye. Cyrillic and Turkish letters are easy to miscount.

## Save the titles

Save the titles in the video's output folder, in `out/<video>/youtube-titles-and-descriptions.md`. The generate-video-description skill writes to the same file, so the user has everything for the upload in one place.

- If the file doesn't exist, create it with a heading `# <Video name>: YouTube titles and descriptions`, a one-line note on the video's length and where the story facts come from, then a `## Titles` section.
- If the file exists, replace only the `## Titles` section. Leave the description sections as they are.
- In `## Titles`, give each title a `### <number>. <English title>` heading. Under it, list the pattern used, then one line per language with the title and its character count, for example `- Deutsch: Der griechische Gott, der seine Kinder aß (41)`.
- Mark the title you recommend, and add any thumbnail-text idea at the end of the section.
- Then tell the user where you saved the file, and show the whole file in chat.
