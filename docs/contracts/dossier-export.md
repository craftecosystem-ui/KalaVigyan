# Dossier export and the curation write path

The database is the source of truth for curated knowledge. The dossiers in
`backend/app/data/curation` become its versioned export: a backup in git, a diff against what the
database holds, and the way to bulk import. New facts are written through the Knowledge API, where
they pass the four gates. Curators and the engineers who run an export or a bulk import read it. The export
lists only pages holding a dossier; a page started by structure (`started: true`, decision 0259) is
not exported until one is built for it.

Last reviewed: 2026-11-28.

| For | Read |
|---|---|
| Why the database is the source | [decision 0101](../decisions/0101-knowledge-architecture-for-every-craft.md), item 6 |
| What a dossier holds and what the checker refuses | [curation.md](curation.md) |
| The gates new facts pass (`tools/curation/propose.py` sends a working dossier's new facts there) | [knowledge-writes.md](knowledge-writes.md) |
| Which change goes which way | the curation skill, [kalavigyan-craft-pages](../../.claude/skills/kalavigyan-craft-pages/SKILL.md) |

```mermaid
%%{init: {"theme":"base","fontFamily":"Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif","themeVariables":{"fontSize":"15px","primaryColor":"#F2E9FE","primaryTextColor":"#1E1B2E","primaryBorderColor":"#9148D2","secondaryColor":"#FAEECD","secondaryTextColor":"#1E1B2E","secondaryBorderColor":"#CD9200","tertiaryColor":"#F3F1FA","tertiaryTextColor":"#1E1B2E","tertiaryBorderColor":"#A7A3BC","mainBkg":"#F2E9FE","nodeBorder":"#9148D2","nodeTextColor":"#1E1B2E","lineColor":"#AA69E9","textColor":"#857F9E","edgeLabelBackground":"#F9F5FF","clusterBkg":"#F9F5FF","clusterBorder":"#D6B6FB","titleColor":"#762CB1"}}}%%
flowchart LR
  DB[("Database<br/>the source")] -->|export_dossiers| EX["Dossier export<br/>schema 2"]
  EX --> GIT["Dossiers in git<br/>backup and diff"]
  GIT -->|bulk import on deploy| DB
  WD["Working dossier"] -->|propose.py| KA["Knowledge API<br/>four gates"]
  KA --> DB
  classDef accent fill:#762CB1,stroke:#5F1C93,color:#FFFFFF
  class DB accent
```

## Where the code is

| Part | Code |
|---|---|
| The run, the git file it compares with, the report | `services/dossier_export.py` |
| The stored rows it reads | `services/dossier_export_store.py` |
| The read model | `services/dossier_export_records.py` |
| The dossier rebuilt from those rows | `services/dossier_export_assembly.py`, `dossier_export_claims.py`, `dossier_export_parts.py`, `dossier_export_overview.py`, `dossier_export_market.py` |
| What differs from git | `services/dossier_diff.py` |
| The file text | `curation/dossier_text.py` |
| The command | `scripts/export_dossiers.py` |
| The client | `tools/curation/propose.py` and `tools/curation/proposing.py` |

## The promise

Exporting a dossier the import stored, then importing the export, changes nothing: the same
claims, quotes, sources, concepts, stages, materials, reactions, pictures with their placement and
focal box, GI, price and workforce records, overview pieces, page index and the sections a person
wrote and a reviewer approved (decision 0251). When the dossier in git
is the version the database holds, the export is that file byte for byte, except a file laid out
by hand (`LAYOUT`, below), whose content is the same. Tested on every curated dossier through the
import's own plan (`tests/curation/test_dossier_export.py`) and through the database
(`tests/db/test_dossier_export_db.py`: Kutch Ajrakh exports as its file; exporting every dossier
and importing the export changes no row and writes no review event, apart from the stored file
digest of a dossier laid out by hand).

The import keeps the other direction: it never takes a file that lacks a fact or conflict a reviewer
approved in the database (decision 0171). Such a file is `BEHIND`, nothing of it is written, and the
deploy log names each approval it lacks; exporting with `--out` and committing the export clears it,
and a bulk import is built on that export (`curation.md`, The import).

## What it reads

| Dossier part | Read from |
|---|---|
| header | `CuratedCraft` or `CuratedCategory` `page` (version, `curatedAt`, coverage, searched); scope `FAMILY` when the craft register names the craft a family, else `CRAFT`, or `CATEGORY` |
| claims | the page's `claimOrder` (a category: its `CuratedCategoryClaim` claims not `SUPERSEDED`); `Claim` text, field, level (`HYPOTHESIS` is `hypothesis: true`), sensitivity; the key and discipline from the curated marker; the subject from the concept's `originRef` (`curation:<slug>:<key>`), a place's concept back to the place the page names, a discipline concept back to `CRAFT` |
| quotes | `ClaimSource` rows found by `curation`, with their locator and quote |
| sources | `Source` rows the dossier owns (`externalIds.curation` `<slug>:<key>`), with `archivedUrl`, `language` and `access` from `externalIds`, `subKind` from `evidenceKind`, `retrievedAt` as a day |
| places, communities, materials, tools, environment, glossary, conflicts, open questions, native names, key facts | the page index |
| stages | the page index (order, local name, timing, `after`, why, claims) with `ProcessStage` name and type and `StageMaterial` uses split into materials and tools |
| reactions | the page index (a category's keep the stage git gives them) |
| pictures | the page index (caption, claims, placement, focal box, size, stand-in) with `MediaRef` address, page, author and licence |
| overview | the stored `KnowledgePiece` prose of the lede and each section |
| market | `CraftGiRecord` (with `market.imitation` from its `imitationClaimIds`), `CraftPrice` (its place found by name and id) and `CraftWorkforce` |
| sections | the craft's or category's `PUBLISHED` `ArticleSection` rows with `writtenByKind` `USER` (a reviewed section, decision 0250), in field order: `{field, version, sentences [{text, claimIds}], reviewedBy, reviewedAt}` (Reviewed sections, below) |

## What the dossier in git still gives

The export reads the dossier in git, when there is one, only for what the database does not keep.
Each such use is listed in the report's `keptFromGit`.

- Order: claims follow the page's claim order, then git's; quotes within a claim, a stage's
  material and tool uses, sources, prices and workforce rows follow git's order, then their keys.
- Layout: keys in git's order, the empty parts git writes, git's indent. Without a git file the
  text is two-space JSON without the parts left at their defaults.
- A source cited through the stored record of the same work (its DOI, or its canonical url and part title; decision 0284): kept as git gives it, under the key git gives that work. A record another dossier holds that git does not name yet is written from the record under the dossier's next free source key.
- An overview sentence the import's prose validator dropped, when git holds the same version and
  `curatedAt`: kept where git has it.
- A category's places, communities, stages, materials, tools, environment, native names, market
  and its reactions' stages, which the category import does not store. A category is therefore
  exported only beside its dossier in git, of the version and `curatedAt` the database holds.

## Reviewed sections (decision 0251)

A section a person wrote and a reviewer approved (`propose_page`, `knowledge-writes.md`, Section
proposals) lives in `ArticleSection` and is no longer rebuilt from the dossier's facts. The export
writes each published one as `sections [{field, version, sentences [{text, claimIds}], reviewedBy,
reviewedAt}]` (`curation/reviewed_sections.ReviewedSection`, at most one a field): its sentences as
published, the stored ids of the facts each cites (a section may cite facts the dossier does not hold,
such as a contributed fact, so they are the database's ids, not dossier keys), the section's version,
and the reviewer's account id and time. Who wrote it is kept privately and never exported. A section
the machine rebuilds from facts is not exported: the import writes it again from the claims.

The import (`services/curation_reviewed_sections.restore_reviewed_sections`, run by
`publish_dossier_sections` before the rebuild, so on every craft and category import and on the
deploy's `publish_curated_sections`) writes a dossier's reviewed section only when the database holds
no section a person wrote in that field, in any status, and every fact it cites is shown to readers:
then it is written `PUBLISHED`, `writtenByKind` `USER`, at its exported version or the field's next if
that is higher, with the reviewer when that account is held and its review time, superseding the
machine's section. Otherwise it is left: an exported section imported again changes nothing, a file
never replaces or brings back a section a review replaced or retracted, and a section citing a fact
readers cannot see is logged and left to the machine's section. A file without `sections` leaves every
reviewed section in place, as the rebuild always has (`publish_section`, `retire_sections`). The diff
names them by field (`sections: added CHEMISTRY`, `changed CHEMISTRY (sentences)`).

## Refusals

A dossier is refused, and the others still exported, when its slug is neither a craft of the
register nor a category; it has no stored dossier; its page index no longer meets its model; a
claim has no curated key; a record cites a claim the dossier does not hold; a quote cites a source
that is neither the dossier's own, nor one git names as the same work, nor another dossier's; a stage has no stored process
stage; a picture has no media record; a price names a place the dossier lacks; a category has no
dossier in git, or git holds another version; or the git file does not parse.

## The command

From `backend`: `python -m app.scripts.export_dossiers (--diff | --out <folder>) [--slug <slug>
...] [--git <folder>]`. `--git` is the folder of dossiers to compare with and to take order and
layout from (default `app/data/curation`). `--out` writes `<slug>.json` and
`categories/<slug>.json` there, only the files whose text differs; `--out app/data/curation`
refreshes the export in git. It never writes check files: a written dossier whose `checkFile` is
not `CURRENT` needs `tools/curation/verify.py` before the import will take it.

It prints one JSON report: `exportedAt`, `exported`, `changed`, `refused [{slug, problem}]`,
`written` (with `--out`), and per dossier:

| Field | Meaning |
|---|---|
| `file`, `slug`, `version` | the exported dossier |
| `status` | `SAME` (the git file, byte for byte), `LAYOUT` (the same content, laid out otherwise), `CHANGED`, `NEW` (no git file) |
| `checkFile` | `CURRENT` (git's check file still verifies the export), `STALE`, `MISSING` |
| `changes` | what differs from git: `version: 2 in git, 3 stored`; per part with ids `claims: added C144; removed C12; changed C13 (text, quotes)` or `reordered`, at most 12 ids then `and N more`; `market: changed` for a part without ids; `the dossier is not in git yet` |
| `keptFromGit` | each thing taken from git, above |
| `quotesFailingRecheck` | the dossier's quotes whose stored check is no longer `PASS` |
| `reviewed` | claims a person's review moved off `APPROVED`, as `C12: RETRACTED`; the dossier keeps them, a retracted one marked `retracted: true` so the checks leave it out of the near-identical rule, and the import never undoes a review (decision 0307) |

Exit 2 when a dossier is refused; with `--diff`, 1 when any is `CHANGED` or `NEW`; else 0.

## Proposing new facts (`tools/curation/propose.py`)

From the repository root: `python tools/curation/propose.py <working dossier> [--stored <file>]
[--api <origin>] [--receipt <file>] [--only <claim id> ...] [--dry-run]`.

- **New facts** are the working dossier's claims that the stored dossier (`--stored`, by default
  the export in git) holds neither by claim id nor by the same wording (case, surrounding space and
  final stops folded, as the duplicate gate folds them).
- **Each becomes one `FactProposal`**: subject `{kind: craft, slug}` (a category dossier's
  `category`), `field` the claim's discipline, `statement` its text, and per source, in the order
  the quotes first cite it, `{url, title, licence, quotes [{text, locator}]}`.
- **Not sent**, with the reason: a hypothesis, a fact that is not `OPEN`, more than 5 sources,
  more than 6 quotes of one source, or a proposal the model refuses (length, personal data).
- **Sent** with `Authorization: Bearer <token>` to `POST <origin>/api/knowledge/facts`, one at a
  time. The reply's outcome is printed per fact: `PUBLISHED, claim <id> (<status>, <level>)`,
  `WAITING for review, claim <id> (...)`, or `REFUSED at <gate>: <reasons>`. A 422 or 503 is
  printed as not stored and is not recorded, so a later run sends it again. A 401 or 403, or an
  unreachable API, stops the run.
- **The receipt**, `<slug>.proposals.json` beside the working dossier: `{schemaVersion 1, slug,
  proposals {<claim id>: {digest, outcome, claimId, status, message}}}`. A fact whose proposal
  (its SHA-256) is unchanged since a recorded reply is not sent again; editing the fact sends it
  again.
- **Token and address**: the token is read from `KALAVIGYAN_TOKEN` and is a signed-in session
  token of any signed-in account (the `accessToken` that `POST <origin>/api/auth/login` returns,
  or the site's session cookie; it lives as long as the session). An MCP OAuth access token is
  for `/api/mcp` only: an agent there proposes through `propose_facts`. The address is
  `KALAVIGYAN_API` or `--api`, the API origin (`PUBLIC_API_URL`), not the site, which refuses a
  write that does not come from its own pages.
- `--dry-run` needs neither and prints what would be sent. Exit 0 when every new fact got a
  reply, 1 when any was not sent or not stored, 2 for a usage problem or a stopped run.

The API and the MCP server also take structure (`propose_structure`: a stage's `after` or why,
native names, reactions, botanical names, glossary, conflicts, open questions, the GI record), new
sources for held facts (`propose_source`), components and whole page bundles (`knowledge-writes.md`,
`open-work.md`), and the curation skill sends every change it can that way. An open-licence picture
from elsewhere is given by its page with `give_pictures` and kept as an open-licence contribution
with its credit and licence evidence, not in the dossier (decision 0192, `image-contributions.md`).
A curated picture's focal box and stand-in note, and a new craft's first dossier, still enter
through a bulk import: a new dossier version built on the export, verified and checked, committed
by the lead and imported on deploy, after which `--diff` reports `SAME` for it.

## Versioning

The export writes dossier schema 2 and changes with it. The report and the receipt are tools'
output, not served contracts; a change that removes or renames a field of either updates this
page in the same change.

## How this document is kept true

| Claim | Kept true by |
|---|---|
| Export then import changes nothing, on every curated dossier | `backend/tests/curation/test_dossier_export.py`, through the import's own plan |
| Kutch Ajrakh exports as its file, and a full round trip writes no row | `backend/tests/db/test_dossier_export_db.py` |
| What differs from git | `backend/tests/curation/test_dossier_diff.py` |
| Approved structure exports under its keys, and an older file never undoes it | `backend/tests/db/test_structure_export_db.py` |
| A reviewed section exports with its facts, version and reviewer and never its writer; imported again it changes nothing; a file without it leaves it in place; one the database lost is restored; a file never replaces one a person wrote, nor restores one citing a fact readers cannot see | `backend/tests/db/test_reviewed_sections_export_db.py` |
| The part's shape, one a field, its text and its diff | `backend/tests/curation/test_reviewed_sections.py` |
| The proposing client | `tools/tests/test_curation_propose.py` |

Re-read it when the dossier schema version changes, or a kind of structure moves from bulk import to MCP.
