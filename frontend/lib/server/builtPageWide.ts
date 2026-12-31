import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export const BUILT_HEAD_END = "</head>";
export const BUILT_BODY = "<body>";
export const WIDE_CLASS = "kv-wide";

const TOKENS = join("app", "wide-tokens.css");
const FIGURES = join("public", "monographs", "kit", "figures.css");
const RULES = join("app", "monographs", "wide");

export function wideStyles(name: string, root: string = process.cwd()): string {
  const own = join(root, RULES, `${name}.css`);
  const sheets = [join(root, TOKENS), join(root, FIGURES), join(root, RULES, "built.css"), ...(existsSync(own) ? [own] : [])];
  return sheets.map((sheet) => readFileSync(sheet, "utf8").trim()).join("\n");
}

const WIDE_SLOTS: readonly [number, number][] = [
  [2200, 1.6],
  [1536, 1.35]
];
const SIZES = /(\ssizes="|\simagesizes=")((?:\(min-width: \d+px\) )?(\d+)px[^"]*")/g;

export function wideSizes(page: string): string {
  return page.replace(SIZES, (_, open: string, sizes: string, px: string) => `${open}${WIDE_SLOTS.map(([from, share]) => `(min-width: ${from}px) ${Math.round(Number(px) * share)}px, `).join("")}${sizes}`);
}

const CRUMB = /(<p class="kv-crumb">[^<]*) · (?=[^<]*<\/p>)/;

export function wholeCrumb(page: string): string {
  return page.replace(CRUMB, "$1 ·\u00a0");
}

function onlyOnce(name: string, page: string, mark: string): void {
  if (page.split(mark).length !== 2) throw new Error(`public/monographs/${name}/index.html must hold ${mark} exactly once: the wide layout is written there.`);
}

export function builtPageWide(name: string, page: string, styles: string = wideStyles(name)): string {
  onlyOnce(name, page, BUILT_HEAD_END);
  onlyOnce(name, page, BUILT_BODY);
  return wholeCrumb(wideSizes(page)).replace(BUILT_HEAD_END, () => `<style id="${WIDE_CLASS}">\n${styles}\n</style>\n${BUILT_HEAD_END}`).replace(BUILT_BODY, () => `<body class="${WIDE_CLASS}">`);
}
