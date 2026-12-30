import type { CatalogueCraft } from "@/lib/craftCatalogueContract";
import { craftRank } from "@/lib/craftOrder";

export const CRAFT_CLASSES = ["handmade", "compiled", "open"] as const;

export type CraftClass = (typeof CRAFT_CLASSES)[number];

export const FIRST_CLASSES: readonly CraftClass[] = ["handmade"];
export const CLASS_PARAM = "show";
export const QUERY_PARAM = "q";

export const CLASS_NAMES: Record<CraftClass, { one: string; many: string }> = {
  handmade: { one: "Handmade monograph", many: "Handmade monographs" },
  compiled: { one: "Compiled monograph", many: "Compiled monographs" },
  open: { one: "Open for research", many: "Open for research" }
};

export const CLASS_DEKS: Record<CraftClass, string> = {
  handmade: "Each page is written, drawn and laid out for its one craft.",
  compiled: "Each page is put together from the craft’s cited facts.",
  open: "Each craft has its record: its family, its places and its GI registration. Its page is where the research on it begins."
};

export function craftClass(craft: Pick<CatalogueCraft, "slug" | "depth">): CraftClass {
  return CRAFT_CLASSES[craftRank(craft)];
}

export type ClassCounts = Record<CraftClass, number>;

export function classCounts(crafts: readonly Pick<CatalogueCraft, "slug" | "depth">[]): ClassCounts {
  const counts: ClassCounts = { handmade: 0, compiled: 0, open: 0 };
  for (const craft of crafts) counts[craftClass(craft)] += 1;
  return counts;
}

function inOrder(wanted: ReadonlySet<string>): CraftClass[] {
  return CRAFT_CLASSES.filter((one) => wanted.has(one));
}

function isFirst(classes: readonly CraftClass[]): boolean {
  return classes.length === FIRST_CLASSES.length && classes.every((one) => FIRST_CLASSES.includes(one));
}

export function shownClasses(value: string | null): CraftClass[] {
  const found = inOrder(new Set((value ?? "").split(",")));
  return found.length ? found : [...FIRST_CLASSES];
}

export function classLabel(one: CraftClass, counts: ClassCounts): string {
  return `${CLASS_NAMES[one].many} (${counts[one].toLocaleString("en-IN")})`;
}

export function shownLine(classes: readonly CraftClass[], counts: ClassCounts): string {
  const all = CRAFT_CLASSES.reduce((sum, one) => sum + counts[one], 0);
  const shown = classes.reduce((sum, one) => sum + counts[one], 0);
  const crafts = `${all.toLocaleString("en-IN")} ${all === 1 ? "craft" : "crafts"}`;
  return shown === all ? `Showing all ${crafts}` : `Showing ${shown.toLocaleString("en-IN")} of ${crafts}`;
}

export type AtlasAddress = { query?: string; classes?: readonly string[] };

export function atlasAddress(pathname: string, search: string, change: AtlasAddress): string {
  const params = new URLSearchParams(search);
  if (change.query !== undefined) {
    if (change.query) params.set(QUERY_PARAM, change.query);
    else params.delete(QUERY_PARAM);
  }
  if (change.classes !== undefined) {
    const classes = inOrder(new Set(change.classes));
    if (classes.length === 0 || isFirst(classes)) params.delete(CLASS_PARAM);
    else params.set(CLASS_PARAM, classes.join(","));
  }
  const next = params.toString().replaceAll("%2C", ",");
  return next ? `${pathname}?${next}` : pathname;
}
