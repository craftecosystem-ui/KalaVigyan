# Review: what is new on Bagru Hand Block Print, second look

Verdict: PASS

Version: commit 538bdfa3. Scope: the five new figures, and everything that changed on this page since the first look. That the older figures are unchanged is proven by machine and was not repeated here.

What I read:
- the changes to the page since the first look, and the cited facts with their quotes;
- Figs. 2, 14, 24 and 80 at 390, 1440 and 2560 (Figs. 2, 24 and 80 at 2560 whole in the dark, and the lower half of Fig. 80's right panel in the light); Fig. 14 also at 360, and Fig. 43 at 360. The dark and the wide pictures are of the commit before; between the two only one line of Fig. 43 changed;
- the recorded notes of the trial by mouse, key and finger, and of the widths. I ran no test myself.

### New figures

#### Fig. 2, one large flower between table and wash — PASS
Against Fig. 3.
- The spoken words now say "seam", as the text does, and the slider speaks its state in words, not only a number.
- better: one flower large enough to follow a line and a crack.

#### Fig. 14, one plant through seven bands — PASS
Against the working cloth, Fig. 15.
- The bare ground is cream from the pot to the wash. The caption cites O'Neill, 1869, for the stain that madder leaves on cloth without mordant, and says that the figure leaves it out. So the pinkish cream of Fig. 15 is explained too.
- The second mud is told where it is drawn: "More mud then covers what should keep that shade, here the leaves and stem" (47a437ea: "another layer of resist is applied to areas where the existing shade of blue is desired").
- The wash before the pot is told: "Running water then takes off the excess" (dc74090a: "washed in running water to remove excess mordants").
- The bands keep their light colours in the dark, and the links and source numbers on them keep the dark ink of the text. On the blue bands they are light. All read well at 390, 1440 and 2560.
- better: the whole order in one look.

#### Fig. 24, the recipe in lumps — PASS
Against Fig. 25.
- The leading line names Kaur's recipe for kalidar dabu, and the label says "Around ½ litre", as the source does.
- The claim that each lump has the colour of its material is gone. The caption says: "The colours only tell the materials apart."
- better: the amounts can be compared by eye, and the gum without a weight is left open.

#### Fig. 80, the second mud — PASS
Against Fig. 81.
- In "No second mud" no crack crosses a green leaf or the stem any more. The cracks stay on the flower and on the cream edge, which had the first mud. The rest of the two panels is alike, as the leading line says.
- The title is now "The second mud, printed or forgotten".
- better: the one mistake whose result the rules can work out, drawn side by side.

#### Fig. 86, three finished cloths — PASS
Against Fig. 87.
- Unchanged, and no defect. better: one flower in all three, so only the work differs.

### Also changed

#### Fig. 43, the journey — PASS
- The row of stops wraps when it has no room. At 360 with ordinary text it stands whole. The notes find nothing cut or over the edge at 360, 768 and 1440, also with text at 130 per cent.

References to Figs. 3, 15, 25, 81 and 87 are right. In the figures looked at, nothing overlaps or is cut, and the dark scheme reads well.

### Since the review

The reviewer passed commit 538bdfa3. What changed after it was not part of that review; it was checked by the release's own measures and pictures:

- The shared stylesheet and script, which the digest below does not cover, changed for every page, some of it while the reviews were being written: labels in drawings grow with larger text only as far as the drawing has room, a label that just misses its edge is shown whole in the empty margin beside it, equations and rows of buttons wrap, and from 1024 px on a wide figure has the width of the page and no longer that of a text column, so its own wide layout finds its room. This rule was looked at before the release at 1024 px on two pages: on Udayagiri Wooden Cutlery with and without it, on Konark Stone Carving with it. Without it words stood one to a line in a column of about 60 px; with it the figures read as designed.
- A last reading of the pages in a browser at 1024 and 1440 px led to these changes in the shared stylesheet: the craft's name in the header shortens where room is short and no longer lies under the wordmark; the list of sources flows in columns from 768 px on, where one column could stay empty; and the thin line of each source stands below its link "Open the source", no longer through it.

The page as released:

Page: 86287dbc4ce66618
