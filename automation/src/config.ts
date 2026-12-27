import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const AUTOMATION_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const ENV_FILE = path.join(AUTOMATION_DIR, ".env");

/** Local runs read automation/.env; in the cloud the variables are already in the environment. */
export function loadEnvFile(file = ENV_FILE): void {
  if (fs.existsSync(file)) process.loadEnvFile(file);
}

export interface GoogleConfig {
  clientId: string;
  clientSecret: string;
  refreshToken: string;
}

export interface StoreConfig {
  dryRun: boolean;
  sheetId: string;
  driveFolderId: string;
}

export function isDryRun(env: NodeJS.ProcessEnv = process.env): boolean {
  return ["1", "true", "yes"].includes((env.DRY_RUN ?? "").trim().toLowerCase());
}

function required(env: NodeJS.ProcessEnv, name: string): string {
  const value = env[name]?.trim();
  if (!value) throw new Error(`Missing environment variable ${name}. See automation/.env.example.`);
  return value;
}

export function googleConfig(env: NodeJS.ProcessEnv = process.env): GoogleConfig {
  return {
    clientId: required(env, "GOOGLE_CLIENT_ID"),
    clientSecret: required(env, "GOOGLE_CLIENT_SECRET"),
    refreshToken: required(env, "GOOGLE_REFRESH_TOKEN"),
  };
}

export function storeConfig(env: NodeJS.ProcessEnv = process.env): StoreConfig {
  const dryRun = isDryRun(env);
  return {
    dryRun,
    sheetId: required(env, dryRun ? "TEST_SHEET_ID" : "SHEET_ID"),
    driveFolderId: required(env, dryRun ? "TEST_DRIVE_FOLDER_ID" : "DRIVE_FOLDER_ID"),
  };
}

/** Writes or replaces KEY=value lines in automation/.env, keeping every other line. */
export function writeEnvValues(values: Record<string, string>, file = ENV_FILE): void {
  const lines = fs.existsSync(file) ? fs.readFileSync(file, "utf8").split(/\r?\n/) : [];
  for (const [key, value] of Object.entries(values)) {
    const line = `${key}=${value}`;
    const at = lines.findIndex((l) => l.startsWith(`${key}=`));
    if (at >= 0) lines[at] = line;
    else lines.push(line);
  }
  fs.writeFileSync(file, lines.join("\n").replace(/\n*$/, "\n"), { mode: 0o600 });
}
