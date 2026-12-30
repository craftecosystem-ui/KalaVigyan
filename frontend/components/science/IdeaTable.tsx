import { ExplainerSentence } from "@/components/answer/ExplainerSentence";
import { SiteLink } from "@/components/ui/SiteLink";
import { craftHref } from "@/lib/craftLinks";
import { COMPARED_MAX, ROW_PHRASES, ideaRows, phoneCrafts, type IdeaCraftView } from "@/lib/scienceView";
import { cn } from "@/lib/utils";

type TableProps = { title: string; crafts: readonly IdeaCraftView[]; all: readonly IdeaCraftView[]; chosen: readonly string[] };

export function IdeaTable({ title, crafts, all, chosen }: TableProps) {
  const phone = phoneCrafts(crafts, chosen);
  const column = (slug: string) => cn("sm:w-56", phone.has(slug) ? null : "hidden sm:table-cell print:table-cell");
  return (
    <div className="min-w-0 overflow-x-auto print:overflow-visible" role="region" aria-label="Crafts side by side" tabIndex={0} data-testid="science-table">
      <table className="w-full table-fixed border-collapse sm:w-auto sm:min-w-full print:w-full">
        <caption className="sr-only">{title}, craft by craft</caption>
        <thead>
          <tr>
            {crafts.map((craft) => (
              <th key={craft.slug} scope="col" className={cn("border-t border-ink-1 pt-3 pe-4 pb-2 text-start align-bottom font-normal", column(craft.slug))}>
                <SiteLink href={craftHref(craft)} className="block font-reading text-h3 text-ink-1 hover:text-indigo hover:underline hover:underline-offset-3">
                  {craft.name}
                </SiteLink>
              </th>
            ))}
          </tr>
        </thead>
        {ideaRows(all).map((row) => (
          <tbody key={row} data-row={row} className={crafts.some((craft) => phone.has(craft.slug) && craft.cells[row]) ? undefined : "hidden sm:table-row-group print:table-row-group"}>
            <tr>
              <th scope="rowgroup" colSpan={Math.min(crafts.length, COMPARED_MAX)} className="border-t border-rule pt-4 pb-1.5 text-start font-ui text-label font-semibold text-ink-2 sm:hidden print:hidden">
                {ROW_PHRASES[row]}
              </th>
              <th scope="rowgroup" colSpan={crafts.length} className="hidden border-t border-rule pt-4 pb-1.5 text-start sm:table-cell print:table-cell">
                <span className="sticky start-0 inline-block font-ui text-label font-semibold text-ink-2">{ROW_PHRASES[row]}</span>
              </th>
            </tr>
            <tr>
              {crafts.map((craft) => (
                <td key={craft.slug} className={cn("pe-4 pb-5 align-top font-reading text-body-sm break-words text-ink-1", column(craft.slug))}>
                  {craft.cells[row]?.map((sentence) => (
                    <p key={sentence.id}>
                      <ExplainerSentence sentence={sentence} />
                    </p>
                  ))}
                </td>
              ))}
            </tr>
          </tbody>
        ))}
      </table>
    </div>
  );
}
