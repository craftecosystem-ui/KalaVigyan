import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

import { AJRAKH, FRONTEND, MEMORY } from "./review-options.mjs";
import { PAGE_FILE, pageFolder } from "./review-pages.mjs";

const PAGES = "frontend/public/monographs/";
const SHARED = [/^frontend\/public\/monographs\/kit\/(?!.*\.md$)/, /^\.claude\/craft-memory\/runner\/(?!.*\.(md|ps1)$)/, /^\.github\/workflows\/craft-page\.yml$/];
export const MACHINES = 4;

export function handmadePages(memory = MEMORY, root = join(FRONTEND, "public")) {
  return readdirSync(join(memory, "crafts")).filter((slug) => existsSync(join(pageFolder(root, slug), PAGE_FILE))).sort();
}

export function touchedPages(files, pages, apart = []) {
  const held = pages.filter((slug) => !apart.includes(slug));
  if (files.some((file) => SHARED.some((shared) => shared.test(file)))) return held;
  return held.filter((slug) => files.some((file) => file.startsWith(`${PAGES}${slug.toLowerCase()}/`)));
}

export function sharedOut(slugs, machines = MACHINES) {
  const lots = Array.from({ length: Math.min(machines, slugs.length) }, () => []);
  slugs.forEach((slug, at) => lots[at % lots.length].push(slug));
  return lots.map((lot) => lot.join(" "));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const files = readFileSync(0, "utf8").split(/\r?\n/).filter(Boolean);
  const own = /^craft\/(.+)$/.exec(process.env.HEAD_REF ?? "")?.[1];
  process.stdout.write(`${JSON.stringify(sharedOut(touchedPages(files, handmadePages(), [AJRAKH, own])))}\n`);
}
