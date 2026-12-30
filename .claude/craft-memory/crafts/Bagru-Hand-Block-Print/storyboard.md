# Bagru Hand Block Print: storyboard

The design of a hand-built monograph for Bagru Hand Block Print (slug `Bagru-Hand-Block-Print`), to beat Agra Marble Inlay and Bamboo Root Carving by eye, chapter by chapter, over the Kutch Ajrakh floor, without retelling Sanganeri or Ajrakh. Its research is in `research-gaps.md`, the lanes' rules in `research-brief.md`, its pictures in `pictures.md`, and its rule for people in `people-rule.md`, all beside this file.

Written 2026-12-30 by the storyboard lane. Bagru's own held facts were read whole. No fact was proposed. No picture was downloaded for the page; only the seven field photographs were seen, as small previews. Every label position on a photograph is therefore a request to its builder, who opens the file first.

## How to read this file

- **Held** gives the first eight characters of a published fact's id; `get_page` (brief) has the full id. **Gap** gives `G01` to `G76` in `research-gaps.md`. A sentence resting on a gap is a lead, not a fact: nothing of it is drawn until its fact publishes.
- **(cond.)** marks a figure whose centre is a gap. Its "If the research fails" line says what it becomes.
- **P01** to **P32** are picture slots in `pictures.md`. **D1** to **D5** are the datasets in `research-gaps.md`.
- **Figure numbers** give the order only. The stitch numbers the page; a figure's fixed name is its `fig-` id, and lanes link by id.
- **360** is the phone, **1440** the desktop, **paper** the print.

## The rules this design obeys from the first draft

| Rule | How this page keeps it |
|---|---|
| Label real photographs, never traced objects | Every cloth, block and lump of clay is a photograph with an SVG over it, its `viewBox` the file's own pixel size. Drawings show only what no camera shows: a section, a crack opening, a mordant in a fibre, a cloth at a step nobody photographed. |
| The working cloth is a diagram, and says so | The simulated cloth is flat colour in one invented patch, labelled "drawn by rule, not a photograph". It never imitates a named maker's design. |
| No outcome without a cited rule | The signature figure holds a table of rules, each with its fact. Where no fact gives an outcome, the figure says "no source we found says what happens" and stops. It never guesses. |
| Colours are opaque material tokens | Reuse `--dye-harda-cream`, `--dye-harda`, `--dye-mud`, `--dye-mud-wet`, `--dye-indigo`, `--dye-sky-blue`, `--dye-alizarin-red`, `--dye-red-ochre`. Add only `--dye-bgr-black` (reddish), `--dye-bgr-green` and `--dye-bgr-line`. Cream shapes get a fixed darker rim, black and indigo ones a pale rim, or sit on a card that stays light in both themes. |
| No colour by CSS variable inside `<use>` copies | Each state is drawn, or its class is set on the shape itself. |
| Colour is never the only sign | Each layer also has a texture: harda plain, begar dots, syahi solid, mud hatch, each dip one more line. The text state names it. |
| A dispute is shown as a dispute | Age, place, dabu's origin, recipes, depth of the vat and sawdust's purpose have several answers. Each is drawn with its source, never averaged. |
| One fact, one home | See "Where each central fact is told". Elsewhere it is a phrase and a link. |
| Labels and targets | Labels 12 px at 360 (about 0.47 em a character). Targets 44 px. Drawing and notes use `.fig-dn`. No blank panel. |
| Motion | Every animation has a play control and a still last state; reduced motion shows the states side by side. |
| Numbers | Every number is a cited value, a value from `/api/map/districts/102`, or computed from cited values and labelled "computed". |
| Native script | A word in Hindi script is a claim. It appears only as a source prints it (G69), or as the recording's own transcript gives it. |

## The craft's own story

1. **The printer works in the wrong colours.** What goes down on the table is not what the cloth will be. The red paste goes on with red earth in it; the mud is grey; the first cloth lifted from the vat is not yet blue.
2. **Each colour has its own moment.** Black comes at once, when iron paste meets the harda in the cloth. Red waits for the copper pot, where one dye turns red on alum and black on iron. Blue comes in the air. The pale shapes come last, when the mud is washed off, veined where it cracked.
3. **So a Bagru cloth is an order of work, made visible.** Print, mud, dip, mud again, dip again: change the order and the cloth changes. A finished cloth can be read backwards, step by step.
4. **What is left alone matters too.** The ground stays cream. Bagru and Sanganer share printers' names, blocks and dyes, but one keeps the ground coloured and the other wants it white.
5. **The order leans on a place.** Water and sun at almost every step; clay from ponds and river beds; a river that once ran past the printers' quarter and now is dry; rains that stop the mud.
6. **And it leans on people nobody signs for.** Women have long worked the mud; families learned by watching. In a survey, four in five printers had left vegetable dyes. The maker's own account says why: few buyers can tell.

### The starting angle, tested

"Bagru prints blind" was the angle given. Most of it holds on published facts:

- the black at once: `b705626e`, `b135b1a6`;
- red on alum and black on iron, in one bath: `eccaa4c2`;
- the blue in the air: `03e5459b`;
- the cracks: `070d126d`;
- the cream ground: `e3dc7783`, `83031700`.

Two parts do not hold as written:

1. **"The alum paste is nearly colourless" is not what Bagru's sources say.** The held recipe for the red paste contains geru, a red earth (`a8df033b`). The printer does see a colour, only not the final one. Sanganeri already owns the invisible alum (`fig-invisible-alum`).
2. **"Because the harda stays in it" has no quoted source.** One published fact says so without a quote (`711d270b`), so it cannot be cited. What is sourced is that the ground is off-white and that this separates the two towns (`83031700`). The cause is gap G01, the first thing lane A must settle.

**The better angle, taken: printed in the wrong colours, and made by order.** It keeps everything true in "blind", adds the red earth instead of hiding it, and gives Bagru something neither kin page has. Sanganeri shows single moments: one bath, one crack, one green. Ajrakh shows a fixed sequence. Neither lets the reader change the sequence, and neither reads a finished cloth backwards.

### Checklist

- **Mechanisms the reader must be able to retell:** iron meets harda; one dye on two metals; mud keeps the vat out; air turns the dip blue; mud over the first blue saves it.
- **Words that mislead:** *vegetable dyes* (alizarin is now made in factories, `2373db17`); *black dye* (it is an iron paste); *mud print* (the mud leaves no colour); *resist* (needs one plain sentence); *mordant* (say "the metal that holds the dye").
- **Signature fact:** the same print, mud and dips in another order make another cloth.
- **Signature figure:** `fig-working-cloth`.

## The chapters and their order

| # | Chapter | Question | Figures |
|---|---|---|---|
| 1 | The answer (`#answer`) | what is a Bagru print, in one look? | `fig-two-cloths` |
| 2 | The cloth (`#cloth`) | what is it, and who wore it? | `fig-leaf-canopy`, `fig-old-sari`, `fig-motifs`, `fig-round-skirt`, `fig-who-wears` |
| 3 | On the table (`#table`) | what goes down, and with what? | `fig-wrong-colours`, `fig-red-pot`, `fig-horseshoes`, `fig-rekh-guide`, `fig-block` |
| 4 | The order (`#order`) | how does the order make the cloth? | `fig-working-cloth`, `fig-arrivals`, `fig-hari-sarana`, `fig-harda-flat`, `fig-three-orders`, `fig-hands-off` |
| 5 | The mud (`#mud`) | how can mud keep a blue out? | `fig-three-muds`, `fig-mud-pot`, `fig-take-one-out`, `fig-overnight`, `fig-crackle`, `fig-three-dusts`, `fig-second-mud`, `fig-no-fine-line` |
| 6 | Pot, vat and air (`#colour`) | where does each colour come from? | `fig-iron-harda`, `fig-metal-mix`, `fig-copper-pot`, `fig-vat`, `fig-feed-the-vat`, `fig-two-greens` |
| 7 | The ground left alone (`#ground`) | why cream, and not white? | `fig-cream-or-white`, `fig-harda-tint`, `fig-ground-words`, `fig-ground-measured` |
| 8 | Bagru (`#place`) | where is it, and why there? | `fig-four-answers`, `fig-island`, `fig-two-families`, `fig-clay-from`, `fig-under-bagru` |
| 9 | Water (`#water`) | what does the cloth take, and leave? | `fig-wet-steps`, `fig-dry-river`, `fig-well-falls`, `fig-after-the-wash`, `fig-effluent` |
| 10 | Sun and rain (`#year`) | when can mud be printed? | `fig-mud-year`, `fig-drying`, `fig-sky-budget` |
| 11 | How old? (`#history`) | what do people say, and what survives? | `fig-ages-told`, `fig-what-survives`, `fig-dabu-roads`, `fig-dye-change`, `fig-market-turns` |
| 12 | The printers (`#people`) | who does the work? | `fig-men-women`, `fig-one-month`, `fig-name-chhipa`, `fig-makers`, `fig-field-hands`, `fig-how-many` |
| 13 | What the work does to the body (`#body`) | what does it cost the printer? | `fig-eighty-lungs`, `fig-back`, `fig-reach`, `fig-grip-eyes` |
| 14 | Who pays (`#market`) | what is a metre worth, and to whom? | `fig-metre`, `fig-dye-shares`, `fig-gi-unused`, `fig-seventeen`, `fig-five-in-hundred` |
| 15 | Change one thing (`#what-if`) | what if one step were missed? | `fig-one-mistake` |
| 16 | Kin (`#kin`) | what else is like it? | `fig-neighbour`, `fig-mud-kin`, `fig-keep-out`, `fig-same-science` |
| 17 | Read a cloth (`#reading`) | can you see the order in a cloth? | `fig-read-back`, `fig-purple`, `fig-maker-speaks`, `fig-words`, `fig-ask` |
| 18 | Sources (`#sources`) | who says so, and where do they disagree? | `fig-differ`, `fig-pictures` |

Eighteen chapters, **80 figures**. Ajrakh has about 71, Sanganeri 75, Agra 65, Bamboo 71.

### Paired with the best pages

| Bagru | Ajrakh | Agra | Bamboo |
|---|---|---|---|
| answer | opening | answer | answer |
| cloth | what an Ajrakh is | work | work |
| table, order | the stages of the work | making, cut | making |
| mud, colour, ground | the chemistry chapters | stones, marble | inside, age, form |
| place | Dhamadka and its river | Makrana, why Agra | barak, land |
| water, year | the river that died | air | harvest, land |
| history | timeline | history | history |
| people, body | voices | people | people |
| market | market | market | market |
| what-if | what-if | what-if | what-if |
| kin | kin atlas | kin | kin |
| reading | languages, words | reading | reading |
| sources | where sources differ | differ | differ |

Only Bagru gives the **body** a chapter of its own among the block prints: a survey of 80 workers measured lungs, hands and eyes there (G53, G54).

---

## 1. The answer

`#answer`. **Asks:** what is a Bagru print, in one look? **Opener:** the leaf canopy cloth, full width (P01). **Pairs with** Agra's and Bamboo's answers.

### Fig. 1. The table and the cloth

`fig-two-cloths`

- **Shows:** the same patch as it leaves the table and as it is when finished. No area has the same colour in both.
- **Form:** one drawn patch of the working cloth (flower outline in iron, petals in red paste, a mud border, bare ground), split by a handle. Left "on the table", right "washed and dry". Four labels name what changed and when.
- **Reader:** drags the handle or uses arrow keys; a text line names the area under it.
- **360:** the patch at full width, labels numbered with a list below. **1440:** patch 640 px, labels at its sides. **Paper:** both states side by side.
- **Research:** Held `b705626e` `eccaa4c2` `a8df033b` `9fe651b2` `03e5459b` `e3dc7783`. Gap G03 (what the red earth is there for).
- **If the research fails:** stands; the earth's purpose is left unsaid.
- **Why this form:** it is the whole argument in one movement, and it needs no word of chemistry.

---

## 2. The cloth

`#cloth`. **Asks:** what is it, and who wore it? **Opener:** the Honolulu sari, whole (P02). **Pairs with** Agra's work, Bamboo's work.

### Fig. 2. Three colours and a ground

`fig-leaf-canopy`

- **Shows:** red, black and cream are the whole palette of the classic cloth, and the cream is the cloth.
- **Form:** P01 with four labels on the picture: black outline, red filling, cream ground, and one place where black sits beside red.
- **Reader:** taps a colour; the rest of the photograph dims.
- **360:** a detail 1:1, then the whole. **1440:** the whole at 760 px high with leader lines. **Paper:** the whole with all labels.
- **Research:** Held `5e2ee059` `e3dc7783` `e91fb82b`.
- **If the research fails:** stands. If P01 is not cleared, use P05.
- **Why this form:** a real cloth, by a named printer, says more than a swatch.

### Fig. 3. A sari from Bagru, before 1950

`fig-old-sari`

- **Shows:** how one old length is arranged: field, border, end panel.
- **Form:** P02 (1614 × 3660) as a tall picture with a magnifier; labels on the parts and on one join between two block strikes.
- **Reader:** moves the magnifier; three marked stops can be reached by key.
- **360:** the sari turned on its side in a strip that scrolls inside its own frame, stops as buttons. **1440:** upright at 900 px high, the magnifier's view beside it. **Paper:** the whole and three stops.
- **Research:** Gap G46 (the museum's own record). The Commons page dates it to the first half of the twentieth century; that is a caption, not yet a fact.
- **If the research fails:** labels name only what is visible, and the caption credits the museum's date to Commons.
- **Why this form:** it is the only open photograph of a whole old Bagru garment found.

### Fig. 4. Eleven names in five families

`fig-motifs`

- **Shows:** the motif names held for Bagru and the five families they are grouped in.
- **Form:** five columns of names; beside a name, a crop from P01 to P06, P20 or P21 only where a source ties that shape to that name. No traced motif stands in for one.
- **Reader:** taps a family to see its names; taps a name to jump to the cloth that carries it.
- **360:** an accordion of five. **1440:** five columns. **Paper:** all open.
- **Research:** Held `75441376` `286c45c7` `64deafc6`. Gap G68.
- **If the research fails:** names without crops; the figure becomes a table.
- **Why this form:** matching a name to a picture is a claim, so the empty places are honest.

### Fig. 5. Five yards round

`fig-round-skirt`

- **Shows:** a printed length becomes a hem: the longer the cloth, the more the skirt gathers.
- **Form:** one strip to scale: a fadat, 4.10 to 4.30 m, the length for a woman's long skirt. It rolls into a ring seen from above; the flat circle's width is computed from the length. A second, straight strip is the dhabli, 5.00 to 7.50 m, a man's dhoti, which wraps and does not roll.
- **Reader:** a slider rolls the skirt length; a button lays the dhoti length beside it.
- **360:** strip above, ring below. **1440:** strip, half rolled, ring. **Paper:** three states.
- **Research:** Held `80f03197` `8ebc7cef`.
- **If the research fails:** stands.
- **Why this form:** Sanganeri sets garments side by side at one scale; this shows why the length is long.

### Fig. 6. A cloth that said who you were

`fig-who-wears`

- **Shows:** prints and colours told a person's community, and that code weakened by the early 1970s.
- **Form:** a printed row of cloth samples with labels tied on like a cloth merchant's bundle: each label a community and the print sources name for it. Untied labels hang from the later end, marked "early 1970s".
- **Reader:** taps a bundle to read who wore it and who says so.
- **360:** one bundle a row. **1440:** one shelf. **Paper:** all labels open.
- **Research:** Held `eb2e77f8` `85bb2eaf` `733e26c2`. Gap G47.
- **If the research fails:** three bundles only: the general statement, the date, and the Jahota family who printed for Banjaras.
- **Why this form:** the merchant's shelf is where the code was used.

---

## 3. On the table

`#table`. **Asks:** what goes down, and with what? **Opener:** the woman printing at Bagru (P07), shown as its file allows by the people rule. **Pairs with** Agra's making, Bamboo's harvest.

### Fig. 7. Printed in the wrong colours

`fig-wrong-colours`

- **Shows:** for each thing laid on the cloth, the colour at the table and the colour at the end.
- **Form:** five pairs of torn swatches: iron paste, red paste, mud, first dip, bare harda ground. Between each pair a thread, as long as the wait between them.
- **Reader:** guesses the end colour from four chips before the pair opens.
- **360:** one pair a row, chips at 44 px. **1440:** five columns. **Paper:** all pairs open with their waits.
- **Research:** Held `b705626e` `a8df033b` `eccaa4c2` `9fe651b2` `07d5f632` `0451cf5c`. Gap G03.
- **If the research fails:** the red pair says "earth red, then alizarin red" with no reason.
- **Why this form:** a wrong guess is the lesson.

### Fig. 8. What is in the red pot

`fig-red-pot`

- **Shows:** alum does the work; earth, gum, ghee and oil are company.
- **Form:** a labelled pot drawn in section, its five contents as layers before stirring, each with its job where a source gives one, and "no source says" where none does. P10 (hands holding gum) beside it.
- **Reader:** stirs: the layers mix and one earth-red paste is left, with alum marked as the part that will hold the dye.
- **360:** pot, then list. **1440:** pot between list and photograph. **Paper:** before and after stirring.
- **Research:** Held `a8df033b` `ddf6d3f0`. Gaps G03, G14.
- **If the research fails:** jobs only for alum and gum.
- **Why this form:** a recipe list hides which part matters.

### Fig. 9. Horseshoes, sugar and time

`fig-horseshoes`

- **Shows:** the black begins as rusted iron left in sweet water.
- **Form:** a clay pot with a day dial. Rusted horseshoes and nails, jaggery and water go in; the liquid darkens as days pass; tamarind-seed starch then thickens it. Two sources' lengths of time are two marks on one dial.
- **Reader:** turns the dial.
- **360:** pot with the dial beneath. **1440:** pot, dial, and the thickening step at right. **Paper:** first day, and each source's last day.
- **Research:** Held `cf8043f0` `c552eda4` `b135b1a6`. Gap G05 (time, and how the maker knows it is ready).
- **If the research fails:** no dial, two states only.
- **Why this form:** Sanganeri tells a fortnight's pot in one line; here the disagreement over time is the figure.

### Fig. 10. Black goes first, because it can be seen

`fig-rekh-guide`

- **Shows:** the outline goes black on contact and guides the block that fills it.
- **Form:** two blocks above one cloth. The outline strikes and darkens; the filler must then land inside it. In a second lane the outline is made invisible, and the reader tries to land the filler there.
- **Reader:** places the filler block by drag or arrow keys in both lanes; the miss is given in millimetres on the drawing.
- **360:** lanes one above the other. **1440:** side by side. **Paper:** both lanes with a good and a poor landing.
- **Research:** Held `b705626e` `3d938ca8` `eccaa4c2`. Also gap G24.
- **If the research fails:** stands. The second lane is labelled "imagined".
- **Why this form:** the reason for the order is felt in the hand.

### Fig. 11. A bunta

`fig-block`

- **Shows:** the parts of one Bagru block, and which woods sources name.
- **Form:** P08 with labels on handle side, cut face and carved ground; under it, a rail of wood names with the sources that name each.
- **Reader:** turns the light: a slider moves a shade over the photograph so that the relief is easier to see. The shade is an overlay, and says so.
- **360:** photograph, then rail. **1440:** together. **Paper:** photograph and rail.
- **Research:** Held `993efed1` `ff32f1b8` `3d938ca8`. Gap G70.
- **If the research fails:** stands on the held woods.
- **Why this form:** a labelled photograph; Sanganeri's drawers and cuts are not repeated.

---

## 4. The order

`#order`. **Asks:** how does the order make the cloth? **Opener:** cloth drying (P12 or P15). **Pairs with** Agra's making and cut, Bamboo's making.

### Fig. 12. The working cloth

`fig-working-cloth`: **the signature**

- **Shows:** colour follows from what lies on the cloth, and from when it was put there.
- **Form:** one patch of cloth on canvas, 96 × 96 cells, each cell holding its own record: harda, iron, alum, dye, blue dips, mud, dips the mud has stood, yellow. Above it, two views of the same record: **what the printer sees** and **what the cloth will be**. Below it, eight tools: soak in harda, print black, print red, print mud, dip in the vat, copper pot, yellow, wash. At the side, the cloth's diary: each step as a line that can be lifted and dropped in another place, and the cloth is worked again from the start.
- **Reader:** three starts: *follow Bagru* (the Registry's order, one tap a step), *make your own*, and *set me a cloth* (a finished patch to match in as few steps as possible). Every step writes one plain sentence with its source. Prints are chosen from three ready stamps, so no fine pointing is needed; the grid also works by arrow keys.
- **The rules, and nothing else:**

| Rule | Fact |
|---|---|
| Harda gives a creamish yellow tint | `0451cf5c` |
| Iron paste on harda turns black at once | `b705626e` `b135b1a6` |
| Red paste looks earth-red until the pot | `a8df033b` |
| Copper pot: red on alum, black on iron | `eccaa4c2` |
| Mud keeps the vat's blue out | `9fe651b2` |
| A dip leaves pale sky blue; more dips deepen it, six at most | `07d5f632` `c57da5a0` |
| The blue comes in the air | `03e5459b` |
| Mud printed again keeps the blue already there | `47a437ea` |
| Cracked mud lets lines of blue in | `070d126d` |
| Each mud lasts only so many dips | `2e92fe19` |
| Yellow over blue gives green; alum fixes the yellow | `7ca93d96` `4f5ca2b5` `5cd2db8f` |
| Washing takes the mud away | `890892bd` `88c0f2d5` |

- **Steps with no rule yet:** iron on cloth without harda (G04); mud in the hot pot (G19); blue over red (G22); what bare harda does in the pot (G01). Until its fact publishes, the tool answers "no source we found says what happens here", and the step is undone.
- **360:** views as two tabs over one 328 px patch, tools in two rows of four at 44 px or more, the diary folded under it with its count. **1440:** both views side by side at 420 px, tools below, diary at right. **Paper:** the Registry's order as eight frames, each in both views, with the rule table.
- **Fallback without script:** the eight frames.
- **Research:** Held as in the table, and `284cbae1`. Gaps G01, G04, G19, G21, G22.
- **If the research fails:** stands on the twelve rules above. The gaps only widen it.
- **Why this form:** a film shows one order. Only a cloth that remembers can show that the order is the design.

### Fig. 13. When each colour arrives

`fig-arrivals`

- **Shows:** the long quiet between printing a colour and seeing it.
- **Form:** four threads on one time line: black, red, blue, pale. Each has a knot where it is laid down and a knot where it appears. Lengths come only from cited waits; an unknown wait is drawn broken.
- **Reader:** hovers or taps a thread to read its wait.
- **360:** time runs down. **1440:** time runs across. **Paper:** as 1440.
- **Research:** Held `b705626e` `7a03c1af` `5bcb879a` `03e5459b` `890892bd`. Also gap G07.
- **If the research fails:** stands.
- **Why this form:** Sanganeri's long cloth shows stages; this shows waiting.

### Fig. 14. Wetted six times a day

`fig-hari-sarana`

- **Shows:** the first cleaning is days of keeping a pasted cloth damp in the sun.
- **Form:** a clock face for one day with five to six pourings, and a counter of three to six days. The total of wettings is computed (15 to 36).
- **Reader:** runs the days; the total counts up.
- **360:** clock, counter beneath. **1440:** six small clocks in a row. **Paper:** six clocks.
- **Research:** Held `640cae2f` `0ebf94a0` `688478c6` `8aee21e6` `4ea2e776`.
- **If the research fails:** stands.
- **Why this form:** the labour is a count, so it is counted.

### Fig. 15. Lay it flat, then beat it

`fig-harda-flat`

- **Shows:** cloth soaked in harda is dried flat and beaten with a mallet before printing.
- **Form:** a section through cloth, enlarged: wet with harda, dried flat with powder on it, beaten. A second lane is a hanging cloth, its harda pictured only if a source tells what happens.
- **Reader:** three taps.
- **360:** states stacked. **1440:** in a row. **Paper:** in a row.
- **Research:** Held `a2e81cf7` `fb8edb4e`. Gap G02.
- **If the research fails:** the hanging lane goes.
- **Why this form:** no photograph shows the harda in the cloth.

### Fig. 16. Three accounts of the order

`fig-three-orders`

- **Shows:** the Registry, a scholar and a survey do not list the same steps in the same order.
- **Form:** three strings of beads, one bead a step, equal steps joined by a line. Crossed lines are differences.
- **Reader:** taps a crossing to read both sources.
- **360:** two strings at a time. **1440:** three. **Paper:** three with all crossings listed.
- **Research:** Held `284cbae1` `ce32ea1f` `7ca93d96`. Gap G55 (the survey's own flow chart; read in this phase, not yet a fact).
- **If the research fails:** two strings.
- **Why this form:** it warns the reader that "the" order is one account.

### Fig. 17. Whose hands, at which step

`fig-hands-off`

- **Shows:** one cloth passes between washers, printers, dyers and carvers.
- **Form:** the cloth as a baton along a line of open hands, each labelled by its work, women and men only where a source says so.
- **Reader:** passes the cloth on.
- **360:** a column. **1440:** a line. **Paper:** a line.
- **Research:** Held `688478c6` `4473f752` `fb4f67e8` `ff32f1b8` `a31765eb`. Gap G59.
- **If the research fails:** stands with fewer hands.
- **Why this form:** the order is also a relay.

---

## 5. The mud

`#mud`. **Asks:** how can mud keep a blue out? **Opener:** a block going into mud at Kaladera (P15), or the grey lump of dry clay (P09). **Pairs with** Agra's stones, Bamboo's inside. This is Bagru's own centre; Dabu-Hand-Block-Printing holds other facts, listed in `research-gaps.md`.

### Fig. 18. Three muds, three lives

`fig-three-muds`

- **Shows:** each mud is made to last a set number of dips.
- **Form:** three prints of the same leaf go into one vat together. After each dip a counter falls; when a mud's life is over its leaf starts to take the blue. Lives are the source's own words: once, about two, repeated.
- **Reader:** dips, and chooses when to wash.
- **360:** three leaves in a row, dip button beneath. **1440:** with the recipes beside each. **Paper:** a grid, three muds by dips.
- **Research:** Held `2e92fe19` `b417d622` `e453e1fd` `e6e8c639`. Gap G17.
- **If the research fails:** stands; after its life a mud is marked "past its use", without drawing how much blue enters.
- **Why this form:** a resist is a budget, and the reader spends it.

### Fig. 19. Five kilos of clay

`fig-mud-pot`

- **Shows:** how much of each thing goes into one mud.
- **Form:** heaps drawn by weight: 5 kg clay, half a litre of water, about half a kilo of lime, 1 kg beedan. P09, P10 and P11 show the real materials.
- **Reader:** chooses another recipe; the heaps change.
- **360:** heaps stacked. **1440:** heaps and photographs. **Paper:** all recipes as a table with heaps.
- **Research:** Held `e6e8c639` `b417d622` `e453e1fd` `b135b1a6` `3be42b66`.
- **If the research fails:** stands. Say that families keep recipes secret.
- **Why this form:** weights seen as weights.

### Fig. 20. Take one thing out

`fig-take-one-out`

- **Shows:** what lime, clay and gum each do in the paste.
- **Form:** a magnified section of paste on thread. Four switches: lime, clay, gum, beedan. Turn one off and the job a source gives it is struck out in the drawing.
- **Reader:** turns switches.
- **360:** section above, switches in two rows. **1440:** section with jobs at the side. **Paper:** full paste and four lists.
- **Research:** Held `cb2fdc78` `771d90d6`. Gaps G12 to G15.
- **If the research fails:** three switches, no claim about the failed paste beyond the job lost.
- **Why this form:** an ingredient is understood by its absence.

### Fig. 21. Left overnight, strained by morning

`fig-overnight`

- **Shows:** the paste rests a night and is strained before use.
- **Form:** a night strip: trodden, wetted, left, strained. P13 (paste mixing) beside the last state, cropped to hands and vessels.
- **Reader:** draws the night across.
- **360:** strip runs down. **1440:** across. **Paper:** across.
- **Research:** Held `725edad7` `3c40dfdd` `37cbbf7a`. Gap G15.
- **If the research fails:** stands.
- **Why this form:** short, and it gives the field photograph its place.

### Fig. 22. Where the blue got in

`fig-crackle`

- **Shows:** a fine blue vein in the pale shape is a crack in the mud.
- **Form:** P04 (lotus rows) with six veins marked. A tapped vein opens a section: cloth, mud, crack, blue in the threads below it.
- **Reader:** hunts veins on the photograph; each found one opens its section.
- **360:** photograph with a list of six; section below. **1440:** section beside. **Paper:** photograph, two sections.
- **Research:** Held `070d126d` `3144eee5`. Gap G16.
- **If the research fails:** stands without the reason for the spacing.
- **Why this form:** Sanganeri compares crust thickness in a drawing. This starts from a real cloth and asks the eye to find the evidence.

### Fig. 23. Three dusts, three reasons

`fig-three-dusts`

- **Shows:** dust is thrown on wet mud, and sources give different reasons.
- **Form:** three wet prints; sawdust, beden and chaff fall on them. Under each, the reasons with their sources: dries, binds, adds to the resist, stops sticking.
- **Reader:** throws a dust, then folds the cloth to see whether the layers touch.
- **360:** one dust at a time. **1440:** three. **Paper:** three with the reasons.
- **Research:** Held `771d90d6` `05c80c00`. Gap G18.
- **If the research fails:** stands.
- **Why this form:** four reasons for one gesture is the interest.

### Fig. 24. Mud on blue

`fig-second-mud`

- **Shows:** printing mud again between dips keeps each earlier blue.
- **Form:** a stair of blues. At each tread the reader may lay a mud stamp, which freezes that tread's blue. The washed cloth shows every frozen blue at once.
- **Reader:** lays stamps, washes.
- **360:** stair runs down. **1440:** stair with the washed cloth at right. **Paper:** three stamps and the result.
- **Research:** Held `47a437ea` `07d5f632` `c57da5a0`. Gap G21.
- **If the research fails:** stands; the blues are even steps, marked "not measured".
- **Why this form:** saving a colour, not making one, is the idea.

### Fig. 25. Mud has no fine line

`fig-no-fine-line`

- **Shows:** a thick paste cannot hold a sharp edge, so mud motifs are bold.
- **Form:** one crop of P04 and one of P01 at the same magnification, edges traced by a measured line over each photograph; the line's roughness in pixels is given as "computed from the photographs".
- **Reader:** swaps the two edges.
- **360:** crops stacked. **1440:** side by side. **Paper:** side by side.
- **Research:** Held `4ec7a4cd`. Gap G25.
- **If the research fails:** stands on `4ec7a4cd`. If the two photographs have no scale, no roughness is given.
- **Why this form:** the material decides the drawing.

---

## 6. Pot, vat and air

`#colour`. **Asks:** where does each colour come from? **Opener:** the cobalt vines cloth, where red, blue, cream and black meet (P03). **Pairs with** Agra's marble, Bamboo's form.

### Fig. 26. Iron meets harda

`fig-iron-harda`

- **Shows:** the black is made in the cloth, from two pale things.
- **Form:** a drop of iron paste falling on harda-soaked thread, in three scales: cloth, thread, and the iron held between tannin rings.
- **Reader:** zooms through the three scales.
- **360:** one scale at a time. **1440:** three panels. **Paper:** three panels.
- **Research:** Held `b705626e` `b135b1a6` `6cea059d` `fb8edb4e` `5ea651be`. Gap G06.
- **If the research fails:** the reddish tinge is stated without a cause.
- **Why this form:** Ajrakh and Sanganeri show the black on the cloth; here the thread is entered once, briefly.

### Fig. 27. A little iron in the red

`fig-metal-mix`: (cond.)

- **Shows:** between alum and iron lies a run of browns and purples from the same dye.
- **Form:** a strip from all alum to all iron, with measured colours at the points a study gives and gaps between them.
- **Reader:** slides along; the readout names the share of iron.
- **360 / 1440:** full-width strip. **Paper:** strip with its points.
- **Research:** Held `eccaa4c2`. Gap G11.
- **If the research fails:** a two-end card of `eccaa4c2`, joined to Fig. 28.
- **Why this form:** kin pages show the two ends only.

### Fig. 28. The copper pot

`fig-copper-pot`

- **Shows:** half a day over a wood fire: what is in the vessel and why.
- **Form:** a section of the tambri: fire, water, alizarin tied in a cloth bag, dhawadi flowers, cloth turned with sticks. A half-day dial.
- **Reader:** taps each part; turns the dial and watches red come on the alum places.
- **360:** section with numbers. **1440:** section with labels. **Paper:** section at the end of the bath.
- **Research:** Held `27da583c` `5bcb879a` `7cff68b8` `eccaa4c2` `2373db17`. Gaps G09, G10. Also gaps G41 (the plants) and G42 (the firewood).
- **If the research fails:** stands; no temperature is given.
- **Why this form:** the only place in the work where fire is used on the printed cloth.

### Fig. 29. Fifteen feet down

`fig-vat`

- **Shows:** the depth of the vat, the cloth's fall into it, and its change when lifted into air.
- **Form:** a tall section at true scale with a standing figure outline for size. The cloth goes down pleated, comes up yellow-green and turns blue above the rim. Two sources' depths are two floors.
- **Reader:** lowers and lifts the cloth.
- **360:** tall section, 560 px. **1440:** the section with the air change at right. **Paper:** down, up, after air.
- **Research:** Held `463940ee` `96963c6a` `17acc968` `03e5459b` `8461eb35`. Gap G20.
- **If the research fails:** the yellow-green is dropped unless a held family fact with a quote gives it.
- **Why this form:** Sanganeri drew the pleats; nobody has drawn the depth.

### Fig. 30. Feeding the vat

`fig-feed-the-vat`

- **Shows:** a vat is kept, not used up: indigo, lime and jaggery go in as it tires.
- **Form:** a round of days. The reader looks at the vat, reads its colour and decides what to add. No recipe is given, because the sources say there is none in writing.
- **Reader:** chooses; the text gives what sources say each thing is for.
- **360:** one day a card. **1440:** seven days in a ring. **Paper:** the three feeds and their purpose.
- **Research:** Held `ce32ea1f` `17acc968` `463940ee`. Gap G20.
- **If the research fails:** a labelled ring with no choices.
- **Why this form:** judgement without a recipe is the skill.

### Fig. 31. Two ways to green

`fig-two-greens`

- **Shows:** Bagru makes green by dyeing yellow over blue, or by painting a paste on.
- **Form:** two lanes from blue cloth to green: a dip lane (indigo, sun, pomegranate water, alum, dark store) and a potai lane (a paste of pomegranate peel, turmeric and sesame oil). In the dip lane mud is printed again first, to keep some places blue, and the alum rinse also takes the mud off. P06 (olive sunbursts) at the end.
- **Reader:** follows either lane; at the end, leaves the yellow unfixed to see it fade, as the source says it does.
- **360:** lanes stacked. **1440:** in parallel. **Paper:** both.
- **Research:** Held `4f5ca2b5` `7ca93d96` `92cccda1` `5cd2db8f` `a75a97b8`. Gap G23.
- **If the research fails:** stands.
- **Why this form:** two routes to one colour, where kin pages show one stack.

---

## 7. The ground left alone

`#ground`. **Asks:** why cream, and not white? **Opener:** the sprigs cloth (P05). **Pairs with** Bamboo's form, Agra's why-Agra.

### Fig. 32. Same steps, one more

`fig-cream-or-white`: (cond.)

- **Shows:** what parts a Bagru ground from a Sanganer ground.
- **Form:** two cloths go through the same steps together. At the end one is washed and stops; the other goes on to be whitened. The harda in the ground is a visible tint, and the reader sees where it leaves.
- **Reader:** steps both cloths together; a button gives the Bagru cloth the extra step.
- **360:** two strips, stacked. **1440:** in parallel. **Paper:** the last three steps.
- **Research:** Held `83031700` `e3dc7783` `0451cf5c`. Gap **G01**. Sanganer's whitening is held on Sanganeri's page: link to it, do not retell it.
- **If the research fails:** the figure says only that the grounds differ and that sources give this as the difference, with the cause named as unknown to us.
- **Why this form:** the difference is an absence, and an absence needs a twin beside it.

### Fig. 33. How strong was the harda?

`fig-harda-tint`: (cond.)

- **Shows:** the tint deepens with the fruit's strength.
- **Form:** a fan of threads coloured by a study's measured values.
- **Reader:** opens the fan.
- **360 / 1440:** a fan and its scale. **Paper:** open.
- **Research:** Held `0451cf5c` `fb8edb4e`. Gap G02.
- **If the research fails:** folds into Fig. 32 as one swatch.
- **Why this form:** a colour chart made of the material.

### Fig. 34. Cream, fawn, off-white

`fig-ground-words`

- **Shows:** sources use different words for one ground.
- **Form:** the words laid on an unprinted corner of P01, P05 and P16, each with its source.
- **Reader:** taps a word.
- **360:** words in a list over one crop. **1440:** three crops. **Paper:** three.
- **Research:** Held `e3dc7783` `83031700` `0451cf5c` `e91fb82b`.
- **If the research fails:** stands.
- **Why this form:** short; it prepares the eye for the next figure.

### Fig. 35. Two towns' grounds, measured from photographs

`fig-ground-measured`

- **Shows:** how the bare ground of photographed Bagru and Sanganer cloths compares.
- **Form:** each photograph gives one dot: the median colour of a marked bare area, on a simple light-to-yellow chart. Each dot is that cloth's thumbnail.
- **Reader:** taps a dot to see its cloth and the marked area.
- **360:** chart 320 px, list below. **1440:** chart with thumbnails around. **Paper:** chart and table.
- **Research:** computed from P01 to P06, P02, P16 and Sanganeri's credited pictures (G52). The caption says in its first line that light and camera change a photograph's colour, so this is a look, not a measurement of cloth.
- **If the research fails:** needs at least five cloths a town; with fewer it is dropped.
- **Why this form:** it tests the famous difference on real cloths instead of repeating it.

---

## 8. Bagru

`#place`. **Asks:** where is it, and why there? **Opener:** the drying ground, or P31. **Pairs with** Agra's Makrana, Bamboo's barak.

### Fig. 36. East, south or south-west?

`fig-four-answers`

- **Shows:** published sources put Bagru in four directions from Jaipur; one place on the map is right.
- **Form:** a compass with Jaipur at its centre. Each source throws a pin at its own distance and direction. Then the 1908 Gazetteer's own latitude and longitude settles it.
- **Reader:** throws the pins one by one.
- **360:** compass 328 px, sources below. **1440:** with a small district map. **Paper:** all pins.
- **Research:** Held `650a1d0e` `7ba30fd1` `a17253d9` `0aab4505` `7815e0a7` `8e7f8fef`. Gap G28.
- **If the research fails:** stands on the Gazetteer.
- **Why this form:** copied errors made visible in one glance.

### Fig. 37. The town named for an island

`fig-island`

- **Shows:** one account takes the name from Bagora, land with river around it.
- **Form:** a plan drawn as a diagram: the river's two arms, the island, the printers' quarter by the bank. Marked "from the account, not a survey".
- **Reader:** lets the water rise and fall.
- **360 / 1440:** one plan. **Paper:** wet and dry.
- **Research:** Held `39d2026d` `1b01b777` `3387a201`. Gap G30.
- **If the research fails:** stands as an account.
- **Why this form:** a name that remembers water, before the chapter on losing it.

### Fig. 38. Two families from Isarda

`fig-two-families`

- **Shows:** the story of how printers came, and the reasons sources give.
- **Form:** a route map with two walking lines, and two signposts at Bagru: "the lord's welcome" and "the water".
- **Reader:** follows either reason.
- **360 / 1440:** map. **Paper:** map with both reasons.
- **Research:** Held `d09c7cae` `30d058ea`. Gap G49. One source sets Isarda four miles from Jaipur; the map uses the real place only when a fact gives it.
- **If the research fails:** signposts without the route.
- **Why this form:** a legend is shown as a legend.

### Fig. 39. Where the mud comes from

`fig-clay-from`

- **Shows:** black clay is brought from ponds and river beds.
- **Form:** P09 as the centre, lines out to the places each source names, at true distance where one is given.
- **Reader:** taps a place.
- **360:** a list with a distance bar. **1440:** a map around the lump. **Paper:** map.
- **Research:** Held `3c40dfdd` (Bagru: local black clay) `37cbbf7a` (Kaladera: ponds and river beds). Gap G32. The photograph's own place is not recorded and is said to be unknown.
- **If the research fails:** two places, no distances.
- **Why this form:** the least regarded material gets a map.

### Fig. 40. Under Bagru

`fig-under-bagru`: (cond.)

- **Shows:** sand, silt and clay over old rock, with water in between.
- **Form:** a drill core 100 m long to scale, the nearest recorded well named on it.
- **Reader:** scrolls down the core.
- **360:** the core at full height, notes beside. **1440:** core with water levels. **Paper:** core.
- **Research:** Gap G31, G33.
- **If the research fails:** the district's general statement as a note in Fig. 43; the figure is dropped.
- **Why this form:** Sanganeri drew ground in section for its river; this must be a named well or nothing.

---

## 9. Water

`#water`. **Asks:** what does the cloth take, and leave? **Opener:** a dry well at Kaladera (P30), named as Kaladera; or the river bed at Bagru, if the owner supplies it. **Pairs with** Agra's air, Bamboo's land.

### Fig. 41. How often it is wet

`fig-wet-steps`

- **Shows:** water is needed at almost every step.
- **Form:** the Registry's order as a string of drops, full where the cloth is wetted, with minutes or days where a source gives them.
- **Reader:** runs the string; a gauge counts wettings, never litres unless G38 gives them.
- **360:** runs down. **1440:** across. **Paper:** across.
- **Research:** Held `973d790a` `284cbae1` `890892bd` `0ebf94a0`. Gap G38, G26. Also gap G27 (how hard the water is, and what that does).
- **If the research fails:** stands without litres.
- **Why this form:** a count is honest where volumes are not known.

### Fig. 42. The river that stopped

`fig-dry-river`

- **Shows:** a river called perennial in one account and dry in another.
- **Form:** two banks of quotes with the bed between them; the bed empties as the reader passes from the first to the second.
- **Reader:** scrolls or taps between accounts.
- **360:** quotes above and below the bed. **1440:** left and right. **Paper:** both.
- **Research:** Held `548d7321` `728c9180` `3387a201` `88c0f2d5`. Gap G29.
- **If the research fails:** stands on two accounts, with no year for the change.
- **Why this form:** no measurement is known, so the witnesses speak.

### Fig. 43. The well goes deeper

`fig-well-falls`: (cond.)

- **Shows:** how far the water table has fallen where the mud is printed.
- **Form:** a well to scale with a rope; each dated level is a knot. A standing figure gives the size. P30 (borewells at Kaladera, 2013) beside it.
- **Reader:** lets the rope down through the years.
- **360:** tall. **1440:** beside a graph of the same points. **Paper:** graph and well.
- **Research:** Gap G33. A search gave a fall at Kaladera from 60 to 600 feet since 1980; its page was not found, so it is a lead only.
- **If the research fails:** the block's official category as one line in Fig. 42; the figure is dropped.
- **Why this form:** depth is best felt as rope.

### Fig. 44. After the wash

`fig-after-the-wash`

- **Shows:** where used water goes: recycled, underground, to a common plant, to fields.
- **Form:** one stream of coloured water that splits into the routes sources name, each dated.
- **Reader:** taps a route to read its source and whether it was planned, built or in use.
- **360:** stream runs down. **1440:** across. **Paper:** across.
- **Research:** Held `da1c0d37` `28afa68e` `4664a90a` `32beacc0`. Gaps G37, G36.
- **If the research fails:** stands.
- **Why this form:** "planned" and "working" must not blur.

### Fig. 45. What was in it

`fig-effluent`: (cond.)

- **Shows:** measured waste water at Bagru beside the legal limit.
- **Form:** one row a measure: the limit as a line, each sample as a dot, on a scale that starts at zero.
- **Reader:** picks a study.
- **360:** rows. **1440:** two columns. **Paper:** table and rows.
- **Research:** Gap G35. Two studies named Bagru were found and neither would open. Also gap G34 (the wells).
- **If the research fails:** a single sentence in Fig. 44.
- **Why this form:** plain comparison.

---

## 10. Sun and rain

`#year`. **Asks:** when can mud be printed? **Opener:** cloth in the sun (P12). **Pairs with** Bamboo's harvest.

### Fig. 46. The months without mud

`fig-mud-year`

- **Shows:** dabu stops in the rains.
- **Form:** a printed border of twelve blocks, one a month. Rain is the height of blue in each; mud is stamped on the dry months only.
- **Reader:** moves a day through the year; reads rain and heat.
- **360:** twelve blocks in three rows. **1440:** one border. **Paper:** one border with values.
- **Research:** Held `c01b8191` `fd028210` `81bb5a73`. Values D1. Gap G39.
- **If the research fails:** stands on `c01b8191` and D1. The figure must say whether the months of rain are the site's data, not the source's.
- **Why this form:** a border print is a calendar already. Sanganeri's printers' year is a ring of jobs; this is one question.

### Fig. 47. What waits for the sun

`fig-drying`

- **Shows:** which steps need drying, and for how long.
- **Form:** a clothes line across a day; each step's cloth hangs for its cited time.
- **Reader:** moves the sun.
- **360:** lines stacked. **1440:** one yard. **Paper:** one yard at evening.
- **Research:** Held `8461eb35` `a2e81cf7` `7a03c1af` `a75a97b8`. Gap G40.
- **If the research fails:** steps without hours are drawn with an open end.
- **Why this form:** it also shows the one step that wants the dark.

### Fig. 48. The sky takes three times what it gives

`fig-sky-budget`: (cond.)

- **Shows:** rain against the water the air could take up in a year.
- **Form:** two pans of a drying yard, filled to scale. The Central Ground Water Board prints 527 mm and 1744.7 mm; the ratio is computed (3.3).
- **Reader:** nothing to do; still.
- **360 / 1440:** two pans. **Paper:** same.
- **Research:** Gap G40 (read in this phase: a district report that names Bagru prints).
- **If the research fails:** a line in Fig. 46.
- **Why this form:** the same sky that dries the cloth empties the well.

---

## 11. How old?

`#history`. **Asks:** what do people say, and what survives? **Opener:** the Penn cloth if cleared (P16), else P02. **Pairs with** Agra's history, Bamboo's history.

### Fig. 49. Two hundred years, or five hundred

`fig-ages-told`

- **Shows:** the craft's age is told in many numbers, and one source says there is no authentic record.
- **Form:** a ruler of years with each telling as a flag at its height, coloured by kind of teller: official, scholar, press, maker. At the near end, the oldest dated thing found.
- **Reader:** sorts flags by year told or by teller.
- **360:** ruler runs down. **1440:** across. **Paper:** across.
- **Research:** Held `9f8ac521` `3616371d` `ac452493` `abbb65a6` `cf834dc6` `4b2f8e91` `ad845e49` `910135d5` `8e9a647f`. Gap G65 (the maker's 150 to 200 years, from the recording).
- **If the research fails:** stands.
- **Why this form:** nine numbers for one fact should be seen together.

### Fig. 50. What survives

`fig-what-survives`

- **Shows:** the dated evidence: cloths, blocks and pages that can be looked at.
- **Form:** a short shelf: Penn's length (nineteenth century), Honolulu's sari, the 1908 page, and any book or cloth lane B finds, on the same ruler as Fig. 49.
- **Reader:** taps an object for its record.
- **360:** a column. **1440:** a shelf. **Paper:** a shelf.
- **Research:** Held `3af57cdf` `0aab4505`. Gaps G43, G44, G46.
- **If the research fails:** three objects.
- **Why this form:** the same ruler makes the empty centuries visible.

### Fig. 51. Three roads for mud

`fig-dabu-roads`

- **Shows:** sources disagree on where mud resist began.
- **Form:** a map of Asia with three claims, each a dotted road with its evidence written on it: Indian before the Mughals; an eighth-century sample from Central Asia; China.
- **Reader:** chooses a road.
- **360:** map with chips. **1440:** map with notes. **Paper:** all three.
- **Research:** Held `f365de20` `282436be` `da503561`. Gap G48.
- **If the research fails:** stands.
- **Why this form:** a dispute between places is a map. Country outlines follow the site's own map rule.

### Fig. 52. The root that became a powder

`fig-dye-change`

- **Shows:** madder gave way to made alizarin, and plant indigo to made indigo; the steps stayed.
- **Form:** two rows of the same steps, one with the plant, one with the powder. Only one bead differs in each row.
- **Reader:** swaps the source of a colour and sees how little else changes.
- **360:** rows stacked. **1440:** parallel. **Paper:** both.
- **Research:** Held `2373db17` `0176028f` `3fe36ff7` `877223a4`. Gap G50.
- **If the research fails:** stands without dates.
- **Why this form:** it answers "is it still natural?" exactly.

### Fig. 53. Four markets

`fig-market-turns`

- **Shows:** village fairs, decline, export, today.
- **Form:** one cloth folded four ways, each fold with its buyer.
- **Reader:** unfolds.
- **360:** folds down. **1440:** across. **Paper:** open.
- **Research:** Held `a0f6353d` `8e9a647f` `6717b712` `289f8729` `25829d09`. Gap G63. Also gap G75.
- **If the research fails:** stands.
- **Why this form:** short; turns are few.

---

## 12. The printers

`#people`. **Asks:** who does the work? **Opener:** a maker's portrait if the owner supplies one; else hands from P11. **Pairs with** Agra's people, Bamboo's people.

### Fig. 54. Colour to him, mud to her, and then not

`fig-men-women`

- **Shows:** men printed colour, women printed mud, and men have now joined the mud.
- **Form:** two tables in one yard seen from above, with marks for who stands at each; a switch from "as told" to "now".
- **Reader:** switches.
- **360:** tables stacked. **1440:** side by side. **Paper:** both states.
- **Research:** Held `4473f752` `fb4f67e8` `688478c6`. Gaps G59, G67.
- **If the research fails:** stands.
- **Why this form:** the change is one of place in the room.

### Fig. 55. A month to learn, and a year to hold the hand straight?

`fig-one-month`

- **Shows:** how Sanjay Chhipa says a printer learns: by watching, a month or so, hardest at the padding and the straight hand.
- **Form:** thirty squares of practice cloth; the stamp in each lands straighter. Quotes from the recording at the days they speak of. The title keeps only what the recording says once the fact is published.
- **Reader:** plays the clip at each quote, with words in Hindi and English.
- **360:** six by five squares. **1440:** ten by three. **Paper:** all squares and quotes.
- **Research:** Gap **G65**: the recording at `/voices/126dc516-23ff-5397-901d-31138da3f709`. Its English is a machine translation: check against the Hindi before a quote is chosen. Also gap G71.
- **If the research fails:** quotes shown as voice lines, cited to the recording.
- **Why this form:** practice is repetition, and a print shows it.

### Fig. 56. What does Chhipa mean?

`fig-name-chhipa`

- **Shows:** sources explain the name in different ways.
- **Form:** the word in the centre, each explanation a stamped border around it.
- **Reader:** taps a border.
- **360 / 1440:** one square. **Paper:** all.
- **Research:** Held `9f2bc879`. Gap G69. A magazine offers two more origins (Gujarati; Nepal Bhasa).
- **If the research fails:** one line of text; the figure is dropped. Sanganeri's names figure is linked.
- **Why this form:** small.

### Fig. 57. People of Bagru

`fig-makers`

- **Shows:** named makers, what each is known for, and who says so.
- **Form:** a printed roll, one row a person, with a cloth of theirs where one is cleared: Ram Kishor Chhipa Derawala, Giriraj Prasad Chhipa, Sanjay Chhipa, and those lane C adds.
- **Reader:** opens a row.
- **360:** rows. **1440:** two columns. **Paper:** all open.
- **Research:** Held `9ca678a8` `16e015b9` `877223a4` `afc0559a`. Gaps G66, G67. Also gap G72 (the museum at Bagru).
- **If the research fails:** stands. No pronoun unless the source gives it.
- **Why this form:** a roll of cloth is how they would show it.

### Fig. 58. In their hands

`fig-field-hands`

- **Shows:** real materials from a June 2026 workshop: clay, gum, powders, paste.
- **Form:** P09 to P11 and P13, each with labels on what a source or the maker names. An unnamed powder is labelled "not named in the record".
- **Reader:** turns between four pictures.
- **360:** one at a time. **1440:** four. **Paper:** four.
- **Research:** the site's field photographs. The owner or the makers should name the powders.
- **If the research fails:** only clay and gum are labelled.
- **Why this form:** labelled photographs; hands only, by the people rule.

### Fig. 59. How many still print?

`fig-how-many`

- **Shows:** counts of households and units do not agree, and most point down.
- **Form:** each count a roof of dots with its year, unit and source.
- **Reader:** switches between households, units and share of the town.
- **360:** one count at a time. **1440:** all. **Paper:** all.
- **Research:** Held `8d68ecfe` `230faeca` `c403c8e4`. Gap G58 (3000 households to 600 to 800, read in the 2010 survey).
- **If the research fails:** stands on two counts.
- **Why this form:** unlike units must not share one line.

---

## 13. What the work does to the body

`#body`. **Asks:** what does it cost the printer? **Opener:** a printer's hand on a block. **Pairs with** no kin chapter; near Bidriware's body chapter. All four figures rest on one survey of 80 workers in 14 units, read in this phase and not yet proposed. Every caption says that the 80 include screen printers, cutters and tailors, and that the units were chosen where one organisation worked.

### Fig. 60. Eighty people breathe out

`fig-eighty-lungs`: (cond.)

- **Shows:** the survey calls the lung function of only five of the 80 normal.
- **Form:** eighty small breaths in a field; five are full. A second view splits printers and others by years of work, only with the table's own numbers.
- **Reader:** switches view.
- **360:** ten by eight. **1440:** twenty by four. **Paper:** both views.
- **Research:** Gap G53.
- **If the research fails:** the chapter falls back to `Sanganeri`'s linked figures and two sentences, and Figs. 60 to 63 are dropped.
- **Why this form:** each dot is a person.

### Fig. 61. Pain, early and late

`fig-back`: (cond.)

- **Shows:** back, joint and belly pain among printing workers rose from 12 to 57 per cent past five years.
- **Form:** a slope chart of two lines: printing and other work.
- **Reader:** reads either line.
- **360 / 1440:** one chart. **Paper:** same.
- **Research:** Gap G54. The survey compares different people, not the same people later: say so.
- **If the research fails:** see Fig. 60.
- **Why this form:** two points and two groups are a slope.

### Fig. 62. Across a five-foot table

`fig-reach`

- **Shows:** why the back hurts: the far edge of the table.
- **Form:** a side section to scale: the walking table, 5 ft wide and 3.5 ft high, with an arm's reach; and the low table where the printer sits. The Registry prints that low table as "4' high", which cannot be right for someone sitting on the floor: draw it low, without a number, and list it in `fig-differ`.
- **Reader:** moves the block from near edge to far edge.
- **360:** one table at a time. **1440:** both. **Paper:** both at full reach.
- **Research:** Held `ef7b2fef` `fb4f67e8` `fac892a3`. Gaps G54, G76.
- **If the research fails:** stands on the two held tables, without the link to pain.
- **Why this form:** a cause that can be measured.

### Fig. 63. Grip and sight

`fig-grip-eyes`: (cond.)

- **Shows:** grip strength and eyesight by group.
- **Form:** two small rows of dots in the survey's own groups.
- **Reader:** switches hands and eyes.
- **360 / 1440:** two rows. **Paper:** both.
- **Research:** Gap G54, G56. Also gap G57 (lime, vat and smoke).
- **If the research fails:** joins Fig. 60.
- **Why this form:** kept small: one survey must not look like four.

---

## 14. Who pays

`#market`. **Asks:** what is a metre worth, and to whom? **Opener:** the ochre vines cloth (P06b). **Pairs with** Agra's market, Bamboo's market.

### Fig. 64. One metre, three prices

`fig-metre`: (cond.)

- **Shows:** natural block print, pigment block print and screen print of the same length cost very different sums.
- **Form:** one metre of cloth cut three ways, the width of each strip its price: up to Rs 90, Rs 18 to 50, Rs 8.
- **Reader:** taps a strip for its source and year (2010).
- **360:** strips down. **1440:** across. **Paper:** across.
- **Research:** Gap G60.
- **If the research fails:** the maker's own words on price (G65).
- **Why this form:** money as cloth.

### Fig. 65. Eighty here, nineteen there

`fig-dye-shares`

- **Shows:** a famous workshop and a survey describe two different Bagrus: about 80 per cent natural dyes in one house; 19 per cent of surveyed printers using vegetable dyes at all.
- **Form:** two cloths of a hundred stamps. In the first each stamp is a share of one workshop's dyes; in the second each stamp is one printer in a hundred. The captions stand inside the cloths, so that the two are never read as one scale.
- **Reader:** taps a cloth to see who counted, what and when.
- **360:** cloths stacked. **1440:** side by side. **Paper:** both.
- **Research:** Held `afc0559a` `dbec6a69` `3fe36ff7`. Gap G61 (the survey's 19 and 81 per cent; its units were not all in Bagru).
- **If the research fails:** the workshop's cloth alone, with `3fe36ff7`.
- **Why this form:** both are true, and the gap between them is the market.

### Fig. 66. Sixteen of seventeen

`fig-gi-unused`

- **Shows:** in one study nearly every Bagru printer asked did not use the registered name to sell.
- **Form:** seventeen cloth tags; one is tied (94 per cent of 17 is 16, computed). Beside them the certificate's dates and the registry's list, which runs to user 344.
- **Reader:** taps the dates.
- **360:** tags in three rows. **1440:** one row. **Paper:** same.
- **Research:** Held `11379a46` `0527d07d` `7413f853` `3fd4caf5` `6af1dc64` `b211b163` `342b6404`. Gap G62.
- **If the research fails:** stands.
- **Why this form:** 94 per cent sounds like a town; it is seventeen people. The same seventeen answer Fig. 67.

### Fig. 67. What seventeen printers said

`fig-seventeen`

- **Shows:** finance and government support, as 17 people answered.
- **Form:** seventeen blocks, each one person; blocks fill for an answer. No percentage without its count.
- **Reader:** chooses a question.
- **360:** three rows. **1440:** one row. **Paper:** both questions.
- **Research:** Held `502ba8ef`.
- **If the research fails:** stands.
- **Why this form:** seventeen is small, and looks small.

### Fig. 68. Fewer than five in a hundred

`fig-five-in-hundred`: (cond.)

- **Shows:** a maker's own view: hardly any buyer can tell a block print.
- **Form:** two crops, one block printed (P01) and one screen printed, unlabelled. The reader chooses, then hears Sanjay Chhipa's line.
- **Reader:** chooses.
- **360:** crops stacked. **1440:** side by side. **Paper:** crops with the signs marked.
- **Research:** Held `fd203b63`. Gaps G65, G74, and an open picture of a screen print. Also gap G64 (copies).
- **If the research fails:** the quote alone, with signs from sources as a list.
- **Why this form:** the reader is put among the hundred.

---

## 15. Change one thing

`#what-if`. **Asks:** what if one step were missed? **Pairs with** Agra's and Bamboo's what-if.

### Fig. 69. One mistake each

`fig-one-mistake`

- **Shows:** what each step is for, by leaving it out.
- **Form:** the working cloth's engine again, but closed: eight finished cloths, each with one step missed, skipped or doubled. The reader names the mistake. Answers rest on a cited purpose, not on an imagined look: no gum, no harda, no alum with the yellow, no second mud, wet mud in the vat, one dip too many for the mud, the pot before the wash, mud in the rains.
- **Reader:** picks a cloth, picks a step.
- **360:** cloths two a row, steps as a list. **1440:** four a row. **Paper:** all eight with answers.
- **Research:** Held `cb2fdc78` `fb8edb4e` `5cd2db8f` `47a437ea` `8461eb35` `2e92fe19` `dc74090a` `c01b8191`. Gaps G04, G08.
- **If the research fails:** a mistake without a source is removed; six are enough.
- **Why this form:** Sanganeri changes conditions one by one; here the cloth is a witness and the reader the judge.

---

## 16. Kin

`#kin`. **Asks:** what else is like it? **Opener:** none. **Pairs with** Agra's kin, Bamboo's kin.

### Fig. 70. Sanganer, next door

`fig-neighbour`

- **Shows:** what the two towns share and where each turns.
- **Form:** one cloth woven of two halves; shared threads run through, different ones stop at the seam: ground, motif, buyer, water.
- **Reader:** taps a thread; each leads to the matching figure on Sanganeri's page.
- **360:** seam runs across. **1440:** down the middle. **Paper:** all threads named.
- **Research:** Held `83031700` `64deafc6` `eb2e77f8`.
- **If the research fails:** stands.
- **Why this form:** links, not a retelling.

### Fig. 71. Other muds

`fig-mud-kin`

- **Shows:** clay, lime and gum keep dye out in other places too.
- **Form:** a map with one paste jar a place: Bagru, Kaladera, Akola, Balotra, and those abroad that lane B sources. Each jar's layers are its cited ingredients.
- **Reader:** opens a jar.
- **360:** jars as a list. **1440:** map. **Paper:** jars in a row.
- **Research:** Held `37cbbf7a` `a40f2468`; facts of the Dabu page, read whole before use. Gap G51.
- **If the research fails:** four jars.
- **Why this form:** recipes compared by eye.

### Fig. 72. Five ways to keep a colour out

`fig-keep-out`

- **Shows:** mud, wax, knots, clamps and paste each guard cloth in their own way.
- **Form:** five small sections through cloth, dye arriving from above.
- **Reader:** pours the dye.
- **360:** one a row. **1440:** five. **Paper:** five after dyeing.
- **Research:** Held `9fe651b2`. Others from published facts on their own pages, by link.
- **If the research fails:** three ways.
- **Why this form:** the craft's idea outlives its mud.

### Fig. 73. The same science elsewhere

`fig-same-science`

- **Shows:** iron and tannin also make ink; drying clay also cracks in a pond.
- **Form:** two pairs of photographs under one label each: the black line and an old ink; the veined cloth and a dry pond.
- **Reader:** nothing to do.
- **360:** pairs stacked. **1440:** two pairs. **Paper:** same.
- **Research:** Held `6cea059d` `3144eee5` `97aeba1b` `f31a93bc`. Pictures P28, P29.
- **If the research fails:** stands.
- **Why this form:** likeness is best shown bare.

---

## 17. Read a cloth

`#reading`. **Asks:** can you see the order in a cloth? **Opener:** the indigo lattice (P04b). **Pairs with** Agra's and Bamboo's reading.

### Fig. 74. Read it backwards

`fig-read-back`: **the companion to the signature**

- **Shows:** a finished cloth keeps its order: what lies over what tells what came first.
- **Form:** five real cloths (P01, P03, P04, P05, P06) with marked places. At each place the reader asks one question (is this pale line cloth, or an earlier blue? does the blue cross the red?) and the steps drop into a list. The list is then played on the working cloth of Fig. 12, and its result stands beside the photograph.
- **Reader:** chooses a cloth, answers three to five questions.
- **360:** photograph, one question at a time, list below. **1440:** photograph left, list middle, working cloth right. **Paper:** one cloth fully read.
- **Research:** Held: the rules of Fig. 12, `47a437ea` `070d126d` `9fe651b2`. Gap G22. **The maker, Giriraj Prasad Chhipa, should confirm each reading**; until then a reading is headed "our reading, from the rules". Also gap G73 (washing and care, told in the chapter's text).
- **If the research fails:** two cloths, those whose colours need only rules already held.
- **Why this form:** it turns the page's argument into a skill the reader takes to a shop or a museum.

### Fig. 75. The purple ground

`fig-purple`

- **Shows:** a nineteenth-century skirt cloth at Penn carries every technique, and a question its own record asks.
- **Form:** the record as a labelled card: printed, mud resist, resist dyed, mordant dyed. Then the record's two explanations for the pinkish resist areas, as two small orders of work.
- **Reader:** plays either order.
- **360:** card, then orders. **1440:** card with both. **Paper:** both.
- **Research:** Held `3af57cdf`. Gaps G22, G45.
- **If the research fails:** stands as a card. Without permission for P16, no photograph, only the link.
- **Why this form:** a museum's doubt is the best invitation to read a cloth.

### Fig. 76. A printer speaks

`fig-maker-speaks`

- **Shows:** Sanjay Chhipa's twelve-minute interview, in Hindi and English.
- **Form:** a transcript with the recording, sorted by subject: family, learning, pay, trends, buyers, school.
- **Reader:** plays a line, switches language, picks a subject.
- **360:** one line a card. **1440:** both languages side by side. **Paper:** the quoted lines.
- **Research:** Gap G65. Only the 41 lines marked quotable. The Hindi is the source; the English is marked as a machine's until checked.
- **If the research fails:** stands: the recording is on the site.
- **Why this form:** the voice, not a summary of it.

### Fig. 77. Words of the work

`fig-words`

- **Shows:** each local word, what it means and who prints it so.
- **Form:** a searchable list; each word links to its figure.
- **Reader:** searches, filters by step.
- **360 / 1440:** list, two columns wide. **Paper:** full list.
- **Research:** Held `3d938ca8` `f36c796c` `993efed1` `9f2bc879` `ddf6d3f0`. Gap G69.
- **If the research fails:** Latin letters only.
- **Why this form:** a list is right for a list.

### Fig. 78. Which came first?

`fig-ask`

- **Shows:** whether the reader can now order the steps.
- **Form:** eight questions, each a pair of steps to put in order, each answered by a tiny working cloth.
- **Reader:** orders pairs.
- **360 / 1440:** one question a card. **Paper:** questions, answers at the foot.
- **Research:** Held: the rules of Fig. 12.
- **If the research fails:** stands.
- **Why this form:** the test is the subject.

---

## 18. Sources

`#sources`. **Asks:** who says so, and where do they disagree? **Pairs with** Agra's and Bamboo's differ.

### Fig. 79. Where the sources differ

`fig-differ`

- **Shows:** each disagreement with both sides. Known now: direction and distance of Bagru; age; the name; origin of dabu; dabu only with blue against a red dabu cloth in the workshop's set; vat 15 ft against 10 to 12 ft and 2 m; days in the iron pot; purpose of sawdust; recipes; the low table's printed height; river perennial against dry; used water recycled, underground or polluting; counts of units and households; share of natural dyes; which town a survey counts.
- **Form:** a table of cards with a filter by chapter.
- **Reader:** filters.
- **360:** cards. **1440:** two columns. **Paper:** all.
- **Research:** Held `650a1d0e` `7ba30fd1` `9fe651b2` `463940ee` `771d90d6` `548d7321` `728c9180` `f365de20` `282436be` `da503561`. Gaps as they publish.
- **If the research fails:** stands with at least ten rows.
- **Why this form:** as on every page of the set.

### Fig. 80. Every picture, and whose it is

`fig-pictures`

- **Shows:** author, licence and source of each picture, and which are not Bagru.
- **Form:** thumbnails with credits.
- **Reader:** opens a picture's own page.
- **360:** two a row. **1440:** six. **Paper:** credits only.
- **Research:** `pictures.md`.
- **If the research fails:** stands.
- **Why this form:** credit in one place.

---

## Where each central fact is told

| Fact | Home | Elsewhere only a phrase and a link |
|---|---|---|
| Black at once on harda (`b705626e`) | `fig-iron-harda` | two-cloths, rekh-guide, working-cloth, arrivals |
| Red on alum, black on iron (`eccaa4c2`) | `fig-copper-pot` | two-cloths, metal-mix, working-cloth |
| Blue comes in the air (`03e5459b`) | `fig-vat` | arrivals, working-cloth |
| Mud only with indigo (`9fe651b2`) | `fig-three-muds` | working-cloth, differ, keep-out |
| Cracks draw lines (`070d126d`) | `fig-crackle` | read-back, same-science |
| Mud again keeps the first blue (`47a437ea`) | `fig-second-mud` | working-cloth, read-back |
| Cream ground (`83031700`) | `fig-cream-or-white` | leaf-canopy, ground-words, neighbour |
| Harda's tint (`0451cf5c`) | `fig-harda-tint` | wrong-colours, cream-or-white |
| The Registry's order (`284cbae1`) | `fig-three-orders` | working-cloth, wet-steps |
| Three muds (`2e92fe19`) | `fig-three-muds` | mud-pot |
| What lime, clay and gum do (`cb2fdc78`) | `fig-take-one-out` | one-mistake |
| Yellow fades, alum fixes (`5cd2db8f`) | `fig-two-greens` | one-mistake |
| Prints told a community (`85bb2eaf`) | `fig-who-wears` | history |
| River dry (`728c9180`) | `fig-dry-river` | island |
| No mud in the rains (`c01b8191`) | `fig-mud-year` | one-mistake |
| No authentic record of age (`4b2f8e91`) | `fig-ages-told` | what-survives |
| Women and mud (`4473f752`) | `fig-men-women` | hands-off |
| Survey of 80 workers (G53, G54) | `fig-eighty-lungs`, `fig-back` | reach, grip-eyes |
| Natural dye share (`afc0559a`, G61) | `fig-dye-shares` | differ |
| 16 of 17 do not use the name (`11379a46`) | `fig-gi-unused` | none |

## The targets

Cited sentences, works and figures by chapter, at or above the counterpart in Agra or Bamboo, or with the reason. On Agra's page a fact carries about 1.33 cited sentences.

| # | Chapter | Sentences | Works | Figures | Counterpart (sentences/works/figures) | Note |
|---|---|---|---|---|---|---|
| 1 | The answer | 8 | 10 | 1 | Agra 5/10/1 | |
| 2 | The cloth | 36 | 16 | 5 | Agra work 32/16/6 | |
| 3 | On the table | 34 | 15 | 5 | Bamboo harvest 33/17/3 | |
| 4 | The order | 52 | 14 | 6 | Agra making and cut 39/21/12 | the signature stands for several figures |
| 5 | The mud | 68 | 19 | 8 | Bamboo making 65/14/7; Agra stones 57/18/6 | |
| 6 | Pot, vat and air | 62 | 24 | 6 | Agra Makrana 60/15/5; below Sanganeri's chemistry 105/41/13, which is linked and not repeated | |
| 7 | The ground left alone | 24 | 12 | 4 | Bamboo age 23/12/4 | |
| 8 | Bagru | 57 | 20 | 5 | Bamboo barak 56/20/6 | |
| 9 | Water | 64 | 27 | 5 | Bamboo land 61/27/7. Below Agra air 104/14/5, which had pollution series | |
| 10 | Sun and rain | 20 | 10 | 3 | Bamboo form 19/9/4 | |
| 11 | How old? | 80 | 28 | 5 | Agra history 79/26/6 | |
| 12 | The printers | 52 | 20 | 6 | Bamboo people 50/18/5 | |
| 13 | The body | 28 | 9 | 4 | Bidriware's body 24/10/2 | one main survey; a named shortfall in works |
| 14 | Who pays | 50 | 20 | 5 | Bamboo market 49/20/5 | |
| 15 | Change one thing | 16 | 17 | 1 | Bamboo what-if 14/17/1 | |
| 16 | Kin | 35 | 31 | 4 | Bamboo kin 34/31/3 | |
| 17 | Read a cloth | 82 | 25 | 5 | Bamboo reading 79/25/4. Below Agra 194/30/3, of which 112 are translations | |
| 18 | Sources | 43 | 44 | 2 | Bamboo differ 42/44/1; Agra 35/44/1 | |
| | **The page** | **811** | **at least 135 different works** | **80** | Agra 771/116/65; Bamboo 669/133/71; Ajrakh about 71 figures and 68 sources | |

811 sentences need about 610 facts. Bagru holds 145 of its own from 12 works, and quoted family facts serve a few chapters. The lanes must add about **430 facts and 130 works**: A 140 and 42, B 140 and 46, C 150 and 42.

## The labelled photographs

| Figure | Picture | Labels |
|---|---|---|
| `fig-leaf-canopy` | P01 | outline, filling, ground, a meeting of black and red |
| `fig-old-sari` | P02 | field, border, end, one join between strikes |
| `fig-crackle`, `fig-no-fine-line` | P04 | six veins; one edge |
| `fig-block` | P08 | cut face, carved ground, handle side |
| `fig-clay-from`, `fig-mud-pot` | P09 | clay |
| `fig-red-pot`, `fig-field-hands` | P10, P11, P13 | gum, clay, vessels |
| `fig-two-greens` | P06 | green, crackled ground |
| `fig-read-back` | P01, P03, P04, P05, P06 | three to five marked places each |
| `fig-ground-measured` | P01 to P06, P02 | the bare area used |
| `fig-same-science` | P28, P29 | the crack; the ink line |

## Ajrakh and the best pages, by role

- **The bath and the vat** (Ajrakh): the molecules stay there and at Sanganeri. This page goes to the pot, the depth and the feeding.
- **Agra's acid test** (the reader does the experiment): `fig-working-cloth`.
- **Agra's dispute inside one record**: `fig-purple`, where the museum itself doubts.
- **Bamboo's cut the reader makes**: `fig-crackle`.
- **Bidriware's vanish, then develop**: answered by `fig-two-cloths`, where nothing vanishes but every colour is wrong.

## New ideas no earlier page had

1. **A cloth with a memory** (`fig-working-cloth`): each cell keeps its history; the reader moves a step in the diary and the cloth is worked again.
2. **Reading a finished cloth backwards** (`fig-read-back`): from a real photograph to its order of work, then replayed.
3. **Two views of one moment** (`fig-two-cloths`, `fig-working-cloth`): what the printer sees beside what will be.
4. **A figure that says "no source tells us"** when a reader leaves the cited path.
5. **A resist as a budget of dips** (`fig-three-muds`).
6. **Saving a colour instead of making one** (`fig-second-mud`).
7. **Hunting evidence on a photograph** (`fig-crackle`).
8. **Testing a famous difference on photographs** (`fig-ground-measured`).
9. **Four pins for one town** (`fig-four-answers`).
10. **A chapter on the printer's body** with lungs, hands and eyes measured in the place itself.

## Figures by kind of form

| Kind | Figures |
|---|---|
| Simulation by rule | working-cloth, one-mistake, read-back, ask, three-muds, second-mud |
| Labelled photograph | leaf-canopy, old-sari, block, crackle, no-fine-line, field-hands, ground-words, same-science |
| Section | red-pot, take-one-out, harda-flat, iron-harda, copper-pot, vat, reach, keep-out, under-bagru |
| To scale | round-skirt, mud-pot, vat, well-falls, reach |
| Map or plan | four-answers, island, two-families, clay-from, dabu-roads, mud-kin, men-women |
| Time | arrivals, hari-sarana, horseshoes, overnight, mud-year, drying, ages-told, what-survives |
| Counted people or things | how-many, eighty-lungs, grip-eyes, dye-shares, gi-unused, seventeen, five-in-hundred |
| Voice and text | maker-speaks, one-month, words, dry-river, differ |

## The wow list

1. `fig-working-cloth`: the reader's own cloth, wrong colours and all.
2. `fig-read-back`: a real cloth gives up its order.
3. `fig-two-cloths`: the first screen; one drag.
4. `fig-crackle`: the vein that opens.
5. `fig-vat`: a true-scale fall of fifteen feet.

## Strong first, thin first to go

Built first: 12, 74, 1, 18, 22, 24, 32, 29, 36, 49, 60, 76. First to go if thin: 56, 33, 40, 27, 63, 48, 45, 53, 34. With all nine gone, 71 remain, as many as Ajrakh. Do not split a figure to keep the count.

## Shortfalls foreseen

- **The cause of the cream ground** (G01). If no source gives it, chapter 7 says so.
- **Two effluent studies would not open** (G35), and the 2026 report on water in block printing was found only as a listing (G37).
- **Measured mud** (G12, G17): no laboratory study of Bagru's paste was found.
- **Old pictures:** one open old cloth (P02). Penn's needs permission.
- **The five strongest cloths are the workshop's own**, in a public repository with no licence file. The owner must clear them.
- **Health** rests mainly on one survey of 2010.

## Build notes

- `fig-working-cloth`, `fig-one-mistake`, `fig-read-back` and `fig-ask` share **one engine**, written once by the lead before the chapter lanes start: `state + step = state`, a rule table as JSON with fact ids (D5), and a pure function from a cell to its two colours. Test it in Node: the Registry's order gives the expected cloth; a step without a rule changes nothing; no colour comes from outside the tokens.
- Canvas for the cloth, DOM for tools and diary. The canvas has a text state after every step. 96 × 96 cells redraw well within a frame on a small phone; no three.js is needed for it.
- Three.js is not used on this page unless `fig-iron-harda` needs it; an SVG will do.
- Crack lines are drawn from a fixed seed so that paper, dark mode and tests show the same cloth.
- In dark mode the cloth keeps its light card. Cream on a pale page needs its rim.
- Any figure that uses photograph pixels (`fig-ground-measured`, `fig-no-fine-line`) computes them once offline and stores the values with the crop used.
- Hindi lines need `lang="hi"` and the site's own Devanagari face.
