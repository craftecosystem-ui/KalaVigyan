# 0313. A listed picture may stand under the Government Open Data License - India, and two more museum pictures are used by permission

A card's listed picture may stand under the Government Open Data License - India (GODL). Its credit gives
the provider, the source and the licence. Two more pictures of the Victoria and Albert Museum, London, are
used by permission.

Date: 2026-12-31. Status: accepted (the owner, 2026-12-31: the authority for these pictures is there, for
the Government of India's open data licence too). It amends
[decision 0310](0310-a-museum-s-picture-may-be-used-by-permission-and-an-unproven-picture-says-on-the-card-what-it-shows.md)
(two pictures more) and stands beside
[decision 0211](0211-a-picture-from-a-shop-a-stock-agency-or-an-auction-is-not-shown.md) and
[decision 0258](0258-kalavigyan-is-non-commercial-so-nc-and-nd-terms-are-shown-on-its-pages-nc-never-leaves-them-and-nd-is-never-cropped.md),
which already reads GODL-India as an open licence.

| For | Read |
|---|---|
| The pictures, their words and their credits | `frontend/lib/craftPictures.json` |
| The licences a listed picture may have | `frontend/e2e/craft-classes-unit.spec.ts` |
| The licence itself | [the Gazette notification](https://data.gov.in/sites/default/files/Gazette_Notification_OGDL.pdf) |
| Every decision, by group | [README.md](README.md) |

## Context

The list of licences for the cards' pictures held only CC0, the public domain, CC BY and CC BY-SA. A
fitting picture of the dolls of Jhabua, published by the Press Information Bureau, was left out for that
reason alone. The museum's pieces of Karuppur and Rajasthan were left out because they need permission.

## Decision

1. A listed picture's `licence` may be `Government Open Data License - India (GODL)`. Then `licenceUrl` is the
   Gazette notification.
2. The licence asks for the provider, the source and the licence to be named, with the address of the
   work. So `author` names the ministry or office, "Government of India", the year and the Press Information
   Bureau's number where there is one, and `pageUrl` is the picture's own page. Nothing on the card
   suggests that the Government endorses this site.
3. The first such picture is that of Jhabua Adivasi Dolls.
4. By permission, credited as decision 0310 says, and shown uncropped: Karuppur Kalamkari Paintings
   (LOAN:ROYAL.453, on loan to the museum from the Royal Collection) and Molela Clay Work (IS.3-1983, whose
   note says that the museum does not name Molela).
5. A figure from Bastar in the same museum (O66546) is cast brass, so Bastar Terracotta keeps its drawing.

## How this record is kept true

It is not edited after acceptance except to mark it superseded: a later choice is a new record that names
this one. `frontend/e2e/craft-classes-unit.spec.ts` holds its rules.
