import { OAuth2Client } from "google-auth-library";
import type { GoogleConfig } from "../config.js";

/**
 * drive.file: only files this app created (the Saga Minutes folders and videos).
 * spreadsheets: the videos sheet. YouTube is n8n's job, so it is not asked for here.
 */
export const SCOPES = ["https://www.googleapis.com/auth/drive.file", "https://www.googleapis.com/auth/spreadsheets"];

export function authorizedClient(config: GoogleConfig): OAuth2Client {
  const client = new OAuth2Client({ clientId: config.clientId, clientSecret: config.clientSecret });
  client.setCredentials({ refresh_token: config.refreshToken });
  return client;
}
