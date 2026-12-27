# Saga Minutes publishing automation

```
your PC: scheduled task (Mon/Wed/Fri 21:00)                  your PC (n8n in Docker)
 idea -> code -> render -> captions/outro checks              A  every 15 min: oldest "approved" row
 -> metadata.json -> `cli check`                                 -> next Thu/Fri/Sat 19:00 Berlin slot
 -> chat: mp4 + 3 titles + description                           -> YouTube private + publishAt + DE/RU/TR
 -> owner: approve / approve N / changes / reject                -> status "scheduled", Gmail
 -> `cli store` -> Drive mp4 + Sheets row "approved"  ------> B  19:00 Thu-Sat, hourly at :30, on start:
                                                                 due rows -> Instagram Reel (resumable upload)
                                                                 -> status "published", Gmail (says if late)
                                                              C  every Monday: refresh the Instagram token
```

YouTube publishes by itself at `publishAt`, even when the PC is off. Instagram needs n8n running; a missed slot is
posted the next time n8n runs (hourly catch-up or start-up) and the email says it was late.

## Commands

```sh
npm ci                       # in automation/
npm run auth                 # once, on your PC: Google sign-in, writes GOOGLE_REFRESH_TOKEN to automation/.env
npm run cli -- setup         # once: sheet "Saga Minutes videos" + Drive folder Saga Minutes/Videos
DRY_RUN=1 npm run cli -- setup                      # once: the TEST sheet and folder
npm run cli -- check ../out/<slug>/metadata.json       # before asking for approval
npm run cli -- store ../out/<slug>/final_outro.mp4 ../out/<slug>/metadata.json --title 2 --branch local --approved
npm test                     # vitest
npm run build:n8n            # regenerate n8n/workflows/*.json after editing n8n/build.ts or n8n/code/
```

`store` is safe to re-run: it skips a row id that is already in the sheet and reuses a Drive file with the same name.

## metadata.json (written by the scheduled session)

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

## Sheet

Tab `videos`: one row per video. Status: `approved` -> `scheduling` -> `scheduled` -> `ig_publishing` -> `published`,
or `failed` with the reason in `error`.

- Retry YouTube: delete any half-made private video in YouTube Studio, then set the status back to `approved`.
- Retry Instagram: set the status back to `scheduled`.
- A row stuck in `scheduling` or `ig_publishing` (n8n stopped mid-run): check YouTube or Instagram, then set the status
  by hand.

Tab `settings`: one row with `key` = `instagram`. Paste the first long-lived Instagram token into `instagram_token`;
workflow C keeps it fresh. Anyone who can open the sheet can read the token, so do not share the sheet.

## One-time setup

### Google Cloud (one project for the TypeScript side and n8n)

1. Enable the Google Drive API, Google Sheets API and YouTube Data API v3.
2. OAuth consent screen: External, add your Gmail as a test user, then **Publish app** ("In production"). In "Testing"
   mode refresh tokens expire after 7 days. The "unverified app" warning is fine for your own account.
3. Your existing Desktop OAuth client works for `npm run auth`. Put its id and secret in `automation/.env`.
4. For n8n's Google credentials, add a **Web application** client with the redirect URI
   `http://localhost:5678/rest/oauth2-credential/callback` (unless your existing n8n Google credentials already work).

### Scheduled task on this PC

```powershell
pwsh -File automation/scripts/register-task.ps1             # create or update the task
Start-ScheduledTask -TaskName "Saga Minutes video idea"     # try it now
Disable-ScheduledTask -TaskName "Saga Minutes video idea"   # pause it
Unregister-ScheduledTask -TaskName "Saga Minutes video idea"  # remove it
```

Windows Task Scheduler runs `scripts/start-video-session.ps1` on Monday, Wednesday and Friday at 21:00 PC time. It opens
a Claude Code window in this folder, which follows `scheduled-task-prompt.md` and asks for the next video idea. Remote
Control is on, so you can also answer in the Claude app on your phone. Project knowledge comes from this folder as it is
on disk, not from GitHub: edits to the prompt, skills or docs count from the next run, with no push needed.

- The PC must be on, awake and signed in. A missed run starts at the next chance.
- Google settings come from `automation/.env`. Add `DRY_RUN=1` there for the first run.

### n8n

1. Recreate the container with Berlin time (the data stays in the `n8n_data` volume):
   ```sh
   docker stop n8n && docker rm n8n
   docker run -d --name n8n --restart unless-stopped -p 5678:5678 -e N8N_ENFORCE_SETTINGS_FILE_PERMISSIONS=true -e GENERIC_TIMEZONE=Europe/Berlin -e TZ=Europe/Berlin -v n8n_data:/home/node/.n8n n8nio/n8n
   ```
2. Import `n8n/workflows/*.json` (Workflows > Import from file), or:
   `docker cp <file> n8n:/tmp/ && docker exec n8n n8n import:workflow --input=/tmp/<file>`.
3. Make credentials and choose them on the nodes: Google Sheets OAuth2, Google Drive OAuth2, YouTube OAuth2 (also used
   by the "Schedule and translate" HTTP node), Gmail OAuth2.
4. In each workflow's **Config** node set `sheet_id`, `test_sheet_id`, `notify_email`, and in "publish Instagram" also
   `ig_user_id` (your Instagram professional account id) and `graph_version` (the current Graph API version, see
   developers.facebook.com/docs/graph-api/changelog).
5. Instagram: the Meta app needs the Instagram API with Instagram Login, with the permissions
   `instagram_business_basic` and `instagram_business_content_publish`. Make a long-lived token and paste it into the
   settings tab.
6. All Config nodes start with `dry_run` = true: YouTube uploads stay private with no publish time and Instagram is
   skipped. Test once, then set `dry_run` to false and activate the three workflows.
