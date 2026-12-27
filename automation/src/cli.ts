/**
 * Saga Minutes automation commands.
 *
 *   setup                                   create the sheet and the Drive folder once (DRY_RUN=1: the test ones)
 *   check  <metadata.json>                  validate the upload text before asking the owner
 *   store  <video.mp4> <metadata.json> --title N --branch B --approved
 *                                           after the owner approved: upload to Drive, add the sheet row
 */
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { googleConfig, isDryRun, loadEnvFile, storeConfig, writeEnvValues } from "./config.js";
import { checkMetadata, parseMetadata } from "./metadata.js";
import { buildRow, driveFileName, videoId } from "./row.js";
import { authorizedClient } from "./google/auth.js";
import { driveClient, ensureFolderPath, uploadVideo } from "./google/drive.js";
import { appendRow, createSpreadsheet, findRow, sheetsClient } from "./google/sheets.js";

export interface StoreArgs {
  video: string;
  metadata: string;
  titleNumber: number;
  branch: string;
}

export function parseStoreArgs(argv: string[]): StoreArgs {
  const positional: string[] = [];
  let titleNumber = 1;
  let branch = "";
  let approved = false;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]!;
    if (a === "--title") titleNumber = Number(argv[++i]);
    else if (a === "--branch") branch = argv[++i] ?? "";
    else if (a === "--approved") approved = true;
    else if (a.startsWith("--")) throw new Error(`Unknown option ${a}`);
    else positional.push(a);
  }
  const [video, metadata] = positional;
  if (!video || !metadata) throw new Error("Usage: store <video.mp4> <metadata.json> --title N --branch B --approved");
  if (!approved) throw new Error("store runs only after the owner approved the video: pass --approved");
  if (!Number.isInteger(titleNumber) || titleNumber < 1 || titleNumber > 3) throw new Error("--title must be 1, 2 or 3");
  if (!branch) throw new Error("--branch is required (the git branch with the video's code)");
  return { video, metadata, titleNumber, branch };
}

function readJson(file: string): unknown {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function probeDuration(file: string): number | null {
  try {
    const out = execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file], { encoding: "utf8" });
    const s = Number(out.trim());
    return Number.isFinite(s) ? s : null;
  } catch {
    return null;
  }
}

async function setup(): Promise<void> {
  const dry = isDryRun();
  const auth = authorizedClient(googleConfig());
  const label = dry ? "Saga Minutes TEST" : "Saga Minutes";
  const folderId = await ensureFolderPath(driveClient(auth), [label, "Videos"]);
  const sheetId = await createSpreadsheet(sheetsClient(auth), `${label} videos`);
  const prefix = dry ? "TEST_" : "";
  writeEnvValues({ [`${prefix}SHEET_ID`]: sheetId, [`${prefix}DRIVE_FOLDER_ID`]: folderId });
  console.log(`Created "${label} videos" and the folder ${label}/Videos.`);
  console.log(`${prefix}SHEET_ID=${sheetId}`);
  console.log(`${prefix}DRIVE_FOLDER_ID=${folderId}`);
  console.log("Both ids were written to automation/.env. Add them to the cloud environment and the n8n Config nodes too.");
}

function check(file: string | undefined): number {
  if (!file) throw new Error("Usage: check <metadata.json>");
  const { errors, warnings } = checkMetadata(readJson(file));
  for (const w of warnings) console.log(`WARN  ${w}`);
  for (const e of errors) console.log(`ERROR ${e}`);
  console.log(errors.length ? "FAIL" : "PASS");
  return errors.length ? 1 : 0;
}

async function store(args: StoreArgs): Promise<void> {
  const config = storeConfig();
  if (!fs.existsSync(args.video) || !args.video.toLowerCase().endsWith(".mp4")) throw new Error(`No mp4 at ${args.video}`);
  const meta = parseMetadata(readJson(args.metadata));
  const now = new Date();
  const id = videoId(meta.slug, now);
  const auth = authorizedClient(googleConfig());
  const sheets = sheetsClient(auth);

  if (config.dryRun) console.log("DRY_RUN: using the test sheet and test folder.");
  const existing = await findRow(sheets, config.sheetId, id);
  if (existing) {
    console.log(`Row ${id} is already in the sheet with status "${existing.status}". Nothing to do.`);
    return;
  }

  console.log(`Uploading ${args.video} to Drive...`);
  const upload = await uploadVideo(driveClient(auth), config.driveFolderId, args.video, driveFileName(meta.slug, now));
  console.log(upload.reused ? `Drive already had the file (${upload.id}); reusing it.` : `Uploaded to Drive: ${upload.id}`);

  const row = buildRow({
    meta,
    titleNumber: args.titleNumber,
    createdAt: now,
    durationS: probeDuration(args.video),
    fileSizeBytes: fs.statSync(args.video).size,
    driveFileId: upload.id,
    branch: args.branch,
  });
  await appendRow(sheets, config.sheetId, row);
  console.log(`Added row ${row.id} with status "approved": "${row.title_en}".`);
  console.log("n8n picks it up within 15 minutes when the PC is on, books the next Thu/Fri/Sat 19:00 slot and emails you.");
}

export async function main(argv: string[]): Promise<number> {
  loadEnvFile();
  const [command, ...rest] = argv;
  switch (command) {
    case "setup":
      await setup();
      return 0;
    case "check":
      return check(rest[0]);
    case "store":
      await store(parseStoreArgs(rest));
      return 0;
    default:
      console.log("Commands: setup | check <metadata.json> | store <video.mp4> <metadata.json> --title N --branch B --approved");
      return command ? 1 : 0;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).then(
    (code) => process.exit(code),
    (err: unknown) => {
      console.error(`ERROR ${err instanceof Error ? err.message : String(err)}`);
      process.exit(1);
    },
  );
}
