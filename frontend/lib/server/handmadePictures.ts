import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import type { CardPicture } from "../cardPicture";

export const CREDITS_FILE = join("img", "credits.json");
export const CARD_FIELD = "card-picture";

type PageCredit = { files: string[]; shows: string; author: string; licence: string; source: string; via: string | null; changes: string | null; width?: number; height?: number };

const ENTITIES: Readonly<Record<string, string>> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'" };

function plain(markup: string): string {
  return markup
    .replace(/<[^>]+>/g, "")
    .replace(/&(?:amp|lt|gt|quot|#39);/g, (found) => ENTITIES[found])
    .replace(/\s+/g, " ")
    .trim();
}

function attribute(tag: string, name: string): string | null {
  const found = new RegExp(`\\s${name}="([^"]*)"`).exec(tag);
  return found ? plain(found[1]) : null;
}

function pageFault(name: string, fault: string): Error {
  return new Error(`public/monographs/${name}/index.html ${fault}: its card takes its picture from the page.`);
}

function needed(value: string | null | undefined, name: string, fault: string): string {
  if (!value) throw pageFault(name, fault);
  return value;
}

export function titlePicture(name: string, page: string, focus: string | null): CardPicture {
  const at = page.indexOf("<img", page.indexOf("<body"));
  if (at < 0) throw pageFault(name, "holds no title picture");
  const tag = page.slice(at, page.indexOf(">", at) + 1);
  const figure = page.slice(at, page.indexOf("</figure>", at));
  const credit = /<p class="credit"[^>]*>([\s\S]*?)<\/p>/.exec(figure)?.[1];
  const fault = "gives its title picture no address, size, alternative text or credit";
  return {
    src: needed(attribute(tag, "src"), name, fault),
    width: Number(needed(attribute(tag, "width"), name, fault)),
    height: Number(needed(attribute(tag, "height"), name, fault)),
    alt: needed(attribute(tag, "alt"), name, fault),
    credit: plain(needed(credit, name, fault)),
    pageUrl: needed(/<a [^>]*href="([^"]+)"/.exec(credit ?? "")?.[1], name, fault),
    focus
  };
}

function creditLine(credit: PageCredit): string {
  return [`Photo: ${credit.author}`, credit.licence, credit.via ? `via ${credit.via}` : null, credit.changes].filter(Boolean).join(", ");
}

export function namedPicture(name: string, key: string, credits: Record<string, PageCredit>, focus: string | null): CardPicture {
  const credit = credits[key];
  const file = credit?.files.at(-1);
  if (!credit || !file || !credit.width || !credit.height) throw pageFault(name, `names ${key} for its card, and img/credits.json gives it no file with a width and a height`);
  return { src: `/monographs/${name}/img/${file}`, width: credit.width, height: credit.height, alt: credit.shows, credit: creditLine(credit), pageUrl: credit.source, focus };
}

export function handmadePicture(folder: string, name: string): CardPicture {
  const page = readFileSync(join(folder, name, "index.html"), "utf8");
  const field = new RegExp(`<meta name="${CARD_FIELD}"[^>]*>`).exec(page)?.[0] ?? "";
  const focus = attribute(field, "data-focus");
  const key = attribute(field, "content");
  if (!key) return titlePicture(name, page, focus);
  const file = join(folder, name, CREDITS_FILE);
  const credits = existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as { pictures: Record<string, PageCredit> }).pictures : {};
  return namedPicture(name, key, credits, focus);
}

export function handmadePictures(folder: string, names: readonly string[]): Record<string, CardPicture> {
  return Object.fromEntries(names.map((name) => [name, handmadePicture(folder, name)]));
}
