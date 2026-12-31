# Craft memory

The shared memory of the custom craft-page builds. It lives in the repository so every machine and every contributor's Claude Code reads and writes the same memory. The procedure is the skill `.claude/skills/kalavigyan-craft-monograph/SKILL.md`.

| File | What it holds | Who changes it |
|---|---|---|
| `ground-rules.md` | The owner's rules for every page | The owner, or the lead with the owner's word |
| `lessons.md` | What past runs learned, as rules for the next craft | Any run, through a small pull request to `main` |
| `queue.md` | The order crafts are taken in | The owner or the lead |
| `crafts/<Slug>/state.md` | One craft's phase, progress, blockers and the usage of each run | The machine holding the craft's `craft/<Slug>` branch |
| `crafts/<Slug>/storyboard.md`, `research-gaps.md`, `research.md`, `review.md` | One craft's design, research and review | The same machine |
| `first-seed-unreviewed.md` | Unreviewed sentences of the first claim seed, as leads for later research, never as facts | Any run that has checked one against its source |
| `runner/` | The nightly runner script and its setup | The lead |
| `template/` | What a new page starts from besides the best live page's frame and stitch: the chapter contract `chapters/README.md`, and `frame-additions.css` for its frame | The lead |
| `tools/` | Scripts the phases use: `chapter-counts.mjs` counts a stitched page's cited sentences, works and figures by chapter, for the storyboard's targets | The lead |

A craft's files are committed on its own `craft/<Slug>` branch and reach `main` by auto-merge when its own review passes and CI is green. The shared files (`ground-rules.md`, `lessons.md`, `queue.md`) change on `main`.
