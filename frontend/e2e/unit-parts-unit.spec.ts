import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test } from "@playwright/test";

const CHECKS = readFileSync(join(__dirname, "..", "..", ".github", "workflows", "frontend-checks.yml"), "utf8");

test("every unit spec runs in exactly one part: what the first part leaves out, the others take whole", () => {
  const kinds = /--grep-invert=monograph-\(([a-z|]+)\)-unit\n/.exec(CHECKS)?.[1].split("|") ?? [];
  const parts = [...CHECKS.matchAll(/--grep=monograph-([a-z]+)-unit(?: --shard=(\d)\/(\d))?\n/g)].map(([, kind, part, of]) => ({ kind, part: Number(part ?? 1), of: Number(of ?? 1) }));
  expect(kinds.length).toBeGreaterThan(0);
  expect([...new Set(parts.map((one) => one.kind))].sort()).toEqual([...kinds].sort());
  for (const kind of kinds) {
    expect(existsSync(join(__dirname, `monograph-${kind}-unit.spec.ts`)), kind).toBe(true);
    const own = parts.filter((one) => one.kind === kind);
    expect(own.map((one) => one.part), kind).toEqual(Array.from({ length: own[0].of }, (_, at) => at + 1));
  }
});
