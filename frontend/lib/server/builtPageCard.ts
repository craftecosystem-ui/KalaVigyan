import type { CardPicture } from "../cardPicture";
import { SITE_ORIGIN } from "../siteOrigin";

import { escaped } from "./builtPageWays";

const KEPT_HERE = /non-commercial|\bNC\b|used (?:by|with) permission/i;
const HEAD_END = "</head>";

function headText(page: string, pattern: RegExp): string {
  return pattern.exec(page)?.[1] ?? "";
}

export function mayLeaveTheSite(picture: CardPicture): boolean {
  return !KEPT_HERE.test(picture.credit);
}

export function shareCard(page: string, picture: CardPicture): string {
  const title = headText(page, /<title>([^<]*)<\/title>/);
  const description = headText(page, /<meta name="description" content="([^"]*)">/);
  const words: [string, string][] = [
    ["og:type", "article"],
    ["og:title", title],
    ["og:description", description]
  ];
  const shared: [string, string][] = [
    ["og:image", `${SITE_ORIGIN}${encodeURI(picture.src)}`],
    ["og:image:width", String(picture.width ?? "")],
    ["og:image:height", String(picture.height ?? "")],
    ["og:image:alt", escaped(`${picture.alt} ${picture.credit}`)]
  ];
  const drawn = mayLeaveTheSite(picture);
  const tags = [...words, ...(drawn ? shared : [])].filter(([, content]) => content !== "").map(([property, content]) => `<meta property="${property}" content="${content}">`);
  return `${tags.join("\n")}\n<meta name="twitter:card" content="${drawn ? "summary_large_image" : "summary"}">\n`;
}

export function builtPageWithCard(page: string, picture: CardPicture): string {
  const at = page.indexOf(HEAD_END);
  if (at < 0) throw new Error("A built page holds no </head> to write its share card before.");
  return `${page.slice(0, at)}${shareCard(page, picture)}${page.slice(at)}`;
}
