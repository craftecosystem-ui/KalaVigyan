"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";

import { AtlasCollection } from "@/components/crafts/AtlasCollection";
import { AtlasIndex } from "@/components/crafts/AtlasIndex";
import { AtlasLists } from "@/components/crafts/AtlasLists";
import { AtlasResults, AtlasSearchBox } from "@/components/crafts/AtlasSearch";
import { useUrlSearch } from "@/components/hooks/useUrlSearch";
import { MapRetry } from "@/components/map/MapRetry";
import { Skeleton } from "@/components/ui/Skeleton";
import { atlasDek, stateCounts } from "@/lib/atlasIndex";
import type { NamedCraft } from "@/lib/atlasNames";
import { useCraftCatalogue } from "@/lib/craftCatalogue";
import type { CraftCatalogue } from "@/lib/craftCatalogueContract";
import { atlasAddress, CLASS_PARAM, QUERY_PARAM, shownClasses, type CraftClass } from "@/lib/craftClasses";

export const ATLAS_HEADING = "The atlas";
const WRITE_DELAY_MS = 300;

export function CraftAtlasHeader({ dek, search }: { dek?: string | null; search?: ReactNode }) {
  return (
    <header className="grid grid-cols-1 gap-6 pt-8 pb-7 md:pt-6 lg:grid-cols-[minmax(0,6fr)_minmax(0,6fr)] lg:items-end lg:gap-16">
      <div className="min-w-0">
        <h1 className="font-headline text-h1 text-ink-1">{ATLAS_HEADING}</h1>
        {dek ? <p className="mt-[18px] max-w-[44ch] font-reading text-body text-ink-2">{dek}</p> : null}
      </div>
      {search}
    </header>
  );
}

type AtlasUrl = { query: string; setQuery: (next: string) => void; classes: readonly CraftClass[]; setClasses: (next: readonly string[]) => void; reader: ReactNode };

function useAtlasUrl(): AtlasUrl {
  const { params, known, reader } = useUrlSearch();
  const router = useRouter();
  const pathname = usePathname();
  const fromUrl = params.get(QUERY_PARAM) ?? "";
  const shown = params.get(CLASS_PARAM);
  const [query, setQuery] = useState("");
  const written = useRef<string | null>(null);

  useEffect(() => {
    if (!known || fromUrl === written.current) return;
    written.current = fromUrl;
    setQuery(fromUrl);
  }, [fromUrl, known]);

  useEffect(() => {
    const next = query.trim();
    if (written.current === null || next === written.current) return;
    const timer = setTimeout(() => {
      written.current = next;
      router.replace(atlasAddress(pathname, window.location.search, { query: next }), { scroll: false });
    }, WRITE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [pathname, query, router]);

  const classes = useMemo(() => shownClasses(shown), [shown]);
  const setClasses = useCallback((next: readonly string[]) => window.history.pushState(null, "", atlasAddress(pathname, window.location.search, { classes: next })), [pathname]);
  return { query, setQuery, classes, setClasses, reader };
}

function AtlasBody({ catalogue, names, url }: { catalogue: CraftCatalogue; names: readonly NamedCraft[]; url: AtlasUrl }) {
  const counts = useMemo(() => stateCounts(catalogue), [catalogue]);
  return (
    <>
      <AtlasResults catalogue={catalogue} query={url.query} onQuery={url.setQuery} />
      <AtlasCollection catalogue={catalogue} names={names} classes={url.classes} onClasses={url.setClasses} />
      <AtlasIndex catalogue={catalogue} counts={counts} />
      <AtlasLists catalogue={catalogue} />
    </>
  );
}

export function CraftAtlas({ initial, names }: { initial: CraftCatalogue | null; names: readonly NamedCraft[] }) {
  const { catalogue: loaded, error, reload } = useCraftCatalogue();
  const catalogue = loaded ?? initial;
  const url = useAtlasUrl();
  const search = <AtlasSearchBox catalogue={catalogue} query={url.query} onQuery={url.setQuery} />;
  return (
    <div className="pb-section" data-testid="craft-atlas">
      {url.reader}
      <CraftAtlasHeader dek={catalogue ? atlasDek(catalogue) : null} search={search} />
      {catalogue ? (
        <AtlasBody catalogue={catalogue} names={names} url={url} />
      ) : error ? (
        <MapRetry message={`${error} Try again in a moment.`} onRetry={reload} />
      ) : (
        <Skeleton shape="plateGrid" label="Opening the collection" />
      )}
    </div>
  );
}
