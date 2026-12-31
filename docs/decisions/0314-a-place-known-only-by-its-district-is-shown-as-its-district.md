# 0314. A place known only by its district is shown as its district

The "why here" figure drew a village that is known only by its district as a dot in the middle of the
district, and repeated the values measured there under each village's name. Such places now stand
together under their district, which is drawn with its outline.

Date: 2026-12-31. Status: accepted (the lead's brief of 2026-12-31, after all 121 places on 19 craft
pages were found on the middle of their district). It builds on
[decision 0153](0153-rivers-named-groundwater-loaded-and-region-values-chosen.md) and
[decision 0205](0205-a-page-measured-on-a-slowed-phone-held-to-its-budget-and-heavy-kinds-loaded-near.md).

| For | Read |
|---|---|
| The rule that joins places into entries, and the words | `frontend/lib/placeGroundEntries.ts` |
| The outlines the server adds | `frontend/lib/server/groundOutlines.ts` |
| The figure | `frontend/components/map/place-context/GroundFigure.tsx` |
| Where a place's point comes from | `backend/app/services/place_ground.py` (`_located`) |
| Every decision, by group | [README.md](README.md) |

## Context

A `CraftLocation` with precision `DISTRICT` has no point of its own. The ground is then measured from
`AdminDistrict.centroid`. The data said so in `precision`; the page did not. On 18 pages two or more
villages shared one point and seven to nine equal values, so the figure looked more exact than it is.

## Decision

1. **One entry for one district.** Places with precision `DISTRICT` are joined when their district,
   state, point and every value are equal. The entry is headed "Kachchh district" and lists each place
   with its roles and its source, also a place that bears the district's own name. Values that differ are
   never joined.
2. **A place with a point of its own stays by itself.** The figure reads only `precision`. As soon as a
   place has a point it leaves its district's entry, with no other change.
3. **On the map a district is a district.** It has the terracotta outline and the 45° hatch, and a small
   cross at its middle. If the outline is missing, a hatched square stands there. The dot is kept for a
   place's own point.
4. **The outline comes with the figure.** The server finds it in `district-shapes.json` by the district's
   middle and sends only the outlines the figure needs, under `outlines`. Nothing stored changes.
5. **Each value says where it is from.** Elevation, river, lake and deposits: "Measured from the middle of
   the district". A reading says it by its `stat`: `DISTRICT_MEAN` "Mean over the district", `SHARE`
   "Share of the district's mapped area", `NORMAL` "Climate normal of the district". It does not say "the
   whole district", because the soil grid leaves out built-up land, water and rock, and the cover share is
   of the mapped area. A place with its own point has the same line, since these readings are the
   district's there too.
6. **The map of India follows.** `/map/crafts` names such a point after the district and lists its places;
   `/map/ground` carries `precision`, so the panel says what it measured from.
7. **A town is named once.** Two records of one district whose names differ only by another name in brackets
   ("Machilipatnam", "Machilipatnam (Masulipatnam)") are shown as one town, with the roles and the source
   of each.
8. **The water is called large.** Natural Earth 1:10m holds the larger rivers and lakes only, so the label
   is "Nearest large river" and the source line says what is left out. The values are unchanged.

## What stands once instead of several times

Printed under each village, the values claimed a measurement at the village that nobody made: all were
measured at the middle of the district. Each value is kept once, under its district, with every name, role
and source beside it. The values are elevation, river, lake, deposits, soil, tree cover, cropland and, where
the craft has it, rainfall. Counted from the live data on 31 December 2026:

| Page | District | Before | Now | Places |
| --- | --- | --- | --- | --- |
| Aranmula-Kannadi | Pathanamthitta | 3 times | once | Aranmula, Malakkara, Mallapuzhacherry |
| Bagh-Prints-Of-Madhya-Pradesh | Dhar | 4 times | once | Bagh, Dhar, Kukshi, Manawar |
| Bagru-Hand-Block-Print | Jaipur | 4 times | once | Bagru, Jahota, Jairampura, Kaladera |
| Bareilly-Cane-Bamboo-Craft | Bareilly | 2 times | once | Bareilly, Fatehganj (Purvi or Pashchimi not stated) |
| Bastar-Dhokra | Kondagaon | 5 times | once | Barkai, Bhelwapadarpara, Dahikonga, Karanpur, Kondagaon |
| Channapatna-Toys-Dolls | Ramanagara | 2 times | once | Channapatna, Neelasandra |
| Dabu-Hand-Block-Printing | Jaipur | 2 times | once | Bagru, Kaladera |
| Firozabad-Glass | Firozabad | 10 times | once | Agra Road, Ashafabagh, Coal siding, Dholpura, Firozabad, Jasrana, Makkanpur, Raja ka Taal, Station Road, Urmara |
| Ghurni-Clay-Doll-Craft | Nadia | 8 times | once | Bhatjangla, Ghurni, Halder Para, Kalipur, Krishnanagar, Pal Para, Rathtala, Sandhya Para |
| Krishnanagar-Terracotta | Nadia | 8 times | once | Bhatjangla, Ghurni, Halder Para, Kalipur, Krishnanagar, Pal Para, Rathtala, Sandhya Para |
| Kutch-Ajrakh | Kachchh | 3 times | once | Ajrakhpur, Dhamadka, Khavda |
| Machilipatnam-Kalamkari | Krishna | 6 times | once | Kappaladoddi, Machilipatnam, Machilipatnam (Masulipatnam), Mallavolu, Pedana, Polavaram |
| Madhubani-Paintings | Madhubani | 6 times | once | Jitwarpur, Madhubani, Rahika, Ranti, Rasidpur, Simri |
| Mud-Mirror-Work-Lippon-Painting | Kachchh | 5 times | once | Bhirandiara (Ramdevnagar), Bhujodi, Gandhi Nu Gam, Hodko, Kachchh |
| Mysuru-Stone-Carving | Mysuru | 2 times | once | Mysuru, Somanathapura |
| Orissa-Pattachitra | Puri | 3 times | once | Dhandasahi, Puri, Raghurajpur |
| Tikuli-Painting | Patna | 4 times | once | Danapur, Digha, Gai Ghat, Patna |
| Uttarakhand-Ringal-Craft | Rudraprayag | 5 times | once | Akhodi, Bhanaj, Machkandi, Mansoona, Rudraprayag |
| Uttarakhand-Ringal-Craft | Bageshwar | 3 times | once | Bageshwar, Shama, Supi |
| Uttarakhand-Ringal-Craft | Pithoragarh | 7 times | once | Balakuncha, Bhainskot, Guptari, Jaiti, Kothera, Namik, Pithoragarh |
| Uttarakhand-Ringal-Craft | Chamoli | 5 times | once | Bedu Mathal, Chamoli, Khal, Kiruli, Pipalkoti |
| Uttarakhand-Ringal-Craft | Uttarkashi | 3 times | once | Bharangaon, Gajoli, Uttarkashi |

Meghalaya-Stone-Carving has three places in three districts, so nothing is joined there.

## Consequences

- Kutch Ajrakh's approved page holds a captured copy of the figure. It has to be captured again whenever
  the figure or its places change (`docs/RUNBOOK.md`).
- A declared timeline map may still place a mark at a district's middle (`timeline_map_places.py`). It
  shows no measured values, and it names the place in its author's words.

## How this record is kept true

It is not edited after acceptance except to mark it superseded: a later choice is a new record that names
this one. `frontend/e2e/ground-district-unit.spec.ts` holds its rules.
