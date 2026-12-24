# 0306. A stored piece keeps its block and its sources in step, and a page that drops one fails the post-deploy check

A stored piece's claims, sources and hash are always taken afresh from its block by one function,
whoever changes the block: the repair of merged records and the removal of a published source both
use it. Every place that builds or rebuilds pages counts the pieces published pages drop for failing
the piece contract, prints one line, and the deploy shows that line as a warning and in its run
summary. The post-deploy check fails while any published page drops one, and names each page.

Date: 2026-12-24. Status: accepted (the lead, after the owner asked why fourteen dropped sections of
three craft pages had not been raised earlier). It amends
[decision 0194](0194-an-admin-removes-and-edits-published-content-over-mcp.md) (what a staged source
removal does to stored pieces). The contracts are `docs/contracts/review-queue.md` (Published
content, `SOURCES`) and `docs/contracts/nightly-upkeep.md` (Routes, `GET /api/site/dropped-pieces`).

| For | Read |
|---|---|
| Staged removal of published content, a source among it | [decision 0194](0194-an-admin-removes-and-edits-published-content-over-mcp.md) |
| The merges whose rewrite left blocks citing merged-away records | [decision 0303](0303-the-owner-s-named-corrections-are-applied-once-by-the-release-as-the-system.md) |
| A curated craft reads only its curated rows, and its stored pieces | [decision 0142](0142-curated-crafts-read-only-curated-rows.md) |
| Every decision, by group | [README.md](README.md) |

## Context

- Migration 0132 merged 128 records on 12 December and the named corrections merged two more on
  23 December. Both rewrote each stored piece's `sourceIds` to the kept record and left the
  citations in its block on the record merged away, so 463 pieces stopped meeting the piece
  contract: 365 already superseded and 98 not.
- A piece that fails the contract is read as no piece. Fourteen of those 98 are the overview
  sections of Konark Stone Carving, Sanganeri Hand Block Printing and Blue Pottery of Jaipur, and
  those sections were simply missing from the pages.
- Nothing said so loudly. Each failure was one log line on the box; the deploy and the post-deploy
  check stayed green, and a missing section looks like a page with less to say.
- Removing a published source trimmed the source from a piece's `sourceIds` and left the citation in
  its block: the same break, waiting for the first removal of a source a piece cites.

## Decision

1. **One derivation.** `research/knowledge_pieces.piece_footing(block)` gives a block's claims, its
   sources and its hash. Building a piece, checking the contract and rewriting a stored piece use it,
   so the lists cannot be worked out two ways.
2. **One rewrite.** `services/piece_rewrite.rewritten(row, payload)` takes a changed block, derives
   the lists afresh and checks the whole piece against the contract; `write_rewritten` stores it
   only if the row still holds the hash it was read with. The merge repair
   (`app.scripts.repoint_piece_sources`) points a block's citations at the kept record through it; a
   source removal drops a block's citations of that source through it.
3. **A source removal keeps pieces true or is refused.** A labelled component piece loses the source
   from its list as before. A block piece loses every citation of the source and is stored again; it
   is not marked stale, because a rebuild would write the same block. The removal is refused, naming
   the pieces, when a piece not yet superseded would keep a sentence with no citation, or its block
   draws on the source itself (a quote, figure or compound taken from it) rather than through a fact.
   A superseded piece that cannot be rewritten is left as it is: its lists still agree with its block,
   and the source's record is kept.
4. **Dropped pieces are counted where pages are made.** `services/dropped_pieces.dropped_pieces`
   checks every piece a page can show: each section and lede a curated craft or category index
   names, and every live piece (not stale, superseded or hidden; labelled components have their own
   reader), since the craft, region, district, compare and simulation readers all pick from those.
   A piece that fails the contract, or that an index names and no row holds, is listed with its
   page (the craft, the category, or for a piece with no craft its topic), section, id and the
   reason. `rebuild_stale_pages` and `refresh_served_pages` add the list to their reports and
   print one summary line; while anything is dropped the line is a `::warning::`.
5. **The deploy says it twice.** The box's line reaches the deploy log, where it is an annotation,
   and `.github/scripts/dropped_pieces_summary.sh` copies it into the run summary after the release
   step and after the step that finishes the pages. A clean run says how many pieces were checked.
6. **The post-deploy check fails.** `GET /api/site/dropped-pieces` serves the same list under the
   public reading limits. The post-deploy spec reads it after each deploy, every night and when run by
   hand (not for a pull request, which reads production but cannot change what it stores), and fails
   naming each page, section and piece until the list is empty. There is no allowance: a dropped
   piece is a fault to repair, by the merge repair, a dossier import or a rebuild.

## Consequences

- The release that carries this record fails its post-deploy check until the fourteen pieces are
  repaired, and the repair's dry run and `--write` (RUNBOOK) are what clear them. The three crafts'
  dossiers stay `BEHIND`, so the import does not rebuild those pieces: their exports do not pass the
  checker yet (the pull request that carries this record lists why).
- A source removal that would leave a piece citing nothing now fails at staging with the pieces
  named, where before it went through and broke the piece.
- The check reads about 650 pieces per call, in under two seconds on the box. It is cached like
  every public read and spent against the reader's limits.

## How this record is kept true

It is wrong if a piece is written anywhere with lists not taken from `piece_footing`, if a reader
shows a piece the audit does not look at, or if the post-deploy check passes while the route lists
a piece. When a page starts reading pieces that are stale, superseded or hidden, or by an index of
its own, add that to `dropped_pieces` in the same change.
