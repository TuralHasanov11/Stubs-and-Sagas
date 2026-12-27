import { sheets as sheetsApi, type sheets_v4 } from "@googleapis/sheets";
import type { OAuth2Client } from "google-auth-library";
import { SETTINGS_COLUMNS, SETTINGS_TAB, VIDEO_COLUMNS, VIDEOS_TAB, toSheetValues, type VideoRow } from "../row.js";

export function sheetsClient(auth: OAuth2Client): sheets_v4.Sheets {
  return sheetsApi({ version: "v4", auth });
}

/** Creates the spreadsheet with a `videos` tab and a `settings` tab, both with header rows. */
export async function createSpreadsheet(sheets: sheets_v4.Sheets, title: string): Promise<string> {
  const res = await sheets.spreadsheets.create({
    requestBody: {
      properties: { title, timeZone: "Europe/Berlin" },
      sheets: [
        { properties: { title: VIDEOS_TAB, gridProperties: { frozenRowCount: 1 } } },
        { properties: { title: SETTINGS_TAB, gridProperties: { frozenRowCount: 1 } } },
      ],
    },
    fields: "spreadsheetId",
  });
  const id = res.data.spreadsheetId;
  if (!id) throw new Error("Sheets did not return a spreadsheet id");
  await sheets.spreadsheets.values.batchUpdate({
    spreadsheetId: id,
    requestBody: {
      valueInputOption: "RAW",
      data: [
        { range: `${VIDEOS_TAB}!A1`, values: [[...VIDEO_COLUMNS]] },
        { range: `${SETTINGS_TAB}!A1`, values: [[...SETTINGS_COLUMNS], ["instagram", "", "", ""]] },
      ],
    },
  });
  return id;
}

async function readTab(sheets: sheets_v4.Sheets, spreadsheetId: string): Promise<string[][]> {
  const res = await sheets.spreadsheets.values.get({ spreadsheetId, range: VIDEOS_TAB, valueRenderOption: "UNFORMATTED_VALUE" });
  return (res.data.values ?? []).map((r) => r.map((c) => String(c ?? "")));
}

export async function findRow(sheets: sheets_v4.Sheets, spreadsheetId: string, id: string): Promise<Record<string, string> | null> {
  const [header, ...rows] = await readTab(sheets, spreadsheetId);
  if (!header) return null;
  const idCol = header.indexOf("id");
  const row = rows.find((r) => r[idCol] === id);
  return row ? Object.fromEntries(header.map((h, i) => [h, row[i] ?? ""])) : null;
}

/** Appends the row, in the order of the sheet's own header. RAW keeps ISO dates and ids as plain text. */
export async function appendRow(sheets: sheets_v4.Sheets, spreadsheetId: string, row: VideoRow): Promise<void> {
  const [header] = await readTab(sheets, spreadsheetId);
  if (!header?.length) throw new Error(`The ${VIDEOS_TAB} tab has no header row. Run "setup" first.`);
  const missing = VIDEO_COLUMNS.filter((c) => !header.includes(c));
  if (missing.length) throw new Error(`The ${VIDEOS_TAB} tab is missing columns: ${missing.join(", ")}`);
  await sheets.spreadsheets.values.append({
    spreadsheetId,
    range: `${VIDEOS_TAB}!A1`,
    valueInputOption: "RAW",
    insertDataOption: "INSERT_ROWS",
    requestBody: { values: [toSheetValues(row, header)] },
  });
}
