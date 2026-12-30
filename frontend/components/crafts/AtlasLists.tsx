import { useMemo, type ReactNode } from "react";

import { SiteLink } from "@/components/ui/SiteLink";
import { TextLink } from "@/components/ui/TextLink";
import { craftHref, readerCrafts } from "@/lib/atlasCollection";
import { cardPicture } from "@/lib/cardPicture";
import type { CraftCatalogue } from "@/lib/craftCatalogueContract";

const COLUMNS = "kv-credit-columns mt-3 gap-x-10 sm:columns-2 lg:columns-3";
const ROW = "break-inside-avoid border-b border-rule py-2 font-ui text-ui font-normal text-ink-2 pointer-coarse:py-3";

function Folded({ title, testId, children }: { title: string; testId: string; children: ReactNode }) {
  return (
    <details className="border-b border-rule py-1" data-testid={testId}>
      <summary className="kv-link inline-flex min-h-target cursor-pointer items-center font-ui text-ui">{title}</summary>
      {children}
    </details>
  );
}

export function AtlasLists({ catalogue }: { catalogue: CraftCatalogue }) {
  const crafts = useMemo(() => [...readerCrafts(catalogue)].sort((a, b) => a.displayName.localeCompare(b.displayName, "en")), [catalogue]);
  const pictured = useMemo(() => crafts.flatMap((craft) => (cardPicture(craft) ? [{ craft, picture: cardPicture(craft)! }] : [])), [crafts]);
  return (
    <div className="mt-14 border-t border-ink-1 pt-3">
      <Folded title={`All ${crafts.length.toLocaleString("en-IN")} crafts by name`} testId="atlas-all-crafts">
        <ul className={COLUMNS}>
          {crafts.map((craft) => (
            <li key={craft.id} className={ROW}>
              <SiteLink href={craftHref(craft)} className="hover:text-indigo hover:underline hover:underline-offset-3">
                {craft.displayName}
              </SiteLink>
            </li>
          ))}
        </ul>
      </Folded>
      {pictured.length ? (
        <Folded title="Where the photographs come from" testId="atlas-picture-sources">
          <ul className={COLUMNS}>
            {pictured.map(({ craft, picture }) => (
              <li key={craft.id} className={ROW}>
                <TextLink href={picture.pageUrl} external>
                  {craft.displayName}
                </TextLink>
                <span className="block text-caption text-ink-3 [overflow-wrap:anywhere]">{picture.credit}</span>
                {picture.licenceUrl ? (
                  <TextLink href={picture.licenceUrl} external>
                    {`Licence of the photograph of ${craft.displayName}`}
                  </TextLink>
                ) : null}
              </li>
            ))}
          </ul>
        </Folded>
      ) : null}
    </div>
  );
}
