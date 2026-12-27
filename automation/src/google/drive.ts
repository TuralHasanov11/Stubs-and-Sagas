import fs from "node:fs";
import { drive as driveApi, type drive_v3 } from "@googleapis/drive";
import type { OAuth2Client } from "google-auth-library";

const FOLDER = "application/vnd.google-apps.folder";

export function driveClient(auth: OAuth2Client): drive_v3.Drive {
  return driveApi({ version: "v3", auth });
}

const quote = (s: string): string => `'${s.replace(/\\/g, "\\\\").replace(/'/g, "\\'")}'`;

async function findChild(drive: drive_v3.Drive, parent: string, name: string, mimeType?: string): Promise<string | null> {
  const q = [`name = ${quote(name)}`, `${quote(parent)} in parents`, "trashed = false"];
  if (mimeType) q.push(`mimeType = ${quote(mimeType)}`);
  const res = await drive.files.list({ q: q.join(" and "), fields: "files(id)", pageSize: 1, spaces: "drive" });
  return res.data.files?.[0]?.id ?? null;
}

/** Finds or creates a folder path such as ["Saga Minutes", "Videos"] under My Drive. */
export async function ensureFolderPath(drive: drive_v3.Drive, names: string[]): Promise<string> {
  let parent = "root";
  for (const name of names) {
    const found = await findChild(drive, parent, name, FOLDER);
    if (found) {
      parent = found;
      continue;
    }
    const res = await drive.files.create({ requestBody: { name, mimeType: FOLDER, parents: [parent] }, fields: "id" });
    if (!res.data.id) throw new Error(`Drive did not return an id for folder ${name}`);
    parent = res.data.id;
  }
  return parent;
}

export interface UploadResult {
  id: string;
  reused: boolean;
}

/** Uploads the mp4 unless a file with the same name is already in the folder (a re-run after a failure). */
export async function uploadVideo(drive: drive_v3.Drive, folderId: string, file: string, name: string): Promise<UploadResult> {
  const existing = await findChild(drive, folderId, name);
  if (existing) return { id: existing, reused: true };
  const res = await drive.files.create(
    {
      requestBody: { name, parents: [folderId], mimeType: "video/mp4" },
      media: { mimeType: "video/mp4", body: fs.createReadStream(file) },
      fields: "id,size",
    },
    { onUploadProgress: progress(fs.statSync(file).size) },
  );
  if (!res.data.id) throw new Error("Drive did not return an id for the uploaded video");
  return { id: res.data.id, reused: false };
}

function progress(total: number): (e: { bytesRead: number }) => void {
  let shown = -10;
  return (e) => {
    const pct = Math.floor((e.bytesRead / total) * 100);
    if (pct - shown >= 10) {
      shown = pct;
      console.log(`  uploaded ${pct}%`);
    }
  };
}
