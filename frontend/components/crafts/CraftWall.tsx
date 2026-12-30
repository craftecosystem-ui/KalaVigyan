import { CollectionPlate } from "@/components/crafts/CollectionPlate";
import type { ShelfNames } from "@/components/crafts/CollectionShelf";
import { PhotoCard } from "@/components/crafts/PhotoCard";
import type { AtlasPlate } from "@/lib/atlasCollection";

export function CraftWall({ id, plates, names, priority = 0 }: { id?: string; plates: readonly AtlasPlate[]; names?: ShelfNames; priority?: number }) {
  return (
    <div className="kv-wall-room">
      <ul id={id} className="kv-wall grid grid-cols-2 gap-3 md:gap-3.5 lg:grid-cols-4 lg:gap-4" data-testid="craft-wall">
        {plates.map((plate, at) => (
          <li key={plate.craft.id} className="min-w-0">
            {plate.picture ? (
              <PhotoCard plate={plate} picture={plate.picture} size="wall" priority={at < priority} className="h-full" />
            ) : (
              <CollectionPlate plate={plate} nativeName={names?.get(plate.craft.slug) ?? null} className="h-full" />
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
