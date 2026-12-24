# 0304. A quote is failed only by a reading that can judge it, and a re-read that spaces the same words otherwise still holds it

The nightly re-check and the failed-quote repair fail a quote only from the page itself. Text supplied
for a source passes a quote and never fails one. An archived copy of a page that cannot be read passes
and never fails. A quote already admitted is still found when a later reading spaces its words or
punctuation differently. Quotes that failed under the old rules are judged again the next night.

Date: 2026-12-24. Status: accepted.

| For | Read |
|---|---|
| The one reader and matcher it amends | [decision 0273](0273-one-reader-for-the-gate-the-upkeep-and-curation-an-escaped-pipe-matches-and-one-reading-fails-no-source-whole.md) |
| Supplied text and archived copies at the gate | [decision 0283](0283-a-page-the-fetcher-cannot-read-is-read-from-text-held-for-its-source-or-its-archived-copy-and-a-page-held-twice-takes-its-lowest-grade.md) |
| A related record: field quotes, unchanged here | [decision 0294](0294-a-field-fact-is-held-or-erased-never-deleted-and-its-quote-is-judged-against-the-whole-transcript.md) |
| The step as it runs | [contracts/nightly-upkeep.md](../contracts/nightly-upkeep.md) |
| Every decision, by group | [README.md](README.md) |
| `verify.py` matches as the re-check does (amends item 3) | [decision 0307](0307-one-quote-floor-for-the-gate-and-the-dossier-checks-verify-holds-what-the-nightly-re-check-holds-and-a-dossier-marks-the-claims-a-review-retracted.md) |

## Context

- On 11 December 23 quotes stood `FAIL`; on 24 December 265 did, and facts were hidden from readers.
- **An extract was judged as the work.** `check_source` looked for every quote of a source in the text
  supplied for it and failed what it did not find. A bamboo manual with 2,776 supplied characters had
  94 quotes failed and 17 passed. Nothing records whether a supplied text is the whole work, and the
  intake takes any length, so none can be told from an extract.
- **The reader's libraries moved.** pypdf went from 7.2.0 to 7.3.1 and then 7.4.1, and trafilatura from
  2.3.1 to 2.4.0 (12 and 21 December). A stored quote reads `re d`, `pre- existing`, `grey - blue` or
  `colour ,` where today's reading has `red`, `pre-existing`, `greyblue` and `colour,`. The words are
  the same; the matcher compared their spacing.
- **Causes not established.** Which of the Sanganeri statement of case's 30 failed quotes failed, and
  why (every one sampled passes today), and the source `bb1911a9`.
- **A page the fetcher cannot read** (the manual's server sends no issuer certificate) has its full text
  in the Wayback snapshot its dossier recorded.

## Decision

1. **Supplied text only passes.** A source whose supplied text holds all its quotes is not fetched and
   records `SUPPLIED`, as before. Otherwise its page is read and judged as any other, and a quote the
   supplied text holds passes whatever the page says. No supplied text is treated as the whole work.
2. **An archived copy only passes, and never overrides a live page read whole.** The snapshot the
   source records (`externalIds.archivedUrl`, else `SourceUpkeep.archiveUrl`) is read only when the
   page cannot be reached, is refused (a page with no main text is one refusal), or is a shell: fewer
   than `SHELL_PAGE_WORDS` = 20 words, holding none of the quotes. A quote found there passes; one not
   found keeps its verdict. A longer live page that no longer says what was quoted fails the quote,
   whatever an older snapshot says. A page holding none of a supplied source's quotes, even a lone
   one, judges none of them, since that page is one the fetcher once could not read; a truly wrong
   lone quote there stays undecided.
3. **A re-read closes up what an earlier reading split, and nothing more.** The re-check also finds a
   quote whose text differs from the reading only in these ways (`research/quotes.reread_found`), each
   seen in failed quotes:
   - a space inside a word, where one side has no vowel or is a lone letter other than a, i or o
     (`re d`, `a nd`, `wi th`, `ki nds`, `Th e`; y counts as a vowel);
   - a space before punctuation (`colour ,`);
   - a spaced or line-end hyphen between two letters (`pre- existing`, `jewellery -making`,
     `grey - blue` now read `greyblue`).
   No space is added, none beside a figure or a decimal point is dropped, no spacing changes in the word
   next to a figure or its unit (`5 g old` is not `5 gold`), and the quote's first and
   last words stay whole, hyphenated compounds included. A case that cannot be told apart from
   another meaning stays failed: `sta tes` and `hamm er` (both halves could be words), and
   `producing kalachatty` where the reading says `kalachatty-handcrafted` (as `toxic` would pass
   `toxic-free`), and a space after an opening quotation mark (`' Sanjaria'`). One risk is accepted: a
   real word with no vowel or of one letter (`kg of`) also matches its joined form (`kgof`). The
   QUOTES gate and `read_source` still require the quote as read today.
4. **What the old rules judged is read again.** A source holding a `FAIL` quote and last checked before
   `QUOTE_RULES_SINCE` (3 January 2027) is due at once and ahead of every other, within the night's 50.
   The date stands past the release, so until it passes such a source is read again every night, and a
   dead link there counts three failures in three nights. A release after 2 January leaves those
   sources to the 7-day wait. After 3 January 2027 the clause does nothing: the first change to
   `services/upkeep_quotes.py` after that day removes it, its ordering and `QUOTE_RULES_SINCE`.
   No verdict is set by hand.

Rejected: pinning the old library versions (quotes cut since 12 December follow the new ones);
rewriting the stored quotes (a quote is what was verified); ignoring spacing at the gate (a new quote
is cut from the current text, so it needs no allowance); a column recording which rules judged a
verdict (a migration for one night's work).

## Consequences

- A supplied source whose page cannot be read and has no snapshot keeps a `FAIL` it already has. The
  silicosis article at Europe PMC is one: its address answers XML, which the fetcher does not read.
- **A quote cut from another file of its work stays failed.** The bamboo review of BioResources is
  held at its article page, which carries the abstract and a shorter text; six quotes were cut from
  its PDF. They are found in the PDF and not in the page, so no reading of the stored address can
  pass them.
- A supplied source whose extract misses a quote is now fetched, so it can count towards a night when
  the fetcher is away, and can be re-titled from its page.
- A shell of 20 words or more is read as a page: its lone quote fails, and its several quotes stay
  unjudged.
- Once the night's first `FETCHER_OUTAGE_MIN` reads are all unreachable, no further snapshot is asked
  until a page reads.
- A later library upgrade that changes letters, not spacing, would fail quotes again. The night's
  `quotesFailed` count is where that shows.

## How this record is kept true

It is not edited after acceptance except to mark it superseded. Its rules are tested by
`backend/tests/upkeep/test_quote_recheck.py`, `test_quote_recheck_archive.py` and
`test_reread_found.py` beside it, `backend/tests/db/test_quote_recheck_db.py`,
`backend/tests/db/test_nightly_upkeep_db.py` and `backend/tests/db/test_claim_holds_db.py`.
