import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { expect, test } from "@playwright/test";

const RUNNER = join(__dirname, "..", "..", ".claude", "craft-memory", "runner");
const WORKFLOW = join(__dirname, "..", "..", ".github", "workflows", "craft-page.yml");
const PASSING = { figures: { pass: true }, citations: { pass: true }, console: { pass: true }, overflow: { pass: true }, accessibility: { pass: true, failing: [] }, weight: { pass: true, firstLoad: 1 } };
const RELAXED = JSON.parse(readFileSync(join(RUNNER, "relaxed-gates.json"), "utf8")) as { page: string; gate: string; reason: string; rules?: Record<string, number>; atMost?: number }[];

function held(craft: string, gates: Record<string, unknown> = {}, passed = Object.keys(gates).length === 0) {
  const folder = mkdtempSync(join(tmpdir(), "held-gates-"));
  const file = join(folder, "gates.json");
  writeFileSync(file, JSON.stringify({ craft, passed, gates: { ...PASSING, ...gates }, verdict: null }));
  const done = spawnSync(process.execPath, [join(RUNNER, "held-gates.mjs"), file], { encoding: "utf8" });
  rmSync(folder, { recursive: true, force: true });
  return { status: done.status, said: `${done.stdout}${done.stderr}` };
}

function touched(files: string[], head = "release/one") {
  const done = spawnSync(process.execPath, [join(RUNNER, "touched-pages.mjs")], { input: files.join("\n"), encoding: "utf8", env: { ...process.env, HEAD_REF: head } });
  expect(done.status, done.stderr).toBe(0);
  return (JSON.parse(done.stdout) as string[]).flatMap((lot) => lot.split(" ")).sort();
}

test("a page whose report says a gate fails ends red, and one that was not measured too", () => {
  expect(held("Bidriware").status).toBe(0);
  const failing = held("Bidriware", { citations: { pass: false, uncited: 2 } });
  expect(failing.status).toBe(1);
  expect(failing.said).toContain('FAIL  Bidriware  citations: {"pass":false,"uncited":2}');
  expect(held("Bidriware", {}, false).status).toBe(1);
  expect(spawnSync(process.execPath, [join(RUNNER, "held-gates.mjs"), join(tmpdir(), "no-such-report.json")]).status).toBe(1);
  expect(spawnSync(process.execPath, [join(RUNNER, "held-gates.mjs")]).status).toBe(1);
});

test("a gate is relaxed only by its written reason, and only as far as that reason goes", () => {
  for (const { page, gate, reason, rules, atMost } of RELAXED) {
    expect(reason.split(" ").length, `${page} ${gate}`).toBeGreaterThan(8);
    const within = rules ? { pass: false, failing: Object.entries(rules).map(([id, nodes]) => ({ id, nodes })) } : { pass: false, firstLoad: atMost };
    const beyond = rules ? [{ pass: false, failing: [{ id: Object.keys(rules)[0], nodes: 1 }, { id: "image-alt", nodes: 1 }] }, ...Object.entries(rules).map(([id, nodes]) => ({ pass: false, failing: [{ id, nodes: nodes + 1 }] }))] : [{ pass: false, firstLoad: (atMost ?? 0) + 1 }];
    const passed = held(page, { [gate]: within });
    expect(passed.status, `${page} ${gate}`).toBe(0);
    expect(passed.said).toContain(`pass  ${page}  passed with written exceptions`);
    for (const more of beyond) expect(held(page, { [gate]: more }), `${page} ${gate}`).toMatchObject({ status: 1 });
    expect(held("Some-Other-Craft", { [gate]: within }), `${page} ${gate}`).toMatchObject({ status: 1 });
  }
});

test("a change to one page holds that page, and a change to the kit they share holds all of them", () => {
  expect(touched(["frontend/public/monographs/bidriware/index.html"])).toEqual(["Bidriware"]);
  expect(touched(["frontend/app/page.tsx", "frontend/public/monographs/kit/HOWTO.md"])).toEqual([]);
  const all = touched(["frontend/public/monographs/kit/figures.css"]);
  expect(all).toHaveLength(11);
  expect(all).not.toContain("Kutch-Ajrakh");
  expect(touched([".claude/craft-memory/runner/review-gates.mjs"])).toEqual(all);
  expect(touched(["frontend/public/monographs/kit/figures.css"], "craft/Bidriware")).toEqual(all.filter((slug) => slug !== "Bidriware"));
});

test("a page rendered by hand and a pull request's pages are both read by their report", () => {
  const workflow = readFileSync(WORKFLOW, "utf8");
  expect(workflow.match(/held-gates\.mjs/g)).toHaveLength(3);
  expect(workflow).toContain("touched-pages.mjs");
});
