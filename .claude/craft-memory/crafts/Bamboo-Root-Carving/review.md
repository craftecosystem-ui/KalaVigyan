# Review, round 5

Render: 47630448629, page 688657ec.

## Method

Round 4 passed the page with 17 minor defects. The lead has since changed text and sources only, to answer four of them (D1, D12, D16 and D17). This round judges the page as it now stands.

- **What changed.** I set every screenshot of this render beside round 4's render (47623374965), chapter by chapter, at 1440 light, 360 light and 360 dark, and diffed them.
  - At 1440, twelve chapter sections are unchanged: no pixel differs by more than 45 levels of 255. They are the opening, chapters 1, 3 to 8, 11, 13, 15 and 16.
  - At 360, those chapters differ only by the anti-aliasing of text: no 6 × 6 px block differs by more than 40 levels.
  - The content changed in six places, and I read each at all three variants:
    - Fig. 2's note and its "Who asks for what" column (chapter 2);
    - Fig. 38's "Barak, tested" (chapter 9);
    - Fig. 46's "Under the clump" (chapter 10);
    - Fig. 54's "Orders" (chapter 12);
    - the card "What nobody has measured" (chapter 14);
    - source 47 (chapter 17).
- **Every chapter.** I also looked at every chapter whole: in overview sheets at 1440 light and 360 dark, and in full-size tiles where the brief asks for the closest look (chapters 2, 3, 5, 9, 10 and 12, the card, and the source list). I also read the chapters whose sentences the changes touch: 4, 6, 13 and 15.
- **Blanks.** I ran `blankscan.py` at 200 px, and a scan for empty rectangles of 300 × 250 px or more, on this page and on Udayagiri's render of the same run.
- **Round 4's defects.** Each was checked at the position round 4 gave, shifted where the page moved.
- **Positions.** Each is given as file and y in pixels, at 1440 unless marked 360.

The standard is the one rounds 1 to 4 used. A chapter passes only if a reader would learn as much, as clearly, and be as moved to look and work the figures as in its Ajrakh counterpart and its Udayagiri counterpart.

**In short.** The lead's four fixes are made, and three of them are whole.
- The three facts told twice now have one home each.
- Fig. 2's note no longer claims one height.
- Source 47 names its authors, journal and year.
- Three rows of the card now name the gap and link to the figure that holds what is known.

The fixes brought one small regression: Fig. 2's "Who asks for what" column now holds one sentence, and a blank about 450 × 290 px opens beside the longer column.

This round also found three things round 4 missed, all present then:
- a second fact told twice, the winter dormancy, in Fig. 22 and Fig. 36;
- the card's "Roots elsewhere" row, which repeats chapter 15's opening sentence word for word;
- the card's "The carvers" row, which repeats part of a Fig. 62 row.

The thirteen round-4 defects the lead did not touch are unchanged, and are carried below. None of the seventeen defects of this round hides a chapter's point.

## Chapters

### 01 Opening (masthead) — PASS
Against Ajrakh's masthead and short answer, and Udayagiri's opening. Unchanged since round 4.
- No defects.
- Better:
  - Shri Kartik Shil's elder is the craft's own piece, photographed by the Centre, against Ajrakh's Commons cloth.
  - The short answer leads with the mechanism and ends on the rubber.
  - The grade line reads 116 sources (A 39, B 59, C 18), with the 17 kin sources counted apart.

### 02 Chapter 1, A head carved from the base of a bamboo, its roots left on as hair — PASS
Against Ajrakh's Fig. 1 (the vat dip in four states) and Udayagiri's Fig. 1 (44 bridges coloured by computed strength). Unchanged since round 4.
- No defects.
- Better:
  - Fig. 1 answers at rest.
  - The reader turns the dug root onto the head and has two lenses on the bundles.
  - It says in its note that no cited source gives the orientation.

### 03 Chapter 2, Gods, an elder and two masks, and what each keeps of its plant — PASS
Against Ajrakh's cloth chapter and Udayagiri's work chapter.

The research is about 28 cited sentences, against Udayagiri's 25. The customer's own orders have moved to Fig. 54.

- Round 4's D1 is fixed. Fig. 2's note now reads "every tracing at about one height, not to one scale".
  - Measured at native pixels, the six faces and bodies stand 146 to 149 px.
  - The four drawn with a crown, halo, hood or headdress stand 164 to 167 px.
  - Their bases are level (03-work.png y 755–922). "About one height" is a fair description.
- **D15 (new).** Moving the orders sentence out of Fig. 2 has left the "Who asks for what" column with one sentence, while "What the work is" beside it has three.
  - The right column is empty for about 450 × 290 px (03-work.png x 910–1360, y 1100–1390); `blankscan.py` gives 274 px.
  - "After making pieces a customer asked for, … he made 15 to 20 of those again" is itself about who asks. Moving it to the right column would answer this.
  - This is minor. At 360 the columns stack and nothing is empty.
- Better: Figs. 3, 4 and 6 read each piece's root, node and crown off the Centre's photographs, number by number. The halos and fringes read in dark.

### 04 Chapter 3, Barak, the thick-walled bamboo — PASS
Against Ajrakh's material cards and Udayagiri's five woods. Unchanged since round 4.

This remains the page's richest material chapter, at about 50 cited sentences. Fig. 10's "Roots that crowd a field" is now the one home of "Crops can be grown between barak clumps only in their first three or four years" (04-barak.png y ≈ 5060–5130).
- **D1.** Round 4's D2, not fixed. Fig. 12 leaves a gap of about 330 × 290 px between the rail's labels and the clump drawing (04-barak-2.png x 650–980, y 1220–1510). This is minor.
- Better: barak's rings are drawn at true size, Gamble's plate carries seven names, and the trench wall counts roots by depth.

### 05 Chapter 4, Inside a grass: why a carved face is freckled — PASS
Against Ajrakh (no counterpart) and Udayagiri's cells chapter. Unchanged since round 4.
- **D2.** Round 4's D3, not fixed. Two half-panel blanks, minor (Udayagiri's cells chapter has one of 287 px):
  - Fig. 15, under the PROSEA readings (05-inside.png x 340–850, y 3830–4120);
  - Fig. 16, under the culm drawing (y 5400–5650).
- Better: Fig. 13, the cut turned over the Centre's Shiva, is still the page's best figure.

### 06 Chapter 5, Old enough to carve: three years, judged by eye, hand and chisel — PASS
Against Ajrakh (no counterpart) and Udayagiri's water and woods chapters. Unchanged since round 4.

Fig. 21 is now the one home of barak's 3.4 per cent cold-water-soluble and 7.0 per cent hot-water-soluble matter (06-age.png y ≈ 2900–2960).
- **D3.** Round 4's D4, not fixed. Fig. 19's panel ends about 280 px before Fig. 18's notes, so the right column is empty there (06-age.png x 900–1360, y 1230–1500). This is minor.
- Better: one litre of culm is weighed at each of five ages, read from 420 g, with its water, solubles and ash beneath.

### 07 Chapter 6, Not in Boishakh and Joistho: when a root is dug, and how long it keeps — PASS
Against Ajrakh (no counterpart) and Udayagiri's water chapter. Unchanged since round 4.
- **D4.** Round 4's D5, not fixed. The month spans are still "read from the Bengali calendar's month table on Wikipedia, 5 December 2026" (07-harvest.png y ≈ 2395–2505). The note says plainly that no printed almanac was found. This is minor.
- **D5.** Round 4's D6, not fixed. Two blanks, minor:
  - beside Fig. 23's "What a clump gives back" (07-harvest.png x 950–1360, y 3320–3600);
  - below Fig. 24's log-ruler buttons (x 340–780, y 4450–4770).
- **D16 (new; present in round 4 too).** A fact told twice:
  - Fig. 22 says "Winter is the bamboo plant's dormancy: its starch and the chance of borer attack are lower, and its culms hold less water and hold it steadier, so they split and crack less later" (07-harvest.png x 355–830, y ≈ 2055–2130).
  - Fig. 36's "What the band lets in" says the same, from the same manual (source 1) (10-keeping.png x 888–1340, y ≈ 1350–1445).
  - Keep it in Fig. 22, where the year is, and link from Fig. 36. This is minor.
- Better: the year is drawn in the craft's own months, and the unmeasured month is said.

### 08 Chapter 7, The root decides the face before a chisel touches it — PASS
Against Ajrakh (none) and Udayagiri (none). Unchanged since round 4.
- No defects.
- Better: the chapter on seeing is still new. The reader places a face on a raw root (Fig. 25) and turns a piece to find its second face (Fig. 27).

### 09 Chapter 8, Plain, rock and khail: a head cut from a root, step by step — PASS
Against Ajrakh's stage player and Udayagiri's making chapter. Unchanged since round 4.
- **D6.** Round 4's D7, not fixed. In Fig. 29's "Steps 10 and 11" box, the left side is empty for about 310 px below the glue drawing (09-making.png x 340–760, y 3460–3770). This is minor.
- Better:
  - The carvers' kit is labelled in their own handwriting and legible at both widths.
  - The chapter draws the why of each finish in the material.
  - Fig. 33 gives a chisel's thirty years.

### 10 Chapter 9, Keeping a grass: against cracks, rot and the borer — PASS
Against Ajrakh's four reaction players and Udayagiri's grain and surface chapters.

Round 4's D17 is fixed here: Fig. 38's "Barak, tested" now holds only the borer test (10-keeping.png y ≈ 3690–3830):
- fewer borers from barak, a mean of 32.5 a batch, against 43.0 to 45.5;
- the top of the culm most open to attack.

The soluble matter is told once, in Fig. 21. The box ends level with its panel at both widths, and reads in dark (360 dark 10-keeping-2.png y 300–475). The chapter carries about 41 cited sentences.
- Defects: only the winter dormancy that Fig. 36 retells from Fig. 22 (see D16).
- Better:
  - barak's root water (45.60 per cent) sits inside the band where fungi grow fastest;
  - the carvers' habits run on their own rail;
  - the four surfaces are drawn as states, not steps.

### 11 Chapter 10, Barak's Tripura: bamboo country, and the rubber spreading in it — PASS
Against Ajrakh's Why Kachchh and Udayagiri's forest and place chapters.

Round 4's D17 is fixed here. Fig. 46's "Under the clump" now holds only the manual's below-ground weight, as much below as above and up to 100 tonnes a hectare (11-land.png y ≈ 5590–5720). The crops between clumps are told once, in Fig. 10. No blank opened: the box ends level with the rubber rings at 1440, and reads in dark at 360 (360 dark 11-land-2.png y 4450–4640). The chapter carries about 61 cited sentences.
- **D7.** Round 4's D8, not fixed. Fig. 49, muli's flowering, is still a whole figure on another bamboo. Its note says that no source ties it to barak or the carvers (11-land-2.png y ≈ 2690–2730). Cut it to a sentence or two in Fig. 45, or find the tie. This is minor.
- **D8.** Round 4's D9, not fixed. At 360, Fig. 49's rail labels "1959" and "2004-08" still stand 3 px apart and read as one string (360 11-land-3.png x 246–331, y 3400–3420). This is minor.
- Better:
  - 45 years of West Tripura's rain are set inside barak's range;
  - rubber grows from 8 ha to 97,171.93 ha;
  - thirty years of slash and burn are drawn at true area.

### 12 Chapter 11, An old bamboo trade, and a root craft no record dates — PASS
Against Ajrakh's timeline map and Udayagiri's history. Unchanged since round 4.
- **D9.** Round 4's D10, not fixed. The two text columns of honours and bodies end unevenly, so the right is empty for 226 px (12-history.png x 880–1340, y 3468–3694). This is minor.
- Better: the chapter carries about 49 cited sentences against Udayagiri's 40. They take in the honours, the written record from the Imperial Gazetteer, and one carver's rhizome of teachers.

### 13 Chapter 12, One root, one piece, and a name not yet registered — PASS
Against Ajrakh's two bars, GI card and timeline, and Udayagiri's GI life and roads to buyers.

Round 4's D17 is fixed here. Fig. 54's "Orders" is now the one home of the customer's own subjects, and it gives their frequency (13-market.png x 356–842, y ≈ 3350–3465; 360 13-market.png y ≈ 3885–4045). It reads: "Customers sometimes order their own subjects, such as a minister's portrait, a girl holding a pot, a rhinoceros or a girl with a stone, a carver says, but such orders are rare: one comes once in two, three or four years, or maybe a year."
- The rail's station "customers' own subjects, to order: rare" agrees with it.
- At 1440 the longer box fits its column with no new blank. At 360 the chapter grows by 26 px and reads in dark.
- The chapter carries about 50 cited sentences.
- No defects.
- Better:
  - Twenty roads lead from the bench, at their distances, with no share claimed.
  - The vice, drill and electric carver are asked for, and the CNC machine is refused.
  - GI 1197 is followed from filing to examination and reply.

### 14 Chapter 13, The carvers: a road to the bench, in their own words — PASS
Against Ajrakh's dot chart and the Khatris' words, and Udayagiri's three makers. Unchanged since round 4.
- **D10.** Round 4's D11, not fixed. Earnings, pieces a month, household and apprentices are still not told for the root carvers. The only earning in the chapter is a dala maker's, in Fig. 62. This is minor.
- **D17, in part (new; present in round 4 too).** Fig. 62's row on DC Handicrafts' cluster scheme is retold in part by the card in chapter 14 (see D17).
- Better: the carvers' voices can be played, and one carver's road is drawn as a culm of twelve stations.

### 15 Chapter 14, Change one thing about one head, and see what goes wrong — PASS
Against Ajrakh's lab (three toggles) and Udayagiri's one spoon with six changes.

Fig. 63 is unchanged. Its 23 choices in six rows combine on one head, and each of 22 cards names what goes wrong with its link. This is broader than both counterparts.

Round 4's D12 is fixed for the three rows it named. Each now names the gap and links to the figure that holds what is known, rather than retelling it (15-what-if-2.png y ≈ 318–572; 360 15-what-if-3.png):
- **Barak's Tripura:** "No count of barak's clumps or groves in Tripura is held; what the sources give is in Fig. 45."
- **History:** "No record dates the first root carved in Tripura; the record held is set out in Fig. 50, and whether the craft is old or new is weighed on the board of disputes."
- **Market and law:** "No source counts the roots a hectare gives; the culms it gives are in Fig. 23."

The card reads in dark at 360, and its links are drawn.

- **D11.** Round 4's D12, in part. The card "The eyes cut in haste" still restates Fig. 29's step 8 ("The eyes are the toughest part, carved slowly near the end") before it names the consequence (15-what-if.png x ≈ 700–1010, y ≈ 3570–3710). This is minor.
- **D17 (new; present in round 4 too).** Two more rows of "What nobody has measured" retell rather than name the gap:
  - **Roots elsewhere** answers "Do root carvers elsewhere judge a root's age and season as Tripura's do?" with chapter 15's opening sentence, word for word (15-what-if-2.png y ≈ 770–845; 16-kin.png y ≈ 200–390): "Chinese bamboo carving, which cuts its patterns on the surface or the root of bamboo, emerged as a distinct art form in China's Jiangnan region during the mid-Ming dynasty." That sentence does not touch the question. The nearest thing a source says is the Hoi An carver on avoiding the shoot season, in chapter 15 (16-kin.png x 690–1020, y ≈ 685–800). Name the gap and link there.
  - **The carvers** opens with "DC Handicrafts' cluster scheme in Tripura for 2020-21 to 2024-25 counts wood and root carving among its crafts" (15-what-if-2.png y ≈ 600–730). Fig. 62's row already says that the scheme's crafts include wood and root carving (14-people-2.png y ≈ 1725–1800). The row's link to Fig. 62 alone would do.
  - This is minor.

### 16 Chapter 15, Roots carved elsewhere, and the same grass on other benches — PASS
Against Ajrakh's kin cards and Udayagiri's kin woods. Unchanged since round 4.
- **D12.** Round 4's D13, not fixed. The Assam section cites the Nath-Yogi community's items and its carved umbrella handles, but no sentence on root carving in Assam (16-kin.png y ≈ 1930–2380). This is minor.
- **D13.** Round 4's D14, not fixed. The Huizhou column ends about 300 px before Jiading's, leaving it empty (16-kin.png x 650–1110, y 1610–1910). This is minor.
- Better: Hoi An's carver gives the page's only photograph of hands at work. Ten roots carved elsewhere are kept or cut away, and thirteen threads run to six other crafts' pages.

### 17 Chapter 16, The page in Bengali, retold for a student — PASS
Against Ajrakh's reading tools and Udayagiri's (23 questions, Telugu and Urdu). Unchanged since round 4.
- Fig. 66 rests in Bengali and says plainly that the Bengali is KalaVigyan's machine translation, not yet checked by a reader of Bengali. It claims no more.
- **D14.** Round 4's D15, not fixed. The lead ends about 214 px before "How to read this page" while the margin photograph runs on (17-reading.png x 360–840, y 381–595). This is minor; Udayagiri's reading chapter has a blank of about 400 px.
- Better: the glossary has 30 terms in their sources' words, and there are 24 questions.

### 18 Chapter 17, Every source, numbered once — PASS
Against Ajrakh's "experts differ" with 68 sources, and Udayagiri's 33 disputes with 120 sources.

Round 4's D16 is fixed. Source 47 now reads:

> Investigation of the effect of varnish types on surface properties used in bamboo wooden material (Politeknik Dergisi, 24(4), 2021). Sevda Aykaç and Sait Dündar Sofuoğlu, 2021 · A · journal article.

It is whole at both widths and in dark (18-sources-4.png y ≈ 1210–1340; 360 18-sources-6.png y 4750–4890).

The board holds 37 disputes against Udayagiri's 33. The list holds 116 works of its own against Udayagiri's 101, graded A 39, B 59, C 18 against A 31, B 56, C 14. The last column ending early (18-sources-5.png y 2074–2410) is the list's uneven columns, which the brief exempts.
- No defects.

## Round 4's defects

| R4 | Status | Now | Evidence |
|---|---|---|---|
| D1 | fixed | | Fig. 2's note says "at about one height"; the tracings stand 146 to 167 px on one base line. |
| D2 | not fixed | D1 | Fig. 12's gap, 04-barak-2.png x 650–980, y 1220–1510. |
| D3 | not fixed | D2 | Figs. 15 and 16, 05-inside.png y 3830–4120 and 5400–5650. |
| D4 | not fixed | D3 | Fig. 19's column, 06-age.png y 1230–1500. |
| D5 | not fixed | D4 | The month spans are still from Wikipedia, said plainly. |
| D6 | not fixed | D5 | 07-harvest.png y 3320–3600 and 4450–4770. |
| D7 | not fixed | D6 | Fig. 29's steps 10 and 11, 09-making.png y 3460–3770. |
| D8 | not fixed | D7 | Muli's figure still stands whole. |
| D9 | not fixed | D8 | "1959" and "2004-08" 3 px apart at 360. |
| D10 | not fixed | D9 | 12-history.png y 3468–3694. |
| D11 | not fixed | D10 | Earnings and pieces a month are still untold. |
| D12 | fixed in part | D11 | The Barak's Tripura, History, and Market and law rows now name the gap and link. "The eyes cut in haste" still restates step 8. |
| D13 | not fixed | D12 | No cited sentence on root carving in Assam. |
| D14 | not fixed | D13 | The Huizhou column, 16-kin.png y 1610–1910. |
| D15 | not fixed | D14 | 17-reading.png y 381–595. |
| D16 | fixed | | Source 47 names Aykaç and Sofuoğlu, *Politeknik Dergisi* 24(4), 2021. |
| D17 | fixed | | The solubles are in Fig. 21 only, the crops between clumps in Fig. 10 only, and the orders in Fig. 54 only, with their frequency. The card's share is D12. |

Three are fixed (D1, D16, D17), one is fixed in part (D12), and thirteen are not fixed. The thirteen are the ones the lead did not take up this round. None of them bears on a chapter's point.

## The whole page

**Opening.** It is unchanged and still above Ajrakh's:
- the Centre's photograph of a Tripura carver's piece;
- a short answer that leads with what a bamboo is;
- Fig. 1, which answers at rest and lets the reader turn the dug root onto the head.

It is less computed than Udayagiri's 44 bridges, but level with that opening as an answer.

**Flow.** The order follows the root: what it is, which bamboo, what is inside, its age, its harvest, how a face is read in it, the carving, its keeping, its land, then history, market, people, the what-if, kin, reading and sources.
- The three facts that were told twice now each have one home, so chapters 9, 10 and 12 no longer echo chapters 5, 3 and 2.
- What remains told twice: the winter dormancy (D16), two rows of the card (D17) and one what-if card (D11).
- The page is 139,043 px long at 1440, 420 px shorter than in round 4, against Udayagiri's 124,514.
- The missing photograph of the work and the workers is still said plainly under chapter 8's lead, in Fig. 58 and in Fig. 68. No drawing passes for a photograph.

**New ideas.** Yes. This page brings several ideas that no earlier KalaVigyan page had, and the changes touched none of them:
- anatomy read off the finished artwork, with the reader turning the cut (Fig. 13);
- the dug root turned onto the carved head (Fig. 1);
- a face placed on a raw root by the carvers' rules (Fig. 25);
- a piece turned to find its second face (Fig. 27);
- the year drawn in the craft's own months (Fig. 22);
- one root, one piece, against one culm, many (Fig. 53);
- a chisel's thirty years (Fig. 33);
- the carvers' kit in their own handwriting (Fig. 30);
- learning drawn as a rhizome (Fig. 52);
- a carver's road as a culm of twelve stations (Fig. 59);
- the first page in Bengali, disclosed as a machine translation (Fig. 66).

**Research.** The cited sentences are approximate where they are counted by eye; the total is the gate's.

| Chapter | This page | Udayagiri | Judgement |
|---|---|---|---|
| Opening and 1, the answer | about 11 | about 10 | Enough for an answer |
| 2, the work | about 28 | about 25 | Above; the orders now in chapter 12 |
| 3, barak | about 50 | level with its woods | Rich |
| 4, inside | about 27 | its cells | Rich, and says it is culm |
| 5, age | about 23 | | Adequate; barak's own age series |
| 6, harvest | about 35 | about 30 | Above; the unmeasured month is said |
| 7, form | about 22 | none | Enough |
| 8, making | about 70 | | Rich on what and why |
| 9, keeping | about 41 | | One retelling gone |
| 10, land | about 61 | about 70 | Near; muli partly off the point (D7) |
| 11, history | about 49 | about 40 | Above |
| 12, market | about 50 | about 45 | Above |
| 13, people | about 54 | about 45 | Above; earnings still untold (D10) |
| 14, what-if | about 22 | | Good; the card now links rather than retells, but for D11 and D17 |
| 15, kin | about 45 | | Wide; Assam's root carving missing (D12) |
| 16, reading | about 60 | | Retold by design |
| 17, sources | 37 disputes | 33 disputes | Both the board and the list beat it |

The total falls from 678 to 669 cited sentences because nine retellings were cut. It still passes Udayagiri's 656, with 116 works against 101 and 39 grade-A works against 31.

**Against the bar.**
- *Ajrakh.* The page beats Ajrakh in every respect:
  - research: 669 cited sentences against 348, and 116 works against 44;
  - figures: 83 against 56;
  - ideas;
  - finish: the half-column scan finds 6 stretches of 200 px or more here, 3 of them 250 px or more, one of those the exempt source column. Ajrakh's render has 25, 21 of them 250 px or more.
- *Udayagiri Wooden Cutlery.* The page still beats Udayagiri as a whole:
  - research: 669 against 656 sentences, 116 against 101 works and 37 against 33 disputes;
  - finish: the half-column scan finds 6 stretches here against Udayagiri's 19, and 3 of 250 px or more against 5. The largest interior blank here, about 450 × 290 px (D15), is no larger than Udayagiri's own, about 520 × 320 px (18-sources-4.png y 3660–3980) and 440 × 310 px (17-reading.png y 1180–1490).
  - dark mode: clean on both; every changed passage was read in dark;
  - chapters: it is ahead in the plant and its anatomy, the harvest, the chapter on seeing, the making, the history, the market, the people's research, the what-if, the disputes and the Bengali reading. It is behind only where the held gap lies: no photograph of makers at work.

**What remains.** Seventeen minor defects are known: D1 to D14, carried from round 4, and D15 to D17, new this round. D15 was opened by this round's change. D16 and D17 were already on the page in round 4 and are found now. Each is concrete and fixable in text or layout. None hides a chapter's point at either width or in dark.

**Gates.** All pass in run 47630448629, page 688657ec:
- figures: 83, against Ajrakh's 56;
- citations: 669 of 669 sentences cited, 133 sources (116 of its own and 17 from kin pages), 0 unresolved;
- console: 0 errors;
- overflow: none in any variant;
- accessibility: passed in all four audited variants (360 light, 360 dark, 1440 light, 1440 dark);
- weight: 1,344,624 bytes on first load. After scrolling it is 3,874,901 bytes against the 3,000,000 budget; the owner has accepted this, and it is not held against the page.

Every one of the eighteen chapter sections passes and every gate passes. The page brings ideas no earlier page had.

## Verdict

Verdict: PASS

Page: 597a529c5fa60571

## The scan shelf, 2026-12-11

The owner asked for the Centre's 3D scans on the live pages. This page gained three bamboo pieces in Kin (`#fig-scans`), in the kit's scan shelf (PR #321). Three fresh checks judged only the new figures, each on a quick render:
- `review-scans-check.md`: FAIL. The "Turn it" button showed under reduced motion; the stitch credited only the first poster; credits ended in a double full stop and named their source twice; and some minor items.
- `review-scans-check2.md`: FAIL. Every first-check defect was fixed, except that each scan credit still said "a still of the 3D scan" twice.
- `review-scans-check3.md`: PASS. Both remaining items were fixed, and nothing else changed. All hard gates passed.

The page's earlier verdict stands for everything outside the shelf.

Verdict: PASS

Page: 942aeb2abccb3fd0

The owner added on 2026-12-11 that the bamboo pieces are not from Tripura, so the shelf's caption now says they were made outside Tripura. `review-scans-check4.md` checked that one sentence on a fresh render: PASS, with all hard gates passing.

Verdict: PASS

Page: 1703d104d2544e24

## Review: the new drawings, third look, 2026-12-31

Version: 34bcde45 of `look/bamboo-root-carving`. Its `Craft page` run (52825769349) and its `Nothing lost` run (52825759862) are green.

### Method

- **What is new.** Fig. 26 (`fig-block-marks`), Fig. 30 (`fig-root-turns`), Fig. 32 (`fig-carve-root`) and their words. The first look named ten findings, all mended by the second; the second named six more, checked here.
- **Read.** Every change of words, style and script since 639ca6b5.
- **Seen by eye.** The three figures at 390 light and dark, 1440 dark and 2560 light. Fig. 32 also after five and ten presses, laid down half carved, cut deeper, hurried at the eyes, and with the neck left. These pictures were taken about a minute and a half before the commit; they show its words and drawings.
- **Measured.** The outlines of the three drawings of Fig. 32, set one on another. The script's own steps, run by its buttons outside a browser.
- **Facts.** The cited sentences have not changed since the first look, where c8b39b40, aa40dda1, 6fdc3f3f, 427330cf and a81a0b0d were read whole. The recordings and the toolkit file themselves were not opened.
- **Not judged.** That the old figures are unchanged: a machine check proves it.

### The second look's findings

1. Fig. 26, the link lost in the dark: **mended.** "Fig. 31" now stands in the panel's own dark ink, underlined, at 390 and at 1440.
2. Tree rings on the cut end: **mended.** The cut end is pale with small dark dots, closer together towards the outside, in Figs. 30 and 32. It agrees with chapter 4: "In a bamboo stem the vascular bundles lie scattered through the ground tissue".
3. No press for the eyes: **mended.** By the buttons the eyes stay uncut through the eleventh press, under "Leave the eyes for last", and the twelfth carves them.
4. The hidden function in the script: **mended.** The list has its own name, and the last press ends without an error.
5. Cream patches before the first cut: **mended.** Skin closes the swollen end.
6. "Drawn as dug" when half carved: **mended.** "Laid down again, half carved. Turn it a quarter to go on." The picture's name follows: "The half carved root, lying".

No part of the block or the face lies outside the dug root; the count is still 0 for both.

### Small, and no bar to release

1. Figs. 30 and 32: at the cut end a little skin still shows at the two corners beyond the pale face, so the cut looks set into the end and not right across it. When the root is next drawn, let the cut face reach the outline on both sides.

### Verdict

All six findings are answered, and nothing new went wrong that a reader would be misled by. The three figures add what the old ones do not show: the marks on a bare block, one root through five states, and the order of the cuts under the reader's own hand.

Verdict: PASS

### Since the review

The reviewer passed commit 34bcde45. What changed after it was not part of that review; it was checked by the release's own measures and pictures:

- Seven pictures of the root were drawn again, for the one small point named above: the cut face now reaches the outline on both sides (fb2c95ff).
- The shared stylesheet and script, which the digest below does not cover, changed for every page, some of it while the reviews were being written: labels in drawings grow with larger text only as far as the drawing has room, a label that just misses its edge is shown whole in the empty margin beside it, equations and rows of buttons wrap, and from 1024 px on a wide figure has the width of the page and no longer that of a text column, so its own wide layout finds its room. This rule was looked at before the release at 1024 px on two pages: on Udayagiri Wooden Cutlery with and without it, on Konark Stone Carving with it. Without it words stood one to a line in a column of about 60 px; with it the figures read as designed.
- From the same last reading: labels stand clear of their lines, photographs stand side by side, and a map no longer leaves a hole on a laptop.
- A last reading of the pages in a browser at 1024 and 1440 px led to these changes in the shared stylesheet: the craft's name in the header shortens where room is short and no longer lies under the wordmark; the list of sources flows in columns from 768 px on, where one column could stay empty; and the thin line of each source stands below its link "Open the source", no longer through it.

The page as released:

Page: 47368fc20a8fd722
