# 0258. KalaVigyan is non-commercial, so NC and ND terms are shown on its pages, NC never leaves them and ND is never cropped

KalaVigyan shows pictures and reads full text under Creative Commons non-commercial (NC) and
no-derivatives (ND) terms on its own pages and in its answers, and draws from NC datasets. Each
picture keeps its licence and credit. An NC picture or dataset never leaves the site: a page's PDF
and Word, the MCP tools' results and the open-data exports name and link it instead. An ND picture
is never cropped: it is shown, copied and handed on whole. GODL-India, the UK OGL, ODC-By and ODbL
are read as the open licences they are, and a museum's open-access statement or its own
non-commercial terms (the V&A's) on the source's own record is shown but never handed on. Curated
dossier pictures and Europe PMC figures follow the same rules. A picture given under the image declaration is copied into a
page's PDF and Word. All rights reserved, unknown and missing terms stay refused.

Date: 2026-11-28. Status: accepted (the owner, 2026-11-28: "It is non-commercial."; decisions 0013,
0065, 0114 and 0192 refused NC and ND terms as the lead's choice, never the owner's, which shut out
the British Museum's CC BY-NC-SA pictures, every NC picture on Flickr and Berkeley Earth's data;
the lead's scope check of the same day added datasets, ND and declared pictures in exports; on
2026-11-29 the owner said "reverse everything you recommend reversing", which adds rows 18 and 44 of
the audit `.lead/data/audit/decisions-without-owner.md`: row 18, every licence outside four families
refused by 0192, and row 44, contributors' own pictures dropped from page exports by 0208). It
amends [decision 0013](0013-review-fixes-quotes-licences-scope.md) (item 4, full text public only
under an open licence), [decision 0065](0065-climate-risk-and-ask-the-map.md) (item 2, Berkeley
Earth not used as non-commercial), [decision 0114](0114-kinds-and-datasets.md) (item 5, a
contributed dataset open and redistributable),
[decision 0192](0192-open-licence-pictures-placed-by-their-page.md) (item 3, only four licence
families) and [decision 0208](0208-every-page-downloaded-from-the-page-with-its-pictures-and-its-words.md)
(item 2, NC, ND and "Contributed to KalaVigyan" pictures never copied). It is
amended by [decision 0310](0310-a-museum-s-picture-may-be-used-by-permission-and-an-unproven-picture-says-on-the-card-what-it-shows.md) (item 2, for museum pictures used by permission) and by
[decision 0311](0311-a-page-built-by-hand-may-show-pictures-used-with-permission-named-by-their-holder-and-never-handed-on.md) (for pictures a page built by hand shows by permission). The contracts are
`docs/contracts/image-contributions.md`, `mcp-ask-and-upload.md`, `knowledge-api.md`, `research.md`,
`explainer.md`, `monograph-document.md` and `component-specs-plates.md`; the rules an agent follows
are in the sources and dataset references and the contributor skill.

| For | Read |
|---|---|
| Open licences, full text and the chunk ACLs | [decision 0013](0013-review-fixes-quotes-licences-scope.md) |
| The climate datasets chosen | [decision 0065](0065-climate-risk-and-ask-the-map.md) |
| The dataset record and contributed datasets | [decision 0114](0114-kinds-and-datasets.md) |
| Open-licence pictures placed by their page | [decision 0192](0192-open-licence-pictures-placed-by-their-page.md) |
| A page's PDF and Word with its pictures | [decision 0208](0208-every-page-downloaded-from-the-page-with-its-pictures-and-its-words.md) |
| The page layout's sizes and crops | [decision 0254](0254-a-preview-refuses-what-the-confirm-refuses-a-layout-names-only-what-exists-and-a-duplicate-shows-the-same-thing.md) |
| Every decision, by group | [README.md](README.md) |

## Context

- **One test meant three things.** `research/licences.open_licence` (CC0, CC BY, CC BY-SA, PDDL, the
  public domain) decided what the site may show, what it may copy into a file and what it may hand
  on. NC terms allow the first to a non-commercial site and forbid the others under open terms; ND
  terms allow all three for a picture left whole. Both were refused everywhere: by `give_pictures`
  by page (`open_pictures.credited_licence`), the Openverse search (`license=by,by-sa,cc0,pdm`), an
  answer's `INLINE` picture (`MediaRef`), `propose_dataset` (`dataset_proposals.record_problems`),
  and full text, stored for researchers only (`live_source_store.chunk_acl`).
- **Where the site hands things on.** A page's PDF and Word copy each picture whose credit
  `open_licence` passes (`page_export_pictures.copyable`), so a picture given under the image
  declaration, credited "Contributed to KalaVigyan", was described though its declaration lets the
  Centre publish it; `give_pictures` returns each accepted picture's thumbnail; the pictures search
  returns each picture's file and Commons widths; `check_pictures` returns each searched picture as
  a JPEG; the open-data tables and the Zenodo deposit hold facts, citations without their quotes,
  sources and dataset records with their `redistributable` flag, and no picture or dataset value.
- **Crops.** A generated plate takes its contributed picture's focal box and a layout entry's crop
  (`monograph_generated_pictures.plate_spec`), the web applies the layout's crop again
  (`lib/monographPlacement`), and the kit frames fill with `object-fit: cover`. An ND licence
  forbids the adaptation a crop makes; a copy at another size or format is not one.

## Decision

1. **Three tests, one home** (`research/licences`). `open_licence` keeps its meaning, terms under
   which anyone may share and adapt a thing. `shown_licence` adds Creative Commons
   BY with NC or ND terms (BY-NC, BY-NC-SA, BY-ND, BY-NC-ND, any version and port), by name, by
   prose naming one once its NC and ND words are set aside, or by deed address
   (`SHOWN_LICENCE_URL_PREFIXES`). `licence_restrictions` names every restriction in a licence and
   its address; callers ask `displayable` (shown, and all rights reserved in neither),
   `copied_whole` (an open or Creative Commons licence, not NC: open or BY-ND), `redistributable`
   (open, no restriction
   in either) and `no_derivatives`. Terms that are not a public licence ("free for non-commercial
   use") are read as a museum's terms (item 2); others ("free for personal use") stay refused.
2. **The open licences outside the four families, and museums' statements (audit row 18).**
   `open_licence` also reads the Government Open Data License - India (by name, "GODL-India", or its
   `data.gov.in` address), the UK Open Government Licence (by its exact name or its
   `nationalarchives.gov.uk` address, since "OGL" alone also names a games licence), ODC-By and ODbL
   (`EXACT_OPEN_NAMES` are never matched inside prose, so "an open database" or "Open Government
   Data Platform" is no licence). `shown_licence` also takes a museum's or library's open-access
   statement as the source's own record states it (`MUSEUM_TERM_NAMES`: Flickr Commons' "No known
   copyright restrictions"; `MUSEUM_TERM_URL_PREFIXES`: Flickr's Commons usage page and the
   rightsstatements.org No Copyright statements). Such a statement grants no licence, so the picture
   is shown and never handed on (`copied_whole` asks for a Creative Commons or open licence). A
   museum's own non-commercial terms are read the same way, as the owner's ruling that KalaVigyan is
   non-commercial settles them (the lead, 2026-11-29): "free for non-commercial use", "non-commercial
   use only" and the V&A's terms of use address (`vam.ac.uk/info/va-websites-terms-conditions`).
3. **Shown wherever the site takes an open picture.** `give_pictures` by page takes NC and ND
   pictures, refuses all rights reserved by name and anything else naming its licence; the credit
   names the licence the address carries when the stated name omits a restriction ("CC BY 2.0" with
   `.../by-nd/2.0/` is CC BY-ND 2.0). Openverse is asked for the four NC and ND codes too, and an
   answer's picture under them is `INLINE` (`images.shown_licensed`). Europe PMC figures take an
   article under BY-NC, BY-NC-SA, BY-ND or BY-NC-ND as well (`europe_pmc_figures.LICENCE_NAMES`,
   `shown_licence` on the article and its full text's licence address); where they are asked for is
   unchanged. A curated dossier's picture is checked (`entity_rules.picture_problems`) and made
   `INLINE` (`curation_records`) by `displayable`, and a curated ND picture drops its focal box and is
   drawn whole (`curated_plate`); the dossier names a picture by its address, never its file.
4. **An NC picture never leaves the site; it is named and linked.** A page's PDF and Word give it by
   its description and credit with the note `PICTURE_CLOSED`, now followed by the address its
   credit links (`PageTexts.link`). `give_pictures` returns no thumbnail for it
   (`OpenSource.handed_on`); the pictures search names it with no `imageUrl`, `originalUrl` or
   `widths` (`FoundPicture`'s file fields became optional; `openLicence` stays `open_licence`'s
   answer); `check_pictures` names it by its page and reads no file for it (`ShownCheck.picture` is
   empty). The open-data and Zenodo exports carry no picture, quote or dataset value, as before.
   A preview's screenshots and a page's share card show the page as a reader sees it.
5. **An ND picture is never cropped.** `OpenSource.whole` marks it; its plate takes neither its
   focal box nor the layout's crop and carries `whole: true`, which the spec refuses beside a focal
   box. The web drops the crop for a whole picture (`monographPlacement.pictureOf`), so its frame
   takes the picture's own shape, and fits it whole with `object-fit: contain`
   (`SpecPicture.pictureStyle`, the masthead too). An answer's ND picture is read from its licence
   on the web (`lib/pictureTerms.shownWhole`, a mirror of `no_derivatives` for the `MediaRef` the API
   already sends) and fitted whole. A page's PDF and Word copy it whole, as its terms allow, at the
   paper's width; the MCP tools hand it back whole.
6. **A picture given under the image declaration is copied into the file (audit row 44).** The
   declaration lets the Centre publish the picture, so `copyable` also takes a plate whose `src` is
   the contributed address (`/api/crafts/contributed/<id>`) and whose credit is not a "Photo: " credit (a
   photograph, a drawing or an AI image), read from the site's own host; a themed drawing (SVG)
   stays described, since paper reads rasters only. An open-licence contribution at the same
   address is judged by its licence. `PAGE_EXPORT_EDITION` 3, so no file made before is served.
7. **NC datasets are drawn from, never handed on.** `propose_dataset` takes CC BY-NC and
   CC BY-NC-SA datasets, and a museum's non-commercial terms, with `redistributable` false, refuses one claiming `redistributable` under
   such a licence, and refuses ND, all rights reserved and unknown terms (a chart, table or layer
   drawn from data derives from it). The map layers review says "Its licence lets KalaVigyan draw
   it, and its record says whether anyone may share it". `DatasetCredit` already says such a
   dataset is shown on the site only, and the open data lists its record with `redistributable`
   false and never its values.
8. **NC and ND full text is public** (`chunk_acl` asks `shown_licence`), so KalaVigyan's answers and
   pages may read and quote it for everyone, and a Zenodo record under such terms offers its file.
   `RESEARCHER` stays only where the terms themselves grant no public display: all rights reserved,
   a publisher's own text-and-data-mining or access terms (`publisher-specific-oa`, `implied-oa`,
   `other-oa`), a missing licence, and a T4 page's licence declared about itself. The MCP source
   tools still mark a licence `openLicence` by `open_licence`, the test of handing on.

## Consequences

- The British Museum's and Flickr's NC pictures can fill a page's masthead, stages and chapters,
  and an answer may show them; the page's download names and links them, so the PDF of such a page
  holds fewer photographs than the page. An agent placing one sees no thumbnail and reads its
  credit and page instead. An ND picture cannot be cropped to fit a frame, so a layout should place
  it where a whole picture reads.
- A page's download now holds its contributors' photographs and drawings and its AI images; each
  is read from the site, so production's `PUBLIC_WEB_URL` must reach `/api/crafts/contributed/`.
- No NC dataset is registered yet. A chart, table or map drawn from one is drawn in a page's PDF and
  Word as on the page, with its credit, as a figure and not as values; keeping such figures out of
  the files, as NC pictures are, is left for the owner to ask before the first NC dataset is used.
- The web reads ND from an answer picture's licence words itself, a second home for that one rule;
  moving it onto the `MediaRef` the API sends would change a stored contract and its goldens.

## How this record is kept true

It is not edited after acceptance except to mark it superseded: a later choice is a new record that
names this one, and the table above links the two both ways. It records the choice as taken on
2026-11-28; what the code does today is in [ARCHITECTURE.md](../ARCHITECTURE.md) and the
[contracts](../contracts/README.md). Its rules are tested by `backend/tests/write_back/test_licences.py`,
`backend/tests/research/test_open_pictures.py`, `backend/tests/research/test_dataset_proposals.py`,
`backend/tests/research/test_map_layer_proposals.py`, `backend/tests/db/test_open_pictures_db.py`,
`backend/tests/db/test_picture_checks_db.py`, `backend/tests/exports/test_page_pictures.py`,
`backend/tests/open_data/test_open_data_files.py`, `backend/tests/mcp/test_lookup_tools.py`,
`backend/tests/mcp/test_reference_limits.py`, `backend/tests/sources/test_image_adapters.py`,
`backend/tests/sources/test_zenodo.py`, `backend/tests/sources/test_europe_pmc_figures.py`,
`backend/tests/curation/test_curation_import_plan.py`, `backend/tests/layouts/test_generated_chapters.py`,
`frontend/e2e/picture-terms-unit.spec.ts` and
`frontend/e2e/monograph-placed-layout-unit.spec.ts`.
