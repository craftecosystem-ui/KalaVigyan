# Review queue

One review path for everything other people give: proposed and researched facts, artisans'
testimony, contributed pictures, component proposals, page layout proposals, page structure
proposals and map layer proposals, readings outside their stage's range and the process stages
answers found, whatever their origin (the site, the Knowledge API, the MCP server, an artisan's
conversation). Reviewers see one page of pending items, newest first, and decide each through one
route per action. Reviewers and the engineers who add a kind or a decision read it.

| For | Read |
|---|---|
| Why one queue | [decision 0101](../decisions/0101-knowledge-architecture-for-every-craft.md), items 5, 12, 13 and 14 |
| How a fact, layout, structure item or source reaches the queue | [knowledge-writes.md](knowledge-writes.md) |
| Pictures | [image-contributions.md](image-contributions.md) |
| Component proposals | [open-work.md](open-work.md) |
| Artisans' testimony | [roles-and-contributions.md](roles-and-contributions.md) |
| Map layer proposals | the datasets reference (`backend/app/data/contributor/references/datasets.md`), Map layers over MCP |
| Decisions an Admin's AI stages over MCP for a person to confirm | [decision 0170](../decisions/0170-review-over-mcp-staged-and-pages-refreshed-now.md) and Staged over MCP below |
| Removing and editing published content over MCP | [decision 0194](../decisions/0194-an-admin-removes-and-edits-published-content-over-mcp.md) and Published content below |
| A page proposed whole, as it stood and as it will be, decided whole, by chapter or by component | [decision 0236](../decisions/0236-a-reviewer-sees-a-page-as-it-stood-and-as-it-will-be-and-decides-it-whole-by-chapter-or-by-component.md) and Page proposals below |
| A staged batch confirmed by its person in their own MCP client | [decision 0243](../decisions/0243-a-staged-decision-confirmed-in-the-person-s-own-mcp-client.md) and Staged over MCP below |

A reviewer's own contribution is approved at once by its own write path (`knowledge-writes.md`,
`image-contributions.md`, `open-work.md`) when its checks clear; the queue leaves out anything the
viewer proposed. A Master Admin decides their own (decisions 0259 and 0276), so their queue also lists their
own waiting facts, pictures, components, layouts, structure, readings, layers and sections, such as
a picture the screen could not check (`QueueScope.sees_own`); their own testimony still waits for
another reviewer. "Not the viewer's" in the table below carries this exception.

```mermaid
%%{init: {"theme":"base","fontFamily":"Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif","themeVariables":{"fontSize":"15px","primaryColor":"#F2E9FE","primaryTextColor":"#1E1B2E","primaryBorderColor":"#9148D2","secondaryColor":"#FAEECD","secondaryTextColor":"#1E1B2E","secondaryBorderColor":"#CD9200","tertiaryColor":"#F3F1FA","tertiaryTextColor":"#1E1B2E","tertiaryBorderColor":"#A7A3BC","mainBkg":"#F2E9FE","nodeBorder":"#9148D2","nodeTextColor":"#1E1B2E","lineColor":"#AA69E9","textColor":"#857F9E","edgeLabelBackground":"#F9F5FF","clusterBkg":"#F9F5FF","clusterBorder":"#D6B6FB","titleColor":"#762CB1"}}}%%
flowchart LR
  subgraph Kinds
    FA["FACTS"]
    TE["TESTIMONY"]
    IM["IMAGES"]
    CO["COMPONENTS"]
    LA["LAYOUTS"]
    ST["STRUCTURE"]
    RE["READINGS"]
    LY["LAYERS"]
    SG["STAGES"]
  end
  Kinds --> Q["GET review-queue<br/>one page, newest first"]
  Q --> D{"Decision"}
  D -->|approve| A["Written or shown"]
  D -->|reject or retract| R["Kept with a reason"]
  A --> RV["Signed-out pages<br/>refreshed"]
  R --> RV
  classDef accent fill:#762CB1,stroke:#5F1C93,color:#FFFFFF
  class D accent
```

## Where the code is

Contract: `backend/app/research/review_queue.py`, with the items in `research/review_queue_items.py`,
the component body in `research/review_queue_components.py`, the layout body in
`research/layout_proposals.py`, the structure body in `research/review_queue_structure.py`, the
reading body in `research/review_queue_readings.py`, the map layer body in
`research/review_queue_layers.py`, the stage body and its placing rule in
`research/review_queue_stages.py`, the shared source and check parts in
`research/review_queue_parts.py` and the cursor in `research/review_queue_cursor.py`.
Services: `services/review_queue.py` (the page), `review_queue_select.py` (what is pending, per kind),
`review_queue_fact_views.py`, `review_queue_components.py`, `review_queue_layouts.py`,
`review_queue_structure.py`, `review_queue_readings.py`, `review_queue_layers.py` and
`review_queue_stages.py` (what a reviewer needs to judge an item, and the component, layout,
structure, reading, map layer and stage decisions), `review_queue_decisions.py`,
`review_queue_facts.py` (decisions),
`review_queue_refresh.py` (the signed-out pages a decision refreshes) and `review_queue_errors.py`;
a picture check's body is `research/picture_checks.PictureCheckReview`, rendered and decided by
`services/review_queue_picture_checks.py` (decision 0222); a section proposal's body is
`research/review_queue_sections.SectionReview`, rendered and decided by
`services/review_queue_sections.py` over `services/section_proposals.py` (decision 0250).
Route: `api/routes/review_queue.py`. The queue reads the rows each kind already keeps; a reading keeps
its decision on its own row (`ConditionReading.reviewStatus`, `reviewedById`, `reviewedAt`,
`reviewNote`; migration 0092), and its one table is `StageReview` (decision 0167): one row per
decided stage concept, `status` `PLACED` or `REJECTED`, the note or reason, the reviewer, the time
and the `ProcessStage` a placing wrote.

## Who sees which kind

Each kind follows the capability its queue names in `research/open_work.py` (`REVIEW_QUEUES`):

| Kind | Capability | Roles |
|---|---|---|
| `FACTS` | `MARK_CLAIM_LEVEL` (`RETRACT_CLAIM` to retract) | Professor and above |
| `TESTIMONY` | `REVIEW_TESTIMONY` | Professor and above |
| `IMAGES` | `REVIEW_CONTRIBUTIONS` | Admin and above |
| `COMPONENTS` | `REVIEW_CONTRIBUTIONS` | Admin and above |
| `LAYOUTS` | `REVIEW_CONTRIBUTIONS` | Admin and above |
| `STRUCTURE` | `MARK_CLAIM_LEVEL` | Professor and above |
| `READINGS` | `MARK_CLAIM_LEVEL` | Professor and above |
| `LAYERS` | `REVIEW_CONTRIBUTIONS` | Admin and above |
| `STAGES` | `MARK_CLAIM_LEVEL` | Professor and above |
| `PICTURE_CHECKS` | `REVIEW_CONTRIBUTIONS` | Admin and above |
| `SECTIONS` | `MARK_CLAIM_LEVEL` | Professor and above |

So an Admin or Master Admin sees every kind (item 12); a Professor sees facts, testimony,
structure, readings, stages and sections. An
account that reviews no kind is refused the route (403).

**Who proposed it is kept privately** (item 13). An item carries `proposer {name, role}` only when
the viewer holds `REVIEW_CONTRIBUTIONS` (Admin and above); for everyone else it is `null`, and the
name is never sent. Research written back by the system has no proposer. Testimony keeps its own
consented credit line (`speaker`, `line`), which the artisan chose and the existing testimony
review already shows.

## What is pending

| Kind | Row | Pending when |
|---|---|---|
| `FACTS` | `Claim` | `status` is `DRAFT` (waiting, hidden: the review switch said `APPROVAL`, or a new contributor proposed it) or `IN_REVIEW` (live and unreviewed: `AUTO`, or a proven contributor's fact drawn for review, one in five), it went through the candidate gates (it has `CandidateCheck` rows), and the viewer did not write it; a proven contributor's fact not drawn is `APPROVED` at `PROVISIONAL` and does not wait here (`knowledge-writes.md`, Trust tiers); or it is a shown fact held from its pages because none of its quotes is found any more (`nightly-upkeep.md` 1a), whose `QUOTES` check is the night's evidence, one reason per failing quote |
| `TESTIMONY` | `ArtisanContribution` | `status` `PENDING`, not the viewer's |
| `IMAGES` | `ImageContribution` | `status` `PENDING`, not the viewer's |
| `COMPONENTS` | `ComponentProposal` | `status` `PENDING`, not the viewer's |
| `LAYOUTS` | `LayoutProposal` | `status` `PENDING`, not the viewer's |
| `STRUCTURE` | `StructureProposal` | `status` `PENDING` (it passed its checks; a refused one is `REFUSED`), not the viewer's |
| `READINGS` | `ConditionReading` | no `reviewStatus` yet, its process live, and `OUTSIDE` its stage's usual range: a bound, converted to the quantity's unit, falls below or above the stage type's envelope (`science/reading_checks.reading_check`, the same check the process view shows, `science.md`); the viewer did not write the fact it is read from. The envelope is computed when the queue is read, so a changed envelope changes what waits |
| `LAYERS` | `MapLayerProposal` | `status` `PENDING` (its file passed the layer checks when it was uploaded), not the viewer's |
| `STAGES` | `Concept` | a `PROCESS_STAGE` concept the write-back made for a craft (`originRef` `live_research`), with a shown fact about it, no `ProcessStage` naming it and no `StageReview`, whose craft has a live process with stages that is not the curated one (`review_queue_select.waiting_stage`) |
| `SECTIONS` | `SectionProposal` | `status` `PENDING` (it passed its checks and its judge; a refused one is `REFUSED`), not the viewer's (`knowledge-writes.md`, Section proposals) |
| `PICTURE_CHECKS` | `MediaRefClaim` | a searched picture's link to a fact holding a `shows` and a `does_not_show` from two accounts and no Admin's ruling (`picture_check_links.disputed_link`; `open-work.md`, Picture checks); its origin is `AGENT`, it has no proposer, and a craft filter keeps the links whose fact the craft's page shows. Any checked link opens by its id, waiting or not |

**Origins.** A fact's origin is `RESEARCH` when it was written back from an answer's research
(`Claim.origin` `LIVE_RESEARCH`), `AGENT` when a source was found by an agent
(`ClaimSource.foundBy` `AGENT`), else `CONTRIBUTION`. Testimony is `TESTIMONY`, a picture
`CONTRIBUTION`, a component proposal `AGENT`, a layout proposal its own `origin` (`CONTRIBUTION`
from the site or the Knowledge API, `AGENT` from the MCP server), a structure proposal and a section
proposal likewise. A
reading is `AGENT` when its source was found by an agent, `CONTRIBUTION` when its fact was
contributed, else `RESEARCH`: the science seed, the dossiers and live research are KalaVigyan's own
(`research/review_queue_readings.reading_origin`). A map layer proposal is `CONTRIBUTION`, a stage
`RESEARCH`.

**Craft.** A fact belongs to a craft through its concept (the craft's own concepts and edges, as
retrieval scopes them); testimony and pictures by `craftId`; a component proposal by `craftId` or a
`CRAFT` subject naming the craft's slug; a layout proposal by `craftId` (a craft's or family's page;
a category's page has no craft); a structure proposal and a section proposal by `craftId` (a category's has none) and a
stage by `craftId`; a reading by the craft of its stage's process (a reaction's condition by the
reaction's stage). A map layer proposal belongs to no craft, so a craft filter selects none.

## `GET /api/review-queue`

Query: `kind` (`FACTS`, `TESTIMONY`, `IMAGES`, `COMPONENTS`, `LAYOUTS`, `STRUCTURE`, `READINGS`, `LAYERS`, `STAGES`, `PICTURE_CHECKS`, `SECTIONS`), `craft` (a craft slug), `origin`
(`RESEARCH`, `CONTRIBUTION`, `AGENT`, `TESTIMONY`), `cursor`, `limit` (1 to 50, default 25).

Answer `ReviewQueuePage`:

- `schemaVersion: 1`;
- `kinds`: the kinds this viewer reviews, in the order above;
- `counts`: pending items per kind the viewer reviews, under the craft and origin filters (not the
  kind filter, so the tabs can show every count);
- `total`: the pending items the page's filters select;
- `items`: newest first by `submittedAt`, then id, across kinds;
- `nextCursor`: `"<microseconds since 1970>~<id hex>"` of the last item when more follow, else
  `null`. Pass it back as `cursor` with the same filters.

Each item has `id`, `kind`, `origin`, `submittedAt`, `craft {slug, name, path}` or `null`,
`proposer` (above) and one body:

- `fact`: `statement`, `field`, `fields`, `status`, `level`, `sourcesDiffer`, `concept {name,
  type}`, `sources [{title, url, licence, reliability, quotes [{text, locator}]}]` and `gates
  [{gate, passed, reasons, model, related [{id, text}]}]` in gate order (QUOTES, SOURCE, SUPPORT,
  DUPLICATE, NOVELTY); a SUPPORT check that failed under `HOLD` (decision 0278) is why the fact
  waits, and its reasons name each claim its quotes do not state; `related` are the held facts a gate compared it with; a held write-back
  (decision 0136) also carries `held {reason, suggestedCraft}`, read from its `live_research_held`
  event, else `held` is `null` (the web accepts it absent).
- `component`: the proposal (`label`, `title`, `description`, `kind`, `field`, `fields`,
  `subjects`, `consideredLabels`, `extends`, `extension`, `taskKey`) and `closest`: up to three
  library components, most matching reasons first, then the most words shared (`overlap` 0 to 1),
  never the one it extends. A delivered component also carries `delivery` (round 7,
  `services/review_queue_delivery.py`): `drawing`, a one-component `MonographDocument` drawn from its
  checked spec with its units cited as the page would cite them (null while a fact it rests on is
  not shown), `units [{unit, text, claimIds}]` as delivered, and `facts [{id, text, level, shown,
  sources}]`, the facts the units rest on with their sources and verbatim quotes.
- A `layout` item's `placed [{label, title, kind, delivery}]` (round 7): the waiting components of
  the same proposer that the layout places, as a page bundle delivers them, each with its `delivery`.
- A `layout` item's `critique` (decision 0237): `{verdict, notes [{chapter, where, problem, fix}]}`,
  the proposer's AI's own design critique of its last preview's pictures, copied when `propose_page`
  proposed the layout or, for a page held for one confirmation, kept on the hold when it was held
  and copied when the person confirmed it (decision 0245), else `null`; the card shows it under the changes as the agent's judgement,
  never a check (`components/review/AgentCritique.tsx`).
- `layout`: `subject {kind, slug}`, `subjectName`, `pageUrl`, `baseVersion`, `currentVersion` (the
  page's layout now, 0 for none), `stale` (the two differ, so approval is refused), `note`,
  `entryCount` and `changes [{ref, change (ADDED, CHANGED, REMOVED), before, after}]`: the proposal
  against the current layout, entry by entry, in reading order (chapter, then place), each side a
  `PageLayoutEntry` (`research/layout_proposals.layout_changes`).
- `structure`: `kind`, `subject {kind craft | category, slug}`, `subjectName`, `pageUrl` (the craft's
  or category's page path; a category's item has `craft` `null`),
  `target` ("Stage P03, Mordanting", "Material M02, Indigo" or `null`), `current` (what the page holds
  now for a stage's after or why or a material's botanical name, else `null`), `item` (as proposed,
  `knowledge-writes.md`), `statement`, `field`, `note`, `taskKey`, `sources` (as a fact's, graded by
  the kept source), `checks [{check, passed, reasons}]` (STATED, QUOTES, SOURCE), `conflicting [{id,
  text}]` (a conflict's facts) and `stale`: why approval would be refused now (the page moved on), or
  `null`.
- `section` (decision 0250): `subject {kind craft | family | category, slug}`, `subjectName`,
  `pageUrl`, `field`, `proposed [{text, facts [{id, text}]}]` (the sentences in order, each with the
  facts it cites), `published` (the field's published section now, the same shape, empty for none)
  and `publishedVersion` (or `null`), `note`, `taskKey` (the SECTION task), `checks [{check, passed,
  reasons}]` (HELD, FIELD, SENTENCES, STATED, FAITHFUL) and `stale`: why approval would be refused
  now (a cited fact no longer shown or of the field, or a figure or name it no longer states), or
  `null`. Approval writes the section in place of the published one, which is kept superseded,
  and completes the proposer's SECTION task; rejection keeps the published one and the reason.
- `reading`: `stated` (as the fact states it), `quantity`, `unit` (the quantity's unit), `min` and
  `max` (the bounds converted to it), `envelopeMin` and `envelopeMax` (the stage type's usual range),
  `condition` (its label), `stage`, `stageType`, `claimId`, `statement` (the fact's text) and
  `sources` (as a fact's).
- `layer` (`research/review_queue_layers.py`): `dataset`, the stored record as a `DatasetRef`
  (code, title, publisher, edition, period, native resolution, licence and its address,
  attribution, citation, url, version, crs, redistributable, DOI, landing page, the day read and
  the file's SHA-256); `plan`, the `MapLayerPlan` as proposed (`layerClass`, `simplifiedTo`,
  `valueProperty`, `variable`, `unit`, `method`); `geometry` (`POINT`, `LINE` or `SHAPE`, from the
  class); `features`; `byteSize`; `bounds {west, south, east, north}` of every coordinate; and
  `checks`, the checks the file passed, in words.
- `stage`: `name`, `description`, `processes [{id, name, stages [{id, ordinal, name}]}]` (the craft's
  live processes that are not curated, by name, each with its stages in order; a curated process is
  the dossier's and changes through structure proposals) and `facts [{id, text, sources}]`, up to 12
  shown facts about the stage, oldest first, with their sources and quotes.
- `picture`: the `ImageContributionView` of `image-contributions.md`; an open-licence picture's carries its licence evidence as `openSource` (decision 0192), which `PictureReviewCard.tsx` shows beside it.
- `testimony`: the review item of the testimony review (`/api/testimony/review/{id}`).

Refusals: 403 for an account that reviews nothing, 404 for an unknown craft, 422 for a malformed
filter or cursor.

## Decisions

| Route | Body | For |
|---|---|---|
| `POST /api/review-queue/{kind}/{id}/approve` | `{note?, version?, englishChecked?, craft?, family?, processId?, afterStageId?, corroboratingClaimIds?}` | every kind; `craft` (a craft slug) or `family` (a category slug), never both, for facts only; `processId` and `afterStageId` for stages only; `corroboratingClaimIds` (0 to 5) for testimony only |
| `POST /api/review-queue/{kind}/{id}/reject` | `{reason?, version?, testimonyReason?}` | every kind; `reason` (3 to 500 characters) may be left out only by a testimony rejection that names its `testimonyReason` |
| `POST /api/review-queue/FACTS/{id}/raise` | `{note?}` | facts |
| `POST /api/review-queue/FACTS/{id}/retract` | `{reason}` | facts |

`reason` is 3 to 500 characters and kept with the decision; `note` up to 500. Answer
`QueueDecision {schemaVersion, kind, id, status, level, sourcesDiffer, message}`.

**Facts** (`review_queue_facts.py`), each with a `ReviewEvent` (actor `USER`) and an audit entry
`review.fact_<approved|rejected|raised|retracted>`:

| Action | From | To |
|---|---|---|
| approve | `DRAFT`, `IN_REVIEW`; with `craft` or `family` also `APPROVED` | `APPROVED` at its level |
| reject | `DRAFT`, `IN_REVIEW` | `REJECTED`, the reason as the event's note |
| raise | `DRAFT`, `IN_REVIEW`, `APPROVED` at `PROVISIONAL` | `APPROVED` at `REVIEWED`, `levelReason` "Reviewed against its quoted sources by a <role> on <day>" |
| retract | `IN_REVIEW`, `APPROVED` | `RETRACTED`, the reason as the event's note |

A fact shown on its pages (`IN_REVIEW` or `APPROVED`) that is rejected or retracted, and a reading
rejected, drop the kept versions of their pages in the same transaction (decision 0213), so no
earlier edition still states them: for a fact, of each of its pages with a copy, current or kept,
that cites its id; for a reading, of every page it names (decision 0219). The copy current when it
was made is withheld once its page is rebuilt, read only by a page or edition naming its version,
until the web has refreshed the page or for at most 20 minutes (decision 0223).

**Picture checks** (`review_queue_picture_checks.py`, decision 0222): approve and reject decide any
searched picture's link, waiting or already decided by contributors' verdicts, as an Admin's
`ruling` verdict (`PictureCheck.ruling`, the note or reason kept), with an audit entry
`review.picture_check_<approved|rejected>`. Approve marks the link `VISION` and shows it again;
reject hides it from its fact (`refusedAt`), the picture and its other links untouched. Either
closes the link to further checks, and a later ruling reverses an earlier one. An Admin who checked
the link themselves does not rule on it. The pages of the link's fact are refreshed.

Approving or raising a waiting (`DRAFT`) fact publishes it and calls
`candidate_writes.mark_sources_differ`, so a fact the duplicate gate found to differ from a held
one is shown with that one as "sources differ" (item 5). The page rebuilds through nightly upkeep,
whose page stamps follow the facts' status and level.

**Filing under another craft** (decision 0136, `review_queue_refile.py`). Approving a fact with
`craft` files it under that craft in the same decision: its claim moves to the craft's concept
of the same type and name (found, else created, as the write-back's writer finds one), the event's
note ends `filed under <slug>` and the audit entry's detail carries `filedUnder`. This is how a
reviewer files a held write-back (knowledge-writes.md, The research write-back) or re-files one
filed before decision 0135; rejecting drops it. `craft` on any other kind, an unknown craft, or a
fact not about a concept is refused (422). The route refreshes the signed-out pages the fact was
on before the move as well as those it moves to.

**Filing under a family's science** (decision 0159). Approving a chemistry, physics or materials
fact with `family` (a category slug, any case) files it as the write-back files family science: its
claim moves to the shared concept named as the category, of type
`curation_keys.DISCIPLINE_CONCEPT_TYPES[field]` (found, else created), the event's note ends `filed
under the family science of <slug>` and the audit detail carries `filedUnderFamily`. A fact of
another field, an unknown category, or `craft` and `family` together are refused (422). Filing an
already approved fact under another craft or family keeps it approved.

**Researched facts** (decision 0159). A fact written back by live research (`Claim.origin`
`LIVE_RESEARCH`) is decided by the queue whether or not it has gate checks, so the write-backs
approved before the gates (2026-11-17 and earlier) can be retracted or re-filed by id; any other fact
needs its gate checks or a hold, else 404 "No proposed or researched fact has the id".

**Component proposals** (`review_queue_components.py`): approve records `APPROVED` with the
reviewer, the time and the note: it waits for a builder to build and register it in the library;
nothing is built. Reject records `REJECTED` with the reason. Audit `review.component_<...>`.

**Layout proposals** (`review_queue_layouts.py`): approve writes the proposal's entries as the
page's next `PageLayout` version through `page_layouts.store_layout`, as the reviewer (audited
`PAGE_LAYOUT_WRITTEN`), and records `APPROVED` with the reviewer, the time, the note and the version
written; when the page's layout has moved past `baseVersion` it is refused (409) and the proposal
can only be rejected. Reject records `REJECTED` with the reason; nothing is written. Audit
`review.layout_<...>` with the version.

**Structure proposals** (`review_queue_structure.py`, `structure_proposals_review.py`): approve
writes the item and its fact into the page and its dossier (`knowledge-writes.md`, Structure
proposals) and records `APPROVED` with the reviewer, the time, the note and `claimId`; when the page
has moved on (the stage or material is gone, the name or conflict is already there) it is refused
(409) and the proposal can only be rejected. Reject records `REJECTED` with the reason; nothing is
written. Audit `review.structure_<approved|rejected>` with the kind and the fact.

**Readings** (`review_queue_readings.py`): approve records `APPROVED` with the reviewer, the time
and the note: the reading stands as its source states it, and the process view still shows it with
its `OUTSIDE` status. Reject records `REJECTED` with the reason: the reading misreads its source, and
the process view, the field coverage and the craft page leave it out (`models.science.shown_reading`);
the row stays, so a re-run seed does not bring it back. A reviewer never decides a reading of a
fact they wrote (403), but a Master Admin may (decision 0259). Audit `review.reading_<approved|rejected>` with what it stated.

**Map layer proposals** (`review_queue_layers.py`): approve records `APPROVED` with the reviewer,
the time and the note, and approval draws it at once on the site's map from the stored file
(`GET /api/map/contributed-layers`, `services/map_layer_served.py`; decision 0259). Reject records `REJECTED` with
the reason, and the layer stays private. Audit `review.layer_<approved|rejected>` with the dataset.
No page is refreshed.

**Process stages answers found** (decision 0167, `review_queue_stages.py`): approve takes `processId`
(one of the item's processes) and `afterStageId` (a stage of that process, or none to place it first),
moves every stage from that place on down by one ordinal (`research/review_queue_stages.stage_place`),
writes a `ProcessStage` named as the concept with `conceptId` set at the place, and records `StageReview`
`PLACED` with the note and the stage written. Without `processId`, or with a stage of another
process, it is refused (422); a process that is curated, archived or of another craft is refused
(409). Reject records `StageReview` `REJECTED` with the reason; nothing is written. A decided stage
is decided once (409). Audit `review.stage_<placed|rejected>` with the stage written. The Process
tab and the craft's pages show the placed stage after the refresh below.

**Pictures** go through `image_contributions.approve` and `.reject` (the reason is the note), with
an audit entry `review.image_<...>`. **Testimony** goes through `testimony_writes.approve` and
`.reject`: a testimony decision names the `version` it was read at (422 without it; 409 when the
item changed since); approval takes `englishChecked`; a rejection takes `testimonyReason` (one of
the testimony reasons, `OTHER` by default) with `reason` as the note to the artisan, which a
testimony rejection may leave out (every other kind's rejection names its reason in words, 422
without). These are the only decision routes for pictures and testimony: the review page, the
pictures page and the testimony page decide through them, and the old decision routes
(`/api/contributions/images/review/{id}/...`, `/api/testimony/review/{id}/approve` and `/reject`)
retired with decision 0145.

Refusals: 403 for a kind the account does not review or for one's own item (a contributor may still
retract their own published fact: retracting only removes it, so it is never a self-review), 404 for an unknown item
(and for a fact that never went through the gates), 409 for a decision the item's state does not
allow or a stale testimony version, 422 for a bad body or an action a kind does not have (only a
fact is raised or retracted). Every refusal rolls the session back.

## Refreshing signed-out pages

Once a decision is committed, the route asks the web app to refresh the signed-out pages it changed
(`review_queue_refresh.refresh_after_decision`, `services/page_revalidation.py`): every fact decision
(approved, raised, rejected or retracted: each changes what the page shows; round 7), testimony rejected (approved words are retracted with it), a
structure proposal approved, a section proposal approved (its craft, or its category alone), a stage placed (its craft), and (round 7) a component approved (its craft, the crafts its CRAFT
subjects name, the crafts and sub-category members of its CONCEPT subjects, and the pages of the
facts its units rest on), a layout approved (its craft or family, or its category alone), a
picture approved (its craft) and a reading rejected (its craft). The pages are those of the fact's concept, or of the item's craft: the
craft, the families of its sub-category (a catch-all, or practised in All India only) and its
category, each with its monograph document; a fact about a sub-category's shared concept reaches the
families and the category, and a category's curated fact its category. The craft page's hide routes
(`services/craft_page_hiding.py`: a piece, an explainer simulation or a picture hidden or shown again)
do the same after their commit, and so does a structure proposal written at once.

`POST <PUBLIC_WEB_URL>/api/revalidate` with header `x-revalidate-secret: <WEB_REVALIDATE_SECRET>` and
body `{paths, tags}`: for a craft `/crafts/<slug>` and `/crafts/<slug>/monograph` with tags
`craft-page:<slug>` and `monograph-document:craft:<slug>`; for a category `/categories/<slug>` and
`/categories/<slug>/monograph` with `monograph-document:category:<slug>` (`research/page_revalidation.py`).
The web app's route (`frontend/app/api/revalidate/route.ts`, rules in `lib/server/revalidation.ts`,
served by the web app itself rather than proxied) compares the secret in constant time (SHA-256 of
both, `timingSafeEqual`), answers 503 when it has no secret, 401 for a wrong one and 422 for anything
but up to 40 such paths and tags, then revalidates each path and expires each tag at once. Without
the secret on the API nothing is sent; a refusal or an unreachable web app is logged as a warning and
the change stays, the pages refreshing on their daily schedule. The secret lives in Parameter Store
and the Vercel env (`docs/RUNBOOK.md`, Secrets).

## Page proposals

A page proposed whole (`propose_page` with more than one part, over MCP or the site) is kept as one
`PageProposal` (migration `0122_review_diff`; `api/page_proposal_deps.page_proposed`,
`services/page_proposal_records.py`): the proposer, the subject and origin, the page as it stands
(`monograph_generated.generated_document_of`) and as it will be (the preview's own assembly,
`page_preview.previewed_document`), each accepted part `{part, kind, id, chapter, label, title}`
(`research/page_proposal_parts.py`: a fact's chapter is its field's, a component's the chapter the drawn
page places it in, a given picture's its plate's, the layout's none), the changes chapter by chapter
(`research/page_changes.py`: each cited sentence by its unit, component by its label and what it draws,
picture plate by its picture, caption and credit, marked `ADDED`, `CHANGED` with both texts and
`movedFrom`, or `REMOVED`; a chapter's counts and at most 60 lines, components and pictures first) and
the decisions made (decision 0236). A page the preview cannot draw keeps no documents. Its parts still
wait in their own kinds as well.

**Pictures** (`services/page_proposal_pictures.py`). The preview keeps the renderer's pictures
(`DrawnPicture`, JPEG in Postgres, one preview's set per account and page, deleted with the preview);
proposing moves those of the account's latest live preview to the proposal when that preview drew
exactly the document proposed. Draw it draws one side on the renderer as the reviewer's own short-lived
preview (`services/page_proposal_drawings.py`); a preview owned by an account that reviews contributions
may show a waiting picture another account gave (`page_preview_pictures.shown_picture_file`).

Routes (`api/routes/page_proposal_reviews.py`), for Admins and Master Admins (`REVIEW_CONTRIBUTIONS`;
403 otherwise and for one's own proposal but a Master Admin's, who lists and decides their own
(`core/roles.decides_own`, decision 0259), 404 for an unknown one):

| Route | Answer |
|---|---|
| `GET /api/review-queue/pages` | `PageProposalList {schemaVersion 1, proposals}`: open proposals of the last 60 days with a part waiting, newest first, at most 20, each chapter with its counts and no lines |
| `GET /api/review-queue/pages/{id}` | `PageProposalView {schemaVersion, id, subject {kind, slug}, subjectName, pageUrl, origin, proposer, createdAt, waiting, parts, chapters, pictures, drawable, decisions, whole}`: each part `{part, kind, id, chapter, label, title, state}` (state `WAITING`, `APPROVED`, `REJECTED` or `CLOSED`), each chapter `{key, title, sentences, components, pictures, changes}` (each count `{added, changed, removed}`, each change `{kind, change, ref, before, after, componentKind?, movedFrom?}`), each picture `{side, name, caption, width, height, url}` (side `BEFORE` or `AFTER`), and `drawable`, the sides it keeps a document of |
| `GET /api/review-queue/pages/{id}/documents/{side}` | the `MonographDocument` of that side, `private, no-store` |
| `GET /api/review-queue/pages/{id}/pictures/{side}/{name}` | the JPEG, `private, max-age=3600` |
| `POST /api/review-queue/pages/{id}/draw` `{side}` | `PageDrawing {side, drawn, message, pictures, problems}`; a renderer that cannot draw leaves the kept pictures and says why |
| `POST /api/review-queue/pages/{id}/decide` `{action, scope, chapter?, label?, note?}` | `PageDecisionReply {schemaVersion, decision, message, open}`: the decision `{action, scope, chapter?, label?, note, decidedAt, outcomes}`, each outcome `{part, kind, id, title, outcome, message}` (`APPLIED`, `REFUSED` or `SKIPPED`), and whether anything still waits |

A decision (`services/page_proposal_decisions.py`) takes `approve` or `reject` and a scope: `PAGE`,
`CHAPTER` with its chapter's key or `COMPONENT` with its label. It decides every part in the scope that
still waits, facts first and the layout last, each through `review_queue_decisions.approve_item` or
`reject_item` in its own savepoint, so each kind's own checks and refusals stand: a part they refuse
stays waiting with the reason, a part decided elsewhere is skipped. A rejection names its reason (3 to
500 characters), an approval's note is optional. The decision is kept on the proposal with each outcome,
audited `review.page_approved` or `review.page_rejected`, and the proposal closes once nothing waits.
After the commit the pages its parts changed are refreshed and written facts embedded, as a single
decision's are. The contributor reads every decision on their page proposals, with its note and each
part's outcome, in `my_work`'s `reviews` (`open-work.md`).

**A link to one proposal** (decision 0246). `/admin/review?proposal=<id>` opens that proposal's card
and scrolls to it (decision 0243). When the list does not hold it (beyond its twenty, closed, or past
its 60 days), the Review page reads it by its id (`GET /api/review-queue/pages/{id}`, once the list is
in; `lib/pageProposalView.linkToRead`, `withLinked`) and draws it first, open. When the person may not
review it the page says so in one plain sentence above the list (`linkRefusal`): their own proposal
(403) is reviewed by another Admin, an id no proposal has (404) is a link to check, any other failure
asks for a reload, and to a signed-in account below Admin the page says that page proposals are
reviewed by Admins and Master Admins. Nothing is shown that the routes would refuse.

## Staged over MCP

An Admin's, Master Admin's or Professor's AI client, signed in with the `review` scope
(`mcp-oauth.md`, Scopes and roles), reads the queue and stages decisions, a Professor's for the kinds
a Professor reviews and confirmed by that Professor in their client or by an Admin (decision 0259); nothing it stages changes a record or reaches a
reader until a person confirms it here. The server never applies what an app proposes, so an
instruction hidden in a quote or a contributed statement that the app reads and follows can at
most put a decision in front of a person, who sees it with its reason and the app that proposed it
(decision 0170).

- **Kinds.** `FACTS`, `COMPONENTS`, `LAYOUTS`, `STRUCTURE`, `READINGS`, `LAYERS`, `STAGES`,
  `PICTURE_CHECKS` (decision 0222, whose `StagedReviewItem` kind check migration `0119_picture_checks` widens) and
  `SECTIONS` (decision 0250, migration `0125_section_proposals`), with
  the actions the routes above allow; `TESTIMONY` and `IMAGES` stay on the site, because they carry
  people's own voices, words and pictures, whose consent covers KalaVigyan's reviewers and not a
  third party's model. One exception (decision 0276): a Master Admin stages `approve` or `reject` on
  a waiting picture they gave themselves, as `IMAGES` with the contribution's id, since no one
  else's consent is in it; anyone else's waiting picture is refused (`staged_reviews.OTHERS_PICTURE`).
  Two corrections are staged the same way: `SOURCES` (`correct` a source's
  `title`, `authors`, `year`, `containerTitle` or `kind`; a title must be a work's title and an
  author never a file's producer, `research/source_titles`, `research/front_page.producer_token`)
  and `SOURCES_DIFFER` (`clear` a fact's sources-differ mark). A page proposal is staged as `PAGES`
  (decision 0236; migration `0122_review_diff` widens the kind check): `approve` or `reject` with
  `page {scope PAGE | CHAPTER | COMPONENT, chapter?, label?}`, which only a `PAGES` decision carries
  and a person cannot change; several chapters or components of one page may be staged in one call.
  It is checked and confirmed as the Page proposals decision above, with the confirming person as
  reviewer. A person confirms on the Review page or, asked at once, in their own MCP client
  (Confirmed in the person's client, below).
- **Published content** (decisions 0193 and 0194). Beside the queue's actions every kind takes
  actions on what is already published, listed once in `research/staged_reviews.PUBLISHED_ACTIONS`
  and carried out by that kind's entry in `services/staged_published.PUBLISHED_KINDS`, one module
  each (`services/published_<kind>.py`: its name, its lookup by label, its listing, its editable
  fields and one function per action, on the shared types of `services/published_kinds.py`):

  | Kind | `remove` | `edit` (fields) |
  |---|---|---|
  | `FACTS` | `retract`, the queue's own action | `text` |
  | `COMPONENTS` | off every page, or off the one page `craft` or `family` names, through `component_lifecycle.take_off_pages` (`component.removed`) | `title`, `description`, `spec`, `units` (`component.edited`) |
  | `IMAGES` (published only: waiting pictures stay on the site) | its file `PRIVATE`, record kept (`picture.removed`) | `caption`, `alt_text`, `focal`, `place` (`picture.edited`) |
  | `LAYOUTS` | the page's current version only: the next version restores the latest earlier arrangement that is neither this one nor one a `layout.removed` audit names, or the default arrangement (`layout.removed`) | |
  | `STRUCTURE` | the entry off its owner page and its rows (a reaction's `Reaction`, a term's `TermCraft`, a conflict's marks on its facts, a craft's `CraftGiRecord`) (`structure.removed`) | per entry kind, `research/structure_edits.EDITS` (`structure.edited`) |
  | `READINGS` | `reviewStatus` `REJECTED` with the reason (`reading.removed`) | |
  | `LAYERS` | an approved layer `REJECTED` with the reason: no longer fit to ship (`layer.removed`) | |
  | `STAGES` | a placed stage off its process, the later stages moving up one, its `StageReview` `REJECTED` (`stage.removed`) | |
  | `SOURCES` | unlinked from every fact that cites it, each citation kept in the audit (`source.removed`); each stored piece that cites it through a fact loses those citations and is stored again with its claims, sources and hash taken afresh from its block, by the same `services/piece_rewrite.rewritten` the merge repair uses (decision 0306) | `correct`, as below |

  A structure entry is named by the fact it rests on, with `entry` (its kind) when that fact holds up
  more than one. A removal is refused, naming what depends on it, when a fact would be left with no
  source, readings are read from the source's quotes, a component would rest on no source, a piece
not yet superseded would keep a sentence with no citation or draws on the source itself, a stage
  still holds conditions, reactions or pictures, or a layout is no longer the page's current one.
  An `edit` carries `edit {fields, before}`: only the fields it changes, in their canonical names,
  and `before`, what each held when it was staged, which the server reads (`staged_published.published_before`)
  and never takes from a client. It is checked by the gates the original passed, in the dry run and
  again when confirmed: a fact's text by `research/published_edits.fact_text_problems` (every figure
  in a quote, at least half its words in its quotes) and each quote still in its stored passage; a
  component's spec and units by `component_proposals_spec.checked_drawing`, the delivery checks, citing
  only the facts it already rests on; a picture's fields by `PictureEdit` and its place by
  `image_contributions_checks.checked_target`; a structure entry's, a GI record's too, by its own item
  model, `structure_proposals_page.target_problem` and the stated check its proposal passed: every
  name, colour and number the edit brings is in a quote of the facts the entry rests on
  (`structure_proposals_values.edited_check`, refused as `Not edited: the STATED check refused it.`
  with the check's reasons; decision 0212). An edit is refused when it changes nothing, names a field
  its kind does not edit, or, at confirmation, a field it changes moved since it was staged. Each
  applied change writes its audit with the confirming person, the reason and the values it replaced,
  drops the kept versions of the pages it touched, so no earlier edition still shows what it removed
  or the text it replaced (decision 0213), and returns those pages. A fact's edit and a component's
  removal or edit touch only the pages with a copy that draws the fact's id or the component's
  label, and a removal from one page only that page; every other kind touches every page it returns
  (decision 0219). A staged decision on published content stays the action it was
  staged as: a person may change its reason (and a component removal's page) but not its values,
  nor turn it into a queue decision or another action.
- **Reading** (`review_queue`): the queue as `GET /api/review-queue` lists it, narrowed to those
  kinds and filtered by `kinds`, `craft_slug` and `origin`, each item summarised by its kind, id, origin,
  craft and label; `open {kind, id}` gives one item whole, as its card has it (quotes, sources, gate
  checks, filing verdict, held reason and suggested craft). Beside the items, `pages` lists the open page proposals, each
  with its subject, how many parts wait, its pictures' count and each changed chapter's counts; `page`
  (a proposal's id) returns one whole as `page`, the same view the Review page opens, with its stored
  pictures beside the result (the first screens, then the changed chapters, the page as it stands before
  the page as it will be, within 1 MB; `api/mcp_page_review.py`). The tool draws with the MCP App
  `ui://kalavigyan/page-review.html` (`data/design/page-review-view.html`): one line that opens to each
  chapter's marked changes, each part's state and the decisions made, minimises back and minimises the
  others, all as text, loading nothing. A source is re-read with its quotes by
  `read_source`, the contributors' tool. `published {kind, subject?, id?, entry?, cursor?}` reads
  published content instead (`api/mcp_published_read.py`): with `subject` a page's items of that kind,
  25 at a time with `next_cursor` (pictures, readings and placed stages of a craft, a page's current
  layout and structure entries, every approved map layer), or with `id` one item with the fields an
  edit changes and what each holds; facts and sources are found with `get_facts` and components with
  `list_components`. Both tools point to the served guide `kalavigyan://admin/published-content.md`
  (`app/data/admin/published-content.md`).
- **Staging** (`stage_reviews`): 1 to 20 decisions `{kind, id or label, action, reason (12 to 500
  characters), craft_slug?, family_slug?, source?, entry?, edit?}` a call (`craft_slug` or
  `family_slug` re-files an approved fact, as `craft` or `family` does on the route, or names the one
  page a removal takes a component off; a component may be named by its `label`; `edit` is an edit's
  fields and new values). Each is checked by running the decision itself,
  as the Review page's route would for this account (`approve_item`, `reject_item`, `raise_fact`,
  `retract_fact`; `fact_move_problem`, one's own item, the kind's actions, re-filing), inside a
  savepoint that is rolled back (`staged_review_apply.dry_run`); a source correction and a cleared
  mark are run the same way. A decision refused, or one naming an item already decided earlier in
  the call, is listed with its reason; the rest are stored as one `StagedReview` (proposer,
  connection, token and `clientName` as `McpToolCall` keeps them, created) with its
  `StagedReviewItem` rows (position, kind, item, action, the decision, a label of at most 300
  characters); a removal of published content may carry `takedown` true, a legal takedown that drops
  every kept version of its pages when confirmed (audit `published.taken_down`), where an ordinary
  removal takes only the item out of them (decision 0259). A batch waits until an Admin confirms or
  discards it, and an Admin stages as many
  items a day as it likes; confirmation checks each item again (decision 0259).
- **Asked for by a steward** (decision 0212). A craft steward's withdrawal of a component it did not
  propose (`open-work.md`, Withdrawn, replaced, borrowed and held) is stored the same way by
  `staged_reviews.stage_request`, one `COMPONENTS remove` a batch, with the steward as proposer, no
  connection or token, and `clientName` `propose_page over MCP` or `the site's page proposal`. It is
  not dry-run when stored, since the steward may not remove it, and is refused while the same change
  already waits in an open batch; the Admin who confirms it runs it, as every confirmation does.
- **`GET /api/review-queue/staged`** (Admins, `REVIEW_CONTRIBUTIONS`) answers `StagedBatchList
  {schemaVersion 1, batches[{id, status, clientName, proposedBy, createdAt, decidedBy,
  decidedAt, refresh, items[{id, position, label, decision, state, applied, outcome}]}]}`, the open
  batches, newest first, at most 20; golden `shared/review.staged.golden.json`.
- **`POST /api/review-queue/staged/{batchId}/confirm`** `{items[{id, action, reason, craft?,
  family?, source?}]}` (1 to 20) confirms the batch in one request, by any Admin: an item not sent
  is `SKIPPED`; each item sent is the staged decision as the person left it (its kind and target
  never change), checked again and applied through the same decision services the routes above use,
  in its own savepoint, so one refused item (`REFUSED`, with its reason as `outcome`) leaves the
  others `APPLIED`; `applied` keeps the decision when the person changed it. Each applied item writes
  the decision's own audit (`review.fact_approved`, `source.retitled`, `source.corrected`,
  `review.sources_differ_cleared` and so on) with the confirming person as actor, and
  `review.staged_applied {batch, client, proposedBy, action, changed}`. After the commit the pages
  of the crafts, families and categories its items touched are refreshed at once through the page
  refresh (`nightly-upkeep.md`, Refresh pages now: a `NAMED` job), or, while another refresh runs, sent to the site
  directly as a single decision's are; `refresh` says which. A batch confirmed or discarded
  is 409.
- **`POST /api/review-queue/staged/{batchId}/discard`** closes a batch unapplied
  (`review.staged_discarded`).
- **Confirmed in the person's client** (decision 0243). When `stage_reviews` stores a batch for a
  client on protocol 2026-07-28 that declares form elicitation, the call answers `input_required`
  with one form (`api/mcp_staged_confirm.py`) instead of the staging reply, asked of the signed-in
  person whose AI staged it, only while that account holds the review scope and
  `REVIEW_CONTRIBUTIONS`, the batch is still open and was staged through the same OAuth grant
  (`services/staged_review_summary.own_open_batch`). The form's message says what each staged item
  will do, in plain words (`research/staged_review_words.decision_words`: the action, its label,
  what readers then see, the filing, a source's corrected fields, an edit's fields before and after,
  and the reason given); a page decision adds the chapters and components its scope's parts touch
  and the private link to the page as it stood and as it will be,
  `{site}/admin/review?proposal={id}` (`page_proposal_reviews.page_touches`), which opens that
  proposal on the Review page. It asks `choice` (`all`, `some` or `none`) and one tick per item
  (`item_1` …, unticked by default). The answer counts only from the client's `inputResponses` on
  the retry that carries the server's sealed `requestState` (`api/mcp_state.py`, purpose
  `asked_after`, bound to the tool, the arguments, the account and an hour, naming the batch), from a
  client that still declares form elicitation (else `-32602`); the tool's arguments never carry it
  (they forbid any field but `decisions`), and the retry never stages again. `all` confirms every
  item, `some` the ticked ones; the server then runs `staged_review_confirm.confirm_as_staged`,
  which hands each chosen item, as staged, to `confirm_batch`, so the checks, savepoints, `SKIPPED`
  items and audits are the confirm route's, and `staged_review_finish.finish_confirmed` refreshes
  the pages and embeds as the route does. The reply is the staging reply with `batch` (the
  `StagedBatchView` after confirming), `published` true when an item applied, and a message naming
  how many were confirmed, applied and refused. A decline, a cancel, `none`, `some` with nothing
  ticked or no answer confirms nothing: the batch waits on the Review page, and the reply says so.
  A client without form elicitation, or on the 2025-11-25 handshake, is answered as before.
- **On the Review page** the open batches stand above the queue for Admins
  (`components/review/StagedBatches.tsx`, `StagedBatchCard.tsx`, `StagedItemRow.tsx`,
  `StagedSourceFields.tsx`; `app/(protected)/admin/review/useStagedReviews.ts`;
  `lib/stagedReviewContract.ts`, `lib/stagedReviewView.ts`): each item selected by default, its
  action (a removal or an edit stays the action it was staged as; a component removal's page shown
  as Off), reason, filing and source fields open to change, an edit's fields each with its Before and
  After (`StagedChanges.tsx`, from the item's `changes`), one Confirm selected and a Discard batch
  behind a confirmation; a staged item of a kind the web does not know is left out of the
  production build (decision 0167).

**Once, confirmed by the system (decision 0308).** `app.scripts.apply_release_corrections`, run by
the lead after a release, stages the closed list of source record corrections in
`backend/app/data/release_corrections.json` through `stage_decisions` and confirms each batch at
once through `confirm_as_staged`, as the system (`core/system_actor`): the batch, its items and its
audit rows carry actor kind `SYSTEM` and no user. No other staged change is confirmed without its
person.

## Erased testimony takes its orphaned concepts

When an artisan withdraws testimony or deletes a conversation, its claims are erased
(`WITHDRAWN`) and `testimony_claims.drop_orphans` removes the testimony concepts of that craft that
nothing else rests on (owner, 2026-11-19): no claim other than erased ones, and no link that
`orphan_concepts.concept_unlinked` names (an edge, a process stage, a material, a component subject
or a term). A concept something still links stays.

## The Review page (`/admin/review`)

In admin settings, for Professors and above (route guard `/admin/review`, gate `queue_reviewer`),
from the menu and the settings hub. Tabs per kind with their counts; filters for origin and craft,
kept in the address (`?kind=&origin=&craft=`). A card per item:

- a fact (`components/review/FactReviewCard.tsx`): the statement, what is shown now, level, fields,
  concept, "sources differ", sources with their verbatim quotes, each automatic check with its
  reasons and the facts it was compared with, a held write-back's reason ("Held for a reviewer: it
  ..."), and for a researched fact a File under picker (`FilingPicker.tsx`: every reader craft, then
  each family's science) whose choice Approve sends as `craft` or `family`;
- a component proposal (`ComponentReviewCard.tsx`): the proposal, the labels its proposer
  considered and the closest library components, and a delivered one drawn by its real view
  (`DeliveredComponentView.tsx`: `ComponentSlot` with `COMPONENT_VIEWS` and `BundleView`), its units
  with the numbered facts each rests on, and those facts with their sources and quotes; a layout
  proposal draws the waiting components it places the same way;
- a layout proposal (`LayoutReviewCard.tsx`, `LayoutChangeList.tsx`): the page (linked from the header
  for a craft or family, from its name for a category), the kind of page and the number of entries,
  the proposer's note, which version it builds on and what approving writes, and each change ("Placed",
  "Moved from ... to ...", "Taken out"), the first 12 and then "Show all N changes"; a stale proposal
  offers Reject only (`frontend/lib/layoutReviewView.ts`);
- a section proposal (`SectionReviewCard.tsx`, rules in `frontend/lib/sectionReviewView.ts`, shapes in
  `frontend/lib/sectionReviewContract.ts`): the field's section, the page, the proposer's note, the
  proposed sentences beside the published ones, each with the facts it cites, the automatic checks,
  what approving writes, and Reject only when the page has moved on;
- a structure proposal (`StructureReviewCard.tsx`, rules in `frontend/lib/structureReviewView.ts`,
  shapes in `frontend/lib/structureReviewContract.ts`): the kind, the page and the stage or material
  it changes, the proposer's note, the item's parts (a native name or term in its own language and
  script), what the page holds now, the field, the statement, the facts that disagree for a
  conflict, the sources with their quotes and the checks, and what approving writes; a stale proposal
  offers Reject only;
- a reading outside its range (`ReadingReviewCard.tsx`, rules in `frontend/lib/readingReviewView.ts`,
  shapes in `frontend/lib/readingReviewContract.ts`): the condition and the reading as stated, the
  stage and its type, the reading in the quantity's unit beside the stage's usual range, the fact it
  is read from with its sources and quotes, and what approving and rejecting do;
- a map layer proposal (`LayerReviewCard.tsx`, lines in `frontend/lib/layerReviewView.ts`): the
  dataset's title, code and publisher with its landing page, its edition, version, period,
  resolution, licence, attribution and citation, the layer's class, geometry, simplification,
  value and unit, method, its features, size and the box its coordinates span, the checks it
  passed, and what approving does;
- a process stage answers found (`StageReviewCard.tsx`, rules in `frontend/lib/stageReviewView.ts`):
  the stage's name, the facts answers found about it, their sources once each with every quote, each
  process with its stages in order, and a Place it picker (first, or after a numbered stage of a
  process) whose choice Approve sends as `processId` and `afterStageId`; Approve without a place
  says to choose one;
- a picture: `PictureReviewCard.tsx`; testimony: the testimony `ReviewCard.tsx`, both reused with
  their own decision routes.

The page parses its kinds and items with `shape.knownOnly`: the production build drops a kind it
does not know (or a structure item of a kind it does not know) and renders the rest, since a release
ships the API before the web; the unit specs refuse it (decision 0167).

For Admins, the page proposals stand above the queue, below the staged batches
(`components/review/PageProposals.tsx`, `PageProposalCard.tsx`; `app/(protected)/admin/review/usePageProposals.ts`;
`lib/pageProposalContract.ts`, `lib/pageProposalView.ts`): each card names the page, the proposer, how
many parts wait and each changed chapter's counts, with a decision for the whole page; Show the page as
it stands and as it will be opens the first screens at 390 and 1440 px side by side (`PageShots.tsx`,
`DrawnPair.tsx`, pictures loaded lazily at their drawn size, Draw it for a side without them), then each
chapter (`ChapterChangeList.tsx`) with its pictures, its lines marked Added, Changed or Removed in words
(`PageChangeLines.tsx`), its changed components drawn from the two documents on request
(`ChangedComponents.tsx`: `ComponentSlot` and a coded figure's live run) and a decision for the chapter
and each component (`ScopeDecision.tsx`), and each part with its state.

Facts, readings, component, layout, structure and map layer proposals and stages decide through `QueueDecisionBar.tsx`: an `ActionGroup` of Approve, Approve as
reviewed (facts), then Reject (waiting) or Retract (live) last as the destructive action, with a
Reason field required for either. The client contract is `frontend/lib/reviewQueueContract.ts`;
pure rules are in `frontend/lib/reviewQueueView.ts`. `/admin/pictures` and `/admin/testimony`
stay, and list decided items.

## How this document is kept true

| Claim | Kept true by |
|---|---|
| Who sees which kind, what is pending, the page and the decisions | `backend/tests/review_queue/` (rules and routes), `backend/tests/db/test_review_queue_db.py`, `test_review_queue_decisions_db.py` and `test_review_queue_refile_db.py` (filing under another craft) |
| Layout proposals | `backend/tests/db/test_layout_proposals_db.py` and `backend/tests/layouts/` (layout proposal rules and routes) |
| Process stages answers found | `backend/tests/review_queue/test_stage_place.py`, `backend/tests/db/test_stage_review_db.py` and `frontend/e2e/review-stages-unit.spec.ts` |
| Structure proposals | `backend/tests/structure/`, `backend/tests/db/test_structure_proposals_db.py`, `test_structure_writes_db.py` and `test_structure_export_db.py` |
| Readings outside their range | `backend/tests/science/test_reading_checks.py`, `backend/tests/db/test_reading_review_db.py` and `frontend/e2e/review-readings-unit.spec.ts` |
| Map layer proposals | `backend/tests/research/test_map_layer_proposals.py` and `backend/tests/db/test_map_layer_proposals_db.py` |
| Picture checks: disagreement in the queue, an Admin's ruling both ways | `backend/tests/db/test_picture_checks_db.py`, `backend/tests/images/test_picture_checks.py` and `frontend/e2e/review-picture-checks-unit.spec.ts` |
| Refreshing signed-out pages | `backend/tests/test_page_revalidation.py`, `backend/tests/db/test_page_revalidation_db.py` and `test_review_queue_refresh_db.py` |
| Staged over MCP: staging, confirming, expiry, the allowance and the corrections | `backend/tests/db/test_staged_reviews_db.py`, `backend/tests/mcp/test_staged_contract.py`, `backend/tests/mcp/test_review_tools.py` and `frontend/e2e/staged-reviews-unit.spec.ts` |
| Published content: a staged removal, its one code path and its page | `backend/tests/research/test_component_lifecycle_rules.py`, `backend/tests/db/test_component_lifecycle_db.py` and `frontend/e2e/staged-reviews-unit.spec.ts` |
| A removal, an edit, a retraction or a rejection of what a page shows drops its pages' kept versions | `backend/tests/db/test_removed_versions_db.py` and `backend/tests/db/test_published_process_db.py` |
| Only the pages whose copies draw a removed fact or component lose their kept versions, and two removals crossing the same pages wait in turn | `backend/tests/db/test_kept_versions_db.py` |
| Published content: removal and edit of every kind, their gates, what depends on them, the batch's before and after | `backend/tests/research/test_published_content_rules.py`, `test_published_structure_entries.py`, `backend/tests/db/test_published_content_db.py`, `test_published_components_db.py`, `test_published_process_db.py`, `test_published_structure_db.py`, `backend/tests/mcp/test_review_tools.py` and `frontend/e2e/staged-reviews-unit.spec.ts` |
| Page proposals: the record, the changes, the pictures, Draw it, a scope's decision, the note in `my_work`, over MCP and staged | `backend/tests/review_queue/test_page_changes.py`, `test_page_proposal_parts.py`, `backend/tests/db/test_page_proposal_reviews_db.py`, `backend/tests/mcp/test_page_review_view.py` and `frontend/e2e/review-pages-unit.spec.ts` |
| Confirmed in the person's client: the form and its words, all, some or none, declined, old clients, the review scope, an answer only from the client it was asked of, the review link | `backend/tests/mcp/test_staged_review_elicit.py`, `backend/tests/review_queue/test_page_touches.py`, `backend/tests/db/test_staged_review_elicit_db.py` and `frontend/e2e/review-pages-unit.spec.ts` |
| A review link opening a proposal the list does not hold, drawn first and open, and a link the person may not follow saying why | `frontend/e2e/review-pages-unit.spec.ts` |
| The Review page | `frontend/e2e/review-queue-unit.spec.ts`, `review-layers-unit.spec.ts`, `review-layouts-unit.spec.ts`, `review-readings-unit.spec.ts`, `review-structure-unit.spec.ts`, `review-unknown-kinds-unit.spec.ts` and `revalidate-unit.spec.ts` |

Re-read it when a kind joins the queue, a decision is added, or a capability moves between roles.
