# Lane B notes: place, water, past

Read on 30 December 2026. The facts are in `proposals-b.json`: 112 facts from 36 works, in six batches.
Nothing has been sent. The key of each fact holds its gap: `bgr-b-g33-01` is the first fact for G33, and it serves the figure that `research-gaps.md` gives for that gap.

**Keys not in use:** `g28-04` (the distance is held already), `g39-04` and `g40-02` (figures for the district as a whole, which come from D1), `g43-08` (Erskine 1908 repeats the census report of 1903). Their numbers stay empty, so no other key moves.

How the quotes were checked, on this laptop, against the files fetched on that day:

- Each quote was found in the plain text by the repository's own matcher (`backend/app/research/quotes.py`).
- The PDF sources were read a second time by the repository's own PDF reader (`backend/app/fetcher/pdf.py`), and every text was cut where the server cuts it, at 1,000,000 characters. All quotes were still found.
- Every figure in a statement stands in one of its quotes, by a plain search. The server's own figure rule (`unsupported_figures`) was **not** run, because it needs a package this laptop does not have.
- Web pages were **not** read with the server's own page reader, for the same reason.
- The server has not judged any fact, and no GitHub run was started.

**Short of the target.** The lane was asked for 140 facts from 46 works. The open sources give 112 from 36. The rest would be general facts, or copies of facts already held.

## Second reading, 30 December 2026

Read by the craft's first helper against the 36 sources, fetched again. All quotes were found. 102 facts are ready, 5 are set apart in `held-back-b.json`, 5 are dropped (the list is at the end of `proposals-b.json`).

- **Dropped as repeats:** g51-03 (held already in `37cbbf7a` and `d56aaeea`), and g38-01, g39-03, g47-01, g47-02 (in lane C, from the same pages).
- **Kept:** g29-04. The clay as a reason to come, the Raiger community and the move from Jaipur are in no held fact.
- **Held back:** g51-02, g51-04, g51-05 and g50-06 do not speak of Bagru. g34-03 calls the ground water healthy with no test shown.
- **Hendley, page 49 (g43-03):** no fact of lane A or C repeats it.
- **The well at Kaladera:** g33-01 to g33-05 now say that the name Kaladera2 has another site number and longitude from the book of 2018-19, so it may be two wells. The rows with both numbers are in the quotes. Never draw one line through 2015 to 2023.
- **Treatment plant (g37-03):** seen in a picture of page 5; the figures stand under the park's name.
- **Said less, or more exactly:** g29-02, g33-11, g35-01 to g35-04, g35-08, g40-04, g43-12, g50-05. **Quotes made fuller:** g35-08, g35-09, g36-03, g36-04, g43-07, g43-18, g49-02, g50-01.
- **Lanes A and C too:** three figures that no quote states were taken out (a-g10-04, c-g62-01, c-g63-11), and the year where the server may not find it (a-g15-02, a-g60-05, c-g58-03, c-g63-12, c-g64-06, c-g65-01, c-g71-13, c-g75-03). The server's own figure rule was still not run: it needs the package `pint`, and nothing is installed on this laptop.

## Gaps

| Gap | State | What there is |
|---|---|---|
| G28 | Closed | Census of 2011, wards, area. The distance from Jaipur is held already |
| G29 | Part | When the river dried. No source gives its course or catchment |
| G30 | Part | The Thakur, his clan, the fort and the battle of 1748. Nothing new on Bagora island |
| G31 | Part | Two named wells at Bagru and Bagru Rawan, depth and kind of ground. No layer by layer log |
| G32 | Not found | Nobody says where the black clay is dug, how far off, or by whom |
| G33 | Closed for Kaladera | One government well, 2015 to 2023. For Bagru only its block (2011) and one printer's words (2015) |
| G34 | Part | Fluoride and iron for the block, one full reading for Kaladera. No test of a named Bagru well |
| G35 | Closed | Tables of 2013 (B3) and the ranges printed in 2017 |
| G36 | Part | Where the used water goes, and a wheat trial. No measured soil |
| G37 | Part | The textile park's plant. No plant is shown for the old town |
| G38 | Not found | No litres for a metre at Bagru. One fact on the number of washes stands in its place |
| G39 | Part | Rain by block, 2001 to 2010, for Sanganer and Govindgarh. The monsoon stops the work; no source names the months |
| G40 | Part | Evaporation the air could take, dust. No source gives drying hours |
| G41 | Part | Shisham only |
| G42 | Not found | No kind or weight of wood. One fact on the boiling stands in its place |
| G43 | Closed | Hendley 1886, Constable 1898, the census report of 1903, Erskine 1908, the Album of 1935, Satya Prakash 1954, Saraf 1982, the district gazetteer |
| G44 | Part | One dated skirt |
| G45 | Closed | Weave, block, size, ground, doubt about the pink |
| G46 | Part | Only through a caption in Impart's encyclopedia; the museum's own record was not opened |
| G47 | Part | Gardeners, widows and middle-aged women, from one report. No pattern book |
| G48 | Not found | No dated mud resist piece tied to Bagru that is older than Penn's |
| G49 | Part | The legend of two royal families. Isarda is not named in anything new that I could read |
| G50 | Part | Al and madder in Hendley, aniline by 1954, acramine and rapid fast in the gazetteer. No year of arrival |
| G51 | Closed in part | Ahmedabad, Sind, Gujarat and Kathiawar, Kaladera. No museum recipe page |
| G52 | Not found | No five open pictures for each town |

## Doubts to weigh before sending

- **Kaladera2 may be two wells.** Its number is W271110075402501 at 75.67 east up to the book of 2017-18, and W271110075381601 at 75.64 east from 2018-19. The depth (70 m), the height (463 m) and the name stay the same. Say so before drawing one line through 2015 to 2023.
- **Kaladera2's mean.** On page 113 of the 2022-23 book the heads over the last four columns begin with January, but the figures begin with May (61.85 less 44.77 is 17.08). The fact gives only the two levels, not the difference.
- **Copies, not second witnesses.** Erskine's lines of 1908 on cheap imitations follow the census report of 1903, and his praise follows Hendley. Satya Prakash (1954) spells the town Bagru, Bagroo and Begru, so parts may be taken from an older text; his facts say "an article of 1954 says", not "in 1954".
- **The gazetteer's numbers for Bagru** rest on a survey of Jaipur's industries printed in 1973, which its note cites.
- **Saraf's figures** carry no year. The library dates the book 1982; the scan's text does not print it.
- **The treatment plant list** has no date of issue. The newest date in the newsletter is March 2022.
- **g51-03** is close to held fact `37cbbf7a`, also on Kaladera's paste. It adds wheat and the wooden block, from another source. Drop it if the two are judged the same.
- **g29-04** overlaps the held facts on why the printers came to the Sanjaria. New in it are the clay and the Raiger community.
- **The fluoride row** gives no unit; the fact says so by leaving it out.

- **Kaladera readings (G33).** The well is `Kaladera2`, Govindgarh block. Each row was read in the text and again by eye in a picture of the page. The four columns are May, August, November and January. The well is 70 m deep and the water stood at 63.66 m in January 2023. A second well, `Kaladera`, has one reading in the book of 2014-15. The 60 feet to 600 feet in the gap list was not found anywhere.
- **Kaladera and Kala Dera** are the same place in two spellings. The campaign group's figures come from its own release on government data. They stop in August 2009 at 35.12 m; the government book starts at 48.04 m in November 2014. They may be different wells, so do not join them in one line.
- **The printer's 110 to 115 feet (2015)** is a spoken figure. It is about 34 m, less deep than the "more than 40 m" given for most of the block in 2011.
- **Sanganer block.** The water board's list of wells puts Bagru's well in that block. "Worst affected by fluoride" is said of the block, not of Bagru.
- **B3 disagrees with itself.** The summary says July, August and September; the tables say June, July and August. pH is 7.1 to 8.6 in one place, 6.9 to 8.6 in another, 6.7 in Table 1. Dissolved solids are 80 to 318 in the text and 223 to 2612 in the tables. Conductivity for the clean sample is as high as for the effluent. The facts use the tables only.
- **The 2017 wheat paper disagrees with itself too.** pH is 2.0 to 8.12 in the summary, 7.5 to 7.8 in the text, with 4.46 for harda. Conductivity is 3.57 to 5.80 in the text and 3.51 to 15.07 in Table 1. The lowest hardness is 186 in the text and 230 in the table. Chloride is mg/L in the text and mg/ml in the table. It calls the ground water healthy, but shows no test of it on its own. The wheat trial ran in dishes, not in fields.
- **2015 report and 2017 paper on watering fields.** The report says the dyes do no harm to soil. The paper says untreated water must not be used. Show both or neither.
- **Treatment plant.** B3 (2014) asks for a common plant, the Textile Commissioner's paper says none exists, and the board's newsletter lists one for the textile park. These agree only if the park is kept apart from the old town. In the newsletter the plant's figures stand below the name; I joined them by eye on page 5. The Commissioner's paper has no date; it cites a report of May 2002.
- **Population.** The census figures for 1991 and 2001 are 15,509 and 22,092 on citypopulation.de (boundaries of 2011). The research plan of 2010 prints 18,868 and 26,534. Only 2011 is proposed. The 2015 report speaks of 50,000 people. The site census2011.co.in is a copy of the census, not the census itself.
- **When the river stopped.** 1981, the 1980s, and "20 years ago" in 2014 do not agree. The last may be copied from an older text.
- **Hendley's river.** He says both towns stand on branches of the Amanisha stream. Held facts name the Sanjaria for Bagru. His fact on the hue speaks of "this river". He gives an ivory hue in French, but the scan spoils the words, so the fact does not name the colour. **Lane A may want this for G01.** The scan's text carries no year of its own; 1886 stands in the title only.
- **Hendley's "very like them"** is not clear about what is alike, and is not used.
- **Satya Prakash 1954.** He writes of Sanganer first. The washing "at Sanganer or Bagroo" is about Jaipur's prints. The aniline fact is about Sanganer.
- **District gazetteer.** The library dates it 1960, which is wrong: the book cites figures of 1976-77 and works of 1984. It prints "lazarine", most likely alizarin; the statement keeps the book's word. "The industry" there may mean Sanganer more than Bagru.
- **Battle of 1748.** Sarkar gives 1 to 7 August. Natwar Singh's book gives 21 August. It is not about the craft; drop G30-02 and G30-03 if the page has no room for them.
- **Census of 1903.** The machine text of the Chhipa row has broken columns, so it was read again by eye in the picture of page 25: 11,553, 13,853, less 2,300. In 1901 the state had just had a famine.
- **Saraf's 6,000** is for four towns together.
- **Penn.** The fold of the weave is given as "1/2 warp-faced S twill"; the wording is odd, so it is kept as it stands.
- **The skirt (G44)** is dated 2009 on the page, which is the date of the picture. "Early 20th century" is in the description.
- **Impart's sari** has the caption's own dating. It is a second-hand record of the Honolulu piece.
- **G51-02, G51-04, G51-05 and G50-06** do not name Bagru as their place. They speak of the resist or of the printers. The gate may find them too general.
- **Old scans** have reading errors. The quotes keep them ("Bagroo", "alizirine", "stickly", "ond"). The address given is the scan's plain text, which is what was checked.
- **Year books** sit on `cgwb.gov.in`, which answered its robots address with an error (403) but serves the files to all.

## Not found, and where I looked

- **G29 course and catchment:** water board reports of 2013 and 2022, seven year books, the district gazetteer, the archive's full-text search. The district report names nine rivers; the Sanjaria is not one of them.
- **G31 layers under the well:** the aquifer report (B2) and the Jaipur Urban report of the water board. The state ground water department's logs were not found open.
- **G32:** B3, Impart, Media India, Adventure, the Commissioner's paper, the archive's search.
- **G36 soil:** a study by Khan, Singh, Upreti and Yadav on Bagru's soil is named in search results. Both addresses gave "not found". Sudesh's plan of 2012 and Mehta's of 2010 list soil tests to be done, with no results.
- **G38:** the Commissioner's paper gives water per 1000 m for Sanganer only.
- **G42:** all sources above, and the district gazetteer on forest produce.
- **G44, G48, G52:** the V&A's open records have nothing under "Bagru". They have dated Sanganer cloths: IS.530-1883 (O481203) and IS.534-1883 (O481202), both on dark grounds, and one from Ajmer, IS.554-1883 (O481186). These are useful to G52 for Sanganer, but they are dark, with no bare white area. Cleveland has nothing under "Bagru". Wikimedia Commons, Cooper Hewitt, the Art Institute of Chicago and the Met refused or closed the reader's search.
- **G48:** V&A IS.67-1972 (O478836) is a block printed, mordant and resist dyed cotton from Gujarat, found in Cairo, 16th to 17th century. Its mud is dirt from the find place, not a resist. Do not use it as an old dabu piece.
- **G49:** the archive's search for Bagru with Isarda gives books on the wars only.

## For the owner: sources that could not be opened

- **B4**, Singh, Bhadauria and Meena, 2024, on Bagru's water: the site's robots rule refuses readers.
- **B5**, the UN Women study of water in hand block printing units: PARI's page shows only the title to a plain reader. Search results say it covers Bagru's treatment plant ("insufficient capacity and inconsistent monitoring"). **This is the best source for G37, G38 and G42. Please ask PARI or UN Women for the file.**
- **Hindustan Times, 20 March 2016**, "In Rajasthan, Bagru craft suffers too": the site refuses readers.
- **Shodhganga 10603/70322**, chapter "Bagru: Origin, History and Development": robots rule refuses readers. Best lead for G30 and G49.
- **Ronald, 2012**, "Patterns of Identity", De Montfort University: the repository turns readers away. Best source for G47.
- **The TERI study of 2008** on Kala Dera's water: only the campaign group's summary was found.
- **Hatanaka, Textile Arts of India, 1993:** a book held for loan only. A search shows that it lists a Bagru skirt and a head cloth "Sanganer or Bagru". A full copy stands in another person's upload; it was opened once in the search, seen to be a copy of the loan book, and not used.
- **Honolulu Museum of Art 3967.1:** the museum's own record.

## Lines for other lanes

Hendley, the gazetteer and Saraf are proposed here only: neither `proposals-a.json` nor `proposals-c.json` used them when I looked on 30 December. The lines below are for reading, not for sending twice.

- **Lane A, G01:** Hendley page 49 on the hue that comes from washing. Media India: the cloth goes into fuller's earth and turmeric. Commissioner's paper, page 7: motifs of Bagru; page 13: "Now almost 80% of the demand of printed goods in Sanganer and Bagru is met from the screen printing."
- **Lane C:** Commissioner's paper, page 18: 150 traditional units and about 1,500 people in Bagru. Media India 2015: 5,000 people print and 10,000 supply and dye; a stole at Rs 800 in the village and nearly Rs 2,000 in Jaipur. Mehta 2010: 250 units. The gazetteer: 80 families and 500 craftsmen. Adventure 2018: a washer spends six hours a day in water. Asian Age, 3 April 2019: vats of 10 to 12 feet.
