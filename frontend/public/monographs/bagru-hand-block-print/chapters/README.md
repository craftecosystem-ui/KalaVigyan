# Writing a chapter of Bagru Hand Block Print

The page is `frame.html` plus one file per chapter, joined by the stitch script into `index.html`. Read `kalavigyan-design` and the craft's storyboard first.

## What you own

| You write | Never touch |
|---|---|
| `chapters/NN-key.html`, your one chapter | `frame.html`, `index.html`, another chapter's files |
| `figures/fig-<name>.js`, one file per figure that needs a script | `/monographs/kit/*` |
| `img/<picture>-500.jpg` and `-960.jpg`, plus their entry in `img/credits.json`, whose `author` is the name alone (the stitch adds "Photo:") | |

- `NN` is the chapter's place in the page (`01`, `02` and so on). `key` is lower case with hyphens.
- The lead adds the marker `<kv-slot chapter="NN-key"></kv-slot>` to `frame.html` where your chapter goes.
  - It is an element, not an HTML comment, because the Hygiene check that `Craft merge` waits on refuses any `<!--` in an `.html` file.
  - For the same reason, write no comments anywhere: none in a chapter, a `<style>` or a figure script.
- The masthead's picture and lede are `chapters/masthead-picture.html` and `chapters/masthead-lede.html`, and dataset credits are `chapters/data-credits.html`. Each fills its `<kv-slot part="...">`. The lead owns all three.
- The best page live, named in `.claude/craft-memory/queue.md`, uses every convention below except the drawing with its notes; copy its patterns. The earlier hand-built pages in `frontend/public/monographs/` are the other models.
- A fix in another lane's file is never yours to make. List it in your notes under "For other lanes", by the lane and the file that own it; the lead hands it on.

## A chapter's skeleton

```html
<section class="kv-ch" id="the-glaze" data-label="The glaze and its colours" data-rail="Glaze" aria-labelledby="the-glaze-h">
<style>
#fig-oxide-colours .mark { fill: var(--chart-series); }
</style>
<div class="kv-wrap kv-chapter">
<div class="spread">
<div class="rail"><span class="numeral" data-ch-no></span></div>
<div class="main">
<p class="chapter-no in-main">Chapter <span data-ch-no></span></p>
<h2 class="t-h2" id="the-glaze-h">A title that states the chapter's point</h2>
<p class="t-lede"><span class="s" data-src="FACT-ID">A cited sentence.</span></p>
</div>
<aside class="margin note" aria-label="Sources in this passage"><ul data-notes></ul></aside>
</div>
<div class="spread">
<div class="main prose"><p><span class="s" data-src="FACT-ID">Another cited sentence.</span></p></div>
<aside class="margin note" aria-label="Sources in this passage"><ul data-notes></ul></aside>
</div>
<div class="spread"><figure class="kv-fig wide" id="fig-..." ...>...</figure></div>
</div>
</section>
```

- The file holds that one `<section>` and nothing around it. Nothing inside it is a `<section>`: the stitch refuses a file with two.
- `data-label` titles the chapter in the phone menu. `data-rail` is the rail's short label: one or two words.
- Stitch fills `data-ch-no`, the rail and the menu. Never type a chapter or figure number.
- Each passage is a `.spread`: `.main` for prose, `.margin` for its notes, `.wide` for a figure.
  - From 1200 px the spread is the rail numeral, a 680 px column and a 240 px margin. Below that it is one 66ch column.
  - `<ul data-notes></ul>` becomes the margin notes: each source's number, short title and year, shown the first time the chapter cites it.
  - A margin that also holds a small picture takes `class="margin note keep"`, so the picture still shows below 1200 px. The picture is no taller than the passage beside it; a short lead beside a tall picture leaves the column blank. Otherwise set the picture in the column as a plate.
- `.t-lede` sentences are what the Listen player reads aloud. Give each chapter one lede.
- Link to a figure with `<a class="kv-figref inline" href="#fig-..." data-fig-ref></a>`. Stitch writes "Fig. N". Link inside the sentence that needs it, never as a pointer sentence ("...: Fig. N").
- A figure in another lane's chapter is not on your branch, and your stitch refuses to number it. Link it in plain words, `<a class="kv-figref inline" href="#fig-...">the firing</a>`; the integration lane numbers it after the merge.

## Citing a sentence

Every reader sentence is a `<span class="s" data-src="...">` that names the KalaVigyan facts it rests on:

```html
<span class="s" data-src="d17e84b4-ee39-57d4-8a0a-3a968d0a6bde a3012896-b216-542d-af9e-478ba32957d2">Sentence text, ending in its full stop.</span>
```

- `data-src` lists fact ids from `get_page` (parts `["brief"]`), whole or by an 8-character prefix, separated by spaces. Read each fact with `get_facts` before you write its sentence.
- The sentence says nothing beyond its facts: no added date, cause, place or source.
- **One fact, one home.** The storyboard names the figure each fact lives in. Anywhere else, name it in a phrase and link that figure. Before you keep a sentence, search the stitched `index.html` for each fact id it cites. The phrase only points ("For the firing, see Fig. 33") and claims nothing of its own.
- **Prose never retells a figure's labels.** When a figure labels its numbers, the cited sentences are its labels or its notes, and no paragraph beside it says them again.
- Write no button and no number. Stitch does this for each sentence:
  - It reads each fact's quotes, locators and sources from `citations.json`.
  - It numbers sources in the order they first appear on the page, the same numbers in every chapter.
  - It adds the cluster Ajrakh uses, glued to the last word: `<button class="kcite" data-c="f:<fact ids>" data-g="g3 g7" aria-label="Sources 3, 7" ...>3,7</button>`.
  - It writes `#kv-cites`: `s` maps `g3` to the source (number, short and full title, byline, year, grade, address), and `c` maps `f:<fact ids>` to each verbatim quote with its source group and locator. Every quote shown comes from there, never from your text.
  - It builds the Sources chapter, grouped as Ajrakh's, with how many sentences each source supports.
- Ajrakh's `data-sid` (a sentence's stable id) and `data-pair` (one sentence told two ways) are optional marks for a figure that lights a sentence. They never replace `data-src`.
- One sentence, one cluster. Sentences never nest, and every `span.s` must cite: plain apparatus text ("Press a source…") stays outside `span.s`.
- Two sources that disagree: cite both in one sentence that says they differ, then put `<details class="differs">` after the paragraph, never inside it.
- A fact that is not held yet goes through the KalaVigyan gates (`propose_facts`, then `get_proposal`). Once it is published, run stitch with `--fetch`. Stitch refuses a sentence citing an unknown fact and names the sentence and its chapter.
- A fact with no quoted source in `citations.json` (a family's older seed facts) is never cited, and stitch refuses it. Re-source it through the gates, or the figure does without.

## A figure

```html
<div class="spread">
<figure class="kv-fig wide" id="fig-oxide-colours" data-script="/monographs/bagru-hand-block-print/figures/fig-oxide-colours.js" data-facts="FACT-ID FACT-ID" aria-labelledby="fig-oxide-colours-t">
<figcaption>
<p class="fig-no">Fig. <b data-fig-no></b></p>
<h3 class="chart-title" id="fig-oxide-colours-t">A title that states the finding</h3>
<p class="chart-dek"><span class="s" data-src="FACT-ID">One cited sentence that says what to look at.</span></p>
</figcaption>
<div class="fig-body"><svg viewBox="0 0 328 240" data-fit role="img" aria-labelledby="fig-oxide-colours-st fig-oxide-colours-sd"><title id="fig-oxide-colours-st">What the drawing shows</title><desc id="fig-oxide-colours-sd">Every value it draws, in words.</desc>...</svg></div>
<div class="fig-foot">
<p class="fig-status" data-fig-status role="status"></p>
<p class="src-line" data-src-line></p>
<details class="fig-table"><summary>All 6 values</summary><div class="fig-scroll" role="region" aria-label="The values, as a table" tabindex="0"><table><caption>...</caption>...</table></div></details>
</div>
</figure>
</div>
```

- The number, title, dek, drawing, source line and data table are all required. A picture without data (a plate) needs none of the table.
- A figure title is one line, two at most. A chapter title is at most two lines at 1440.
- `id` starts `fig-` and is unique on the page. Every id inside the figure starts with the figure's id.
- `data-facts` names every fact the drawing draws a value from. Stitch checks each one and writes the source line from them and from the figure's cited sentences.
- Every value drawn is a cited value: no interpolation, no invented curve between two readings, no derived number the facts do not state.
- Every SVG label stays inside its own drawing at 360. Count it before placing it, at about 0.47 em a character, and wrap it, move it inward or set it in HTML; the `clippedLabels` check reports a label cut by 2 px or more.
- At 1440 a drawing fills its panel: one with the detail to carry it takes the panel's width (a wide layout from 1200 px), narrow drawings go two to a row, and a picture grid's short last row is centred or its cells span. The `panelBlanks` check reports content that leaves 250 px or more of the panel blank on both sides, and a grid row two thirds empty.
- A sound from the Centre's film is used only when its spectrogram shows the struck object and no speech, and its caption says plainly what it is and what it is not.
- The figure is complete at rest. The HTML holds the drawing's final state, so it reads with no script, in print and under reduced motion.
- `fig-status` is filled only when the reader acts. Leave it empty at rest.
- The drawing is `role="img"` with a title and a desc. Nothing inside a `role="img"` drawing is focusable or carries ARIA state.
- Controls are real `<button>`s outside the drawing, `aria-pressed` for toggles, in a `role="toolbar"` with arrow keys between them (one tab stop). `aria-pressed`, `aria-checked` and `aria-expanded` go only on roles that allow them.
- A control's visible words are its name. Never give a control an `aria-label` that differs from its visible text; use `<span class="vh">` for extra words. This is the rule Ajrakh's file broke.
- A wide table or strip scrolls inside `class="fig-scroll" role="region" aria-label="..." tabindex="0"`, never the page.

## A drawing with its notes

Never set a drawing in one column and its notes in another. Their heights differ, and the shorter side leaves a blank column at 1440. Bamboo Root Carving's blanks came from that one pattern in every review round, each chapter with its own two-column grid.

Use the frame's `.fig-dn` instead, inside `.fig-body`:
- `.fig-drawing` holds the drawing (an SVG, a canvas, a plate or a grid of equal panels). It spans the figure.
- `.fig-notes` holds the notes under it, in columns that balance themselves: one column on a phone, two once each can be 18rem wide. The columns end within a few lines of each other, so neither side stands blank.
- Each note is a `<div>` with an `h4` and one or more cited paragraphs or a short list. A heading never ends a column. A note that must not split, such as a boxed card, takes `class="keep"`; keep such a note short, since a column can end that much early.
- Notes hold words only. A picture goes in `.fig-drawing`.
- A drawing laid out at 328 px for the phone would grow to the panel's full width at 1440, about 990 px. Either give it a wide layout from 1200 px (a second SVG with a `viewBox` about 990 wide, shown under a media query) or cap it with `--fig-drawing-max`, scoped to the figure, so it stays under about 640 px tall. A capped drawing is centred, never set to one side, and never so narrow that 250 px or more of the panel stands blank on both sides at 1440, which a cap under about 490 px does: past that, give it the wide layout or pair it with a second drawing.

The worked example: a figure of one drawing and three notes. Its only style is the cap.

```html
<section class="kv-ch" id="inside" data-label="Inside the material" data-rail="Inside" aria-labelledby="inside-h">
<style>
#fig-inside-wall { --fig-drawing-max: 640px; }
</style>
...
<div class="spread">
<figure class="kv-fig wide" id="fig-inside-wall" data-facts="FACT-A" aria-labelledby="fig-inside-wall-t">
<figcaption>
<p class="fig-no">Fig. <b data-fig-no></b></p>
<h3 class="chart-title" id="fig-inside-wall-t">The bundles crowd towards the skin</h3>
<p class="chart-dek"><span class="s" data-src="FACT-A">One cited sentence that says what to look at.</span></p>
</figcaption>
<div class="fig-body"><div class="fig-dn">
<div class="fig-drawing"><svg viewBox="0 0 328 300" data-fit role="img" aria-labelledby="fig-inside-wall-st fig-inside-wall-sd"><title id="fig-inside-wall-st">A wall cut across</title><desc id="fig-inside-wall-sd">Every value it draws, in words.</desc>...</svg></div>
<div class="fig-notes">
<div><h4>Denser outward</h4><p><span class="s" data-src="FACT-B">A cited sentence the drawing does not label.</span></p></div>
<div><h4>Wider vessels inward</h4><p><span class="s" data-src="FACT-C">Another.</span> <span class="s" data-src="FACT-D">And another.</span></p></div>
<div class="keep"><h4>Not measured</h4><p>No source measures the root itself: <a href="#not-measured">what nobody has measured</a>.</p></div>
</div>
</div></div>
<div class="fig-foot">
<p class="fig-status" data-fig-status role="status"></p>
<p class="src-line" data-src-line></p>
<details class="fig-table"><summary>All 4 values</summary>...</details>
</div>
</figure>
</div>
</section>
```

At 360 the drawing fills the panel and the notes follow it in one column. At 1440 the drawing stands centred at 640 px and the three notes run under it in two columns that end level. On paper the drawing never splits, and the notes keep their columns.

## A figure's script

One file per figure, `figures/<figure id>.js`, named in the figure's `data-script`. The frame loads it once the figure is within 1200 px of the screen, so heavy figures never weigh on the first load.

```js
BP.figure('fig-oxide-colours', function (fig, kit) {
  'use strict';
  var marks = fig.querySelectorAll('.mark');
});
```

- Query only inside `fig`; never `document.getElementById`. Keep state in the function, add no globals, and name no keyframes or ids outside your figure.
- `kit.reduced()` is true under either reduced-motion switch. `kit.onMotion(fn)` runs `fn` when a switch changes.
- `kit.seen(fn)` calls `fn(true)` or `fn(false)` as the figure enters and leaves the screen.
- `kit.say(text)` writes the figure's `data-fig-status`.
- `kit.need('d3' | 'three' | 'rough' | 'anime')` loads the kit's vendored library once and returns a promise.
- A thrown error shows in the console, and the console gate fails the page. Stitch also checks that each script registers the id of its file, and that no script is orphaned.
- A figure needing no script has no `data-script`. The frame sizes `svg[data-fit]` labels by itself.

## Styles

- A chapter's styles go in one `<style>` at the top of its section. Stitch moves it into the head's `#kv-chapter-styles`.
- Every selector must name `#<chapter id>` or an id inside the chapter (`#fig-...`). Stitch refuses one that does not. Keyframes are named `<chapter id>-...`.
- Use tokens only: no hex, rgb or named colours.
  - Surfaces: `--ground`, `--raised`, `--sunk`, `--rule`, `--rule-strong`.
  - Ink: `--ink-1`, `--ink-2`, `--ink-3`.
  - `--indigo` and `--indigo-hover` only for what can be pressed.
  - `--madder` for disagreement and hazard. `--terracotta` for the place. `--turmeric-wash` only highlights.
  - Data: `--chart-series`, `--chart-emph` (only the mark the title names), `--chart-axis-text`, `--chart-axis-line`, `--chart-grid`, `--chart-reference`, `--chart-differ`, `--series-rain`, `--series-heat`, and the ramps `--rain-1…6`, `--heat-1…6`, `--earth-1…6` for area fills.
  - Maps: `--map-*`.
  - Depicted materials, framed and named in a key: the site's `--dye-*` tokens (`frontend/app/tokens.css`) and this page's own, which the lead adds to the `kv-page-tokens` block in `frame.html`, each with the fact that quotes its colour. Never add colours to `kv-tokens`: the stitch replaces that block.
  - Type: `--font-reading`, `--font-headline`, `--font-ui`; `--text-caption` (12 px, the floor) to `--text-h2`.
  - Space: `--space-1…10`. Motion: `--dur-press`, `--dur-state`, `--dur-panel`, `--ease-out`, `--ease-inout`.
- **Lines in dark mode.** A material's own ink is fixed, so a thin dark stroke vanishes on the dark panel. The page has one line token, `--dye-bgr-line`, in `kv-page-tokens`: the material's cut ink in light, a pale material colour in dark. Every stroke that lies on the panel (hairs, halos, dashes, cracks, outlines, ticks, leaders) uses it. A stroke drawn on a light material keeps the material's fixed ink. Every fill reads at 3:1 or more against the dark panel, and a white-ground plate sits on a dimmed frame.
- **Materials in dark mode.** A material is drawn opaque from its `--dye-*` token, never from `--ink-*`, a surface (`--ground`, `--raised`, `--sunk`) or a ramp: those turn with the theme, so a black slip drawn in `--ink-1` turns white and a core in `--sunk` turns black. A translucent material over the panel turns too. A dark material (a black pot, dark stone, iron) sits on a card that stays light in both themes, or wears a fixed pale rim of 2 px or more. The `darkFills` check reports fills under 3:1 on the dark panel with no such rim, and `--dye-*` fills that invert between the themes.
- The hatches each have one meaning, explained in the figure's legend:
  - 135° lines in `--chart-differ` mean sources differ.
  - A 45° and 135° cross-hatch in `--rule-strong` means no reading.
  - 45° terracotta lines mean the place.
- Logical properties only (`inline-start`, `margin-inline`). Breakpoints only at 640, 768, 1024, 1200, 1280 and 1536 px. No CSS comments.

## Motion and reduced motion

- The end state is the default style. Add motion only inside both guards:
  ```css
  @media (prefers-reduced-motion: no-preference) { :root:not([data-reduced-motion="true"]) #fig-x .t { transition: opacity var(--dur-state) var(--ease-out); } }
  ```
- In script, check `kit.reduced()` before anything moves, and show the end state at once when it is true.
- The frame also stops every animation and transition under either switch.
- Motion only explains a process. A player plays on its own once in view, loops, has one visible Pause (`aria-pressed`), sets its status to `aria-live="off"` while playing, and holds the height of its tallest step.
- Never move the largest element from opacity 0.

## Phone first, at 360 px

- Design every figure at 328 px wide first: the 360 px screen less 16 px gutters. Then let it grow.
- **Labels of 12 px, measured.** Give an SVG `data-fit` and a `viewBox` near 328 wide, and set its text in `.lab` or `.ax`: the frame keeps those at 12 px at any width. Text with its own `font-size` shrinks with the drawing; inside the 296 px panel a 12 px label renders at about 11. The reviewer measures cap and digit height in the 360 screens: 9 px is about 12 px of type, and 8 px is a defect. Never scale a figure down to the phone; lay it out again, with a second narrow SVG under a media query or its labels in HTML beside the drawing.
- Nothing reaches past the screen's edge. Long rows wrap, and wide strips scroll inside a `.fig-scroll`.
- **Targets of 44 px, whatever the pointer.** Below 640 px every control is at least 44 px tall, its text clear of its border. The CI's phone render has no touch, so a size set only under `pointer: coarse` does not count there. The frame raises `.fig-key` buttons, `.kv-btn.sm`, `.seg` buttons and table summaries below 640 px; a control of your own takes `min-height: var(--target)`.
- A picture whose labels are its point, such as a labelled sheet or a plate with markers, shows its labels whole at 360: full width, the markers on it, never cropped to a strip.
- Check light and dark, high contrast and larger text. Tokens theme themselves, so write no `dark:` overrides.

## Pictures

- Save each picture in `img/` at the standard Commons widths 500 and 960, named for what it shows: `painted-piece-before-firing-500.jpg`. Never hotlink.
- Record it in `img/credits.json`, keyed by that name: `files`, `shows`, `author`, `licence`, `licenceUrl`, `source` (the file's page), `via`, `retrieved`, and `changes` (`null`, or `"cropped"` when you crop it).
- Mark it up as a plate:
  ```html
  <figure class="plate" id="pic-painted-piece">
  <div class="ph"><img src="/monographs/bagru-hand-block-print/img/x-500.jpg" srcset="/monographs/bagru-hand-block-print/img/x-500.jpg 500w, /monographs/bagru-hand-block-print/img/x-960.jpg 960w" sizes="100vw" width="960" height="720" alt="What the picture shows." loading="lazy" decoding="async"></div>
  <figcaption><p class="cap">Caption first: what it shows.</p><p class="credit" data-credit="x"></p></figcaption>
  </figure>
  ```
- Stitch writes the credit (author, licence and source, linked) under the picture and again in the Pictures list.
- Stitch refuses a picture with no credit entry, a picture shown twice, and a file in `img/` that no entry lists. A crop of a picture is the same picture: place it once.
- Licences:
  - Public domain, CC0, CC BY, CC BY-SA and non-commercial (NC) licences are all fine with their credit, because KalaVigyan is non-commercial.
  - A no-derivatives (ND) picture is shown whole: its plate takes `class="plate whole"` and its `changes` stays `null`.
- Only the masthead picture loads at once. Every other `<img>` is `loading="lazy"`. That keeps the first load far under the 3 MB gate that Ajrakh's eleven eager photographs broke.
- Each picture shows this craft, its place or its materials. Never use another craft's village or object. No generated images.

## Stitching and the check loop

From the repository root:

```
node .claude/craft-memory/crafts/Bagru-Hand-Block-Print/stitch.mjs           stitch from citations.json
node .claude/craft-memory/crafts/Bagru-Hand-Block-Print/stitch.mjs --fetch   refresh citations.json from the public API, then stitch
node .claude/craft-memory/crafts/Bagru-Hand-Block-Print/stitch.mjs --with Kutch-Ajrakh   also hold a kin craft's facts
node .claude/craft-memory/crafts/Bagru-Hand-Block-Print/stitch.mjs --strict  also fail on a marker that has no chapter yet
```

- `citations.json` sits beside the script. It holds every published fact of the craft with its verbatim quotes, locators and sources, read from `https://kalavigyan.vercel.app/api/crafts/Bagru-Hand-Block-Print/page`. Nobody types it. `--fetch` rewrites it after the research phase publishes new facts.
- Stitch writes only `index.html`, plus `citations.json` when it fetches. It stops, and writes nothing, when:
  - a chapter has no `kv-slot` marker, or a file holds more than one section;
  - a sentence cites an unknown fact;
  - a selector or keyframes name is unscoped;
  - a figure has no number, no source line, or a script named for another id;
  - a picture has no credit;
  - an id appears twice on the page.
- No local browsers on the owner's laptop. Render in CI with the quick render, and clear the measured checks in your chapters before you hand back: the skill's "The builder's check loop" says how.
