import { PlatePicture } from "@/components/editorial/Plate";
import { PlateTags } from "@/components/crafts/CollectionPlate";
import { ApproachLink } from "@/components/ui/ApproachLink";
import type { AtlasPlate } from "@/lib/atlasCollection";
import type { CardPicture } from "@/lib/cardPicture";
import { pictureSources } from "@/lib/pictureSources";
import { cn } from "@/lib/utils";

export type PhotoCardSize = "lead" | "bigLead" | "wall" | "plate";

const PICTURE_SHAPE: Record<PhotoCardSize, string> = {
  lead: "md:aspect-[2/1]",
  bigLead: "md:aspect-auto md:min-h-0 md:flex-1 md:[&_img]:absolute md:[&_img]:inset-0",
  wall: "",
  plate: ""
};

export function PhotoCard({ plate, picture, size, priority = false, className }: { plate: AtlasPlate; picture: CardPicture; size: PhotoCardSize; priority?: boolean; className?: string }) {
  const small = size === "plate";
  return (
    <ApproachLink href={plate.href} className={cn("group flex min-w-0 flex-col overflow-hidden rounded-plate border border-rule bg-raised text-ink-1", className)} data-testid="photo-card">
      <PlatePicture
        alt={picture.alt}
        sources={pictureSources(picture.src, small ? "plate" : "lead", picture.width ?? undefined)}
        position={picture.focus ?? undefined}
        priority={priority}
        className={cn("aspect-[4/3] w-full rounded-none", PICTURE_SHAPE[size])}
      />
      <span className="grid gap-[3px] px-3 pt-2.5 pb-[11px]">
        {plate.kicker ? <span className="kicker">{plate.kicker}</span> : null}
        <span className={cn("font-reading group-hover:text-indigo group-hover:underline group-hover:decoration-1 group-hover:underline-offset-3", small ? "text-figcaption font-medium" : "text-h3")}>{plate.craft.displayName}</span>
        <span className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 font-ui text-caption text-ink-3">
          <span>{plate.state}</span>
          <PlateTags plate={plate} />
        </span>
        {picture.note ? <span className="font-ui text-caption text-ink-2">{picture.note}</span> : null}
        <span className="font-ui text-caption text-ink-3 [overflow-wrap:anywhere]">{picture.credit}</span>
      </span>
    </ApproachLink>
  );
}
