import { citationShape, sourceRefShape } from "@/lib/answerShapes";
import { datasetShape, regionFacetShape, type RegionDataset, type RegionFacet } from "@/lib/regionContract";
import { pageFieldPhotoShape, type PageFieldPhoto } from "@/lib/fieldVoicesContract";
import { rightsLine } from "@/lib/fieldVoicesView";
import { mediaRefShape, type MediaRef } from "@/lib/explainerBlockBase";
import { creditedPicture, type CreditedPicture, type FocalBox } from "@/lib/commonsPicture";
import sanganeri from "@/public/monographs/sanganeri-hand-block-printing/img/credits.json";
import { listedSourceNumbers } from "@/lib/citations";
import { boolean, list, nullable, number, object, text, type Shape } from "@/lib/shape";
import { CITIES, TOWNS, type Place } from "@/lib/trailPlaces";
import type { Trail, TrailKind, TrailStop } from "@/lib/trails";
import { citedSources, heldRecord, saidAsks, saidLines, saidTelling, usedSources, type AskView, type CitedLine, type TellingView } from "@/lib/trailsSaid";
import type { Citation, SourceRef } from "@/lib/types";

export const TRAILS_PATH = "/trails";
export const MIN_STOPS = 3;
export const EARTH_RADIUS_KM = 6371;
const DISTRICT_POINT = "district-";
const OWN_POINT = "point-";
const STATE_POINT = "state-";

export const trailHref = (slug: string) => `${TRAILS_PATH}/${slug}`;

export type TrailClaim = { id: string; text: string; citations: Citation[] };
export type TrailPageRead = {
  curated: boolean;
  claims: TrailClaim[];
  sources: SourceRef[];
  pictures: { media: MediaRef }[];
  fieldPhotos: PageFieldPhoto[];
};
export type TrailDistrictRead = {
  district: { districtLgd: number; name: string; stateName: string };
  land: { facets: RegionFacet[] } | null;
  datasets: RegionDataset[];
  boundaryCaption: string;
};
export type TrailPoint = { key: string; name: string; latitude: number; longitude: number; crafts: { slug: string; name: string; path: string }[] };

export const trailPointsShape: Shape<TrailPoint[]> = list(
  object<TrailPoint>({ key: text, name: text, latitude: number, longitude: number, crafts: list(object({ slug: text, name: text, path: text })) })
);
export const trailPageShape: Shape<TrailPageRead> = object<TrailPageRead>({
  curated: boolean,
  claims: list(object<TrailClaim>({ id: text, text, citations: list(citationShape) })),
  sources: list(sourceRefShape),
  pictures: list(object({ media: mediaRefShape })),
  fieldPhotos: list(pageFieldPhotoShape)
});
export const trailDistrictShape: Shape<TrailDistrictRead> = object<TrailDistrictRead>({
  district: object({ districtLgd: number, name: text, stateName: text }),
  land: nullable(object({ facets: list(regionFacetShape) })),
  datasets: list(datasetShape),
  boundaryCaption: text
});

export type TrailPicture = CreditedPicture;
export type TrailClimate = { temperature: number[]; rain: number[]; monsoonShare: number | null };
export type TrailStopView = {
  change: { from: string; said: CitedLine[] } | null;
  craft: { slug: string; name: string; path: string };
  curated: boolean;
  district: number;
  districtName: string;
  stateName: string;
  town: string;
  latitude: number;
  longitude: number;
  legKm: number | null;
  see: TrailClaim[];
  tell: TellingView[];
  season: { claim: TrailClaim; tag: string; months: readonly number[] } | null;
  picture: TrailPicture | null;
  detail: TrailPicture | null;
  climate: TrailClimate | null;
};
export type TrailView = {
  slug: string;
  title: string;
  idea: string;
  kind: TrailKind;
  cities: Place[];
  states: { name: string; latitude: number; longitude: number }[];
  cover: TrailPicture | null;
  made: readonly string[];
  choose: CitedLine[];
  chooseSources: SourceRef[];
  why: CitedLine[];
  stops: TrailStopView[];
  asks: AskView[];
  leaves: CitedLine[];
  totalKm: number;
  sources: SourceRef[];
  datasets: RegionDataset[];
  boundaryCaption: string | null;
};

export type TrailCoverView = Pick<TrailView, "slug" | "title" | "cover" | "totalKm"> & {
  stops: { key: string; name: string; latitude: number; longitude: number }[];
};

export function coverOfTrail({ slug, title, cover, totalKm, stops }: TrailView): TrailCoverView {
  return { slug, title, cover, totalKm, stops: stops.map((stop) => ({ key: stop.craft.slug, name: stop.town, latitude: stop.latitude, longitude: stop.longitude })) };
}

export type TrailReads = {
  points: readonly TrailPoint[];
  pages: ReadonlyMap<string, TrailPageRead | null>;
  districts: ReadonlyMap<number, TrailDistrictRead | null>;
};

const radians = (degrees: number) => (degrees * Math.PI) / 180;

export function straightKm(from: { latitude: number; longitude: number }, to: { latitude: number; longitude: number }): number {
  const north = radians(to.latitude - from.latitude);
  const east = radians(to.longitude - from.longitude);
  const half = Math.sin(north / 2) ** 2 + Math.cos(radians(from.latitude)) * Math.cos(radians(to.latitude)) * Math.sin(east / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(half));
}

export function shownKm(km: number): number {
  const step = km >= 100 ? 10 : 1;
  return Math.round(km / step) * step;
}

export function kmText(km: number): string {
  return `${km.toLocaleString("en-IN")} km`;
}

function monthly(facets: readonly RegionFacet[], variable: string): number[] | null {
  const found = new Array<number | null>(12).fill(null);
  for (const facet of facets) {
    if (facet.facet !== "CLIMATE") continue;
    for (const value of facet.values) {
      const month = /-(\d{2})$/.exec(value.period);
      if (value.variable === variable && value.stat === "NORMAL" && month && value.value !== null) found[Number(month[1]) - 1] = value.value;
    }
  }
  return found.every((value) => value !== null) ? (found as number[]) : null;
}

export function trailClimate(read: TrailDistrictRead | null): TrailClimate | null {
  const facets = read?.land?.facets ?? [];
  const temperature = monthly(facets, "mean_temperature");
  const rain = monthly(facets, "monthly_precipitation");
  if (!temperature || !rain) return null;
  const share = facets.flatMap((facet) => facet.values).find((value) => value.variable === "monsoon_share_jjas" && value.stat === "NORMAL")?.value ?? null;
  return { temperature, rain, monsoonShare: share };
}

export function fieldPicture(photo: PageFieldPhoto, caption: string): TrailPicture {
  return {
    src: photo.imageUrl,
    srcSet: undefined,
    width: photo.width,
    height: photo.height,
    alt: caption,
    caption,
    credit: `Photo: ${photo.credit.split(" · ")[0]} · Field Repository`,
    creditHref: null,
    rights: `${photo.credit}. ${rightsLine(photo)}`
  };
}

const MONOGRAPH_PHOTO = "monograph:";
const MONOGRAPH_PICTURES = {
  "two-printers-one-motif": { record: sanganeri.pictures["two-printers-one-motif"], folder: "/monographs/sanganeri-hand-block-printing/img", width: 667, height: 1000, narrow: 500 }
};

export function monographPicture(name: keyof typeof MONOGRAPH_PICTURES, caption: string): TrailPicture {
  const { record, folder, width, height, narrow } = MONOGRAPH_PICTURES[name];
  const [small, large] = record.files.map((file) => `${folder}/${file}`);
  return {
    src: large,
    srcSet: `${small} ${narrow}w, ${large} ${width}w`,
    width,
    height,
    alt: caption,
    caption,
    credit: `Photo: ${record.author}, ${record.licence}, via ${record.via}`,
    creditHref: record.source,
    rights: null
  };
}

function stopPicture(page: TrailPageRead, photo: TrailStop["photo"]): TrailPicture | null {
  if (photo.id.startsWith(MONOGRAPH_PHOTO)) return monographPicture(photo.id.slice(MONOGRAPH_PHOTO.length) as keyof typeof MONOGRAPH_PICTURES, photo.caption);
  const taken = page.fieldPhotos.find((one) => one.itemId === photo.id);
  if (taken) return fieldPicture(taken, photo.caption);
  const found = page.pictures.find((one) => one.media.id === photo.id);
  const picture = found ? creditedPicture(found.media, photo.caption) : null;
  return picture && photo.focal ? { ...picture, focal: photo.focal, credit: `${picture.credit}, cropped` } : picture;
}

type Placed = { plan: TrailStop; page: TrailPageRead; at: number; stop: Omit<TrailStopView, "legKm" | "change"> };

function placedStop(plan: TrailStop, at: number, needsSeason: boolean, reads: TrailReads): Placed | null {
  const town = TOWNS[plan.town];
  const placedAt = reads.points.filter((one) => one.key === `${DISTRICT_POINT}${town.district}` || one.key.startsWith(OWN_POINT));
  const craft = placedAt.flatMap((one) => one.crafts).find((one) => one.slug === plan.craft);
  const page = reads.pages.get(plan.craft);
  if (!craft || !page) return null;
  const { claims } = heldRecord([page]);
  const see = plan.see.flatMap((id) => claims.get(id) ?? []);
  if (see.length === 0) return null;
  const seasonClaim = plan.season ? claims.get(plan.season.claim) : undefined;
  const season = plan.season && seasonClaim ? { claim: seasonClaim, tag: plan.season.tag, months: plan.season.months ?? [] } : null;
  if (needsSeason && !season) return null;
  const stop = {
    craft,
    curated: page.curated,
    district: town.district,
    districtName: town.districtName,
    stateName: town.stateName,
    town: town.name,
    latitude: town.latitude,
    longitude: town.longitude,
    see,
    tell: saidTelling(plan.tell, claims),
    season,
    picture: stopPicture(page, plan.photo),
    detail: plan.detail ? stopPicture(page, plan.detail) : null,
    climate: trailClimate(reads.districts.get(town.district) ?? null)
  };
  return { plan, page, at, stop };
}

function walkedStops(placed: readonly Placed[], claims: ReadonlyMap<string, TrailClaim>): TrailStopView[] {
  return placed.map(({ plan, stop }, index) => {
    const before = index > 0 ? placed[index - 1] : null;
    const said = before && plan.change?.from === before.plan.craft ? saidLines(plan.change.said, claims) : [];
    return { ...stop, legKm: before ? shownKm(straightKm(before.stop, stop)) : null, change: before && said.length > 0 ? { from: before.stop.town, said } : null };
  });
}

export function trailView(trail: Trail, reads: TrailReads): TrailView | null {
  const placed = trail.stops.flatMap((stop, at) => placedStop(stop, at, trail.needsSeason === true, reads) ?? []);
  if (placed.length < MIN_STOPS) return null;
  const record = heldRecord(placed.map((one) => one.page));
  const choose = saidLines(trail.choose, record.claims);
  const why = saidLines(trail.why, record.claims);
  const stops = walkedStops(placed, record.claims);
  const asks = saidAsks(trail.asks, placed.map((one) => one.at), record.claims);
  const leaves = saidLines(trail.leaves, record.claims);
  const districts = [...new Set(stops.map((stop) => stop.district))].flatMap((lgd) => reads.districts.get(lgd) ?? []);
  const datasets = [...new Map(districts.flatMap((read) => read.datasets).map((dataset) => [dataset.code, dataset])).values()];
  return {
    slug: trail.slug,
    title: trail.title,
    idea: trail.idea,
    kind: trail.kind,
    cities: trail.cities.map((key) => CITIES[key]),
    states: reads.points.filter((point) => point.key.startsWith(STATE_POINT)).map(({ name, latitude, longitude }) => ({ name, latitude, longitude })),
    cover: (stops.find((stop) => stop.craft.slug === trail.cover) ?? stops[0]).picture,
    made: trail.made,
    choose,
    chooseSources: citedSources(choose, record.sources),
    why,
    stops,
    asks,
    leaves,
    totalKm: stops.reduce((total, stop) => total + (stop.legKm ?? 0), 0),
    sources: usedSources({ why, stops, asks, leaves }, record.sources),
    datasets,
    boundaryCaption: districts[0]?.boundaryCaption ?? null
  };
}

export const trailNumbers = (view: TrailView) => listedSourceNumbers(view.sources);
