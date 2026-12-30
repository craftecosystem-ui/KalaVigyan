"use client";

import { useMemo, useState } from "react";

import { AtlasFilter } from "@/components/crafts/AtlasFilter";
import { CollectionShelf, shelfNames, type ShelfNames } from "@/components/crafts/CollectionShelf";
import { CraftWall } from "@/components/crafts/CraftWall";
import { NamesWall } from "@/components/crafts/NamesWall";
import { SegmentedChoice } from "@/components/ui/SegmentedChoice";
import { classPlates, classShelves } from "@/lib/atlasCollection";
import { readerCrafts } from "@/lib/craftLinks";
import { offersNamesWall, type NamedCraft } from "@/lib/atlasNames";
import { CLASS_DEKS, CLASS_NAMES, classCounts, craftClass, type CraftClass } from "@/lib/craftClasses";
import type { CraftCatalogue } from "@/lib/craftCatalogueContract";

export const COLLECTION_DEK =
  "Each craft is shown by a photograph where a source licenses one, and otherwise by a plate on the ground of its material, with its name in its own script where a source records one.";

const FIRST_ROW = 4;
const VIEWS = [
  { value: "plates", label: "Plates" },
  { value: "names", label: "Names" }
];

function ClassHead({ one, count }: { one: CraftClass; count: number }) {
  return (
    <div className="mb-4 flex flex-wrap items-baseline gap-x-[18px] gap-y-1.5 border-b border-ink-1 pb-3.5">
      <h3 className="flex items-baseline gap-3 font-reading text-h3 text-ink-1">
        {CLASS_NAMES[one].many}
        <b className="font-ui text-ui-lg font-medium text-ink-3 [font-variant-numeric:tabular-nums]">{count.toLocaleString("en-IN")}</b>
      </h3>
      <p className="min-w-0 flex-[1_1_320px] font-ui text-label font-normal text-ink-3">{CLASS_DEKS[one]}</p>
    </div>
  );
}

function ClassPlates({ catalogue, one, names, first }: { catalogue: CraftCatalogue; one: CraftClass; names: ShelfNames; first: boolean }) {
  const plates = useMemo(() => classPlates(catalogue, one), [catalogue, one]);
  return <CraftWall plates={plates} names={names} priority={first ? FIRST_ROW : 0} />;
}

function ClassShelves({ catalogue, one, names }: { catalogue: CraftCatalogue; one: CraftClass; names: ShelfNames }) {
  const shelves = useMemo(() => classShelves(catalogue, one), [catalogue, one]);
  return (
    <div className="grid gap-14">
      {shelves.map((shelf) => (
        <CollectionShelf key={shelf.id} shelf={shelf} level={4} all={{ expand: shelf.more }} names={names} />
      ))}
    </div>
  );
}

function ClassNames({ names }: { names: readonly NamedCraft[] }) {
  if (names.length) return <NamesWall names={names} />;
  return <p className="font-ui text-ui font-normal text-ink-2">Show all crafts to read the names their sources record in their own scripts.</p>;
}

export function AtlasCollection({ catalogue, names, classes, onClasses }: { catalogue: CraftCatalogue; names: readonly NamedCraft[]; classes: readonly CraftClass[]; onClasses: (next: readonly string[]) => void }) {
  const [view, setView] = useState("plates");
  const crafts = useMemo(() => readerCrafts(catalogue), [catalogue]);
  const counts = useMemo(() => classCounts(crafts), [crafts]);
  const named = useMemo(() => shelfNames(names), [names]);
  const offered = offersNamesWall(names);
  const shownNames = useMemo(() => {
    const shown = new Set(crafts.filter((craft) => classes.includes(craftClass(craft))).map((craft) => craft.slug));
    return names.filter((entry) => shown.has(entry.slug));
  }, [classes, crafts, names]);
  const drawn = classes.filter((one) => counts[one] > 0);
  return (
    <section className="mt-8 border-t border-ink-1 pt-[22px]" aria-labelledby="atlas-collection" data-testid="atlas-collection">
      <div className="mb-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:gap-16">
        <div className="min-w-0">
          <h2 id="atlas-collection" className="font-headline text-h2 text-ink-1">
            The collection
          </h2>
          <p className="kv-line mt-3 max-w-[58ch] font-reading text-body-sm text-ink-2">{COLLECTION_DEK}</p>
        </div>
        {offered ? (
          <div className="grid justify-items-start gap-1.5">
            <span className="font-ui text-label text-ink-3">Show</span>
            <SegmentedChoice label="Show the collection as" value={view} options={VIEWS} onChange={setView} />
          </div>
        ) : null}
      </div>
      <AtlasFilter classes={classes} counts={counts} onClasses={onClasses} />
      {offered && view === "names" ? (
        <ClassNames names={shownNames} />
      ) : (
        <div className="grid gap-16">
          {drawn.map((one, at) => (
            <section key={one} aria-label={CLASS_NAMES[one].many} data-testid="craft-class" data-class={one}>
              <ClassHead one={one} count={counts[one]} />
              {one === "open" ? <ClassShelves catalogue={catalogue} one={one} names={named} /> : <ClassPlates catalogue={catalogue} one={one} names={named} first={at === 0} />}
            </section>
          ))}
        </div>
      )}
      <p className="mt-7 font-ui text-caption text-ink-3">
        {names.length ? "Names in their own scripts come from the sources of each craft’s monograph. " : null}Photographs carry their credit on the plate.
      </p>
    </section>
  );
}
