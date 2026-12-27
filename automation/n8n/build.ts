/**
 * Builds the three n8n workflows into n8n/workflows/*.json. Run: npm run build:n8n
 * Code nodes get n8n/code/publishing.js (tested by test/publishing.test.ts) plus a short entry snippet.
 * Credentials are not in the files: pick them in n8n after the import (see automation/README.md).
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SETTINGS_COLUMNS, SETTINGS_TAB, VIDEO_COLUMNS, VIDEOS_TAB } from "../src/row.js";

const DIR = path.dirname(fileURLToPath(import.meta.url));
const LIB = fs.readFileSync(path.join(DIR, "code", "publishing.js"), "utf8").replace(/^export /gm, "");

type Json = Record<string, unknown>;
export interface N8nNode {
  id: string;
  name: string;
  type: string;
  typeVersion: number;
  position: [number, number];
  parameters: Json;
  [extra: string]: unknown;
}
export interface Workflow {
  id: string;
  name: string;
  nodes: N8nNode[];
  connections: Record<string, { main: { node: string; type: "main"; index: number }[][] }>;
  settings: Json;
  active: boolean;
}

const uuid = (seed: string): string => {
  const h = crypto.createHash("sha1").update(seed).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20, 32)}`;
};

class Builder {
  nodes: N8nNode[] = [];
  connections: Workflow["connections"] = {};
  constructor(readonly name: string) {}

  add(name: string, type: string, typeVersion: number, position: [number, number], parameters: Json, extra: Json = {}): string {
    this.nodes.push({ id: uuid(`${this.name}/${name}`), name, type, typeVersion, position, parameters, ...extra });
    return name;
  }

  /** from output `output` (0 = main/true, 1 = error/false) to `to`. */
  link(from: string, to: string, output = 0): void {
    const outs = (this.connections[from] ??= { main: [] }).main;
    while (outs.length <= output) outs.push([]);
    outs[output]!.push({ node: to, type: "main", index: 0 });
  }

  chain(...names: string[]): void {
    for (let i = 1; i < names.length; i++) this.link(names[i - 1]!, names[i]!);
  }

  build(id: string): Workflow {
    return {
      id,
      name: this.name,
      nodes: this.nodes,
      connections: this.connections,
      settings: { executionOrder: "v1", timezone: "Europe/Berlin", saveManualExecutions: true, saveDataErrorExecution: "all" },
      active: false,
    };
  }
}

// ---------------------------------------------------------------- shared node shapes
const CFG = "$('Config').first().json";
const SHEET_ID = `={{ ${CFG}.dry_run ? ${CFG}.test_sheet_id : ${CFG}.sheet_id }}`;
const ON_ERROR = { onError: "continueErrorOutput" };

const code = (entry: string): Json => ({ mode: "runOnceForAllItems", jsCode: `${LIB}\n// ---- entry\n${entry.trim()}\n` });

const configNode = (b: Builder, pos: [number, number], extra: { name: string; value: string | boolean; type: string }[] = []) =>
  b.add("Config", "n8n-nodes-base.set", 3.4, pos, {
    assignments: {
      assignments: [
        { id: uuid(`${b.name}/cfg/dry_run`), name: "dry_run", value: true, type: "boolean" },
        { id: uuid(`${b.name}/cfg/sheet_id`), name: "sheet_id", value: "PASTE_SHEET_ID", type: "string" },
        { id: uuid(`${b.name}/cfg/test_sheet_id`), name: "test_sheet_id", value: "PASTE_TEST_SHEET_ID", type: "string" },
        { id: uuid(`${b.name}/cfg/notify_email`), name: "notify_email", value: "PASTE_YOUR_GMAIL", type: "string" },
        ...extra.map((e) => ({ id: uuid(`${b.name}/cfg/${e.name}`), ...e })),
      ],
    },
    options: {},
  });

const sheetRef = (tab: string): Json => ({
  documentId: { __rl: true, value: SHEET_ID, mode: "id" },
  sheetName: { __rl: true, value: tab, mode: "name" },
});

const readSheet = (b: Builder, name: string, tab: string, pos: [number, number]) =>
  b.add(name, "n8n-nodes-base.googleSheets", 4.7, pos, { operation: "read", ...sheetRef(tab), options: {} }, { alwaysOutputData: true, executeOnce: true });

const schema = (cols: readonly string[]) =>
  cols.map((c) => ({ id: c, displayName: c, required: false, defaultMatch: false, display: true, type: "string", canBeUsedToMatch: true }));

const updateSheet = (b: Builder, name: string, tab: string, cols: readonly string[], match: string, values: Record<string, string>, pos: [number, number]) =>
  b.add(name, "n8n-nodes-base.googleSheets", 4.7, pos, {
    operation: "update",
    ...sheetRef(tab),
    columns: { mappingMode: "defineBelow", value: values, matchingColumns: [match], schema: schema(cols) },
    options: { cellFormat: "RAW" },
  });

const updateVideo = (b: Builder, name: string, values: Record<string, string>, pos: [number, number]) =>
  updateSheet(b, name, VIDEOS_TAB, VIDEO_COLUMNS, "id", values, pos);

const gmail = (b: Builder, name: string, subject: string, message: string, pos: [number, number]) =>
  b.add(name, "n8n-nodes-base.gmail", 2.1, pos, {
    sendTo: `={{ ${CFG}.notify_email }}`,
    subject,
    emailType: "text",
    message,
    options: { appendAttribution: false },
  });

const downloadVideo = (b: Builder, fileIdExpr: string, pos: [number, number]) =>
  b.add(
    "Download video",
    "n8n-nodes-base.googleDrive",
    3,
    pos,
    { operation: "download", fileId: { __rl: true, value: `={{ ${fileIdExpr} }}`, mode: "id" }, options: {} },
    ON_ERROR,
  );

const params = (entries: [string, string][]) => ({ parameters: entries.map(([name, value]) => ({ name, value })) });

// ---------------------------------------------------------------- A: schedule YouTube
export function scheduleYoutube(): Workflow {
  const b = new Builder("Saga Minutes - schedule YouTube");
  const PICK = "$('Pick next').first().json";
  b.add("Every 15 minutes", "n8n-nodes-base.scheduleTrigger", 1.2, [0, 0], { rule: { interval: [{ field: "minutes", minutesInterval: 15 }] } });
  configNode(b, [220, 0]);
  readSheet(b, "Read videos", VIDEOS_TAB, [440, 0]);
  b.add(
    "Pick next",
    "n8n-nodes-base.code",
    2,
    [660, 0],
    code(`
const rows = $input.all().map((i) => i.json);
const pick = pickNextApproved(DateTime, rows, DateTime.now().toISO());
if (!pick) return [];
return [{ json: { ...pick.row, slot: pick.slot } }];`),
  );
  updateVideo(b, "Lock row", { id: `={{ ${PICK}.id }}`, status: "scheduling", scheduled_at: `={{ ${PICK}.slot }}`, error: "" }, [880, 0]);
  downloadVideo(b, `${PICK}.drive_file_id`, [1100, 0]);
  b.add(
    "Upload to YouTube",
    "n8n-nodes-base.youTube",
    1,
    [1320, 0],
    {
      resource: "video",
      operation: "upload",
      title: `={{ ${PICK}.title_en }}`,
      regionCode: "DE",
      categoryId: "1",
      binaryProperty: "data",
      options: {
        defaultLanguage: "en",
        description: `={{ ${PICK}.desc_en }}`,
        tags: `={{ ${PICK}.tags }}`,
        privacyStatus: "private",
        selfDeclaredMadeForKids: false,
      },
    },
    ON_ERROR,
  );
  b.add(
    "Build YouTube update",
    "n8n-nodes-base.code",
    2,
    [1540, 0],
    code(`
const row = $('Pick next').first().json;
const cfg = $('Config').first().json;
return [{ json: youtubeUpdateBody(row, $input.first().json.id, row.slot, cfg.dry_run) }];`),
  );
  b.add(
    "Schedule and translate",
    "n8n-nodes-base.httpRequest",
    4.2,
    [1760, 0],
    {
      method: "PUT",
      url: "https://www.googleapis.com/youtube/v3/videos",
      authentication: "predefinedCredentialType",
      nodeCredentialType: "youTubeOAuth2Api",
      sendQuery: true,
      queryParameters: params([["part", "snippet,status,localizations"]]),
      sendBody: true,
      specifyBody: "json",
      jsonBody: "={{ JSON.stringify($json) }}",
      options: {},
    },
    ON_ERROR,
  );
  updateVideo(b, "Mark scheduled", { id: `={{ ${PICK}.id }}`, status: "scheduled", youtube_id: "={{ $json.id }}" }, [1980, 0]);
  gmail(
    b,
    "Email scheduled",
    `={{ (${CFG}.dry_run ? '[DRY RUN] ' : '') + 'YouTube scheduled: ' + ${PICK}.title_en }}`,
    `={{ ${CFG}.dry_run
  ? 'Dry run: uploaded as private with no publish time.\\nhttps://studio.youtube.com/video/' + $('Upload to YouTube').first().json.id + '/edit'
  : 'Goes live on YouTube at ' + DateTime.fromISO(${PICK}.slot).setZone('Europe/Berlin').toFormat('cccc d LLLL yyyy, HH:mm') + ' (Berlin). Instagram follows at the same time if n8n is running.\\nhttps://studio.youtube.com/video/' + $('Upload to YouTube').first().json.id + '/edit' }}`,
    [2200, 0],
  );
  b.chain("Every 15 minutes", "Config", "Read videos", "Pick next", "Lock row", "Download video", "Upload to YouTube", "Build YouTube update", "Schedule and translate", "Mark scheduled", "Email scheduled");

  b.add(
    "Failure details",
    "n8n-nodes-base.code",
    2,
    [1540, 300],
    code(`
const row = $('Pick next').first().json;
let youtubeId = '';
try { youtubeId = $('Upload to YouTube').first().json.id || ''; } catch (e) {}
return [{ json: { id: row.id, title: row.title_en, youtube_id: youtubeId, error: errorMessage($input.first().json) } }];`),
  );
  updateVideo(b, "Mark failed", { id: "={{ $json.id }}", status: "failed", youtube_id: "={{ $json.youtube_id }}", error: "={{ $json.error }}" }, [1760, 300]);
  gmail(
    b,
    "Email failure",
    "={{ 'Saga Minutes: YouTube scheduling failed for ' + $('Failure details').first().json.title }}",
    `={{ 'Error: ' + $('Failure details').first().json.error + ($('Failure details').first().json.youtube_id
  ? '\\n\\nThe video was uploaded as private (' + $('Failure details').first().json.youtube_id + ') but not scheduled. Delete it in YouTube Studio before you retry.'
  : '') + '\\n\\nTo retry, set the row status back to approved in the sheet.' }}`,
    [1980, 300],
  );
  for (const n of ["Download video", "Upload to YouTube", "Schedule and translate"]) b.link(n, "Failure details", 1);
  b.chain("Failure details", "Mark failed", "Email failure");
  return b.build("SagaMinutesYTsch");
}

// ---------------------------------------------------------------- B: publish Instagram
export function publishInstagram(): Workflow {
  const b = new Builder("Saga Minutes - publish Instagram");
  const PICK = "$('Pick due').first().json";
  const GRAPH = `https://graph.instagram.com/{{ ${CFG}.graph_version }}`;
  b.add("Tue/Thu/Sat 19:00", "n8n-nodes-base.scheduleTrigger", 1.2, [0, -200], { rule: { interval: [{ field: "cronExpression", expression: "0 19 * * 2,4,6" }] } });
  // Minute 30, so it never races the 19:00 run for the same row.
  b.add("Every hour (catch up)", "n8n-nodes-base.scheduleTrigger", 1.2, [0, 0], { rule: { interval: [{ field: "cronExpression", expression: "30 * * * *" }] } });
  b.add("n8n started", "n8n-nodes-base.n8nTrigger", 1, [0, 200], { events: ["init"] });
  configNode(b, [220, 0], [
    { name: "ig_user_id", value: "PASTE_INSTAGRAM_USER_ID", type: "string" },
    { name: "graph_version", value: "v24.0", type: "string" },
  ]);
  readSheet(b, "Read videos", VIDEOS_TAB, [440, 0]);
  readSheet(b, "Read settings", SETTINGS_TAB, [660, 0]);
  b.add(
    "Pick due",
    "n8n-nodes-base.code",
    2,
    [880, 0],
    code(`
const cfg = $('Config').first().json;
if (cfg.dry_run) return []; // dry run never posts to Instagram
const rows = $('Read videos').all().map((i) => i.json);
const pick = pickDueInstagram(DateTime, rows, DateTime.now().toISO());
if (!pick) return [];
const ig = instagramSettings($('Read settings').all().map((i) => i.json));
if (ig.error) throw new Error(ig.error);
return [{ json: { ...pick.row, late: pick.late, minutes_late: pick.minutesLate, token: ig.token } }];`),
    ON_ERROR,
  );
  updateVideo(b, "Lock row", { id: `={{ ${PICK}.id }}`, status: "ig_publishing", error: "" }, [1100, 0]);
  b.add(
    "Create container",
    "n8n-nodes-base.httpRequest",
    4.2,
    [1320, 0],
    {
      method: "POST",
      url: `=${GRAPH}/{{ ${CFG}.ig_user_id }}/media`,
      sendBody: true,
      contentType: "form-urlencoded",
      bodyParameters: params([
        ["media_type", "REELS"],
        ["upload_type", "resumable"],
        ["share_to_feed", "true"],
        ["caption", `={{ ${PICK}.ig_caption }}`],
        ["access_token", `={{ ${PICK}.token }}`],
      ]),
      options: {},
    },
    ON_ERROR,
  );
  downloadVideo(b, `${PICK}.drive_file_id`, [1540, 0]);
  b.add(
    "Upload to Instagram",
    "n8n-nodes-base.httpRequest",
    4.2,
    [1760, 0],
    {
      method: "POST",
      url: "={{ $('Create container').first().json.uri }}",
      sendHeaders: true,
      headerParameters: params([
        ["Authorization", `=OAuth {{ ${PICK}.token }}`],
        ["offset", "0"],
        ["file_size", `={{ ${PICK}.file_size_bytes }}`],
      ]),
      sendBody: true,
      contentType: "binaryData",
      inputDataFieldName: "data",
      options: { timeout: 600000 },
    },
    ON_ERROR,
  );
  b.add("Wait 30 s", "n8n-nodes-base.wait", 1.1, [1980, 0], { resume: "timeInterval", amount: 30, unit: "seconds" });
  b.add(
    "Check container",
    "n8n-nodes-base.httpRequest",
    4.2,
    [2200, 0],
    {
      method: "GET",
      url: `=${GRAPH}/{{ $('Create container').first().json.id }}`,
      sendQuery: true,
      queryParameters: params([
        ["fields", "status_code,status"],
        ["access_token", `={{ ${PICK}.token }}`],
      ]),
      options: {},
    },
    ON_ERROR,
  );
  b.add(
    "Decide",
    "n8n-nodes-base.code",
    2,
    [2420, 0],
    code(`
const s = $input.first().json;
return [{ json: { state: igContainerState(s.status_code, $runIndex), status_code: s.status_code, status: s.status || '' } }];`),
  );
  const ifState = (name: string, value: string, pos: [number, number]) =>
    b.add(name, "n8n-nodes-base.if", 2.2, pos, {
      conditions: {
        options: { caseSensitive: true, leftValue: "", typeValidation: "strict", version: 2 },
        conditions: [{ id: uuid(`${name}/cond`), leftValue: "={{ $json.state }}", rightValue: value, operator: { type: "string", operation: "equals" } }],
        combinator: "and",
      },
      options: {},
    });
  ifState("Ready?", "publish", [2640, 0]);
  ifState("Still processing?", "wait", [2640, 200]);
  b.add(
    "Publish reel",
    "n8n-nodes-base.httpRequest",
    4.2,
    [2860, -100],
    {
      method: "POST",
      url: `=${GRAPH}/{{ ${CFG}.ig_user_id }}/media_publish`,
      sendBody: true,
      contentType: "form-urlencoded",
      bodyParameters: params([
        ["creation_id", "={{ $('Create container').first().json.id }}"],
        ["access_token", `={{ ${PICK}.token }}`],
      ]),
      options: {},
    },
    ON_ERROR,
  );
  updateVideo(b, "Mark published", { id: `={{ ${PICK}.id }}`, status: "published", instagram_id: "={{ $json.id }}" }, [3080, -100]);
  gmail(
    b,
    "Email published",
    `={{ (${PICK}.late ? 'Posted late on Instagram: ' : 'Posted on Instagram: ') + ${PICK}.title_en }}`,
    `={{ (${PICK}.late ? 'The 19:00 slot was missed by ' + ${PICK}.minutes_late + ' minutes (n8n was not running), so the Reel went out now.\\n\\n' : '') + 'Instagram media id: ' + $('Publish reel').first().json.id + '\\nYouTube: https://youtu.be/' + ${PICK}.youtube_id }}`,
    [3300, -100],
  );
  b.add(
    "Container failed",
    "n8n-nodes-base.code",
    2,
    [2860, 300],
    code(`
const s = $input.first().json;
return [{ json: { error: 'Instagram did not finish processing the video (' + s.status_code + (s.status ? ': ' + s.status : '') + ')' } }];`),
  );
  b.chain("Tue/Thu/Sat 19:00", "Config");
  b.chain("Every hour (catch up)", "Config");
  b.chain("n8n started", "Config");
  b.chain("Config", "Read videos", "Read settings", "Pick due", "Lock row", "Create container", "Download video", "Upload to Instagram", "Wait 30 s", "Check container", "Decide", "Ready?");
  b.link("Ready?", "Publish reel", 0);
  b.link("Ready?", "Still processing?", 1);
  b.link("Still processing?", "Wait 30 s", 0);
  b.link("Still processing?", "Container failed", 1);
  b.chain("Publish reel", "Mark published", "Email published");

  b.add(
    "Failure details",
    "n8n-nodes-base.code",
    2,
    [3080, 300],
    code(`
let row = {};
try { row = $('Pick due').first().json; } catch (e) {}
return [{ json: { id: row.id || '', title: row.title_en || '(no video picked)', error: errorMessage($input.first().json) } }];`),
  );
  b.add("Has row?", "n8n-nodes-base.if", 2.2, [3300, 300], {
    conditions: {
      options: { caseSensitive: true, leftValue: "", typeValidation: "strict", version: 2 },
      conditions: [{ id: uuid("Has row?/cond"), leftValue: "={{ $json.id }}", rightValue: "", operator: { type: "string", operation: "notEmpty", singleValue: true } }],
      combinator: "and",
    },
    options: {},
  });
  updateVideo(b, "Mark failed", { id: "={{ $json.id }}", status: "failed", error: "={{ $json.error }}" }, [3520, 200]);
  gmail(
    b,
    "Email failure",
    "={{ 'Saga Minutes: Instagram post failed for ' + $('Failure details').first().json.title }}",
    "={{ 'Error: ' + $('Failure details').first().json.error + '\\n\\nThe YouTube video is not affected. To retry Instagram, set the row status back to scheduled in the sheet.' }}",
    [3740, 300],
  );
  for (const n of ["Pick due", "Create container", "Download video", "Upload to Instagram", "Check container", "Publish reel"]) b.link(n, "Failure details", 1);
  b.chain("Container failed", "Failure details", "Has row?");
  b.link("Has row?", "Mark failed", 0);
  b.link("Has row?", "Email failure", 1);
  b.chain("Mark failed", "Email failure");
  return b.build("SagaMinutesIGpub");
}

// ---------------------------------------------------------------- C: refresh the Instagram token
export function refreshInstagramToken(): Workflow {
  const b = new Builder("Saga Minutes - refresh Instagram token");
  b.add("Every Monday 10:00", "n8n-nodes-base.scheduleTrigger", 1.2, [0, 0], {
    rule: { interval: [{ field: "weeks", weeksInterval: 1, triggerAtDay: [1], triggerAtHour: 10 }] },
  });
  configNode(b, [220, 0]);
  readSheet(b, "Read settings", SETTINGS_TAB, [440, 0]);
  b.add(
    "Current token",
    "n8n-nodes-base.code",
    2,
    [660, 0],
    code(`
const ig = instagramSettings($input.all().map((i) => i.json));
if (ig.error) throw new Error(ig.error);
return [{ json: ig }];`),
    ON_ERROR,
  );
  b.add(
    "Refresh token",
    "n8n-nodes-base.httpRequest",
    4.2,
    [880, 0],
    {
      method: "GET",
      url: "https://graph.instagram.com/refresh_access_token",
      sendQuery: true,
      queryParameters: params([
        ["grant_type", "ig_refresh_token"],
        ["access_token", "={{ $json.token }}"],
      ]),
      options: {},
    },
    ON_ERROR,
  );
  b.add("New values", "n8n-nodes-base.code", 2, [1100, 0], code(`return [{ json: refreshedSettings(DateTime, $input.first().json, DateTime.now().toISO()) }];`), ON_ERROR);
  updateSheet(
    b,
    "Save token",
    SETTINGS_TAB,
    SETTINGS_COLUMNS,
    "key",
    { key: "instagram", instagram_token: "={{ $json.instagram_token }}", refreshed_at: "={{ $json.refreshed_at }}", expires_at: "={{ $json.expires_at }}" },
    [1320, 0],
  );
  gmail(
    b,
    "Email failure",
    "Saga Minutes: Instagram token refresh failed",
    "={{ 'Error: ' + errorMessageText + '\\n\\nThe token stops working 60 days after its last refresh. Make a new long-lived token in the Meta app dashboard and paste it into the settings tab (key = instagram).' }}".replace(
      "errorMessageText",
      "($json.error && ($json.error.message || $json.error)) || 'unknown error'",
    ),
    [1100, 300],
  );
  b.chain("Every Monday 10:00", "Config", "Read settings", "Current token", "Refresh token", "New values", "Save token");
  for (const n of ["Current token", "Refresh token", "New values"]) b.link(n, "Email failure", 1);
  return b.build("SagaMinutesIGtok");
}

export const WORKFLOWS = { "schedule-youtube": scheduleYoutube, "publish-instagram": publishInstagram, "refresh-instagram-token": refreshInstagramToken };

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const out = path.join(DIR, "workflows");
  fs.mkdirSync(out, { recursive: true });
  for (const [file, make] of Object.entries(WORKFLOWS)) {
    fs.writeFileSync(path.join(out, `${file}.json`), JSON.stringify(make(), null, 2) + "\n");
    console.log(`wrote n8n/workflows/${file}.json`);
  }
}
