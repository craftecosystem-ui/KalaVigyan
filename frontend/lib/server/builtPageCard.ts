import type { CardPicture } from "../cardPicture";
import { SITE_ORIGIN } from "../siteOrigin";

import { escaped } from "./builtPageWays";

const HEAD_END = "</head>";

function headText(page: string, pattern: RegExp): string {
  return pattern.exec(page)?.[1] ?? "";
}

export function shareCard(page: string, picture: CardPicture): string {
  const title = headText(page, /<title>([^<]*)<\/title>/);
  const description = headText(page, /<meta name="description" content="([^"]*)">/);
  const properties: [string, string][] = [
    ["og:type", "article"],
    ["og:title", title],
    ["og:description", description],
    ["og:image", `${SITE_ORIGIN}${encodeURI(picture.src)}`],
    ["og:image:width", String(picture.width ?? "")],
    ["og:image:height", String(picture.height ?? "")],
    ["og:image:alt", escaped(`${picture.alt} ${picture.credit}`)]
  ];
  const tags = properties.filter(([, content]) => content !== "").map(([property, content]) => `<meta property="${property}" content="${content}">`);
  return `${tags.join("\n")}\n<meta name="twitter:card" content="summary_large_image">\n`;
}

export function builtPageWithCard(page: string, picture: CardPicture): string {
  const at = page.indexOf(HEAD_END);
  if (at < 0) throw new Error("A built page holds no </head> to write its share card before.");
  return `${page.slice(0, at)}${shareCard(page, picture)}${page.slice(at)}`;
}
