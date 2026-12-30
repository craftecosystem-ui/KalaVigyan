"use client";

import { useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

import { useRemote } from "@/components/hooks/useRemote";
import { useUrlSearch } from "@/components/hooks/useUrlSearch";
import { ContributedLayerFigure } from "@/components/map/contributed/ContributedLayerFigure";
import { DistrictPanel, useDistrict } from "@/components/map/DistrictPanel";
import { LayerPicker } from "@/components/map/LayerPicker";
import { MapLayerFigure } from "@/components/map/MapLayerFigure";
import { useMapLayer } from "@/components/map/MapLayerView";
import { MapStatesFigure } from "@/components/map/MapStatesFigure";
import { PhysicalLayerFigure } from "@/components/map/physical/PhysicalLayerFigure";
import { StateCraftsList } from "@/components/map/StateCraftsList";
import { useStateRanking } from "@/components/map/useStateRanking";
import { Toggle } from "@/components/ui/Toggle";
import { chosenContributed, contributedValue, fetchContributedLayers } from "@/lib/contributedLayers";
import { placedCountLine } from "@/lib/craftCatalogue";
import type { CraftCatalogue } from "@/lib/craftCatalogueContract";
import { DISTRICT_PARAM } from "@/lib/districtView";
import { placeMarkers } from "@/lib/mapFamilies";
import { chosenLayerId, fetchMapLayers, LAYER_PARAM } from "@/lib/mapLayers";
import { physicalLayerId } from "@/lib/mapPhysical";
import { positiveParam } from "@/lib/searchParams";

export const MAP_TITLE = "Map";
export const PLACES_TOGGLE = "Craft places";

export function placesNote(count: number): string {
  return `${count.toLocaleString("en-IN")} ${count === 1 ? "place" : "places"} where the listed crafts are practised, drawn over the layer as discs`;
}

function useParamWriter(params: URLSearchParams) {
  const router = useRouter();
  const pathname = usePathname();
  return (param: string, value: string | null) => {
    const search = new URLSearchParams(params.toString());
    if (value) search.set(param, value);
    else search.delete(param);
    if (param === LAYER_PARAM) search.delete(DISTRICT_PARAM);
    const query = search.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };
}

export function CraftsMapScreen({ initial = null }: { initial?: CraftCatalogue | null }) {
  const { params, reader } = useUrlSearch();
  const write = useParamWriter(params);
  const ranking = useStateRanking(initial);
  const layers = useRemote(fetchMapLayers);
  const contributedList = useRemote(fetchContributedLayers);
  const requested = params.get(LAYER_PARAM);
  const physical = physicalLayerId(requested);
  const contributed = physical ? null : chosenContributed(contributedList.data, requested);
  const layerId = physical || contributed ? null : chosenLayerId(layers.data, requested);
  const [chosenPlaces, setShowPlaces] = useState<boolean | null>(null);
  const showPlaces = chosenPlaces ?? (physical === null && contributed === null);
  const picked = physical ?? (contributed ? contributedValue(contributed.code) : layerId);
  const layerData = useMapLayer(layerId);
  const districtLgd = layerId ? positiveParam(params.get(DISTRICT_PARAM)) : null;
  const district = useDistrict(districtLgd);
  const markers = useMemo(() => placeMarkers(ranking.points.data ?? [], ranking.catalogue), [ranking.points.data, ranking.catalogue]);
  const pick = { lgd: districtLgd, onPick: (lgd: number | null) => write(DISTRICT_PARAM, lgd === null ? null : String(lgd)) };
  const boundary = layers.data?.boundary ?? null;
  const outline = layers.data?.outlineCaption ?? null;
  const shown = showPlaces ? markers : [];
  const placesToggle = markers.length ? <Toggle label={PLACES_TOGGLE} description={placesNote(markers.length)} checked={showPlaces} onChange={setShowPlaces} className="border-b border-rule" testId="places-toggle" /> : null;

  return (
    <article className="grid min-w-0 gap-8 pb-section" data-testid="crafts-map">
      {reader}
      <header className="grid gap-6 pt-8 md:pt-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:gap-16">
        <div className="min-w-0">
          <p className="kicker">The atlas</p>
          <h1 className="mt-3 font-headline text-h1 text-ink-1">{MAP_TITLE}</h1>
          {ranking.catalogue ? <p className="mt-4 max-w-[44ch] font-reading text-lede text-ink-2">{placedCountLine(ranking.catalogue)}</p> : null}
        </div>
        <LayerPicker list={layers.data} contributed={contributedList.data} value={picked} onChange={(id) => write(LAYER_PARAM, id)} />
      </header>
      {physical ? (
        <PhysicalLayerFigure id={physical} markers={shown} caption={outline} controls={placesToggle} />
      ) : contributed ? (
        <ContributedLayerFigure summary={contributed} markers={shown} controls={placesToggle} />
      ) : layerId ? (
        <MapLayerFigure data={layerData} markers={shown} boundary={boundary} pick={pick} controls={placesToggle} />
      ) : (
        <MapStatesFigure ranking={ranking} caption={outline} />
      )}
      {districtLgd !== null ? <DistrictPanel district={district} catalogue={ranking.catalogue} onClose={() => pick.onPick(null)} /> : null}
      {!picked && ranking.lists ? <StateCraftsList lists={ranking.lists} /> : null}
    </article>
  );
}
