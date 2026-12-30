# 0309. Crafts stand in one order everywhere: pages built by hand, then populated, then the rest

Every list of crafts a reader sees puts the pages built by hand first, then the crafts whose page is
populated, then the rest. The rule is one function, and which pages are built by hand is read from the
build's own folders, so no list is kept.

Date: 2026-12-30. Status: accepted (the owner's order of 2026-12-30).

| For | Read |
|---|---|
| The rule | `frontend/lib/craftOrder.ts` |
| The list of pages built by hand | `frontend/next.config.ts`, `frontend/lib/builtMonographs.ts` |
| How a built page is served | [decision 0257](0257-a-craft-s-built-page-serves-itself-reviews-itself-and-merges-itself.md) |
| Every decision, by group | [README.md](README.md) |

## Context

The shelves ranked every monograph alike, so a page built by hand could stand behind a generated one,
and a shelf was led by whichever craft had a photograph. Search, the map and the home page each had an
order of their own.

## Decision

1. Three ranks: built by hand, populated (reviewed or full coverage), not populated. Within the last,
   GI crafts come first. Within each, by name.
2. `craftOrder` is the only place that states it. Family and sub-family shelves, search results that
   match equally well, an idea's crafts, the names, the map's lists and the home page all use it. How
   well a search result matches still comes first.
3. A page is built by hand when its folder is in `frontend/public/monographs/`. Kutch Ajrakh counts,
   though its address is drawn from its stored document. A new page takes its place when it is built.
4. The atlas opens with these pages on one shelf across the families, before the index. They keep their
   place in their own family too. While a search is open its results stand above the shelf.
5. A shelf's lead comes from its best rank only: a page built by hand is not passed over because it has
   no photograph.

## What follows

- The backend's own lists are unchanged: the MCP server's `find_crafts` ranks by match, and the
  district list is put in this order by the page that draws it.
