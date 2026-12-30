import { decodeRings } from "@/components/map/basemap";
import { PLACE_ROLE_LABEL } from "@/lib/craftPlaces";
import type { DistrictOutline, GroundAt, GroundPlace, MaterialDeposits, Point } from "@/lib/placeGround";

export const BY_DISTRICT = "DISTRICT";
export const PLACES_NAMED = 3;
const SAME_MIDDLE_DEGREES = 0.0011;

export type GroundEntry = {
  key: string;
  name: string;
  middle: boolean;
  district: string | null;
  state: string | null;
  longitude: number;
  latitude: number;
  places: GroundPlace[];
  ground: GroundAt;
  materials: MaterialDeposits[];
};
export type PlacedGroup = { key: string; names: string[]; roles: string; sourceId: string };

export function listText(words: readonly string[], joiner = "and"): string {
  if (words.length <= 1) return words.join("");
  return `${words.slice(0, -1).join(", ")} ${joiner} ${words[words.length - 1]}`;
}

export function placeNames(places: readonly Pick<GroundPlace, "name">[]): string {
  const names = places.map((place) => place.name);
  if (names.length <= PLACES_NAMED) return listText(names);
  return `${names.slice(0, PLACES_NAMED - 1).join(", ")} and ${names.length - (PLACES_NAMED - 1)} more places`;
}

export function counted(count: number, one: string, many = `${one}s`): string {
  return `${count} ${count === 1 ? one : many}`;
}

function pointEntry(place: GroundPlace): GroundEntry {
  const { key, name, district, state, longitude, latitude, ground, materials } = place;
  return { key, name, middle: false, district, state, longitude, latitude, places: [place], ground, materials };
}

function measured(place: GroundPlace): string {
  return JSON.stringify([place.district, place.state, place.longitude, place.latitude, place.ground, place.materials]);
}

function districtEntry(places: GroundPlace[]): GroundEntry {
  const [first] = places;
  return { ...pointEntry(first), name: first.district ? `${first.district} district` : placeNames(places), middle: true, places };
}

export function groundEntries(places: readonly GroundPlace[]): GroundEntry[] {
  const held = new Map<string, GroundPlace[]>();
  for (const place of places) {
    const key = place.precision === BY_DISTRICT ? measured(place) : place.key;
    const found = held.get(key);
    if (found) found.push(place);
    else held.set(key, [place]);
  }
  return [...held.values()].map((found) => (found[0].precision === BY_DISTRICT ? districtEntry(found) : pointEntry(found[0])));
}

export function entrySpot(entry: Pick<GroundEntry, "name" | "middle">): string {
  return entry.middle ? `the middle of ${entry.name}` : entry.name;
}

export function rolesText(place: Pick<GroundPlace, "roles">): string {
  return place.roles.map((role) => PLACE_ROLE_LABEL[role]).join(" · ");
}

export function placedGroups(places: readonly GroundPlace[]): PlacedGroup[] {
  const groups = new Map<string, PlacedGroup>();
  for (const place of places) {
    const roles = rolesText(place);
    const key = `${place.sourceId}|${roles}`;
    const found = groups.get(key);
    if (found) found.names.push(place.name);
    else groups.set(key, { key, names: [place.name], roles, sourceId: place.sourceId });
  }
  return [...groups.values()];
}

export function outlineRings(entry: GroundEntry, outlines: readonly DistrictOutline[]): Point[][] {
  if (!entry.middle) return [];
  const near = (a: number, b: number) => Math.abs(a - b) < SAME_MIDDLE_DEGREES;
  const found = outlines.find((outline) => near(outline.longitude, entry.longitude) && near(outline.latitude, entry.latitude));
  return found ? decodeRings(found.rings) : [];
}

function districtsOf(entries: readonly GroundEntry[]): GroundEntry[] {
  return entries.filter((entry) => entry.middle);
}

function placesOf(entries: readonly GroundEntry[]): GroundPlace[] {
  return entries.flatMap((entry) => entry.places);
}

export type EntryMix = "places" | "districts" | "both";

export function entryMix(entries: readonly GroundEntry[]): EntryMix {
  const districts = districtsOf(entries).length;
  if (districts === 0) return "places";
  return districts === entries.length ? "districts" : "both";
}

export function entriesText(entries: readonly GroundEntry[], count = entries.length): string {
  const nouns: Record<EntryMix, string> = { places: "places", districts: "districts", both: "places and districts" };
  return `${count} ${nouns[entryMix(entries)]}`;
}

export function groundTitle(places: readonly GroundPlace[], entries: readonly GroundEntry[]): string {
  const names = placeNames(places);
  if (entryMix(entries) !== "districts") return names;
  const [only] = entries;
  const where = entries.length === 1 && only.district ? only.name : counted(entries.length, "district");
  return `${names}, in ${where}`;
}

const DRAWN = "Relief in elevation bands, rivers and lakes, and every mineral deposit on record within";

export function groundDek(radiusKm: number, entries: readonly GroundEntry[]): string {
  const districts = districtsOf(entries);
  const known = placesOf(districts).length;
  const mix = entryMix(entries);
  if (mix === "places") {
    const around = entries.length === 1 ? "the place" : `each of the ${entries.length} places`;
    return `${DRAWN} ${radiusKm} km of ${around} where the craft is practised.`;
  }
  if (mix === "both") {
    const own = entries.length - districts.length;
    const placed = own === 1 ? "1 place has a point of its own" : `${own} places have points of their own`;
    const others = `${counted(known, "place")} in ${counted(districts.length, "district")} ${known === 1 ? "is" : "are"} known here by the district only`;
    return `${DRAWN} ${radiusKm} km of each place where the craft is practised, or of the middle of its district. ${placed}; ${others}.`;
  }
  const middle = districts.length === 1 ? "the middle of the district" : `the middle of each of the ${districts.length} districts`;
  const names = known === 1 ? "The place is" : `The ${known} places are`;
  return `${DRAWN} ${radiusKm} km of ${middle} where the craft is practised. ${names} known here by the district only, not by ${known === 1 ? "a point of its own" : "points of their own"}.`;
}

export function reachText(radiusKm: number, entries: readonly GroundEntry[]): string {
  const around: Record<EntryMix, string> = {
    places: "each place",
    districts: entries.length === 1 ? "the middle of the district" : "the middle of each district",
    both: "each place, or the middle of its district"
  };
  return `${radiusKm} km around ${around[entryMix(entries)]}`;
}
