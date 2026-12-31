import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

import { RUNNER } from "./review-options.mjs";

const TOLD = 900;

export function relaxedGates(text) {
  const listed = JSON.parse(text);
  for (const one of listed) {
    const { page, gate, reason, rules, atMost } = one;
    if (!page || !gate || !(reason ?? "").trim()) throw new Error(`a relaxed gate needs its page, its gate and its reason: ${JSON.stringify(one)}`);
    if (!Object.keys(rules ?? {}).length && !(atMost > 0)) throw new Error(`a relaxed gate names the rules or the bytes it lets through, never the whole gate: ${JSON.stringify(one)}`);
    if (Object.values(rules ?? {}).some((most) => !(most > 0))) throw new Error(`a relaxed rule names how many places it lets through: ${JSON.stringify(one)}`);
  }
  return listed;
}

function lets(one, gate) {
  if (one.rules) return gate.failing?.length > 0 && gate.failing.every(({ id, nodes }) => nodes <= one.rules[id]);
  return gate.firstLoad !== null && gate.firstLoad <= one.atMost;
}

export function heldTo(report, relaxed) {
  const allowed = (name) => relaxed.find((one) => one.page === report.craft && one.gate === name && lets(one, report.gates[name]));
  const failing = Object.entries(report.gates).filter(([, gate]) => !gate.pass);
  const lines = failing.map(([name, gate]) => (allowed(name) ? `relaxed  ${report.craft}  ${name}: ${allowed(name).reason}` : `FAIL  ${report.craft}  ${name}: ${JSON.stringify(gate).slice(0, TOLD)}`));
  if (report.verdict && !report.verdict.pass) lines.push(`FAIL  ${report.craft}  verdict: ${report.verdict.reason}`);
  const others = !report.passed && !failing.length && report.verdict?.pass !== false;
  if (others) lines.push(`FAIL  ${report.craft}  its checks do not pass`);
  const pass = !lines.some((line) => line.startsWith("FAIL"));
  const excepted = pass && lines.length ? "  passed with written exceptions" : "";
  return { pass, lines: [...lines, `${pass ? "pass" : "FAIL"}  ${report.craft}${excepted}`] };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const relaxed = relaxedGates(readFileSync(join(RUNNER, "relaxed-gates.json"), "utf8"));
  const files = process.argv.slice(2);
  const told = files.map((file) => (existsSync(file) ? heldTo(JSON.parse(readFileSync(file, "utf8")), relaxed) : { pass: false, lines: [`FAIL  ${file} was not written: the page was not measured`] }));
  for (const line of told.flatMap(({ lines }) => lines)) console.log(line);
  process.exitCode = files.length && told.every(({ pass }) => pass) ? 0 : 1;
}
