# Putting one drawing into a craft's page

The page stays as it is: its type, titles, colours, order and every sentence. A drawing goes into the
chapter it explains. It is always added: nothing that is on main is removed, replaced or moved, also
where the new drawing shows the same thing as a present figure. A check holds this (below).

## Which slot

| Slot | Markup | Use it for |
|---|---|---|
| wide | `<figure class="kv-fig wide">`, alone in its `.spread` | Charts, maps, tables, photographs, working figures. The kit widens it by itself: nothing to write |
| full | `<figure class="kv-fig full">`, alone in its `.spread` | A great drawing, from edge to edge, up to 1600 px high |

Title, line under the title, caption and sources are the same parts in both. In `full` only the
drawing (`.fig-stage`) goes to the edges; the words keep to the page's margins.

## A full drawing, whole

```html
<div class="spread"><figure class="kv-fig full" id="fig-NAME" data-facts="FACT-ID FACT-ID" aria-labelledby="fig-NAME-t">
<style>
#fig-NAME { --art-w: 1440; --art-h: 700; --art-phone-w: 360; --art-phone-h: 520; --stage-ground: var(--dye-YOURS); --art-ink: var(--photo-ink-1); }
</style>
<p class="fig-no">Fig. <b data-fig-no></b></p>
<h3 class="chart-title" id="fig-NAME-t">A title that states the finding</h3>
<p class="chart-dek"><span class="s" data-src="FACT-ID">A cited sentence.</span></p>
<div class="fig-stage"><div class="fig-art">
<img class="art-desk" src="/monographs/SLUG/drawings/NAME.webp" alt="What the drawing shows, in words" loading="lazy" decoding="async">
<svg class="art-phone" viewBox="0 0 360 520" role="img" aria-label="What the drawing shows, in words">...</svg>
<p class="art-lab" style="--x:10;--y:20;--phone-x:6;--phone-y:8">A label</p>
</div></div>
<div class="fig-foot"><p class="fig-cap">Drawn for this page after ...; not to scale.</p><p class="src-line" data-src-line></p></div>
</figure></div>
```

- `--art-w` and `--art-h` are the drawing's own width and height; `--art-phone-w` and `--art-phone-h`
  are the phone's, below 768 px. Leave the phone's out, with both `art-` classes, when one drawing serves both.
- A drawing higher than 1600 px on a large window is held at 1600 and centred on `--stage-ground`, so
  give the stage the colour of the drawing's edge.
- A label is HTML (`.art-lab`), placed in hundredths of the drawing: `--x` from the left, `--y` from the
  top. It keeps its size at every width and grows with larger text. Its face is the page's own. Never put
  words into the picture file or into a font of the drawing's own.
- A drawing's file goes into `drawings/`, at most 400 kB, WebP at quality 80 to 86. No entry in
  `img/credits.json`. A photograph stays in `img/` with its credit, as before.
- Colours: a material's `--dye-*` token, or one added to `kv-page-tokens` in `frame.html`. A drawing
  keeps its colours in the dark theme; its label ink must reach 4.5:1 on its ground.
- A figure that works has `data-script` and `figures/fig-NAME.js`, a real button of 44 px, the keyboard,
  a status line, and an end state when motion is reduced. It leaves the figures beside it as they are.

## The map of India on every map

`kit/india.json` (India's outline after the Survey of India, its states and the land around it) is made from files the
site already uses, beyond them Natural Earth 1:50m: `python tools/india_zoom/build.py`.

Every map of a page has the button "On the map of India", named steps from India to the place, `+` and `−`,
"Back to the start", drag, two fingers, the wheel once the map has been pressed, and the keyboard (arrows, `+`,
`-`, `0`). `kit/map.js` does all of it; `kit/india.json` holds the outline and the states once for all pages.
Both are fetched only when a map comes near.

On a map drawn as one north-up SVG, one attribute is enough. Nothing in the drawing changes:

```html
<svg viewBox="0 0 328 219" data-kv-map='{"geo":[80.27,13.08,233,37,79.07,12.23,35.5,179.1],
  "place":{"name":"Mahabalipuram","at":[80.19,12.62],"state":"Tamil Nadu"},
  "homeName":"The district and its stone"}' ...>
```

| Key | What it is |
|---|---|
| `geo` | Two points of the drawing: longitude, latitude, x, y, then the same for the second. Take two far apart in both directions, from the numbers the map was drawn with, never by eye |
| `projection` | `"mercator"` if the drawing is; left out for equal steps of latitude |
| `place` | `name`, `at` (longitude, latitude), `state` as in `india.json`. `"district": true` if the place is known only by its district: it gets a ring and the word district, not a dot. A list if the craft has several places |
| `homeName` | The name of the step that is the drawing as it stands |
| `steps` | Only if India, state, drawing is not enough: `{"name","state"}`, `{"name","box":[west,south,east,north]}`, `{"name","view":[x,y,width,height]}` in the drawing's units, and once `{"name","start":true}` |
| `fade` | Between which sizes the drawing fades out, in widths of the start: `[1.6,3]` |

- One map of a figure is enough when it has several of the same ground: choose the widest.
- The step names the reader sees are places, not scales: "Rajasthan", "The town".
- A figure with its own script calls `KV.chart().then(() => KVMap.attach(stage, options))` and may give a
  `camera` (`get`, `set`) if it moves its map itself: see `bagru-hand-block-print/figures/fig-travel.js`.
- Not for a map that is not to scale, a plan of a building, or a map of the world.
- Look at it at each step at 390 and 1440: marks and words keep their size, no word stands on another.

## People at work

Bodies, clothes and hands are drawn in one way on every page. `kit/people.svg` holds nine people and three hands:
`stand`, `stand-reach`, `stand-bent`, `squat`, `sit-crossed`, `kneel`, `sit-stool`, `woman-stand`, `woman-sit`,
`hand-fist`, `hand-grip`, `hand-open`. One unit is one centimetre, the ground is at y = 180, everybody looks to
the right.

```html
<svg viewBox="0 0 140 185" role="img" aria-label="A worker squats at the tray" style="--pp-shirt:#A5301F;--pp-trousers-2:#4B4A50">
<use href="/monographs/kit/people.svg#squat" width="140" height="185"/></svg>
```

- To look left: `<g transform="translate(140 0) scale(-1 1)">` round the `<use>`. The hand nearer to the reader is
  then the left one, so turn a person only if the craft's grip allows it.
- Colours are names with a value to fall back on, set on the `<svg>` or higher: `--pp-skin`, `--pp-hair`, `--pp-ink`,
  `--pp-shirt`, `--pp-trousers` (standing), `--pp-trousers-2` (seated), `--pp-shirt-2` (sari), `--pp-blouse`,
  `--pp-gold`, `--pp-bangle`, `--pp-wood`. Do not style the shapes by a rule with the figure's id: such rules do not
  reach into a `<use>` copy, and the person turns black.
- Give the figure a pale paper ground (`fill:#F3EFE4`) that stays pale in the dark theme. Straight on a dark page the
  black hair, the outlines and the line of the floor disappear.
- These people hold nothing. For a hand on a tool, draw the scene: `tools/people/` has the parts in Python (it needs
  `shapely`). `pose.py` has the postures, `arm2(pen, shoulder, Arm(wrist, kind='fist'|'grip_in'|'open'))` (`Arm` is in `arms.py`), `rod`, `hammer`,
  vest, veil, glasses; `finish.py` writes the colours into each shape, with the page's own names if you give them
  (`{'kn': '--pr-shirt|#E3E0D6'}`); `python tools/people/look.py a.svg out.png 1200`
  makes a picture (needs node and sharp; `RAS` names the script); `python tools/people/kit.py` writes `people.svg`. `bidri.py`, `blue.py`, `nizamabad.py`,
  `agates.py` and `sanganeri.py` are worked examples, their results are in `tools/people/out/`.
- Near the reader is the right hand of a person who looks right. Draw order: far arm, tool, upper body, head, near leg,
  near arm. The rod goes in before the hand that closes round it.
- Clothes, posture, grip and tool follow a photograph, a film still or a cited sentence of the same page, and the
  caption names it. Where none exists, say so: "drawn; clothing not known". No likeness of a person in a photograph.
- An old drawing that such a figure replaces keeps every label, number, title and control, and gets its line in
  `tools/nothing_lost/corrections.json`.

## What the kit does on a phone, by itself

`kit/phone.js` works on the page as it stands, below 768 px; the markup is never changed for it. Wider windows and
print show everything open, as written. A window that becomes wide again, or comes back
from printing, gets its page back as written: the folds are taken out, and put in again when it is narrow.

| What | By itself | To say otherwise |
|---|---|---|
| Control and picture on one screen | In a figure with controls the largest drawing or photograph stays at the top while its controls pass, or a low control stays with a tall picture; where text stands between the two, the controls move up under the picture | `data-kv-hold` on the element that is to stay; `data-kv-hold="no"` on the figure for neither |
| One step per screen, swiped | A list of four or more pictured items in columns under 190 px, without controls in them, gets Back, Next, "Step 3 of 8" and "All 8 steps"; an `ul` or `div` says "Picture 3 of 8" | `data-kv-swipe` on a list of any width; `data-kv-swipe="no"` on it or its figure |
| Notes and sources closed | `.fig-notes`, each figure's `.src-line`, the groups of the source list and the picture credits | Text a reader must not miss does not belong in `.fig-notes` |
| One credit line | Two or more pictures of a figure with the same author and licence | Nothing to write |

At every width a quiz (`#fig-quiz .qz-list`, `.mk-quiz ol`) asks one question at a time and has "All 16 questions";
`data-kv-turns="no"` on the figure leaves it whole. After its look the figure says in `data-kv-held` what was
done: `held above`, `held below`, `fits`, or why nothing could be held: `too tall`, `in a row`, `cut`.
Two that are too tall need a lower picture at 390, at most 430 px.

## Which files

| Touch | Leave |
|---|---|
| `frontend/public/monographs/SLUG/chapters/`, `drawings/`, `figures/`, and `frame.html` for tokens | `index.html` by hand, `kit/`, another craft's folder, `frontend/app/`, every `review.md` |

Then join the page: `node .claude/craft-memory/crafts/CRAFT/stitch.mjs`.

## How to check

1. The stitch passes, and its count of sentences, sources and figures is not lower than before.
2. Nothing is lost: `node tools/nothing_lost/check.mjs SLUG` compares main's page, served by main's own
   code, with yours. Every
   sentence, citation, credit, link, picture, drawing and figure of main must be there, unchanged and in its
   order; whatever is seen on main at 360, 1440 and 1920 must still be seen; every control of main is used on
   both pages at 1440 and must be free to press and end the same. It prints what is missing and fails. Every
   push of a monograph runs it on GitHub as "Nothing lost". Give a new figure an `id` of its own: the
   check knows an added figure by it. A new cited figure may number figures and sources anew: "Fig. 7" is
   read as the figure it names and a source's number as the source itself, so a number that names the wrong
   one fails. "Supports n sentences and m figures" and "lights n sentences" may grow, never shrink.
   A mistake that stands on main may be mended only by name: `tools/nothing_lost/corrections.json` holds
   the page, the figure's id, the exact text on main, the exact text now and the reason, "Fig. 7" written
   as `Fig. #id-of-the-figure`; both texts must stand in that figure as often as they are named, or the
   check fails. One not made yet, or already on main, excuses nothing.
   A figure drawn anew is named there as `{"page", "redrawn": "id-of-the-figure", "reason"}`: its drawing
   may change, but every word and number in it, every line, link, picture, fact and control must still be
   there. A block put elsewhere is `{"page", "moved": "its first 20 letters or more, or #its-id", "reason"}`:
   its place may change, not what it holds. A sentence said differently is the exact text on main and now.
   Answers that now begin covered are `{"page", "covered": "id-of-the-figure", "by": "words of the button that
   opens them all", "reason"}`: the check presses that button first and then asks for all that main shows.
3. Look at it at 360, 1440, 1920 and 2560, in light and dark, with larger text and with motion reduced: the
   workflow "Craft page", started by hand on your branch with the craft's slug, returns pictures at 1440
   and 360. No page scrolls sideways.
4. The first load at 360 stays under 3,000,000 bytes: drawings load lazily.
5. No word, label or button is cut or stands over the window's edge, at 360, 768 and 1440 px, with
   ordinary text, the site's larger text and text at 130 %:
   `npx playwright test --project=unit monograph-width-unit` in `frontend/`. It reads each word's own edges
   (`tools/page_width/cutWords.mjs`), because the page's own width says nothing where the kit clips a full
   figure. A label in a drawing that has `data-fit` grows with the reader's text only as far as the
   drawing has room; at ordinary size it has to fit by itself.
6. No paragraph beside a drawing begins below its own end, from 360 to 2560 px:
   `npx playwright test --project=unit monograph-paragraphs-unit` in `frontend/`.

# Blocks every page can have

The kin table, the ground, the climate by year, the quiz, the cards at a glance and the open-able
"More the sources tell about ..." are made by one tool from one JSON file per craft. The result is plain
markup in the chapter: it reads without script and in print, and its look comes from `kit/figures.css`.

1. Write `.claude/craft-memory/crafts/CRAFT/blocks.json`, a list of blocks.
2. `node tools/page_blocks/build.mjs SLUG .claude/craft-memory/crafts/CRAFT/blocks.json`
   A block goes to the end of its `chapter` (the file's name without `.html`), or before the exact text in
   `before`. Run again, it is replaced where it stands, so it may be moved by hand.
3. Join the page with the craft's `stitch.mjs`. A fact the craft does not hold yet: run it with `--fetch`,
   with the `--with` pages of its kin. Stitch puts the source into the page's list and writes the number.

A text is a string, or `{"t": "A sentence.", "src": "FACT-ID FACT-ID"}`, or a list of both. A cited sentence
is always the second form. HTML entities and links are allowed inside.

```json
[
  { "kind": "more", "id": "more-water", "chapter": "09-water", "title": "More the sources tell about the water",
    "groups": [{ "title": "Under the ground", "p": [[{ "t": "One thought.", "src": "f2707589" }, { "t": "Its second sentence.", "src": "9c8474c0" }]] }] },
  { "kind": "kin", "id": "fig-kin-steps", "chapter": "16-kin", "title": "A title that states the finding", "corner": "Step",
    "dek": "One line.", "cap": "What the table leaves out.",
    "crafts": [{ "name": "Bagru" }, { "name": "Sanganeri", "href": "/crafts/Sanganeri-Hand-Block-Printing" }],
    "rows": [{ "name": "The red", "cells": [[{ "t": "Alum and alizarin.", "src": "27da583c" }], null]}] },
  { "kind": "ground", "id": "fig-ground-under", "chapter": "08-place", "title": "...", "corner": "Measured",
    "places": [{ "name": "Jaipur district", "note": "where Bagru lies" }],
    "rows": [{ "name": "Clay in the topsoil", "unit": "per cent of weight", "places": 1, "values": [23.6] },
             { "name": "Height", "values": ["300 to 600 m"] }],
    "data": "SoilGrids 2.0, ISRIC, CC BY 4.0." },
  { "kind": "climate", "id": "fig-rain-warmth", "chapter": "10-year", "title": "...", "first": 1981,
    "places": [{ "key": "jaipur", "name": "Jaipur district",
      "rain": { "values": [612.1], "mean": 665.4, "change": 57.41, "p": 0.011, "trend": true },
      "warmth": { "values": [25.4], "mean": 25.6, "change": 0.10, "p": 0.043, "trend": true } }],
    "data": "Rain: CHIRPS 3.0, CC BY 4.0. Warmth: GHCN CAMS, NOAA PSL." },
  { "kind": "quiz", "id": "quiz-PAGE", "chapter": "17-reading", "title": "Eight questions",
    "questions": [{ "ask": "...", "options": [{ "t": "dabu", "right": true, "why": { "t": "Why, in one sentence.", "src": "FACT-ID" } }, { "t": "...", "why": "..." }] }] },
  { "kind": "card", "id": "cards-paste", "chapter": "05-mud", "title": "At a glance",
    "cards": [{ "name": "Dabu", "note": "resist", "rows": [{ "name": "Made of", "is": { "t": "...", "src": "FACT-ID" } }] }] }
]
```

- `kin`: one cell per craft in every row; `null` prints "Not told here". On a phone each row is a
- `kin`: one cell per craft in every row; `null` prints "Nothing in our sources". On a phone each row is a
  small list with the craft's name over each cell.
- `ground`: a number gets a bar, measured against the row's largest value or its `max`; `"bar": false`
  leaves it out (use it for pH and other scales that do not start at nothing). Say in `dek` when a value is
  the district's and not the town's.
- `climate`: `trend` is true only when the record says the trend is significant; the sentence under each
  chart, its lowest and highest year and the table by year are written by the tool. Without `mean` the tool
  takes the average.
- `groundmap`: the craft's districts over relief, large rivers and lakes and every recorded mineral deposit,
  drawn from `ground.json` beside `blocks.json` (the answer of `/api/crafts/CRAFT/ground`). The block names
  only `id`, `chapter` and `title`; `beside` moves a district's name (`left`, `above`, `below`, `under`),
  `said` gives one place its own words where the usual ones for its role say more than the source, and
  `readings: true` adds rain, soil and cover where the page has no `ground` table. It is a still in the page:
  no request, no script, and in print every district's values are open.
- `quiz`: one question is open at a time. Exactly one option has `right`; every option has its `why`.
- `open`: a heading and one to three paragraphs in the page's own column, for what a reader should not have
  to open: `{ "kind": "open", "id": "...", "chapter": "...", "title": "...", "p": [[...]] }`; `plate` may
  hold a picture's markup.
- `ask`: `{ "kind": "ask", "id": "ask-next", "craft": "CRAFT", "questions": ["..."] }` links to the answers.
- `close`: the last picture and a maker's sentence before the appendix, both already on the page:
  `{ "kind": "close", "id": "fig-close", "chapter": "...", "title": "...", "picture": { "src", "srcset", "width", "height", "alt", "credit" },
  "quote": { "t": "“The words, exactly.”", "src": "FACT-ID" }, "by": "Who said it, where" }`; `credit` is the picture's name in `img/credits.json`.
- Ids of `kin`, `ground` and `climate` begin with `fig-`; they are figures and get a number. The data sets
  they use are also named in `chapters/data-credits.html`.
