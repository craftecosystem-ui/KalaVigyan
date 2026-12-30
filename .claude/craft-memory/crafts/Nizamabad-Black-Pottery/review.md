# Review, round 7

Render: 48616950501, page 91a75292.

This is a confirming review of fix round 5 (brief `fix-round5-brief.md`), set against round 6's review and round 6's screens (`nbp-r6/shots/page/`). I worked alone. Screenshot paths below are under `nbp-r7/shots/page/`. Frame coordinates are in the source frame's or original's pixels.

How I did the people check:
- **Placing the files.** I placed every one of the 74 workshop pictures (54 film stills, 20 workshop photographs) in its own source with my own tools, not the lane's.
  - I took the film path from the Drive manifest and the time from the credit, and grabbed the frame.
  - I SIFT-matched the largest file into the frame and refined the box by NCC. I also searched the 12 frames either side.
  - All 74 match, with NCC 0.974 to 0.9999. The lowest is `smouldering-fuel-on-tile`, in smoke. `inlaid-vase-and-plain-bottle` matches 0.9975 at 1:14.093, the next frame after its credit time.
  - Every film still matches the time its credit gives, to the frame. Fig. 54's still is at 8:36.000 and Fig. 73's at 2:48.795.
- **Both sizes.** I located each `-500` separately. It holds the same box as its `-960` to within 1 to 3 px; the one exception is 9 px at the edge of a whole-frame still.
- **The lane's boxes.** My boxes agree to within 1 px with the new boxes in the lane's table for all 42 recuts. `boxes5.json` still holds the old boxes.
- **Looking at the edges.** For every picture I made a sheet:
  - a 120 px band round the box, opened (autocontrast, gamma 0.6, CLAHE);
  - the box and the 40 px line drawn on it;
  - for films, the frames 0.5 s either side.
  
  I zoomed every edge with anything near it, at 1x to 5x. For smoke, blur or doubtful shapes, I looked at 1 to 15 frames either side, or at saturation-boosted views.
- **Measuring.** I measured the nearest part of a person outside each edge by colour masks and row scans.
- **Order.** I read the lane's table (`build-fix5.md`) only after I had judged every file.

## Chapters

### 01 Close the lid, and the clay that fires red comes out black — PASS
Carried from round 6; only the opener still changed.
- `black-pots-in-opened-matka` is 45 px shorter (960×782).
  - At 1440 its hands, lid and black pots are whole (`1440-light-reduced/02-answer.png` y 574–1190).
  - At 360 light and dark the same holds (`02-answer.png` y 1348–1589). The chapter is 14 px shorter at 360.

### 02 Pots for the table, figures for the shelf, and where the metal goes — PASS
Carried from round 6.
- The Ganesh back is now the same height as the front beside it (`03-work.png` y 1190–1614 against round 6's y 1190–1594), which is an improvement.
- The silvered elephant money bank keeps its hand, Om and trunk lines (y 3013–3454). The same holds at 360 light and dark.
- The new plain black vase (another photograph of the same vase) and the trimmed Shivling sit in hidden chooser panels. Their files keep the shape of their slots (960×1631 and 960×890), and the alt text is true to the new vase.

### 03 Pond clay: judged by hand, measured in the fields, and harder to get — PASS
Carried from round 6, with D2 (minor) open.
- `unfired-pots-close` is 14 px shorter. It keeps the wall, the pots and the lamp (`04-clay.png` y 7596–7935).

### 04 Kabiz: a temple soil, mango bark, leaves and soda — PASS
Carried from round 6.
- The slip-bucket still is slightly taller. Its bucket, cylinders and coated matka are whole (`05-kabiz.png` y 201–464; 360 `05-kabiz.png` y 464–913).

### 05 Thrown, left to firm, then shaved on the wheel a second time — PASS
Against Ajrakh's stage player and Bamboo's "Carving". Round 6 failed it on D1; D1 is fixed.
- **Fig. 21's fourteen tiles** (`1440-light-reduced/06-wheel.png` y 680–1960, side by side with round 6) still read as a row of the steps, one still each.
  - Step 3 is a new frame (0:42) of the coated matka.
  - Step 10 is cut below the ghosted foot. Its sheet, embers and smoke remain.
  - Step 14 keeps the pieces on the sheet without the crouching knee.
  - At 360 the strip scrolls as before (`360-light-reduced/06-wheel.png` y 980–1480).
- **Fig. 22's electric-wheel photo** is narrower (505×905), so it sits taller in its column (y 2461–2999 against y 2462–2930). The "Then" drawing beside it now centres lower. Nothing clips. This is the chapter's +36 px at 1440.
- **Fig. 25's Eye** keeps its two hands and the bottle mouth (y 7582–7894).
- **D1 (minor):** `electric-wheel-and-motor` leaves the potter's trouser leg 29 px off its top-left corner.
- **D4 (minor):** step 13's alt text names "metal pieces" that the box does not show.
- **D5 (minor):** step 6's tile now shows only a sliver of the fingertips.
- better: as in round 6.

### 06 A stone, a cloth and mustard oil put the shine on before the fire — PASS
Against Ajrakh's "Inside one cotton fibre" and Bamboo's "Old enough to carve". Round 6 failed it on D1; D1 is fixed.
- The cloth still no longer holds the sleeve.
- The oiled-pots opener (y 320–576) and Fig. 27's bottle (y 2359–2747) keep their hands and pots. Both hold at 360 light and dark.
- **D1 (minor):** `oiled-bottle-set-down` leaves the potter's pink cuff 36 px off its left edge.
- **D5 (minor):** Fig. 26's cloth station is soft, and its cloth now shows only as a pale margin (`07-shine.png` y 974–1251, x 858–1093; `360-dark-reduced/07-shine.png` about y 1470–1610). It still reads as clay-grey hands working a pot in a cloth.

### 07 Nakkashi: cut freehand, by one hand, through the slip — PASS
Carried from round 6.
- The carved vase still is 15 px narrower. It keeps the fingers on the rim and at the foot, and the whole carved body (`08-nakkashi.png` y 320–997).

### 08 The sealed fire: a clay pot, goat dung and a lid, read without a thermometer — PASS
Against Ajrakh's vat and Bamboo's "Out of the ground". Round 6 failed it on D1; D1 is fixed.
- **Fig. 33's pit, matka and sealed matka.** The first two are a few px shorter; the sealed matka (step 5) is taller and narrower. All keep their subjects (`09-fire.png` y 1782–2156). The step captions still sit level.
- **The ceramic cloth** keeps its hand and cloth (y 7616–7976).
- **Fig. 39's kiln** is cut 60 px inside the sleeve. Its hand, steel bowl and slipped pots remain (y 9037–9455).
- 360 light and dark hold: `09-fire.png` y 1673–2651, as above.
- This is still the page's strongest making chapter.

### 09 Why black: carbon held at the surface, iron robbed of its oxygen — PASS
Carried from round 6.
- Neither picture changed. The chapter is the same height in all three variants, and its screens match round 6's to the eye.

### 10 Silver without silver: a paste of zinc, lead and mercury, rubbed in by the thumb — PASS
Against Ajrakh's iron-and-tannin black. Round 6 failed it on D1; D1 is fixed.
- **The opener** is cut clear of the lap and the foot. It keeps the thumb on the carved flowers, the plate of granules and the dropper bottle (`11-inlay.png` y 225–422; 360 `11-inlay.png` y 508–754, light and dark).
- **The granules still** is 99 px shorter. Its new alt text ("the base of a black vase held in the hands") is true to it (y 5041–5476).
- **The vase in the palm** and **the silvered vase** keep their hands and lines.
- The chapter is 33 px shorter at 360, from the shorter credits.
- better: Fig. 48 is still the page's strongest new idea.

### 11 Metal on the shelf, never at the table, and the price paid by the hand — PASS
Carried from round 6.
- **Fig. 54's still** is now the frame at 8:36.000. I matched the file to that frame (NCC 0.998), not to 8:38. Fig. 48 states that the drawing's thumb is traced from 8:48, and the frame at 8:48 shows the same work: a thumb on a small black pot over the plate. "Twelve seconds" is true (`12-health.png` y 3095–3404, beside round 6's "ten seconds").
- **The furnace still** keeps the yellow cloth, the bricks and the tile of pots (y 5402–5964).

### 12 Azamgarh's ponds: the plain the clay and the fuel come from — PASS
Carried from round 6; untouched, the same height in every variant.

### 13 Three hundred years or seven hundred: a craft its record cannot date — PASS
Carried from round 6; untouched.

### 14 A name in the register, a price set by the finish, and roads that break pots — PASS
Against Ajrakh's two bars, GI card and timeline, and Bamboo's "Market and law".
- The stall opener is 47 px taller (960×661) and still shows the figures, lamps and turtles whole (`15-market.png` y 211–376).
- Its credit now reads "cropped to the pieces, leaving out the stall-keeper; resized". The seven-line narrated credit of round 6 is gone, so the chapter is 22 px shorter at 1440.
- better: as in round 6.

### 15 Three men in 1883, five hundred names now: the potters, counted every way — PASS
Against Ajrakh's dot chart and the Khatris' words, and Bamboo's "The carvers, in their words". Round 6 failed it on D1; D1 is fixed.
- **The opener** is cut 51 px above the sandal rim. It keeps both hands, the slipped pots and the matka (`16-people.png` y 0–560; 360 y 570–780, light and dark).
- **Fig. 73's six stills** keep their hands. The Finish tile (y 3494–3805) is a new frame with the T-shirt far outside it.
- **D5 (minor):** the Finish tile is motion-blurred. It reads as fingers round a bottle mouth, and its "surface smoothed" cannot be seen.

### 16 Break one of the potters' checks on one vase, and see what goes wrong — PASS
Carried from round 6; untouched.

### 17 Kin: a metal that is its mirror, and black wares made other ways — PASS
Carried from round 6.
- The only workshop file here, `decorative-pot-vase`, is unchanged and clean.

### 18 The page in Hindi and Urdu, retold for a student — PASS
Carried from round 6; untouched.

### 19 Every source, numbered once — PASS
Carried from round 6, with D3 (minor) open.
- The picture credits list is 42 px shorter at 1440 and 270 px shorter at 360, from the plainer `changes` lines. Nothing in it clips.

## Defects

### Blocking

None. No image file in `img/` shows any part of a person beyond the hands and forearms, at full extent, in either size.

### Minor

- **D1** | ch. 5 (Fig. 22) and ch. 6 (Fig. 27) | **Two stills keep a person within the 40 px margin, outside the cut.**
  - `workshop-film-electric-wheel-and-motor`, at 31:44.500, box [100, 345, 605, 1250]:
    - The potter's navy trouser leg, left of the wheel head, comes within 29 px of the top-left corner, at frame (75, 330). At the top row it lies 41 px straight left of the edge.
    - The lane's table gives 51.
    - **Fix:** cut 20 px from the top of both files, or 15 px from the left.
  - `workshop-film-oiled-bottle-set-down`, at 1:58.300, box [925, 230, 1265, 670]:
    - The potter's pink shirt cuff ends 36 to 37 px left of the left edge, at frame x 887–888, y 305–320.
    - The lane's table gives 44.
    - **Fix:** cut 5 px from the left (340 → 335).
- **D2** | ch. 3, Fig. 12 | **Pictogram stations** (round 6's D2; left as it was by the brief).
- **D3** | the masthead and ch. 19 | **Research grades** A 21, B 79, C 22, against Bamboo's A 39 (round 6's D3; left as it was by the brief).
- **D4** | ch. 5, Fig. 21 step 13 | **The step-13 still's alt text and credit `shows` name "a clear box of metal pieces".**
  - In the file, and in the frames at 0:22.3, 0:25.3 and 0:28.3, the clear plastic box holds crumpled printed newspaper. No metal can be seen in it.
  - The rest of the alt text ("Fingers work silvery metal on a black plate") is true.
  - **Fix:** "Fingers work silvery metal on a black plate, a clear plastic box of crumpled paper beside it", in both the alt text and `shows`.
- **D5** | chs. 5, 6 and 15 | **Three recut stills now carry their step more weakly than round 6's.** None loses its hands or its work.
  - **Fig. 26's cloth station** (`pot-rubbed-in-cloth-hands`, 165×195, `-500` only):
    - The file is shown about 1.4× at 1440 and reads soft.
    - The cloth, which the caption names, survives only as a pale margin at the top left and bottom.
    - Screens: `1440-light-reduced/07-shine.png` y 974–1251; `360-dark-reduced/07-shine.png` about y 1470–1610.
  - **Fig. 73's Finish tile** (`hands-holding-turned-bottle`, 2:48.795):
    - The frame is motion-blurred: blurred fingers round a dark bottle mouth.
    - Its alt text's "its surface smoothed" cannot be seen.
    - Screen: `16-people.png` y 3494–3805, x 695–1005.
  - **Fig. 21's step-6 tile** (`incising-diamond-outline`, now 290×290):
    - The tile's portrait crop leaves only a sliver of fingertip beside the point, against round 6's clear fingertips.
    - Screen: `06-wheel.png` y 1228–1455, x 337–563.
  - **Fix:**
    - Set the step-6 tile's object position to the left.
    - Accept the other two, or seek a sharper frame of each step that keeps the 40 px margin.

## Round 6's defects

Of round 6's 5 defects: **3 fixed, 2 open** (both minor and left by the brief).

- **D1, fixed.** I checked each of the eight files in its frame, opened up, with the frames either side:

  | # | File | Now |
  |---|---|---|
  | 1 | `clay-coated-matka-on-grass` | Another frame, 0:42.000. No toe. The coater's lanyard card is 47 px above, the trousers 61 px right; the fingertips at the top edge are a hand. |
  | 2 | `iron-sheet-over-matka` | Cut at frame y 500. The ghosted foot and trouser leg lie 50 to 60 px above the top-left. |
  | 3 | `finished-pieces-on-sheet` | The crouching knee is 54 px or more outside the left edge. A hand with a cup lies 30 to 43 px out; a hand is allowed. |
  | 4 | `pot-rubbed-in-cloth-hands` | No pale-blue pixel inside. The shirt is 62 px or more right, 48 px below and 47 px or more left. |
  | 5 | `loading-electric-kiln` | The white sleeve is 58 px outside the right edge; the wrist crosses it. |
  | 6 | `rubbing-inlay-into-vase` | The blue lap is 55 to 70 px left; the plate's rim outline lies between. The toe is 60 px or more above. |
  | 7 | `hands-loading-matka` | The sandal rim is 46 px below the bottom edge (`1440-light-reduced/16-people.png` opener). |
  | 8 | `hands-holding-turned-bottle` | Another frame, 2:48.795. The black T-shirt is 80 px or more off the top-right corner. |

  Each credit's `changes` line is corrected. Two other files, `electric-wheel-and-motor` and `oiled-bottle-set-down`, keep a person inside the 40 px margin but outside the cut (new minor D1).
- **D2, open** → D2, minor.
- **D3, open** → D3, minor.
- **D4, fixed.** The 13 unused `-960` files are deleted, and their credits list the `-500` only.
  - `img/` holds 166 files, and the stitched page names all 166 in `src` or `srcset` attributes, none missing.
  - `credits.json`'s 94 pictures list exactly those 166 files.
- **D5, fixed.**
  - No `changes` line contains "again", "so that", "trimmed", "toe", "foot", "feet", "lap", "sleeve", "trouser", "shirt", "knee", "leg", "sandal", "now" or "recut".
  - Each states its frame, what the crop keeps and whom it leaves out.
  - "resized" appears exactly where a file is smaller than its box, and is dropped where the file is the crop at its own size.
  - On the screens, chapter 14's seven-line credit is now four lines at 360 (`360-light-reduced/15-market.png`).

## The people rule, file by file

All 94 pictures (166 files) were checked, at full extent and in both sizes. Each line gives the file, its source and box (frame px), the nearest part of a person outside each edge, and the result. "Frame" means the source frame's edge; hands and forearms that cross an edge are allowed. Each film still is prefixed `workshop-film-`.

**Breaches inside a file: none.**

**Minor, within 40 px outside a cut (2):** `electric-wheel-and-motor` (top-left corner, 29 px) and `oiled-bottle-set-down` (left edge, 36 px), as in D1.

**Film stills (54):**
1. `black-pots-in-opened-matka` (ch. 1) | 0:10.325 [0, 0, 1080, 880] | bottom: white sleeve 51; the forearm crosses; other edges are the frame | pass
2. `elephant-money-bank-silvered` (ch. 2) | 3:30.675 [105, 0, 1280, 640] | left: pink sleeve 46, the forearm crosses; bottom: clothing 52 or more | pass
3. `slip-bucket-and-dipped-pots` (ch. 4) | 1:05.000 [115, 200, 1080, 1520] | left: a crouching potter's trousers 50 | pass
4. `slip-dipped-pots-on-cloth` (ch. 4) | 1:10.033, the whole frame | no person | pass
5. `thrown-pots-on-stand` (ch. 5, step 1) | 36:42.250 [340, 180, 712, 807] | left: toes 48; right: red cloth 43, and pointing fingers cross the top right | pass
6. `turned-pots-and-shavings` (ch. 5, step 2) | 0:26.000 [300, 1200, 780, 1810] | top: bare foot 64; bottom: sandal 52 | pass
7. `clay-coated-matka-on-grass` (ch. 5, step 3) | 0:42.000 [150, 720, 670, 1413] | top: lanyard card 47, fingertips touch the edge; right: a hand with clay crosses, trousers 61 | pass
8. `dipping-pot-in-slip` (ch. 5, step 4) | 0:53.025 [490, 880, 1080, 1667] | left: navy trousers 65 or more, the forearms cross; a spotted mug, not a person | pass
9. `slipped-pots-set-out` (ch. 5, step 5) | 3:36.000 [880, 60, 1240, 540] | left: the potter's hand about 330 | pass
10. `incising-diamond-outline` (ch. 5, step 6) | 0:59.000 [670, 555, 960, 845] | top: the tool's end in the gap, the carver's lap 46; fingers cross the left | pass
11. `loading-pots-into-matka` (ch. 5, step 7) | 1:25.050 [770, 80, 1470, 1027] | right: sandal and toes 55, the forearm crosses | pass
12. `dung-cake-on-lid` (ch. 5, step 8) | 2:36.125 [0, 220, 640, 1073] | right: a hand crosses, the cuff about 130 or more | pass
13. `smouldering-fuel-on-tile` (ch. 5, step 9) | 0:26.475 [360, 97, 1080, 1056] | left: a kneeling person's knee and hands about 110 to 120 | pass
14. `iron-sheet-over-matka` (ch. 5, step 10) | 2:35.800 [60, 500, 1020, 1780] | top-left: the ghosted foot and trouser leg 50 to 60 | pass
15. `black-pots-beside-matka` (ch. 5, step 11) | 0:44.400 [250, 150, 1080, 1257] | left: grey trousers 55; a hand crosses the bottom left | pass
16. `black-vases-on-carpet` (ch. 5, step 12) | 1:24.175 [345, 20, 1080, 1000] | left: toes 56 | pass
17. `dropper-bottle-and-metal-on-plate` (ch. 5, step 13) | 0:25.325 [210, 870, 900, 1790] | top: the forearm crosses; lap about 60 to 70, sleeve about 100, foot about 150 | pass
18. `finished-pieces-on-sheet` (ch. 5, step 14) | 2:45.275 [140, 100, 1080, 1353] | left: knee 54 or more; a hand with a cup 30 to 43 | pass
19. `electric-wheel-and-motor` (ch. 5, Fig. 22) | 31:44.500 [100, 345, 605, 1250] | top-left corner: the trouser leg 29 (41 straight left at the top row) | **minor (D1)**
20. `turned-bottle-in-hands` (ch. 5, Fig. 25) | 0:06.400 [400, 1070, 915, 1518] | top: the other potter's hands about 35, his trousers 111, shirt 143; bottom: sandal 43; bottom-left: trousers about 55 | pass
21. `clay-pot-in-palm` (ch. 5) | 31:52.000 [0, 620, 1080, 1700] | the forearm crosses the right; no other person near | pass
22. `oiled-pots-set-out` (ch. 6 opener) | 3:38.000 [215, 70, 1280, 720] | left: knee about 55; the forearm crosses the top; the red striped shape inside is a cushion | pass
23. `pot-rubbed-in-cloth-hands` (ch. 6, Fig. 26) | 0:14.000 [535, 755, 700, 950] | right: shirt 62 to 68; bottom 48; left 47 or more | pass
24. `turned-pots-close` (ch. 6, Fig. 26) | 0:28.000 [330, 1280, 850, 1800] | foot about 180 | pass
25. `oiled-bottles-close` (ch. 6, Fig. 26) | 0:17.825 [860, 0, 1280, 420] | the potter's hand about 250 | pass
26. `oiled-bottle-set-down` (ch. 6, Fig. 27) | 1:58.300 [925, 230, 1265, 670] | left: pink cuff 36, the forearm crosses | **minor (D1)**
27. `carved-vase-held-up` (ch. 7) | 2:43.000 [335, 600, 760, 1500] | fingers cross the top left and bottom; the carver's clothing about 70 or more | pass
28. `sealed-lid-with-dung-cake` (ch. 8) | 2:21.000 [0, 160, 990, 880] | right: a hand's fingers 17; no sleeve near | pass
29. `digging-furnace-pit` (ch. 8, Fig. 33) | 1:12.000 [0, 395, 1080, 1445] | top: toes 53; the bottom-right clod is earth | pass
30. `matka-set-in-pit` (ch. 8, Fig. 33) | 0:03.275 [0, 920, 1080, 1920] | top: sandals 47 to 66 | pass
31. `matka-packed-with-pots` (ch. 8, Fig. 33) | 3:30.625 [250, 0, 1240, 860] | bottom: hands about 60; right: sandal about 155 | pass
32. `sealed-matka-under-tile` (ch. 8, Fig. 33) | 0:36.375 [450, 700, 835, 1540] | left: foot and trousers 57; right: toes 66; hands on the tile cross the top | pass
33. `adding-siai-with-stick` (ch. 8, Fig. 33) | 1:49.650 [0, 240, 1080, 1680] | top: the fist with the stick crosses, a bare foot 88 | pass
34. `laying-ceramic-cloth` (ch. 8) | 3:03.375 [300, 790, 1060, 1500] | right: the forearm crosses; another hand about 60, a sleeve 93 | pass
35. `loading-electric-kiln` (ch. 8, Fig. 39) | 3:06.500 [160, 0, 900, 987] | right: white sleeve 58, the wrist crosses | pass
36. `dung-in-bowl-in-electric-kiln` (ch. 8, Fig. 39) | 0:22.558, the whole frame | no person | pass
37. `electric-kiln-glowing` (ch. 8, Fig. 39) | 6:46.500, the whole frame | no person; the bottom-right curl is a fixed kiln stain | pass
38. `electric-fired-pots-on-floor` (ch. 8, Fig. 39) | 2:27.600 [220, 380, 1080, 1700] | a hand and forearm cross the left; no sleeve within 150 | pass
39. `black-pots-in-glowing-matka` (ch. 9) | 2:01.600, the whole frame | no person | pass
40. `smoke-at-sealed-furnace` (ch. 9) | 1:39.675 [360, 580, 1080, 1600] | left: pale-blue sleeve about 91, the forearm crosses; top: toes in the smoke about 50 to 70 | pass
41. `rubbing-inlay-into-vase` (ch. 10 opener) | 3:29.325 [130, 545, 1080, 1235] | top: toe 60 or more; left: blue lap 55 to 70; the thumb and palm cross | pass
42. `inlaid-vase-in-palm` (ch. 10, Fig. 47) | 0:59.600 [100, 645, 1060, 1920] | top-left: a seated person's foot or hand 45 or more; the navy at the corner is the carpet's border | pass
43. `silvery-granules-on-plate` (ch. 10) | 3:46.250 [60, 425, 1080, 1085] | top: navy trousers 60 to 66; the forearm crosses the left | pass
44. `inlay-on-elephant-money-bank` (ch. 10) | 3:02.000 [690, 120, 1060, 450] | top-left: dark clothing 55 or more; the pink shapes below are newspaper pictures | pass
45. `vase-silvered-over-pattern` (ch. 10) | 7:26.000 [262, 960, 960, 1330] | left and bottom-left: a grey lap 67 or more; the forearm crosses | pass
46. `inlaid-vase-and-plain-bottle` (ch. 11) | 1:14.093, the whole frame | no person | pass
47. `thumb-on-inlaid-pot` (ch. 11, Fig. 54) | 8:36.000 [135, 875, 1000, 1500] | top: grey trousers 60 or more; the forearms cross the top left | pass
48. `furnace-under-ceramic-cloth` (ch. 11, Fig. 56) | 4:58.000 [200, 300, 945, 1580] | left: a hand on a sack about 60; right: sandal toes about 55 | pass
49. `hands-loading-matka` (ch. 15 opener) | 1:30.000 [60, 0, 1590, 980] | bottom: sandal rim 46, the hand crosses the bottom right; right: sandal about 54 | pass
50. `hand-setting-thrown-pot` (ch. 15, Fig. 73) | 3:36.000 [500, 1360, 1060, 1920] | top: cuff 91 or more, the forearm crosses | pass
51. `hands-holding-turned-bottle` (ch. 15, Fig. 73) | 2:48.795 [380, 1215, 830, 1665] | top-right: black T-shirt 80 or more | pass
52. `hands-dipping-pot-in-slip` (ch. 15, Fig. 73) | 1:00.000 [470, 1260, 1080, 1870] | left: navy trousers 49, the forearms cross | pass
53. `hand-holding-oiled-bottle` (ch. 15, Fig. 73) | 1:54.000 [847, 0, 1280, 450] | left: pink sleeve 42, the wrist crosses | pass
54. `hands-setting-pot-in-matka` (ch. 15, Fig. 73) | 0:30.000 [900, 130, 1690, 835] | bottom: trousers 45, sandals about 90, a second hand crosses; right: sleeve about 97 | pass

**Workshop photographs (20):**

55. `stall-inlaid-vases` (masthead) | BLACK POTTERY.jpg [1660, 1580, 2580, 2780] | top: the stall-keeper's feet about 220 or more | pass
56. `elephant` (ch. 2) | the whole photograph | no person | pass
57. `elephant-side-view` (ch. 2) | the whole photograph | no person | pass
58. `ganesh-money-bank` (ch. 2) | the whole photograph | no person; maroon bags | pass
59. `ganesh-money-bank-back-slot` (ch. 2) | [0, 768, 2500, 4080] | right: a checked shirt about 100 | pass
60. `owl-figurine-painted` (ch. 2) | the whole photograph | no person | pass
61. `painted-vase` (ch. 2) | the whole photograph | no person | pass
62. `seated-drummer-figure` (ch. 2) | the whole photograph | no person | pass
63. `snake-charmer` (ch. 2) | the whole photograph | no person | pass
64. `flower-vase` (ch. 2) | [0, 1056, 3072, 4080] | top: defocused shapes under the far table, about 250 | pass
65. `plain-black-vase` (ch. 2) | IMG_20260917_165236935.jpg [925, 1100, 2455, 3700] | the gap under the far table lies well above | pass
66. `plain-round-pot` (ch. 2) | [1, 1280, 3071, 4079] | top: defocused shapes about 220 | pass
67. `prakriti-cup` (ch. 2) | [0, 928, 3072, 4080] | top: defocused shapes about 280 | pass
68. `round-money-bank-painted-face` (ch. 2) | [0, 0, 2816, 3456] | bottom-right: a printed cloth about 120 to 170 | pass
69. `shivling` (ch. 2) | [0, 1232, 3072, 4080] | top: defocused dark and skin-toned shapes under the far table, 45 to 55 | pass
70. `unfired-pots-close` (ch. 3) | [0, 0, 4000, 2940] | bottom: the tan shape below the cut | pass
71. `decorative-pot-band-close` (ch. 7) | [880, 1480, 2400, 2480] | no person in the original | pass
72. `decorative-pot-shoulder` (ch. 13) | [820, 960, 2440, 2580] | no person in the original | pass
73. `decorative-pot-vase` (ch. 17) | [560, 820, 2700, 3640] | no person in the original | pass
74. `stall-pieces` (ch. 14) | [0, 1330, 1395, 2290] | top-right: the stall-keeper's trouser leg about 95 to 100, his toes about 120 | pass

**Other pictures (20), each viewed whole and opened up:**

75. `bidri-huqqa-base-met` | no person | pass
76. `bidri-pan-box-met` | no person | pass
77. `khavda-pottery-ludia-kutch` | no person | pass
78. `longpi-pottery-manipur` | no person | pass
79. `nbpw-fragment-sonkh-mathura` | no person | pass
80. `nbpw-fragments-kausambi-rajghat` | no person | pass
81. `nizamabad-black-clay-pottery-commons` | no person | pass
82. `san-ildefonso-black-on-black-bowl` | no person | pass
83. `tamsa-river-mau` | no person, checked at full size along the horizon | pass
84. `mango-plate-botanical-magazine` | no person | pass
85. `bamboo-plate-roxburgh-coromandel` | no person | pass
86. `adhatoda-painting-malabar-nut` | no person | pass
87. `field-blades-grid` | no person | pass
88. `field-cutting-tool-grid` | no person | pass
89. `field-kalaam-grid` | no person | pass
90. `field-scraper-hooked-grid` | no person | pass
91. `field-scraper-triangular-grid` | no person | pass
92. `field-soft-stone-grid` | no person | pass
93. `field-sutuha-ring-grid` | no person | pass
94. `field-whetstone-top-grid` | no person | pass

**Against the lane's table** (`build-fix5.md`), read after the above. The boxes agree for all 74. My margins agree within about 10 px except in these cases:
- **Where my reading is nearer than the lane's:**
  - `electric-wheel-and-motor`: 29 at the corner against the lane's 51 left. The lane measured straight out from the edge, not to the corner.
  - `oiled-bottle-set-down`: 36 against 44.
  - `clay-coated-matka-on-grass`: the lanyard card at 47, which the lane does not record.
- **Where the lane's reading is nearer:**
  - `carved-vase-held-up`: its lanyard at 41, where I find clothing at about 70.
  - `smoke-at-sealed-furnace`: a sandalled foot at 47, where I find toes at 50 to 70.
  - `sealed-matka-under-tile`: toes at 42 right, where I find 66.
  - `pot-rubbed-in-cloth-hands`: the sleeve at 40, where I find 62 or more.
  
  None of these is under 40 by either reading.
- **Where we read a shape differently:**
  - In `incising-diamond-outline` I read the purple-grey shape in the gap above the bottle as the tool's metal end (its plain colour and highlights). The lane reads the lap at 50.
  - In `inlaid-vase-in-palm` I read the navy at the corner as the carpet's border, not clothing.
  
  Either way both pass.

**Names.**
- "Prajapati" appears 36 times in the stitched page, as at round 6. "Deepak Prajapati" appears only in the two sanctioned film captions (Fig. 27 and ch. 10's money bank); the rest are the sources' own quotes.
- No credit names a maker. All 17 single-piece credits read "piece by a Nizamabad potter", and the 3 multi-piece credits read "pieces by Nizamabad potters".
- The fix round changed no maker's words.

## The rest of the folder and the credits

- **Files.** `img/` holds 166 image files plus `credits.json`.
  - The stitched page names all 166 in `src` or `srcset` attributes; none is unused and none the page names is missing.
  - `credits.json`'s 94 pictures list exactly those 166 files.
  - Every picture placed with both sizes names both in its `srcset`.
- **`changes` lines.** Every line is true to its file:
  - its frame time matches the matched frame;
  - it says "cropped" wherever the box is smaller than the frame or original;
  - it says "resized" exactly where a file is smaller than its box;
  - each "leaving out …" names people who are, in the frame, outside the cut.
  
  None narrates a fix. One small inconsistency remains: `clay-pot-in-palm` gives its time as "31:52", where the others give milliseconds.
- **Alt text and captions the recuts touched:**
  - **Step-13 dropper still:** the bottle is gone. The new text's "clear box of metal pieces" is not what the box shows (D4).
  - **Granules still:** true.
  - **`finished-pieces-on-sheet`:** true. Its `shows` no longer claims a hand, and none is in the file.
  - **Fig. 54's "twelve seconds":** true. The still is the frame at 8:36.000 and the traced thumb is from 8:48.
  - **`hands-loading-matka`'s caption and alt:** true.
  - **The new plain black vase:** its alt text is true.

## Breakage, chapter by chapter

- **What changed in the source.** Between round 6's commit and this one, the chapters changed only in:
  - 38 `<img>` width and height pairs;
  - two alt texts, one caption, and the credit lines.
  
  No figure script and no `frame.html` changed.
- **How I compared.** For every chapter at 1440 light, 360 light and 360 dark, I lined the screens up against round 6's by rows. I then found each recut picture on both renders by its file and compared the two side by side.
- **What I found.**
  - **Heights.** The height changes are those the new picture shapes and the shorter credits explain:
    - +36 px for ch. 5 at 1440, from Fig. 22's taller photo;
    - +30 and +28 for chs. 3 and 4 at 360;
    - −68 for ch. 15 and −270 for the credits list at 360.
  - **No clips or overlaps.** No label clips or overlaps, no panel is empty or cramped, and every image fills its slot.
  - **Untouched chapters.** Chapters 9, 12, 13, 16, 17 and 18 keep their heights; their row differences are sub-pixel shifts, alike to the eye.
  - **Dark mode** holds at 360: the inlay opener, the matka opener, the opened matka, Fig. 22, Fig. 39 and the Ganesh pair are as in light.
- **What is weaker.** No picture lost its hands or its work. Only three are weaker, and they are D5.

## The whole page

### The opening, the flow, an idea no earlier page had
These are unchanged from round 6:
- **The opening** reaches Ajrakh's and is level with Bamboo's.
- **The order** follows the pot. Chapters 8 to 10 carry the page, and the tail is the strongest on the site.
- **The new ideas** stand: Figs. 1, 28, 33, 34, 37, 48 and 90. Fig. 48, the traced thumb on the traced band from the workshop's own film, is the idea no earlier page had.

The flow no longer breaks at the pictures' edges.

### The measured checks
As in round 6, and confirmed by eye where the recuts fall:
- blank columns 0, labels under 12 px 0, controls under 44 px 0, dark strokes 0;
- told twice 5, all of them the masthead's sanctioned retellings (`d21e6e77` inlay, `c3e06062` nakkashi, `98c4bb03` market, `ab7b2a60` and `56c5ab09` clay).

### The gates
All six pass on this render (`gates.json`, page digest 29508e959e933dd4):
- figures: 109 against Ajrakh's 56;
- citations: 862 of 862 sentences cited, 153 sources, none unresolved;
- console: no errors;
- overflow: none;
- accessibility: clean in all four variants;
- first load: 1,534,803 B.

### Against Ajrakh and Bamboo, as a whole
It beats Ajrakh in every chapter, as in round 6.

**It beats Bamboo Root Carving.** Round 6 held it back on one count alone: published files that showed a sliver of a person. That is gone. Every one of its 94 pictures now shows only hands, forearms and the work, as Bamboo's do.

On everything else it is ahead:
- 862 cited sentences against 669;
- 109 figures against 83;
- 153 sources against 133;
- 40 disputes against 37;
- the stronger making chapters and tail.

The one count where Bamboo still leads is the research grades (A 21 against A 39, D3). The five minor defects above are worth one small lane, but none stands between the page and release.

### The call
- All 19 chapters pass.
- Every gate is green.
- The page brings an idea no earlier page had.
- No blocking defect remains.

There are five minor defects:
- D1, two margins of 29 and 36 px;
- D2 and D3, carried from round 6;
- D4, one alt text;
- D5, three softer stills.

## The check of the lead's fixes (`review-round7-check.md`)

After this round the lead folded in three of the five minor defects (commit 17f1c5bb; `pictures.md`, "The lead, after review round 7"):
- D1: the two stills were recut from their frames. The wheel's trouser leg is now 54 px from the top-left corner, and the bottle's cuff 57 px from the left edge.
- D4: step 13's alt text and `shows` now name "a clear plastic box of crumpled paper".
- D5: step 6's tile is set to the left, so its fingertips and point read.

A fresh reviewer checked the three fixes on quick render 48636697585 (page 6cf41b935c5daa2b, every gate green) and found no new defect: Check: PASS.

## Verdict

Verdict: PASS

## Release note (the lead, 2026-12-11)

The page is released as reviewed above, with the three fixes. These minor defects stay, as follow-ups in `state.md`:
- Fig. 26's cloth still and Fig. 73's Finish frame are soft. Each is the sharpest frame of its step that keeps the 40 px margin.
- Fig. 12's pictogram stations.
- The research grades: A 21 against Bamboo's A 39.

The digest below is the page as released.

Page: 6cf41b935c5daa2b

## The scan shelf, 2026-12-11

The owner asked for the Centre's 3D scans on the live pages. This page gained the elephant, the Ganesh and the twenty-five miniatures (`#fig-scans`) and the Longpi teapot (`#fig-scan-longpi`), in the kit's scan shelf (PR #321). Three fresh checks judged only the new figures, each on a quick render:
- `review-scans-check.md`: FAIL. The "Turn it" button showed under reduced motion; the stitch credited only the first poster; credits ended in a double full stop and named their source twice; and some minor items.
- `review-scans-check2.md`: FAIL. Every first-check defect was fixed, except that each scan credit still said "a still of the 3D scan" twice.
- `review-scans-check3.md`: PASS. Both remaining items were fixed, and nothing else changed. All hard gates passed.

The page's earlier verdict stands for everything outside the shelf.

Verdict: PASS

Page: d6b83dbe3c964ec3

## The corrected facts, 2026-12-23

A fresh reviewer who built none of it compared every changed line of the page with its fact, its quotes and its source number, and looked at the changed figures on a quick render at 360 and 1440, light and dark. No defect to mend. The earlier verdict stands for everything else on the page.

Verdict: PASS

Page: 517418d6141619d8

## The last corrections, 2026-12-24

A fresh reviewer who built none of it compared every changed line of the page with its fact, its quotes and its source number. It found nothing that must be mended; its smaller points are in the lead's notes. The earlier verdict stands for everything else on the page.

Verdict: PASS

Page: fe424ff94a931923

## Review of the new figures, round 2

Render: the figure pictures of run 52819393716 (390, 1440 and 2560, light and dark, and the pressed states), taken from commit e4847c65 of look/nizamabad-black-pottery; the commit photographed differs from it only in the tools that take the pictures.

Read: only what is new, Figs. 1 (`fig-close-the-lid-drawn`), 3 (`fig-story-drawn`), 44 (`fig-two-blacks-drawn`) and 54 (`fig-thumb-work-drawn`), and everything changed since round 1: the four figures, the two sentences that spoke of "the first figure", and the last mark of the time scale in `fig-ring`. Every new cited sentence was laid beside its quote in `citations.json`. Keyboard and touch were judged from the scripts and the pictures of the pressed states, not by hand.

### The points of round 1

- D1, mended. Fig. 1: with the lid sealed the cuts are dark with a faint edge, on the phone too; with the lid open they are as before.
- D2, mended. Fig. 3: step 2 is ridged above and smooth below, in the tall drawing and in the phone's.
- D3, mended. Fig. 54: the washing has its own sentence, cited to 209d014e, whose words carry it ("washed with water and polished ... silvery hue against the black background"; "sticks permanently on the carved design").
- D4, mended. Fig. 44: "Air at the face"; the description no longer says "then".
- D5, mended. Fig. 44: the key names the conference paper on Nizamabad's pottery and cites it (bdb177bb), explains the dashed line and the red tint, and says "How deep the black or the red goes has not been measured: the depths are ours."
- D6, mended. The what-if chapter and Fig. 101 now say "traced in Fig. 2", and Fig. 2 is that figure.
- D7, mended. Fig. 1 says "Drawn, not to scale" and that one pot stands for the several that are packed.
- D8, mended. Fig. 54 names lead, zinc and mercury (2b7069f4), gives the potter's words "our thumb gets injured and it hurts" (42c8b33f), and leads to Figs. 58 and 59.
- D9, mended. Fig. 3: the alternative text counts eight bands and names the smeared one.
- D10, mended. Fig. 3: the dried band is dull.
- D11, mended. Fig. 44: the clay that air reached has the same tint in the first and the third wall.
- D12, mended. Fig. 54: "step 13 of the Centre's film".
- D13, mended. Fig. 1: the clay round the lid and the dung cake are "as in the Centre's film", with a link to Fig. 36.

### New faults looked for

- None found in the four figures: no word cut or covered, at 390, 1440 or 2560, light or dark; the lid, the rubbing, the washing, iron alone and carbon alone all show what their words say.
- `fig-ring`: the last mark, "1.0 s", now stands whole inside its drawing.
- Fig. 45, an older figure, had the label "air at the outer face, after" in the commit reviewed. The word "after" is to go, and rightly: 288f2a9a tells only of parts that received air and parts that did not, and no other fact held for this page tells of air let in after the sealed fire.

### Small, open

- "Fig. 2" in the what-if chapter and in Fig. 101 is typed by hand, not a link that numbers itself. It will be wrong again if a figure is put before it.
- The width measure of the same run failed on older figures of this page, not on the new ones: labels stand past the edge of their drawing, on a window of 360 by up to 20 px (`fig-six-ages`, `fig-thumb-work`, `fig-eight-recipes`, `fig-exposure`, `fig-carbon-sources` and others), and a few by 1 to 6 px at 768 and 1440. This is outside this review, but it is still to be settled.

Verdict: PASS

### Since the review

The reviewer passed commit e4847c65. What changed after it was not part of that review; it was checked by the release's own measures and pictures:

- The label in Fig. 45 lost the word "after", as the review asks (56a02cb7).
- The shared stylesheet and script, which the digest below does not cover, changed for every page, some of it while the reviews were being written: labels in drawings grow with larger text only as far as the drawing has room, a label that just misses its edge is shown whole in the empty margin beside it, equations and rows of buttons wrap, and from 1024 px on a wide figure has the width of the page and no longer that of a text column, so its own wide layout finds its room. This rule was looked at before the release at 1024 px on two pages: on Udayagiri Wooden Cutlery with and without it, on Konark Stone Carving with it. Without it words stood one to a line in a column of about 60 px; with it the figures read as designed.
- From the same last reading: the openings of chapters are evenly spaced, and labels stand clear of the lines beside them.
- A last reading of the pages in a browser at 1024 and 1440 px led to these changes in the shared stylesheet: the craft's name in the header shortens where room is short and no longer lies under the wordmark; the list of sources flows in columns from 768 px on, where one column could stay empty; and the thin line of each source stands below its link "Open the source", no longer through it.

The page as released:

Page: a314565d93558b5a
