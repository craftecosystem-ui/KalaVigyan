# Bagru Hand Block Print (Bagru, Rajasthan): state

**Phase:** RESEARCH (all three lanes drafted; nothing sent or published), and BUILD: every chapter stands on published facts and deepens as more publish. **Branch:** `craft/Bagru-Hand-Block-Print`, claimed 2026-12-30 at 14:20 IST. Taken over by the laptop the same day, about 16:15 IST, after a power cut at the machine that began it (issue 20).

## Blocked on a signed-in connection

New facts enter only through KalaVigyan's own server (`propose_facts`). The laptop's session has no signed-in connection to it: `get_page` answers without one, but `read_source`, `search_sources` and `propose_facts` answer 401. So the lanes' facts are written here as batches in the exact form `propose_facts` takes (`proposals-a.json`, `proposals-b.json`, `proposals-c.json`), each quote checked by script against the text fetched from its source. **A drafted fact is not a published one**: KalaVigyan's gates have not seen them. A gap closes only when its fact publishes.

**Next, by a session with the kalavigyan tools signed in:** follow `sending-order.md`: 356 mended facts in 19 files under `to-send/`. Then the settle pass, then `stitch.mjs --fetch`.

## Counts

| | Drafted | Sent | Published |
|---|---|---|---|
| Lane A, closed as drafted | 93 from 23 works (`proposals-a.json`, log in `research-a.md`; the target was 140 from 42, and the log says what was searched and not found) | 0 | 0 |
| Lane B, drafted and read a second time | 102 ready from 34 web addresses (`proposals-b.json`, log in `notes-b.md`); 5 set apart in `held-back-b.json`, 5 dropped as repeats | 0 | 0 |
| Lane C, drafted and read a second time | 176 ready from 32 addresses (`proposals-c.json`, log in `notes-c.md`; 19 statements put right in the second reading); 7 more set apart in `held-back-c.json`, not to be sent | 0 | 0 |

Lane A stays with the laptop's first helper, with the shell and this file. Lanes B and C went to two other helpers on 30 December, on the branches `craft-lane/bgr-research-b` and `craft-lane/bgr-research-c`; they are merged here when the lead says so. Both were merged on 30 December.

## Decisions of the lead (30 December)

- The four facts on working children and the three known only from rebuilt abstracts stay out of what is sent and off the page (`held-back-c.json`).
- `fig-how-many` sets the differing counts of printers side by side, each with what it counts (households, families, workshops, workers) and who counted. Never a falling line.
- Several works come from one team or one house (seven addresses are Studio Bagru's own). The page names the speaker each time.
- The Kathju and Kashyap shares for Bagru rest on 17 people: never without that number.

## The chapters: what stands, and what waits

All 18 chapters are on the page, on published facts only. Drafted facts do not count until KalaVigyan publishes them. A chapter is "looked at" when a person or agent has seen the runner's pictures of it, not when the gates pass.

| Chapter | Stands now | Waits |
|---|---|---|
| answer | whole | nothing (G03 stays unknown) |
| cloth | old-sari, motifs, round-skirt (an old skirt beside it), who-wears | leaf-canopy (leave for P01); the museum's own record of the sari (B: G46); who-wears deepens with G47, motifs with G68 |
| table | wrong-colours, red-pot, horseshoes, rekh-guide, block | A's drafts on the strike, blocks and days in the pot |
| order | all six | hands-off and three-orders deepen with C (G59, G55) |
| mud | all eight, and mud-cloth (printed cloth at Kaladera) | A's drafts deepen three-muds, three-dusts, second-mud, no-fine-line |
| colour | iron-harda, copper-pot, red-lake, vat, feed-the-vat, two-greens, dye-plants | metal-mix (A: G11) |
| ground | cream-or-white told without a cause, sunlight, ground-words | the cause (A: G01), harda-tint (A: G02), ground-measured (five cloths a town, by permission) |
| place | four-answers, island, two-families, clay-from | under-bagru (B: G31, G33) |
| water | wet-steps, dry-river, after-the-wash | well-falls (B: G33), effluent (B: G35) |
| year | mud-year (the site's own rain data), drying | sky-budget (B: G40) |
| history | ages-told, dabu-roads, dye-change, market-turns | what-survives (B: G43, G44, G46) |
| people | men-women, round-the-chhipa, how-many, makers; the name is in the lede | one-month and the field's own makers (C: G65); counts by household and worker (C) |
| body | reach, postures | the three figures of findings (C: G53, G54, G56) |
| market | dye-shares, gi-unused, seventeen, pressed-lifted | metre (C: G60), five-in-hundred (C: G65, G74) |
| what-if | whole | G04 and G08 stay unknown |
| kin | neighbour, mud-kin, same-science | keep-out (no published fact for knots and clamps); mud-kin deepens with B (G51) |
| reading | read-back on three drawn cloths, read-real on one photographed cloth, purple as a card, ask, words | read-back on real cloths (leave from the makers), maker-speaks (C: G65), purple's two orders (A: G22; B: G45) |
| sources | differ, twelve questions | fig-pictures: the credit list stands in its place |

## Done

- Stitch with `--with Dabu-Hand-Block-Printing --with Sanganeri-Hand-Block-Printing`: the page cites facts those two crafts hold.
- `engine/cloth.js` draws the cloth by region in SVG, not on the storyboard's 96 by 96 canvas: sharper at every size, and complete without script. `fig-three-orders` is told as "the list is a straight line; the work goes round", since only one full order is a held fact.
- Rain and warmth in `fig-mud-year` are the site's own district data for Jaipur (`/api/map/districts/102`, CHIRPS 3.0 and CHELSA 2.1), credited in `chapters/data-credits.html`. The choice of June to September is ours and the caption says so.
- The journal puts Isarda four miles from Jaipur; Wikidata's Isarda is some 85 km off. The page says we do not know which place is meant.
- The ten workshop cloths (P01 and others), the Penn cloth (P16) and four Google Arts pictures are used by permission, confirmed by the site's owner in chat on 30 December 2026: see `pictures.md`.
- The empty frame, the stitch and the chapter contract are on this branch (merged from `craft-lane/bgr-shell`). Storyboard: 18 chapters, 80 figures. Research gaps: 76.

### Looked at, in the runner's pictures

| Run | Commit | Hard gates | Seen |
|---|---|---|---|
| 52737894001 | 691169ab | passed | answer, order |
| 52738594914 | 2f42396e | passed | answer, order, mud; repairs made |
| 52739995461 | f117ebb5 | passed | table, mud repaired, colour; repairs made |
| 52740969610 | 98620480 | passed | place, water, year, history, people, market, what-if; repairs made |
| 52742137505 | 1d1c5d73 | passed | cloth, ground, body, kin, reading, differ, and water and people after repairs; repairs made |
| 52742888414 | 82b05cab | passed | table, colour, ground, what-if, reading, market (first part) and differ after repairs |
| 52743510132 | 99c3c65c | passed | at 360: kin, ground, reading and differ in light; answer, order, mud, place, market, table in dark. |
| 52744517338 | 23d8ea97 | passed | cloth (foot), body and kin at 360 light, after their last changes. |
| 52748515221 | 653f08d1 | passed | after the comparison: cloth, table, order, mud, colour, ground, water, history, people, body, kin, reading at 1440; cloth, colour, body in dark and water, people in light at 360; repairs made |
| 52749389069 | 7f93a40a | passed | the repairs at 1440 (table, order, mud, colour, history, people); history in dark, and table, ground and mud in light at 360. Also cloth to ground, history, people, body and kin in dark at 360 |
| 52750771258 | eb1419bd | passed | fig-sunlight recoloured, two source lists trimmed |
| 52751420765 | 7ffcf049 | passed | fig-pressed-lifted and one note on royal houses added; market at 1440, and in dark at 360. The page before the pictures used by permission |
| 52756896488 | aec78565 | passed | every chapter at 1440 light, and at 360 light and dark; the picture from above was too large and stands at half width since |
| 52761285709 | ffcc7160 | not a gate run (its widths were changed) | chapters 1 to 17 at **1920 light and 1440 dark**, on small sheets, by a temporary branch with other widths in the runner, deleted after the look. No broken layout seen. **1920 dark was not rendered**, nor the last chapter looked at in these two |
| 52763984044 | d221b7ab | passed | after the wording was held to its sources: opening, table, ground and year at 1440 light. **The page as it stands** |

Every chapter was seen at 1440 wide in light and at 360 wide in light or dark. Long chapters come from the runner in two sheets (`-2`): open both. Advisory notes: no blank column is left. Dark strokes and fills still listed are the drawn cloth's own colours, on a light ground or inside a light rim, and most are alike in light and dark. The runner now counts 24 strokes and 15 fills (20 and 13 before), since the new drawings lie on light sheets too and its check measures against the dark page. Each chapter with one was opened in dark at 360: nothing drawn was lost to sight.

**The facts read against their quotes (30 December, evening).** The reading that mended the waiting facts was then turned on the page: every cited sentence was set beside its published facts by script, and those with words the facts lack were read. Fifteen places were put right. Three said more than their source: the units' waste water ("primarily treated", not "each unit"), the same in the last chapter, and what two sources name in the mud. The others had lost their source's "usually", "generally", "mostly" or "about", or used a stronger word ("above all"). The figures in `waiting/` follow the mended facts.

### Against the bar (30 December)

| Page | Cited sentences | Works | Figures |
|---|---|---|---|
| Agates of Cambay | 649 | 83 | 68 |
| Mahabalipuram | 652 | 94 | 61 |
| Bidriware | 594 | 107 | 75 |
| Bagru, before | 346 | 29 | 60 |
| Bagru, now | 383 | 43 | 72 |

Chapter by chapter, against the nearest chapter of each page (cited sentences / works / figures):

| Bagru | Agates | Mahabalipuram | Bidriware |
|---|---|---|---|
| answer 9/3/1 | answer 12/7/1 | answer 6/3/1 | answer 6/3/1 |
| cloth 15/5/4 | work 19/10/5 | work 28/12/4 | work 43/31/5 |
| table 24/5/5 | breaking 29/9/5 | steel 30/9/5 | bench 36/14/8 |
| order 36/6/6 | drilling 30/8/6 | making 51/17/6 | inlay 32/15/5 |
| mud 41/13/9 | inside 19/6/3 | grain 20/12/3 | keeping 14/11/3 |
| colour 41/14/7 | fire 48/19/5 | rocks 24/10/4 | black 30/14/4 |
| ground 12/7/3 | akik 31/14/3 | voice 12/8/2 | why 26/7/4 |
| place 21/4/4 | gravel 28/10/3 | land 38/25/4 | bidar 17/9/3 |
| water 16/3/3 | gravel 28/10/3 | salt 35/8/5 | soil 40/20/5 |
| year 7/2/2 | year 28/18/3 | none | none |
| history 23/5/4 | history 76/25/6 | history 49/24/5 | origins 39/22/4 |
| people 12/8/4 | hands 40/9/4 | carvers 40/20/5 | makers 71/28/5 |
| body 7/3/2 | dust 22/11/4 | none | body 18/7/3 |
| market 20/8/4 | market 18/7/4 | market 48/21/4 | market 39/19/5 |
| what-if 8/3/1 | what-if 10/7/1 | what-if 0/3/1 | what-if 2/5/1 |
| kin 18/12/3 | kin 7/9/1 | kin 13/14/2 | kin 20/24/3 |
| reading 35/9/5 | reading 93/21/5 | reading 146/26/2 | reading 52/30/4 |
| differ 25/8/1 | differ 63/26/1 | differ 49/21/1 | differ 21/34/1 |

The page newly cites 38 facts and 12 works. Some of the cited sentences are one word long (the colours of fig-dye-plants, the tiles of fig-wet-steps), so the sentence count flatters the page a little. Market has a new figure as well (fig-pressed-lifted). Year, place, what-if and differ were compared and left as they are: the published facts still unused were read through, and those that touch them repeat what is told or speak of other towns. They wait for the facts in `sending-order.md`.

Pictures went from 10 to 18, and then to 38. In cited sentences and works the page is still well short of the bar, thinnest in body, ground, people and year: that is what the facts waiting to be sent are for (`sending-order.md`).

**Facts told more than once** (54 before, 52 now by the runner's count). All were gone through. Repeats with nothing new were cut or turned into links (fig-read-back, fig-wet-steps, fig-reach, fig-hands-off, fig-three-orders, fig-dye-change, fig-same-science, fig-copper-pot). Of the 52, 22 are a fact in one home and otherwise only in the opening, the answer, what-if, the rules of the working cloth or fig-wrong-colours, which retell on purpose. The other 30 stand in two or more chapters, each for its own question (how long, how wet, how dry, by whom). New figures made some of these.

**Statements against speakers.** Every sentence that names Kaur, or Raj and Choudhuri, was compared by script with the author and page in its fact's citation; the journal, IANS, Mathur, the Mohantys, Kathju and Global InCH were compared by source. Three sentences were given to the wrong speaker and put right (the eleven motifs, geru as iron oxide, "light coloured"). Sources 1 and 6 on the page are one book held as two records, one per craft, so the number alone does not tell Kaur from Raj and Choudhuri: read the citation's page.

**To edit from here:** the committed files in `chapters/` and `engine/` are the source. The small scripts that first wrote them lived on the laptop only and are not needed.

### Figures for the hand (30 December, evening)

| Figure | What the hand does | Where it is made |
| --- | --- | --- |
| `fig-working-cloth` | prints and dyes in any order | `engine/bench.js` |
| `fig-travel` | six stops, or drag and zoom | `fig-travel.js` |
| `fig-mud-year` | one slider: rain, heat, yard, mud block | `fig-mud-year.js` |
| `fig-old-sari`, `fig-lotus-near`, `fig-purple` | goes into a real cloth, four marks each | `engine/zoom.js` |
| `fig-seventeen` | guesses, then the tags sort | `fig-seventeen.js` |
| `fig-molecule` | turns indigo, puts it in the vat | `fig-molecule.js` |
| `fig-wells` | lets three buckets down | `fig-wells.js` |

Each has its own CSS variables at the figure's root (colours, type, press size) and a container rule for a wide window.
Marks lie on the sari only. The lotus cloth and the Penn cloth are shown by permission and nothing is drawn on them (decision 0311).

**Left out, with the reason**

- A raindrop's way from Bagru to the sea: no published fact carries it, and the licence of the route data is not verified.
- White indigo bent out of flat: one source says so, but PubChem's computed shape is flat. The figure says both and draws only the computed shape.
- Who among the seventeen gave which answers: the paper gives totals only, so tags are mixed anew each time.

**A wish to the makers.** One real cloth photographed twice from one place, first with the mud on, then washed off.
With it a reader could wipe the mud away. We have no such pair, and no drawing stands in for it.

## Why this craft

The first in `queue.md` with no page. The queue asks for an idea of its own, since its process is Sanganeri's.

## Held at start

145 published facts of its own from 12 sources; the page's brief also lists the family's, 297 in all. HEALTH is empty and GEOLOGY is thin (2). Seven field photographs (mud, gum, lime, cloth, paste). District on the page: Jaipur (LGD 102).

## The bar

Kutch Ajrakh is the floor. The page must beat Agra Marble Inlay and Bamboo Root Carving, judged by eye, chapter by chapter (lesson 81). The laptop's order also names Agates of Cambay, Mahabalipuram and Bidriware as the bar. Its nearest kin, Sanganeri and Ajrakh, are live: nothing here may read as either told again. People: `people-rule.md`.

## Runs

| Date | Phase | Tokens | Minutes | Notes |
|---|---|---|---|---|
