import type { Page } from "@playwright/test";

export const ADDED_DRAWINGS = "#kv-main [data-drawing]";
export const PLATE_BESIDE_WORDS = String.raw`\.sec-head.*\.margin-plate`;

export type SetAside = { drawings: string[]; layoutRules: number };

export async function setAdditionsAside(page: Page): Promise<SetAside> {
  return page.evaluate(
    ({ added, beside }) => {
      const chosen = new RegExp(beside);
      const without = (holder: CSSStyleSheet | CSSGroupingRule): number => {
        let gone = 0;
        for (let at = holder.cssRules.length - 1; at >= 0; at -= 1) {
          const rule = holder.cssRules[at];
          if (rule instanceof CSSStyleRule && chosen.test(rule.selectorText)) {
            holder.deleteRule(at);
            gone += 1;
          } else if (rule instanceof CSSGroupingRule) gone += without(rule);
          else if (rule instanceof CSSImportRule && rule.styleSheet) gone += without(rule.styleSheet);
        }
        return gone;
      };
      const drawings = [...document.querySelectorAll<HTMLElement>(added)];
      const names = drawings.map((drawing) => [drawing.dataset.drawing ?? "", ...[...drawing.classList].filter((name) => name.startsWith("kvm-"))].join(" "));
      for (const drawing of drawings) drawing.remove();
      return { drawings: names, layoutRules: [...document.styleSheets].reduce((sum, sheet) => sum + without(sheet), 0) };
    },
    { added: ADDED_DRAWINGS, beside: PLATE_BESIDE_WORDS }
  );
}
