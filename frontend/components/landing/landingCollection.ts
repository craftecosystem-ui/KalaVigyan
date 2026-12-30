import {
  atlasPlate,
  categoryHref,
  familyCrafts,
  familyMaterial,
  familyName,
  sortedFamilies,
  subFamilyCounts,
  type AtlasPlate,
  type SubFamilyCount
} from "@/lib/atlasCollection";
import { monographCount } from "@/lib/atlasIndex";
import type { PlateMaterial } from "@/components/editorial/TypographicPlate";
import type { CatalogueCraft, CraftCatalogue } from "@/lib/craftCatalogueContract";
import { craftRank, isMonograph } from "@/lib/craftOrder";

export const DOCUMENTS_SHOWN = 8;

export type LandingStat = { key: string; value: number; label: string };
export type FamilyBlock = { id: string; name: string; href: string; material: PlateMaterial; count: number; documents: number; subFamilies: SubFamilyCount[] };
export type LandingCollection = { stats: LandingStat[]; documents: AtlasPlate[]; families: FamilyBlock[]; crafts: number };

function slim(craft: CatalogueCraft): CatalogueCraft {
  return { ...craft, aliases: [], stateOfOrigin: craft.stateOfOrigin.slice(0, 1), stateOfPractice: craft.stateOfPractice.slice(0, 1) };
}

function slimPlate(plate: AtlasPlate): AtlasPlate {
  return { ...plate, craft: slim(plate.craft) };
}

export function interleaved<T>(groups: readonly (readonly T[])[]): T[] {
  const longest = groups.reduce((most, group) => Math.max(most, group.length), 0);
  const out: T[] = [];
  for (let at = 0; at < longest; at += 1) for (const group of groups) if (at < group.length) out.push(group[at]);
  return out;
}

export function documentPlates(catalogue: CraftCatalogue): AtlasPlate[] {
  const byFamily = sortedFamilies(catalogue).map((family) => familyCrafts(catalogue, family).filter(isMonograph).map((craft) => atlasPlate(family, craft)));
  const plates = interleaved(byFamily);
  const photographed = [...plates.filter((plate) => plate.craft.hero), ...plates.filter((plate) => !plate.craft.hero)];
  return photographed.sort((a, b) => craftRank(a.craft) - craftRank(b.craft)).map(slimPlate);
}

export function familyBlocks(catalogue: CraftCatalogue): FamilyBlock[] {
  return sortedFamilies(catalogue).map((family) => {
    const crafts = familyCrafts(catalogue, family);
    return {
      id: family.id,
      name: familyName(family),
      href: categoryHref(family),
      material: familyMaterial(family),
      count: family.readerCount,
      documents: crafts.filter(isMonograph).length,
      subFamilies: subFamilyCounts(family)
    };
  });
}

export function collectionStats(catalogue: CraftCatalogue): LandingStat[] {
  const { crafts, giRegistered, states } = catalogue.summary;
  const families = sortedFamilies(catalogue).length;
  return [
    { key: "crafts", value: crafts, label: crafts === 1 ? "craft" : "crafts" },
    { key: "families", value: families, label: families === 1 ? "family" : "families" },
    { key: "states", value: states, label: states === 1 ? "state or union territory" : "states and union territories" },
    { key: "gi", value: giRegistered, label: "with a registered geographical indication" },
    { key: "monographs", value: monographCount(catalogue), label: "monographs read in full" }
  ];
}

export function landingCollection(catalogue: CraftCatalogue | null): LandingCollection | null {
  if (!catalogue) return null;
  return { stats: collectionStats(catalogue), documents: documentPlates(catalogue), families: familyBlocks(catalogue), crafts: catalogue.summary.crafts };
}
