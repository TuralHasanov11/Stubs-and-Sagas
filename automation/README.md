# Saga Minutes automation: how to use it

The automation asks you for a video idea, makes the video on your PC, waits for your approval, and then publishes it on
YouTube and Instagram. You do two things: **give the idea** and **approve the video**.

- [The week at a glance](#the-week-at-a-glance)
- [Making and publishing a video](#making-and-publishing-a-video)
- [Everyday jobs](#everyday-jobs)
- [When something goes wrong](#when-something-goes-wrong)
- [First-time setup](#first-time-setup)
- [Changing the publishing days](#changing-the-publishing-days)
- [Technical reference](#technical-reference)

## The week at a glance

| Day | What happens |
|---|---|
| Monday 21:00 | Your PC asks for the next video idea |
| **Tuesday 19:00** | **A video is published** |
| Wednesday 21:00 | Your PC asks for the next video idea |
| **Thursday 19:00** | **A video is published** |
| Friday 21:00 | Your PC asks for the next video idea |
| **Saturday 19:00** | **A video is published** |

Publishing times are Berlin time. The idea question uses your PC's own clock.

**Approve by about 15:30 to publish the same evening.** A slot needs at least 3 hours of notice, and n8n looks for
approved videos every 15 minutes. A later approval gets the next free slot. If several videos are approved, they go out
one per slot, oldest first. If none is approved, nothing is published that day.

## Making and publishing a video

1. **Give an idea.** At 21:00 a Claude Code window opens and asks what the next video should be about. Reply there, or
   in the Claude app on your phone. A topic, a question or a full story all work.
2. **Approve the script.** You get the full script in the chat. Ask for changes, or approve it.
3. **Wait.** Your PC makes the voice, the animation and the sound, and checks the captions and the outro. Leave it on
   and close heavy programs, because rendering needs the memory.
4. **Approve the video.** You get the video, three titles, the description and the Instagram caption. Reply with one of:

   | Reply | Result |
   |---|---|
   | `approve` | Uses title 1 |
   | `approve 2` or `approve 3` | Uses that title |
   | what you want changed | A new version, and a new approval message |
   | `reject` | Nothing is stored or published |

5. **Done.** The video goes to Google Drive and gets a row in the Google Sheet. n8n uploads it to YouTube as a private
   video with a publish time, and emails you the date. On that day YouTube makes it public, n8n posts the Instagram Reel,
   and you get a second email.

**What must be switched on**

| Step | Needs |
|---|---|
| Idea, video and approval | PC on, awake and signed in |
| Booking the YouTube date | PC on, Docker Desktop and n8n running |
| YouTube going public | Nothing: YouTube does it, even when your PC is off |
| Instagram Reel | PC on, Docker Desktop and n8n running. If they are off at 19:00, the Reel goes out later, once n8n runs again |

## Everyday jobs

Run these in PowerShell, from the project folder `D:\Passive Income\Stubs and Sagas`.

| I want to | Do this |
|---|---|
| Start a video session now | `Start-ScheduledTask -TaskName "Saga Minutes video idea"` |
| Pause the idea questions | `Disable-ScheduledTask -TaskName "Saga Minutes video idea"` |
| Start them again | `Enable-ScheduledTask -TaskName "Saga Minutes video idea"` |
| See the next question time | `Get-ScheduledTaskInfo -TaskName "Saga Minutes video idea"` |
| See what is booked | Open the Google Sheet, tab `videos`, columns `status` and `scheduled_at` |
| Pause publishing | In n8n (<http://localhost:5678>), switch off the "schedule YouTube" and "publish Instagram" workflows. Videos already booked on YouTube still go public |

**Cancel a booked video:** in YouTube Studio, set the video to Private with no publish time. In the sheet, set its
`status` to `failed`. It will not go to Instagram, and its date becomes free.

**Move a booked video:** change the date in YouTube Studio, then change `scheduled_at` in the sheet to the same moment.
The sheet uses UTC: 19:00 in Berlin is `18:00:00Z` in winter and `17:00:00Z` in summer, for example
`2027-01-05T18:00:00Z`.

**Store a video by hand** (only one you have approved):

```powershell
npm --prefix automation run cli -- store "D:/Passive Income/Stubs and Sagas/out/<name>/final_outro.mp4" "D:/Passive Income/Stubs and Sagas/out/<name>/metadata.json" --title 1 --branch local --approved
```

It is safe to run twice: a video already in the sheet is skipped.

## When something goes wrong

n8n emails you when a step fails. The reason is also in the sheet, in the `error` column.

| Problem | Fix |
|---|---|
| No question at 21:00 | Was the PC on and signed in? A missed question comes at the next chance. Otherwise start a session yourself (see above) |
| Approved, but no booking email after 15 minutes | Open Docker Desktop, check that the `n8n` container runs, and that the "schedule YouTube" workflow is active |
| `failed`, no `youtube_id` in the row | Delete any half-made private video in YouTube Studio, then set `status` back to `approved` |
| `failed`, but YouTube is booked | The Instagram part failed. Fix the reason, then set `status` back to `scheduled` |
| Stuck on `scheduling` or `ig_publishing` | n8n stopped halfway. Look at YouTube or Instagram to see what really happened, then set `status` by hand |
| "No Instagram token" or an expired token | Make a new long-lived token and paste it into `instagram_token` in the sheet's `settings` tab |
| Google sign-in expired | Run `npm --prefix automation run auth` and sign in again |
| "Missing environment variable" | That line is missing or empty in `automation/.env`; `automation/.env.example` shows all of them |

## First-time setup

You need Node.js 22 or newer, PowerShell 7 and Docker Desktop.

### 1. Google

1. In Google Cloud, enable the Google Drive API, Google Sheets API and YouTube Data API v3.
2. OAuth consent screen: External, add your Gmail as a test user, then **Publish app** ("In production"). In "Testing"
   mode the sign-in expires after 7 days. The "unverified app" warning is fine for your own account.
3. Put the id and secret of a **Desktop** OAuth client into `automation/.env`.
4. For n8n, add a **Web application** client with the redirect URI
   `http://localhost:5678/rest/oauth2-credential/callback`.
5. Sign in and create the sheet and the Drive folder, plus a second pair for testing:

   ```powershell
   npm --prefix automation ci
   npm --prefix automation run auth
   npm --prefix automation run cli -- setup
   $env:DRY_RUN = "1"; npm --prefix automation run cli -- setup; Remove-Item Env:DRY_RUN
   ```

### 2. The idea question on this PC

```powershell
pwsh -File automation/scripts/register-task.ps1               # create or update it
Unregister-ScheduledTask -TaskName "Saga Minutes video idea"  # remove it
```

The session follows `automation/scheduled-task-prompt.md` and uses this folder as it is on disk, not GitHub. Edits to the
prompt, skills or docs count from the next run.

### 3. n8n

1. Create the container with Berlin time. Skip the first line if there is no `n8n` container yet. Your n8n data is kept
   in the `n8n_data` volume.

   ```powershell
   docker stop n8n; docker rm n8n
   docker run -d --name n8n --restart unless-stopped -p 5678:5678 -e N8N_ENFORCE_SETTINGS_FILE_PERMISSIONS=true -e GENERIC_TIMEZONE=Europe/Berlin -e TZ=Europe/Berlin -v n8n_data:/home/node/.n8n n8nio/n8n
   ```

2. Open <http://localhost:5678> and import the three files in `automation/n8n/workflows/` (Workflows > Import from file).
3. Make these credentials and choose them on the nodes: Google Sheets, Google Drive, YouTube (also for the "Schedule and
   translate" node) and Gmail, all OAuth2.
4. In each workflow's **Config** node, fill in `sheet_id`, `test_sheet_id` and `notify_email`. In "publish Instagram",
   also fill in `ig_user_id` (your Instagram professional account id) and `graph_version` (the current version is listed
   at developers.facebook.com/docs/graph-api/changelog).

### 4. Instagram

The Meta app needs the Instagram API with Instagram Login, with the permissions `instagram_business_basic` and
`instagram_business_content_publish`. Make a long-lived token and paste it into the sheet's `settings` tab, in the row
with `key` = `instagram`. n8n renews it every Monday. Anyone who can open the sheet can read the token, so do not share it.

### 5. Test, then go live

The Config nodes start with `dry_run` = true. In that mode n8n reads the test sheet, YouTube uploads stay private with no
publish time, and Instagram is skipped.

1. Add `DRY_RUN=1` to `automation/.env`, so approved videos go to the test sheet.
2. Store one video and run the "schedule YouTube" workflow. Check the private video on YouTube and the email.
3. Delete the test video from YouTube, and remove `DRY_RUN=1` from `automation/.env`.
4. Set `dry_run` to false in all three Config nodes and activate the three workflows.

## Changing the publishing days

The days are set in two places, and a test checks that they match (1 = Monday, 7 = Sunday):

- `automation/n8n/code/publishing.js`: `weekdays: [2, 4, 6]`, `hour: 19`
- `automation/n8n/build.ts`: the timer `0 19 * * 2,4,6` (minute, hour, days)

Then run `npm --prefix automation run build:n8n` and `npm --prefix automation test`, and update n8n in one of two ways:

- **Edit the workflows already in n8n** (keeps your credentials and Config values): in "schedule YouTube", open the "Pick
  next" node and change the `weekdays` line. In "publish Instagram", open the timer node with the days in its name and
  change its cron expression. Save both.
- **Import the new files:** remove the old workflows first, or both versions will run. Then choose the credentials and
  fill in the Config nodes again.

Videos that are already booked keep their dates. The days are also named in this file, in `scheduled-task-prompt.md` and
in `src/cli.ts`.

## Technical reference

```
PC: scheduled task (Mon/Wed/Fri 21:00)                       PC: n8n in Docker
 idea -> script -> render -> captions/outro checks            A  every 15 min: oldest "approved" row
 -> metadata.json -> `cli check`                                 -> next Tue/Thu/Sat 19:00 Berlin slot
 -> chat: mp4 + 3 titles + description                           -> YouTube private + publishAt + DE/RU/TR text
 -> owner approves                                               -> status "scheduled", email
 -> `cli store` -> Drive mp4 + sheet row "approved"  ------>  B  Tue/Thu/Sat 19:00, hourly at :30, on start:
                                                                 due rows -> Instagram Reel
                                                                 -> status "published", email (says if late)
                                                              C  every Monday: renew the Instagram token
```

Commands, run inside `automation/`:

| Command | What it does |
|---|---|
| `npm run cli -- check <metadata.json>` | Checks the upload text before you are asked to approve |
| `npm run cli -- store <mp4> <metadata.json> --title N --branch local --approved` | Uploads to Drive and adds the sheet row |
| `npm run build:n8n` | Rebuilds `n8n/workflows/*.json`. Never edit those files by hand |
| `npm test` | Runs the tests |

Sheet statuses: `approved` -> `scheduling` -> `scheduled` -> `ig_publishing` -> `published`, or `failed`.

### metadata.json (written by the video session)

```json
{
  "slug": "pandoras-jar",
  "topic": "Pandora's jar",
  "titles": [
    { "en": "...", "de": "...", "ru": "...", "tr": "..." },
    { "en": "...", "de": "...", "ru": "...", "tr": "..." },
    { "en": "...", "de": "...", "ru": "...", "tr": "..." }
  ],
  "descriptions": { "en": "...", "de": "...", "ru": "...", "tr": "..." },
  "igCaption": "English hook line, short description, hashtags",
  "tags": ["greek mythology", "pandora"]
}
```

`check` fails on: titles over 100 characters, descriptions over 5000 bytes, `<` or `>`, link placeholders such as
`[INSTAGRAM LINK]`, more than 30 hashtags, tags over 500 characters. Titles over 55 characters are only a warning.
