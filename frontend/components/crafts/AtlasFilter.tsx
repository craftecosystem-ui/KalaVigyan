"use client";

import { useMemo } from "react";

import { MultiSelectDropdown } from "@/components/ui/Dropdown";
import { TextLink } from "@/components/ui/TextLink";
import { classLabel, CRAFT_CLASSES, FIRST_CLASSES, shownLine, type ClassCounts, type CraftClass } from "@/lib/craftClasses";

export const FILTER_LABEL = "Crafts to show";
export const SHOW_ALL = "Show all";
export const SHOW_FIRST = "Show handmade monographs only";

export function AtlasFilter({ classes, counts, onClasses }: { classes: readonly CraftClass[]; counts: ClassCounts; onClasses: (next: readonly string[]) => void }) {
  const all = classes.length === CRAFT_CLASSES.length;
  const options = useMemo(
    () => CRAFT_CLASSES.map((one) => ({ value: one, label: classLabel(one, counts), disabled: classes.length === 1 && classes[0] === one && FIRST_CLASSES.includes(one) })),
    [classes, counts]
  );
  return (
    <div className="mb-10 grid gap-x-8 gap-y-3 border-b border-rule pb-6 md:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] md:items-start" data-testid="atlas-filter">
      <div className="min-w-0">
        <p className="mb-1.5 font-ui text-label text-ink-2" aria-hidden>
          {FILTER_LABEL}
        </p>
        <MultiSelectDropdown values={[...classes]} onChange={onClasses} options={options} ariaLabel={FILTER_LABEL} searchable={false} bulk={false} confirmOnSelect={false} />
      </div>
      <p className="flex flex-wrap items-center gap-x-4 gap-y-1 font-ui text-ui font-normal text-ink-2 md:min-h-target md:pt-6">
        <span role="status" data-testid="atlas-shown">
          {shownLine(classes, counts)}
        </span>
        <TextLink onClick={() => onClasses(all ? FIRST_CLASSES : CRAFT_CLASSES)} standalone>
          {all ? SHOW_FIRST : SHOW_ALL}
        </TextLink>
      </p>
    </div>
  );
}
