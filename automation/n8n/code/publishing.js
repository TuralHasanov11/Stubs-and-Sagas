// Pure functions used by the n8n Code nodes. n8n/build.ts copies this file into each Code node
// (with the `export` words removed) and adds a few lines that call one function.
// Tests import it directly. Luxon's DateTime is passed in: n8n provides it, tests use the npm package.

export const SLOT = { zone: "Europe/Berlin", weekdays: [2, 4, 6], hour: 19, bufferHours: 3 };

/** Statuses that hold a booked slot. A failed row frees its slot. */
export const BOOKED = ["scheduling", "scheduled", "ig_publishing", "published"];

/**
 * First Tue/Thu/Sat 19:00 Berlin that is after the latest booked slot and at least
 * bufferHours from now. Past gaps are never filled. Returns an ISO string in UTC.
 */
export function nextSlot(DateTime, latestIso, nowIso, slot = SLOT) {
  const now = DateTime.fromISO(nowIso, { zone: slot.zone });
  const earliest = now.plus({ hours: slot.bufferHours });
  const latest = latestIso ? DateTime.fromISO(latestIso, { zone: slot.zone }) : null;
  const from = latest && latest > earliest ? latest : earliest;
  let day = from.startOf("day");
  for (let i = 0; i < 15; i++, day = day.plus({ days: 1 })) {
    const cand = day.set({ hour: slot.hour, minute: 0, second: 0, millisecond: 0 });
    if (!slot.weekdays.includes(cand.weekday)) continue;
    if (cand < earliest) continue;
    if (latest && cand <= latest) continue;
    return cand.toUTC().toISO({ suppressMilliseconds: true });
  }
  throw new Error("no slot found in the next 15 days");
}

const byCreated = (a, b) => String(a.created_at).localeCompare(String(b.created_at));

/** Oldest approved row and the slot it gets, or null when there is nothing to schedule. */
export function pickNextApproved(DateTime, rows, nowIso, slot = SLOT) {
  const valid = rows.filter((r) => r && r.id);
  const next = valid.filter((r) => r.status === "approved").sort(byCreated)[0];
  if (!next) return null;
  const latest = valid
    .filter((r) => BOOKED.includes(r.status) && r.scheduled_at)
    .map((r) => DateTime.fromISO(String(r.scheduled_at)))
    .filter((d) => d.isValid)
    .sort((a, b) => b.toMillis() - a.toMillis())[0];
  return { row: next, slot: nextSlot(DateTime, latest ? latest.toISO() : null, nowIso, slot) };
}

/** Body for PUT youtube/v3/videos?part=snippet,status,localizations. dryRun: private, no publishAt. */
export function youtubeUpdateBody(row, videoId, slotIso, dryRun) {
  const status = { privacyStatus: "private", selfDeclaredMadeForKids: false };
  if (!dryRun) status.publishAt = slotIso;
  return {
    id: videoId,
    snippet: {
      title: row.title_en,
      description: row.desc_en,
      categoryId: "1",
      defaultLanguage: "en",
      tags: String(row.tags || "").split(",").map((t) => t.trim()).filter(Boolean),
    },
    status,
    localizations: {
      de: { title: row.title_de, description: row.desc_de },
      ru: { title: row.title_ru, description: row.desc_ru },
      tr: { title: row.title_tr, description: row.desc_tr },
    },
  };
}

/** A row whose slot has come and still waits for Instagram. late: more than lateMinutes after the slot. */
export function pickDueInstagram(DateTime, rows, nowIso, lateMinutes = 20) {
  const now = DateTime.fromISO(nowIso);
  const due = rows
    .filter((r) => r && r.id && r.status === "scheduled" && !r.instagram_id && r.scheduled_at)
    .filter((r) => DateTime.fromISO(String(r.scheduled_at)) <= now)
    .sort((a, b) => String(a.scheduled_at).localeCompare(String(b.scheduled_at)))[0];
  if (!due) return null;
  const minutesLate = Math.round(now.diff(DateTime.fromISO(String(due.scheduled_at)), "minutes").minutes);
  return { row: due, late: minutesLate > lateMinutes, minutesLate };
}

/** What to do after polling an Instagram media container. */
export function igContainerState(statusCode, attempt, maxAttempts = 40) {
  if (statusCode === "FINISHED") return "publish";
  if (statusCode === "ERROR" || statusCode === "EXPIRED") return "fail";
  return attempt + 1 >= maxAttempts ? "fail" : "wait";
}

/** The instagram row of the settings tab, or an error message when the token is missing. */
export function instagramSettings(rows) {
  const row = rows.find((r) => r && r.key === "instagram");
  if (!row || !row.instagram_token) return { error: "No Instagram token in the settings tab (key = instagram)." };
  return { token: String(row.instagram_token), refreshedAt: row.refreshed_at || "", expiresAt: row.expires_at || "" };
}

/** Values to write after GET graph.instagram.com/refresh_access_token. */
export function refreshedSettings(DateTime, response, nowIso) {
  if (!response || !response.access_token) throw new Error("Instagram returned no access_token");
  const now = DateTime.fromISO(nowIso).toUTC();
  return {
    key: "instagram",
    instagram_token: response.access_token,
    refreshed_at: now.toISO({ suppressMilliseconds: true }),
    expires_at: now.plus({ seconds: Number(response.expires_in) || 0 }).toISO({ suppressMilliseconds: true }),
  };
}

/** Pulls a readable message out of an n8n error item. */
export function errorMessage(json) {
  if (!json) return "unknown error";
  const e = json.error;
  if (typeof e === "string") return e;
  if (e && typeof e === "object") return String(e.message || e.description || JSON.stringify(e)).slice(0, 500);
  return String(json.message || JSON.stringify(json)).slice(0, 500);
}
