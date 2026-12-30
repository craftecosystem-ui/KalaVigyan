# Sending order

356 facts, in the order of sending. Of the 371 first prepared, 1 stayed as it was, 346 were narrowed or reworded, 24 were dropped; the 9 added later are mended too (347 + 9 = 356).

## The files

| No. | File | Facts | What | Quote with a word my copy splits |
|---|---|---|---|---|
| 1 | `to-send/01.json` | 18 | the body, the year; six facts of trial 2 stood here |  |
| 2 | `to-send/02.json` | 20 | place and water |  |
| 3 | `to-send/03.json` | 16 | water, people |  |
| 4 | `to-send/04.json` | 18 | people, history |  |
| 5 | `to-send/05.json` | 16 | history, policy |  |
| 6 | `to-send/06.json` | 19 | policy, trade |  |
| 7 | `to-send/07.json` | 13 | trade, design |  |
| 8 | `to-send/08.json` | 9 | design |  |
| 9 | `to-send/09.json` | 14 | materials | a-g24-13, a-g23-05, a-g01-04, a-g24-08, a-g60-10 |
| 10 | `to-send/10.json` | 10 | process | c-g57-04 |
| 11 | `to-send/11.json` | 10 | process, block and cloth | a-g16-03, a-g60-08, a-g22-02, a-g23-01 |
| 12 | `to-send/12.json` | 9 | colour | a-g05-01, a-g10-02, a-g01-01, a-g24-02 |
| 13 | `to-send/13.json` | 6 | colour | a-g23-02 |
| 14 | `to-send/14.json` | 5 | the paste of SA Fab, which its own quotes name |  |
| 15 | `may-fail.json` | 32 | tables, facts with two sources, large archive.org files, quotes in Hindi |  |
| 16 | `named-source-1.json` | 5 | one source's own word: five as a trial |  |
| 17 | `named-source-2.json` | 78 | one source's own word: makers, sellers, single persons |  |
| 18 | `last-r2.json` | 19 | the survey of 80 workers; only when the old 01.json is cleared |  |
| 19 | `unreadable-source.json` | 39 | hold back: the server could not read these pages |  |

- **Do not send** `split-words.json`: it only lists spellings.
- **Split words.** The files hold the whole word. If the server does not find such a quote, `split-words.json` has it as my copy reads.
- **One maker's word.** What Studio Bagru, SA Fab, Shilpa Kala Nidhi, Daughters of India, Unnati Silks, Mehera Shaw, Jai Texart or Anaprinta says of the craft stands under that name. The name is mostly in the source's title, not in the quote, so a dry run by `read_source` will refuse it; the real sending shows the judge the title.
- **Small groups.** Shares carry the number of people asked: 80 workers in 14 units, 47 women, 17 artisans of Bagru, 49 in both towns.
- **Not certain.** The server uses newer readers (pypdf 7.4, trafilatura 2.4) than the ones here (7.1, 2.3.1). A quote may still differ by a space. adventure.com and yourstory.com, held back in `unreadable-source.json`, are worth one `read_source` each: only the older reader here failed on them.

## What to do

1. Work in a session where the KalaVigyan tools are signed in, with the owner's word to send.
2. Send `01.json` to `14.json` first, then `may-fail.json`, then `named-source-1.json`; if that trial passes, `named-source-2.json`. **Leave `last-r2.json`** until the twenty facts sent on 30 December are settled, and **leave `unreadable-source.json`** until the server can read those pages.
3. Pass each file as the arguments of `propose_facts`. Note each `proposal_id` and ask `get_proposal` until it is done. Write what was published and refused beside the file's row. Commit.

## If something stops

- **Hourly limit.** An account may send 30, 60 or 150 facts an hour, by its tier; professors and admins have no limit. Facts over the limit are refused one by one. Send the same file again in the next clock hour: a fact already taken is known by its key and is not added twice. At 30 an hour the whole order takes about thirteen hours.
- **A fact is refused.** Do not weaken it to get it through. If the quote was not found, open the source and copy the words as the server reads them. Give the mended fact a new key (add `-r2`), for a key once used returns its old answer. If the reason is another, write key and reason in `research-gaps.md` and go on.

## What the gate wants

Learnt from twenty refusals and three dry runs on 30 December 2026.

- Every claim in the statement stands in the words of its own quotes, best in one quote. The judge does not join two quotes into a claim neither makes.
- The subject, the place and every figure are in a quote. The year of a paper is not, so it stays out.
- The source is not named in the statement unless a quote or the title names it. One person's opinion keeps the name.
- A "not" in the statement needs one in the quote. A limit in the quote (some, about, mostly) stays in the statement.
- The quote is the server's own text: a table's rows carry `|`, its headings stand in the server's order, and picture captions are often not read at all.
- Check before sending by running `backend/app/fetcher/extract.py` on the saved page and `app.research.quotes.occurs_in_key` on each quote, with the library versions of `backend/uv.lock`. An older pypdf splits words.
- KalaVigyan's own `/voices` pages cannot be read by the server, so the interview facts wait.

## Never send

`held-back-b.json` and `held-back-c.json`. The `proposals-*.json` files are the lanes' own first records; the wording that counts is in `to-send/`.

## Afterwards

Three figures stand ready in `waiting/`; its README says which files they need. Run the settle pass, then `stitch.mjs --fetch`, and build the figures that `state.md` says are waiting.
