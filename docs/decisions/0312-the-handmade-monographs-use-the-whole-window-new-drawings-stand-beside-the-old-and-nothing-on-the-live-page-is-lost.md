# 0312. The handmade monographs use the whole window, new drawings stand beside the old, and nothing on the live page is lost

The handmade monographs keep their type, titles, colours, order and words. From 1536 px their layout fills
the window, and a new drawing may stand at the page's width or from edge to edge. A new drawing is always
an addition, also where an old figure shows the same thing.

Date: 2026-12-30. Status: accepted (the owner, 2026-12-30: new drawings go into the existing monographs
after these are widened, and nothing that is there is removed).

| For | Read |
|---|---|
| How a drawing is placed | `frontend/public/monographs/kit/HOWTO.md` |
| The two figure widths | `frontend/public/monographs/kit/figures.css` |
| The wide layout | `frontend/app/monographs/wide/built.css`, `frontend/app/wide.css` |
| The check that nothing is lost | `tools/nothing_lost/check.mjs` |
| Every decision, by group | [README.md](README.md) |

## Context

On a large screen the pages stood in a narrow column with much empty space beside it. A trial that gave
each craft its own typeface and look was withdrawn: the owner wants the pages as they are, wider, with the
new drawings in them.

## Decision

1. The widening is written once, in the kit, and reaches every handmade page. A line of running text stays
   under 75 characters.
2. A figure is as wide as its text, `wide` (the page's width) or `full` (edge to edge, at most 1600 px high).
3. "Nothing lost" compares every page with main at 360, 1440 and 1920 px: each figure to the letter, each
   piece of text, source, credit and control. An added figure, source or credit line is no loss.
4. A wrong reference on the live page is corrected by naming it in `tools/nothing_lost/corrections.json`,
   with the old text, the new text and the reason. Entries are taken out once main has them.
5. The approved Kutch Ajrakh page stays the measure of the React page. Monograph parity sets the four added
   drawings aside, and the rules that place a chapter's photograph beside its words; everything else has to
   agree.
6. No handmade page is wider than its window at 360, 768 and 1440 px, with ordinary text, with the site's
   larger text and with text at 130 %.

## How this record is kept true

It is not edited after acceptance except to mark it superseded: a later choice is a new record that names
this one. `frontend/e2e/monograph-figures-unit.spec.ts`, `monograph-width-unit.spec.ts` and
`nothing-lost-unit.spec.ts` hold its rules.
