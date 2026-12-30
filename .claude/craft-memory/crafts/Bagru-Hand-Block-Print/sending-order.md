# Sending order

380 facts in 20 batches: lane A 93, lane B 102, lane C 176, and 9 added on 30 December 2026 (batch 20). Nothing has been sent. The chapters that wait most come first.

## What to do

1. Work in a session where the KalaVigyan tools are signed in. Check with one `read_source` call: if it answers 401, stop and ask the owner to sign in.
2. Take the lowest batch with no date in the last column. Pass the whole file as the arguments of `propose_facts`: it holds one key, `facts`.
3. Read the answer. Note each `proposal_id`, then ask `get_proposal` until it is done. Write the date and the number published and refused in the last column. Commit.
4. Go on to the next batch.

## If something stops

- **Hourly limit.** An account may send 30, 60 or 150 facts an hour, by its tier; professors and admins have no limit. Facts over the limit are refused one by one. Send the same file again in the next clock hour: a fact already taken is known by its key and is not added twice. At 30 an hour the whole order takes about thirteen hours.
- **A fact is refused.** Do not weaken it to get it through. If the quote was not found, open the source and copy the words as the server reads them. Give the mended fact a new key (add `-r2`), for a key once used returns its old answer. If the reason is another, write key and reason in `research-gaps.md` and go on.
- **A year is refused.** Some statements name the year of a web page. The server reads that year from the page's own date. If it does not, take the year out of the statement; the source still carries it.

## Never send

`held-back-b.json` and `held-back-c.json`. The `proposals-*.json` files are the lanes' own records of the same facts: change a fact there and in its batch.

## Afterwards

Three figures stand ready in `waiting/`; its README says which batches they need.

Run the settle pass, then `stitch.mjs --fetch`, and build the figures that `state.md` says are waiting.

## The batches

| No. | File | Facts | For the chapters | Keys | Sent, published, refused |
|---|---|---|---|---|---|
| 1 | `to-send/01.json` | 20 | body | `c-g53-01` to `c-g55-04` | |
| 2 | `to-send/02.json` | 20 | body, ground, colour | `c-g55-05` to `a-g01-06` | |
| 3 | `to-send/03.json` | 20 | ground, colour, water, place | `a-g01-07` to `b-g33-03` | |
| 4 | `to-send/04.json` | 20 | water, place | `b-g33-04` to `b-g35-09` | |
| 5 | `to-send/05.json` | 20 | water, place | `b-g35-10` to `b-g29-03` | |
| 6 | `to-send/06.json` | 20 | water, place, market | `b-g29-04` to `c-g64-05` | |
| 7 | `to-send/07.json` | 20 | market, people | `c-g64-06` to `c-g58-07` | |
| 8 | `to-send/08.json` | 20 | people | `c-g58-08` to `c-g71-02` | |
| 9 | `to-send/09.json` | 20 | people | `c-g71-03` to `c-g66-10` | |
| 10 | `to-send/10.json` | 20 | people, table, mud | `c-g67-01` to `a-g05-03` | |
| 11 | `to-send/11.json` | 20 | table, mud | `a-g05-04` to `a-g15-03` | |
| 12 | `to-send/12.json` | 20 | table, mud, order, colour, reading | `a-g15-04` to `a-g20-02` | |
| 13 | `to-send/13.json` | 20 | order, colour, reading | `a-g20-03` to `c-g69-02` | |
| 14 | `to-send/14.json` | 20 | order, colour, reading, history, year | `c-g69-03` to `b-g43-16` | |
| 15 | `to-send/15.json` | 20 | history, year | `b-g43-17` to `b-g39-07` | |
| 16 | `to-send/16.json` | 20 | history, year | `b-g40-01` to `c-g75-02` | |
| 17 | `to-send/17.json` | 20 | history, year, cloth, kin, place | `c-g75-03` to `a-g60-12` | |
| 18 | `to-send/18.json` | 20 | cloth, kin, place | `a-g60-13` to `c-g70-09` | |
| 19 | `to-send/19.json` | 11 | cloth, kin, place | `b-g51-01` to `b-g30-04` | |
| 20 | `to-send/20.json` | 9 | year, place, people, mud, body | `d-g80-01` to `d-g80-09` | |
