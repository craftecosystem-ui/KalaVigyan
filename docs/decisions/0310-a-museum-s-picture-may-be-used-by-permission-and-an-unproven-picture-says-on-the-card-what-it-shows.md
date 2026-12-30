# 0310. A museum's picture may be used by permission, and an unproven picture says on the card what it shows

A card's listed picture may be a museum's own photograph that KalaVigyan uses by permission. Its credit
says "used by permission", never a licence, and gives the object number and the artist where one is
recorded. A picture that is not proven to show its craft carries a visible line that says what it shows.

Date: 2026-12-30. Status: accepted (the owner, 2026-12-30: the requests were reviewed and permission is
there). It amends [decision 0309](0309-crafts-stand-in-one-order-everywhere-pages-built-by-hand-then-populated-then-the-rest.md)
(item 10) and [decision 0258](0258-kalavigyan-is-non-commercial-so-nc-and-nd-terms-are-shown-on-its-pages-nc-never-leaves-them-and-nd-is-never-cropped.md)
(item 2, the V&A's terms, for these pictures only). Amended by
[decision 0313](0313-a-listed-picture-may-stand-under-the-government-open-data-license-india-and-two-more-museum-pictures-are-used-by-permission.md) (two pictures more).

| For | Read |
|---|---|
| The pictures, their words and their credits | `frontend/lib/craftPictures.json` |
| The credit line | `frontend/lib/cardPicture.ts` |
| What may leave the site in a share card | `frontend/lib/server/builtPageCard.ts` |
| Every decision, by group | [README.md](README.md) |

## Context

Most crafts had no picture. The Victoria and Albert Museum, London, holds good pieces of many of them.
Its published terms are not an open licence, and the owner has its permission for these pictures. For
some crafts the best picture found does not prove the place or the craft: a tabla maker of Amritsar for
Banaras Tabla, a carpet of Mirzapur for Bhadohi.

## Decision

1. A listed picture's `licence` may be `used by permission`. Then `licenceUrl` is empty, `objectNumber`
   is given and the page address is the museum's page of the object. The permission's own terms and date
   are not in this repository, so nothing more is claimed about them.
2. The credit reads "Photo: © Victoria and Albert Museum, London, used by permission, IS.28-2015".
   Where the museum records who made the piece, "Work:" and the name stand before it. The permission
   covers the works of Raghupathi Bhat, of Jonnalagadda Gurappa Chetty and of Swati Kalsi for Jiyo!.
3. A picture used by permission does not leave the site: no share card carries it.
4. The copy is made from the largest file the museum's open picture service gives, and is at most 960 px
   wide like every other. A black edge or colour scale of the scan is cut off, and the credit says
   "cropped". Nothing is enlarged.
5. A picture whose place, maker or craft is not proven may be used when `note`, the line on the card,
   says plainly what it shows and what is not known. This includes three pictures of a recognisable
   person at work or playing (Banaras Tabla, Bodo Sifung, Pokaran Pottery), named by the owner; the rule
   of 0309 holds for all others.
6. A shelf's large first card never holds a picture with a `note`. The first craft of the shelf's best rank
   with a sure picture leads (item 8 of 0309); without one, the first craft whose card carries no note.
   The others keep their ordinary card and their line.
7. One picture may stand for two crafts when it truly shows both: the Nirmal gaming box, for Nirmal
   Paintings and, with its note, for Nirmal Furniture; the black pots of Nizamabad, for Black Pottery and
   for the page of Nizamabad black pottery.

## Pictures the museum's service offers at 768 px only

A larger file from the museum can take the place of each: put it in `public/craft-pictures/` under the
same name and correct `width`, `height` and `changes`.

| Craft | Object |
|---|---|
| Kasuti Embroidery | IS.28-2015 |
| Srikalahasthi Kalamkari | IS.1-1983 |
| Sujini Embroidery Work of Bihar | IS.21:1, 2-2012 |
| Wooden Block Making | IS.24:1,2-2015 |
| Conch-Shell Craft | IS.458:1&2-2019 |
| Jadopatia Painting | IS.40-1987 |
| Pearl Jewellery | IS.95-2019 |
| Ganjifa Cards of Mysore | IS.472:60-1993 |
| Kolhapuri Saj | IS.592-2019 |

## How this record is kept true

It is not edited after acceptance except to mark it superseded: a later choice is a new record that names
this one. `frontend/e2e/craft-classes-unit.spec.ts` holds its rules.
