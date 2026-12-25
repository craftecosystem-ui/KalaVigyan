# 0308. The records an encyclopedia page was misread into, a reviewed section citing retracted facts, and short quotes are corrected once, as the system

The reader no longer takes a MediaWiki authority-control box for a page's authors, and an HTML
page's title is its own `<title>`, never an infobox row or a body sentence. The records the old reader
got wrong, the Sanganeri CHEMISTRY section's sentences that cite two retracted facts, and the stored
fact quotes under the 25-character floor are corrected once by `app.scripts.apply_release_corrections`,
which a lead runs after the release that carries this record. It stages the record corrections through
`stage_decisions` and confirms them through `confirm_as_staged`, the services the Review page runs,
with the system as the confirmer. Every later change is still staged and confirmed by a person, as
decision 0194 says.

Date: 2026-12-25. Status: proposed (the coordinator, relaying the owner's standing order "fix
everything, do not leave anything for anyone else", asked on 24 December that these corrections not be
left to an Admin; no acceptance by the owner in their own words is recorded here). It amends
[decision 0194](0194-an-admin-removes-and-edits-published-content-over-mcp.md) (a staged edit is
applied only when a person confirms the batch) for the listed entries only, as
[decision 0303](0303-the-owner-s-named-corrections-are-applied-once-by-the-release-as-the-system.md)
did, and [decision 0307](0307-one-quote-floor-for-the-gate-and-the-dossier-checks-verify-holds-what-the-nightly-re-check-holds-and-a-dossier-marks-the-claims-a-review-retracted.md)
(item 1: a stored quote under 25 characters is now widened). The contracts are
`docs/contracts/research.md` (the fetcher's metadata), `docs/contracts/knowledge-writes.md` and
`docs/contracts/nightly-upkeep.md` (the title rule) and `docs/contracts/review-queue.md` (the one
system confirmation).

| For | Read |
|---|---|
| Staged edits of published content, and the confirm that applies them | [decision 0194](0194-an-admin-removes-and-edits-published-content-over-mcp.md) |
| The earlier one-off correction as the system | [decision 0303](0303-the-owner-s-named-corrections-are-applied-once-by-the-release-as-the-system.md) |
| The 25-character floor | [decision 0307](0307-one-quote-floor-for-the-gate-and-the-dossier-checks-verify-holds-what-the-nightly-re-check-holds-and-a-dossier-marks-the-claims-a-review-retracted.md) |
| The title rule | [decision 0264](0264-a-source-s-title-is-never-a-file-s-path-or-name-markup-or-a-footnote-mark.md) |
| Every decision, by group | [README.md](README.md) |

## Context

- Five Wikipedia sources of the Sanganeri and Blue Pottery dossiers carried a table row or a sentence
  for a title and "Authority control databases …" for authors (decision 0307). They came in as
  contributions, so the import never writes them.
- The cause was the reader, not the contributors. trafilatura matches its author search on any class
  holding "author", which a MediaWiki `navbox authority-control` box does, and it drops a site's name
  from a title, so a one-word article such as "Alizarin" read as no title. `read_title` then fell
  through to the document's first heading, which on an encyclopedia page is an infobox row or a
  sentence of the body.
- Re-reading every stored source whose title looks like a table row, a markup fragment, a sentence or
  a run of 16 or more words, or whose authors name an authority box (858 of 3,545, 69 of them
  Wikipedia pages; the 507 that could not be read just then each carry a work's own title, of a
  paper, a news article or a workshop record) with the corrected reader found 25 records read wrong this way, the five of
  decision 0307 among them: 12 with the authority box for authors, 11 with a table row for a title,
  7 with a body sentence for a title and 2 with a Frontline byline's "AI Summary" button in their
  authors, several more than one. All are Wikipedia pages but SIELC's Leucoindigo page and the two
  Frontline articles. No stored quote holds "Authority control". GIA's "Turquoise Description" page
  also carries a body sentence for a title, but its own title is two words, which the title rule
  refuses, so it is not listed.
- The Sanganeri CHEMISTRY section, reviewed on 28 November, cites C174 (sentence 7) and C178
  (sentence 15), which a review has since retracted, and the knowledge API serves stored sentences as
  they are. The import never rewrites a section a person wrote.
- 34 approved fact quotes are 20 to 24 characters, under the floor of decision 0307. One, C182's, is
  replaced by the Sanganeri import; the other 33 are on contributed facts no file holds.

## Decision

1. **The reader drops the authority box.** `fetcher/extract` removes every element of class
   `authority-control` with the hidden elements, before trafilatura reads the page, so its list of
   databases is neither text nor authors.
2. **An HTML page's title is its own.** When trafilatura's title is no title, the page's `<title>`
   is taken (`fetcher/extract._html_metadata`). `candidate_sources.read_title` reads a first heading
   only for a PDF or a text file, never for HTML, whose first lines are often an infobox's rows.
   `source_titles.junk_title` counts an encyclopedia article's page title `<article> - Wikipedia` as a
   title however short the article's name, and `misread_title` refuses a table row (`| … |`).
3. **One closed list, applied once.** `backend/app/data/release_corrections.json` names each record,
   section and quote with the value it holds now and the value it takes. The script prints its plan
   first and writes nothing without `--write`. An entry whose present value is neither is `DIFFERS`
   and is left; one already at its new value is `ALREADY`, so a second run changes nothing.
4. **Records go through the review path.** The record corrections are staged as `SOURCES` `correct`
   decisions, at most 20 a batch, with the list's reason, and each batch is confirmed at once with
   `confirm_as_staged` by the system actor (`core/system_actor.RELEASE_CORRECTION`, a Master Admin's
   role and no account), so each change runs `correct_source` with its title rule and records
   `review.staged_applied` and `source.corrected` (or `source.retitled`) with actor kind `SYSTEM`.
5. **The section is republished, not edited.** The CHEMISTRY section is published again one version
   up, without the sentence that rests only on C174 (C060, which sentence 6 already cites, states it
   whole), and with the sentence that cited C178 citing C053, whose quote holds every word of it. The
   step refuses when the section is no longer the version listed, a listed sentence is missing, or a
   newly cited fact is not shown to readers. It records `section.corrected` with the sentences dropped
   and re-cited.
6. **A short quote is widened in place.** Each listed quote is replaced by a wider one that holds
   every word of it in order, only when the wider quote meets the QUOTES gate's rule for a quote
   (`short_fact_quote`, `quote_occurs`) on today's reading of its source (`read_source`), or, when the
   source cannot be read just then, on the passages the site stores for it. The row is kept, so its
   condition readings and reaction citations stay. The gate's check of the fact's figures is not run
   again: a wider quote can only add figures, and the fact's text does not change. It records
   `quote.widened` with both quotes.
7. **Removed once applied.** Once a written run reads `APPLIED` or `ALREADY` for every entry, the
   script, the list, the service and the system actor are removed in one change, and this record says
   when it was carried out.

Rejected: an Admin confirming the batch on the Review page (asked against); a migration (it would
bypass `correct_source`'s title rule and the QUOTES gate); clearing the Wikipedia years (`SourceFix`
cannot clear a year, and a year read from the page's last edit is not wrong enough to need a new
field).

## Consequences

- The list holds 25 records, the one section and 33 quotes. Run order after the release:
  `repoint_piece_sources` dry, then `--write`; the dropped-pieces list empty; the post-deploy check
  dispatched again; `apply_release_corrections` dry, then `--write`; then the change that removes
  the step (item 7).
- The Sanganeri and Blue Pottery files already carry `Alizarin - Wikipedia` and
  `Tragacanth - Wikipedia`, and the CHEMISTRY section at version 3 without the C174 sentence, so the
  files and the database agree once the step has run.
- A quote widened by the step may carry what its reading holds, such as an OCR misspelling, a table's
  cells, a transcript's speaker label or a TEI file's markup. Its locator is kept.
- A table-row title is now misread, so the nightly upkeep re-titles one from the page as soon as the
  release ships, which the step then reads as `ALREADY`.
- The Wikipedia years (a page's last edit) stay, since `SourceFix` cannot clear a year.
- The reader still reads a Frontline byline's "AI Summary" button into the authors, since dropping
  every button-like element would change the text quotes are checked against; a Frontline
  contribution's authors are corrected through the Review page like any other record.

## How this record is kept true

It is not edited after acceptance except to mark it carried out or superseded. Its rules are tested by
`backend/tests/fetcher/test_extraction.py` (the authority box and the page title),
`backend/tests/knowledge_writes/test_dates_and_titles.py` (the title rule) and
`backend/tests/db/test_release_corrections_db.py` (the corrections staged, confirmed and audited as
the system, once).
