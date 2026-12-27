import type { VideoMetadata } from "./metadata.js";

/** Tab and column names shared by the TypeScript side and the n8n workflows. */
export const VIDEOS_TAB = "videos";
export const SETTINGS_TAB = "settings";

export const VIDEO_COLUMNS = [
  "id",
  "created_at",
  "slug",
  "topic",
  "title_en",
  "desc_en",
  "title_de",
  "desc_de",
  "title_ru",
  "desc_ru",
  "title_tr",
  "desc_tr",
  "ig_caption",
  "tags",
  "duration_s",
  "file_size_bytes",
  "drive_file_id",
  "branch",
  "status",
  "scheduled_at",
  "youtube_id",
  "instagram_id",
  "error",
] as const;
export type VideoColumn = (typeof VIDEO_COLUMNS)[number];
export type VideoRow = Record<VideoColumn, string>;

/** One row, matched on `key` = "instagram". n8n reads the token here and the weekly refresh writes it back. */
export const SETTINGS_COLUMNS = ["key", "instagram_token", "refreshed_at", "expires_at"] as const;

/**
 * Status flow: approved (TypeScript) -> scheduling -> scheduled (n8n, YouTube booked)
 * -> ig_publishing -> published (n8n, Instagram posted). Any step can end in failed.
 */
export const STATUS = {
  approved: "approved",
  scheduling: "scheduling",
  scheduled: "scheduled",
  igPublishing: "ig_publishing",
  published: "published",
  failed: "failed",
} as const;

/** Date in Berlin, for ids and Drive file names (YYYY-MM-DD). */
export function berlinDate(at: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit" }).format(at);
}

export const videoId = (slug: string, at: Date): string => `${berlinDate(at)}-${slug}`;
export const driveFileName = (slug: string, at: Date): string => `${videoId(slug, at)}.mp4`;

export interface RowInput {
  meta: VideoMetadata;
  /** 1-based title number the owner approved. */
  titleNumber: number;
  createdAt: Date;
  durationS: number | null;
  fileSizeBytes: number;
  driveFileId: string;
  branch: string;
}

export function buildRow(input: RowInput): VideoRow {
  const { meta, titleNumber } = input;
  const title = meta.titles[titleNumber - 1];
  if (!title) throw new Error(`title number must be 1 to ${meta.titles.length}, got ${titleNumber}`);
  return {
    id: videoId(meta.slug, input.createdAt),
    created_at: input.createdAt.toISOString(),
    slug: meta.slug,
    topic: meta.topic,
    title_en: title.en.trim(),
    desc_en: meta.descriptions.en.trim(),
    title_de: title.de.trim(),
    desc_de: meta.descriptions.de.trim(),
    title_ru: title.ru.trim(),
    desc_ru: meta.descriptions.ru.trim(),
    title_tr: title.tr.trim(),
    desc_tr: meta.descriptions.tr.trim(),
    ig_caption: meta.igCaption.trim(),
    // The n8n YouTube node splits tags on "," without trimming.
    tags: meta.tags.map((t) => t.trim()).join(","),
    duration_s: input.durationS === null ? "" : input.durationS.toFixed(1),
    file_size_bytes: String(input.fileSizeBytes),
    drive_file_id: input.driveFileId,
    branch: input.branch,
    status: STATUS.approved,
    scheduled_at: "",
    youtube_id: "",
    instagram_id: "",
    error: "",
  };
}

/** Puts row values in the order of the sheet's header row; unknown headers get "". */
export function toSheetValues(row: VideoRow, header: string[]): string[] {
  return header.map((h) => (h in row ? row[h as VideoColumn] : ""));
}
