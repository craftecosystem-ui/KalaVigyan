import type { AtlasPlate, AtlasShelf } from "@/lib/atlasCollection";

export function withPlateLead(shelf: AtlasShelf, pool: readonly AtlasPlate[]): AtlasShelf {
  if (shelf.lead || pool.length === 0) return shelf;
  const [lead, ...rest] = pool;
  const shown = shelf.plates.length;
  return { ...shelf, lead, plates: rest.slice(0, shown), more: rest.slice(shown) };
}

export function ledSubFamilyShelves(shelves: readonly AtlasShelf[]): AtlasShelf[] {
  return shelves.map((shelf) => withPlateLead(shelf, [...shelf.plates, ...shelf.more]));
}
