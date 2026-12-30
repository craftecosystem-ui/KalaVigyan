import { DataTable, type DataColumn, type DataRow } from "@/components/charts/DataTable";
import { DatasetCredit } from "@/components/DatasetCredit";
import { safeOutboundUrl } from "@/lib/citations";
import { formatNumber } from "@/lib/measure";
import type { CraftGround, GroundLayer, GroundPin, GroundRiver } from "@/lib/placeGround";
import { entryMix, townNames, type EntryMix, type GroundEntry } from "@/lib/placeGroundEntries";
import { commodityWord, elevationText, LAYER_SHORT } from "@/lib/placeGroundView";
import type { RegionDataset } from "@/lib/regionContract";
import { wikidataUrl } from "@/lib/supplyView";
import type { SourceRef } from "@/lib/types";

export type CreditedMarks = { abroad: readonly GroundPin[]; rivers: readonly GroundRiver[] };
type CreditsProps = { layers: readonly GroundLayer[]; datasets: readonly RegionDataset[]; sources: readonly SourceRef[]; marks?: CreditedMarks };

export const WIKIDATA_LICENCE = "CC0";
const NO_MARKS: CreditedMarks = { abroad: [], rivers: [] };

const LINK = "kv-link font-normal";

export function LayerCredit({ layer }: { layer: GroundLayer }) {
  const href = safeOutboundUrl(layer.url);
  return (
    <span className="grid gap-0.5 font-ui text-caption text-ink-3" data-testid="layer-credit">
      <span>
        {href ? (
          <a href={href} target="_blank" rel="noopener noreferrer" className={LINK}>
            {layer.title}
          </a>
        ) : (
          <span className="font-medium text-ink-2">{layer.title}</span>
        )}
        {` · ${layer.publisher} · ${layer.edition} · ${layer.licence}`}
      </span>
      {layer.citation ? <span>{layer.citation}</span> : null}
    </span>
  );
}

export function PlaceSource({ source }: { source: SourceRef }) {
  const href = safeOutboundUrl(source.url);
  const title = [source.title, source.year].filter(Boolean).join(", ");
  return (
    <span className="font-ui text-caption text-ink-3" data-testid="place-source">
      {"Placed by "}
      {href ? (
        <a href={href} target="_blank" rel="noopener noreferrer" className={LINK}>
          {title}
        </a>
      ) : (
        title
      )}
    </span>
  );
}

export function AbroadSource({ pin }: { pin: GroundPin }) {
  const href = safeOutboundUrl(wikidataUrl(pin.wikidataId));
  const item = `Wikidata ${pin.wikidataId}`;
  return (
    <span className="font-ui text-caption text-ink-3" data-testid="abroad-source">
      {`${pin.name} placed by `}
      {href ? (
        <a href={href} target="_blank" rel="noopener noreferrer" className={LINK}>
          {item}
        </a>
      ) : (
        item
      )}
      {` · ${WIKIDATA_LICENCE}`}
    </span>
  );
}

export function creditedDatasets(datasets: readonly RegionDataset[], rivers: readonly GroundRiver[]): RegionDataset[] {
  const credited = new Map(datasets.map((dataset) => [dataset.code, dataset]));
  for (const river of rivers) for (const dataset of [river.hydrorivers, river.names]) if (!credited.has(dataset.code)) credited.set(dataset.code, dataset);
  return [...credited.values()];
}

export function GroundCredits({ layers, datasets, sources, marks = NO_MARKS }: CreditsProps) {
  return (
    <div className="mt-3 grid gap-2 border-t border-rule pt-3 md:grid-cols-2 md:gap-x-8" data-testid="ground-credits">
      {layers.map((layer) => (
        <LayerCredit key={layer.key} layer={layer} />
      ))}
      {creditedDatasets(datasets, marks.rivers).map((dataset) => (
        <DatasetCredit key={dataset.code} dataset={dataset} />
      ))}
      {sources.map((source) => (
        <PlaceSource key={source.id} source={source} />
      ))}
      {marks.abroad.map((pin) => (
        <AbroadSource key={pin.key} pin={pin} />
      ))}
    </div>
  );
}

type TableWords = { entry: string; ground: string; near: string; nearest: string };

const TABLE_WORDS: Readonly<Record<EntryMix, TableWords>> = {
  places: { entry: "Place", ground: "The ground at each place", near: "a place", nearest: "Nearest place, km" },
  districts: { entry: "District", ground: "The ground at the middle of each district", near: "the middle of a district", nearest: "Nearest middle of a district, km" },
  both: { entry: "Place or district", ground: "The ground at each place, or at the middle of its district", near: "a place, or of the middle of its district", nearest: "Nearest place or middle of a district, km" }
};

const PLACE_COLUMNS: readonly DataColumn[] = [
  { key: "elevation", label: "Elevation" },
  { key: "river", label: "Large river, km", numeric: true },
  { key: "lake", label: "Large lake, km", numeric: true },
  { key: "deposits", label: "Deposits", numeric: true }
];

function placeColumns(mix: EntryMix): DataColumn[] {
  const entry = { key: "place", label: TABLE_WORDS[mix].entry };
  return mix === "places" ? [entry, ...PLACE_COLUMNS] : [entry, { key: "names", label: "Places in it" }, ...PLACE_COLUMNS];
}

const DEPOSIT_COLUMNS: readonly DataColumn[] = [
  { key: "site", label: "Site" },
  { key: "commodities", label: "Commodities" },
  { key: "status", label: "Status" },
  { key: "distance", label: "", numeric: true },
  { key: "named", label: "Named by a material" }
];

function depositColumns(mix: EntryMix): DataColumn[] {
  return DEPOSIT_COLUMNS.map((column) => (column.key === "distance" ? { ...column, label: TABLE_WORDS[mix].nearest } : column));
}

function placeRows(entries: readonly GroundEntry[]): DataRow[] {
  return entries.map((place) => ({
    key: place.key,
    cells: {
      place: place.name,
      names: place.middle ? townNames(place.places).join(", ") : "",
      elevation: elevationText(place.ground.elevation),
      river: place.ground.river ? formatNumber(place.ground.river.distanceKm) : "",
      lake: place.ground.lake ? formatNumber(place.ground.lake.distanceKm) : "",
      deposits: formatNumber(place.ground.depositClasses.reduce((sum, tally) => sum + tally.count, 0), 0)
    }
  }));
}

function depositRows(ground: CraftGround): DataRow[] {
  return ground.deposits.map((deposit) => ({
    key: String(deposit.depId),
    cells: {
      site: deposit.name || `MRDS ${deposit.depId}`,
      commodities: deposit.commodities.split(",").map((name) => commodityWord(name.trim())).join(", "),
      status: deposit.status,
      distance: formatNumber(deposit.nearestKm),
      named: deposit.matched ? "Yes" : "No"
    }
  }));
}

export function groundValueCount(ground: CraftGround, entries: readonly GroundEntry[]): number {
  return entries.length + ground.deposits.length;
}

export function GroundTables({ ground, entries }: { ground: CraftGround; entries: readonly GroundEntry[] }) {
  const mix = entryMix(entries);
  const words = TABLE_WORDS[mix];
  return (
    <div className="grid gap-6" data-testid="ground-tables">
      <DataTable caption={`${words.ground}, measured from ${LAYER_SHORT.ETOPO1}, Natural Earth and ${LAYER_SHORT.USGS_MRDS}`} columns={placeColumns(mix)} rows={placeRows(entries)} />
      {ground.deposits.length ? <DataTable caption={`Mineral deposits within ${ground.radiusKm} km of ${words.near}`} columns={depositColumns(mix)} rows={depositRows(ground)} /> : null}
    </div>
  );
}
