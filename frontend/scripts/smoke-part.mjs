import { readdirSync, readFileSync } from "node:fs";
import { basename } from "node:path";

const SPECS = new URL("../e2e/", import.meta.url);
const SECONDS = JSON.parse(readFileSync(new URL("smoke-seconds.json", import.meta.url), "utf8"));
const UNMEASURED_SECONDS = 120;
const SMOKE_SPEC = /(^|\.)smoke\.spec\.ts$/;

function smokeSpecs() {
  return readdirSync(SPECS, { recursive: true })
    .map((path) => String(path).split("\\").join("/"))
    .filter((path) => SMOKE_SPEC.test(basename(path)))
    .sort();
}

export function smokeParts(total) {
  const parts = Array.from({ length: total }, () => ({ seconds: 0, specs: [] }));
  const weighed = smokeSpecs()
    .map((spec) => ({ spec, seconds: SECONDS[spec] ?? UNMEASURED_SECONDS }))
    .sort((a, b) => b.seconds - a.seconds || (a.spec < b.spec ? -1 : 1));
  for (const { spec, seconds } of weighed) {
    const lightest = parts.reduce((low, part) => (part.seconds < low.seconds ? part : low));
    lightest.specs.push(spec);
    lightest.seconds += seconds;
  }
  return parts.map((part) => part.specs.sort());
}

const [index, total] = process.argv.slice(2).map(Number);
if (!(Number.isInteger(index) && Number.isInteger(total) && index >= 1 && index <= total)) {
  throw new Error("usage: node scripts/smoke-part.mjs <part> <parts>");
}
const specs = smokeParts(total)[index - 1];
if (specs.length === 0) throw new Error(`part ${index} of ${total} holds no smoke spec`);
console.log(specs.map((spec) => `e2e/${spec.replaceAll(".", "\\.")}$`).join(" "));
