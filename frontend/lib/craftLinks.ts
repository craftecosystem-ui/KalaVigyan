import type { CatalogueCraft, CraftCatalogue } from "@/lib/craftCatalogueContract";

export function craftHref(craft: Pick<CatalogueCraft, "slug">): string {
  return `/crafts/${encodeURIComponent(craft.slug)}`;
}

export function isReaderCraft(craft: CatalogueCraft): boolean {
  return (craft.status ?? "ACTIVE") === "ACTIVE" && !craft.isCatchAll;
}

export function readerCrafts(catalogue: CraftCatalogue): CatalogueCraft[] {
  return catalogue.crafts.filter(isReaderCraft);
}
