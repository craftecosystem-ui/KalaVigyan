import { mayLead, type AtlasPlate, type AtlasShelf } from "@/lib/atlasCollection";

export function withPlateLead(shelf: AtlasShelf, pool: readonly AtlasPlate[]): AtlasShelf {
  const lead = shelf.lead ? undefined : pool.find((plate) => mayLead(plate.picture));
  if (!lead) return shelf;
  const rest = pool.filter((plate) => plate !== lead);
  const shown = shelf.plates.length;
  return { ...shelf, lead, plates: rest.slice(0, shown), more: rest.slice(shown) };
}

export function ledSubFamilyShelves(shelves: readonly AtlasShelf[]): AtlasShelf[] {
  return shelves.map((shelf) => withPlateLead(shelf, [...shelf.plates, ...shelf.more]));
}
