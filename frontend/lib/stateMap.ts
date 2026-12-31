import type { StateZoom } from "@/components/map/place-context/useIndiaZoom";
import india from "@/public/monographs/kit/india.json";

const UNION_TERRITORIES: ReadonlySet<string> = new Set([
  "Andaman and Nicobar Islands",
  "Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Jammu and Kashmir",
  "Ladakh",
  "Lakshadweep",
  "Puducherry"
]);
const [WEST, SOUTH, EAST, NORTH] = india.box;
const PER_DEGREE_NORTH = 20;
const PER_DEGREE_EAST = 18.4;
const ASPECT = 0.94;
const COUNTRY_ROOM = 1.08;
const STATE_ROOM = 1.5;
const LEAST_WIDTH = 5 * PER_DEGREE_EAST;

export type StateMapView = { states: string[]; zoom: StateZoom; viewBox: string; title: string; caption: string };

function viewOf(box: readonly number[], room: number, least = 0): string {
  const [west, south, east, north] = box;
  const x = (longitude: number) => (longitude - WEST) * PER_DEGREE_EAST;
  const y = (latitude: number) => (NORTH - latitude) * PER_DEGREE_NORTH;
  const width = Math.max(least, Math.max(x(east) - x(west), (y(south) - y(north)) / ASPECT) * room);
  const height = width * ASPECT;
  return [(x(west) + x(east) - width) / 2, (y(north) + y(south) - height) / 2, width, height].map((value) => value.toFixed(3)).join(" ");
}

export function namesInWords(names: readonly string[]): string {
  return names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

function captionOf(craft: string, states: readonly string[]): string {
  const territories = states.filter((name) => UNION_TERRITORIES.has(name)).length;
  if (states.length === 1) return `${craft} is recorded for the ${territories ? "union territory" : "state"}, not a district, so ${states[0]} is marked as a whole.`;
  const kinds = territories === 0 ? "states" : territories === states.length ? "union territories" : "states and union territories";
  return `${craft} is recorded for these ${kinds}, not for districts, so each is marked as a whole: ${namesInWords(states)}.`;
}

export function stateMapView(craft: string, recorded: readonly string[]): StateMapView | null {
  const found = recorded.flatMap((name) => india.states.filter((state) => state.name === name));
  if (!found.length) return null;
  const states = found.map((state) => state.name);
  return {
    states,
    zoom: { least: LEAST_WIDTH, geo: [WEST, NORTH, 0, 0, EAST, SOUTH, (EAST - WEST) * PER_DEGREE_EAST, (NORTH - SOUTH) * PER_DEGREE_NORTH], states, loose: true },
    viewBox: found.length === 1 ? viewOf(found[0].box, STATE_ROOM, LEAST_WIDTH) : viewOf(india.box, COUNTRY_ROOM),
    title: `A map of India with ${namesInWords(states)} marked as a whole`,
    caption: captionOf(craft, states)
  };
}
