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
