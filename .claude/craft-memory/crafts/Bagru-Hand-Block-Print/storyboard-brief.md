# Bagru Hand Block Print: the storyboard brief

You design this page. You do not build it. Work in the working copy you were given, on branch `craft/Bagru-Hand-Block-Print`, and write only in `.claude/craft-memory/crafts/Bagru-Hand-Block-Print/`. Work alone: no subagents and no forks.

## Read first

1. `.claude/skills/kalavigyan-craft-monograph/SKILL.md`, `.claude/craft-memory/ground-rules.md`, `.claude/craft-memory/lessons.md`, and `people-rule.md` beside this file, which overrides them on people.
2. Bidriware's storyboard, `research-gaps.md`, `research-brief.md` and `pictures.md` for the form; then the figure lists of the storyboards of Agra Marble Inlay, Bamboo Root Carving, Sanganeri Hand Block Printing and the chapters of Kutch Ajrakh (`frontend/public/monographs/`). Take the thinking, never the design. Sanganeri and Ajrakh are kin already live: list what they show, and repeat no figure of theirs.
3. The chapter counts: `node .claude/craft-memory/tools/chapter-counts.mjs <Slug>`.
4. What is held: `get_page` for `Bagru-Hand-Block-Print` with parts ["brief"], following its cursor; then `get_facts` for the central facts; `list_field_photos`. Dabu-Hand-Block-Printing is a separate craft: read its brief too, and note any fact it holds, since a duplicate is refused.

## The starting angle

Bagru prints blind. The alum paste is nearly colourless and the mud hides the cloth; what the printer sees at the table is not what the cloth will be. The black comes at once, on contact with the harda in the cloth. The red comes only in the bath, where one dye turns red on alum and black on iron. The blue comes in the air. The pale lines come when the mud is washed off, veined where it cracked. And the ground stays cream, because the harda stays in it, where Sanganer's is white.

So the page's signature could be one working cloth: the reader prints, muds, dips, dyes and washes it in the order they choose, and each pixel's colour follows from what lies on it, by cited rules only. Other figures may be close-ups of that same cloth. Test this angle against the facts and against what Sanganeri and Ajrakh already do; if a better one is there, take it and say why.

## Write

- **`storyboard.md`**: everything the skill's Storyboard step lists: the story; the chapters paired with Ajrakh's, Agra's and Bamboo's; every figure with its one fact, fact ids or gap, form, what the reader does, its layout at 360, at 1440 and on paper, and its fallback if research fails; the homes; the targets by chapter; the labelled photographs; the fixed figure ids; and the ideas no earlier page had. Few, strong, bespoke figures beat many ordinary ones. Label real photographs, never traced objects.
- **`research-gaps.md`**: every gap with its chapter, home figure, field, lane and likely sources, split into three research lanes that share no source and no fact, each with its proposal key prefix (`bgr-a-`, `bgr-b-`, `bgr-c-`) and its target of facts and works. HEALTH, GEOLOGY, CLIMATE, ECOLOGY and PHYSICS need filling with facts about Bagru, its dyers, its water and its paste.
- **`research-brief.md`**: the rules those lanes follow, adapted from Bidriware's to this craft.
- **`pictures.md`**: the picture slots, each with real candidates: page address, author, licence, pixel size and what it shows. Open each candidate's own page to confirm its licence and that it shows Bagru work. Download nothing yet.

## Limits

- Propose no facts in this phase; the research lanes do that. A fact id you cite must be one you read. Mark any claim you know but have not sourced as a gap, never as a fact.
- WebSearch: at most 25 calls. KalaVigyan source reads: at most 40; 480 an hour are shared.
- No local builds, dev servers or browsers. Node and git are there: `export PATH=/d/agent/work/tools24/node:$PATH`; with a `<rev>:<path>` in Git Bash, set `MSYS_NO_PATHCONV=1`.
- Commit as you finish each file (`ankits1802 <ankits1802@gmail.com>`, already set in this copy), with a plain message, no trailers of any kind and no mention of an assistant, and push to `craft/Bagru-Hand-Block-Print` only. Open no pull request.
- Finish by adding your row to the Runs table in `state.md` and setting the phase to `RESEARCH`.
- No path of this machine, no key and no private name in any committed file.

Return at most 300 words: the story in three sentences, the chapter and figure counts, the signature figure, the three strongest new ideas, the biggest research risks, and anything only the owner can supply.
