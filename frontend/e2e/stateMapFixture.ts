import type { CraftPage } from "../lib/craftPageContract";

export type StateCraft = { slug: string; name: string; states: string[] };

export const STATE_CRAFTS: StateCraft[] = [
  { slug: "Adilabad-Dokra", name: "Adilabad Dokra", states: ["Telangana"] },
  { slug: "Delhi-Wood-Carving", name: "Delhi Wood Carving", states: ["Delhi"] },
  { slug: "Paabu-Stitched-Boots", name: "Paabu Stitched Boots", states: ["Ladakh"] },
  { slug: "Resin-Craft", name: "Resin Craft", states: ["Rajasthan", "Himachal Pradesh", "Gujarat", "Uttarakhand", "Jammu and Kashmir", "Kerala"] },
  { slug: "Villianur-Terracotta-Works", name: "Villianur Terracotta Works", states: ["Puducherry"] },
  { slug: "Warli-Painting", name: "Warli Painting", states: ["Maharashtra", "Gujarat", "Dadra and Nagar Haveli and Daman and Diu"] }
];

export const COUNTRY_CRAFT: StateCraft = { slug: "Zari-Zardozi", name: "Zari Zardozi", states: ["All India"] };

export function stateCraftPage(register: CraftPage, { slug, name, states }: StateCraft): CraftPage {
  const page = structuredClone(register);
  page.craft = { ...page.craft, slug, name, path: `/crafts/${slug}`, displayName: name, stateOfOrigin: [], stateOfPractice: states };
  page.masthead = { ...page.masthead, name, place: states.join(", ") };
  return page;
}
