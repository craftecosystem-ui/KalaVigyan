# The monograph renderer and the page-tool kinds

The web app draws a `MonographDocument` (`lib/monographDocument.ts`, mirrored from
`research/monograph_document.py`) with one React renderer, so the approved Kutch Ajrakh page can
become the template for every craft, family and category page. Every craft page is its document
now (decision 0106, round 3c); curated crafts too since round 6, whose documents carry their
structure, so the tabbed craft screen is retired. Engineers changing the renderer, a native view or
a page tool read it.

Last reviewed: 2026-11-26.

| For | Read |
|---|---|
| Why one renderer | [decision 0106](../decisions/0106-one-monograph-template-for-every-page.md), item 3 |
| The document it draws, the template split and the kit | [monograph-document.md](monograph-document.md) |
| Generated documents and their layout | [page-layout.md](page-layout.md) |
| The component kinds and their views | [component-specs-science.md](component-specs-science.md), [component-specs-data.md](component-specs-data.md), [component-specs-plates.md](component-specs-plates.md), [component-specs-general.md](component-specs-general.md) |
| The design system | [kalavigyan-design](../../.claude/skills/kalavigyan-design/SKILL.md) |

```mermaid
%%{init: {"theme":"base","fontFamily":"Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif","themeVariables":{"fontSize":"15px","primaryColor":"#F2E9FE","primaryTextColor":"#1E1B2E","primaryBorderColor":"#9148D2","secondaryColor":"#FAEECD","secondaryTextColor":"#1E1B2E","secondaryBorderColor":"#CD9200","tertiaryColor":"#F3F1FA","tertiaryTextColor":"#1E1B2E","tertiaryBorderColor":"#A7A3BC","mainBkg":"#F2E9FE","nodeBorder":"#9148D2","nodeTextColor":"#1E1B2E","lineColor":"#AA69E9","textColor":"#857F9E","edgeLabelBackground":"#F9F5FF","clusterBkg":"#F9F5FF","clusterBorder":"#D6B6FB","titleColor":"#762CB1"}}}%%
flowchart LR
  R["Craft route"] --> D{"A document?"}
  D -->|yes| MP["MonographPage<br/>chapters and units"]
  D -->|no| CW["CraftWithoutMonograph<br/>the record"]
  MP --> SL["Component slots"]
  SL --> V["Kind views<br/>from specs"]
  SL --> FR["Fragments<br/>the kit's markup"]
  MP --> TL["Page tools<br/>cite, language, menu"]
  classDef accent fill:#762CB1,stroke:#5F1C93,color:#FFFFFF
  class MP accent
```

## Where the code is

| Part | Code |
|---|---|
| The runtime shape | `lib/monographDocumentShape.ts` |
| The marks, as `render_nodes` writes them | `lib/monographRender.ts` |
| The same marks as React elements | `lib/monographRenderElements.ts` |
| The page plan | `lib/monographRenderLayout.ts` |
| The layout record's sizes, margin, crops and placed figures (decision 0227) | `lib/monographPlacement.ts`, `lib/monographLayoutFlow.ts`, `lib/monographRenderNear.ts`, `components/monograph/BesideItems.tsx` |
| What the kit's script reads | `lib/monographRenderKit.ts` |
| The server fetch and the preview metadata | `lib/monographRenderServer.ts` |
| The generated label masthead | `lib/monographMasthead.ts`, `components/monograph/KitMasthead.tsx` and `MastheadPlateView.tsx` |
| The page's own sources and the kin crafts', and the source groups | `lib/monographSources.ts` |
| Margin notes, spreads and a chapter's sections | `lib/monographNotes.ts`, `components/monograph/NoteList.tsx`, `ChapterSubrail.tsx` |
| The table of contents | `components/monograph/MonographContents.tsx` |
| The kit scope of each kind | `lib/monographScopes.ts` |
| Cite this | `lib/monographCite.ts`, `components/craft/CiteThis.tsx` |
| A craft page's metadata | `lib/monographMetadata.ts` |
| The craft without a monograph | `lib/craftRecord.ts` and `lib/craftPlate.ts`, `components/craft/CraftWithoutMonograph.tsx`, `app/(reading)/crafts/[slug]/craftRecordPage.ts` (the craft list's record) |
| The page | `components/monograph/` |
| The page-tool views | `components/monograph/kinds/tools/` |
| The answer block kind | `components/monograph/kinds/blocks/` |
| The tool specs | `lib/componentSpecsTools.ts` and `backend/app/research/component_specs_tools.py` |
| Ajrakh's tool specs from its template | `backend/app/scripts/extract_specs_tools.py` with `extract_specs_tools_markup.py` |

## Addresses

| Page | Route | Reads |
|---|---|---|
| a craft with a built page | `/crafts/<slug>` | `frontend/public/monographs/<slug-lowercase>/index.html`, as built (decision 0257); reached from the app only by a document navigation, since the rewrite answers a client-router (`RSC: 1`) fetch with 404 (decision 0270) |
| a craft | `/crafts/<slug>` | `GET /api/crafts/{slug}/monograph`, else the record of `GET /api/crafts/{slug}/page` |
| a craft's cited edition | `/crafts/<slug>/v<N>` | `GET /api/crafts/{slug}/monograph?version=N` |
| a craft's monograph (alias) | `/crafts/<slug>/monograph` | `GET /api/crafts/{slug}/monograph` |
| a category's monograph | `/categories/<slug>/monograph` | `GET /api/categories/{slug}/monograph` |
| a bundle's private preview | `/preview/<token>` | `GET /api/knowledge/pages/previews/{token}` with the reader's session (`open-work.md`, Previews before submitting) |

All are server components in `app/(reading)`, read through `publicFetch` (tag
`monograph-document:<subject>:<slug>`, revalidated daily, static params from `/site/pages`),
except the preview, read per request through `signedInFetch` (`app/(reading)/preview/[token]/
previewDocument.ts`: a token off its pattern, 403, 404 or 422 is the not-found page, 401 sends the
reader to sign in and back, any other failure is thrown), titled "Preview: <title>" and `noindex`.

- **`/crafts/<slug>`**: a craft with a document (stored or generated; Kutch Ajrakh since the parity
  proof passed, 2026-11-20; every curated craft since round 6) draws it with `MonographPage`
  (`serverCraftDocument`: 404 is "no document", any other failure is thrown so a cached page
  stands); without one, the craft list's record from the craft page endpoint (`craftRecordPage`,
  read the same way: 404 is an unknown craft, any other failure is thrown) draws
  `CraftWithoutMonograph`; an unknown craft is a 404. The tabbed `CraftScreen`, `CraftTabs` and
  the components, hooks, lib files and specs only they used are deleted (round 6); the craft page
  endpoints stay.
  Metadata: `monographMetadata` (title, the lede as description, the canonical `/crafts/<slug>`,
  the masthead photograph at 1280 with its caption and credit as Open Graph and Twitter image), or
  `craftPageMetadata` for a craft without a monograph.
- **A craft with a built page** (decision 0257): a folder of `frontend/public/monographs/` named
  like a lower-case slug and holding `index.html`, `kit` and `kutch-ajrakh` aside, is served at
  `/crafts/<slug>` in any case by a `beforeFiles` rewrite that `next.config.ts` makes from the
  folder list when it loads (`builtMonographs`, `builtMonographRewrite`); no list is edited. Its
  editions, languages and `/monograph` alias stay the stored document's. The folder list is
  `NEXT_PUBLIC_BUILT_MONOGRAPHS`, and `isMonograph` counts such a craft for the Monograph badge, the
  shelves and the counts. `NEXT_PUBLIC_HANDMADE_MONOGRAPHS` is the same list with `kutch-ajrakh`,
  and `lib/craftOrder.ts` reads it to put these pages first in every list of crafts (decision 0309).
  `NEXT_PUBLIC_HANDMADE_PICTURES` holds each such page's card picture, read from the page by
  `lib/server/handmadePictures.ts`: its title picture, or the one its `<meta name="card-picture"
  content="<key of img/credits.json>" data-focus="50% 30%">` names (empty `content` keeps the title
  picture and sets the crop only). The served page carries the same picture as `og:image`,
  unless its terms are non-commercial (decision 0258)
  (`lib/server/builtPageCard.ts`), added when it is served, not in its file.
  `/monographs/:path*` stays `noindex`; the craft's address does not.
  The rewrite serves a document request only: the client router's `RSC: 1` fetch of the address
  answers 404. So every in-app link is a `components/ui/SiteLink`, the only importer of
  `next/link` (lint), which draws a plain anchor, with no fetch or prefetch, when
  `lib/builtMonographs.opensAsDocument` names the address (`/crafts/<slug>` of a listed folder,
  with any query or hash), and the client router's link otherwise (decision 0270). The post-deploy
  check reads such a page with the `built` marker (`e2e/release/keyPages.ts`): 200, its `h1`, a
  `section` and a `.s[data-src]` sentence under `main`, and no `.kv-monograph`.
- **`/crafts/<slug>/v<N>`**: that version of the document, or a 404.
- The alias and the category preview keep the document's title and `robots: { index: false,
  follow: false }`. A document off its shape (`parseMonographDocument`, which also holds the
  backend's rule that a component is drawn from a spec or a fragment, never both) is a 404.
- Pages are English (`lang="en"` on the page) and offer no language picker; a document carries its
  `language` (owner, 2026-11-20).

## The page

`MonographPage` draws, in this order, with the approved page's landmarks and classes so the kit's
stylesheet (`MONOGRAPH_KIT_CSS`) styles it. Only the kit rules of the boxes the server draws block
the first paint (decision 0221): the page links one first sheet,
`/monographs/kit/first/<scopes>.css` (`lib/kitFirstSheet.ts`, served by
`app/monographs/kit/first/[sheet]/route.ts`), the kit less every rule whose selectors all need a
`.bx-<scope>` box the page does not draw (`documentScopes` in
`components/monograph/kitFirstScopes.ts` and `shellScopes` in `lib/kitShellScopes.ts` read the scopes from the chapters or shell nodes the server
draws: the masthead, the sub-rail and contents, each passage, each drawn slot's home and the boxes
in its fragments, the sources); the scopes are named in the kit's order (`chem`, `pt`, `rm`, `mb`,
`ask`, `sa`) and any other name is a 404. The whole kit follows as a React stylesheet of precedence
`kit`, added after hydration (`KitRestSheet`) and by the drawn rest of a split page, whose transition
waits for it, so the rest never draws before its rules. The first sheet keeps the kit's order and the
kit comes after it, so once both have loaded every element is styled as by the kit alone, and the
boxes the server drew are styled the same before the kit arrives:

1. the chapter rail `nav.kv-rail` (the first chapter unnumbered, the rest numbered 1 to N; a
   generated document's opening chapter is left out), the phone menubar and the `#kv-menu` dialog
   with the reader's display tools;
2. `#kv-main` with one `section.kv-ch` per chapter (`id` the chapter key, `data-ch` its number,
   `data-label` and `aria-label` its name);
3. the coda line `footer.kv-foot`, the citation popover `#kv-pop`, `#kv-scrim`, the toast zone, the
   listen player `#kv-player`, a hidden `div.bx.bx-<scope>` for each of `chem`, `pt`, `mb`, `rm` with
   the controls their scripts look up, each data block of `content.data` as
   `script[type=application/json]` in the scope its script reads (`mol-data` chem, `rs-data` pt,
   `kv-data` and `film-subs` rm, any other at the top), and `#kv-cites`, the citations as the page
   script reads them (`{s: {key: [number, title, fullTitle, publisher, year, grade, url, extra]},
   c: {key: [[source, locator, quote]]}}`); every JSON block escapes `<`;
4. the kit's script (`MONOGRAPH_KIT_JS`), added once after the page has mounted. A page reached by
   the app's router after the kit has already run in that document reloads, so the script binds a
   fresh page.

The plan (`pagePlan`) is pure and tested:

- **Chapters** follow the layout's first appearance of each chapter key. A chapter's name is the
  `title` its content's chapter names give it (decision 0164), else its kicker (the `p` without a
  sentence right before its first `h2`), else that `h2`, else its key; the first chapter is named
  from its key. The rail shows the names' `rail` and the menu and section the `title`; a page in
  another language (`translation` set) names its chapters from its own headings, since the names
  are the English page's. Kutch Ajrakh's names are its approved rail's and menu's.
- **Masthead**: the first chapter's leading `p` units up to its first cited one: the first uncited
  is the kicker over the `h1` (the document's title), the others the standfirst, the cited one the
  lede (`p.t-lede.ans-lede`); a `picture_plate` component right after them is the masthead
  picture, drawn in `.kv-open-grid`. Then "Drawn from N sources" and the A to D strip, counted from
  the page's own sources (`sourceSplit`: every source the sources chapter lists, less those only a
  kin crafts component's sentences cite), "N more for the kin crafts" linking to `#kv-src-kin` when
  there are such sources; a Listen button when the document has an `audio_player`, and a link
  to the `citation_tool` component's anchor. A document without a picture keeps the masthead text.
- **Passages**: runs of top-level units (layout `within` null) between components, each in
  `div.bx.bx-pt > div.screen`. The first passage holding the chapter's `h2` or numeral is the head:
  `section.sec.wrap > div.spread.railed.sec-head` with `span.numeral` in the rail. Roles: the
  numeral `p` (its text is the chapter number) `p.chapter-no.in-main`; the kicker
  `p.kicker.sec-kicker`; the first `h2` `h2.t-h2#<chapter>-h`; cited `p` right after it
  `p.t-lede`; an uncited `p` of 60 characters or fewer `p.kicker`; other `p` `p.t-body`; `li` runs
  one cited list (`CitedList`: `ul.kv-list` under a hairline, each item a hairline row in reading
  text at body-sm with its sentence's citation cluster, as a field's listed facts are drawn,
  `monograph-document.md`); `dt`/`dd` runs `dl.kv-terms`. An `li` that starts with a bold source number is a
  margin note: `aside.margin.note > ul > li[data-g=<source key>]`, and such a passage keeps one
  spread.
- **Margin notes beside their sentences** (decision 0183): any other passage's column is cut into
  runs (`spreadRuns`): an `h3` opens a run and a paragraph, list or other body unit closes it, so a
  run is a heading or two and the text after them. Each run is its own `div.spread.kv-run` (the
  head run `div.spread.railed.sec-head.kv-run`), with `aside.margin.note` listing, as
  `li[data-g] > b + span` ("title, year"), the sources its sentences cite that no earlier run of
  the chapter has listed, in number order (`chapterNotes`). From 1200px they stand in the margin
  column beside the run; below it the kit folds them away, as on the approved page. The kit docks
  a citation's popover in that margin, so while it is docked the passage's `div.screen` lets it run
  past the passage's foot over the next one, clipping only sideways (`documentPage.css`, decision
  0187).
- **A chapter's sections**: each `h3` (a heading unit or a group's heading) carries the id
  `<chapter>-<unit id>`; a chapter of two or more such sections draws the approved sub-rail after
  its head (`div.bx.bx-chem > nav.subrail` named "In this chapter: <chapter>", one link per
  section); a chapter without a head passage draws it first, inside `div.wrap`. The sub-rail
  draws no swatch, since the document gives a section no colour.
- **Label masthead** (`labelMasthead`, a generated document): when the first chapter holds an
  `h1` unit, the `p` before it is the kicker, the `dt`/`dd` run after it the place and GI, the
  cited `p` run after those the lede, and the first `picture_plate` the photograph.
  `KitMasthead` draws it in the approved page's form (decision 0183): `div.bx.bx-mb >
  section.screen > header.kv-open > div.kv-wrap.kv-open-grid` with the kicker's first part over
  the name as `h1.kv-q`, then "The monograph" over the lede as `p.t-lede.ans-lede`, the tools
  (`div.kv-open-act`: Listen with an `audio_player`, Cite this monograph to the `citation_tool`'s
  anchor or else to the page's citation, `#kv-cite-this`) and the counts (`p.kv-open-prov`, as the
  masthead above), and the photograph as `figure.plate.kv-open-photo` (`div.kv-open-stage >
  div.ph > img` at the standard Commons widths, its focal box as `object-position`) with the label
  card on it (`div.label-card.mast-label.on-photo.kv-open-label`, `data-size` `title` for a name of
  18 characters or fewer, else `h1`: the kicker's parts, the name as `p.lc-title` hidden from
  screen readers, since the `h1` already names the page, the GI line with its seal and the place)
  and the caption units and credit under it (`p.cap`, `p.cap.kv-look`, `p.credit`). Without a
  photograph the stage holds the family's typographic plate (its texture, the knocked-out kicker
  and name, hidden from screen readers) and, over it, a label of the GI line and the place alone
  (`div.lc-meta`), or no label when the craft has neither, so the name is drawn by the title and
  the plate and read once, by the `h1` (decision 0197). No date is drawn, since the document
  carries none.
- **Table of contents** (a labelled page with its masthead): `MonographContents` follows the
  masthead in the opening chapter, `div.bx.bx-chem > div.screen > div.wrap > div.spread > div.main >
  nav.toc.kv-toc` ("Chapters of this monograph"): "The monograph in N chapters", one
  line saying what a row opens, and each numbered chapter as `a[href="#<key>"] > b + span`, its
  number and name.
- **Components** keep their layout place, except one another component places (layout `within`,
  a label named anywhere in a spec, or a `<kv-slot component="<label>"></kv-slot>` in a fragment),
  which its owner draws. A top-level component drawn from its spec sits in the frame its kind has
  on the approved page (`componentPlace`: `div.bx.bx-<scope>`, then `div.screen` and `div.wrap` as
  the template has them, a plate in the reading column); a fragment brings its own. A component
  the page's layout record sizes takes that size's frame instead (`COLUMN`, `WIDE`, `BLEED`), and
  one at `MARGIN` stands in the margin of the run of the paragraph it follows
  (`Passage.asides`, drawn in `aside.margin.note.keep > div.margin-plate`); a crop shows its box
  (`page-layout.md`, How the web draws a layout).
- **Figures beside their paragraphs** (`placedPlan`): a component left at the end of a chapter that
  no layout places, and every component a layout places in a chapter whose paragraphs it leaves
  alone, stands after the paragraph that shares the most of its rarest words and sources, in the
  layout's order where two share one. `blockLabels` lists a block's components in reading order,
  its margin's included, for figure numbering, the first sheet's scopes and the kin chapter.
- **Sources**: the chapter keyed `sources` draws every source a unit cites, in number order
  (`div.sources.kv-sources`, rows `li.kv-src-li` with `button.src[data-g][aria-pressed]`, byline,
  grade in words, "Supports N sentences here", "Open the source"). An authored document does not
  say which group a source belongs to, so a passage of bare headings in that chapter (Ajrakh's five
  group names) is replaced by the one list. A generated document's list (`MonographSources`) draws
  the page's own sources under a line counting them, `#kv-src-status` for the kit's lighting, then
  the groups: when every own source carries its stored `kind` (`monograph-document.md`), the
  approved page's five (`kindGroup`): Government records (`GI_JOURNAL`, `GOVERNMENT_REPORT`),
  Compound records (`COMPOUND_RECORD`), Museums and references (a publisher naming a museum,
  archive or gallery, or an `ENCYCLOPEDIA`), Scholarship (`PAPER`, `BOOK`, `BOOK_CHAPTER`,
  `DATASET`, or a publisher naming a university or institute) and Community and press (the rest);
  a document stored before sources carried their kind groups them by reliability, A first, those
  without a grade last. The kin crafts' sources follow apart, as on the approved page
  (`div.kv-src-kin#kv-src-kin`: "For the kin crafts", how many and in which chapter, counted apart
  from the page's own, and the rows in a closed `details.kv-more.kv-src-more`). Then Cite this
  monograph (`CiteThis` in `#kv-cite-this`: Text or BibTeX, the lower-case versioned address
  `/crafts/<slug>/v<N>`, one Copy citation button, the access date of the reader's day).
- **A head passage** without a numeral unit gets `p.chapter-no.in-main` with the chapter number.

## A craft without a monograph

`CraftWithoutMonograph` (SYSTEM.md section 4, the master board's fifth screen) draws the craft
list's record (`craftRecordView` of the craft page response): the typographic plate at the masthead
ratio on the family's ground (`plateMaterial`), the masthead label (kicker "Craft", family and
sub-family, the name as `h1` with its own-script name only when sourced and reviewed, the GI line,
the place, "From the KalaVigyan craft list" and the name's source), "What the craft list records"
as a `FactGrid` (family, sub-family, home state, practised in) and an `EmptyState` "Start the
research on {craft}" with the craft's plate and its three suggested questions as an `ActionGroup`
of links to the ask screen. No chapter rail, no Cite this, no gap admissions.

## Units

`renderNodes(nodes, sources)` is `research/monograph_page.render_nodes` ported: the same tags,
classes and attributes for `s` (`data-src`, `data-sid`, `data-pair`), `cite` (`span.nw` and the
`button.kcite` cluster with `data-c`, `data-g`, `aria-haspopup`, `aria-expanded`, `aria-label`
"Source 1" or "Sources 1, 2 and 11", `aria-description` the titles), `i` (roles `loc`, `bot`,
`ring`, `on`), `b`, `sub`, `sup`, `mark`, `link` (class, or `rel`, `target`, `data-ask`, `lang`),
`figref` and `span`; text and attributes escape `&`, `<`, `>`, `"` and `'` (`escapeMarkup`, the
apostrophe as `&#x27;`), as Python's `html.escape` and React's server render do, so `UnitView`
writes the same markup (decision 0164). It refuses what the backend refuses (an unknown mark, an unknown source, a role outside the
set) and, on the web, a link that is not `#`, `/`, `http(s)` or `mailto`, and a class with
characters a class name cannot have. Parity is tested on fifteen Ajrakh units covering every mark,
whose expected markup the backend wrote (`e2e/monographParityCases.ts`).

`UnitView` draws a unit as React elements in its own tag, or the tag and class its place asks for.
A component view's `renderUnit(ref)` returns the unit's inline content, to fill the view's own
element as a `kv-slot` was filled.

## Component slots

`ComponentSlot` draws a component:

- **natively** when the document has its spec and `componentViews.COMPONENT_VIEWS` has a view for
  its kind: a client `SlotRoot` holds the component's bundle (component, spec, its units, and the
  bundles of the components it places, with only the sources they cite) and `BundleView` calls the
  view with `ComponentViewProps`. `PlacedComponent` draws a placed component inside a view. A kind
  whose code is heavy (the declared map layer and timeline map, the why-here ground map and the six
  page tools) is registered as its near view (`kinds/nearViews.tsx`, through `nearBlock`): the
  server draws it whole inside a `div[data-kv-near]` holder, and the browser loads its code and
  hydrates it as the holder comes within two screens of the viewport, or, where the browser draws the
  part itself, shows a figure-shaped skeleton until then (decision 0205). No view imports a
  stylesheet: every view's sheet is an `@import` of `app/component-views.css`, which the root
  layout loads after `globals.css`, so a page waits on one request for them (decision 0209).
  The why-here ground map gets the outlines of the districts it needs from the server, under its
  spec's `outlines` (`lib/server/groundOutlines.ts`, decision 0314); they are never stored;
- **from its fragment** otherwise: the fragment's HTML as written, inside
  `div.kv-slot.contents#kv-slot-<label with / as __>` that React never re-renders. A placed
  component's `kv-slot` is filled after mount by a portal;
- **not at all** when it has neither, or a spec whose kind has no view yet.

A fragment carries everything its markup needs to look and act as on the approved page: the shell
drawn here does not reproduce the template's per-chapter wrappers, so a fragment brings its
`div.bx.bx-<scope>` (and any ancestor its styles or script select through).

## The answer block kind

A curated craft's figures arrive as components of kind `answer_block` (`monograph-document.md`, "A
curated craft's structure"). `kinds/blocks/answerBlockSpec.ts` parses the spec (`block` by the
craft page's `pageBlockShape`, `figure` or null, `sources` `[{key, ref}]`); a spec off its shape
draws nothing. `AnswerBlockView` draws the block with the answer's own renderer
(`blockRenderers.renderBlock`, or `SignatureFigure` for the four signature figures) inside
`CitedReading`, whose numerals are the document's: each listed source's number is the slot's source
under its key (`sourceNumbers`), and its popover the answer's. A block with a figure head sits in
`ui/Figure` ("Fig. N" or "Table N" and its title); the region story and seasons, which title
themselves, get the numeral only. The block sits in the spread (`div.spread`): a map or a series
(`WIDE_KINDS`: region story, timeline map, zoom story, supply map, climate, seasons, concept graph)
in `div.wide`, across the reading column and its margin from 1200px, any other in `div.main`, the
reading column. The kind has no kit place of its own (`mb`, `wrap`), and
`answerBlock.css` gives the block's elements back the app's own margins, padding, colour, fonts and
lists (`revert-layer` over the kit's scope resets), so it is drawn as on the answer page.

## The general kinds

`components/monograph/kinds/general/` draws the five general kinds a contributor can deliver for
anything the 42 kinds do not show (`component-specs-general.md`): `DrawingView`, `ChartView` (with
`ChartLine`), `TableView`, `TimelineView` and `MapLayerView`, each in `GeneralFigure` (the
`kv-figure` frame, the kind as its kicker, the title and caption units, "All N values" where the
values are not all on show). Specs parse with `lib/componentSpecsGeneral.ts`; a spec off its shape
draws nothing. Colours are the chart and map tokens (`general.css`): `--chart-series`, the
emphasised mark `--chart-emph`, tracks `--chart-grid`, India's outline `--map-land` and `--map-coast`
without state lines, discs `--map-marker` ringed `--map-marker-ring`. SVG text scales with the
drawing's fit (`useFitScale`, `--k`) so it stays at the caption size. A drawing is an image of its
cleaned SVG on cloth white (`--dye-cloth`) inside a specimen mat, in every theme.

## Native views on the authored page

Kutch Ajrakh's document carries its authored shell (decision 0106, the first parity run): the
approved main markup with every unit filled and every component inlined from its fragment, except
the components listed in `backend/app/data/monographs/Kutch-Ajrakh/native.json`. Those are drawn
by their native views from their specs, and the shell keeps a `<kv-slot component="<label>">` where
each one stands (one placed by another native view has no slot: its owner draws it).

- **The shell is React elements.** `AuthoredShell` reads the shell with `shellTree`
  (`lib/monographShellTree.ts`): each element on the way to a native slot becomes a React element
  (its attributes as `shellProps` converts them, `lib/monographShellProps.ts`), every other element
  keeps its inner HTML as written (`dangerouslySetInnerHTML`, which React never re-renders), and the
  slot itself becomes the native view. `components/monograph/ShellTree.tsx` draws the plan.
- **A native view is server-rendered where its fragment stood, with no wrapper.** `SlotRoot bare`
  makes `BundleView` draw the view without `div.kv-slot.contents`, so the page's DOM is the
  fragment's DOM, `authoredShell.css` treats it as the rest of the shell, and the kit's script,
  which runs after hydration, binds it as it binds a fragment. The kinds drawn natively here are
  pure markup: their behaviour stays the kit's until the views take it over (debt "Fragments are a
  bridge").
- **A native view's placed components are native too**, since the shell holds no fragment for
  them.
- **Proof.** `e2e/monograph-native-unit.spec.ts` renders the whole shell from
  `shared/monograph.document.golden.json` and compares it with the approved page's `main`, element
  by element and text node by text node, for the whole page with every native component in place.
  `e2e/monograph-native.smoke.spec.ts` runs in the smoke job against the built site with a local API
  that serves the golden document, and as edition 2 the same document drawn entirely from fragments.
  At 360 in light and at 1440 in dark (the native views are the same markup at every width and in
  either scheme, which the unit spec holds, and Monograph parity compares all six after a deploy)
  it checks that the page reads as the approved page (every
  line of `#kv-main`), that the first citation's popover and Fig. 1 answer as there, and that each
  native view looks as its fragment does on the same React page, every sticky or fixed bar hidden in
  both captures so a bar's place cannot differ between them (decision 0177). Each view is taken from
  the screen in tiles one 8-pixel step shorter than the screen, each tile scrolled to from the view's
  own top with a screen's room left below the page, once its pictures are decoded, its fonts ready
  and its box unmoved across two frames: a capture never inherits the scroll an earlier one left,
  which had shifted whole views by one device pixel, and never goes beyond the screen, where a
  capture had stalled the page for good. A page that stops drawing frames fails within seconds,
  naming every view it could not capture. Each of the three pages opens in a browser context of
  its own, within a minute, and is scrolled through one screen a step, each step answered within 15
  seconds and the whole scroll within 60 (`e2e/parity/parityVisit.ts`, the visit Monograph parity
  makes too); a page that stops answering while it opens (the approved page twice stalled there for
  good, on 24 November) is closed with its context and opened once more, and a second stall fails
  the run naming the page, the scroll it stopped at and the call frames its script is stuck in, if
  it stopped running script. Each of the two is its own test of at most 8 minutes (they took 2.0
  and 3.6 on GitHub), and the job's 45 hold them; the phone budget runs after them in the same job
  only when Frontend checks is dispatched with `phone_budget` (decision 0205). A Vercel preview
  cannot show a
  branch's `native.json`, because it reads the production API's stored document.
- **Native (73 of 80, 2026-11-23).** All except the ground figure
  `kutch-ajrakh/geography/why-here`, whose fragment is the React page's drawing captured in a
  browser (decision 0151), and the six page tools (`explainer`, `quiz`, `ask_next`,
  `language_switch`, `reading_level`, `generator`), whose views draw their own markup, behaviour and
  legacy scope for the React shell, so inside the authored shell they would nest a second scope and
  differ from the approved markup on purpose. The stage player and the two structure diagrams joined
  on 2026-11-23, once the stage player's stage 11 "Why" became a unit (decision 0164).
- **To serve it**, deploy `native.json` and the content: the deploy's `rebuild_stale_pages` runs
  `load_monograph` for each authored monograph before the web builds (RUNBOOK, Monographs), and the
  post-deploy **Monograph parity** run checks production. A stored version from before the ground
  figure joined the content has no `why-here` component, so the API places a live ground figure in
  it (`with_why_here`), which the approved capture need not match.

### Every cited sentence of the page is a text unit

Every cited sentence of the approved page is a text unit. Round 6 made 28 of them units (27 units,
`u1087` to `u1113`): each stage's "Cloth after" line and the stage player's sources-differ notes,
the what-if vat's differs note, the six comic captions, the masthead's GI line, the Suran card's
differs note, and the two quote attributions. The last 16, whose page text writes an apostrophe as
`&#x27;`, became 15 units on 2026-11-23 (`u1114` to `u1128`), since a unit now writes an apostrophe
and a straight quote as entities, as the approved page does (decision 0164): the stage player's
stage 11 "Why", the timeline's four card lines, the shared-science atlas's three sentences, two
lines of the Suran cards, the climate map's side line, and five in the shell (the colour key's
sources-differ note, the black passage's opening paragraph of two sentences, and two of the market
chapter's lines). The specs name them (`afterSentence`, `why`, `differs.body`, a text line's `unit`,
and `caption`, `registration`, `attribution` and `body` as a unit id or held text), the database
loads them with the other units, and the sources chapter's "Supports N sentences" counts
(`sentenceCounts`) take them in (`e2e/monograph-units-unit.spec.ts`).

Held text by design, not units: the answer's own sentences in the language panels and the generator,
which belong to the answer (cited by its own sentence ids, `rm:`) and would otherwise be published a
second time into the page's sections, in English and in Hindi and Urdu; and the PubChem record
citation of each structure, which cites a record, not a sentence. `backend/tests/research/test_science_spec_files.py`
holds that no science component keeps a cited passage outside a unit, and
`e2e/monograph-units-unit.spec.ts` that only these are held.

## The page-tool kinds

| Kind | Spec (`component_specs_tools`, `componentSpecsTools`) | View |
|---|---|---|
| `explainer` | kicker, title, sentence and key unit refs; `cardsLabel`; cards `{source, byline, quote or quoteUnit, locator, keyed}` | how to read a page: the keys a to d and the quote cards, title and grade from the source |
| `quiz` | title, dek, score, status unit refs; kicker; `nextLabel`; questions `{before, after, cite {key, sources} (optional: a delivered quiz has none, decision 0259), choices [{term, right, sentence nodes or one unit}]}`, one right choice each | one question at a time; a choice reveals each choice's cited sentence; the score is the reader's own (the `score` unit is the template's placeholder) |
| `ask_next` | `craft`, `action`, questions | links to the app's ask screen (`/ask?q=…&craft=…`), through sign-in for a reader who is signed out |
| `language_switch` | label; options `{lang, name, direction, status, href?}`; either the English unit and one panel per other language `{lang, direction, provenance, lede nodes, actions, section {kind, title unit, body nodes}, figure label, note units, plate}`, or every option's `href` and neither (the page's languages, decision 0233) | with panels, a segmented choice with each name in its language, every panel in the page and the others `hidden`; linked, `LanguageLinks`: a list of links to the page in each language, each name with `lang`, `dir` and `data-script`, its English name beside it, the page's own `aria-current` |
| `reading_level` | level, summary, detail, title and lede unit refs | a closed `details` that opens to the version; delivered by a contributor (decision 0233) |
| `generator` | stage, switch, replay, status; sections `{number, title or titleUnit, kind, text nodes or textUnit, media labels, split}`; `film` label; rail title and detail units; jobs | rests finished; "Watch it being made" replays one section at a time unless motion is reduced; the switch hides the AI media |

Every unit the layout places within a tool component is named by its spec, and nothing else is
(`tests/research/test_component_specs_tools.py`). `python -m app.scripts.extract_specs_tools`
writes `backend/app/data/monographs/Kutch-Ajrakh/specs/<label with / as __>.json`; `--check` reports
a spec file that differs from its extraction. The frontend parses those files with its shapes
(`e2e/monograph-tools-unit.spec.ts`).

A native view sits in its legacy scope (`LegacyScope`: `div.bx.bx-<scope> > div.screen`, `mb` for
the explainer, `sa` for the reading level, `rm` for the others) so the kit's styles reach it, and
uses none of the ids and hooks the kit's scripts bind (`#quiz*`, `#lang-*`, `.lang-seg`, `#gen*`),
so no script drives it twice.

## Reader settings

The page reads theme, high contrast, larger text and reduced motion from the attributes the app's
settings set on `<html>` (`data-theme`, `data-high-contrast`, `data-larger-text`,
`data-reduced-motion`; `lib/preferences.ts`), as the approved page reads them, and tells the kit
when any of them changes (`kv-prefs`). The menu's display tools change the app's own settings
(`useThemePreferences().update`) and carry no `data-kv-tool`, so the kit never toggles them too.

## How this document is kept true

| Claim | Kept true by |
|---|---|
| The document's runtime shape refuses what the backend refuses | `frontend/e2e/monograph-document-shape-unit.spec.ts` |
| Marks, units, slots and the page plan | `frontend/e2e/monograph-render-unit.spec.ts`, `monograph-units-unit.spec.ts`, `monograph-slot-unit.spec.ts` and `monograph-layout-unit.spec.ts` |
| The rail and chapter menu, and Kutch Ajrakh's chapter names as the approved page gives them | `frontend/e2e/monograph-rail-unit.spec.ts` |
| A craft's route draws its document or its record | `frontend/e2e/craft-monograph-unit.spec.ts` and `craft-without-monograph-unit.spec.ts` |
| Generated documents and the answer block kind | `frontend/e2e/monograph-generated-unit.spec.ts` and `monograph-blocks-unit.spec.ts` |
| A layout's sizes, margin entries, crops, pull quotes and placed figures, and a document without layout data drawn as before | `frontend/e2e/monograph-placed-layout-unit.spec.ts` and `monograph-homes-unit.spec.ts` |
| A generated page's colour key in its chemistry chapter, and its masthead naming the craft once to a screen reader with or without a photograph | `frontend/e2e/colour-key-unit.spec.ts` |
| The approved page's masthead, contents, margin notes, sub-rail and source groups on a generated page, at 360, 768 and 1440 in light and dark, and a passage's last popover docked whole at 1440 | `frontend/e2e/monograph-template-unit.spec.ts`, and `monograph-template.smoke.spec.ts` against the built site |
| A chapter's listed facts drawn as one cited list after its prose | `frontend/e2e/cited-list-unit.spec.ts` |
| Native views and the whole shell | `frontend/e2e/monograph-native-unit.spec.ts`, and `monograph-native.smoke.spec.ts` against the built site |
| The page tools, and a generated page's reading chapter with its linked language switch | `frontend/e2e/monograph-tools-unit.spec.ts`, `reading-tools-unit.spec.ts`, `backend/tests/research/test_component_specs_tools.py` and `test_language_links.py` |
| The first sheet: what it keeps and leaves, its names, its route, and the boxes a page draws named in it | `frontend/e2e/kit-first-sheet-unit.spec.ts` and `kit-first-scopes-unit.spec.ts` |
| The served page against the approved board | the Monograph parity run (`.github/workflows/monograph-parity.yml`), with the drawings added since the approval set aside (`frontend/e2e/parity/parityAdditions.ts`) |
| No handmade page is wider than its window at 360, 768 and 1440 px, at three text sizes | `frontend/e2e/monograph-width-unit.spec.ts` |
| Every piece of main's handmade pages, and of the live Kutch Ajrakh page, still stands and works | `node tools/nothing_lost/check.mjs`, run by `.github/workflows/nothing-lost.yml` |
| Every fact, source, figure, picture, link, measured value and doing a monograph ever held, its generated versions included, still stands, or `tools/nothing_lost/exceptions.json` says why not | `node tools/nothing_lost/inventory.mjs`, run by `.github/workflows/nothing-lost-inventory.yml`; its own planted losses in `tools/nothing_lost/inventory.test.mjs`; after a release `--take "handmade <commit>"` adds what is new to `tools/nothing_lost/inventory/<page>.json` |
| Every sentence an older version of a craft's page told is told on today's page, openly or when a figure is pressed, or settled by hand with the page's own words | `python -m plain_check` in `tools`, run by `.github/workflows/plain-check.yml`; the old sentences are `tools/plain_check/old`, the settled ones `tools/plain_check/settled`, and after a release `--collect` adds what the page told that day |

Re-read it when a route draws another subject, a native view replaces a fragment, or a page tool is added.
