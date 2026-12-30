const CRAFT_ADDRESS = /^\/crafts\/([^/]+)\/?$/;
const SCAN_ADDRESS = /^\/scans(\/|$)/;
const SITE = "https://site.invalid";

export function builtMonographFolder(slug: string): string {
  return slug.toLowerCase();
}

export function builtMonographNames(built: string = process.env.NEXT_PUBLIC_BUILT_MONOGRAPHS ?? ""): string[] {
  return built.split(",").filter((name) => name !== "");
}

export function hasBuiltMonograph(slug: string, built: string = process.env.NEXT_PUBLIC_BUILT_MONOGRAPHS ?? ""): boolean {
  return built.split(",").includes(builtMonographFolder(slug));
}

export function hasHandmadeMonograph(slug: string, handmade: string = process.env.NEXT_PUBLIC_HANDMADE_MONOGRAPHS ?? ""): boolean {
  return handmade.split(",").includes(builtMonographFolder(slug));
}

export function opensAsDocument(href: string, built: string = process.env.NEXT_PUBLIC_BUILT_MONOGRAPHS ?? ""): boolean {
  if (!href.startsWith("/") || href.startsWith("//")) return false;
  const path = new URL(href, SITE).pathname;
  if (SCAN_ADDRESS.test(path)) return true;
  const craft = CRAFT_ADDRESS.exec(path);
  return craft !== null && hasBuiltMonograph(decodeURIComponent(craft[1]), built);
}
