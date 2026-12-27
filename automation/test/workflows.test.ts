import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { DateTime } from "luxon";
import { SLOT } from "../n8n/code/publishing.js";
import { WORKFLOWS, type Workflow } from "../n8n/build.js";

const built = Object.entries(WORKFLOWS).map(([file, make]) => [file, make()] as const);

describe.each(built)("%s", (file, wf: Workflow) => {
  const names = new Set(wf.nodes.map((n) => n.name));

  it("has unique node names and ids", () => {
    expect(names.size).toBe(wf.nodes.length);
    expect(new Set(wf.nodes.map((n) => n.id)).size).toBe(wf.nodes.length);
  });

  it("connects only nodes that exist, and every node is reachable", () => {
    const reached = new Set<string>();
    for (const [from, { main }] of Object.entries(wf.connections)) {
      expect(names.has(from), from).toBe(true);
      for (const out of main) for (const c of out) {
        expect(names.has(c.node), `${from} -> ${c.node}`).toBe(true);
        reached.add(c.node);
      }
    }
    const triggers = wf.nodes.filter((n) => /Trigger$/i.test(n.type));
    expect(triggers.length).toBeGreaterThan(0);
    for (const n of wf.nodes) if (!triggers.includes(n)) expect(reached.has(n.name), `${n.name} unreachable`).toBe(true);
  });

  it("refers only to nodes that exist in $('...') expressions", () => {
    const refs = JSON.stringify(wf.nodes).matchAll(/\$\('([^']+)'\)/g);
    for (const [, ref] of refs) expect(names.has(ref!), ref).toBe(true);
  });

  it("starts in dry-run mode with Berlin time", () => {
    const config = wf.nodes.find((n) => n.name === "Config")!;
    const dry = (config.parameters.assignments as { assignments: { name: string; value: unknown }[] }).assignments.find((a) => a.name === "dry_run");
    expect(dry?.value).toBe(true);
    expect(wf.settings.timezone).toBe("Europe/Berlin");
    expect(wf.active).toBe(false);
  });

  it("has Code nodes that compile", () => {
    for (const n of wf.nodes.filter((n) => n.type === "n8n-nodes-base.code")) {
      const src = String(n.parameters.jsCode);
      expect(() => new Function("$input", "$", "DateTime", "$runIndex", `return (async () => {\n${src}\n})`), n.name).not.toThrow();
    }
  });

  it("matches the committed JSON (run npm run build:n8n)", () => {
    const committed = path.join(import.meta.dirname, "..", "n8n", "workflows", `${file}.json`);
    expect(JSON.parse(fs.readFileSync(committed, "utf8"))).toEqual(JSON.parse(JSON.stringify(wf)));
  });
});

describe("Code node entry snippets", () => {
  const nodeCode = (wfName: string, node: string) =>
    String(built.find(([f]) => f === wfName)![1].nodes.find((n) => n.name === node)!.parameters.jsCode);

  const run = (src: string, ctx: { input: unknown[]; nodes: Record<string, unknown[]>; runIndex?: number }) =>
    new Function("$input", "$", "DateTime", "$runIndex", `return (async () => {\n${src}\n})()`)(
      { all: () => ctx.input.map((json) => ({ json })), first: () => ({ json: ctx.input[0] }) },
      (name: string) => ({ all: () => (ctx.nodes[name] ?? []).map((json) => ({ json })), first: () => ({ json: (ctx.nodes[name] ?? [])[0] }) }),
      DateTime,
      ctx.runIndex ?? 0,
    );

  it("Pick next returns the row with its slot", async () => {
    const out = await run(nodeCode("schedule-youtube", "Pick next"), { input: [{ id: "a", status: "approved", created_at: "1" }], nodes: {} });
    expect(out[0].json.id).toBe("a");
    expect(out[0].json.slot).toMatch(/T1[78]:00:00Z$/);
  });

  it("Instagram runs on the same days as the booked slots", () => {
    const wf = JSON.stringify(JSON.parse(fs.readFileSync(new URL("../n8n/workflows/publish-instagram.json", import.meta.url), "utf8")).nodes);
    expect(wf).toContain(`0 19 * * ${SLOT.weekdays.join(",")}`);
  });

  it("Pick due does nothing in a dry run", async () => {
    const out = await run(nodeCode("publish-instagram", "Pick due"), { input: [], nodes: { Config: [{ dry_run: true }] } });
    expect(out).toEqual([]);
  });

  it("Pick due fails loudly without a token", async () => {
    const nodes = {
      Config: [{ dry_run: false }],
      "Read videos": [{ id: "a", status: "scheduled", scheduled_at: "2020-01-02T18:00:00Z", instagram_id: "" }],
      "Read settings": [{ key: "instagram", instagram_token: "" }],
    };
    await expect(run(nodeCode("publish-instagram", "Pick due"), { input: [], nodes })).rejects.toThrow(/No Instagram token/);
  });
});
