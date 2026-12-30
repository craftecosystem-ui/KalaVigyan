import { hasHandmadeMonograph } from "@/lib/builtMonographs";
import type { CatalogueCraft } from "@/lib/craftCatalogueContract";

export type CraftRank = 0 | 1 | 2;
export type RankedCraft = Pick<CatalogueCraft, "slug" | "displayName" | "giStatus" | "depth">;

export function hasCuratedCoverage(craft: Pick<CatalogueCraft, "depth">): boolean {
  return craft.depth.coverage !== null;
}

export function craftRank(craft: Pick<CatalogueCraft, "slug" | "depth">): CraftRank {
  if (hasHandmadeMonograph(craft.slug)) return 0;
  return hasCuratedCoverage(craft) ? 1 : 2;
}

export function isMonograph(craft: Pick<CatalogueCraft, "slug" | "depth">): boolean {
  return craftRank(craft) < 2;
}

function giRank(craft: RankedCraft): number {
  return craftRank(craft) === 2 && craft.giStatus !== "GI" ? 1 : 0;
}

export function inCraftOrder<T>(entries: readonly T[], slugOf: (entry: T) => string, bySlug: ReadonlyMap<string, RankedCraft>): T[] {
  const known = entries.flatMap((entry) => {
    const craft = bySlug.get(slugOf(entry));
    return craft ? [{ entry, craft }] : [];
  });
  return [...known.sort((a, b) => craftOrder(a.craft, b.craft)).map(({ entry }) => entry), ...entries.filter((entry) => !bySlug.has(slugOf(entry)))];
}

export function craftOrder(a: RankedCraft, b: RankedCraft): number {
  return craftRank(a) - craftRank(b) || giRank(a) - giRank(b) || a.displayName.localeCompare(b.displayName, "en");
}
