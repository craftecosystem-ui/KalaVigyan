import { useMemo } from "react";

import { CollectionShelf, shelfNames } from "@/components/crafts/CollectionShelf";
import type { AtlasShelf } from "@/lib/atlasCollection";
import type { NamedCraft } from "@/lib/atlasNames";

export function HandmadeCollection({ shelf, names }: { shelf: AtlasShelf; names: readonly NamedCraft[] }) {
  const named = useMemo(() => shelfNames(names), [names]);
  return (
    <div className="mt-10" data-testid="handmade-collection">
      <CollectionShelf shelf={shelf} level={2} names={named} priority />
    </div>
  );
}
