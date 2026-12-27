# Saga Minutes automation: how to use it

Every evening Claude asks you for a video idea and makes the video on your PC. You approve it in Telegram, and it goes public on YouTube and Instagram at 19:00 the next evening.

- [Your day](#your-day)
- [What the buttons do](#what-the-buttons-do)
- [Status in the spreadsheet](#status-in-the-spreadsheet)
- [Everyday jobs](#everyday-jobs)
- [When something goes wrong](#when-something-goes-wrong)
- [First-time setup](#first-time-setup)
- [For developers](#for-developers)

## Your day

1. **21:00:** the Claude desktop app starts the daily session. It first fixes videos you sent back, then asks what the next video should be about.
2. **You give an idea and approve the script** in that session, from the PC or your phone.
3. **Claude makes the video.** Leave the PC on and close heavy programs.
4. **Telegram shows you the result:** thumbnail, video link, three titles, description. You press a button.
5. **The next evening at 19:00 (Berlin)** it goes public. Telegram tells you when it is booked and when it is live.

The date is the day after the last booked video, but never less than one hour away. Two videos approved together get two days. No approved video means nothing is published that day.

| Step | The PC must be on? |
|---|---|
| Daily session and making the video | Yes, with the Claude desktop app open |
| Handling your Telegram answer | Yes. Answers wait up to 24 hours for it |
| YouTube going public | No, YouTube does it alone |
| Instagram Reel at 19:00 | Yes. Otherwise it goes out late, once the workflow runs again |

After a restart of the PC, the next daily session continues everything. To continue sooner, run `saga resume`.

## What the buttons do

| Button | Result |
|---|---|
| Title 1, 2 or 3 | Approved with that title. The video gets its date |
| Needs changes | The bot asks what to fix. Write it in one message. It is saved in the spreadsheet, and the next daily session fixes the video before any new idea |
| Reject | Dropped. It is never published |

## Status in the spreadsheet

| `status` | Meaning |
|---|---|
| `pending_approval` | Waits for your answer in Telegram |
| `needs_fix` | You asked for changes; next in line for the daily session |
| `fixing` | Claude is working on it |
| `approved` | You said yes; not booked yet |
| `scheduled` | Has its date, in `scheduled_at` (UTC: 19:00 in Berlin is 18:00Z in winter, 17:00Z in summer) |
| `published` | Live everywhere |
| `rejected` | Will not be published |
| `failed` | Something went wrong; see `error` |

`youtube_status` and `instagram_status` show each platform by itself. `fix_notes` keeps all your notes, and `version` counts the fixed versions.

## Everyday jobs

Open PowerShell and go to the automation folder once:

```powershell
cd "D:\Passive Income\Stubs and Sagas\automation"
```

| I want to | Command |
|---|---|
| See all videos and whether the workflow runs | `.venv\Scripts\python -m saga status` |
| Continue after a restart | `.venv\Scripts\python -m saga resume` |
| Try a failed video again (only the missing part) | `.venv\Scripts\python -m saga retry <id>` |
| Test all connections | `.venv\Scripts\python -m saga doctor` |
| Hand over a video by hand | `.venv\Scripts\python -m saga submit <video.mp4> <thumbnail.jpg> <metadata.json>` |

Or simply ask Claude to do it.

**Cancel a booked video:** in YouTube Studio, set it to Private without a publish time. In the spreadsheet, set its `status` to `rejected`. It is then not posted to Instagram, and its date is free again.

## When something goes wrong

| Problem | What to do |
|---|---|
| No session at 21:00 | Was the PC awake and the Claude app open? A missed session starts when the app is open again |
| No Telegram message after a video was handed over | Run `status`, then look at the end of `state\live\runner.log` |
| "Google sign-in failed" | Run `setup google` again. If it happens every week, the Google app is still in "Testing": press "Publish app" |
| "The provided client secret is invalid" | Copy the current secret from Google Cloud into `.env` |
| YouTube or Instagram failed | The other platform still goes out. Fix the reason, then `retry <id>` |
| YouTube did not take the thumbnail | The video is fine. Verify your phone number at youtube.com/verify, or add the picture in YouTube Studio |
| "HTTP 409" in the log | Another program reads the same Telegram bot. Give this workflow its own bot |

## First-time setup

### 1. Google

1. In [Google Cloud](https://console.cloud.google.com), switch on the Google Drive API, Google Sheets API and YouTube Data API v3.
2. In the OAuth consent screen, press **Publish app** ("In production"). In "Testing", the sign-in expires after 7 days. The "unverified app" warning is normal for your own app.
3. Put the id and secret of an OAuth client of the type **Desktop app** into `automation\.env`.
4. Sign in with the Google account of the channel, and tick all permissions:

   ```powershell
   .venv\Scripts\python -m saga setup google
   ```

   It also adds the new columns to your spreadsheet. Nothing is removed.

### 2. Telegram

1. In Telegram, open **@BotFather**, send `/newbot`, and put the token into `.env` as `TELEGRAM_BOT_TOKEN`. Use a bot that no other program reads.
2. Link your chat. The command shows a code; send that code to your bot:

   ```powershell
   .venv\Scripts\python -m saga setup telegram
   ```

### 3. Instagram (optional; until then YouTube runs alone)

1. Your Instagram account must be a **professional** account and linked to a **Facebook Page**. Only that login type accepts a video straight from your PC.
2. In [Meta for Developers](https://developers.facebook.com), make an app with Facebook Login for Business and the permissions `instagram_basic`, `instagram_content_publish` and `pages_read_engagement`.
3. Put the Instagram account id into `.env` as `INSTAGRAM_USER_ID` and the Page access token as `INSTAGRAM_ACCESS_TOKEN`. Use a long-lived token.

### 4. Check, then practise

```powershell
.venv\Scripts\python -m saga doctor
.venv\Scripts\python -m saga --practice submit <video.mp4> <thumbnail.jpg> <metadata.json>
```

A practice run sends you real Telegram messages, but uploads and publishes nothing. The video "goes public" two minutes after you approve it. Don't practise while a real video is open: both would read the same bot.

### 5. The daily session

In the Claude desktop app, open **Code > Scheduled > New task**:

- Name: `Saga Minutes video idea`
- Advanced settings: **Only on this computer** on
- Folder: `D:\Passive Income\Stubs and Sagas`
- Schedule: Daily, 21:00
- Prompt: `Read automation/session-prompt.md and follow it exactly, from start to finish.`

Press **Run now** once and choose "always allow" for the tools it asks about. In **Settings > Desktop app**, turn on **Keep computer awake**.

## For developers

```
saga submit -> state/live/jobs/<key>.json -> background process (saga run)
store -> record -> approval (pause) -> schedule -> youtube -> wait (pause) -> instagram -> finish
```

- **`saga/workflow.py`**: the steps, built with Microsoft Agent Framework workflows. The two pauses use `ctx.request_info` and `@response_handler`; `FileCheckpointStorage` saves progress after every step. No AI model is called.
- **`saga/runner.py`**: one background process for all open videos. A lock file keeps it to one, because Telegram gives each answer to a single reader. It ends when no video is open.
- **`saga/jobs.py`**: what was already made (Drive, YouTube and Instagram ids) is saved per video, so no step uploads or posts twice.
- **`saga/telegram.py`**: accepts only `TELEGRAM_CHAT_ID`. An answer is saved before Telegram is told it was read.
- **`saga/instagram.py`**: Instagram's API has no publish time, so the workflow waits until 19:00. The thumbnail is public on Drive only while the Reel is being made.
- `state/` holds the saved progress. Don't delete it while videos are open, and never load checkpoint files from somewhere else.

`metadata.json`: `thumbnailMs` is the moment of the video that looks most like the thumbnail, used if Instagram cannot read the picture.

```json
{
  "slug": "egypt-creation",
  "topic": "Creation in Egyptian mythology",
  "titles": [
    { "en": "...", "de": "...", "ru": "...", "tr": "..." },
    { "en": "...", "de": "...", "ru": "...", "tr": "..." },
    { "en": "...", "de": "...", "ru": "...", "tr": "..." }
  ],
  "descriptions": { "en": "...", "de": "...", "ru": "...", "tr": "..." },
  "igCaption": "Hook line, 1-2 sentences, up to 10 hashtags",
  "tags": ["egyptian mythology", "atum"],
  "thumbnailMs": 1200
}
```

Install and test:

```powershell
uv venv --python 3.12 .venv
uv sync --python .venv\Scripts\python.exe
.venv\Scripts\python -m pytest -q
```

Check the types (both commands must end with "0 errors, 0 warnings"). The settings are in `pyrightconfig.json`; the publishing code and its tests use the strict level:

```powershell
cd ..
automation\.venv\Scripts\pyright
automation\.venv\Scripts\pyright -p .claude\skills\cartoon-3d-short\templates
```
