# 0307. One quote floor for the gate and the dossier checks, verify holds what the nightly re-check holds, and a dossier marks the claims a review retracted

The QUOTES gate and the dossier checks refuse a fact's quote under the same 25 characters, measured
the same way. `verify.py` passes a quote whose reading differs only in the spacing the nightly
re-check already allows, through the same function. The dossier checks never read a value the
dossier model types as an id as text. The export marks each claim a person's review retracted; the
near-identical rule leaves it out, and the import refuses a mark the database contradicts.

Date: 2026-12-24. Status: accepted (the lead, on exporting Konark Stone Carving, Sanganeri Hand Block
Printing and Blue Pottery of Jaipur, which the dossier checks refused). It amends
[decision 0304](0304-a-quote-is-failed-only-by-a-reading-that-can-judge-it.md) (item 3: `verify.py`
now matches as the re-check does, while the QUOTES gate and `read_source` stay strict) and
[decision 0013](0013-review-fixes-quotes-licences-scope.md) (a proposed fact's quote needs 25
characters, not 20; the other spans keep 20). The contracts are `docs/contracts/curation.md` (the
claim fields, checks 5, 6 and 12, Reading and matching, the import), `docs/contracts/dossier-export.md`
(`reviewed`) and `docs/contracts/knowledge-writes.md` (the QUOTES gate). Amended by
[decision 0308](0308-the-records-an-encyclopedia-page-was-misread-into-a-reviewed-section-citing-retracted-facts-and-short-quotes-are-corrected-once-as-the-system.md) (item 1: a stored quote under 25 characters is widened once).

| For | Read |
|---|---|
| The re-check's spacing rule this reuses | [decision 0304](0304-a-quote-is-failed-only-by-a-reading-that-can-judge-it.md) |
| The 20-character floor kept for spans | [decision 0013](0013-review-fixes-quotes-licences-scope.md) |
| A file behind the database's approvals | [decision 0171](0171-imports-keep-approvals-and-differences-settle.md) |
| Every decision, by group | [README.md](README.md) |

## Context

- The three dossiers were behind the database (decision 0171), so their pages were not rebuilt from
  git. Exported on 24 December, `check.py` refused them, mostly for reasons that were not in their
  content:
  - 13 lines of personal data in Sanganeri: a reviewer's UUID (`reviewedBy`) and the stored claim
    ids its reviewed sections cite read as phone-like or Aadhaar-like numbers.
  - 11 near-identical pairs, each with a claim a person had retracted. The export keeps retracted
    claims as the review's record, and nothing in the file said which they were.
  - A 23-character quote, `| Journal Number | 30 |`, that the QUOTES gate had accepted at 20 folded
    characters while the checks ask 25.
  - Quotes that differ from today's reading only in spacing or a word split across a line, which the
    nightly re-check holds and `verify.py` failed.
  - Three stage `after` texts in Sanganeri (P01, P07, P11) used a word their cited fact does not
    hold. That was content, and it was reworded.
- Two sources had failed to read on earlier runs: the Imperial Gazetteer text at archive.org
  (Sanganeri S05) and the Ceramics Monthly article (Blue Pottery S14), which answers a JavaScript
  challenge and had no Wayback capture.

## Decision

1. **One floor for a fact's quote.** `research/quotes.FACT_QUOTE_MIN_CHARS` is 25, and
   `short_fact_quote` measures the normalised quote as the checks did. The QUOTES gate
   (`research/candidate_gates`) refuses a quote under it ("shorter than 25 characters") wherever it
   runs: a proposed fact, source or structure entry, a write-back, a held document's quotes in the
   answer stream and `read_source`'s preview. Check 5 reports it, and open work states the same
   floor. A write-back's plan takes only spans that meet it as quotes
   (`services/write_back_plan`), so a shorter span leaves its citation without a quote instead of
   refusing the fact. `QUOTE_MIN_CHARS` (20, `trivial_quote`) stays for the composer's spans,
   testimony, term research and artisan turns: those are spans an answer quotes, not quotes a fact
   is founded on. Nothing runs the gate again on a stored fact, so a stored quote under 25 is widened
   once from its source by the corrections of decision 0308; `write_back_report`, a read-only report,
   counts one as a refusal. A dossier that carries one is refused until its quote is widened from the
   source.
2. **Ids are not text.** `curation/source_rules.personal_data_problems` reads the dossier as its
   model types it and scans only strings, so a value typed as a UUID (a reviewed section's
   `reviewedBy`, the claim ids its sentences cite) is never scanned. Every text field still is. The
   write gates' `personal_data_in` is unchanged.
3. **A dossier marks the claims a review retracted.** The export writes `retracted: true` on a claim
   the database holds `RETRACTED`; schema 2 gains the optional field, so files without it stay valid.
   Check 6 leaves such a claim out. Before writing anything, the craft and category imports refuse a
   file that marks a claim retracted while the database holds it otherwise
   (`services/curation_claims.unreviewed_retractions`), so a mark cannot hide a published
   duplicate. A database that does not hold the claim, such as a fresh one, gets it as `RETRACTED`,
   so it keeps the review's record and never publishes the fact. A retracted claim an older file
   does not mark stays retracted, as before.
4. **`verify.py` matches as the nightly re-check does.** A quote passes when
   `research/quotes.reread_found` finds it in the reading: the strict match, then only the spacing
   decision 0304 item 3 lists. It is the same function, not a copy. Nothing of 0304 item 2 comes with
   it: a source that cannot be read still fails every quote at verify. The change only adds passes,
   so `VERIFY_TOOL` stays `kalavigyan-curation-verify/2` and no committed check file goes stale.

Rejected: raising `QUOTE_MIN_CHARS` for every span (it would drop answer spans and testimony quotes
that decision 0013 sized); a regular expression for ids in the personal-data scan (the model already
says which values are ids); widening `reread_found` to spaces beside a figure (it would loosen the
nightly re-check, which leaves them strict on purpose).

## Consequences

- The three dossiers were exported again and re-curated as version 2, each fact kept:
  - Konark: the quotes of C089 and C131 were copied again from today's reading of the GI journal;
    only spaces beside a figure differ, which the re-check leaves strict.
  - Sanganeri: C136 and C137 were copied again from the paper (`dis - agreed`, `re - spondents`),
    C182's journal row was widened to the next row of the same table, and the after texts of P01,
    P07 and P11 were reworded so every word rests on the fact they cite. A critic checked each.
  - Blue Pottery: S14 records a Wayback capture made on 24 December with Save Page Now, which the
    nightly upkeep also uses, as its `archivedUrl`; every quote of it is found there.
  - Sanganeri's S05 reads live again, so no fact lost its source.
  - Five Wikipedia sources carry the title and authors their reading got wrong (a table row or a
    sentence for a title, the page's "Authority control databases" list for authors). They came in
    as contributions, so the import aliases them and never writes them; the files carry the
    corrected values (`Alizarin - Wikipedia`, `Tragacanth - Wikipedia`), and the database takes them,
    with the other records the same reader got wrong, through the staged `SOURCES` `correct` that
    decision 0308 confirms as the system.
- A quote of 20 to 24 characters proposed through the API or MCP is now refused at the gate, so the
  contributor quotes the whole row or clause.
- A hand edit that marks a claim retracted that the database holds otherwise stops that dossier's
  import until it is undone.
- A reviewed section that cites a fact outside its dossier, such as a contribution, is left to the
  machine on a fresh database, as the export contract says.

## How this record is kept true

It is not edited after acceptance except to mark it superseded. Its rules are tested by
`backend/tests/knowledge_writes/test_candidate_gates.py` (the floor at the gate),
`backend/tests/curation/test_dossier_export.py` and `backend/tests/db/test_dossier_export_db.py` (the
mark is exported, a mark the database contradicts is refused, and every dossier, retracted claims
included, imports into a fresh database and exports again unchanged).
