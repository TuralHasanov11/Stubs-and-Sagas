import { describe, expect, it } from "vitest";
import { DateTime } from "luxon";
import {
  errorMessage,
  igContainerState,
  instagramSettings,
  nextSlot,
  pickDueInstagram,
  pickNextApproved,
  refreshedSettings,
  youtubeUpdateBody,
} from "../n8n/code/publishing.js";

// Berlin wall-clock helper -> ISO in UTC
const berlin = (s: string): string => DateTime.fromISO(s, { zone: "Europe/Berlin" }).toUTC().toISO()!;
const asBerlin = (iso: string): string => DateTime.fromISO(iso).setZone("Europe/Berlin").toFormat("ccc yyyy-LL-dd HH:mm");

describe("nextSlot", () => {
  it("takes the next Tue/Thu/Sat 19:00 when nothing is booked", () => {
    // Monday 28 Dec 2026, 21:00 -> Tuesday 29 Dec
    expect(asBerlin(nextSlot(DateTime, null, berlin("2026-12-28T21:00")))).toBe("Tue 2026-12-29 19:00");
  });

  it("goes after the latest booked slot", () => {
    expect(asBerlin(nextSlot(DateTime, berlin("2026-12-29T19:00"), berlin("2026-12-28T21:00")))).toBe("Thu 2026-12-31 19:00");
    expect(asBerlin(nextSlot(DateTime, berlin("2026-12-31T19:00"), berlin("2026-12-28T21:00")))).toBe("Sat 2027-01-02 19:00");
    expect(asBerlin(nextSlot(DateTime, berlin("2027-01-02T19:00"), berlin("2026-12-28T21:00")))).toBe("Tue 2027-01-05 19:00");
  });

  it("follows an old Friday booking with the next new day", () => {
    // Fridays were publishing days until 28 Dec 2026; rows booked then keep their date
    expect(asBerlin(nextSlot(DateTime, berlin("2027-01-01T19:00"), berlin("2026-12-28T21:00")))).toBe("Sat 2027-01-02 19:00");
  });

  it("never fills a gap in the past", () => {
    // latest booking was weeks ago; the next slot is still the first one after now
    expect(asBerlin(nextSlot(DateTime, berlin("2026-11-05T19:00"), berlin("2026-12-29T10:00")))).toBe("Tue 2026-12-29 19:00");
  });

  it("keeps a 3 hour buffer before the slot", () => {
    expect(asBerlin(nextSlot(DateTime, null, berlin("2026-12-31T15:59")))).toBe("Thu 2026-12-31 19:00");
    expect(asBerlin(nextSlot(DateTime, null, berlin("2026-12-31T16:01")))).toBe("Sat 2027-01-02 19:00");
  });

  it("stays at 19:00 Berlin across daylight saving changes", () => {
    // Summer time starts Sunday 28 March 2027
    const slot = nextSlot(DateTime, berlin("2027-03-27T19:00"), berlin("2027-03-26T08:00"));
    expect(asBerlin(slot)).toBe("Tue 2027-03-30 19:00");
    expect(slot).toBe("2027-03-30T17:00:00Z");
    expect(nextSlot(DateTime, null, berlin("2027-01-04T08:00"))).toBe("2027-01-05T18:00:00Z");
  });
});

const row = (over: Record<string, string>) => ({ id: "x", created_at: "2026-12-01T00:00:00Z", status: "approved", scheduled_at: "", instagram_id: "", ...over });

describe("pickNextApproved", () => {
  const now = berlin("2026-12-28T21:00");

  it("returns null when nothing is approved", () => {
    expect(pickNextApproved(DateTime, [row({ status: "published", scheduled_at: berlin("2026-12-26T19:00") })], now)).toBeNull();
    expect(pickNextApproved(DateTime, [], now)).toBeNull();
    expect(pickNextApproved(DateTime, [{}], now)).toBeNull(); // empty sheet: n8n passes one empty item
  });

  it("takes the oldest approved row and books after every held slot", () => {
    const rows = [
      row({ id: "new", created_at: "2026-12-28T20:00:00Z" }),
      row({ id: "old", created_at: "2026-12-27T20:00:00Z" }),
      row({ id: "s1", status: "scheduled", scheduled_at: berlin("2026-12-29T19:00") }),
      row({ id: "s2", status: "scheduling", scheduled_at: berlin("2026-12-31T19:00") }),
    ];
    const pick = pickNextApproved(DateTime, rows, now)!;
    expect(pick.row.id).toBe("old");
    expect(asBerlin(pick.slot)).toBe("Sat 2027-01-02 19:00");
  });

  it("frees the slot of a failed row", () => {
    const rows = [row({ id: "a" }), row({ id: "f", status: "failed", scheduled_at: berlin("2026-12-29T19:00") })];
    expect(asBerlin(pickNextApproved(DateTime, rows, now)!.slot)).toBe("Tue 2026-12-29 19:00");
  });
});

describe("pickDueInstagram", () => {
  const scheduled = (id: string, at: string, extra: Record<string, string> = {}) => row({ id, status: "scheduled", scheduled_at: berlin(at), ...extra });

  it("waits until the slot", () => {
    expect(pickDueInstagram(DateTime, [scheduled("a", "2026-12-31T19:00")], berlin("2026-12-31T18:59"))).toBeNull();
  });

  it("posts on time and marks late posts", () => {
    const onTime = pickDueInstagram(DateTime, [scheduled("a", "2026-12-31T19:00")], berlin("2026-12-31T19:00"))!;
    expect(onTime.late).toBe(false);
    const late = pickDueInstagram(DateTime, [scheduled("a", "2026-12-31T19:00")], berlin("2026-12-31T21:30"))!;
    expect(late.late).toBe(true);
    expect(late.minutesLate).toBe(150);
  });

  it("takes the oldest due row and skips posted or failed ones", () => {
    const rows = [
      scheduled("b", "2027-01-01T19:00"),
      scheduled("a", "2026-12-31T19:00"),
      scheduled("done", "2026-12-26T19:00", { instagram_id: "123" }),
      row({ id: "f", status: "failed", scheduled_at: berlin("2026-12-25T19:00") }),
    ];
    expect(pickDueInstagram(DateTime, rows, berlin("2027-01-02T10:00"))!.row.id).toBe("a");
  });
});

describe("youtubeUpdateBody", () => {
  const r = { title_en: "T", desc_en: "D", title_de: "TD", desc_de: "DD", title_ru: "TR", desc_ru: "DR", title_tr: "TT", desc_tr: "DT", tags: "zeus, myth ,greek" };

  it("schedules a private video with all four languages", () => {
    const body = youtubeUpdateBody(r, "vid", "2026-12-31T18:00:00Z", false);
    expect(body.status).toEqual({ privacyStatus: "private", selfDeclaredMadeForKids: false, publishAt: "2026-12-31T18:00:00Z" });
    expect(body.snippet).toMatchObject({ title: "T", categoryId: "1", defaultLanguage: "en", tags: ["zeus", "myth", "greek"] });
    expect(Object.keys(body.localizations)).toEqual(["de", "ru", "tr"]);
  });

  it("sends no publish time in a dry run", () => {
    expect(youtubeUpdateBody(r, "vid", "2026-12-31T18:00:00Z", true).status).not.toHaveProperty("publishAt");
  });
});

describe("Instagram helpers", () => {
  it("decides from the container status", () => {
    expect(igContainerState("FINISHED", 0)).toBe("publish");
    expect(igContainerState("IN_PROGRESS", 0)).toBe("wait");
    expect(igContainerState("IN_PROGRESS", 39)).toBe("fail");
    expect(igContainerState("ERROR", 0)).toBe("fail");
    expect(igContainerState("EXPIRED", 0)).toBe("fail");
  });

  it("reads the token from the settings tab", () => {
    expect(instagramSettings([{ key: "instagram", instagram_token: "tok" }]).token).toBe("tok");
    expect(instagramSettings([{ key: "instagram", instagram_token: "" }]).error).toMatch(/No Instagram token/);
    expect(instagramSettings([]).error).toBeTruthy();
  });

  it("computes the new expiry", () => {
    const v = refreshedSettings(DateTime, { access_token: "new", expires_in: 5184000 }, "2026-12-28T09:00:00Z");
    expect(v).toEqual({ key: "instagram", instagram_token: "new", refreshed_at: "2026-12-28T09:00:00Z", expires_at: "2027-02-26T09:00:00Z" });
    expect(() => refreshedSettings(DateTime, {}, "2026-12-28T09:00:00Z")).toThrow();
  });

  it("extracts error messages", () => {
    expect(errorMessage({ error: "boom" })).toBe("boom");
    expect(errorMessage({ error: { message: "bad token" } })).toBe("bad token");
    expect(errorMessage(undefined)).toBe("unknown error");
  });
});
