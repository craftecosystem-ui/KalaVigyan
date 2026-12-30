import type { MonographDocument } from "@/lib/monographDocument";
import { parseWhyHereSpec, WHY_HERE_KIND, type DistrictOutline, type GroundPlace } from "@/lib/placeGround";
import { BY_DISTRICT } from "@/lib/placeGroundEntries";

export const GROUND_OUTLINES = "outlines";
const MIDDLE_DECIMALS = 3;

type Spec = Record<string, unknown>;
export type RegisterShape = { rings: readonly string[]; centroid: readonly number[] };

function middleKey(longitude: number, latitude: number): string {
  return `${longitude.toFixed(MIDDLE_DECIMALS)},${latitude.toFixed(MIDDLE_DECIMALS)}`;
}

export function outlinesOf(places: readonly Pick<GroundPlace, "precision" | "longitude" | "latitude">[], shapes: readonly RegisterShape[]): DistrictOutline[] {
  const wanted = new Set(places.filter((place) => place.precision === BY_DISTRICT).map((place) => middleKey(place.longitude, place.latitude)));
  return shapes
    .filter((shape) => shape.rings.length > 0 && wanted.has(middleKey(shape.centroid[0], shape.centroid[1])))
    .map((shape) => ({ longitude: shape.centroid[0], latitude: shape.centroid[1], rings: [...shape.rings] }));
}

function groundLabels(document: MonographDocument): string[] {
  return document.content.components.filter((component) => component.kind === WHY_HERE_KIND && Object.hasOwn(document.specs, component.label)).map((component) => component.label);
}

function withoutOutlines(spec: Spec): Spec {
  return Object.fromEntries(Object.entries(spec).filter(([key]) => key !== GROUND_OUTLINES));
}

export async function withGroundOutlines(document: MonographDocument): Promise<MonographDocument> {
  const labels = groundLabels(document);
  if (!labels.length) return document;
  const shapes: readonly RegisterShape[] = (await import("@/lib/server/mapLayerFiles")).STILL_FILES.shapes.districts;
  const specs = { ...document.specs };
  for (const label of labels) {
    const spec = withoutOutlines(document.specs[label]);
    const outlines = outlinesOf(parseWhyHereSpec(spec)?.ground.places ?? [], shapes);
    specs[label] = outlines.length ? { ...spec, [GROUND_OUTLINES]: outlines } : spec;
  }
  return { ...document, specs };
}
