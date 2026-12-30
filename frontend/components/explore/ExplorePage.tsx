import { CitedReading, ListedSources } from "@/components/answer/CitedReading";
import { DoorPicture } from "@/components/explore/DoorPicture";
import { ApproachLink } from "@/components/ui/ApproachLink";
import { buttonLook } from "@/components/ui/button";
import { SiteLink } from "@/components/ui/SiteLink";
import { listedSourceNumbers } from "@/lib/citations";
import type { DoorCover, DoorView, ExploreView } from "@/lib/exploreView";
import { cn } from "@/lib/utils";

type Side = "start" | "end";
type Columns = Record<Side, { picture: string; words: string }>;

const EVEN: Columns = {
  start: { picture: "lg:col-start-1 lg:col-span-7", words: "lg:col-start-8 lg:col-span-5" },
  end: { picture: "lg:col-start-6 lg:col-span-7", words: "lg:col-start-1 lg:col-span-5" }
};
const NARROW: Columns = {
  start: { picture: "lg:col-start-1 lg:col-span-5", words: "lg:col-start-6 lg:col-span-7" },
  end: { picture: "lg:col-start-8 lg:col-span-5", words: "lg:col-start-1 lg:col-span-7" }
};
const WIDE: Columns = {
  start: { picture: "lg:col-start-1 lg:col-span-8", words: "lg:col-start-9 lg:col-span-4" },
  end: { picture: "lg:col-start-5 lg:col-span-8", words: "lg:col-start-1 lg:col-span-4" }
};
const COLUMNS: Readonly<Record<DoorCover["kind"], Columns>> = { making: NARROW, science: WIDE, trail: EVEN, sound: WIDE, still: NARROW };

function Door({ view, lead = false, side = "start", kicker }: { view: DoorView; lead?: boolean; side?: Side; kicker: string }) {
  const { door, cover } = view;
  const columns = (lead ? EVEN : COLUMNS[cover.kind])[side];
  const wordsFirst = cover.kind === "science" || cover.kind === "still";
  const picture = (
    <div className={cn("min-w-0 lg:row-span-2 lg:row-start-1", columns.picture)}>
      <DoorPicture view={view} priority={lead} />
    </div>
  );
  const words = (
    <div className={cn("grid min-w-0 content-start justify-items-start gap-3 lg:row-start-2", columns.words)}>
      <p className="max-w-[44ch] font-reading text-body text-ink-2">{door.line}</p>
      <SiteLink href={door.href} {...buttonLook({ variant: lead ? "primary" : "quiet", className: "max-sm:w-full" })} data-testid="door-link">
        {door.action}
      </SiteLink>
    </div>
  );
  return (
    <section
      aria-labelledby={`door-${door.key}`}
      className={cn("kv-door grid min-w-0 gap-4 break-inside-avoid lg:grid-cols-12 lg:gap-x-10", lead ? null : "border-t border-ink-1 pt-6 lg:pt-10")}
      data-testid="explore-door"
      data-door={door.key}
      data-lead={lead ? "" : undefined}
    >
      <div className={cn("grid min-w-0 gap-1 lg:row-start-1 lg:gap-3 lg:self-end", columns.words)}>
        <p className="kicker">{kicker}</p>
        <h2 id={`door-${door.key}`} className={cn("font-headline text-ink-1", lead ? "text-h2 lg:text-h1" : "text-h2")}>
          {door.title}
        </h2>
      </div>
      {wordsFirst ? words : picture}
      {wordsFirst ? picture : words}
    </section>
  );
}

export function ExplorePage({ view }: { view: ExploreView }) {
  const { lead, rest, sources, today } = view;
  return (
    <div className="grid min-w-0 gap-10 pb-section lg:gap-16" data-testid="explore">
      <div className="grid min-w-0 gap-4 lg:gap-6">
        <h1 className="font-headline text-h2 text-ink-1">Explore</h1>
        {lead ? null : (
          <p className="font-ui text-ui">
            <ApproachLink href="/crafts" className="kv-link pointer-coarse:min-h-11">
              Browse every craft
            </ApproachLink>
          </p>
        )}
        <CitedReading sources={sources} numbers={listedSourceNumbers(sources)}>
          <div className="grid min-w-0 gap-12 lg:gap-16">
            {lead ? <Door view={lead} lead kicker={today ? `Today’s way in · ${lead.door.opens}` : lead.door.opens} /> : null}
            {rest.map((door, index) => (
              <Door key={door.door.key} view={door} side={index % 2 === 0 ? "end" : "start"} kicker={door.door.opens} />
            ))}
            <ListedSources sources={sources} idPrefix="explore-source" />
          </div>
        </CitedReading>
      </div>
    </div>
  );
}
