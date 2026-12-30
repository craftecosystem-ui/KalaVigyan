export const MAKERS_CHAPTERS = ["people", "makers", "carvers", "hands"] as const;
export const FIELD_SCRIPT = "/monographs/kit/field.js";
export const PRINT_SCRIPT = "/monographs/kit/print.js";
export const PRINT_LABEL = "Print or save as PDF";

const CHAPTER = /<section\b[^>]*\bclass="kv-ch\b[^>]*>/g;
const ID = /\bid="([^"]+)"/;
const LISTEN = /<button class="kv-btn" type="button" data-listen-open[^>]*>[\s\S]*?<\/button>/;
const BODY_END = "</body>";
const PRINT_ICON = '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4.5 6 V2.5 H11.5 V6 M4.5 11.5 H2.5 V6 H13.5 V11.5 H11.5 M4.5 9.5 H11.5 V13.5 H4.5 Z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>';

export function makersChapter(name: string, page: string): { id: string; end: number } {
  const chapters = [...page.matchAll(CHAPTER)].map((found) => ({ id: ID.exec(found[0])?.[1] ?? "", at: found.index }));
  const at = chapters.findIndex(({ id }) => (MAKERS_CHAPTERS as readonly string[]).includes(id));
  if (at < 0 || at === chapters.length - 1) throw new Error(`public/monographs/${name}/index.html must hold a chapter on the makers (${MAKERS_CHAPTERS.join(", ")}) before its last chapter: their recorded words are written after it.`);
  return { id: chapters[at].id, end: chapters[at + 1].at };
}

export function builtPageWithField(name: string, page: string): string {
  const { end } = makersChapter(name, page);
  return `${page.slice(0, end)}<div class="kv-field" data-kv-field="${name}" hidden></div>\n${page.slice(end)}`;
}

export function builtPageWithPrint(name: string, page: string): string {
  if (!LISTEN.test(page)) throw new Error(`public/monographs/${name}/index.html must hold its Listen button: Print is written beside it.`);
  return page.replace(LISTEN, (listen) => `${listen}<button class="kv-btn" type="button" data-kv-print>${PRINT_ICON}<span role="status">${PRINT_LABEL}</span></button>`);
}

export function builtPageInShell(name: string, page: string): string {
  if (page.split(BODY_END).length !== 2) throw new Error(`public/monographs/${name}/index.html must hold ${BODY_END} exactly once.`);
  return builtPageWithPrint(name, builtPageWithField(name, page)).replace(BODY_END, `<script src="${FIELD_SCRIPT}" defer></script>\n<script src="${PRINT_SCRIPT}" defer></script>\n${BODY_END}`);
}
