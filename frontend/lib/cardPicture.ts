import type { CatalogueCraft, CatalogueHero } from "@/lib/craftCatalogueContract";
import listed from "@/lib/craftPictures.json";
import { photoCredit } from "@/lib/editorialText";

export type CardPicture = {
  src: string;
  width: number | null;
  height: number | null;
  alt: string;
  note?: string | null;
  credit: string;
  pageUrl: string;
  licenceUrl?: string | null;
  focus: string | null;
};

export type ListedPicture = {
  file: string;
  width: number;
  height: number;
  alt: string;
  note: string | null;
  author: string;
  licence: string;
  licenceUrl: string | null;
  pageUrl: string;
  site: string;
  changes: string | null;
  focus: string | null;
  maker?: string;
  objectNumber?: string;
};

export const USED_BY_PERMISSION = "used by permission";
export const LISTED_PICTURES_PATH = "/craft-pictures";

type WrittenPicture = Pick<ListedPicture, "width" | "height" | "alt" | "author" | "licence" | "pageUrl"> & Partial<ListedPicture>;

const LICENCE_PAGES: Record<string, string> = {
  "CC BY-SA 4.0": "https://creativecommons.org/licenses/by-sa/4.0",
  "CC BY-SA 3.0": "https://creativecommons.org/licenses/by-sa/3.0",
  "CC BY 4.0": "https://creativecommons.org/licenses/by/4.0",
  "CC BY 3.0": "https://creativecommons.org/licenses/by/3.0",
  "CC BY 2.0": "https://creativecommons.org/licenses/by/2.0",
  "CC BY-SA 2.0": "https://creativecommons.org/licenses/by-sa/2.0",
  "CC0": "https://creativecommons.org/publicdomain/zero/1.0/",
  "Public domain": "https://creativecommons.org/publicdomain/mark/1.0/"
};

function filled(slug: string, written: WrittenPicture): ListedPicture {
  return {
    file: `${slug.toLowerCase()}.jpg`,
    note: null,
    licenceUrl: LICENCE_PAGES[written.licence] ?? null,
    site: "Wikimedia Commons",
    changes: "resized",
    focus: null,
    ...written
  };
}

export const LISTED_PICTURES: Readonly<Record<string, ListedPicture>> = Object.fromEntries(Object.entries(listed as Record<string, WrittenPicture>).map(([slug, written]) => [slug, filled(slug, written)]));

const NONE = "{}";
const COMMONS_SITE = /commons\.wikimedia\.org|wikimedia commons/i;

let read: { from: string; pictures: Record<string, CardPicture> } | null = null;

export function ownPagePicture(slug: string): CardPicture | null {
  const from = process.env.NEXT_PUBLIC_HANDMADE_PICTURES || NONE;
  if (read?.from !== from) read = { from, pictures: JSON.parse(from) as Record<string, CardPicture> };
  return read.pictures[slug.toLowerCase()] ?? null;
}

function listedCredit(picture: ListedPicture): string {
  const from = picture.licence === USED_BY_PERMISSION ? picture.objectNumber : `via ${picture.site}`;
  const photo = [`Photo: ${picture.author}`, picture.licence, from, picture.changes].filter(Boolean).join(", ");
  return picture.maker ? `Work: ${picture.maker}. ${photo}` : photo;
}

export function listedPicture(picture: ListedPicture): CardPicture {
  return {
    src: `${LISTED_PICTURES_PATH}/${picture.file}`,
    width: picture.width,
    height: picture.height,
    alt: picture.alt,
    note: picture.note,
    credit: listedCredit(picture),
    pageUrl: picture.pageUrl,
    licenceUrl: picture.licenceUrl,
    focus: picture.focus
  };
}

export function heroCredit(hero: CatalogueHero): string {
  if (hero.licence && COMMONS_SITE.test(hero.site)) return photoCredit(hero.author, hero.licence);
  return [`Photo: ${hero.author}`, hero.licence, hero.site].filter(Boolean).join(", ");
}

function heroPicture(hero: CatalogueHero): CardPicture {
  return { src: hero.url, width: hero.width, height: hero.height, alt: hero.alt, credit: heroCredit(hero), pageUrl: hero.pageUrl, licenceUrl: hero.licenceUrl, focus: null };
}

export function cardPicture(craft: Pick<CatalogueCraft, "slug" | "hero">): CardPicture | null {
  const own = ownPagePicture(craft.slug);
  if (own) return own;
  const found = LISTED_PICTURES[craft.slug];
  if (found) return listedPicture(found);
  return craft.hero ? heroPicture(craft.hero) : null;
}
