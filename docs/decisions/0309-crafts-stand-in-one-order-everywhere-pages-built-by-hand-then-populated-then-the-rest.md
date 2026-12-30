# 0309. Crafts stand in one order everywhere: pages built by hand, then populated, then the rest

Every list of crafts a reader sees puts the pages built by hand first, then the crafts whose page is
populated, then the rest. The atlas opens with the first class alone, and a filter brings in the others.
A craft's card takes its picture from the page built by hand, then from this site's own small copies.

Date: 2026-12-30. Status: accepted (the owner's orders of 2026-12-30). Amended by
[decision 0310](0310-a-museum-s-picture-may-be-used-by-permission-and-an-unproven-picture-says-on-the-card-what-it-shows.md) (item 10: pictures used by permission or not proven to show their craft).

| For | Read |
|---|---|
| The order | `frontend/lib/craftOrder.ts` |
| The classes, their names, their counts and the address | `frontend/lib/craftClasses.ts` |
| The list of pages built by hand | `frontend/next.config.ts`, `frontend/lib/builtMonographs.ts` |
| A card's picture | `frontend/lib/cardPicture.ts`, `frontend/lib/server/handmadePictures.ts`, `frontend/lib/craftPictures.json` |
| How a built page is served | [decision 0257](0257-a-craft-s-built-page-serves-itself-reviews-itself-and-merges-itself.md) |
| Every decision, by group | [README.md](README.md) |

## Context

The shelves ranked every monograph alike, so a page built by hand could stand behind a generated one,
and a shelf was led by whichever craft had a photograph. Search, the map and the home page each had an
order of their own. The atlas showed all crafts at once, so the finished pages were hard to find, and
the picture of a finished page was the one its old record held.

## Decision

1. Three ranks: built by hand, populated (reviewed or full coverage), not populated. Within the last,
   GI crafts come first. Within each, by name.
2. `craftOrder` is the only place that states it. Family and sub-family shelves, search results that
   match equally well, an idea's crafts, the names, the map's lists and the home page all use it. How
   well a search result matches still comes first.
3. A page is built by hand when its folder is in `frontend/public/monographs/`. Kutch Ajrakh counts,
   though its address is drawn from its stored document. A new page takes its place when it is built.
4. The atlas opens with the pages built by hand and nothing else. One drop-down with a tick for each
   class shows the others: "Handmade monographs", "Compiled monographs", "Open for research", each with
   its count, counted from the catalogue. The groups keep that order whatever is ticked first.
   A family without a craft of the class is left out.
5. The choice is in the address (`?show=handmade,compiled`), so it can be shared and the back button
   undoes it. The opening state writes nothing, and an address with no known class means the same.
6. The search looks in every craft whatever is shown, and each result says its class. The page of a
   family, a place or an idea shows all of its crafts.
7. Every craft stays reachable by a plain link in the page itself, in a list folded at its foot, for a
   reader without scripts and for a search engine.
8. A shelf's lead comes from its best rank only: a page built by hand is not passed over because it has
   no photograph.
9. A page built by hand gives its card its title picture, with the alternative text and credit written
   there. A page that wants another names it in one field of its own head, `card-picture`, by its key in
   the page's `img/credits.json`; `data-focus` says which part a crop keeps. The page is shared with the
   same picture (`og:image`), except one under non-commercial terms, which does not leave the site
   ([decision 0258](0258-kalavigyan-is-non-commercial-so-nc-and-nd-terms-are-shown-on-its-pages-nc-never-leaves-them-and-nd-is-never-cropped.md)). The build fails by name when the picture, its size or its credit is missing.
10. Any other craft takes its card's picture from `lib/craftPictures.json`: a copy of at most 960 px in
    `public/craft-pictures/`, with maker, licence, page address and what was changed. The site calls no
    other site to draw it. A picture there shows the craft itself; one of its nearest kin or its
    material says so in a line on the card (`note`). None has a recognisable private person as its
    subject. A picture does not make the craft a monograph.

## What follows

- The backend's own lists are unchanged: the MCP server's `find_crafts` ranks by match, and the
  district list is put in this order by the page that draws it.
- No database write is needed for a card's picture. The record page of a craft keeps its own masthead.
