import { readFileSync } from "node:fs";
import { join } from "node:path";

const DRAWN_FROM = /id="kv-provenance"><span>Drawn from (\d+) sources/;

export function sourceCount(name: string, page: string): number {
  const found = DRAWN_FROM.exec(page);
  if (!found) throw new Error(`public/monographs/${name}/index.html must say how many sources it is drawn from: other pages name that number.`);
  return Number(found[1]);
}

export function handmadeSourceCounts(folder: string, names: readonly string[]): Record<string, number> {
  return Object.fromEntries(names.map((name) => [name, sourceCount(name, readFileSync(join(folder, name, "index.html"), "utf8"))]));
}
