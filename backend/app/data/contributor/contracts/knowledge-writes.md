# Knowledge writes

Every new fact, whatever its origin, is a candidate. It is published only through five automatic
gates, run in order (the fifth, SUPPORT, only where its mode is on), and the review switch then decides whether it goes live at once or waits for
a Professor or Admin. The same path serves a person on the site, the Knowledge API, an agent on the
MCP server and our own research write-back, and carries layouts, structure, sources and supplied texts too.

| For | Read |
|---|---|
| Why the path is this way | [decision 0101](../decisions/0101-knowledge-architecture-for-every-craft.md), items 5, 8, 12 and 14; [0108](../decisions/0108-structure-proposals-become-curated-facts.md); [0110](../decisions/0110-contributor-supplied-sources.md); [0111](../decisions/0111-fewer-mcp-tools.md) |
| The tasks a proposal names and the method served over MCP | [open-work.md](open-work.md) |
| How a waiting fact, layout or structure item is decided | [review-queue.md](review-queue.md) |
| A page's layout record | [page-layout.md](page-layout.md) |
| Signing in and the `contribute` scope | [mcp-oauth.md](mcp-oauth.md) |
| Facts held and healed every night | [nightly-upkeep.md](nightly-upkeep.md) |
| Why a fact's quotes must state it, and the SUPPORT gate's modes | [decision 0278](../decisions/0278-a-fact-s-quotes-must-state-what-it-says-checked-by-a-support-gate-held-or-refused-by-origin.md) |
| Where a live-research fact is filed, held for a reviewer and keyed | [decision 0135](../decisions/0135-write-backs-filed-under-the-craft-they-name.md) and [decision 0136](../decisions/0136-write-backs-filed-by-their-source.md) |

## A fact's path

```mermaid
%%{init: {"theme":"base","fontFamily":"Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif","themeVariables":{"fontSize":"15px","primaryColor":"#F2E9FE","primaryTextColor":"#1E1B2E","primaryBorderColor":"#9148D2","secondaryColor":"#FAEECD","secondaryTextColor":"#1E1B2E","secondaryBorderColor":"#CD9200","tertiaryColor":"#F3F1FA","tertiaryTextColor":"#1E1B2E","tertiaryBorderColor":"#A7A3BC","mainBkg":"#F2E9FE","nodeBorder":"#9148D2","nodeTextColor":"#1E1B2E","lineColor":"#AA69E9","textColor":"#857F9E","edgeLabelBackground":"#F9F5FF","clusterBkg":"#F9F5FF","clusterBorder":"#D6B6FB","titleColor":"#762CB1"}}}%%
flowchart LR
  P["Proposal<br/>site, API, MCP"] --> D{"Door<br/>shape, key, allowance"}
  D -->|malformed| X["Refused<br/>before any gate"]
  D --> Q["Queued<br/>ticket at once"]
  Q --> G1["QUOTES"] --> G2["SOURCE"] --> G5["SUPPORT<br/>by its mode"] --> G3["DUPLICATE"] --> G4["NOVELTY"]
  G1 & G2 & G5 & G3 & G4 -->|refuses| R["REFUSED<br/>kept for audit"]
  G5 -->|holds| W
  G4 --> S{"Review switch<br/>and trust tier"}
  S --> PUB["PUBLISHED"]
  S --> W["WAITING<br/>review queue"]
  WB["Research<br/>write-back"] --> G1
  classDef accent fill:#762CB1,stroke:#5F1C93,color:#FFFFFF
  classDef gold fill:#FAEECD,stroke:#CD9200,color:#1E1B2E
  class S accent
  class WB gold
```

The site's single form (`POST /api/knowledge/facts`) runs the gates in the request; MCP and the batch
route queue the fact first (The contribution queue, below).

## Where the code is

| Part | Code |
|---|---|
| The proposal and the reply | `research/knowledge_writes.py` |
| The pure gate decisions | `research/candidate_gates.py` |
| The judge's prompts, schemas and reply rules | `research/candidate_judge.py` |
| SUPPORT: the words checks and the verdict from its parts; its judge's prompt and reply; its modes | `research/fact_support.py`, `research/support_judge.py`, `research/support_modes.py` (the setting in `services/app_settings.py`) |
| SUPPORT run with the ladder and the escalation; the bulk re-check | `services/support_gate.py`; `services/support_recheck.py`, `scripts/recheck_support.py` |
| The switch and where a fact is placed | `research/review_switch.py`; the switch setting in `services/app_settings.py` |
| Fetching and grading the sources | `services/candidate_sources.py`; a DOI's registry grade, an archive copy's grade and a paper's record found by its address or exact title and year in `services/work_grades.py` (decisions 0265, 0266, 0267), and a held source graded again in `services/source_grades.py` and `scripts/source_grades.py` |
| The subject's held facts | `services/candidate_store.py` |
| Running the gates with the adapters | `services/candidate_gates.py` |
| The stored outcomes and sources differ | `services/candidate_writes.py`; the flag settled from live pairs in `services/sources_differ.py` |
| `propose_fact` | `services/proposal_writes.py` and `services/fact_proposals.py` |
| The research write-back | `services/write_back_gates.py`; where a fact is filed in `services/write_back_crafts.py` and `write_back_passages.py`; the filing report in `services/write_back_filing.py` and `write_back_filing_store.py` |
| Routes and tools | `api/routes/knowledge_writes.py`, `api/mcp_fact_tools.py`, `api/proposal_deps.py` |
| The limits | `core/rate_limit.py` and `api/proposal_limits.py` |
| Layout proposals | `research/layout_proposals.py`, `services/page_layout_proposals.py`, `services/review_queue_layouts.py`, `api/mcp_page_tools.py`, `models/layout_proposals.py` |
| Structure proposals | `research/structure_proposals.py` (the contract), `research/structure_proposals_values.py` (the STATED check), `services/structure_proposals.py` (the proposal), `services/structure_proposals_dossier.py` (the dossier's own rules), `services/structure_proposals_page.py` (where an item lands on the page index), `services/structure_proposals_write.py`, `services/structure_proposals_claims.py` and `services/structure_proposals_rows.py` (what approval writes), `services/structure_proposals_review.py` (approve, reject), `api/routes/structure_proposals.py`, `api/mcp_structure_tools.py`, `api/structure_proposal_deps.py`, `models/structure_proposals.py`, `services/structure_recheck.py` and `scripts/recheck_structure_facts.py` (the one-off check of the facts written before decision 0268) |
| Section proposals (decision 0250) | `research/section_proposals.py` (the part, the checks, the outcome), `services/section_gates.py` (the checks and the judge), `services/section_proposals.py` (the proposal, approve, reject), `services/monograph_generated_sections.py` (what approval writes), `services/review_queue_sections.py`, `models/section_proposals.py` |
| Supplied sources (decision 0110) | `research/supplied_sources.py` (the contract, the cite url, the grade and the identity match), `services/supplied_sources.py` (storing and the upload slot), `services/supplied_sources_identity.py` (the index lookups), `services/supplied_sources_pdf.py` (a file's text), `services/supplied_sources_gate.py` (what the gates read and keep), `services/supplied_sources_review.py` (the review queue's provenance), `services/supplied_sources_views.py`, `api/mcp_studio_sources.py`, `api/routes/supplied_sources.py`, `models/studio.py` |

## Who may do what

| Action | Capability | Roles |
|---|---|---|
| Propose a fact (`POST /api/knowledge/facts`, MCP `propose_facts`) | `PROPOSE_KNOWLEDGE` | every role |
| Propose a page layout (`POST /api/knowledge/layouts`, MCP `propose_page` with a layout) | `PROPOSE_KNOWLEDGE` | every role |
| Propose page structure (`POST /api/knowledge/structure`, MCP `propose_structure`) | `PROPOSE_KNOWLEDGE` | every role |
| Propose a source for a held fact (MCP `propose_source`) | `PROPOSE_KNOWLEDGE` | every role |
| Supply a source's text (MCP `supply_source`, its upload slot) | `PROPOSE_KNOWLEDGE` | every role |
| Read a supplied source's text (`GET /api/knowledge/supplied-sources/{id}`) | its supplier, or `REVIEW_CONTRIBUTIONS` | every role for their own; Admin, Master Admin for any |
| Read and set the review switch (`/api/knowledge/review-switch`) | `REVIEW_CONTRIBUTIONS` | Admin, Master Admin |

The MCP tools also need a signed-in connection holding the `contribute` scope
(`core/mcp_scopes.CONTRIBUTE_SCOPE`); without it the call is challenged (`mcp-oauth.md`) or answered
with a tool error naming the scope. The site's routes ask for the contribution terms first.

## The proposal (`FactProposal`, schema version 1, camelCase on the wire)

| Field | Rule |
|---|---|
| `subject {kind, slug}` | kind `craft` or `category`: a craft by its slug (merged crafts follow their merge) or a category by its slug |
| `field` | one of the 16 fields (`get_page` with no subject) |
| `fields` | up to 3 secondary fields, distinct and without the primary one |
| `statement` | 20 to 1,000 characters, one fact, no personal data (emails, phone and Aadhaar-like numbers are refused) |
| `sources` | 1 to 5, each named once (by canonical URL): `{url (https), title, licence?, doi? (the work's DOI, when the url is its open copy; refused when the url is the address of another DOI), quotes: [{text (at most 300 characters), locator?}] (1 to 6, each once)}` |
| `taskKey` | optional, the open-work task the proposer claimed for this fact (below) |

- `taskKey` (optional): the open-work task the proposer claimed for this fact
  (`docs/contracts/open-work.md`). It must be a field, corroboration or question task (`MISSING_FIELD`,
  `THIN_FIELD`, `SECOND_SOURCE`, `SOURCES_DIFFER`, `ANSWER_GAP`) of the same page (a craft subject takes a
  craft or family key, a category a category key) and name the primary field or a secondary one
  (`SECOND_SOURCE` and `SOURCES_DIFFER` may name none; an `ANSWER_GAP` key names its question,
  `gap-<id>`); otherwise the proposal is malformed (`research/knowledge_writes.fact_task_problem`). An
  `ANSWER_GAP` key is taken only when the question's gap lists the primary field or a secondary one
  among the fields its readers lacked, and is refused before any gate otherwise
  (`services/fact_task_checks.check_question_task`, the same check for a structure item's fact). Once the
  gates have run, a fact that passed
  (published or waiting for review) ends the proposer's live reservation of that key `COMPLETED`, and a
  refused one gives it back (`RELEASED`, or `EXPIRED` past its time), so the task returns to the list
  (`services/task_reservations.complete_task`, `give_back_task`). Another account's reservation is
  never touched, and without a reservation nothing changes.

A malformed proposal is refused before any gate (422 on the site; a tool error on MCP).

## The gates, in order

A refusal stops the run (a SUPPORT check that holds does not); every gate that ran is stored as one `CandidateCheck` row
(`claimId, gate, passed, reasons[], relatedClaimIds[], model, checkedAt`, one per claim and gate).

1. **QUOTES.** Every source is fetched by our fetcher (`research/fetcher.Fetcher`, the same one
   live research uses) and every quote must be found verbatim in the fetched text
   (`research/quotes.quote_occurs`: NFKC, typographic dashes and quotes, line-break hyphens,
   whitespace and a pipe escaped inside a table cell, `\|`, folded) and be at least 25 characters
   once normalised (`research/quotes.short_fact_quote`, the floor the curated dossiers' checks
   use, decision 0307);
   the fetched text holds the rows of every data table the main extraction drops, written
   `| cell | cell |` after it, as the curated dossiers were checked (decision 0273). Every number or formula in the statement
   must appear in one of its quotes, except a cited source's own publication year, or its full
   date written day.month.year, which the statement may give without a quote holding it
   (`candidate_gates.publication_figures`; decision 0149). A page that is refused (robots, size, type), missing or
   blank refuses its quotes with the reason. When our fetcher itself is down nothing is stored
   and the caller is asked to try again (503, or a tool error). A source the proposer supplied
   (Supplied sources, below) is read from the supplied text instead of being fetched, and the
   gate's reasons say so. When the proposer supplied nothing for it and the page cannot be read
   (refused, a failure that is not an outage, or no text), a source held already is read from the
   ready text supplied for any stored record of the same work, whoever supplied it, else from the
   archived copy a record holds (`SourceUpkeep.archiveUrl`, else `externalIds.archivedUrl`), fetched
   as the page is; the reasons add "<url>: read from text supplied for this source on <day>, since the
   page itself could not be read; it is held privately for reviewers as supplied source <id>" or
   "<url>: read from its archived copy <snapshot>, since the page itself could not be read", and a
   missing quote is "not in the text supplied for it" or "not in its archived copy <snapshot>". A page
   that reads but lacks the quote is never read elsewhere: a quote stands in the source as it is
   today (`candidate_sources.read_source`, decision 0283).
2. **SOURCE.** Each source is graded: a source already stored, found by its DOI and then by its url,
   takes the lowest reliability among every stored record of the same work, those holding its DOI and
   those whose address is its own once canonical, `http` and `https` and a leading `www.` aside
   (`services/work_records`, decision 0283). A source not held whose DOI is known (its url is a DOI address, or it
   gives `doi` and Unpaywall places that DOI's open copy at its url) takes the grade the source rubric
   gives the DOI's Crossref or OpenAlex record, the best of them as `search_sources` leads with the
   best, with the record's kind, and is stored under the DOI (`services/work_grades`, decision 0265).
   A Wayback Machine copy (`https://web.archive.org/web/<stamp>/<original>`) is graded as its original
   address would be, by its DOI or by its host. An Internet Archive item not held (`archive.org/details`,
   `stream` or `download`, or a storage server's `/<n>/items/<identifier>/`) takes the rubric's grade for
   a published book or journal (A) when the archive's record of it (`archive.org/metadata/<identifier>`)
   is a text naming a publisher or held in a library's collection (`research/archive_collections.json`),
   with that kind (decision 0266); the record also gives the stored source its title, its creators as
   authors (`Hendley, Thomas Holbein, 1847-1917, author` read as `Thomas Holbein Hendley`), its year and
   its publisher, never the archive's own page title (`Full text of "..."`), upload year or host
   (decision 0268). Any other source not held, with no DOI known, takes the grade and kind
   of a Crossref or OpenAlex record only when the match is certain: OpenAlex lists its address (cited or
   final) as a landing page or PDF of one of the work's locations, or else the registries hold exactly one
   work whose title's words and year are the page's own; it is then stored under that work's DOI, with the
   record's id (`gradedBy`) and how it matched (`matchedBy`: `location` or `title_and_year`) among its
   external ids, and a source held under that DOI is that source with its grade (decision 0267). Any other
   newly fetched page, and a DOI no registry holds, takes the grade the research pipeline gives a web page
   by its host (`research/web_trust.json`; C for most hosts). A fact resting only on
   D sources is refused, except an ECONOMICS fact stating a price (the curation rule). A source
   any record of whose work is stored as RESTRICTED is refused. A source whose title is a file name, a file's path (a
   backslash, or a drive letter and colon first), a layout or document file's name (ending `.pmd`,
   `.doc`, `.docx`, `.indd` or `.pdf`), still carries a tag, an entity or a footnote mark, is a
   table row (`| … |`), or has fewer than three words of letters (an encyclopedia article's page
   title `<article> - Wikipedia` counts whatever its length, decision 0308) takes the proposal's
   title, else, for a PDF, the title its first page states, else, for a PDF or a text file, the
   document's first such heading, its footnote marks dropped; an HTML page's title is only its own,
   never a line of its body, whose first lines are often an infobox's rows
   (`research/source_titles.usable_title`, `candidate_sources.read_title`; decisions 0264, 0308); one with
   none of them is refused, asking for the work's title, and a stored source with such a title
   takes the next proposal's usable title. A stored title that is a file's path or name, or
   carries markup or a footnote mark, is also re-titled by the nightly quote re-check
   (`nightly-upkeep.md`, step 1). A PDF, contributed or fetched by research, is described by its
   first page beside its file's metadata (`research/front_page`, `sources/web/page.page_item`):
   among its first 15 lines, a journal line (a name holding Journal, Bulletin, Proceedings,
   Transactions, Annals, Review, Letters, Quarterly or Magazine, then a month and a year) makes it
   kind `PAPER` with that journal as its `containerTitle` and dates it to that month, since a PDF's
   own date is only its file's creation; an author that is a producer's word (sys, user, admin, a
   software name such as Microsoft or PScript, or one word with no capital letter) is dropped, and
   with none left the first page's authors line (names of two to five words or initials, after a
   title line) gives the authors, the lines between it and the journal line the title. A DOI the
   page prints is not taken, because a DOI changes the key a source is stored under; a stored
   source is never re-described, save its title as above. A licence declared open (CC BY, CC0, public domain) that the
   page itself contradicts is refused. Otherwise the licence passes and is recorded; it decides
   only whether its passages are public: a fetched page's full text is stored for researchers
   (`chunk_acl`); its verified short quotes are shown to every reader as attributed quotations and
   stay out of the open data (`retrieval.md`, Who may read a citation; decision 0260).
3. **SUPPORT** (decision 0278; it runs only where its origin's mode is not `OFF`, The SUPPORT gate's
   modes below). It sees only the quotes QUOTES verified, each numbered with its source's number
   (`SupportQuote.source`, the source's identity, decision 0288), its title and, where known, up to three authors and the publisher (`fact_support.quote_by`, decision 0279), and
   asks whether they state each claim the statement makes; a fact with no verified quote passes it
   as a hypothesis. Words first, with no model (`research/fact_support.quick_support`): the statement
   passes at once when it stands word for word, case folded (`candidate_gates.statement_key`,
   `quotes.match_key`), inside a quote whose negations, hedges, units and number words it keeps; it
   is not stated at once only for a gap the answer-time checks (`research/sentence_support.stance_gaps`)
   find that holds however long its quotes are (`fact_support.certain_gaps`, decision 0279): a changed
   unit whose figure no quote holds bare or with the same unit in another spelling
   (`figure_measures.figure_measures`: min and minutes, % and per cent are one unit, decision 0288; every unit it knows counts, hours and days, grams and kilograms, lakh and thousand, decision 0289), an exact number word (two to ninety, a hundred, a dozen, a thousand) that no quote holds in any form, or more negations
   than its quotes hold together; a dropped negation or hedge, and a loose number word ("one", "single", "double", "twice", "half", "dozens", "hundreds", "thousands", "millions"), go to the judge (decision 0289). Otherwise every candidate of the proposal or write-back goes in one request
   to the thrifty ladder (`providers/judge_routes.thrifty_judges`: the cheapest priced model, the
   default route only on an unusable reply; the site's single form has its one judge). The judge is
   given the subject (the owner, concept and field the fact is filed under, `Candidate.title`), as
   context: a quote need not name the craft when its source is about it, then the quotes and the
   statement; a statement naming a quote's own source (its title, or an author or the publisher its
   source line shows) as its sayer makes no claim of that. It returns the statement split into claims, each `STATED`, `NOT_STATED` or
   `CONTRADICTED`, a stated one with each quote's number and the words copied from it, the words of
   one source and never joined from two (the judge's rule alone; code does not refuse two sources
   that each state a claim), and a reason (`research/support_judge`); a claim that drops or widens a limit its
   quote sets (a place, a period, a group, a share such as "some" or "most") is not stated
   (decision 0288). Code decides (`fact_support.judged_support`): the fact passes only when
   every claim is stated, the copied words occur in the quote named (`fact_support.words_in_quote`:
   case folded, whole words, edge punctuation dropped, the boundaries `quote_occurs` uses) and every
   number or formula of the claim is in those words (`quotes.unsupported_figures`: the same figure, or a conversion that is exact, or a rounding the claim marks as approximate with "about", "roughly", "nearly" and the like before the figure, and the outcome's reasons then say which, decision 0289) and none of them is beside another unit there unless a quote holds that figure by an exact conversion or a rounding the statement marks approximate, or holds a rate's numerator unit beside its digits, a gram or milligram figure by one litre in its own clause counting as its rate too (`sentence_support.changed_units`); a stated claim
   whose words are not in its quote counts as not stated, and so does a figure of the statement that no stated claim's words
   hold, unless it is a year by its shape (`figure_measures.stated_years`: four digits, 1000 to
   2100, no unit after it in any case, no listed count noun after it, whatever stands before it, no currency mark before it, never a range's lower end) and
   one of the fact's quotes holds it as a year too, a decade only as that decade (decision 0288). When the cheap judge's verdict would hold or refuse the fact, the
   next model of the ladder is asked once about it alone and its verdict stands; a pass from the
   cheap judge stands (`services/support_gate`). The outcome's reasons open with the claims not
   stated and the fix ("add a quote that states it, or narrow the statement to what its quotes
   say"), then one line per claim, and name the model that decided and that it was asked again.
4. **DUPLICATE.** The statement is embedded in the stored document form, titled as the stored
   facts are (`Candidate.title`, `candidate_gates.candidate_text`: the owner, the concept and the
   field, `candidate_store.subject_title`; decision 0136), and compared with the
   subject's held facts in the field (primary or secondary): shown or waiting statuses (`DRAFT`,
   `PROPOSED`, `IN_REVIEW`, `APPROVED`), open sensitivity. The same statement once case and final
   stops are folded is refused at once. Otherwise the 8 nearest held facts at cosine similarity
   0.8 or more go to the judge (the structured model, `EVAL_JUDGE`), which answers per pair in
   parts: `same`, `sameSubject`, `sameProperty`, `sameWhen`, `bothTrue` (can both be true at
   once), the `subject` and `property` and the two values, and a reason. The relation is worked out
   from them (`research/candidate_verdicts.comparison_relation`): SAME when `same`; DIFFERS only
   when it is one subject, property and stage or time, both cannot be true and the two values
   differ; DISTINCT otherwise. SAME refuses; DIFFERS passes and is kept as sources differ, never
   resolved, its reason naming the two values; DISTINCT passes. A DIFFERS pair also names what the
   facts differ on, from the judge's own `subject` and `property` ("The indigo vat, number of
   dips", `candidate_verdicts.differs_about`), so no prompt or schema word is added to the call
   (decision 0165); the outcome stores it in `CandidateCheck.differsOn` (decision 0177) only when
   every DIFFERS pair names that one subject, and none when the pairs name different subjects or
   one names none, since the outcome keeps one subject for all its pairs and each is written onto
   every fact it differs from (decision 0188). Held facts without a vector are found only by the
   identical text.
5. **NOVELTY.** The judge lists the details the fact states that the subject's 12 nearest held
   facts in the field do not (`newDetails`) and says whether it is specific to the craft; it adds
   exactly when the list is not empty and it is specific (`candidate_verdicts.novelty_adds`), and
   the stored reason names the details. A fact that differs from a held fact passes without the
   judge (it changes the section), and so does the first fact of a field. A refusal names the held
   facts that already say it.

The judges are scored every night on labelled cases (`app/data/eval/judge_cases.json`,
`app.scripts.eval_judges`, `.github/workflows/judge-eval.yml`), asked as the queue asks them (the
cheapest priced model first, then the default route), and the run fails below the floors in that
file: duplicate accuracy 0.80, compatible pairs kept DISTINCT 0.85, novelty accuracy 0.80
(decision 0149), and the novelty question's `newDetails` read for a section's sentence against its
cited facts, faithful accuracy 0.80 (`faithful`, decision 0250), and the whole SUPPORT gate (words,
judge, checks and the escalation) on 21 labelled statements, accuracy 0.80 and supported facts kept
0.85 (`support`, decision 0278; the file's version 2). `app.scripts.rejudge_differing` re-judges every live pair flagged sources differ
and writes nothing.

The subject's facts are the craft's (its own concepts and its sub-category's), or a category's
(its curated claims and the shared concepts named for it). All text sent to the judge is quoted
data in `untrusted_source` blocks.

## The review switch and trust tiers

One admin setting, `knowledge.review_switch`, per origin:

| Origin | Who | Default |
|---|---|---|
| `RESEARCH` | the research write-back of answers and coverage enrichment | `AUTO` |
| `CONTRIBUTION` | the site and the Knowledge API | `APPROVAL` |
| `AGENT` | the MCP server | `APPROVAL` |

| Case | Claim status | Shown | In the review queue | Reply `outcome` |
|---|---|---|---|---|
| Passed, proposed by a Professor, Admin or Master Admin | `APPROVED` | yes | no | `PUBLISHED`, `approvedAtOnce` |
| Passed, a `PROVEN` contributor, not drawn for review | `APPROVED` (at `PROVISIONAL`) | yes | no | `PUBLISHED`, `approvedAtOnce` |
| Passed, a `PROVEN` contributor, drawn for review | `IN_REVIEW` (live, unreviewed) | yes | yes | `PUBLISHED` |
| Passed, a `NEW` contributor, whatever the switch | `DRAFT` (hidden) | no | yes | `WAITING` |
| Passed, an `ESTABLISHED` contributor, `AUTO` | `IN_REVIEW` (live, unreviewed) | yes, at its level | yes | `PUBLISHED` |
| Passed, an `ESTABLISHED` contributor, `APPROVAL` | `DRAFT` (hidden) | no | yes | `WAITING` |
| Refused at a gate | `REJECTED`, kept only for audit | no | no | `REFUSED` |
| Its SUPPORT check failed under `HOLD`, whoever proposed it | `DRAFT` (hidden) | no | yes | `WAITING` |

**Trust tiers** (round 7; `research/trust_tiers.py`, `services/trust_tiers.py`). An account's tier is
read from its record at the moment of the write: its contributed facts (`Claim.origin`
`CONTRIBUTION`, `createdById` the account) counted as accepted (`APPROVED`, `IN_REVIEW`, `PROPOSED`),
refused (`REJECTED`, `RETRACTED`) and waiting (`DRAFT`, never counted for the tier).

| Tier | Earned when | Tasks held at once | Facts an hour | Placement |
|---|---|---|---|---|
| `NEW` | otherwise | 5 (`RESERVATIONS_HELD_MAX`) | 30 (`FACT_PROPOSALS_PER_WINDOW`) | waits for review, even under `AUTO` |
| `ESTABLISHED` | 5 or more accepted and at least 75 % of the decided ones accepted | 10 | 60 | the review switch decides |
| `PROVEN` | 25 or more accepted and at least 90 % of the decided ones accepted | 20 | 150 | published at once, `AUTO` under any switch; one in five (`REVIEW_SAMPLE_PERCENT` 20) is drawn into the review queue |

- Drawn for review: the first four bytes of the SHA-256 of the proposal's id, read as a number, modulo
  100, below 20 (`drawn_for_review`); the queue passes its proposal id, the site's single form a fresh
  one. Unpredictable to the proposer, the same on every retry.
- Professors and above keep their own rule (approved at once) and hold the `PROVEN` allowances.
- A whole page waits (decision 0193): when an account's fact proposed by an agent would be placed
  live (`trust_tiers.publishes_at_once`, this same rule with the agent switch, so a Professor or
  above, `PROVEN`, or `ESTABLISHED` under `AUTO`), MCP `propose_page` with a draft or a bundle of
  more than one part holds the page, proposing nothing, until the person signed in to the account
  confirms it once on the site (`open-work.md`, Withdrawn, replaced, borrowed and held). A fact, a
  part alone and a page from an account whose parts wait for review are placed by their tiers as
  before.
- An admin holds an account at a tier whatever its record (`TrustTierOverride`, audited
  `knowledge.trust_tier_set`) or gives it back to its record (`tier: null`). The standing an admin
  reads is `TrustStanding {schemaVersion 1, userId, name, role, tier, earned, accepted, refused,
  waiting, tasksHeldMax, factsPerHour (null for a Professor and above, who has no hourly allowance),
  reviewSamplePercent (0 for a reviewer, 20 for proven, 100 otherwise), override {tier, note, setAt, setBy} | null}`.
- The ReviewEvent note says why (`... approved at once: a proven contributor's fact not drawn for
  review`, `... drawn for review (one in 5); it waits in the review queue`, `... waits hidden for a
  Professor's or Admin's approval: a new contributor's fact`), and the reply's message says the same.

- The proposer's role is read from their account row at the moment of the write, never from the
  request or the token.
- A quoted fact is stored at `PROVISIONAL`; approval at once does not raise the level (only a
  review does). A fact refused at QUOTES is stored at `HYPOTHESIS`.
- Sources differ: when a differing fact goes live, it and every held fact it differs from get
  `sourcesDiffer`: a proposal or a write-back that goes live calls
  `services/candidate_writes.mark_sources_differ(session, claim_id)`, which reads the stored
  DUPLICATE outcome and, when it names what the facts differ on, stores that in `Claim.differsOn`
  wherever none is stored yet (decisions 0156, 0177). A waiting fact is flagged when it is
  approved, by the review's settling below, which names a flagged fact's subject the same way from
  the outcome of a live pair that holds it. The flag lasts only while a live
  pair or a curated conflict holds it (decision 0171): two facts differ live when a passed
  DUPLICATE outcome of one names the other, both are held, at least one is shown, and both rest on
  one craft's facts as the gate compares them (the same craft, a craft and its own family's facts,
  or two shared or family facts of one family). `services/sources_differ.settle_sources_differ`
  works the flag out again for a fact and every fact it was paired with after each review decision
  (approve, raise, reject, retract, refile), after a write-back files a stored fact again (a
  release from hold among them) and after an import or a retirement supersedes curated facts, and
  clears `differsOn` with the flag. So a retracted fact leaves its rival unflagged unless another
  live fact still differs from it, a fact approved under another craft is flagged against neither
  craft, and a dossier import keeps the flag a live fact holds on a curated one. A mark a person
  cleared (`review.sources_differ_cleared`, decision 0170) stays cleared: it dismisses every pair
  judged at or before the clearance and every curated conflict naming the fact that was not
  approved after it, for settling and for the import (`services/differ_clearances.py`).
- Who proposed it is kept privately: `Claim.createdById`, a `ReviewEvent` by the proposer whose
  note names the origin and the placement, and `ClaimSource.foundBy` (`CONTRIBUTION` or `AGENT`).
  A proposed claim's `origin` is `CONTRIBUTION` (`services/proposal_writes.PROPOSAL_CLAIM_ORIGIN`),
  whatever the channel: the channel stays in `ClaimSource.foundBy`. Migration `0044_contributed_origin`
  adds the value and moves the facts proposed before it (`RESEARCHER` claims written by a user with
  candidate checks) to it. The craft page shows a contributed fact with the provenance `RESEARCHER`
  (`services/craft_page.ORIGIN_PROVENANCES`): every proposer is a signed-in account, held for review
  while it is new (decision 0259).
  A newly stored source is marked `origin CONTRIBUTION` with `addedById`.

## The SUPPORT gate's modes (decision 0278)

One admin setting, `knowledge.support_gate`, per origin, kept and audited as the review switch is
(`research/support_modes.py`, `services/app_settings.support_switch`; the admin page's card beside
the review switch):

| Mode | A fact its quotes do not state |
|---|---|
| `OFF` (the default for every origin) | the gate does not run and writes no row |
| `HOLD` | waits for review (`DRAFT`, in the queue) whatever the trust tier, role or review switch, the SUPPORT row's reasons on its review card; the later gates still run, so a held duplicate is refused as one; the proposer's message names the claims |
| `REFUSE` | refused like any gate, before DUPLICATE and NOVELTY; the message names the claim that lacks a quote and says adding a quote or narrowing the statement fixes it |

- **Paths covered.** Every proposed fact (the contribution queue and the site's single form,
  `services/fact_proposals`, by the proposal's origin); the research write-back given a judge
  (`services/write_back_gates`, origin `RESEARCH`: answers, coverage enrichment and glossary terms,
  which use the reader's thrifty ladder); a structure item that carries a new statement
  (`services/structure_proposals`, by its origin: SUPPORT between QUOTES and SOURCE and the later
  checks, `HOLD` keeping the item `PENDING` and never approving it at once). Not covered: a voice
  turn's or an artisan turn's write-back (no judge), an item resting on a held fact, a group name,
  curated dossier imports and page sections (they have FAITHFUL).
- **A judge that cannot be reached.** A queued proposal is retried with the queue's back-off; the
  site's form answers 503 and stores nothing; a research write-back is written `DRAFT` with a
  SUPPORT row saying the judge could not be reached, whatever the mode, and is never published
  unchecked. A write-back held by SUPPORT is never released by a later write-back of the same
  sentence (`claim_writer`); review releases it.
- **Rollout.** Every origin is `OFF` in the release that adds the gate, so it writes no SUPPORT row
  the release before would refuse (decision 0151; `infra.md`, Migrations). Once that release serves
  and the one before has stopped, the owner sets `HOLD`, runs the bulk re-check without `--write`
  and then with it, and compares its verdicts with a labelled sample before choosing `REFUSE`.

## The bulk SUPPORT re-check (decision 0278)

`python -m app.scripts.recheck_support --max-usd <n> [--write] [--craft <slug>] [--failed-before <ISO time>]`
(`services/support_recheck.py`) lists every shown fact (`PROPOSED`, `IN_REVIEW`, `APPROVED`) with at
least one quote that has not failed its check (`ClaimSource.quoteCheck` `PASS`, or `NA` for a quote
no check was recorded for; a `FAIL` quote is never given to the judge, decision 0288) and no SUPPORT
row checked since its last change (`Claim.updatedAt`); with `--failed-before`, a past time with its
offset, also every such fact whose SUPPORT row failed and was checked before that time, so facts an
older rule failed are judged again while those that passed stay skipped. It runs the same check in batches of eight, four batches at a time, with the
thrifty ladder under a request budget of the cap less the run's tagged spend, and prints `{write,
facts, passed, notStated, contradicted, skipped, spentUsd, stopped, byFact [{claimId, craft, field,
verdict, unsupported, reasons, model}]}`. A batch the judge cannot answer is skipped with its error;
once the cap is reached the rest are skipped and `stopped` says why. `--write` records each batch's
SUPPORT rows as it finishes (checked at the run's start) and changes nothing else: no status, no
hold; facts not stated go to people through review. A second run skips every fact already recorded.

## Routes

| Route | Body | Answer |
|---|---|---|
| `POST /api/knowledge/facts` | `FactProposal` | 200 `ProposalReply` (origin `CONTRIBUTION`) |
| `POST /api/knowledge/layouts` | `LayoutProposalDraft` | 200 `LayoutProposalResult` (origin `CONTRIBUTION`) |
| `GET /api/knowledge/review-switch` | none | `ReviewSwitchView {current, defaults}`, each `{research, contribution, agent}` of `AUTO` or `APPROVAL` |
| `PUT /api/knowledge/review-switch` | `ReviewSwitchUpdate`, any of `research`, `contribution`, `agent` | `ReviewSwitchView`; audited as `settings.review_switch_updated` |
| `GET /api/knowledge/support-gate` | none | `SupportSwitchView {current, defaults}`, each `{research, contribution, agent}` of `OFF`, `HOLD` or `REFUSE` |
| `PUT /api/knowledge/support-gate` | `SupportSwitchUpdate`, any of `research`, `contribution`, `agent` | `SupportSwitchView`; audited as `settings.support_gate_updated` |

Refusals: 401 or 403 without the capability or the contribution terms; 422 for a malformed proposal
or an unknown subject; 403 when the proposer's account no longer exists; 409 for a layout built on a
version the page has left; 429 with `Retry-After` when the account's proposal limit is spent; 503
when the fetcher, the embedding route or the judge could not run (nothing is stored).

`ProposalReply {schemaVersion 1, outcome, claimId, status, level, approvedAtOnce, inReviewQueue,
sourcesDiffer, differsFrom[], gates[{gate, passed, reasons[]}], message, readers?}`. A refused proposal is
still a 200: the reply's outcome and the failing gate's reasons say why. A proposal that passed the
gates carries `readers {shown, reason, pageUrl, chapter, field, inProse, writeTask}`
(`services/fact_proposals_readers.reader_place`, decision 0149): `shown` is whether a signed-out
reader sees the fact now by the one rule (`retrieval/citation_access.reader_fact`); a fact not shown
names why (`WAITING` for a reviewer, `HELD`, `RESTRICTED_FACT`, `HIDDEN_CONCEPT`, `NO_SHOWN_SOURCE`);
a shown one names its page, field and chapter, whether a published section cites it (`inProse`) and
otherwise the open write-section task. The message says "Readers see it now at …" or "Readers cannot
see it yet: …"; a contributor's AI tells a person a fact is on the page only when `shown` is true.

## MCP

The fact tools (`api/mcp_fact_tools.py`, arguments in `api/mcp_fact_arguments.py`, in `FACT_TOOLS`),
scope `contribute`, origin `AGENT`. A missing sign-in, scope or rank comes back as a tool error the
agent can act on, and a malformed fact as that fact's refusal. The gates run in the contribution
queue (below), so the reply comes at once. Decision 0111 retired `propose_fact`: one fact is a batch
of one.

| Tool | Arguments | Result | Hints |
|---|---|---|---|
| `propose_facts` | `facts` (1 to 25, each `craft_slug` or `category_slug` (one), `field`, `fields?`, `statement`, `sources`, `task_key?`, `idempotency_key?`) | `ProposalBatch` | writes |
| `get_proposal` | `proposal_id` | `FollowedProposal`: a fact's `ProposalTicket` (`kind` `FACT`) or a section's `SectionTicket` (`kind` `SECTION`, Section proposals below), the account's own; an admin's any (decision 0251) | read-only |

- **Old names.** The camelCase names inside a fact
  (`craftSlug`, `categorySlug`, `taskKey`, `idempotencyKey`) keep working until the next release, and
  the result's `notices[]` says so (`api/mcp_argument_names.RenamedArguments`, which any tool file may
  use for its own old names).
- **Each fact on its own.** In `propose_facts` a malformed fact is refused by its index with the
  problem (`BatchItem {index, accepted false, idempotencyKey, problem}`) and the rest go on; more than
  25 facts refuse the call. The `research_field` prompt tells the agent to pass the task key it claimed.
- **Testing support first.** `read_source` with `quotes`, `statement` and, optionally, `subject`
  (`{kind, slug}`) runs the SUPPORT check on the quotes that pass, with the same code and the caller's
  thrifty ladder, and returns `support {statement, verdict (STATED, NOT_STATED or CONTRADICTED),
  passed, reasons[], model, quotes[], claims[{claim, status, quotes[], words[], reason}]}`; the
  judge's cost is the caller's. No quote passing leaves `support` null with a notice.

## Proposal limits

Every proposal costs work (a fact a fetch per source, an embedding and up to two judge calls), so each
account has an hourly bucket per kind (`core/rate_limit.proposal_attempt`, a clock hour in UTC), counted
once in Postgres for every process (`core/allowances`, table `AllowanceBucket`):

| Kind (`core/rate_limit`) | Per hour (constant) | Counted at |
|---|---|---|
| `FACT_PROPOSALS` | `FACT_PROPOSALS_PER_WINDOW` = 30; for a queued fact the account's tier allowance (`TIER_FACTS_PER_HOUR`: 30, 60, 150) | `POST /api/knowledge/facts` (after the terms); each new fact queued by MCP `propose_facts` and `POST /api/knowledge/proposals/facts` (`core/rate_limit.proposal_slots`: a batch takes what is left of the same hour, and each fact beyond it is refused on its own; a fact sent again with its key takes nothing); MCP `supply_source`, one a supplied source (decision 0110) |
| `COMPONENT_PROPOSALS` | `COMPONENT_PROPOSALS_PER_WINDOW` = 10 | `POST /api/contributions/proposals/components`, each component part of MCP `propose_page` |
| `LAYOUT_PROPOSALS` | `LAYOUT_PROPOSALS_PER_WINDOW` = 10 | `POST /api/knowledge/layouts` (after the terms), the layout part of MCP `propose_page` |
| `STRUCTURE_PROPOSALS` | `STRUCTURE_PROPOSALS_PER_WINDOW` = 20 | `POST /api/knowledge/structure` (after the terms), MCP `propose_structure`, each structure and section part of MCP `propose_page` |
| `IMAGE_UPLOADS` | `IMAGE_UPLOADS_PER_WINDOW` = 20 | `POST /api/contributions/images` (a picture declared on the site), MCP `give_pictures` (each picture given, and each link and slot issued for `upload: true`; the picture given through it is not counted again) |
| `PAGE_PROPOSALS` | `PAGE_PROPOSALS_PER_WINDOW` = 10 | `POST /api/knowledge/pages`, MCP `propose_page` with a draft or a bundle of more than one part (each part also counts against its own kind; a bundle of one part counts against that part's kind alone, decision 0111) |
| `PAGE_PREVIEWS` | `PAGE_PREVIEWS_PER_WINDOW` = 30 | `POST /api/knowledge/pages/preview`, MCP `preview_page`, of a bundle or a draft |

- Professors, Admins and Master Admins are never limited (`core/roles.contributes_uncapped`, decision
  0259); their parts publish at once anyway. A proposal refused at a gate still counts. A request
  without the capability never counts; on the Knowledge API routes and over MCP neither does a
  malformed body or missing terms, while the site's component and picture routes count a request once
  the capability is checked, before its body.
- On HTTP a spent limit is 429 with `Retry-After` (whole seconds) and a detail such as "This account
  made 30 fact proposals this hour, the most one account may. Try again in 12 minutes."; over
  MCP the same sentence is a tool error (`api/proposal_limits.py`: `proposal_limit` for routes,
  `refuse_tool_when_spent` for tools).
- A count that cannot be read within `COUNT_SECONDS` (5) refuses the call for a minute and does
  nothing (`ALLOWANCE_UNREAD`): 503 with `Retry-After: 60` on HTTP, a tool error over MCP, a refused
  fact in a batch.

## The contribution queue (round 7)

Content arrives through MCP from many contributors at once, so the gates run off the request. Code:
`research/contribution_queue.py` (tickets, batches, keys, retries), `services/contribution_queue.py`
(queueing), `services/contribution_queue_tickets.py` (progress), `services/contribution_queue_worker.py`
(the worker), `app/scripts/contribution_worker.py` (its entry and adapters), `models/contributions.py`
(`QueuedProposal`), migration `0048_contribution_queue`, `infra/deploy/units/kv-contributions.service`.

**Queueing.** A proposed fact is checked at the door for what costs nothing: its shape, its subject
(an unknown craft or category is refused), its idempotency key and the hour's allowance. It is then
stored `QUEUED` and the reply comes at once: `ProposalTicket {schemaVersion 1, proposalId, kind FACT,
state, idempotencyKey, replayed, subject, field, statement, taskKey, position (proposals ahead while
QUEUED), attempts, queuedAt, startedAt, finishedAt, nextTryAt, outcome, reply (the ProposalReply once
DONE), modelCalls, costUsd, message, notices[]}`. `ProposalBatch {schemaVersion 1, accepted, refused,
items[BatchItem {index, accepted, idempotencyKey, ticket, problem}], message, notices[]}`.

**Idempotency.** Every fact has a key per account: the one given (8 to 120 letters, digits, `.`, `_`,
`:` or `-`), else `fact:` and the first 40 hex digits of the SHA-256 of the proposal's canonical JSON.
A key sent again with the same fact returns the first proposal (`replayed`; nothing added, no
allowance taken); with another fact it is refused; given twice in one call the second is refused. A
`FAILED` proposal sent again with its key is queued once more. A unique index on `(proposerId,
idempotencyKey)` holds this under concurrent retries.

```mermaid
%%{init: {"theme":"base","fontFamily":"Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif","themeVariables":{"fontSize":"15px","primaryColor":"#F2E9FE","primaryTextColor":"#1E1B2E","primaryBorderColor":"#9148D2","lineColor":"#AA69E9","textColor":"#857F9E","transitionColor":"#AA69E9","transitionLabelColor":"#857F9E","stateLabelColor":"#1E1B2E","stateBkg":"#F2E9FE","compositeBackground":"#F9F5FF","compositeTitleBackground":"#F2E9FE"}}}%%
stateDiagram-v2
  [*] --> QUEUED: checked at the door
  QUEUED --> CHECKING: a worker leases it
  CHECKING --> QUEUED: lease runs out, or a check cannot run
  CHECKING --> DONE: the gates ran
  CHECKING --> FAILED: five tries, or the account or subject went
  FAILED --> QUEUED: sent again with its key
  DONE --> [*]
```

**States.** `QUEUED`, then `CHECKING` (a worker holds it for `LEASE_TIME`, 15 minutes; a lease that
runs out returns it to the queue), then `DONE` (the gates ran: `outcome` PUBLISHED, WAITING or
REFUSED, the `reply`, `claimId`) or `FAILED` (the checks could not run `ATTEMPTS_MAX` = 5 times, or the
account or subject went; nothing was stored). A check that cannot run (the fetcher, the embedding route
or the judge down) is queued again after 30 seconds, doubling each try up to 30 minutes (`retry_delay`).

**The worker** (`kv-contributions`, started and stopped with the other workers by
`infra/deploy/blue_green.sh`) claims one proposal at a time (`SELECT ... FOR UPDATE SKIP LOCKED`,
the subject with the longest wait first; within a subject its
proposers take turns, the one checked longest ago first, and each one's facts keep their order,
decision 0295; `position` counts in that order) and checks up to `--concurrency` (2,
`CONTRIBUTION_WORKERS`, no more than its connection budget carries, decision 0163) at once, never two of the same subject together, so the
duplicate gate sees the first before the second. Each check is `services/fact_proposals.propose_fact_run`
in a savepoint, under the request id `contribution-<proposal id hex>`; the kept sources' passages are embedded once the outcome is stored (`embed_sources`, which commits as it goes);
`python -m app.scripts.contribution_worker --once` checks what is queued and stops.

**Cost at the centre.** The worker's gates, and the research write-back's (below), are thrifty
(`research/gate_thrift.py`): the deterministic gates decide first, and the judge is asked only when
they cannot.
- QUOTES and SOURCE as above; a refusal there spends no model call.
- DUPLICATE: the identical text as above; a held fact at cosine similarity 0.97 or more
  (`VECTOR_TWIN_SIMILARITY`) with the same figures, the same negations and 80 % of the same content
  stems (`TWIN_STEM_OVERLAP`) is refused without the judge; no held fact at 0.8 or more passes
  without it.
- NOVELTY: when every held fact of the field is below 0.75 (`NOVELTY_JUDGE_SIMILARITY`), the fact adds
  to the section without the judge.
- The judge runs first on the cheapest route that may judge: each provider's least priced verified
  model for `EVAL_JUDGE` (`providers/judge_routes.cheapest_judge_models`: OpenAI `gpt-6-luna`,
  Gemini `gemini-3.5-flash-lite`, Anthropic `claude-haiku-5-5`, through `RouteTuning.models`), and only
  when its reply fails the judge's checks (not JSON, off its schema, a pair or candidate left
  unanswered) on the configured route (`later_gates(..., escalate=...)`). The two are one
  `research/judge_ladder.JudgeLadder` (`first`, `escalate`), built by
  `providers/judge_routes.thrifty_judges(principal, request_budget_usd=...)`, whose rungs ask for at most
  16,000 output tokens (`JUDGE_OUTPUT_TOKENS`, decision 0279), so a capped request is estimated at that.
- The site's single form (`POST /api/knowledge/facts`) keeps the gates as they were.

**The cost ledger** (`research/cost_ledger.py`, `services/cost_ledger.py`). Every model call a queued
proposal causes is a `UsageEvent` of the proposer carrying the proposal's request id, and the proposal
keeps its own `modelCalls` and `costUsd`. `GET /api/knowledge/contribution-costs?from&to` (days in
India time, by default the last 7, at most 92; `VIEW_USAGE`, Admin and above) answers `CostLedger
{schemaVersion 1, dayFrom, dayTo, timeZone, days[{day, userId, name, role, proposals (checks
finished), calls, judgeCalls, embedCalls, failures, costUsd}], accounts[{userId, name, proposals,
calls, costUsd}], calls, costUsd}`, days in order and the costliest account first.

| Route | Who | Answer |
|---|---|---|
| `POST /api/knowledge/proposals/facts` | `PROPOSE_KNOWLEDGE` and the terms | body `{facts: [{idempotencyKey?, proposal: FactProposal}]}` (1 to 25); `ProposalBatch`, origin `CONTRIBUTION`; 403 without the terms, 422 malformed |
| `GET /api/knowledge/proposals?limit` | `PROPOSE_KNOWLEDGE` | `ProposalTickets {schemaVersion 1, proposals[]}`, the account's latest (at most 50) |
| `GET /api/knowledge/proposals/{proposalId}` | `PROPOSE_KNOWLEDGE` | `ProposalTicket`; 404 when it is not the account's |
| `GET /api/knowledge/trust-tiers?limit` | `REVIEW_CONTRIBUTIONS` | `TrustStandings {schemaVersion 1, accounts[]}`, every account with a record or a held tier, most accepted first |
| `GET /api/knowledge/trust-tiers/{userId}` | `REVIEW_CONTRIBUTIONS` | `TrustStanding` |
| `PUT /api/knowledge/trust-tiers/{userId}` | `REVIEW_CONTRIBUTIONS` | body `TierUpdate {tier: NEW, ESTABLISHED, PROVEN or null, note?}`; `TrustStanding` |
| `GET /api/knowledge/contribution-costs` | `VIEW_USAGE` | `CostLedger`; 422 for a range that runs backwards or is too long |

Tables (migration `0048_contribution_queue`, row level security on, no grants to the public roles):
`QueuedProposal` (`proposerId` cascading, `kind` `FACT`, `origin` `CONTRIBUTION` or `AGENT`,
`idempotencyKey`, `fingerprint`, `subjectKey` `<kind>:<slug folded>`, `taskKey`, `proposal` JSONB,
`state`, `attempts`, `availableAt`, `leaseUntil`, `startedAt`, `finishedAt`, `outcome` set exactly when
`DONE`, `claimId`, `reply` JSONB, `failure`, `modelCalls`, `costUsd`), `TrustTierOverride` (`userId`
key, `tier`, `note`, `setById`, `setAt`) and `CraftSteward` (`open-work.md`).

## Layout proposals (decision 0101, item 14)

A page layout (`docs/contracts/page-layout.md`) can be proposed by anyone who may propose facts; it
waits in the review queue as kind `LAYOUTS`, and an Admin's approval writes it as the page's next
version.

- `LayoutProposalDraft` (schema version 1, camelCase): `subject {kind craft | family | category,
  slug}`, `baseVersion` (the version the proposer read, 0 when the page has none), `entries[]` (the
  whole layout, each a `PageLayoutEntry`, checked by the layout rules), `note?` (1 to 500 characters,
  why). MCP `propose_page` (`api/mcp_page_tools.py`, scope `contribute`, a write) takes a layout as
  a bundle's part `{base_version, entries, note}`, origin `AGENT`; the route's origin is `CONTRIBUTION`.
- `services/page_layout_proposals.propose_layout`: the subject is found as `get_page` finds it (a
  family asked for as a craft is refused like an unknown slug: 422, or a tool error); a `baseVersion`
  that is not the page's current version is refused (`Refused("stale_layout")`: 409, or a tool error
  naming the current version). An account that reviews layouts (`REVIEW_CONTRIBUTIONS`, Admin and
  above) has its proposal written at once through `page_layouts.store_layout` (audited
  `PAGE_LAYOUT_WRITTEN`) and recorded `APPROVED` with the version; everyone else's waits `PENDING`.
- `LayoutProposalResult {schemaVersion 1, outcome STORED | WRITTEN, proposalId, status, subject,
  baseVersion, version (the written version, null while waiting), pageUrl, message}`.
- Table `LayoutProposal` (migration `0044_contributed_origin`): `proposerId`, `subjectKind`,
  `craftId` or `categoryId` (exactly one, matching the kind), `baseVersion`, `entries` (JSONB),
  `note`, `origin` (`CONTRIBUTION`, `AGENT`), `status` (`PENDING`, `APPROVED`, `REJECTED`),
  `reviewedById`, `reviewedAt`, `reviewNote`, `layoutVersion` (set exactly when approved), with row
  level security on and no grants to the public roles. Who proposed it is kept for moderation only.
- Review (`review-queue.md`): approving writes the next version through `store_layout` as the
  reviewer (audited `PAGE_LAYOUT_WRITTEN` and `review.layout_approved`) while the page is still at
  `baseVersion`, else 409 and the proposal can only be rejected; rejecting keeps the reason
  (`review.layout_rejected`).

## Structure proposals (round 6; debt "Structure still enters by bulk import")

The parts of a curated craft, family or category page that are not plain facts can be proposed one
at a time, each with the fact that states it, and pass the same gates; they wait in the review queue
as kind `STRUCTURE`, and approval writes them into the page index (`CuratedCraft.page`, or
`CuratedCategory.page` for a category) and the rows the page, the generated documents and the dossier
export read. A craft or category without a curated page takes structure too: it is checked against an
empty page that is not stored, and its first approved item starts the page (`started: true`, version 1,
coverage THIN, `services/curated_started.py`), which is not a dossier until one is built for it
(decision 0259). An item whose target the page does not hold (a stage it has no stage for) is still
refused. `GROUP_NAME` (decision 0181) is a community or person a source names, kept only to keep that
name out of AI pictures, which any craft takes and which writes no page.

`StructureProposal` (schema version 1, camelCase): `subject {kind craft | category, slug}` (a craft or
family by slug, merges followed, or a category by slug; decision 0169), `item` (one of the kinds below, by `kind`), `field`, `statement` (20 characters
and up, at most 600 because it becomes a dossier sentence; no personal data), `sources` (1 to 5, each
named once: `{url, title, licence?, language (a language tag such as en or gu-Gujr), quotes [{text,
locator}]}`, every quote with its locator), `taskKey?` (a field or corroboration task of the same page
naming `field`, as for a fact), `note?` (1 to 500 characters), `claimId?` (decision 0268). A `CONFLICT`
item gives no field, statement, sources or task. A `GROUP_NAME` item gives its sources and no field,
statement or task. An item that a held fact of the page's dossier already states gives that fact's id
as `claimId` and no field, statement, sources or task: it rests on that fact, takes the fact's field
and text, and approval writes no new fact; a `CONFLICT` or `GROUP_NAME` gives no `claimId`.

| Item `kind` | Parts | The fact is about |
|---|---|---|
| `STAGE_AFTER` | `stageKey`, `text` (at most 120), `colours` (up to 3 colour words) | the stage's concept |
| `STAGE_WHY` | `stageKey`; `field` one of the dossier's why fields (CHEMISTRY, MATERIALS, PHYSICS, BOTANY, PROCESS) | the stage's concept |
| `NATIVE_NAME` | `text`, `language`, `script?` (ISO 15924) | the craft's concept for `field` |
| `REACTION` | `reactionKind`, `stageKey?`, `reactants` and `products` (1 to 8 `{name, formula?}`) | the stage's concept, else the craft's |
| `BOTANICAL_NAME` | `materialKey`, `botanicalName` | the material's concept |
| `GLOSSARY_TERM` | `term`, `meaning` (at most 600), `language?`, `script?` | a new term concept under the next `W` key |
| `CONFLICT` | `about`, `claimIds` (2 to 6 facts of the page's dossier) | none: no new fact |
| `OPEN_QUESTION` | `question`, `settledBy?` | the craft's concept for `field` |
| `GI_RECORD` | any of `applicationNumber`, `certificateNumber`, `filedOn`, `registeredOn`, `journalIssue`, `proprietors`, `authorisedUserCount` (at least one) | the craft's concept for `field` |
| `ALTERNATIVE` | `materialKey`, `alternativeKey` (another material of the page that can stand in for it) | the material's concept |
| `GROUP_NAME` | `name`, `groupKind` (`COMMUNITY` or `PERSON`) | none: no fact; the name joins the craft's `CraftGroupName` list |

**A category page** keeps no stages, materials, native names or GI record of its own (the category
import stores none), so a category subject takes `REACTION` without a `stageKey`, `GLOSSARY_TERM`,
`OPEN_QUESTION` and `CONFLICT` only; any other item is refused by the model (422). Its facts are the
category's curated facts (`CuratedCategoryClaim`, keys after the category's highest `C` key), its
concepts carry no craft, a glossary term writes no `TermCraft`, an open question joins with no
sub-categories, and a conflict names facts the category's dossier holds.

**Refused before any check (422, or a tool error):** a malformed body; an unknown craft or category; an item the dossier's own models refuse (`services/structure_proposals_dossier.py` builds
the dossier part: language and script patterns, sentence and name lengths, the why fields); an item that
does not fit the page (`structure_proposals_page.target_problem`): an unknown stage or material, a native
name the page already gives in that language, a glossary term or an open question it already holds, a
conflict naming a fact outside the page's claim order (a category's: its curated facts) or one it
already shows, an alternative naming a material the page does not hold or one it already gives, a
`claimId` that is not a held fact of the page's dossier (its `CuratedClaim` or `CuratedCategoryClaim`
marker, a status review has not closed).

**Checks, in order** (`StructureCheck {check, passed, reasons[]}`; a refusal stops the run):

1. `STATED`: every name, colour and number the item gives is in one of the proposal's own quotes (case
   folded, whole words), or with `claimId` in one of that fact's stored quotes (a quote the re-check
   failed does not count): the native name, the term, the botanical name, each reactant and product by
   name or formula, each colour word, and of a GI record its numbers, journal issue, proprietors, the
   count of authorised users and the year of each date, and a group name. Nothing is fetched when it
   fails.
2. `QUOTES` and 3. `SOURCE`: the fact gates of the same name, on the statement and the sources (a group
   name is gated as its own statement).
4. `SUPPORT`, where the item's origin's mode is not `OFF`: the fact gate of the same name on the
   statement and the quotes that passed; under `HOLD` an item it fails stays `PENDING` for review and
   is never approved at once, under `REFUSE` it is refused here (decision 0278).
5. `DUPLICATE` and 6. `NOVELTY`: the fact gates of the same name, on the statement against the facts the
   craft or category holds, with the same embedder, judges and thrift as gates 4 and 5 of a proposed fact
   (above), except that a word-for-word twin is looked for in every field, not only the statement's
   (decision 0268). When `DUPLICATE` refuses because a held fact of the page's dossier says the same and
   that fact's quotes hold what the item names, the item rests on that fact instead: the check is
   recorded as `HELD` and the proposal's `claimId` is that fact. A twin outside the dossier, or one whose
   quotes do not hold the item's names, is refused as a fact would be, the reason naming the fact.

With `claimId`, the checks are `STATED` and `HELD`, nothing is fetched, and no gate runs on a sentence.
A group name runs no `SUPPORT`, `DUPLICATE` or `NOVELTY`, since it is no fact. A `CONFLICT` has no checks.

The facts approved before decision 0268, which passed only `QUOTES` and `SOURCE`, are checked once by
`python -m app.scripts.recheck_structure_facts` (`services/structure_recheck`, decision 0275): every fact
an approved proposal wrote with a `QUOTES` row and no `DUPLICATE` or `NOVELTY` row passes gates 4 and 5
against the facts its craft or category held before it was written, with the worker's embedder, judges
and thrift; `--write` records the outcomes and changes nothing else, and a fact it refuses is healed
through the review path (decision 0268).

**Placement.** Passed: the fetched pages are kept (`keep_document`, a new page marked `CONTRIBUTION`
with the proposer) and the proposal is stored `PENDING`, or written at once (`APPROVED`) when the
proposer is a Professor, Admin or Master Admin (the role read from the account row). Refused: stored
`REFUSED` with its checks for audit, nothing kept. A claimed task is completed when the checks pass and
given back when they refuse, as for a fact.

**Approval** (`services/structure_proposals_write.write_structure`, the page row locked) re-checks that
the item still fits the page (409 otherwise, and the proposal can only be rejected). An item resting on a
held fact (`claimId` set when it was proposed) writes no fact: it is refused with 409 when that fact is
no longer a held fact of the dossier, and otherwise joins the page index on that fact as below (a
glossary term still gets its concept). Any other item:

- the fact becomes a curated fact of the dossier: claim id `curated_id(slug, C<next>)` (the next key
  after the craft's highest `C` key, three digits), `APPROVED` at `PROVISIONAL`, origin `CONTRIBUTION`,
  `createdById` the proposer, a `CuratedClaim` marker with the key and field, one `CandidateCheck` per
  QUOTES, SOURCE, DUPLICATE and NOVELTY outcome, a `ReviewEvent` by the reviewer, and its place at the
  end of the page's claim order;
- each quote is a `ClaimSource` found by `curation` (the dossier's own citation; the channel stays on
  the proposal's `origin`), id `claim_source_id(slug, key, S<key>, quote)`, from a source the dossier
  keeps: the page's one record (decision 0284), its own key when the dossier keeps it, else marked
  `externalIds.curation <slug>:S<key>` with the proposal's language and access `OPEN`, else, when
  another dossier keeps the page, cited as it is under `S<key>`; `<key>` is the one the dossier in git
  gives the same work, or the next after every key its records and git use;
- the item joins the page index under the next key of its letter (`R`, `W`, `O`, two digits): a stage's
  `after` or `whyClaimId` (replacing what was there), a native name, a reaction (on a stage, also its
  stored `Reaction` row `curated_id(slug, reaction, R<nn>)` with a `ReactionCitation` per quote of its
  fact, as the import writes it, and the entry's `reactionId`), a botanical name with its fact added to
  the material's, a glossary term (also its shared glossary entry: the `Term` keyed by the term's slug,
  its `TermCraft` and `TermConcept` links, the entry's `termKey` and the term's stored English summary;
  decision 0162), a conflict (both facts marked `sourcesDiffer`, with its `about` as their `differsOn`), an open question, an alternative
  (on the material's `alternatives` with its fact, and a `CONTRASTS_WITH` `ConceptEdge` from the
  material's concept to the alternative's carrying the fact as its `claimId`, id
  `curated_id(slug, alternative, <material>, <alternative>)`, as the import writes it); a GI record writes `CraftGiRecord`
  (the parts given replace, proprietors and facts are added); a concept missing for the fact is created
  as the import would (`curation:<slug>:craft:<FIELD>` or `curation:<slug>:W<nn>`);
- the proposal is `APPROVED` with the reviewer, the time, the note and `claimId`, audited
  `review.structure_approved`; a rejection keeps the reason, audited `review.structure_rejected`.

A `GROUP_NAME` is approved without the page: it writes one `CraftGroupName` row (origin `PROPOSAL`, the
proposal's id, the first quote that states the name with its source's title and address, `nameKey` the
case-folded name; a name the craft already lists is kept once), no fact, no page entry and no export,
refreshes no page, and the import's held-approval check passes over it since it holds no fact. The list
is read only by the AI picture checks (`media.md`, The claim set and prompt) and by reviewers.

Exporting the dossier afterwards gives the new fact, its quote and its source under their keys, and the
item under its key (`tests/db/test_structure_export_db.py`); importing that export again moves the
fact's quotes to the dossier's own source rows.

`StructureProposalResult {schemaVersion 1, outcome STORED | WRITTEN | REFUSED, proposalId, status,
kind, subject, claimId, checks[], pageUrl, message}`; `claimId` is the held fact an item rests on from
the moment it is proposed, else the fact approval wrote. A refused proposal is a 200 whose checks say
why.

Table `StructureProposal` (migration `0047_structure_proposals`; `categoryId` and a nullable `craftId`,
exactly one set, the `ALTERNATIVE` kind since `0092_readings_layers_categories` and `GROUP_NAME` since
`0099_craft_group_names`): `proposerId`,
`craftId`, `categoryId`, `kind`,
`item` (JSONB), `field`, `statement`, `sources` (JSONB: each with its quotes, language and the kept
`sourceId`), `checks` (JSONB), `taskKey`, `note`, `origin` (`CONTRIBUTION`, `AGENT`), `status`
(`PENDING`, `APPROVED`, `REJECTED`, `REFUSED`), `reviewedById`, `reviewedAt`, `reviewNote`, `claimId`
(the held fact an item rests on, set when it is proposed; else the fact its approval wrote),
row level security on and no grants to the public roles.

| Route | Body | Answer |
|---|---|---|
| `POST /api/knowledge/structure` | `StructureProposal` | 200 `StructureProposalResult` (origin `CONTRIBUTION`); 401 or 403 without the capability or the terms; 422 malformed; 409 when an at-once write meets a moved page or a source named by DOI elsewhere; 429 when the limit is spent; 503 when the fetcher could not run |

MCP `propose_structure` (`api/mcp_structure_tools.py`, in `STRUCTURE_TOOLS`), scope `contribute`,
`readOnlyHint false`, arguments `{proposal: StructureProposal}`, origin `AGENT`; refusals are tool
errors. Approving a structure proposal, at once or from the queue, refreshes the craft's or the
category's signed-out pages (`review-queue.md`, Refreshing signed-out pages). A page bundle
(`propose_page`) carries a craft's structure only; a category's is proposed on its own.

## Section proposals (decision 0250)

A field's written section, its prose, is proposed as a part of a page bundle or draft
(`propose_page`; `open-work.md`, Page bundles), never on its own: `sections [{field, sentences
[{text, claim_ids}], note?}]` (`research/section_proposals.SectionPart`), one a field and at most
16, 1 to 24 sentences in order, each of 1 to 1,000 characters citing 1 to 8 stored facts by id, each
once. A section cites stored facts only, never a bundle's `fact:N`. Each sentence meets HELD, FIELD
and STATED in order, stopping at the first that refuses it, and then FAITHFUL; a refused sentence is
left out alone and returned with its reasons, each naming its sentence, and the sentences that pass
are kept (decision 0262, `services/section_gates.gated_section` and `faithful_read`):

1. **HELD.** Every cited fact is held by the page (`page_held_facts.held_claims`, the test a
   borrowed figure meets) and shown to readers (a visible fact not held for a failed quote).
2. **FIELD.** Every cited fact names the section's field as its primary or a secondary field.
3. **SENTENCES.** The count of the sentences kept, never a refusal: a section of one sentence is
   kept as one of twenty (decision 0262).
4. **STATED.** The composer's prose checks (`section_blocks.prose_problems`): every cited fact is a
   fact, not a hypothesis, and no figure, formula, month, season, place or river is stated that the
   cited facts and their quotes do not state.
5. **FAITHFUL.** The novelty judge's question (`candidate_judge.novelty_request`) asked of each
   sentence against the texts of the facts it cites, and read for its `newDetails` alone
   (`parsed_new_details`): a sentence passes exactly when the judge lists nothing it says that its
   facts do not, whether or not the judge calls a detail specific. A sentence that restates the
   fact it cites, once case and final stops are folded, is not asked. The judges are the thrifty
   ladder (`providers/judge_routes.thrifty_judges`): each provider's cheapest priced model first,
   the default route only for an unusable reply. A judge that cannot be reached (it fails, is
   missing or is out of budget) refuses nothing: the section is stored with FAITHFUL not passed and
   the reason, held for a reviewer even from an account that reviews sections.

`preview_page` runs the first four, the same functions `propose_page` runs
(`services/section_proposals.checked_section`, `refusal_message` and `left_out`, decision 0254), and
draws the kept sentences in place of the field's published section, the draft's new facts after
them, naming every sentence it left out and why; a section none of whose sentences passes is
refused with the words the confirm would store. The judge, a model call, runs when the page is
proposed.

`propose_page` stores every checked section as a `SectionProposal` (migration
`0125_section_proposals`: `proposerId`, `craftId` or `categoryId`, `field`, `sentences`, `checks`,
`taskKey` (the SECTION task of the page and field, `SECTION:<subject>:<slug>:<FIELD>`), `note`,
`origin` `CONTRIBUTION` or `AGENT`, `status`, `reviewedById`, `reviewedAt`, `reviewNote`,
`sectionId`), row level security on and no grants to the public roles, and reports the part:

| Case | Status | Part outcome | Message |
|---|---|---|---|
| No sentence passed | `REFUSED`, kept for the record | `REFUSED` | every sentence's reasons |
| Some or all passed, the judge read them, a Professor's, Admin's or Master Admin's account | `APPROVED` | `ACCEPTED` | written at once, naming any sentence left out |
| Some or all passed, any other account, or the judge could not be reached | `PENDING`, in the review queue as `SECTIONS` | `ACCEPTED` | stored for review, naming any sentence left out |

The stored sentences are the kept ones and its checks theirs; the outcome also carries
`refusedSentences [{number, text, check, reasons}]`, each left-out sentence by its place in the
proposed section.

Each section counts against `STRUCTURE_PROPOSALS`. A pending section hides its SECTION task from
other contributors (`open_work.proposed_tasks`). Approval, at once or from the queue
(`review-queue.md`, Sections), checks HELD, FIELD and STATED again (`stale_section` when the page
has moved on), writes the section as the field's next `ArticleSection` version, `PUBLISHED`, with
`writtenByKind` `USER`, `writtenById` the proposer and the reviewer and time, supersedes the one it
replaces (kept in the record), completes the proposer's reservation of the task and refreshes the
page's signed-out views. The dossier import's rebuild (`publish_section`, `retire_sections`) leaves a
section a person wrote and a reviewer approved standing. Rejection keeps the published section and
the reason. A dossier carries the reviewed sections and restores one only where the database holds
none (`dossier-export.md`, Reviewed sections; decision 0251).

**Following a section** (decision 0251). `get_proposal` with the section part's `proposal_id` (the id
`propose_page` reported) reads `SectionTicket {schemaVersion 1, proposalId, kind SECTION, status
(PENDING, APPROVED, REJECTED or REFUSED), subject {kind, slug}, field, sentences [{text, claimIds}],
checks [{check, passed, reasons}] (every check run, in order), taskKey, note, proposedAt, reviewedAt,
reviewNote (the reviewer's note on an approval, the reason of a rejection, or "approved at once" for an
account that reviews sections), section {version, status, pageUrl} (the `ArticleSection` it became,
once approved, with its status now: `PUBLISHED`, or `SUPERSEDED` once a later section replaced it),
message}` (`research/section_proposals.SectionTicket`, `services/section_tickets.py`). A contributor
reads only its own; an Admin or Master Admin any; another id is read as a fact proposal's, and one
neither holds is the same tool error as an unknown fact proposal. A fact's ticket is unchanged; the
two are one result, `FollowedProposal`, told apart by `kind`.

## Source proposals (round 7)

A fact that lost its quotes (held from its page by the nightly upkeep, `nightly-upkeep.md` 1a), one
whose quote failed, one resting on a rotten link or on a single source is repaired on the fact
itself: a new source with quotes that state it, never a restated fact (the duplicate gate would
refuse the restatement, and two facts would say one thing).

`SourceProposal` (schema version 1, camelCase): `claimId` (a shown, open fact), `sources` (1 to 5,
each named once by canonical URL: `{url, title, licence?, quotes [{text, locator?}]}`, as for a fact),
`taskKey?` (a `RESOURCE_FACT`, `CORROBORATE_FACT`, `FIND_ANOTHER_SOURCE`, `SECOND_SOURCE` or
`DEAD_SOURCE` task; another kind is malformed, `research/source_proposals.source_task_problem`).

- **Refused before any fetch** (a tool error): an unknown fact or one not shown (`DRAFT`, rejected,
  retracted, superseded or withdrawn, or not open); a quote the fact already cites; a task key whose
  task is not open now, or that lists other facts than this one (`services/source_proposals.task_problem`;
  a task that lists fewer ids than its count lets any fact through, a `DEAD_SOURCE` task the facts
  citing one of its sources).
- **Checks**: the `QUOTES` and `SOURCE` gates of a fact, run on the fact's own statement with the new
  sources (`candidate_gates.first_gates`). A figure of the statement may be carried by a new quote or by a
  quote the fact already holds that has not failed its check (decision 0303); each new quote is still found
  word for word in its own source, and a figure no held or new quote carries refuses. The duplicate and
  novelty gates do not run: the statement is already held.
- **Passed**: each fetched page is kept (`keep_document`, a new page marked `CONTRIBUTION` with the
  proposer) and each quote becomes a `ClaimSource` with `quoteCheck PASS`, `checkedAt` now and `foundBy`
  the origin (`AGENT`), at once: the statement was reviewed when it was published and every quote is
  found verbatim by our fetcher, the same proof the nightly re-check trusts. A held fact is no longer
  held and returns to its pages, which are refreshed after the commit. Audited
  `knowledge.source_added` (actor, the fact, the kept sources, the origin).
- **Refused at a gate**: nothing is stored; the reply carries the gate's reasons.
- A claimed task is completed when the quotes pass and given back when they refuse, as for a fact.
- Counted against the account's `FACT_PROPOSALS` hour (a source costs a fetch like a fact).

`SourceProposalReply {schemaVersion 1, outcome ADDED | REFUSED, claimId, quotesAdded, held, gates[],
message}`. MCP `propose_source` (`api/mcp_source_tools.py`, in `SOURCE_TOOLS`), scope `contribute`,
`readOnlyHint false`, arguments `{proposal: SourceProposal}`, origin `AGENT`; an outage is a tool error
asking to call again. There is no site route yet: contributions of this kind arrive over MCP.

## Supplied sources (round 7, decision 0110)

A source the contributor's AI can read and our fetcher cannot (a paywalled paper through the
contributor's subscription or library, a book or PDF they hold, an archive, a site that refuses the
fetcher) is supplied with its text, and the gates read that text instead of fetching it.

`SupplySource` (schema version 1, camelCase; MCP `supply_source` takes the same names in snake_case):
`identity {doi?, isbn?, url?, title (3 to 500), authors[] (up to 20), year?, publisher?, kind (PAPER,
BOOK, BOOK_CHAPTER, WEB_PAGE, ENCYCLOPEDIA, DATASET, GI_JOURNAL, GOVERNMENT_REPORT or OTHER), language}`
(at least one of DOI, ISBN and url; a DOI is folded to lower case, an ISBN-10 or 13 is checked and kept
as ISBN-13), `access {how (SUBSCRIPTION, INSTITUTION, OWN_COPY, ARCHIVE or BLOCKED_SITE), accessedOn
(not after today), note?}`, `licence?` (the source's own), and exactly one of `passages` (1 to 300, each
`{text (20 to 8,000), locator (1 to 200)}`, each once, 1,000,000 characters together), `text` (200 to
1,000,000 characters) or `upload` (`pdf` or `text`).

- **Identity** (`services/supplied_sources_identity.py`): the title is searched in OpenAlex, Crossref
  and Semantic Scholar in that order (five results each, stopping at the first match). With a DOI only
  an equal DOI matches; otherwise the same title words (or one a prefix of the other from four words),
  the year within one when both give it and a shared author surname when both name authors
  (`research/supplied_sources.matching_work`). An index that fails is skipped; with no contact email
  configured nothing is looked up.
- **Grade** (`supplied_grade`): a confirmed work takes the index's grade (paper, book, chapter A;
  preprint, thesis, report, dataset B; other C), and B becomes C without a named author; a work found
  nowhere is C with a named author or publisher and D otherwise, with the reason stored.
- **Cite url** (`cite_url`, `cite_key`): `https://doi.org/<doi>` (the confirmed DOI when none was
  given), else the canonical url, else `https://openlibrary.org/isbn/<isbn13>`. The reply's
  `citeAs {url, title, licence}` is what a fact's source names.
- **Upload slot**: `upload` stores the source `AWAITING_FILE` with a slot token (`kvss_` and 32 random
  bytes; only its SHA-256 is kept), valid 30 minutes, at `PUT /api/knowledge/supplied-sources/slots/
  {token}` (no session, counted as an anonymous read): a PDF (read with pypdf in a worker thread, two at
  a time, the first 1,000 pages within the fetcher's 100 MB decompression guard, refused when
  encrypted, and refused when its text layer reads as noise, as the fetcher's is (decision 0272); a PDF
  with no text layer is read page by page through the vision route, each page's
  largest picture at most 2,000 pixels a side, four at a time, by the transcribing prompt of
  `providers/scan_reading`, as the supplier's spend; decision 0260) or UTF-8 text, at most 100 MB, cut
  to 1,000,000 characters. The slot is single
  use and stops when the supplier's sessions end, the account goes or it loses the capability (404
  unknown, 410 used, expired or changed account, 413 too large, 422 unreadable). Without the API origin
  configured an upload is refused and the text is asked for instead.
- **Malware scan**: a file sent to the slot is scanned before its words are read (decision 0241), and
  `passages` or `text` given in the call are scanned whole, as they are kept, before the identity is
  looked up or anything is stored (decision 0245); a found signature is refused by its name and a
  scanner that does not answer refuses the call too, so nothing unscanned is kept.
- **Limits**: supplying counts against the hour's `FACT_PROPOSALS`, like a source proposal; an account
  below Professor holds at most 300 supplied sources (`SUPPLIED_HELD_MAX`, a storage bound on each
  supplied text); a Professor and above holds any number.

`SuppliedSourceReply {schemaVersion 1, suppliedSourceId, state READY | AWAITING_FILE, citeAs, grade,
gradeReason, confirmed {index, workId, title, doi, year, authors} | null, characters, passages,
textSha256, upload {uploadUrl, uploadMethod PUT, uploadTypes, uploadMaxBytes, expiresAt} | null,
message, nextStep}`; over MCP also `draftId` (the draft it joined, when `draft_id` was given) and
`notices`.

**The gates' branch** (`services/candidate_sources.read_source` with `proposer_id`): for a fact (direct
or queued), a structure item or a source proposal, a source whose cite key equals a READY supplied
source of the same proposer is not fetched. The QUOTES gate reads every READY supply of that source by
that proposer, joined by a pilcrow on its own line so no quote spans two passages, and its passing
reasons add "<url>: text supplied by the proposer, read through ... on <day>, is held privately for
reviewers as supplied source <id>"; a missing quote is "not in the text supplied for it". The SOURCE
gate takes a stored source's grade (the lowest of its work's records), else the supplied grade; no
licence is read from the text. Another account's supplied text is read only as the QUOTES gate's
fallback above: once a passing fact has linked it to a stored source (`SuppliedSource.sourceIds`), it
stands in for that source's page when the page cannot be read and the proposer supplied nothing, to
check quotes and nothing else (decision 0283). Its words never reach the proposer: `read_source`
shows no passage of it, no `foundAt` and no nearest run, `check_answer` never offers it, and a fact
citing it is kept under the stored record with nothing of the text stored.

**What is kept**: a passing fact's supplied source becomes a link-only `Source` (`keep_supplied`: the
DOI or url, title, authors and the grade as reliability, no chunks, marked `CONTRIBUTION` with the
proposer) whose id joins `SuppliedSource.sourceIds`; its quotes are `ClaimSource` rows without a chunk,
so readers see the short quote and its citation as for every source with no passages (when the same
source also holds a fetched text kept for researchers, its quotes follow that text, decision 0121),
and the text never reaches retrieval, answers or exports. `GET /api/knowledge/supplied-sources/{id}` (`SuppliedSourceView {id,
state, citeUrl, identity, access, licence, grade, gradeReason, confirmed, characters, textSha256,
passages[], text (whole texts only), createdAt}`, `private, no-store`, `noindex`) answers its supplier
and reviewers (`REVIEW_CONTRIBUTIONS`), 404 for anyone else.

**In the review queue**: a fact's source supplied by the fact's proposer carries `supplied
{suppliedSourceId, access, accessedOn, grade, confirmedBy, textSha256, characters}` (absent otherwise),
and the review card says the text was supplied, how and when it was read, whether an index found it,
and its length and hash. Trust tiers and the review switch apply unchanged.

Table `SuppliedSource` (migration `0052_drafts_and_supplied_sources`, row level security on, no grants
to the public roles): `userId` (cascading), `userTokenVersion`, `state`, `citeUrl`, `title`, `doi`,
`isbn`, `identity` and `confirmation` (JSONB), `accessKind`, `accessedOn`, `accessNote`, `licence`,
`grade`, `gradeReason`, `passages` (JSONB), `text`, `textSha256`, `fileSha256`, `characters`, `upload`,
`slotHash` (unique), `slotExpiresAt`, `sourceIds`; READY exactly when the text and its hash are held, a
slot hash exactly with its expiry; indexes on `(userId, citeUrl)` and `(userId, createdAt)`.

## Citations and their passages (decision 0121)

Every writer that stores a quote (a proposed fact, a structure item, a source proposal, the research
write-back) keeps the fetched page first (`live_source_store.keep_document`) and then links the quote
to the passage that holds it (`live_source_store.chunk_for_quote`): one passage, else two neighbouring
passages of the same access, linked to the first with both paragraphs as its locator
(`retrieval.md`, The passage that holds a quote). Who may then read the quote follows its page, never
the absence of a link: a linked quote follows its passage, an unlinked one the most closed passage of
its source, and an unquoted citation shows no words and is read by everyone; a verified short quote
is read by everyone whatever its passage's access, unless its passage or source is restricted
(`retrieval.md`, Who may read a citation).

`keep_document` stores a page's passages when the source has none, when a live-research source is
read in full or had only an abstract, and, since decision 0121, when any other source (a curated or
contributed one) is read in full: its earlier passages are replaced by the full text with the page's
own access. Re-reading never moves or hides what earlier citations rest on: every quoted citation of
the source is re-linked to the passage that holds its quote now, and one that everyone could read
before keeps a public passage of exactly its quote (`retrieval.md`, Re-reading a source). So a curated
quote stays on its page, and a new short quote of a closed page is shown as a quotation while the
page's text stays for researchers.

## Pages follow their facts (round 7)

A fact that changes what a page shows refreshes the page's signed-out copy at once, through the
revalidation route of `review-queue.md` (`services/claim_pages.refresh_claim_pages`: the fact's page
owners by `page_revalidation.claim_owners`, then `refresh_pages`), always after the commit:

| The fact | Where |
|---|---|
| published by a proposal (`PUBLISHED`, at once or unreviewed), with the facts it differs from | `api/proposal_deps.proposed`, for the route and a fact part of `propose_page`; `services/contribution_queue_worker.work_on`, for `propose_facts` |
| written or re-found by a live research write-back (written ones only when the switch shows them) | `services/research_write_back.store_live_research` |
| approved, raised, rejected or retracted in the review queue | `services/review_queue_refresh.refresh_after_decision` (every fact decision) |
| held or lifted by the nightly upkeep | `services/upkeep_healing.heal` |
| given a new source | `api/mcp_source_tools.source_proposed` |

The page stamp moves with the fact's row (`Claim.updatedAt`, `ClaimSource.updatedAt`), so the refreshed
page is rebuilt from the database on its next read; the nightly 60-page rebuild stays for the backlog.
Without the secret nothing is sent and the pages refresh on their daily schedule.

## The research write-back

`services/research_write_back.store_live_research(..., judge=None)` runs each new claim (one
whose dedupe id is not yet stored) through the same gates with origin `RESEARCH`, using the
documents the research already fetched for gate 1 and the evidence items' grades and licences
for gate 2. Its `judge` is the worker's `JudgeLadder`, and its later gates are the worker's thrifty
ones (`write_back_gates.write_back_later_gates`, with `GateThrift()`): an answer's write-back
(`answer_routes.answer_models`, on the optional principal) and the coverage job's (under its day
budget) ask the cheapest judge first and the configured `EVAL_JUDGE` route only for a question
the cheap reply leaves unusable; a glossary term's write-back is given the reader's embedder and
`thrifty_judges` (`api/routes/terms.term_lookup`, decision 0275), so it runs SUPPORT, DUPLICATE and
NOVELTY as an answer's does, and a voice turn's and an artisan turn's write-back have no judge, so they
run no SUPPORT check and their duplicate gate refuses identical texts only. Where the `RESEARCH` mode of
SUPPORT is not `OFF` and a judge is given, SUPPORT runs on every claim the first two gates passed, in one
request (The SUPPORT gate's modes above): a claim it fails under `HOLD`, or that the judge could not
check under any mode, is written `DRAFT` and held like a held write-back below, never released by a
later write-back; under `REFUSE` it is refused like any gate. A claim already held is re-found as before (new citations, a level raised from
hypothesis), with no gates. A refused claim is not written, and its sentence keeps no claim: the
write-back's `skipped` list carries the gate and its first reason, and an answer never cites a held
fact under the writer's wording (decision 0124). Only the glossary's term summary, which shows a
held fact's own text and citations, still takes the identical held fact a refusal names. A written
claim's checks, its vector and its field (the section's, see research.md) are stored; its status
follows the switch for `RESEARCH`.

Research never writes back a fact review closed (decision 0124). A claim whose dedupe id is a fact
now `REJECTED`, `RETRACTED`, `SUPERSEDED` or `WITHDRAWN` (`candidate_store.CLOSED_STATUSES`), or
whose text after the two first gates is the identical text of the subject's closed fact, or a closed
fact at cosine similarity 0.97 or more with the same figures, no negation between them and 80 % of
its content stems (the vector twin rule above), in any field, is refused at the duplicate gate with
the reason `fact <id> says the same and review closed it as <status>; research never writes a
closed fact back`, before any judge is asked. It gains no citation and is never shown instead.
Statements are embedded once per write-back, for the closed-fact check and the later gates both.

Before the gates, a write-back is filed under the craft its sentence or its source names
(decisions 0135 and 0136, research.md, The writer and the coverage job). The filing reads the
sentence, its passing quotes, the passage each quote sits in, then the cited sources' titles,
and the first that names something decides: a fact goes under the craft researched (or a
compared one) it names in whole words (its name, aliases, native names or GI place), under
another catalogued craft it names instead (by its full name, a longer alias, a native-script
alias or a one-word alias that is neither an ordinary English word, such as casting, nor a word
three or more crafts' names share; decision 0144), and nowhere when it names two of the compared crafts,
several other crafts, or a place outside India or another culture's practice as where the practice is.
A place abroad named only as a material's origin, as where goods went or were found, or as the
present country of a historical site of undivided India the text names (Badakhshan's lapis at
Ajanta, carnelian found in Sudan, Chanhu-daro in Pakistan) refuses nothing, so the next level is
read, and a sentence it leaves unnamed is held rather than given to the family (decision 0159). The
craft researched is never named by an ordinary English word of its own name (casting for Metal
Casting). Only after every
level does a fact naming nothing go to its craft family's science (the shared concept named as
the category, which a craft's scope reads, decision 0122) when it is chemistry, physics or
materials. Research for any craft is filed by the same levels and naming rules: a fact naming one
catalogued craft goes under it, one naming several or a practice abroad nowhere, and one naming
neither on the shared concepts, which a craft's search reads once the concept graph links them to
it (decision 0188). A refused sentence is in the write-back's `skipped` list with its reason, which the
answer's write-back logs. The text the write-back stores is storable text
(`research/storable.storable_text`).

**Held write-backs** (decision 0136). A sentence that names no craft, or a place of India but
no craft of it, and is not family science, is not dropped: it goes through the same gates under
the craft researched, its suggestion, and is stored `DRAFT` (hidden, never read by retrieval or
shown to a reader) whatever the `RESEARCH` switch, with a `ReviewEvent` by `live_research_held`
whose note names the reason and the suggested craft. It waits in the review queue as a researched
fact of that craft; it keeps no claim on the answer's sentence and refreshes no page. A
reviewer's one decision files it: approve files it under the suggested craft, approve with
`craft` files it under another, approve with `family` files it under that family's science
(review-queue.md, Decisions), reject drops it; the Review page shows the hold's reason. A held
sentence that another sentence of the same answer files is one filed fact, and one a later answer
files under the craft it was held for leaves the hold at the switch's status, with a `ReviewEvent`
by `live_research` (decision 0159).

**Family science is its family's** (decision 0136). A family-science write-back carries its
family's category (`ClaimWriteBack.categorySlug`): its dedupe key is the category's, so the same
general sentence found for two families is one fact per family, and its duplicate and novelty
gates and its closed-fact check read that category's facts (`candidate_store.FactSubject` of kind
`category`, `owner_subject`), not every shared fact. Every other gate is unchanged.

**Stored passages** (decision 0144). A sentence may cite a stored passage, a passage of a source a
visible fact already cites, offered to the composer in its own words. Its write-back is a fact of
that passage's own `Source`, never a new source: the citation's evidence is named from the source
row (its https address, else its DOI link, its reliability as the grade, its licence and reading
date), so the writer re-finds that row, and its quote is the span the sentence quotes, checked
against the stored passage (`PASS`) and linked to the passage that holds it, whose access decides
who may read it (Citations and their passages, above). It is filed by the same ladder (the
sentence, its quote, the paragraph of the passage around the quote, the source's title), so a
passage about another craft files its fact under that craft, and passes the same gates under the
same `RESEARCH` switch (`IN_REVIEW` under `AUTO`); a source with no https address and no DOI, or
no reading date, is not cited. Answers offer `PUBLIC` passages only; a hybrid voice turn offers
those its reader may read, writes back a sentence citing one before it is spoken, with
`foundBy` `VOICE` and no `answerId` (the turn's `Answer` row is written after it is spoken, and
lists the fact among its claims).

Every write-back goes through `research_write_back.write_through_gates` (round 7): the answer's, the
voice turn's and the coverage enrichment's (`store_live_research`) and the glossary term's
(`term_store.SqlTermStore.write_back`, with the reader's embedder and thrifty judges, decision 0275); no path writes a live-research claim without its checks. The write-backs stored before
the gates (production showed every write-back of the 14 days to 2026-11-20 as `APPROVED` with no
`CandidateCheck` rows) are re-checked read-only by
`python -m app.scripts.write_back_report --gate-less` (`services/write_back_audit.py`): for each
`LIVE_RESEARCH` claim of the window with no checks, the quote gate against the text kept for its
sources, the source gate with the stored grade and licence, and the identical-text duplicate check
against the subject's held facts; it reports `claims`, `byStatus`, `wouldPass`, `wouldBeRefusedAt`
and the first 50 with their verdicts, and writes nothing.

**The filing report** (decision 0136). `python -m app.scripts.write_back_filing [--answer <id>]
[--since <YYYY-MM-DD>]` (`services/write_back_filing_store.filing_report`, the rows and lines in
`services/write_back_filing`) reads the live-research facts (a `ClaimSource.foundBy` of `ANSWER`,
`BACKGROUND` or `VOICE`, at most 500, oldest first), re-runs today's filing on each fact's
statement, its passing quotes, the passage of each quote in its stored chunk and its sources'
titles, for the craft its answer researched (else the craft it is under), and prints one JSON line per fact
(`claim, status, checked, is, would, why, text`: `is` and `would` are `craft:<slug>`,
`family:<category slug>`, `held:<slug>`, `shared`, `refused` or `unknown`) and a summary line
(`claims, moves, held, refused, unknown, unchecked` with the ids of the facts that have no
`CandidateCheck` rows). It writes nothing; a reviewer re-files or rejects what it lists.

Without a judge (the default until the callers pass one), the duplicate gate refuses only
identical texts and records that no judge compared the close facts, and the novelty gate is
recorded only when it needs no judge. When the embedding route fails, the closed-fact check and the
duplicate gate match identical texts only; when the duplicate judge fails, the later gates fall back
to the identical-text check, and when only the novelty call fails, novelty is left unjudged and the
duplicate verdicts already given stand (`write_back_gates.write_back_later_gates`, with
`later_gates(..., novelty_failure=NOVELTY_LEFT_UNJUDGED)`), so a fact the judge found the same is never
written. Each is logged and none fails the answer. A proposal's gates raise a failed judge call
instead of passing it over (`NOVELTY_FAILURE_RAISED`, the default).

## Versioning

`FactProposal` and `ProposalReply` carry `schemaVersion 1`. A change that removes or renames a
field, or changes its meaning, is a new schema version.

## How this document is kept true

| Claim | Kept true by |
|---|---|
| The gates, their order, reasons and the judge's replies | `backend/tests/knowledge_writes/test_candidate_gates.py`, `test_gate_orchestration.py`, `test_judge_and_contract.py`, `backend/tests/write_back/test_novelty_failure.py` (a failed novelty call), and a PDF described by its first page: `backend/tests/research/test_front_page.py`, `backend/tests/sources/test_pdf_front_page.py` and `backend/tests/db/test_producer_authors_db.py` |
| The review switch and placement | `backend/tests/knowledge_writes/test_review_switch.py` |
| The SUPPORT gate: its words checks, the verdict from its parts, the escalation, its modes, `read_source`'s test, the paths it covers and the bulk re-check | `backend/tests/knowledge_writes/test_fact_support.py`, `test_support_gate.py`, `test_support_placement.py`, the support cases in `test_judge_eval.py`, `backend/tests/mcp/test_lookup_support.py` and `backend/tests/db/test_support_gate_db.py` |
| A proposal's task key | `backend/tests/knowledge_writes/test_fact_task_key.py` |
| The routes, refusals and the reply | `backend/tests/knowledge_writes/test_knowledge_writes_routes.py` and `backend/tests/db/test_fact_proposals_db.py` |
| Sources differ, set and settled | `backend/tests/knowledge_writes/test_sources_differ.py`, `backend/tests/db/test_review_queue_decisions_db.py`, `test_sources_differ_db.py` and `test_held_write_backs_db.py` |
| Trust tiers | `backend/tests/contribution_scale/test_trust_tiers.py` and `backend/tests/db/test_trust_tiers_db.py` |
| The queue, its keys, states and retries | `backend/tests/contribution_scale/test_queue_rules.py`, `test_contribution_routes.py` and `backend/tests/db/test_contribution_queue_db.py` |
| The thrifty gates and the cost ledger | `backend/tests/contribution_scale/test_gate_thrift.py` and `backend/tests/db/test_cost_ledger_db.py` |
| The hourly limits | `backend/tests/mcp/test_proposal_limits.py`, `backend/tests/test_allowances.py` and `backend/tests/db/test_shared_allowances_db.py` |
| Layout proposals | `backend/tests/layouts/test_layout_proposal_rules.py`, `test_layout_proposal_routes.py` and `backend/tests/db/test_layout_proposals_db.py` |
| Structure proposals and what approval writes | `backend/tests/structure/`, `backend/tests/db/test_structure_proposals_db.py`, `test_structure_writes_db.py` `test_structure_export_db.py` and `test_structure_recheck_db.py` |
| Section proposals, their checks and what approval writes | `backend/tests/sections/`, `backend/tests/db/test_section_proposals_db.py` and the faithful cases in `backend/tests/knowledge_writes/test_judge_eval.py` |
| A section followed with `get_proposal` | `backend/tests/db/test_section_tickets_db.py` (waiting, approved with the section it became, rejected with its reason, refused with its check, written at once, another contributor refused and an Admin reading any, an unknown id read as a fact's) and `backend/tests/mcp/test_mcp_fact_tools.py` |
| Source proposals | `backend/tests/db/test_source_proposals_db.py` and `backend/tests/mcp/test_mcp_source_tools.py` |
| Supplied sources | `backend/tests/db/test_supplied_sources_db.py` |
| Citations and their passages | `backend/tests/db/test_quote_relinks_db.py` and `test_quote_visibility_db.py` |
| Pages follow their facts | `backend/tests/db/test_review_queue_refresh_db.py` and `test_page_revalidation_db.py` |
| The research write-back, and the craft a fact is filed under | `backend/tests/write_back/` (`test_write_back_names.py`, `test_write_back_judges.py`, `test_district_other_names.py`, `test_write_back_context.py`, `test_write_back_passages.py`, `test_candidate_titles.py`, `test_write_back_filing_report.py`, `test_stored_passages.py` and `test_filing_names.py`), `backend/tests/voice/test_turn_passages.py`, `backend/tests/db/test_stored_passages_db.py`, `test_write_back_audit_db.py`, `test_write_back_report_db.py`, `test_term_write_back_gates_db.py`, `test_write_back_closed_db.py`, `test_held_write_backs_db.py` and `test_write_back_filing_report_db.py` |
| The copy a contributor's agent reads | `backend/tests/mcp/test_skill_references.py` holds `backend/app/data/contributor/contracts/knowledge-writes.md` byte for byte equal to this file |

Re-read it when a gate, a trust tier, a limit or a proposal kind is added or changed, and copy it to
`backend/app/data/contributor/contracts/` in the same change.
