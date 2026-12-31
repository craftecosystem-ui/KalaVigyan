"use client";

import { useId, useMemo, useState, type ReactNode } from "react";

import { BeyondInset } from "@/components/map/place-context/GroundBeyond";
import { GroundCredits, GroundTables, groundValueCount, PlaceSource } from "@/components/map/place-context/GroundCredits";
import { GroundFacts, type NotesFor } from "@/components/map/place-context/GroundFacts";
import { GroundLegend } from "@/components/map/place-context/GroundLegend";
import { GroundMap, type MapPin } from "@/components/map/place-context/GroundMap";
import type { IndiaPlace } from "@/components/map/place-context/useIndiaZoom";
import { useGroundRivers } from "@/components/map/place-context/useGroundRivers";
import { TextLink } from "@/components/ui/TextLink";
import type { CraftGround, DistrictOutline, GroundNote, GroundPin } from "@/lib/placeGround";
import { entriesText, entryMix, entrySpot, groundDek, groundEntries, groundTitle, listText, outlineRings, placedGroups, reachText, type GroundEntry, type PlaceRecord } from "@/lib/placeGroundEntries";
import { materialSentence, notesFor, placeLine } from "@/lib/placeGroundView";

export const ENTRIES_SHOWN = 4;
export const PLACED_LABEL = "Where the craft is practised";
export const DISTRICT_LABEL = "A district where the craft is practised";
export const MAP_KICKER = "Map";

export type RenderUnit = (ref: string) => ReactNode;
export type GroundFigureProps = { ground: CraftGround; notes?: readonly GroundNote[]; outlines?: readonly DistrictOutline[]; renderUnit?: RenderUnit };

const NO_PINS: readonly GroundPin[] = [];
const NO_OUTLINES: readonly DistrictOutline[] = [];
const NUMBER_BADGE = "inline-grid h-6 w-6 shrink-0 place-items-center rounded-full bg-sunk font-ui text-label text-ink-1 [font-variant-numeric:lining-nums_tabular-nums]";

export function mapPins(entries: readonly GroundEntry[], outlines: readonly DistrictOutline[] = NO_OUTLINES): MapPin[] {
  return entries.map((entry, at) => ({
    key: entry.key,
    label: entries.length === 1 ? entry.name : String(at + 1),
    longitude: entry.longitude,
    latitude: entry.latitude,
    ...(entry.middle ? { district: { rings: outlineRings(entry, outlines) } } : {})
  }));
}

export function indiaPlaces(entries: readonly GroundEntry[]): IndiaPlace[] {
  return entries.map((entry) => ({ name: entry.name, at: [entry.longitude, entry.latitude], state: entry.state ?? "", ...(entry.middle ? { district: true } : {}) }));
}

function notesWriter(notes: readonly GroundNote[], renderUnit: RenderUnit | undefined): NotesFor | undefined {
  if (!renderUnit || !notes.length) return undefined;
  return (reading) => {
    const units = notesFor(notes, reading);
    return units.length ? units.map((unit) => <span key={unit}>{renderUnit(unit)} </span>) : null;
  };
}

function Materials({ entry, radiusKm }: { entry: GroundEntry; radiusKm: number }) {
  if (!entry.materials.length) return null;
  return (
    <ul className="grid gap-2.5 border-t border-rule pt-3" data-testid="ground-materials">
      {entry.materials.map((match) => (
        <li key={match.material} className="grid gap-0.5">
          <span className="font-ui text-label text-ink-3">{match.material}</span>
          <span className="font-reading text-body-sm text-ink-1">{materialSentence(match, radiusKm, entrySpot(entry))}</span>
        </li>
      ))}
    </ul>
  );
}

function SourceOf({ ground, id }: { ground: CraftGround; id: string }) {
  const source = ground.sources.find((found) => found.id === id);
  return source ? <PlaceSource source={source} /> : null;
}

function PlacedBy({ ground, records }: { ground: CraftGround; records: readonly PlaceRecord[] }) {
  return records.map((record) => (
    <span key={`${record.sourceId}|${record.roles}`} className="grid gap-0.5">
      {record.roles ? <span className="font-ui text-label text-ink-2">{record.roles}</span> : null}
      <SourceOf ground={ground} id={record.sourceId} />
    </span>
  ));
}

function DistrictPlaces({ ground, entry }: { ground: CraftGround; entry: GroundEntry }) {
  return (
    <ul className="mt-1 grid gap-2" aria-label={`Places in ${entry.name}`} data-testid="ground-district-places">
      {placedGroups(entry.places).map((group) => (
        <li key={group.key} className="grid gap-0.5">
          <span className="font-reading text-body-sm text-ink-1">{listText(group.names)}</span>
          <PlacedBy ground={ground} records={group.records} />
        </li>
      ))}
    </ul>
  );
}

type CardProps = { ground: CraftGround; entry: GroundEntry; number: number | null; shown: boolean; notes?: NotesFor };

function EntryCard({ ground, entry, number, shown, notes }: CardProps) {
  const [place] = entry.places;
  return (
    <article className={shown ? "grid min-w-0 gap-3" : "hidden min-w-0 gap-3 print:grid"} data-testid="ground-place" data-precision={place.precision}>
      <header className="grid gap-1">
        <p className="flex items-center gap-2 font-ui text-h4 text-ink-1">
          {number !== null ? <span className={NUMBER_BADGE}>{number}</span> : null}
          <span className="min-w-0 break-words">{entry.name}</span>
        </p>
        {entry.middle ? (
          <>
            {entry.state ? <p className="font-ui text-label text-ink-2">{entry.state}</p> : null}
            <DistrictPlaces ground={ground} entry={entry} />
          </>
        ) : (
          entry.places.map((held) => (
            <span key={held.key} className="grid gap-1">
              <span className="font-ui text-label text-ink-2">{placeLine(held)}</span>
              <SourceOf ground={ground} id={held.sourceId} />
            </span>
          ))
        )}
      </header>
      <GroundFacts at={entry.ground} radiusKm={ground.radiusKm} layers={ground.layers} datasets={ground.datasets} classes={ground.classes} notes={notes} middle={entry.middle} />
      <Materials entry={entry} radiusKm={ground.radiusKm} />
    </article>
  );
}

function Entries({ ground, entries, notes }: { ground: CraftGround; entries: readonly GroundEntry[]; notes?: NotesFor }) {
  const [open, setOpen] = useState(false);
  const listId = useId();
  const many = entries.length > 1;
  return (
    <div className="grid min-w-0 content-start gap-8">
      {ground.soilMaterials.length ? (
        <p className="grid gap-0.5 border-t border-ink-1 pt-3" data-testid="ground-earths">
          <span className="font-ui text-label text-ink-3">Clays and earths the craft works</span>
          <span className="font-reading text-body-sm text-ink-1">{listText(ground.soilMaterials)}</span>
        </p>
      ) : null}
      <div id={listId} className="kv-ground-places grid gap-8">
        {entries.map((entry, at) => (
          <EntryCard key={entry.key} ground={ground} entry={entry} number={many ? at + 1 : null} shown={open || at < ENTRIES_SHOWN} notes={at === 0 ? notes : undefined} />
        ))}
      </div>
      {entries.length > ENTRIES_SHOWN ? (
        <p className="print:hidden">
          <TextLink onClick={() => setOpen((value) => !value)} expanded={open} controls={listId} standalone>
            {open ? `Show the first ${entriesText(entries, ENTRIES_SHOWN)}` : `Show all ${entriesText(entries)}`}
          </TextLink>
        </p>
      ) : null}
    </div>
  );
}

export function GroundFigure({ ground, notes = [], outlines = NO_OUTLINES, renderUnit }: GroundFigureProps) {
  const entries = useMemo(() => groundEntries(ground.places), [ground.places]);
  const pins = useMemo(() => mapPins(entries, outlines), [entries, outlines]);
  const places = useMemo(() => indiaPlaces(entries), [entries]);
  const mix = entryMix(entries);
  const title = groundTitle(ground.places, entries);
  const dek = groundDek(ground.radiusKm, entries);
  const values = groundValueCount(ground, entries);
  const abroad = ground.abroad ?? NO_PINS;
  const beyond = ground.beyond ?? NO_PINS;
  const rivers = useGroundRivers(ground.rivers, ground.frame);
  return (
    <figure className="kv-figure kv-ground" data-testid="why-here" data-places={ground.places.length}>
      <figcaption className="grid gap-1.5">
        <p className="kv-fig-no">{MAP_KICKER}</p>
        <p className="max-w-measure font-reading text-h3 text-ink-1">{title}</p>
        <p className="max-w-measure font-ui text-ui font-normal text-ink-2">{dek}</p>
      </figcaption>
      <div className="kv-ground-body mt-5 grid gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start lg:gap-12">
        <div className="grid min-w-0 gap-4">
          <GroundMap frame={ground.frame} pins={pins} deposits={ground.deposits} radiusKm={ground.radiusKm} title={title} description={dek} marks={{ abroad, rivers }} places={places} />
          <GroundLegend frame={ground.frame} deposits={ground.deposits} classes={ground.classes} reach={reachText(ground.radiusKm, entries)} placed={mix === "districts" ? null : PLACED_LABEL} district={mix === "places" ? null : DISTRICT_LABEL} named={{ abroad: abroad.length > 0, rivers: rivers.length > 0 }} />
          {beyond.length > 0 ? <BeyondInset pins={beyond} home={entries} /> : null}
        </div>
        <Entries ground={ground} entries={entries} notes={notesWriter(notes, renderUnit)} />
      </div>
      <GroundCredits layers={ground.layers} datasets={ground.datasets} sources={ground.sources} marks={{ abroad: [...abroad, ...beyond], rivers: rivers.map((drawn) => drawn.river) }} />
      <details className="mt-2 min-w-0">
        <summary className="kv-link inline-flex min-h-target cursor-pointer items-center font-ui text-ui">{values === 1 ? "The values in a table" : `All ${values} values`}</summary>
        <div className="overflow-x-auto pt-2">
          <GroundTables ground={ground} entries={entries} />
        </div>
      </details>
    </figure>
  );
}
