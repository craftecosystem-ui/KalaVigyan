# Setting up a machine for the nightly craft run

Do this once per machine. The same steps let a contributor run it on their own machine, under their own accounts.

1. **Install** Git, the GitHub CLI (`gh`), Node.js and Claude Code. Clone `craftecosystem-ui/KalaVigyan`. The script expects it at `C:\dev\IIT\science-behind-craft`; pass `-Repo` otherwise.
2. **Sign in to Claude Code** with the account that will run the nights (the owner's nightly machine uses its own account): run `claude`, then `/login`.
3. **Add the KalaVigyan MCP server and sign in once.** Run:

   ```
   claude mcp add --transport http --scope user kalavigyan https://d89rsltpszebp.cloudfront.net/api/mcp
   ```

   Then, in `claude`, run `/mcp` and authenticate with a KalaVigyan account that may contribute. A connection lasts a year from its last use (decision 0255).
4. **Sign in to GitHub** with `gh auth login`, as an account with push access to the repository. Set `git config user.name` and `user.email`.
5. **For rendering at review:** in `frontend`, run `npm ci`, then `npx playwright install chromium`.
6. **Schedule it** for 01:00 every night, in PowerShell:

   ```
   schtasks /Create /TN "KalaVigyan nightly craft" /SC DAILY /ST 01:00 /TR "powershell -NoProfile -ExecutionPolicy Bypass -File C:\dev\IIT\science-behind-craft\.claude\craft-memory\runner\run-nightly.ps1"
   ```

   Run it once by hand first and read the log in `%USERPROFILE%\kalavigyan-nightly-logs`.

The run asks nothing of a person. It stops before the usage limit, and the next night resumes from the craft's `state.md`. Pages reach the owner as draft pull requests named `Custom monograph: <Craft>`.

## What a pull request holds to the gates

`touched-pages.mjs` names the handmade pages a pull request changes, and every one of them when it changes the shared kit (`frontend/public/monographs/kit/`, its notes aside), this runner or the workflow. The `Craft page` workflow shares them out over four machines and holds each to all its gates with a full `--gates-only` render; `held-gates.mjs` reads the reports and ends red for a page that fails or was not measured. Kutch Ajrakh is held in its own job by the same rule.

A gate is relaxed for a page only in `relaxed-gates.json`, with the page, the gate, the written reason, and how far it goes: the rules it lets through with the most places for each (`rules`), or the most bytes (`atMost`). Anything beyond that is red, one place more too; a page that ends green this way is named "passed with written exceptions" in the log.

## A quick render from a lane branch

A builder without a browser renders in CI. On a `craft-lane/<name>` or `craft/<Slug>` branch, push the page, then start the `Craft page` workflow with `quick` on. It renders only this page, at `1440-light-reduced`, `360-light-reduced` and `360-dark-reduced`, without Kutch Ajrakh, the best live page or the moving variants. It writes the gates and the measured checks to `gates.json` and keeps the screenshots, all in the artifact `craft-page-review`; `gates.json` alone is in `craft-page-review-gates`. Its figures gate has no Ajrakh bar (`ajrakh: null`), so a full render still decides the gates. The run ends red when `gates.json` says `passed: false`; before 31 December 2026 it ended green all the same, so an older green run proves nothing until its `gates.json` is read.

In Git Bash, from the repository:

```
branch=craft-lane/<name>
gh workflow run "Craft page" --ref "$branch" -f slug=<Slug> -f quick=true
gh run list --workflow "Craft page" --branch "$branch" --event workflow_dispatch -L 1 --json databaseId,status,createdAt
```

The new run appears a few seconds after the dispatch: take its `databaseId` once `createdAt` is later than the dispatch. Then wait for it and fetch what it kept:

```
run=<databaseId>
gh run watch "$run" --exit-status
gh run download "$run" -n craft-page-review -D "review-$run"
```

To read only the checks, download `craft-page-review-gates` instead: a few kB against about 150 MB of screenshots. The screenshots are in `review-$run/page/<variant>/`, one file per chapter, `NN-<chapter id>.png`, with `-2`, `-3` for each further 6000 px. Read the checks:

```
node -e "const c = require('./review-$run/gates.json').checks; for (const [name, check] of Object.entries(c)) if (check && typeof check === 'object') console.log(name, check.count, JSON.stringify(check.findings.slice(0, 5)))"
```

Each check has `count` and `findings`. A finding names its figure or section (`region`), its chapter, its page position, and the screenshot and y where it lies (`shot`, `shotY`). The checks are advisory: they never change `passed`, unless the runner is given `--strict-checks`. The same checks print in the run's log, under `Checks`.

On a machine with a browser, `node .claude/craft-memory/runner/review.mjs <Slug> --quick` does the same locally.
