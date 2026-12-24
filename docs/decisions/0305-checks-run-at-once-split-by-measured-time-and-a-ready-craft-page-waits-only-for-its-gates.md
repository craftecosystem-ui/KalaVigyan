# 0305. Checks run at once and are split by measured time, and a ready craft page waits only for its gates

Backend checks no longer runs its database shards after the unit tests: every job starts together,
and both suites are dealt into parts by the seconds each test took. Frontend checks runs each smoke
spec on the one device it is written for, in six parts that take whole spec files by their recorded
seconds, with the dark and per-piece copies of layout checks gone. Craft page renders the reviewer's
screens only while a craft pull request is a draft. Deploy backend reads the stored environment in
one call, rebuilds only the pages that changed, finishes what its page time leaves once the web
build has started, and its retrieval check compares the floors of each set it asked in full.

Date: 2026-12-24. Status: accepted (the owner, 2026-12-24: make the tests, CI and deploy much faster;
whatever can be trimmed is trimmed, whatever can run in parallel does). It amends
[decision 0163](0163-limits-kept-by-choice-and-a-register-that-only-shrinks.md) (the database shards)
and builds on [decision 0287](0287-tests-and-ci-cut-to-what-catches-a-bug-each-rule-held-once-and-the-pipeline-runs-a-tree-once.md).

| For | Read |
|---|---|
| The pipeline as it runs | [ARCHITECTURE.md](../ARCHITECTURE.md) (Checks) |
| Each test removed and why | [quality/tests-2026-12-24.md](../quality/tests-2026-12-24.md) |
| Every decision, by group | [README.md](README.md) |

## Context

- Measured on the runs since 13 December. Backend checks took a median 12.3 minutes on a pull request:
  one job ran ruff and the 10,400 DB-free tests (about 6 minutes), and only then did the three
  database shards start (about 5 minutes each). The time went to work, not to waiting for a runner.
- Frontend checks took a median 9.2 minutes, up to 38. The smoke specs ran in eight parts split by test
  count, so a part was as slow as the heaviest specs it happened to draw (17 minutes for one), while
  three parts held only tests that skip at once: every feature smoke ran a phone copy that skipped.
  Many layout checks ran again in the dark scheme, which changes colours, not layout. The science
  spec ran in one worker because one test switches the shared fake API.
- The `Smoke in a browser` gate spent about two minutes merging every part's screenshots into one
  artifact before it could pass.
- Craft page rendered the full review set, a median 35 minutes, on every push to a craft pull request,
  ready or not, and Craft merge waits for every check.
- Deploy backend asked Parameter Store for each of 32 secrets in turn (47 seconds) and asked after the
  box every 15 seconds.
- The organisation's repositories share one pool of runners, so a job that waits for another is
  wasted twice: its own minutes and a runner someone else could use.

## Decision

1. **Backend checks starts every job at once.** The DB-free tests run in two parts, the first also
   running ruff, the tools tests, the curation check and the offline migration render; the database
   tests run in four shards. Both are dealt by `backend/tests/shards.py` from
   `backend/tests/test-seconds.json`, the seconds of each test that took a second or more: the slowest
   tests go first, each to the part with the least time so far, and the first database shard starts
   55 seconds behind for the dossier import and the releases-before check it also runs. A test not
   in the file counts as 0.15 seconds. Every part keeps its JUnit times as an artifact for the next
   update of the file.
2. **Frontend checks splits the smoke specs by measured time.** `frontend/scripts/smoke-part.mjs`
   gives each of six parts whole spec files by their seconds in `frontend/scripts/smoke-seconds.json`
   (a spec not in it counts as 120). The `desktop` project runs the feature smokes (`*.smoke.spec.ts`)
   and the `phone` project runs `smoke.spec.ts`, the specs written for a phone; nothing runs twice.
   The test that makes one science idea unreadable runs in its own invocation (`alone`), first, in part
   one, before any page is cached, and the fake API now starts with every idea readable; the rest of
   the science spec, and trails, explore, moments and the exhibit, run in parallel.
3. **Dark and per-item copies of layout checks go.** A layout, overflow or first-screen check runs in
   light at each width it names; the dark scheme keeps the checks that are about dark (the exhibit's
   code on a dark screen, the native views' dark run). The per-piece turning shots of every scan go;
   the scan pages keep their live model and their facts at both widths.
4. **The gate does not copy screenshots.** Each part keeps its own artifact,
   `frontend-smoke-part-<n>`; the phone budget's numbers are in part one's.
5. **Craft page renders the review screens only for a draft or by hand.** The review happens while
   the pull request is a draft; once it is marked ready only `Craft page gates` runs, so Craft merge
   no longer waits half an hour for screens nobody reads. A change after that renders by hand.
6. **Deploy backend reads `/kalavigyan/env` in one call** (`get-parameters-by-path`, which the deploy
   role already holds) and asks after the box every five seconds.
7. **Tests that catch no bug go.** A test stays only if its failure means a bug a reader or
   contributor would meet, lost data, or a hole in security or privacy no other test catches; the
   tests that read source, workflows, stylesheets or documents as text, or pin colours, classes, copy
   or timings, are removed. The page-weight specs that walk the import graph stay, so every pull
   request checks that heavy code loads only where a page needs it.
8. **A deploy rebuilds only the pages that changed.** The craft sync wrote every craft on every run
   with that run's time in each portal's record, which moved every craft's `updatedAt` and so every
   page's stamp: each deploy found 464 pages and 40 documents stale, the 480-second cap stopped the
   rebuild after about 111 pages, and the log said done. The sync now keeps a portal's record when
   only its sync time would differ and writes a craft only when a value differs.
9. **A rebuild that runs out of time says so and is finished off the web build's path.** The box
   warns with what it rebuilt and what was stale; Deploy backend then starts the web build, which
   reads only the curated pages rebuilt first, and runs `kv-blue-green pages <sha>`, which refuses
   any release but the one alone serving, rebuilds the rest within 25 minutes and refreshes the pages
   the web holds. What it cannot finish is a warning and a line in the run's summary.
10. **The retrieval check compares every set it asked in full.** Its clock starts once both sets are
    embedded, its 330 seconds are a ceiling it leaves as soon as both sets are asked, a set whose
    every question was asked is compared even when a later set ran out, and a broken floor of such
    a set stops the release. It prints how long each set took. Before, its 180 seconds ran out
    before the release sample on every deploy, which made every check a warning that compared
    nothing.
11. **The mirrored CI settings are read one path at a time**, once the deploy role may list
    `/kalavigyan/e2e`, `/kalavigyan/ci` and `/kalavigyan/config` (`MirrorRepositorySettings` in
    `infra/terraform/iam.tf`), and name by name until then.

## Consequences

- A pull request's checks finish when their slowest part does. On the first run with every change the
  slowest backend job took 5.2 minutes, where the workflow's median was 12.3, and the slowest
  browser-spec part 9.5 minutes, where it was 17.3, once a runner was free. A backend pull request
  takes six runners and a frontend one nine, against four and eleven, and a frontend pull request
  runs 281 browser tests where it ran 413 and skipped 383.
- A craft page marked ready merges once its gates pass, about five minutes, instead of after the
  half-hour render.
- A deploy took about 18 minutes before the web build started (16.5 of them on the box, with 480
  seconds of page rebuild that never finished) and the web about 4 more. With pages rebuilt only
  when they change, a deploy is expected to reach the web build in about 11 to 13 minutes; the
  retrieval check now takes up to 5.5 of them, because it asks the release sample it used to skip.
  The first deploy after this change still rebuilds every page once, and a change to page code
  restales every page again; then the web build starts after the 480-second cap and the run
  finishes the pages after it.
- The two seconds files are kept roughly true by hand from a green run's times; a stale file only
  unbalances the parts, it never drops a test, since every test or spec is dealt to some part.
- What was removed, test by test, and the counts before and after are in
  [quality/tests-2026-12-24.md](../quality/tests-2026-12-24.md).

## How this record is kept true

It is not edited after acceptance except to mark it superseded: a later choice is a new record that
names this one, and the table above links the two both ways. It records the choice as taken on
2026-12-24; what runs today is in [ARCHITECTURE.md](../ARCHITECTURE.md) (Checks) and the workflows.
