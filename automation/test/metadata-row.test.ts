import { describe, expect, it } from "vitest";
import { checkMetadata, type VideoMetadata } from "../src/metadata.js";
import { buildRow, driveFileName, toSheetValues, VIDEO_COLUMNS, videoId } from "../src/row.js";
import { parseStoreArgs } from "../src/cli.js";

const t = (s: string) => ({ en: s, de: `${s} DE`, ru: `${s} RU`, tr: `${s} TR` });
const valid = (): VideoMetadata => ({
  slug: "pandoras-jar",
  topic: "Pandora's jar",
  titles: [t("She Opened It Anyway"), t("Never Open the Jar"), t("Why Hope Stayed Inside")],
  descriptions: { en: "Hook.\n\nSubscribe to Saga Minutes.", de: "Haken.", ru: "Крючок.", tr: "Kanca." },
  igCaption: "She was told not to open it. #mythology #greekmyth",
  tags: ["greek mythology", "pandora", "myth"],
});

describe("checkMetadata", () => {
  it("passes valid metadata", () => {
    expect(checkMetadata(valid())).toEqual({ errors: [], warnings: [] });
  });

  it("needs exactly three titles in four languages", () => {
    expect(checkMetadata({ ...valid(), titles: [t("a")] }).errors).toContain("titles must hold exactly 3 entries");
    const m = valid();
    (m.titles[1] as Record<string, string>).ru = undefined as unknown as string;
    expect(checkMetadata(m).errors).toContain("titles[1] needs en, de, ru and tr");
  });

  it("checks title limits at the boundary", () => {
    const at = (n: number) => ({ ...valid(), titles: [t("x".repeat(n - 3)), t("b"), t("c")] }); // " DE" adds 3
    expect(checkMetadata(at(100)).errors).toEqual([]);
    expect(checkMetadata(at(101)).errors).toContain("title 1 (de) is over 100 characters");
    expect(checkMetadata({ ...valid(), titles: [t("x".repeat(56)), t("b"), t("c")] }).warnings).toContain("title 1 (en) is over 55 characters");
  });

  it("counts Cyrillic letters as one character, but description bytes as UTF-8", () => {
    const m = valid();
    m.titles[0]!.ru = "Я".repeat(100);
    expect(checkMetadata(m).errors).toEqual([]);
    m.descriptions.ru = "Я".repeat(2501); // 5002 bytes
    expect(checkMetadata(m).errors).toContain("description (ru) is over 5000 bytes");
  });

  it("rejects angle brackets and link placeholders", () => {
    expect(checkMetadata({ ...valid(), titles: [t("a <b>"), t("b"), t("c")] }).errors[0]).toMatch(/< or >/);
    const m = valid();
    m.descriptions.de = "Text\nInstagram: [INSTAGRAM LINK]";
    expect(checkMetadata(m).errors).toContain("description (de) still has a link placeholder such as [INSTAGRAM LINK]");
  });

  it("limits hashtags and tag length", () => {
    const tags31 = Array.from({ length: 31 }, (_, i) => `#t${i}`).join(" ");
    expect(checkMetadata({ ...valid(), igCaption: tags31 }).errors).toContain("igCaption has more than 30 hashtags");
    expect(checkMetadata({ ...valid(), tags: ["a,b"] }).errors).toContain("a tag contains a comma");
    expect(checkMetadata({ ...valid(), tags: Array.from({ length: 60 }, () => "abcdefghi") }).errors[0]).toMatch(/YouTube allows 500/);
  });

  it("rejects a bad slug and non-objects", () => {
    expect(checkMetadata({ ...valid(), slug: "Pandora Jar" }).errors[0]).toMatch(/slug/);
    expect(checkMetadata(null).errors).toEqual(["metadata is not a JSON object"]);
  });
});

describe("buildRow", () => {
  // 23:30 UTC on 30 Dec is already 31 Dec in Berlin
  const at = new Date("2026-12-30T23:30:00Z");
  const input = { meta: valid(), titleNumber: 2, createdAt: at, durationS: 101.94, fileSizeBytes: 165_000_000, driveFileId: "drv", branch: "claude/pandora" };

  it("uses the Berlin date for ids and file names", () => {
    expect(videoId("pandoras-jar", at)).toBe("2026-12-31-pandoras-jar");
    expect(driveFileName("pandoras-jar", at)).toBe("2026-12-31-pandoras-jar.mp4");
  });

  it("fills every column from the approved title", () => {
    const r = buildRow(input);
    expect(Object.keys(r)).toEqual([...VIDEO_COLUMNS]);
    expect(r).toMatchObject({ title_en: "Never Open the Jar", title_de: "Never Open the Jar DE", status: "approved", duration_s: "101.9", tags: "greek mythology,pandora,myth", file_size_bytes: "165000000" });
    expect(buildRow({ ...input, durationS: null }).duration_s).toBe("");
  });

  it("rejects a title number out of range", () => {
    expect(() => buildRow({ ...input, titleNumber: 4 })).toThrow(/title number/);
  });

  it("orders values by the sheet's header", () => {
    expect(toSheetValues(buildRow(input), ["status", "unknown", "id"])).toEqual(["approved", "", "2026-12-31-pandoras-jar"]);
  });
});

describe("parseStoreArgs", () => {
  it("requires --approved, a branch and a title from 1 to 3", () => {
    expect(parseStoreArgs(["v.mp4", "m.json", "--title", "2", "--branch", "b", "--approved"])).toEqual({ video: "v.mp4", metadata: "m.json", titleNumber: 2, branch: "b" });
    expect(() => parseStoreArgs(["v.mp4", "m.json", "--branch", "b"])).toThrow(/--approved/);
    expect(() => parseStoreArgs(["v.mp4", "m.json", "--approved"])).toThrow(/--branch/);
    expect(() => parseStoreArgs(["v.mp4", "m.json", "--title", "4", "--branch", "b", "--approved"])).toThrow(/--title/);
    expect(() => parseStoreArgs(["v.mp4", "--approved", "--branch", "b"])).toThrow(/Usage/);
  });
});
