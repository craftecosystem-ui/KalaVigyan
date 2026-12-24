---
name: kalavigyan-craft-monograph
description: Build one KalaVigyan craft page by hand to the Kutch Ajrakh bar — a custom monograph with a bespoke figure for every fact, researched to Ajrakh's depth — as one unattended nightly run or one contributor's session, claiming one craft at a time so many machines can work in parallel. Load it to run the nightly craft build, to claim and build a craft page, to resume a craft from its memory, or to brief anyone building a custom craft page.
---

# KalaVigyan craft monograph: one craft, built by hand, to the Ajrakh bar

This is the procedure every machine follows: the owner's nightly machine, and every contributor's Claude Code. Read `.claude/craft-memory/ground-rules.md` first. It holds the owner's rules, and they override anything here. Then read `.claude/craft-memory/lessons.md`.

## The bar

Kutch Ajrakh's approved page is the bar: `frontend/public/monographs/kutch-ajrakh/index.html`, served at `/crafts/Kutch-Ajrakh`. It holds:
- 68 sources and 348 citations;
- about 71 figures, each designed for its one fact.

A page that only meets the checklist does not meet the bar. Before you call a page done, set it beside Ajrakh, chapter by chapter, and say where it falls short.

**Ajrakh is the floor, not the template, and every page beats the one before it** (the owner, 2026-11-28). What made Ajrakh work is that it was creative and got things right on its own, without a yardstick:
- Its maps and timelines are the right ideas. Keep them, and replace any of them when you find a better way to tell the fact.
- Each new page must be better than the best custom pages live so far, Agra Marble Inlay and Bamboo Root Carving as the owner judged them on 2026-12-11 (`queue.md` names them): newer ideas, richer research, figures no earlier page had. Better is judged by eye, page beside page, never by counts of sentences or figures (lesson 81).
- `lessons.md` records what made each page better, so the next one starts from there.

Read decisions 0100, 0105 and 0106 in `docs/decisions/` for how Ajrakh was built: hand-built, approved by the owner, served as built, and ported to structured content only afterwards. Every craft here follows that path.

## One run, step by step

Each run takes one craft forward as far as its budget allows. It leaves the craft's memory so the next run, on any machine, carries on.

1. **Sync.** `git fetch` the KalaVigyan repository (`craftecosystem-ui/KalaVigyan`) and pull `main`.
2. **Resume or claim.**
   - A craft is claimed when a branch named `craft/<Slug>` exists on GitHub; the slug is the craft's KalaVigyan slug.
   - If you hold a claim whose `.claude/craft-memory/crafts/<Slug>/state.md` is not `DONE`, resume it.
   - Otherwise take the first craft in `.claude/craft-memory/queue.md` that has no `craft/<Slug>` branch. Claim it by pushing a new branch of that name. Pushing a new branch is atomic: if it already exists, the push fails and you take the next one.
   - Never work on a craft whose branch another machine holds, unless its last commit is more than 7 days old. Then record the takeover in its `state.md`.
3. **Read its memory.** Read `crafts/<Slug>/state.md` and every file beside it: storyboard, research log, decisions. Start where it says.
4. **Run every phase in one run; one craft a night is the aim.** Resume from the saved phase if a limit cut the last run. Each phase's output lives in the craft's memory folder and is committed to its branch.
   1. **Storyboard.** Write `storyboard.md`:
      - the craft's own story;
      - chapters at Ajrakh's scale, each paired with its counterpart in Ajrakh and in each best live page (the table "Ajrakh and the best pages, by role");
      - for every figure: its one fact or quantity, the facts or dataset behind it, a form designed for it (SVG, canvas, three.js, a short film, a lab the reader works, a specimen, a cross-section, a map), what the reader does with it, how it reads at 360 px and on paper, and why this form beats a stock chart;
      - **the homes:** for each central fact, the one figure that tells it; anywhere else it is a phrase and a link;
      - **the targets:** for each chapter, a number of cited sentences and of works, at or above its counterpart in the best live page. Count that page with `node .claude/craft-memory/tools/chapter-counts.mjs <its Slug>`; a chapter with no counterpart takes the best page's median chapter. The page's totals beat the best page's;
      - **the real things:** for each object a figure explains, the photograph or film still it labels: leader lines, outlines and tap-to-highlight areas on the image itself, never a tracing of the object (lesson 82). Drawings are for what no camera shows: a mechanism, an inside, a section, the chemistry;
      - **the scans:** the craft's 3D scans and any openly licensed museum scan of its kin, from `.claude/craft-memory/scans.json` (lessons 83, 87), and the figure that shows them;
      - a short "wow" list.

      Also write `research-gaps.md`, each gap naming its chapter and the figure it feeds. Use `get_page` (brief, coverage) and `list_field_photos` through the KalaVigyan MCP to see what is held.
   2. **Research to target.** Fill each chapter's target through the KalaVigyan MCP, with facts that bear on this craft: its own materials, place, people and record (lesson 46). A fact about the world in general is refused by the gate, and on the page it becomes a wall.
      - `search_sources` and `read_source` with quote checks;
      - `propose_facts`, then `get_proposal` until DONE;
      - `propose_structure` for stage, native and botanical entries, naming a fact the page already holds as `claim_id` instead of restating it (decision 0268);
      - climate and geography values from the site's own district data (`/api/map/districts/{lgd}`), never typed in;
      - the Field Repository's interviews are already transcribed: look at `/voices/<id>` before transcribing, and supply a transcript at that address (lesson 64). Give each `/voices/<id>` recording its own entry in `source-titles.json`, titled by its topic (its stage label), the workshop, the date and its length, never its speaker's name, with the Centre as byline: recordings of one date share a title, and the stitch folds sources by title (lesson 74);
      - a fact with no quoted source in `citations.json` is never cited: re-source it, or the figure does without (lesson 67).

      Log every source and fact id in `research-<lane>.md`, each fact with its chapter and its home figure. After the settle pass, write each chapter's published facts and new works beside its targets in the storyboard.

      **The build starts only when every chapter is at target:** its published facts reach its sentences and its works reach its works, or its shortfall is listed in `research-gaps.md` as a named gap with what was searched. A chapter short of target with no named gap goes back to research, not to a builder (lesson 48).
   3. **Build.** Write the page into `frontend/public/monographs/<slug-lowercase>/`:
      - start from the best live page's `frame.html` and `stitch.mjs` (lesson 9), renamed. Add `.claude/craft-memory/template/frame-additions.css` to the frame as `<style id="kv-frame-additions">`, right after `<style id="kv-frame">`, and the page's line token `--dye-<abbr>-line` to `kv-page-tokens` (lesson 52);
      - copy `.claude/craft-memory/template/chapters/README.md` into `chapters/`, replacing `{Craft}`, `{Slug}`, `{slug}` and `{abbr}`. It is the page's contract, with the drawing-and-notes layout `.fig-dn` and a worked example;
      - write each chapter to its own file in `chapters/`; parallel lanes may each write their chapters, each following the builder's rules and the check loop below;
      - each fact goes into its home figure: a label, a state, a note, a data table. Never a wall of side research; what does not bear on the craft is left out;
      - stitch the chapters into `index.html`; an integration lane makes the lanes' work one page and carries out their cross-lane fixes (lessons 36, 56). It numbers the lanes' plain links to each other's figures (lesson 66) and merges `img/credits.json` three ways, against the common base, never as a union (lesson 69);
      - a script that rewrites a memory or page file keeps its LF endings and its own indent (`source-*.json` use 1) (lesson 70);
      - every figure is bespoke code over cited facts;
      - every sentence carries its citation as Ajrakh's do, its quote taken from `get_facts`, never typed by hand;
      - pictures go in `img/` with their licence, author and source. Search widely: museum collections (CC0 ones such as the Met, Cooper Hewitt, the Rijksmuseum and LACMA, and non-commercial ones such as the British Museum and the V&A, since KalaVigyan is non-commercial), Commons, Flickr and Openverse, the GI journal, reports. NC licences are fine with their credit; show an ND picture whole, never cropped. Field photographs sit beside these, never instead of them.
      - an object is shown by its photograph with its labels on it: an SVG over the image, its `viewBox` the photograph's own pixel size, so each label stays on its spot at 360 and at 1440. A tracing stands in only where no photograph of the thing exists, and says so (lesson 82);
      - the craft's 3D scans go in the kit's scan shelf, copied from `.claude/craft-memory/template/scan-shelf.md` (markup, styles and figure script): a figure with `data-script` whose buttons carry `data-scan`, `data-poster`, `data-alt` and, for a shape-only scan, `data-finish="plain"`, its script calling `KVScan.shelf(fig, kit)` once `three`, `addons` and `scan` are loaded (add `addons: '/monographs/kit/vendor/three-addons-0.187.0.min.js'` and `scan: '/monographs/kit/scan.js'` to the frame's `VENDOR`). Its posters are copied into `img/` as `scan-<piece>.webp`, each with its entry in `img/credits.json`, since the stitch serves every picture from `img/` and shows each once. Put it well below the first screen, so the 3 MB first load holds (lesson 84). A new scan gets its web copy with `.claude/craft-memory/tools/scan-prepare.mjs`, its entry in `scans.json` and its poster from the `Scan posters` workflow, through the lead's pull request to main (lesson 86). Captions come from cited facts; the workshop's own caption in `scans.json` is the team's words, never a fact. Credit the scan as `scans.json` does, and name a piece's craft or place only from the workshop's word (lesson 87);
   4. **Review: the AI reviews its own page; no person does.** Loop until it passes, up to four rounds this run:
      - **Checks first.** Every lane runs the check loop on its own branch and clears its chapters' checks. Then the lead merges the lanes, stitches, and runs the quick render on the craft branch. A reviewer is called only when every hard gate passes and the `checks` in `gates.json` are clear, or each one left is named in `state.md` with the reason.
      - Run `node .claude/craft-memory/runner/review.mjs <Slug>`. It renders this page, Ajrakh's and each best live page (`queue.md` names them; their screens are in `best/` and `best-2/`) at 360 and 1440 px, light and dark, with reduced motion on and off, into the gitignored `review/` folder. It writes `gates.json`: at least as many figures as Ajrakh, every citation resolving, no console errors, no sideways overflow, no serious accessibility violations, and a first load under 3 MB. Ajrakh's own file fails accessibility and weight, so a page built from its shell must fix both.
      - Every hard gate must pass.
      - A machine with no browser renders in CI instead: the craft pull request's `Craft page` workflow keeps the gates (`craft-page-review-gates`) and the reviewer's screens (`craft-page-review`) while the pull request is a draft; once it is ready only `Craft page gates` runs, so a change after that renders by hand. When the pull request's runs do not start, start it by hand: `gh workflow run "Craft page" --ref craft/<Slug> -f slug=<Slug>`.
      - Spawn a reviewer subagent with fresh context. It works alone: its brief says "no subagents and no forks" (lesson 68). Give it only the screenshots of this page, of Ajrakh and of each best custom page live so far (`queue.md` names them), chapter by chapter, plus the gates, the storyboard, this skill's bar and the last round's review. Never give it a lane's notes or an account of what changed: a lane's notes are not a review (lesson 55). It returns `review.md`: for each chapter, a pass or fail against Ajrakh's chapter and each best live page's, judged by eye and never by counts (lesson 81), and every concrete defect (a stock-looking figure, an empty or cramped figure, an object traced where its photograph labelled would be truer, a fact told twice, thin research, weak opening), and for each of the last round's defects whether the screens show it fixed.
      - The reviewer also judges what the checks cannot: materials drawn in theme tokens that invert, collisions, stock forms, and the people rules (below) in every chapter.
      - Each defect goes to the lane that owns its file. A people-rule defect is fixed by searching every chapter file and figure script for its class, `desc`, `title`, alt and screen-reader text included, not only the places the review lists (lessons 71, 75). For pictures, open every image file in `img/` whole at both sizes, not only the page's crop (lesson 77). The lanes fix, run the check loop again, and you render and review again.
      - The review passes only when every chapter passes, every gate is green, and the page brings at least one idea no earlier page had. If four rounds do not pass, save the defects in `state.md`; the next run starts from them.
   5. **Go live.** When the review passes:
      - write `Verdict: PASS` and the `Page: <digest>` line that `review.mjs --verdict` prints into `review.md`;
      - run `node .claude/craft-memory/runner/review.mjs <Slug> --verdict`; it must pass;
      - if you change the page after the passing review, even with a fix the reviewer prescribed exactly, run a quick render and have a fresh reviewer check those changes before you write the `Page:` line (lesson 80);
      - check that every file type in the page folder is text or is listed in `BINARY_SUFFIXES` (`tools/hygiene/text_files.py`); a new binary type goes to main in its own PR first, since the craft PR touches only its two folders (lesson 79);
      - mark the pull request ready.

      The `Craft merge` workflow merges it when every file is in the craft's two folders, the verdict holds and CI is green. The site then serves `frontend/public/monographs/<slug-lowercase>/index.html` at `/crafts/<Slug>` by itself. Set `state.md` to `LIVE`. Name it in `queue.md` as a best page only when its reviewer judged it better than every best page there, side by side, and say so in the line; the owner may overrule (ground rule 14).

      A page that fails review never goes live.
5. **Before the run ends** (budget spent, usage limit near, or phase done):
   - Commit and push the craft's files and memory.
   - Update `state.md`: the phase, what is done, what is next, what blocked, and the tokens and minutes this run used.
   - Add any lesson that the next craft needs to `.claude/craft-memory/lessons.md`, in a separate small pull request to `main`. Write each rule a builder must follow into this skill or the template in the same pull request, not into the craft's build brief, where the next craft relearns it (lesson 60).

## The builder's rules

Every lane follows these from its first draft, with the page's `chapters/README.md` and every lesson. Bamboo Root Carving's reviews found them broken round after round, and Nizamabad Black Pottery's and Konark Stone Carving's added the dark materials, the blank panels, the cut labels and the people rules.

- **One fact, one home.** Cite only published facts, each read whole with `get_facts`. A fact lives in the figure the storyboard names; elsewhere it is a phrase and a link. Search the stitched page for each fact id before you keep a sentence. What-if cards, the quiz, the retelling and the differ board name a consequence and link the home (lessons 24, 51). The words left where a repeat is cut only point ("For the firing, see Fig. 33") and claim nothing of their own (lesson 72).
- **Figures, not walls.** A fact goes into its figure as a label, a state, a note or a table row. Prose never retells a figure's labels (lesson 57).
- **No blank column.** A drawing with its notes uses `.fig-dn`: the drawing across the figure, the notes under it in columns that balance. Never a drawing in one column beside its notes in another (lesson 49).
- **No blank panel.** At 1440 a drawing with the detail to carry it takes its panel's width (a wide layout from 1200 px); narrow drawings go two to a row; a picture grid's short last row is centred or its cells span. Nothing leaves 250 px of the panel blank on both sides (lesson 62).
- **Readable at 360.** Labels measure a cap height of 9 px or more in the 360 screens (lesson 54), and each stays inside its own drawing: count it at about 0.47 em a character before placing it (lesson 63). Every control is at least 44 px tall below 640 px, whatever the pointer (lesson 53). A picture whose labels are its point shows them whole (lesson 58).
- **Dark mode.** A stroke on the panel uses the page's line token, and a stroke on a light material keeps its fixed ink (lessons 37, 52). A material is drawn opaque from its `--dye-*` token, never from an ink, surface or ramp token, so it never inverts between the themes. A dark material sits on a card that stays light, or wears a fixed pale rim of 2 px or more; every other fill reads at 3:1 against the dark panel (lesson 61).
- **People.** As the owner ruled (lesson 71): a person whose age is unrecorded and may be young is shown as hands and the work only, never a face, torso, clothing, lap, legs or feet, in photographs, stills and tracings (lesson 76); every file in `img/` is cut so at its full extent in both sizes, 40 frame px clear of any person, checked in its source frame with the contrast raised (lessons 77, 78), and a picture or size the page does not load is deleted with its credit; no words credited to a named maker, even from a published interview; a public master keeps his works, posts, training and honours, never his family, descent, childhood, schooling, home, land or earnings, and is never quoted by name; nothing singles out one named woman, so where one named maker is a woman, makers' accounts say "they" or the role, never a gendered pronoun (lesson 75); a traced body carries no one else's injuries under a name; a named maker appears only in the captions the lead allows.
- **Credits and sounds.** A credit's author is the name alone; the stitch adds "Photo:" (lesson 65). A sound from the Centre's film is used only when its spectrogram shows the struck object and no speech, and its caption says what it is and is not (lesson 73).
- **The storyboard's form.** Build the figure the storyboard designed. A better form, or one you cannot build, goes in your notes with the reason (lesson 59).
- **Your files only.** A fix in another lane's file goes in your notes under "For other lanes", by the lane and file that own it. The lead or the integration lane hands it on (lesson 56). A link to another lane's figure is a plain link with words, `<a class="kv-figref inline" href="#fig-…">…</a>`, since your stitch cannot number a figure not on your branch; the integration numbers it (lesson 66).

## The builder's check loop

A lane checks its own chapters in CI, as the reviewer will see them, before it hands back. No local browser.

1. Stitch with `--strict`, and commit the stitched `index.html` with your chapters on your lane branch: the render reads the committed page. The lead stitches again after merging, so a conflict in `index.html` is settled by stitching, never by hand.
2. Push, start the quick render on your branch, wait for it, and fetch its screens. The new run is listed a few seconds after the dispatch; check that its id is not the last run's.
   ```
   gh workflow run "Craft page" --ref <lane branch> -f slug=<Slug> -f quick=true
   gh run list --workflow "Craft page" --branch <lane branch> --limit 1 --json databaseId -q ".[0].databaseId"
   gh run watch <run id>
   gh run download <run id> -n craft-page-review -D <a scratch folder>
   ```
3. Read `gates.json`: every hard gate, then the eight measured `checks` in your chapters:
   - `blankColumns`: a column of a figure or opener ending 200 px early at 1440;
   - `panelBlanks`: a drawing that leaves 250 px or more of its panel blank on both sides at 1440, or a picture grid's row two thirds empty;
   - `smallLabels`: labels under 12 px at 360;
   - `clippedLabels`: SVG labels cut 2 px or more by their own drawing's edge at 360;
   - `smallTargets`: tap targets under 44 px at 360;
   - `darkStrokes`: strokes under 2 px and 3:1 in 360 dark;
   - `darkFills`: fills under 3:1 on the 360 dark panel with no 2 px rim, and `--dye-*` materials that invert between the themes;
   - `toldTwice`: facts told in more than one chapter.
4. Look at your chapters' screens in `page/1440-light-reduced/`, `page/360-light-reduced/` and `page/360-dark-reduced/`, at twice their size, for what no check measures: collisions, a picture that does not show its caption, a stock form.
5. Fix and render again until your chapters clear the checks. A check you cannot clear, or judge wrong, goes in your notes with the reason; never report it cleared.
6. Write the run id and what it cleared in your notes. The lead reads the render, not the notes (lesson 38).

## Budget and stopping

- A craft's compute is about one to two hours: storyboard and research about 30 minutes, the chapters in parallel about 45, review rounds about 30. One account's night holds that. Its weekly cap is the real limit.
- Stop cleanly before the limit: an unsaved hour is lost.
- If the usage limit cuts a run, the next run resumes from `state.md`. That is why it is written after every phase.
- Spend on the page, not on ceremony: give subagents only their chapter's storyboard, the conventions and the facts they cite.

## Many machines at once

- One craft, one branch, one folder. Two machines never write the same craft's files, so their work cannot collide.
- Shared things change only through the lead's pull requests: this skill, `ground-rules.md`, `.claude/craft-memory/template/` and `tools/`, Ajrakh's shell, the kit, the design system and shared family figures. A craft's run may propose such a change in its notes; it never edits one.
- Facts go through the KalaVigyan gates whoever proposes them, so concurrent research is safe. Search before proposing, and a duplicate is refused rather than stored twice.
- Each contributor runs under their own Claude account and their own KalaVigyan account. Usage limits are per account.

## Never

- Assemble the page through `propose_page`, `edit_draft` or `compose_component`. Those make the generated page the owner rejected (2026-11-28).
- Invent a value, a quote, a date or a place.
- Generate an image, except a comic's panels made by the team with Gemini or ChatGPT.
- Use another craft's place or photograph as this craft's.
- Merge anything yourself: the `Craft merge` workflow merges a passing craft pull request. Never press a confirm link or change production settings.
- Print a secret.
