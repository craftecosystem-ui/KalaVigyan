# Bagru Hand Block Print (Bagru, Rajasthan): state

**Phase:** RESEARCH (all three lanes drafted; nothing sent or published), and BUILD: every chapter stands on published facts and deepens as more publish. **Branch:** `craft/Bagru-Hand-Block-Print`, claimed 2026-12-30 at 14:20 IST. Taken over by the laptop the same day, about 16:15 IST, after a power cut at the machine that began it (issue 20).

## Blocked on a signed-in connection

New facts enter only through KalaVigyan's own server (`propose_facts`). The laptop's session has no signed-in connection to it: `get_page` answers without one, but `read_source`, `search_sources` and `propose_facts` answer 401. So the lanes' facts are written here as batches in the exact form `propose_facts` takes (`proposals-a.json`, `proposals-b.json`, `proposals-c.json`), each quote checked by script against the text fetched from its source. **A drafted fact is not a published one**: KalaVigyan's gates have not seen them. A gap closes only when its fact publishes.

**Next, by a session with the kalavigyan tools signed in:** follow `sending-order.md`: 371 facts in 19 numbered files under `to-send/`. Then the settle pass, then `stitch.mjs --fetch`.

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
| market | dye-shares, gi-unused, seventeen | metre (C: G60), five-in-hundred (C: G65, G74) |
| what-if | whole | G04 and G08 stay unknown |
| kin | neighbour, mud-kin, same-science | keep-out (no published fact for knots and clamps); mud-kin deepens with B (G51) |
| reading | read-back on three drawn cloths, read-real on one photographed cloth, purple as a card, ask, words | read-back on real cloths (leave from the makers), maker-speaks (C: G65), purple's two orders (A: G22; B: G45) |
| sources | differ, twelve questions | fig-pictures: the credit list stands in its place |

## Done

- Stitch with `--with Dabu-Hand-Block-Printing --with Sanganeri-Hand-Block-Printing`: the page cites facts those two crafts hold.
- `engine/cloth.js` draws the cloth by region in SVG, not on the storyboard's 96 by 96 canvas: sharper at every size, and complete without script. `fig-three-orders` is told as "the list is a straight line; the work goes round", since only one full order is a held fact.
- Rain and warmth in `fig-mud-year` are the site's own district data for Jaipur (`/api/map/districts/102`, CHIRPS 3.0 and CHELSA 2.1), credited in `chapters/data-credits.html`. The choice of June to September is ours and the caption says so.
- The journal puts Isarda four miles from Jaipur; Wikidata's Isarda is some 85 km off. The page says we do not know which place is meant.
- Pictures needing leave before use: the ten workshop cloths (P01 and others) and the Penn cloth (P16).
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
| 52749389069 | 7f93a40a | passed | the repairs at 1440 (table, order, mud, colour, history, people); history in dark, and table, ground and mud in light at 360. **This is the page as it stands** |

Every chapter was seen at 1440 wide in light and at 360 wide in light or dark. Long chapters come from the runner in two sheets (`-2`): open both. Advisory notes: no blank column is left. Dark strokes and fills still listed are the drawn cloth's own colours, on a light ground or inside a light rim, and most are alike in light and dark; the ones that did sink into the dark page are mended (fig-round-skirt now lies on a light sheet).

### Against the bar (30 December)

| Page | Cited sentences | Works | Figures |
|---|---|---|---|
| Agates of Cambay | 649 | 83 | 68 |
| Mahabalipuram | 652 | 94 | 61 |
| Bidriware | 594 | 107 | 75 |
| Bagru, before | 346 | 29 | 60 |
| Bagru, now | 367 | 41 | 67 |

Pictures went from 10 to 18. In cited sentences and works the page is still well short of the bar, thinnest in body, ground, people and year: that is what the 371 facts waiting to be sent are for (`sending-order.md`).

**Facts told more than once** (54 before, 52 now by the runner's count). All were gone through. Repeats with nothing new were cut or turned into links (fig-read-back, fig-wet-steps, fig-reach, fig-hands-off, fig-three-orders, fig-dye-change, fig-same-science, fig-copper-pot). Of the 52, 22 are a fact in one home and otherwise only in the opening, the answer, what-if, the rules of the working cloth or fig-wrong-colours, which retell on purpose. The other 30 stand in two or more chapters, each for its own question (how long, how wet, how dry, by whom). New figures made some of these.

**Statements against speakers.** Every sentence that names Kaur, or Raj and Choudhuri, was compared by script with the author and page in its fact's citation; the journal, IANS, Mathur, the Mohantys, Kathju and Global InCH were compared by source. Three sentences were given to the wrong speaker and put right (the eleven motifs, geru as iron oxide, "light coloured"). Sources 1 and 6 on the page are one book held as two records, one per craft, so the number alone does not tell Kaur from Raj and Choudhuri: read the citation's page.

**To edit from here:** the committed files in `chapters/` and `engine/` are the source. The small scripts that first wrote them lived on the laptop only and are not needed.

## Why this craft

The first in `queue.md` with no page. The queue asks for an idea of its own, since its process is Sanganeri's.

## Held at start

145 published facts of its own from 12 sources; the page's brief also lists the family's, 297 in all. HEALTH is empty and GEOLOGY is thin (2). Seven field photographs (mud, gum, lime, cloth, paste). District on the page: Jaipur (LGD 102).

## The bar

Kutch Ajrakh is the floor. The page must beat Agra Marble Inlay and Bamboo Root Carving, judged by eye, chapter by chapter (lesson 81). The laptop's order also names Agates of Cambay, Mahabalipuram and Bidriware as the bar. Its nearest kin, Sanganeri and Ajrakh, are live: nothing here may read as either told again. People: `people-rule.md`.

## Runs

| Date | Phase | Tokens | Minutes | Notes |
|---|---|---|---|---|
