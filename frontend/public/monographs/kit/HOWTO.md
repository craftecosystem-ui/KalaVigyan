# Putting one drawing into a craft's page

The page stays as it is: its type, titles, colours, order and every sentence. A drawing goes into the
chapter it explains. If it does what a present figure does, and does it better, it takes that figure's
place; otherwise it is added.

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
  a status line, and an end state when motion is reduced. If it replaces a figure, it does all that one did.

## Which files

| Touch | Leave |
|---|---|
| `frontend/public/monographs/SLUG/chapters/`, `drawings/`, `figures/`, and `frame.html` for tokens | `index.html` by hand, `kit/`, another craft's folder, `frontend/app/`, every `review.md` |

Then join the page: `node .claude/craft-memory/crafts/CRAFT/stitch.mjs`.

## How to check

1. The stitch passes, and its count of sentences, sources and figures is not lower than before, except
   for a figure you replaced on purpose.
2. No fact, citation, credit, picture or control is gone: compare `git show HEAD:.../index.html` with the
   new file, for `class="kcite"`, `class="s`, `class="credit"`, `<img` and `<button`.
3. Look at it at 360, 1440, 1920 and 2560, in light and dark, with larger text and with motion reduced:
   edit `tools/wide_pictures/mode.json` on your branch (pages, widths, states, shots) and push; the
   workflow "Wide pictures" returns the pictures and `measured.json`. No page scrolls sideways.
4. The first load at 360 stays under 3,000,000 bytes: drawings load lazily.
