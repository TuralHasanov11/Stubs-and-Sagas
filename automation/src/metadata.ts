/**
 * The upload text for one video, written by the scheduled session (generate-video-title and
 * generate-video-description skills) to out/<slug>/metadata.json before the owner approves it.
 */
export const LANGUAGES = ["en", "de", "ru", "tr"] as const;
export type Language = (typeof LANGUAGES)[number];
export type Localized = Record<Language, string>;

export interface VideoMetadata {
  slug: string;
  topic: string;
  /** Three candidate titles; the owner picks one with "approve N". */
  titles: Localized[];
  descriptions: Localized;
  igCaption: string;
  tags: string[];
}

// Platform limits (YouTube Data API and Instagram Graph API).
export const LIMITS = {
  youtubeTitle: 100,
  youtubeDescriptionBytes: 5000,
  youtubeTagsTotal: 500,
  instagramCaption: 2200,
  instagramHashtags: 30,
  /** generate-video-title rule; only a warning. */
  preferredTitle: 55,
} as const;

export interface CheckResult {
  errors: string[];
  warnings: string[];
}

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const PLACEHOLDER = /\[[A-Z][A-Z ]*LINK\]/;

function isLocalized(value: unknown): value is Localized {
  if (typeof value !== "object" || value === null) return false;
  return LANGUAGES.every((l) => typeof (value as Record<string, unknown>)[l] === "string");
}

/** Characters as a person counts them (Cyrillic and Turkish letters are one each). */
export const charCount = (s: string): number => [...s].length;

export function checkMetadata(input: unknown): CheckResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const m = input as Partial<VideoMetadata>;

  if (typeof m !== "object" || m === null) return { errors: ["metadata is not a JSON object"], warnings };
  if (typeof m.slug !== "string" || !SLUG.test(m.slug)) errors.push("slug must be lower-case words joined by dashes");
  if (typeof m.topic !== "string" || !m.topic.trim()) errors.push("topic is empty");

  if (!Array.isArray(m.titles) || m.titles.length !== 3) {
    errors.push("titles must hold exactly 3 entries");
  } else {
    m.titles.forEach((t, i) => {
      if (!isLocalized(t)) return errors.push(`titles[${i}] needs en, de, ru and tr`);
      for (const l of LANGUAGES) {
        const title = t[l].trim();
        const where = `title ${i + 1} (${l})`;
        if (!title) errors.push(`${where} is empty`);
        if (charCount(title) > LIMITS.youtubeTitle) errors.push(`${where} is over ${LIMITS.youtubeTitle} characters`);
        else if (charCount(title) > LIMITS.preferredTitle) warnings.push(`${where} is over ${LIMITS.preferredTitle} characters`);
        if (/[<>]/.test(title)) errors.push(`${where} contains < or >, which YouTube rejects`);
      }
    });
  }

  if (!isLocalized(m.descriptions)) {
    errors.push("descriptions needs en, de, ru and tr");
  } else {
    for (const l of LANGUAGES) {
      const d = m.descriptions[l];
      if (!d.trim()) errors.push(`description (${l}) is empty`);
      if (Buffer.byteLength(d, "utf8") > LIMITS.youtubeDescriptionBytes)
        errors.push(`description (${l}) is over ${LIMITS.youtubeDescriptionBytes} bytes`);
      if (/[<>]/.test(d)) errors.push(`description (${l}) contains < or >, which YouTube rejects`);
      if (PLACEHOLDER.test(d)) errors.push(`description (${l}) still has a link placeholder such as [INSTAGRAM LINK]`);
    }
  }

  if (typeof m.igCaption !== "string" || !m.igCaption.trim()) {
    errors.push("igCaption is empty");
  } else {
    if (charCount(m.igCaption) > LIMITS.instagramCaption) errors.push(`igCaption is over ${LIMITS.instagramCaption} characters`);
    const hashtags = m.igCaption.match(/#[\p{L}\p{N}_]+/gu) ?? [];
    if (hashtags.length > LIMITS.instagramHashtags) errors.push(`igCaption has more than ${LIMITS.instagramHashtags} hashtags`);
    if (PLACEHOLDER.test(m.igCaption)) errors.push("igCaption still has a link placeholder");
  }

  if (!Array.isArray(m.tags) || m.tags.some((t) => typeof t !== "string" || !t.trim())) {
    errors.push("tags must be a list of non-empty strings");
  } else {
    if (m.tags.some((t) => t.includes(","))) errors.push("a tag contains a comma");
    // YouTube counts a tag with a space as if it had quotes around it, and a separator between tags.
    const total = m.tags.reduce((n, t) => n + charCount(t) + (t.includes(" ") ? 2 : 0), 0) + Math.max(0, m.tags.length - 1);
    if (total > LIMITS.youtubeTagsTotal) errors.push(`tags add up to ${total} characters; YouTube allows ${LIMITS.youtubeTagsTotal}`);
  }

  return { errors, warnings };
}

export function parseMetadata(input: unknown): VideoMetadata {
  const { errors } = checkMetadata(input);
  if (errors.length) throw new Error(`metadata.json is not valid:\n- ${errors.join("\n- ")}`);
  return input as VideoMetadata;
}
