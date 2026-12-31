# KalaVigyan runbook

This page lists what is provisioned, how to deploy, and how to roll back. It holds ids and names only. Secret values live in GitHub Actions secrets and SSM Parameter Store, and nowhere else. Operators read it, and anyone switching a feature on.

| For | Read |
|---|---|
| What the box assumes from the code | [contracts/infra.md](contracts/infra.md) |
| The nightly schedule, its bounds and commands | [contracts/nightly-upkeep.md](contracts/nightly-upkeep.md) |
| How the pieces fit | [ARCHITECTURE.md](ARCHITECTURE.md), Deployed pieces |
| Every name in Parameter Store | `infra/.env.example` |

## What exists

| Thing | Id / name |
|---|---|
| AWS account / region | `<account-id>` (the number is not written in this repository's documents) / `ap-south-1` |
| API box | EC2 `i-0a58a2feb528241aa` (`kalavigyan-api`, t3.large, Ubuntu 26.04, 40 GB gp3 encrypted, IMDSv2 only, no key pair) |
| Elastic IP | `13.206.8.117` (`ec2-13-206-8-117.ap-south-1.compute.amazonaws.com`). Port 80 answers CloudFront only. Nothing listens publicly on 22 or 443. |
| Security group | `sg-07ac2689e2bf12426` (`kalavigyan-api`): inbound 80 from prefix list `com.amazonaws.global.cloudfront.origin-facing` only (52 entries today; the list counts as 55 of the 60 rules a group may hold, so a second port from it needs the quota raised, decision 0290) |
| HTTPS API | `https://d89rsltpszebp.cloudfront.net`, CloudFront `E3J72POLWOPQ8T`, origin `kalavigyan-ec2-origin`, http-only to the origin, header `X-Origin-Verify`, CachingDisabled + AllViewerExceptHostHeader, PriceClass_200 |
| Media bucket | `kalavigyan-media-<account-id>`: private, public access blocked, versioned, SSE-S3, TLS-only policy, CORS for `https://kalavigyan.vercel.app` + localhost:3000 |
| Terraform state | `s3://kalavigyan-tfstate-<account-id>/kalavigyan/infra.tfstate` (versioned, private, S3 lockfile). DR's and FR's state are not touched. |
| IAM | role + instance profile `kalavigyan-box` (SSM, release tarballs, environment parameters and the app's media objects), user `kalavigyan-media` (the API's old S3 key, kept until `media_user_enabled` is false; Retire the media key), role `kalavigyan-deploy` (GitHub OIDC, `repo:craftecosystem-ui/KalaVigyan:ref:refs/heads/main`, the two deploy workflows only) and role `kalavigyan-jobs` (the same subject, the twelve scheduled and dispatched workflows only; decision 0290) |
| Parameter Store | `/kalavigyan/env/*` (SecureString, one parameter per env key, the box's source of truth). `/kalavigyan/db-password` (Supabase DB password backup) |
| CloudWatch Logs | `/kalavigyan/kv-api`, `kv-worker`, `kv-fetcher`, `kv-contributions`, `kv-renderer`, `nginx-access`, `nginx-error`, each kept 30 days; the box role may write them (inline policy `kalavigyan-box-logs`). See Logs |
| Database | Supabase project `science-behind-craft`, ap-south-1; `<project-ref>` below stands for its reference, Postgres 17.11 on Small compute (`max_connections` 90). Session pooler `aws-1-ap-south-1.pooler.supabase.com:5432`, user `postgres.<project-ref>`, pool size 45 (raised by the owner from 30 on 2026-11-23; `max_client_conn` 400); see Connection budget |
| Web | Vercel project `kalavigyan` (its project and team ids are the repository variables `VERCEL_PROJECT_ID` and `VERCEL_ORG_ID`), root `frontend`, Node 26.x, no Git link, `https://kalavigyan.vercel.app` |
| Repository | `github.com/craftecosystem-ui/KalaVigyan` (deploys); mirror `github.com/ankits1802/science-behind-craft` (public, no deploys) |

### On the box

| Path / unit | Role |
|---|---|
| `/opt/kalavigyan/releases/<sha>` | One directory per release: `backend/` with its own `.venv`, `infra/deploy/`, `REVISION` |
| `/opt/kalavigyan/slot-8000`, `slot-8001`, `current` | Symlinks used by blue/green. nginx proxies to exactly one port. |
| `/opt/kalavigyan/.env`, `fetcher.env`, `renderer.env` | Rendered from Parameter Store by `kv-render-env` (0640 root:kalavigyan) |
| `kv-api@8000`, `kv-api@8001` | The two API colours (user `kalavigyan`, MemoryMax 3000M, Restart=always) |
| `kv-worker`, `kv-fetcher` | Started only once a release ships `app.worker` / `app.fetcher`. `app/worker.py` (the media queue, decision 0018) ships with the media backend and runs as user `kalavigyan`; `journalctl -u kv-worker` shows its jobs. `kv-fetcher` runs as a user of its own that systemd makes at each start (`DynamicUser=yes`, outside the `kalavigyan` group, so it cannot read `.env`; `ProtectProc=invisible`, so it sees no other user's processes), with only `fetcher.env`, which systemd reads as root (decision 0173). |
| `kv-renderer` | The page renderer (decision 0195; Page renderer, below): a user of its own like `kv-fetcher`, with only `renderer.env`, on 127.0.0.1:8091. |
| `/opt/chrome-headless-shell/<version>`, `current` | The chrome-headless-shell `infra/deploy/chromium.pin` names, installed by `install_renderer.sh` on every release that lacks it (sha256 checked, root-owned); `current` points at the one the renderer runs |
| `clamav-daemon`, `clamav-freshclam` | The upload scanner (decision 0241; Upload scanner, below): clamd on `/var/run/clamav/clamd.ctl` under MemoryMax 2G, its signatures from freshclam, installed by `install_scanner.sh` on every release |
| `api-watchdog.timer` | Restarts a running colour after 2 failed `/health` checks a minute apart (`journalctl -t api-watchdog`) |
| nginx site `kalavigyan` | `:80`. The snippet `kalavigyan-origin-verify.conf` returns 403 without CloudFront's header; loopback is exempt. |
| `redis-server` | `127.0.0.1:6379`, 256 MB LRU |
| Docker `searxng` | `127.0.0.1:8888`, image `searxng/searxng:2026.11.15-2d500cb6b`, settings `/etc/searxng/settings.yml` |
| `/opt/cpython/<version>+<build>` | Standalone CPython (python-build-standalone, sha256-checked), one directory per interpreter a release has pinned in `infra/deploy/python.pin`: `3.15.3+20261215` (decision 0118) beside `3.14.10+20261110`, which the box was built with and the releases before it still run. Nothing removes one. uv 0.13.9 in `/usr/local/bin` |
| `/usr/local/sbin/kv-blue-green`, `kv-render-env` | Installed from `infra/deploy/` on every release |
| `amazon-cloudwatch-agent`, rsyslog | Ship `/var/log/kalavigyan/*.log` and nginx's logs to CloudWatch Logs; their files are installed from `infra/deploy/logs/` on every release (see Logs) |
| certbot | Installed, unused: TLS ends at CloudFront. It is there for a custom domain later. |

## Monographs

The served monograph (`frontend/public/monographs/kutch-ajrakh/index.html`) is built from
`backend/app/data/monographs/Kutch-Ajrakh/content.json` and `template.html` (decision 0105). Never
edit the served file: change the content or the template, then run
`cd backend && python -m app.scripts.build_monograph`. `--check` reports a page that differs from its
build, and the backend tests fail until the two agree.

Each backend deploy, once its own colour serves, puts every authored monograph's content into the
database (sections by field, the component registry and its `MonographDocument`) before the page
snapshots and before the web builds: `app.scripts.rebuild_stale_pages` runs `load_monograph` for each first, within its
`--seconds`, and its report lists what each wrote (`monographs`, with `documentVersion`). Until a
deploy stores it, the API serves the last stored version, which is what a Vercel preview shows. To
load one by hand, run `python -m app.scripts.load_monograph` on the box; it can be run again at
any time and prints what it wrote and what still waits for stored facts. The template is a shell plus `fragments/` and the kit in `monographs/kit/`; the build
also writes the kit to `frontend/public/monographs/kit/`. After a change to the content or a spec,
rewrite the golden document with
`python -m app.scripts.build_monograph --document Kutch-Ajrakh --out ../shared/monograph.document.golden.json`.

The approved page carries the ground figure the API places in Kutch Ajrakh's why chapter
(decision 0151) as a fragment captured from the React page. To capture it again, run **Capture
screens** with `figure` on (production, or a preview as `base_url`): it takes the drawn
`.kv-why-here` at 1440 in light with the app's rules that draw it, scoped to the figure, fails if
the committed spec is not the served document's, rebuilds the page and the golden document with
`build_monograph` and the component homes and kit defs with `write_component_homes`, checks the
rebuilt page against the React page at 360, 834 and 1440 in light and dark (every text line, every
laid-out id's place, every figure element's computed style) and keeps every file it changed under
`files/` in its artifact, to commit. The deploy that carries it stores the document with the
figure, which the page then draws from its fragment, sized for 1440, so the API places no live
ground figure in it. Before measuring the frame the capture removes the earlier capture from the
approved page, so the rules the figure inherits from the app stay in the new fragment.

Each backend deploy rebuilds the stale craft page snapshots after its switch (`app.scripts.rebuild_stale_pages`,
at most `PAGES_SECONDS`, 480 by default, curated crafts first), before the web builds, because a curated craft's document reads its snapshot and a
stale one is rebuilt on every read (about 9 s), which times the web build out. Only pages whose
data or page code changed are stale: the craft sync writes a craft only when something about it
changed (`docs/contracts/portal-craft-feed.md`). When the rebuild runs out of its time, the box
says so (`stored pages left: rebuilt N of M ...`, an annotation on the run), and once the web build
has started **Deploy backend** runs `kv-blue-green pages <sha>` to finish the rest (at most
`REST_PAGES_SECONDS`, 1500, and `REST_DOCUMENTS_SECONDS`, 420), then refreshes the pages the web
holds; the nightly upkeep rebuilds whatever is still left.

Each curated craft's document is generated from the sections its dossier's claims publish at import
(round 6). The backend deploy's `import_curation` writes them; to write them without a deploy, run
`python -m app.scripts.publish_curated_sections` on the box (it prints written, unchanged, waiting
and refused, and exits 2 only when a dossier does not parse).

Each curated craft's first `PageLayout` comes from its dossier's picture placements: run
`python -m app.scripts.backfill_layouts` on the box once after the deploy that adds migration 0042.

The parity proof of decision 0106 is the **Monograph parity** workflow, which the post-deploy check
starts after every deploy of main once production serves it (the site's `/api/version` names the commit or a later one
and the API's `/health` release is that build's API, decision 0249), and by hand (optionally on a preview URL, or with
`check` set to `monograph` or `borrowed` for one part). It compares `/crafts/Kutch-Ajrakh/monograph`
with the approved static page at 360, 834 and 1440 in light and dark: chapters at all six, the text in
the three light projects, and the first citation and figure at 360 and 1440 in light, then every component borrowed from Kutch Ajrakh on the pages that place it
(decision 0151: the run after a deploy compares all of it, so a change to the approved page fails
the release), and keeps `text.json`, `pixels.json`, `interactions.json` and the differing chapters'
screenshots as its artifact. Each capture of a chapter, figure or borrowed component scrolls the
page to the whole pixel at its top and back until the sticky and fixed bars over its top edge (the
chapter rail, the menu bar) clear it, on both pages alike, so both pages draw it at the same
fraction of a pixel, then takes its region from the screen (or from the page beyond it when it is
taller than the screen), so a rail
that lies over a figure at one width is not counted as the figure; `overlays.json` names what each
capture cleared and what still lay over it. Each page is compared once it is as a reader has it, its
rest drawn and its kit bound (`e2e/parity/parityReady.ts`, at most 60 s); a page whose rest could not
be read, or did not arrive, is named in the failures with that cause beside the components it then
does not draw (decision 0210). Two pages number their sources differently, so before
a borrowed component is compared both pages write `00` for every number inside a source button
(`button.kcite`, `e2e/parity/paritySources.ts`): the length of a source's number moves nothing, while
the count of sources, every other text and every shift over 2 px are compared as before. A page the web still serves at a version a removal has since dropped,
as after the post-deploy check retracts its test fact, reads the rest of the current version as a
reader does, so the run compares it whole; a rest route that fails for the current version is still
named (decision 0223). The run's global setup (`e2e/parity/paritySetup.ts`) lists the pages that
borrow once, before the tests load, so each page that places a borrowed component (and one page of
each kind that places none) is a test of its own at every width, of at most 10 minutes, and one
slow page cannot hold the others. A craft served as its built page (decision 0257) draws its own
markup and not its document's components, so, like Kutch Ajrakh's authored page, it is listed as
placing none (`servedAsBuilt` in `e2e/parity/parityBorrowed.ts`, over the folders `next.config.ts`
rewrites). Every step on a page is bounded and named
(`e2e/parity/parityVisit.ts`): opening it, each component's drawing check, each comparison and each
chapter within a minute, its readiness within 75 s, and the scroll through it one screen a step,
each within 15 s, all within 60 s and at most 400 screens. A page that stalls fails its own test
with the page, the step, and whether its script still runs or the call frames it is stuck in. Twice,
on 28 and 29 November, a borrowing page at 360 or 834 stalled in the scroll through it and held the
run until its 40 minutes were spent; what stalled it was not known then.

On 30 December the same stall was traced on `/crafts/Bagru-Hand-Block-Print`, `/crafts/Kutch-Bandhani` and
the Textiles category page. Chrome 161's compositor finishes a frame's tiles, never reports them done
(`TileManager::DidFinishRunningTileTasksRequiredForActivation` does not come), and the page waits in
`LayerTreeHost::WaitForCommitCompletion` for good. It came in about 1 visit in 100 with software drawing
on GitHub's Linux runners; whether it can come with a real graphics chip is not known. So each borrowed
page is visited with Chrome's `cc` trace on, and visited again, in a fresh context, only when the page
stalled and that trace shows this very wait and lost report (`e2e/parity/parityDeadlock.ts`,
`parityRepeat.ts`), at most twice a width. Each repeat is a warning on the run and is listed in
`repeats-<slug>.json`; any other stall, a stall without a readable trace, and every other failure
fails at once.

## Connection budget

Every process on the box reaches Postgres through the Supabase session pooler, which holds at most
45 server connections for our user (30 until the owner raised it on 2026-11-23) (the dashboard's Database → Settings → Connection pooling;
read with `supabase config pull --remote=<project-ref>`, and only the dashboard can
change it). Each process has its own budget (`backend/app/core/connection_budget.py`, decision
0163): a main pool that keeps a few connections and opens the rest only for a burst, closing them
when they are returned, and one small counting pool shared by the allowances and the source paces.
The unit names the process in `KV_PROCESS`; a process on the box that names none, such as anything
run over SSM or by the deploy, is a script. `DATABASE_CONNECTION_LIMIT` and
`DATABASE_MAX_OVERFLOW` no longer size any pool on the box; they size an unnamed process off it.

| Process (`KV_PROCESS`) | Main pool, kept + burst | Counting pool | At most |
|---|---|---|---|
| `kv-api@` (`api`), two slots during a deploy | 2 + 8 | 1 + 1 | 12 each |
| `kv-contributions` (`contributions`), 4 gate runs at once | 1 + 7 | 1 + 0 | 9 |
| `kv-worker` (`worker`) | 1 + 1 | 1 + 0 | 3 |
| one script over SSM or from the deploy (`script`) | 1 + 2 | 1 + 0 | 4 |
| `kv-fetcher` (`fetcher`) | no database | | 0 |
| `kv-renderer` (`renderer`) | no database | | 0 |

- **The sum is 40** with both API slots, the queue, the worker and one script, leaving 5 of the 45
  for a person's `psql` or the dashboard. `backend/tests/test_connection_budget.py` reads
  `infra/deploy/units` and fails when a unit or a limit would pass it. The research gate of an API
  slot holds 8 of its 10 main connections (decision 0146).
- **A refused connect.** When the pooler answers `EMAXCONNSESSION` (max clients reached), the
  allowance and pace counts open their session again after 0.2, 0.5 and 1 s
  (`core/pooler.connected_session`) and refuse only if it is still full, so a reader sees a 429
  only when the pooler stays full.
- **Two scripts at once** may pass the sum by one script's 4; run long scripts one after another,
  or after the owner raises the pooler.
- **To go further,** the owner raises the pool size in the dashboard first (Small compute has 90
  connections in all, and Supabase's own services use some), then one change raises
  `POOLER_SESSIONS` and the budgets in `core/connection_budget.py` together, and the next release
  carries them; `kv-render-env` writes no limit. Never raise a budget past what the pooler holds: a
  slot that cannot connect fails its health check and the deploy rolls back.

## Page renderer

`kv-renderer` (decision 0195) draws a `preview_page` preview as a reader sees it. The API asks it
at `RENDERER_URL` (`http://127.0.0.1:8091`, the code's default) with the private link and a pass
that reads only that preview for two minutes (`x-kv-render-pass`, minted with a key of its own
from `JWT_SECRET`). It starts the pinned chrome-headless-shell, opens the link at 390 and 1440 px
in light with motion reduced, runs the shared drawing checks (`backend/app/data/design/drawing-checks.js`,
the copy Monograph parity runs) and takes the first screen at both widths and each chapter, at most
1 MB of JPEG in all, then kills the browser.

| What | Value |
|---|---|
| Unit | `infra/deploy/units/kv-renderer.service`: `python -m app.renderer`, `DynamicUser=yes`, `ProtectSystem=strict`, private ranges and link-local blocked, MemoryHigh 2048M, MemoryMax 2560M, no swap, 1536 tasks, restarted with the workers on every release |
| Browser | `infra/deploy/chromium.pin` (Chrome for Testing's chrome-headless-shell, version, URL and SHA-256), installed by `infra/deploy/install_renderer.sh` into `/opt/chrome-headless-shell/<version>`, with the Debian libraries its `deb.deps` names (GTK, wget and xdg-utils left out) and checked with `ldd` |
| What it may reach | the site (`PUBLIC_WEB_URL` from `renderer.env`) and, for pictures only, `upload.wikimedia.org`: every other request is refused in the browser, and no other host name resolves |
| Limits | three renders at once, each in its own browser (decision 0262); a fourth waits 20 s and is told the renderer is busy; a render stops at 85 s; the API waits 110 s |
| When it is down | the preview's report is still given; rule 28 says the pictures could not be made and why, and is the agent's to judge on the link; `propose_page` refuses only a page whose latest preview failed the checks |

To look at it:

```bash
sudo systemctl status kv-renderer
journalctl -u kv-renderer -n 50
curl -s http://127.0.0.1:8091/health
readlink -f /opt/chrome-headless-shell/current
```

To bring it up on a box that has never had it, after the release that ships it is live:
`sudo bash /opt/kalavigyan/current/infra/deploy/install_renderer.sh`, then
`sudo kv-render-env && sudo systemctl enable --now kv-renderer`. A newer browser is a new pin: its
version, its download from `googlechromelabs.github.io/chrome-for-testing` and the SHA-256 of that
zip, shipped as a release; the old directory stays beside it.

## Upload scanner

Every uploaded file (a picture, a supplied PDF or text, a dataset's table or GeoJSON, a voice call's
or an artisan conversation's recorded turn, and a field photograph the daily sync copies from a
portal) and the words a contributor gives `supply_source` in the call are scanned by ClamAV before
anything reads or keeps them (decisions 0241 and 0245). The API sends the bytes to clamd's `INSTREAM` over
its socket, `MALWARE_SCAN_SOCKET` (the default `/var/run/clamav/clamd.ctl` is the package's own, so
nothing is set in Parameter Store), and waits at most 90 seconds.

| What | Value |
|---|---|
| Packages | `clamav-daemon`, `clamav-freshclam` and `clamdscan` from Ubuntu's archive (1.5.4 on 26.04), installed by `infra/deploy/install_scanner.sh` on every release that lacks them, after the renderer's browser and before the build; a failure is a warning and the release goes on |
| clamd | `/etc/clamav/clamd.conf` with `ConcurrentDatabaseReload no` (one copy of the signatures in memory, about 1.3 GB; a reload pauses scans instead of doubling it), `LocalSocketMode 666` and `StreamMaxLength 25M`; the drop-in `/etc/systemd/system/clamav-daemon.service.d/kalavigyan.conf` sets MemoryMax 2G and `Restart=on-failure` |
| Signatures | `clamav-freshclam` checks for new ones every hour (the package's 24 checks a day) into `/var/lib/clamav`, so they are never more than a day old |
| The release's proof | a clean table passes and the EICAR test file is found (`clamdscan --stream`) before the build starts |
| A file with malware | refused with its signature's name (422 on a route, a tool error over MCP); nothing is stored |
| When it is down | every upload is refused: 503 on the upload routes and the recorded-turn routes (no turn is taken or counted), a tool error over MCP, the slot left open for another try; the field voices sync stops its pictures stream for that run unread, with no refused page counted, and the next run reads it again; nothing else uses the scanner, so every other path keeps working |

To look at it:

```bash
sudo systemctl status clamav-daemon clamav-freshclam
journalctl -u clamav-daemon -n 50
journalctl -u clamav-freshclam -n 20
clamdscan --ping=1
```

To bring it up by hand on a box that has never had it, or after it failed in a release:
`sudo bash /opt/kalavigyan/current/infra/deploy/install_scanner.sh`. The first run downloads about
300 MB of signatures and loads them, a few minutes.

## Shell on the box

```bash
aws ssm start-session --target i-0a58a2feb528241aa --region ap-south-1
sudo kv-blue-green status
```

## Logs

Every service on the box writes one JSON line per log record to its journal (`core/logging.py`).
journald also forwards each line to rsyslog (`/etc/systemd/journald.conf.d/forward.conf`), which
writes it, by the unit's `SyslogIdentifier`, to `/var/log/kalavigyan/<service>.log`
(`/etc/rsyslog.d/20-kalavigyan.conf`; rotated daily and kept three days by
`/etc/logrotate.d/kalavigyan`). nginx writes one JSON line per request to
`/var/log/nginx/kalavigyan-access.log` (`/etc/nginx/conf.d/kalavigyan-logs.conf`) beside its own
`access.log` and `error.log`. The CloudWatch agent (`amazon-cloudwatch-agent`, user `cwagent` in group
`adm`) ships those seven files to CloudWatch Logs, one group per service, each kept 30 days
(decision 0150). The journal stays as it was: `journalctl -u kv-api@8000` still reads a colour on
the box.

| Group | What it holds |
|---|---|
| `/kalavigyan/kv-api` | both API colours: every log record, and one `request` line per request with `method`, `path`, `status`, `durationMs` and `requestId` |
| `/kalavigyan/kv-worker` | the media queue, the daily voice upkeep, the daily score sweep and the heartbeat |
| `/kalavigyan/kv-fetcher` | the fetcher sandbox |
| `/kalavigyan/kv-contributions` | the contribution queue's gates |
| `/kalavigyan/kv-renderer` | the page renderer: one line per render, drawn or not and why (never a link or a pass) |
| `/kalavigyan/nginx-access` | one line per request at the origin: `time`, `method`, `path`, `status`, `bytes`, `seconds`, `upstreamSeconds`, `requestId`, `agent` |
| `/kalavigyan/nginx-error` | nginx's error log, less any line naming a capability route |

Each group has one stream, named after the instance id. What never leaves the box: secrets
(`redact_secrets` masks provider keys, bearer values, KalaVigyan's own `kvmcp_` and `kv1_` tokens,
key and token query values and Postgres `DETAIL` lines, which name a refused row's values);
statement parameters (the engine's `hide_parameters`); the capability token of a shared answer or
lesson, a page preview, an upload link or an upload slot (masked in the API's request line by its
route and in nginx's line by a map; an nginx error line naming one of those routes is dropped by the
agent); request and response bodies, query strings, client addresses, referrers, cookies and
`Authorization` headers, which no shipped line holds. `backend/tests/test_log_shipping.py` and
`test_log_redaction.py` hold all of it.

A new box installs rsyslog and the agent from `user_data.sh` (the version and SHA-256 in
`infra/deploy/cloudwatch-agent.pin`, checked before it is installed); every release, the first one
included, installs the files of `infra/deploy/logs/` and the pinned agent if it differs
(`infra/deploy/ship_logs.sh`, run by `release.sh` after the environment is rendered). The rsyslog,
logrotate and nginx files are checked before they are applied (`rsyslogd -N1`, `logrotate -d`,
`nginx -t`), and the previous one comes back when its check refuses it. A release whose log step fails says so as a warning and goes on;
nothing then ships until a release succeeds at it.

**Searching.** In the console: CloudWatch, Logs Insights, region Asia Pacific (Mumbai), choose the
groups. Every API line carries `requestId`, which the API also returns as `X-Request-ID` and nginx's
line carries too, so one request is found across both. From a shell with the owner's credentials:

```bash
aws logs tail /kalavigyan/kv-api --since 1h --follow --region ap-south-1
aws logs tail /kalavigyan/kv-api --since 24h --filter-pattern '{ $.level = "ERROR" }' --region ap-south-1
aws logs tail /kalavigyan/nginx-access --since 6h --filter-pattern '{ $.status >= 500 }' --region ap-south-1
```

Logs Insights queries:

| To find | Groups | Query |
|---|---|---|
| The latest errors | `kv-api`, `kv-worker`, `kv-contributions` | `fields @timestamp, @log, logger, message \| filter level = "ERROR" \| sort @timestamp desc \| limit 50` |
| One request end to end | `kv-api`, `nginx-access` | `fields @timestamp, @log, message, path, status \| filter requestId = "<id>" \| sort @timestamp asc` |
| Slow routes | `kv-api` | `filter message = "request" \| stats count(), pct(durationMs, 95) by path \| sort pct(durationMs, 95) desc \| limit 20` |
| Server errors at the origin | `nginx-access` | `filter status >= 500 \| stats count() by path, status \| sort count() desc` |
| An MCP connection's failures | `kv-api` | the MCP activity screen (`/admin/mcp`, Master Admin) already lists them with their reasons |

**Cost.** Ingestion is about US$0.67 per GB in ap-south-1 (Standard class), with storage and Logs
Insights scans billed apart. At today's volume that comes to a few dollars a month (the estimate of
2026-11-22, when the journal was the only copy and was capped at 500 MB); the groups'
`IncomingBytes` metric gives the real figure:

```bash
aws cloudwatch get-metric-statistics --namespace AWS/Logs --metric-name IncomingBytes \
  --dimensions Name=LogGroupName,Value=/kalavigyan/kv-api --statistics Sum --period 86400 \
  --start-time "$(date -u -d '-7 days' +%FT%TZ)" --end-time "$(date -u +%FT%TZ)" --region ap-south-1
```

**On the box**: `sudo amazon-cloudwatch-agent-ctl -a status` shows whether the agent runs, and its
own log is `/opt/aws/amazon-cloudwatch-agent/logs/amazon-cloudwatch-agent.log`; an `AccessDenied` or
`ResourceNotFoundException` there means the Terraform below was not applied yet.

## Secrets

Every secret and every repository variable is in GitHub and in Parameter Store (owner, 2026-11-21: "store all the variables in AWS too"). What the box reads is in three places: a GitHub Actions secret, `/kalavigyan/env/<NAME>` in Parameter Store, and `/opt/kalavigyan/.env` on the box. What only CI reads stays outside `/kalavigyan/env/`, so it never reaches the box `.env`: the E2E accounts under `/kalavigyan/e2e/` (the Researcher's `E2E_EMAIL` and `E2E_PASSWORD`, the Professor's and Admin's emails, passwords and two-step secrets; E2E accounts, below), `VERCEL_AUTOMATION_BYPASS_SECRET` under `/kalavigyan/ci/`, and every GitHub variable as a plain String under `/kalavigyan/config/<NAME>`. Deploy backend keeps them in step on every run: its step "Mirror the CI secrets and the repository variables into Parameter Store" writes what changed (the deploy role may write only `/kalavigyan/env/*`, `/kalavigyan/e2e/*`, `/kalavigyan/ci/*` and `/kalavigyan/config/*`), and a name not set in GitHub keeps what Parameter Store has. It reads each of the three paths in one call, which the deploy role's `MirrorRepositorySettings` statement allows (`infra/terraform/iam.tf`), and reads each name in turn when the role may not list a path.

- GitHub secrets: `DATABASE_URL`, `JWT_SECRET`, `SECRETS_ENCRYPTION_KEY`, `TWO_FACTOR_ENCRYPTION_KEY`, `ORIGIN_VERIFY_SECRET`, `GEMINI_API_KEY`, `ELEVENLABS_API_KEY`, `DATA_GOV_IN_API_KEY`, `GOOGLE_CLIENT_ID`, `MASTER_ADMIN_EMAIL`, `MASTER_ADMIN_NAME`.
- GitHub variables: `AWS_REGION`, `AWS_DEPLOY_ROLE_ARN`, `AWS_JOBS_ROLE_ARN` (decision 0290), `AWS_RIVER_LOAD_ROLE_ARN` (decision 0050), `EC2_INSTANCE_ID`, `MEDIA_BUCKET`, `API_BASE_URL`, `CLOUDFRONT_DISTRIBUTION_ID`, `WEB_ORIGIN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`.
- Parameter Store also holds non-secret config (`APP_ENV`, `BACKEND_CORS_ORIGINS`, `FORWARDED_CLIENT_HOPS`, `REDIS_URL`, `SEARXNG_URL`, …). See `infra/.env.example` for every name.
- Copied from the DR box without printing them: `GEMINI_API_KEY`, `ELEVENLABS_API_KEY`, `GOOGLE_CLIENT_ID`, `MASTER_ADMIN_EMAIL`, `MASTER_ADMIN_NAME`.
- `CROSS_PORTAL_TOKEN`: copied without printing from the shared SSM SecureString `/iit/shared/cross-portal-token` (the designer and documentation portals' value) into `/kalavigyan/env/CROSS_PORTAL_TOKEN` and the GitHub secret on 2026-11-16. `DESIGNER_PORTAL_API_URL` and `FIELD_REPOSITORY_API_URL` are in Parameter Store. The box `.env` gets all three at the next deploy's render.

**Keys added after the first set-up**, and how each is made or replaced:

| Name | Where |
|---|---|
| `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `DEEPSEEK_API_KEY`, `BRAVE_SEARCH_API_KEY` | GitHub secrets. The next backend deploy copies them into Parameter Store and the box. The OpenAI and DeepSeek keys are not set there yet. |
| `VOYAGE_API_KEY` | Set on 2026-11-21 (the reranker, Voyage `rerank-3`): a GitHub secret and `/kalavigyan/env/VOYAGE_API_KEY`; each deploy keeps them in step. To rotate it, make a new key at dash.voyageai.com and `gh secret set VOYAGE_API_KEY`; the next deploy copies it. Without it (unset, or refused by Voyage, which marks it FAILED under API keys) answers still work: each search that asks for reranking keeps its fused order, still gives each fact one slot, logs one warning (`the search keeps its fused order: reranking failed (no_key)`, or the failure's kind) and is charged nothing (an unset key reserves nothing; a refused one settles its reservation as an error at $0); stored knowledge is then judged by the fused rule (decision 0125). Reranking resumes on the next search once the key is set, here or as a managed key under Settings, API keys. |
| `TURNSTILE_SECRET_KEY`, `TURNSTILE_SITE_KEY` | Set. To make them again: create a Cloudflare Turnstile widget for `kalavigyan.vercel.app`. The secret is a GitHub secret and the site key a GitHub variable; each deploy copies both into Parameter Store. Without both, production email sign-up is closed and the page offers Google only. |
| `WEB_PROXY_SECRET` | Re-run `seed_secrets.py` once: it generates the value and writes Parameter Store, the GitHub secret and the Vercel env (Sensitive). It also deletes the retired names `AWS_S3_BUCKET`, `BRAVE_API_KEY`, `NEXT_PUBLIC_APP_URL`, `DATABASE_USE_TRANSACTION_POOLER`, `TWO_FACTOR_KEY_REQUIRED` and `MEDIA_PRESIGNED_READS` from Parameter Store. |
| `WEB_REVALIDATE_SECRET` | Set on 2026-11-20 (Parameter Store and the Vercel env, production and preview). To set it from scratch, re-run `seed_secrets.py` once: it generates the value and writes Parameter Store (the box `.env` gets it at the next render; the API sends it as `x-revalidate-secret`) and the Vercel env (Sensitive), where `frontend/app/api/revalidate/route.ts` compares it in constant time. It is not a GitHub secret. Until both sides hold it, hiding a piece or picture, retracting or rejecting a live fact, rejecting testimony and approving structure leave signed-out pages to their daily rebuild, and the API logs that the secret is not set. To rotate it, delete `/kalavigyan/env/WEB_REVALIDATE_SECRET`, re-run the script and redeploy both sides. |
| `DATA_GOV_IN_API_KEY` | Set on 2026-11-22 (the India data portal, read by the Geo ETL `groundwater` layer, decision 0153): a GitHub secret and `/kalavigyan/env/DATA_GOV_IN_API_KEY`; Deploy backend copies a changed GitHub secret into Parameter Store, and `seed_secrets.py` copies the Parameter Store value to the GitHub secret. To rotate it, make a new key in the data.gov.in account and `gh secret set DATA_GOV_IN_API_KEY`, then run Deploy backend. Without it the `groundwater` part fails, naming the variable. |
| `VOICE_LLM_BEARER`, `VOICE_SESSION_HMAC_KEY`, `TRANSCRIPT_ENCRYPTION_KEY` | Re-run `seed_secrets.py` once: it generates all three like the other generated keys and writes Parameter Store and the GitHub secrets; Deploy backend keeps them in sync. Voice stays hidden until `TRANSCRIPT_ENCRYPTION_KEY` and `ELEVENLABS_API_KEY` exist. |
| `MEDIA_BUNDLE_HMAC_KEY` | Re-run `seed_secrets.py` once: it generates it like the voice keys and writes Parameter Store and the GitHub secret; Deploy backend keeps it in sync. Media stays hidden and `kv-worker` waits until it exists. |
| `ELEVENLABS_AGENT_ID` | Only for the `AGENT` transport: after the voice agent is provisioned (Voice, below), store the printed agent id as a GitHub secret and deploy. |
| `CORE_API_KEY` | Rotate it with CORE: a settings error on the laptop printed the start of the old value. The backend now hides input values in settings errors. |
| `MAIL_FROM_ADDRESS` | Parameter Store, once an SES identity is chosen for KalaVigyan mail |
| Google OAuth client | Add `https://kalavigyan.vercel.app` to the client's Authorized JavaScript origins |
| `YAHOO_CLIENT_ID`, `YAHOO_CLIENT_SECRET`, `NEXT_PUBLIC_YAHOO_CLIENT_ID` | Set on 2026-11-16, as in Yahoo sign-in, below. Without them there is no "Continue with Yahoo" button. |

To change a secret: `gh secret set NAME --repo craftecosystem-ui/KalaVigyan`, then run **Deploy backend** (re-run its newest run: a run whose commit is older than the release production serves is refused before it copies anything, decision 0186). The deploy copies changed GitHub secrets into Parameter Store and re-renders the box `.env`. For config that is not a GitHub secret:

```bash
aws ssm put-parameter --region ap-south-1 --name /kalavigyan/env/NAME --type SecureString --overwrite --cli-input-json file://value.json
sudo kv-render-env && sudo kv-blue-green restart     # on the box
```

`infra/scripts/seed_secrets.py` rebuilds the whole set. It keeps existing generated keys, takes the Terraform outputs, and writes Parameter Store, GitHub, Vercel and the box. Run it with a Python that has `boto3` and `cryptography`, passing `--terraform <path to terraform>`. `--copy-from-instance <id>` copies the provider keys from another box's `.env` over an RSA-encrypted SSM channel.

Never rotate `TWO_FACTOR_ENCRYPTION_KEY`, `SECRETS_ENCRYPTION_KEY` or `TRANSCRIPT_ENCRYPTION_KEY` by overwriting them: stored data is encrypted with them.

## Sign-in lifetimes (decision 0255)

A person who signs in once stays signed in while they use the site or their AI client. The lifetimes
are settings with their defaults in `backend/app/core/config.py`:

| Setting | Default | What it bounds |
|---|---|---|
| `JWT_EXPIRES_MINUTES` | 525600 (a year; at most 576000, 400 days, the browsers' cap on a cookie) | a site session token and its cookie; the web renews it at most once a day while the site is used (`POST /api/session/renew`), so only a year without a visit ends it |
| `MCP_ACCESS_TOKEN_SECONDS` | 3600 (an hour; 60 to 86400) | an MCP access token, renewed silently by the client's refresh token |
| `MCP_REFRESH_TOKEN_SECONDS` | 31536000 (a year; at least 3600) | an MCP connection and its refresh token, counted from the last refresh |

On 2026-11-28 production set none of the three (not in `/kalavigyan/env/`, not a GitHub secret or
variable, not in `backend/.env`), so the defaults apply. To set one, put the same value in all
three at once, as Secrets says, then re-render the box `.env`; a shorter value applies to tokens
minted after it, never to those already issued.

What still ends a session at once: Sign out (that session only, `SiteSession.endedAt`); a
suspension, refusal or removal from the access roster, Sign out everywhere, a role change, a
password change or reset, and a two-step change (all of the account's sessions and MCP
connections, through `tokenVersion` and `sessionsValidFrom`; a password or two-step change keeps the
changer's own session); Revoke on Settings, Connected apps (that connection); a refresh token
presented a second time (that connection). Rotating `JWT_SECRET` signs every site session out.

## Yahoo sign-in

Decision 0026. The backend redeems Yahoo's code with the client secret, so the secret never reaches a browser.

1. Register the app at `https://developer.yahoo.com/apps/create/`, signed in with the project's Yahoo account:
   - Application Name `KalaVigyan`, Homepage URL `https://kalavigyan.vercel.app`.
   - Redirect URI(s): exactly `https://kalavigyan.vercel.app/login/callback`. The backend accepts only `PUBLIC_WEB_URL` + `/login/callback`, so the two must match; a new web domain needs both changed.
   - OAuth Client Type: Confidential Client.
   - API Permissions: OpenID Connect Permissions, with Email and Profile ticked. Without Email the ID token carries no verified address and every sign-in is refused.
   - Create the app and keep the page open: it shows the Client ID (Consumer Key) and Client Secret (Consumer Secret).
2. Backend first: `gh secret set YAHOO_CLIENT_ID --repo craftecosystem-ui/KalaVigyan` and `gh secret set YAHOO_CLIENT_SECRET --repo craftecosystem-ui/KalaVigyan` (paste each value at the prompt, never on the command line), then run **Deploy backend**. It copies both into Parameter Store and the box `.env`. `GET https://kalavigyan.vercel.app/api/auth/config` then answers `yahooEnabled: true`.
3. Then the web: add `NEXT_PUBLIC_YAHOO_CLIENT_ID` (the same Client ID, Encrypted, Production and Preview) to the Vercel project, or re-run `seed_secrets.py`, which sets it from Parameter Store once both Yahoo values are there. Redeploy the web app: the value is read at build time. The login page now shows "Continue with Yahoo".
4. Check: sign in with a Yahoo address that is on the access roster. An address not on the roster becomes a PENDING request, exactly as with Google.

Rotating the secret: create a new secret on the Yahoo app page, `gh secret set YAHOO_CLIENT_SECRET`, deploy. A wrong or retired secret turns every Yahoo sign-in into "Yahoo sign-in didn't work" and the API log shows `oidc: the provider refused the redemption` with `invalid_client`. To switch Yahoo off, delete `NEXT_PUBLIC_YAHOO_CLIENT_ID` in Vercel and redeploy the web, then remove the two backend values from GitHub and `/kalavigyan/env/` and deploy.

Microsoft sign-in is built the same way and stays off: leave `MICROSOFT_CLIENT_ID`, `MICROSOFT_CLIENT_SECRET`, `MICROSOFT_TENANT` and `NEXT_PUBLIC_MICROSOFT_CLIENT_ID` unset.

## Voice

Decision 0017; contract `docs/contracts/voice.md`.

- The live call is off (decision 0035): `VOICE_CALL_ENABLED` defaults to false, so every
  `/api/voice` route answers 404 and no voice button is drawn. Turning it on means adding
  `VOICE_CALL_ENABLED=true` to the environment **Deploy backend** writes to the box `.env` (a
  workflow change and a deploy); the call then starts from the craft page's Talk button only (the
  mic on `/ask` is dictation, decision 0036).
- Signature figures (decision 0086) are off: `SIGNATURE_FIGURES_ENABLED` defaults to false, so
  no lede carries a figure. Switch it on only with the redesigned answer page that draws them: put
  `SIGNATURE_FIGURES_ENABLED=true` at `/kalavigyan/env/SIGNATURE_FIGURES_ENABLED` and re-render the
  box `.env` (`sudo kv-render-env`); no model call or key is needed.
- Listen (decision 0035) needs only `ELEVENLABS_API_KEY` (Settings, API keys) and `S3_BUCKET`. Its
  audio lives under `media/narration/<cacheId>/` in the media bucket (part MP3s, then
  `narration.json`, and a `lease.json` only while one request makes it); deleting a folder only
  makes the next listener synthesise it again, and the bucket's `expire-narration` rule deletes
  every narration object a year after it was written (`narration_days`, decision 0140). The voice
  is `AppSetting` `voice.voice_id`; changing it starts a new cache. A voice call's reply audio is
  kept under `media/voice-replies/` for a day (`expire-voice-replies`, `voice_reply_days`).
- Film scores (decision 0058) use the same key through the media router: Settings, AI routing
  shows Film music (`music_v2_5`) and Film sound effects (`eleven_text_to_sound_v3`), seeded by
  migration `0022_elevenlabs_media`. The restricted key needs the Music and Sound Effects
  permissions; the ElevenLabs image and video choices (`gemini-3.1-flash-image`,
  `veo-3.1-fast-generate-001`, not in any chain until an admin adds them) need the Image and Video
  permission and a Pro plan. Spend counts against a media sub-cap when one is set (none is, decision 0093). Clips live under
  `media/score/<cacheId>/` (MP3 and `clip.json`) and each score's manifest under
  `media/score/<answerId>/<language>/score.json`; deleting either only makes the next ask make it
  again. A finished ElevenLabs image or video is fetched only from `storage.googleapis.com`
  (decision 0061); if a generation fails with "generation link answer is off its documented shape",
  ElevenLabs has moved its downloads: add the new host to
  `providers/elevenlabs_download.DOWNLOAD_HOSTS` after checking the reference.

- Transport, calls at once and voice: a Master Admin sets them on the Settings hub's Voice calls
  block (`GET` and `PUT /api/settings/voice`, decision 0140): `voice.transport` stays `RELAY` until
  the ElevenLabs spike passes; `voice.max_live_sessions` (default 5, 0 to 100) is the bought plan's
  concurrent-call limit; `voice.voice_id` is the ElevenLabs voice. Each save is audited
  (`settings.voice_updated`).
- Agent: `cd /opt/kalavigyan/current/backend && sudo -u kalavigyan bash -c 'set -a; . /opt/kalavigyan/.env; set +a; .venv/bin/python -m app.scripts.provision_voice_agent --dry-run'`
  prints the body; without `--dry-run` it creates or updates the workspace secret
  `KALAVIGYAN_VOICE_LLM_BEARER`, the client tools `show_on_map`, `open_stage`, `show_sources`,
  `offer_image` and the agent `KalaVigyan voice`, and prints the agent id (not a secret). Needs
  `PUBLIC_API_URL`, `VOICE_LLM_BEARER` and `ELEVENLABS_API_KEY`.
- Rotating `VOICE_LLM_BEARER` (quarterly): `gh secret set VOICE_LLM_BEARER`, deploy, then run the
  provisioning script again so the workspace secret matches; calls in progress end with a 401.
- Worker health: `kv-worker` writes `AppSetting` `worker.heartbeat` every 60 s and pings systemd's
  watchdog (`WatchdogSec=300` restarts a worker silent for 5 minutes); media options offer nothing
  while the last beat is older than 5 minutes. Its daily score sweep marks clips no score names and
  deletes them 90 days later (decision 0154).
- Upkeep: `kv-worker` runs `voice/daily_upkeep.daily_voice_upkeep` when it starts and every 24 hours
  after (decision 0140); its log line `daily voice upkeep` carries the JSON report of closed, purged,
  reconciled and refunded seconds, at error level when a call could not be settled.

## Deploy

```mermaid
%%{init: {"theme":"base","fontFamily":"Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif","themeVariables":{"fontSize":"15px","primaryColor":"#F2E9FE","primaryTextColor":"#1E1B2E","primaryBorderColor":"#9148D2","secondaryColor":"#FAEECD","secondaryTextColor":"#1E1B2E","secondaryBorderColor":"#CD9200","tertiaryColor":"#F3F1FA","tertiaryTextColor":"#1E1B2E","tertiaryBorderColor":"#A7A3BC","mainBkg":"#F2E9FE","nodeBorder":"#9148D2","nodeTextColor":"#1E1B2E","lineColor":"#AA69E9","textColor":"#857F9E","edgeLabelBackground":"#F9F5FF","clusterBkg":"#F9F5FF","clusterBorder":"#D6B6FB","titleColor":"#762CB1"}}}%%
flowchart TD
  subgraph Actions["GitHub Actions"]
    P([Push to main])
    BC{Backend checks}
    AF{"Comes after the release<br/>production serves?"}
    RF["Refused,<br/>nothing changes"]
    DB["Deploy backend<br/>OIDC, secrets to SSM"]
    SM["Smoke test<br/>through CloudFront"]
    G{"Is the API main needs<br/>the one answering?"}
    V["Web build<br/>Vercel deploy hook"]
  end
  subgraph Box["The box, over SSM"]
    R["release.sh"]
    M["Migrate, seed, import<br/>while the old colour serves"]
    S["Start the other colour"]
    H{"/health/ready answers?"}
    N["nginx switches"]
    K["The deploy rolls back"]
    W["Old colour stops,<br/>workers restart"]
    RP["Stale pages rebuilt<br/>by the release that serves"]
  end
  P --> BC
  BC -->|green| AF
  AF -->|yes| DB
  AF -->|no| RF
  DB --> R
  R --> M
  M --> S
  S --> H
  H -->|yes| N
  H -->|no| K
  N --> W
  W --> RP
  RP --> SM
  SM --> G
  G -->|yes| V
  classDef accent fill:#762CB1,stroke:#5F1C93,color:#FFFFFF
  class N accent
```

Automatic: a push to `main` that touches `backend/**`, `shared/**`, `infra/deploy/**`, `.claude/skills/**`, `frontend/public/skills/**`, `frontend/public/monographs/kit/**`, `backend-checks.yml` or `deploy-backend.yml` → **Backend checks** → **Deploy backend**. The web app follows the API (Frontend, below).

Before every push to `main` that touches `frontend/public/monographs/**`, `frontend/app/monographs/**` or `frontend/components/monograph/**`, all of these are read on the very commit that goes up: Hygiene, Frontend checks, **Nothing lost** (every page), the page gates of the twelve handmade crafts, their prints, and **Monograph parity** (`gh workflow run monograph-parity.yml --ref <branch> -f check=all`). Parity compares production unless `base_url` names a preview, so a change of the page itself is read again after the deploy. A drawing added to Kutch Ajrakh is named with its reason in `frontend/e2e/parity/monograph-parity.spec.ts`; until it is, the check stops there and compares no word and no picture. Read the verdicts in the logs, not only the colour of the run.

On that push Backend checks first runs `.github/scripts/checked_tree.sh checked <sha>`: every pull request run records, as its `checked-tree` artifact, a hash of the files its path filter covers as the merge holds them, and when a passing run of the pull request that brought the commit to `main` recorded the same hash, the lint, unit and database jobs are skipped and the run passes, since they would check the same files again. A direct push, a `main` that moved after the pull request was checked, or any lookup that fails runs them all.

Deploy backend (`.github/workflows/deploy-backend.yml`):

1. Refuses a commit that does not come after the release production serves: it checks out the
   whole history and runs `.github/scripts/release_order.sh descends <sha>` against the commit
   `/health` names. The commit production serves (a re-run) and any commit after it go on; an
   older or a sideways one fails before anything is changed, so re-running an old Backend checks
   or Deploy backend run never ships older code. When `/health` names no commit the deploy goes on
   with a warning; when it names one this repository does not hold, it is refused. To serve an
   older release, roll back on the box (Roll back, below; decision 0186). A commit the history
   rewrite of 2026-12-11 replaced is read by its id now, from `.github/scripts/rewritten-commits.txt`
   (`release_order.sh current <commit>` prints it; decision 0274).
2. Assumes `kalavigyan-deploy` through GitHub OIDC (no static AWS keys in GitHub; the role admits only this workflow and Deploy web app).
3. Copies changed secrets into `/kalavigyan/env`.
4. Uploads `git archive HEAD backend infra/deploy` to `s3://kalavigyan-media-<account-id>/deploy/backend/<sha>/KalaVigyan_API_Release-Build_<sha12>.tar.gz`.
5. Runs `infra/deploy/release.sh <sha>` on the box over SSM `AWS-RunShellScript`, logging to `deploy/logs/<sha>/`. The script installs units, renders the env, ships the logs, installs the renderer's browser (`install_renderer.sh`; a failure is a warning, and previews then say their pictures could not be made), installs and checks the upload scanner (`install_scanner.sh`; a failure is a warning, and uploads are refused until it runs), installs the CPython that `infra/deploy/python.pin` names into `/opt/cpython/<version>+<build>` unless it is there (over https, checksum checked before it is unpacked, staged then moved, root-owned; decision 0118), builds the venv with uv on that interpreter, writes `RELEASE=<sha>` to the release's `release.env` (the API colour reads it, so `/health` names the commit it runs), then `blue_green.sh release <sha> --within <seconds>`:
   1. migrate (`alembic upgrade head`; after three failed tries the live colour is stopped to free its pooler sessions, five more tries follow, and the live colour starts again as soon as one passes, so it serves through the seeds and the checks), seed (`seed_crafts`, `seed_claims`, `seed_districts`), bring the stored dataset records up to the registry (`sync_dataset_registry`, decision 0114) and import the curated dossiers (`import_curation`, decision 0053; a refused dossier exits 2 and stops the release like a failed seed), then rebuild the shared-science explorer's per-term summary (`refresh_shared_terms`, `docs/contracts/learning.md`) while the old colour serves; a non-zero exit of any of these six stops the release with "seeding failed" and nginx keeps the live colour, then sync crafts from both portals (`sync_portal_crafts`; a failure is a warning, the release goes on) and embed what the seeds and the import wrote (`embed_craft_descriptors`, then `embed_knowledge`, each bounded to 240 seconds; a failure is a warning too);
   2. start the other colour;
   3. wait for `/health/ready`: the new colour must start and reach its database, or it is stopped and nginx stays where it was;
   4. switch nginx;
   5. stop the old colour;
   6. restart the worker, the fetcher, the contribution queue and the renderer;
   7. rebuild the stale pages and stored documents (`rebuild_stale_pages`, below) now that only this
      release serves, then refresh the pages the web holds (`refresh_served_pages`). Each step's
      line in the log says how many seconds it took.

   It keeps the newest 5 releases.

   A release that stops before the switch (a failed migration, seed or retrieval floor, a colour
   that never becomes ready) points the idle slot back at the release it held, starts the workers
   again, and leaves nginx where it was. A release never outlives the SSM command that runs it:
   `release.sh` gives `blue_green.sh` what is left of `RELEASE_SECONDS` (2700, the command's
   `executionTimeout`) less 300 seconds, refuses to switch with less than 600 left, and a release
   still running at its limit is sent SIGTERM, which runs the same clean-up, and SIGKILL 240
   seconds later, a minute before SSM's own limit (decision 0173). A release that reaches its limit
   after its switch, while it rebuilds pages, keeps serving: the deploy run fails, the pages it did
   not reach are rebuilt by the nightly upkeep, and the release before is never started again on
   documents it cannot read (decision 0186).

   Pages (round 7): after the switch, once the old colour has stopped, `rebuild_stale_pages` (bounded by `PAGES_SECONDS` = 480, and `DOCUMENTS_SECONDS` = 420 for the stored documents) rebuilds only the page snapshots and stored documents whose stamp moved. It runs only after the switch because it writes those bodies in the new release's shape, which the release before's closed models may refuse (a field it does not know, such as `CitedSource.kind` from decision 0183, turns that page's read into a 500), and a release stopped before its switch then leaves them as the live release wrote them (`docs/contracts/infra.md`, Stored pages; decision 0186). A stamp hashes the page's data and a fingerprint of the code that builds pages (`services/page_code.py`), not the release, so a deploy that changes no page code rebuilds nothing; the report carries `pageCode`. The first deploy after a change to page code restales every page once.
6. Smoke-tests `https://d89rsltpszebp.cloudfront.net/health/ready` and waits until `/health` names the deployed commit.
7. Starts the web build (below), then, only when step 5 left stale pages, runs
   `kv-blue-green pages <sha>` over SSM (`PAGES_COMMAND_SECONDS`, 2400) while the web builds. The
   command refuses a release that is not the one alone serving, so it never writes a stored body in
   a shape the serving release cannot read. What it could not finish is a warning and a line in the
   run's summary; the release stays live.

Craft sync (`.github/workflows/craft-sync.yml`): daily at 21:37 UTC and on dispatch, runs `app.scripts.sync_portal_crafts` in `/opt/kalavigyan/current/backend` on the box over SSM, logging to `deploy/logs/craft-sync/<run id>/`. It prints one JSON report and fails when a portal did not answer (`docs/contracts/portal-craft-feed.md`).

Field voices sync (`.github/workflows/field-voices-sync.yml`): daily at 22:17 UTC (after the craft sync) and on dispatch, runs `app.scripts.sync_field_voices` on the box over SSM (up to 90 minutes), logging to `deploy/logs/field-voices-sync/<run id>/`. It prints `{ok, enabled, error, portals: [{portal, ok, skipped, error, streams: [{stream, pages, liveApplied, goneApplied, imagesStored, refusedPages, withdrawnUnlisted, portalScrubMisses, caughtUp, reconciled, error}]}]}` and fails when a portal or stream failed. While `FIELD_VOICES_ENABLED` is unset or false it reads nothing and succeeds; a portal that has not shipped the routes answers 404 and is reported `skipped: not_served`. To switch it on: `FIELD_VOICES_ENABLED=true` and `FIELD_VOICES_IMAGE_HOSTS` (both portals' bucket hosts, see `infra/.env.example`) at `/kalavigyan/env/`, with `CROSS_PORTAL_TOKEN`, `DESIGNER_PORTAL_API_URL`, `FIELD_REPOSITORY_API_URL`, `PUBLIC_WEB_URL` and `PUBLIC_API_URL` (https) already set, then `sudo kv-render-env`. Images are stored only when `S3_BUCKET` and an https `PUBLIC_API_URL` are set. Nothing reaches KalaVigyan until a portal has shipped its routes and set its own `CROSS_PORTAL_FIELD_VOICES_ENABLED` (and `FIELD_VOICES_RIGHTS_HOLDER` for images). On 19 December 2026 the field images already stored with a camera or file name as caption were put right on production directly, not by the sync: `caption` set to null, and `title` and `alt` recomputed from the placement labels as `field_voices_photos.photo_plan` does.

Alert digest (`.github/workflows/alert-digest.yml`): Mondays at 03:30 UTC (09:00 India time) and on dispatch, runs `app.scripts.send_alert_digest` on the box over SSM, logging to `deploy/logs/alert-digest/<run id>/`. It prints `{enabled, weekOf, readers, sent, failed, ok}`; while `ALERT_DIGEST_ENABLED` is unset or false it sends nothing and succeeds. To switch it on, after an SES sender identity is verified for `MAIL_FROM_ADDRESS` (region `MAIL_SES_REGION`) and the account is out of the SES sandbox: put `ALERT_DIGEST_ENABLED=true` at `/kalavigyan/env/ALERT_DIGEST_ENABLED` as above and re-render the box `.env` (`sudo kv-render-env`). Enabled without `MAIL_FROM_ADDRESS` it fails without sending. Readers opt in under Settings (decision 0063).

Coverage enrichment (`.github/workflows/coverage-enrichment.yml`): daily at 22:17 UTC and on dispatch, runs `app.scripts.embed_craft_descriptors` (missing craft name-and-alias vectors for the resolver, decision 0016), `app.scripts.embed_knowledge` (fills every missing claim, chunk and knowledge-piece vector, so the backlog is never embedded inside a learner's request, decision 0013), `app.scripts.link_compounds` (links every unlinked compound with a formula to its PubChem record, fills the formula and the PubChem record source of a compound whose CID a curated dossier or the science seed gave, when PubChem holds the same composition, and prints `{linked, filled, notFound, failed, ok}`, decisions 0045 and 0088), `app.scripts.build_craft_chapters` (keeps the 3D conformers of the curated and read crafts' compounds in the media bucket and `Compound.conformerKeptAt`, stores the Wikidata points of dossier places, rebuilds both page snapshots of every curated craft and every craft with a snapshot, logs an error naming a craft whose page changed under an unchanged stamp, and prints `{crafts, conformersKept, conformersWithout3d, pointsKept, pagesRebuilt, pagesChanged, failed, ok}`, decision 0098) and last `app.scripts.recheck_saved` (re-checks every saved explainer for new cited claims in its fields, writes "This answer got better" notes, no model call, prints `{checked, notified, ok}`, decision 0063) in `/opt/kalavigyan/current/backend` on the box over SSM, logging to `deploy/logs/coverage-enrichment/<run id>/`; the step fails when any of them fails. Since commit fdf478c it no longer researches crafts or rebuilds pieces (`app.scripts.rebuild_pieces` and `app.scripts.enrich_coverage` are not run; the dataset is curated by Claude Code, `docs/plans/dataset-curation.md`).

Running the same sha again re-renders the env and restarts the live release blue/green
(`kv-blue-green restart`, also the command after `kv-render-env`): it starts the release on the
other colour, waits for `/health/ready`, switches nginx, restarts the workers and points the idle
slot at the release it held before, so a rollback still finds it. A colour that cannot reach the
database on the new environment is never switched to; the run fails and the old colour serves on.

Frontend: the API goes first, then the web app. Vercel never builds from Git
(`frontend/vercel.json` turns Git deployments off for every branch); the production build is started through the
Vercel deploy hook (`/kalavigyan/env/VERCEL_DEPLOY_HOOK_URL`) by the action
`.github/actions/build-web-app`, which builds the head of `main` and takes the domain when it is ready.
Because the hook builds the head of `main`, not the commit that called it, the action first asks
the API which release it runs (`/health` names its commit) and diffs that commit against the head
of `main` over the **Backend checks** push paths (`api_ready.sh`). It calls the hook only when
nothing in those paths changed since, so a web build never ships ahead of the API it calls.

- A push that changes the API (any of the **Backend checks** push paths): the last step of
  **Deploy backend**, once the API answers ready through CloudFront and names the commit, starts
  the build, unless `main` has meanwhile gained an API change that is not live yet, whose own
  Deploy backend then builds. A failed backend deploy leaves the web app as it is.
- A push that changes only the web app (`frontend/**`): **Deploy web app** starts the build at once
  when the API that `main` needs is the one answering. While an earlier API push is still in
  Backend checks or Deploy backend, or failed there, it builds nothing and says so in a warning;
  the next Deploy backend that ships builds. A push that changes only the specs under
  `frontend/e2e/**` builds nothing; Frontend checks run them on the pull request (they no longer run again on `main`).
- By hand: run **Deploy web app** from Actions (it goes through the same check), or **Start a build** in admin
  settings.

No watcher or manual promote is needed. The nightly upkeep does not build the site: it refreshes only the pages whose content changed (decision 0119).

To check a branch before it ships, deploy a preview from
the repository root (the root `.vercelignore` uploads only `frontend/`):
`VERCEL_ORG_ID=<team id> VERCEL_PROJECT_ID=<project id> vercel deploy --yes`,
then run **Capture screens** or **Monograph parity** with that preview's address as `base_url`; both
pass the preview protection with `VERCEL_AUTOMATION_BYPASS_SECRET`.

## MCP server

The tools of `docs/contracts/knowledge-api.md` and `docs/contracts/open-work.md` at
`POST <PUBLIC_API_URL>/api/mcp`, the address to give an MCP client (decisions 0103 and 0101). The
same route also answers through the site at `<PUBLIC_WEB_URL>/api/mcp`, anonymously. Signing in
(OAuth 2.1, `docs/contracts/mcp-oauth.md`) needs `PUBLIC_API_URL` and `PUBLIC_WEB_URL` to be https
origins; the issuer is the API origin and the consent page is `<PUBLIC_WEB_URL>/oauth/authorize`.

1. Switch on: put `MCP_SERVER_ENABLED=true` at `/kalavigyan/env/MCP_SERVER_ENABLED`, then
   `sudo kv-render-env` on the box (a deploy also re-renders it).
2. Check: `curl -s -X POST <PUBLIC_API_URL>/api/mcp -H 'content-type: application/json' -d
   '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'` lists the read, proposal and open-work tools.
3. Switch off: `MCP_SERVER_ENABLED=false` and re-render; the route answers 404.

Protocol 2026-07-28 (decision 0235) needs nothing switched on: the same route lists the five skills,
runs long calls as tasks and asks the person through forms for clients that declare them. Tasks are
kept in the database (`McpTask`, decision 0241): a deploy keeps those that finished, fails those
still running with a reason to call the tool again, and the nightly upkeep deletes expired ones.
File uploads (`io.modelcontextprotocol/files`) are on while `MCP_FILE_UPLOADS_ENABLED` is
true, the default; to switch them off put `MCP_FILE_UPLOADS_ENABLED=false` at
`/kalavigyan/env/MCP_FILE_UPLOADS_ENABLED` and re-render, and clients fall back to the upload slots.
Claude sends files only to hosts Anthropic approved for a listed connector: email
`mcp-review@anthropic.com` (subject `Connector file hosts: KalaVigyan`) naming the API host, which
receives every upload, before relying on uploads from Claude.

### Reviewing over MCP (decisions 0170 and 0255)

An Admin or Master Admin with two-step verification on can review from their AI client.

1. Signed in on the site, add or reconnect the server in the AI client and tick Review on the
   consent page. `review` lasts as long as the connection: its tokens live an hour like the others
   and the client renews them silently, and the connection lasts a year from its last use (Sign-in
   lifetimes, above).
2. The client lists four more tools: `review_queue` (the queue and one item whole, the page
   proposals and, with `page`, one page as it stood and as it will be with its pictures, or with
   `published` a page's published items and one with its editable fields), `stage_reviews` (up to
   20 decisions, a page proposal's whole, by chapter or by component, source corrections, removals or
   edits a call, at most 100 a day), `refresh_pages`
   and `admin_reports`. A contributor's connection never sees them. Point the AI to the resource
   `kalavigyan://admin/published-content.md` before it removes or edits published content.
3. Nothing the AI stages is published. Open Review in admin settings: each open batch says "Proposed
   through <client> by <admin>"; untick what to skip, change an action or reason, and Confirm
   selected. An edit shows each field's before and after, and is confirmed with the values it was
   staged with. Each item is checked again and applied as the Review page applies a decision, audited
   with the client and the person who confirmed it, and the pages it touched are refreshed. A removed
   contributed map layer leaves the site's map at once. A batch waits until it is confirmed or
   discarded; Discard batch closes one unapplied. A client that shows forms (protocol
   2026-07-28, Claude Code among them) asks the Admin at once, in the client, to confirm all, some or
   none of the batch just staged, with what each item does and, for a page, a link that opens it on
   Review as it stood and as it will be; the same checks and audits run, and what is not confirmed
   there waits here (decision 0243).
4. Who staged what: `StagedReview` and `StagedReviewItem` (who, which client, when, each decision),
   and the audit actions `review.staged_applied`, `review.staged_discarded` and each decision's own.

### Open data with a DOI (decisions 0116 and 0130)

`.github/workflows/open-data.yml` (dispatch only, from `main`) builds a release of KalaVigyan's open knowledge on the box (`app.scripts.build_open_data`), deposits it on Zenodo from the runner and records it (`OpenDataRelease`); `/data` and `GET /api/open-data` show it. Before the first release the owner, once:

1. Creates an account on https://sandbox.zenodo.org and one on https://zenodo.org.
2. On each: Account, Applications, Personal access tokens, New token named `kalavigyan-open-data` with the scopes `deposit:write` and `deposit:actions`.
3. Adds them as repository secrets `ZENODO_SANDBOX_TOKEN` and `ZENODO_TOKEN`.

A dispatch without `publish=true` goes to the sandbox; `publish=true` publishes on Zenodo and needs `ZENODO_TOKEN` (the run stops before sending anything without it). The Zenodo token never reaches the box. A published version is never rebuilt.

A craft release (decision 0130): give `craft` its exact slug, for Kutch Ajrakh `Kutch-Ajrakh` (`gh workflow run open-data.yml -R craftecosystem-ui/KalaVigyan --ref main -f craft=Kutch-Ajrakh`, unticked so it goes to the sandbox). Its first run opens a new Zenodo record with its own concept DOI; later runs for the same craft add versions to it, never to the whole-knowledge record. An unknown or merged slug stops the run at `latest`, before anything is sent. Until the owner says otherwise (2026-11-22: "do not publish anything yet, just sandbox it"), craft releases run on the sandbox only.

### Contributions at scale (round 7)

- **Allowances and rate limits** are counted in Postgres (`AllowanceBucket`, `core/allowances.py`): allowances per account and kind in each clock hour (UTC), every rate limit of `core/rate_limit.py` in its sliding window (decision 0139), so a restart does not reset them and both deploy slots share them; the scholarly services' pace and requests in flight are shared the same way (`SourcePace`, `SourceLease`, `core/paces.py`); the nightly upkeep deletes buckets over a day old. A refusal saying the call "could not be counted" means the allowance database was unreachable or slow; it lifts in a minute.
- **The release checks**: the post-deploy check reads `E2E_EMAIL` and `E2E_PASSWORD`, takes an optional `base_url`, operates every control of the live site (`frontend/e2e/release/controls.spec.ts`) and skips its page job after a deploy that built no web. Lighthouse on a preview blocks `vercel.live`, whose feedback toolbar otherwise costs best practices; production never carries it.

- **The contribution worker** `kv-contributions` (a systemd unit beside `kv-worker` and `kv-fetcher`,
  restarted by every deploy) takes queued proposals and runs their gates off the request
  (`docs/contracts/knowledge-writes.md`). Read it with `journalctl -u kv-contributions`. Its
  concurrency is `CONTRIBUTION_WORKERS` (4 in the unit since the pooler went to 45; a larger number
  runs only as many gates as its connection budget carries, 4 today, decision 0163). To drain the queue by
  hand: `python -m app.scripts.contribution_worker --once` (Shell on the box).
- **Picture screens** need an enabled CAPTION route (a vision model, Settings, Routing). Without
  one, every picture waits for a person as `UNSCREENED`. After the deploy that adds them, run
  `python -m app.scripts.fingerprint_pictures` once so stored pictures get their perceptual
  hashes, and restart `kv-fetcher` if a deploy did not.
- **Open-licence pictures** (`give_pictures` with `page_url`, decision 0192) need no key: the API
  reads `commons.wikimedia.org`, `api.openverse.org` and Flickr's oEmbed
  (`www.flickr.com/services/oembed/`) with the research contact as its user agent, and the fetcher
  reads the file. A picture refused with "<site> could not be read just now" means that site did
  not answer; check the API's outbound reach to it before anything else. Each one is an
  `ImageContribution` with origin `OPEN_LICENCE` and an `OpenPicture` row holding its licence
  evidence, reviewed in the queue like any picture.
- **Live research write-back** can be checked read-only with `python -m app.scripts.write_back_report`
  (the runs of the last 14 days, their gate checks and states).
- **Where each write-back belongs** (decision 0136): `python -m app.scripts.write_back_filing
  --answer <answer id>` or `--since YYYY-MM-DD` re-runs today's filing on each live-research fact's
  statement, quote, the stored passage and the source's title, and prints where it would be filed
  against where it is, plus the facts with no gate checks. It never writes. A reviewer acts on it in
  the review queue: approve (optionally with `craft` to file a held fact under another craft) or
  reject. Held facts are `DRAFT`, which no reader or search sees.
- **After each round of live research** (decision 0163): run the filing report with `--since` the
  round's first day and read the facts it lists as held or refused. The places that hold or refuse
  a fact are word lists, so extend them from what it shows: a region or culture abroad that let a
  fact through, another sense of a place word that held one, or a name left out, each in
  `backend/app/data/places_abroad.json` (`regions`, `cultures`, `otherSenses`, `leftOut`; its
  countries stay Natural Earth's sovereign states, which a test holds), in a change of its own.

## Nightly upkeep and page builds

`docs/contracts/nightly-upkeep.md` names the schedule, the bounds and the commands. The nightly
workflow runs `app.scripts.nightly_upkeep` on the box over SSM, which rebuilds stale snapshots and
documents and then refreshes only the pages whose content moved through the web's `/api/revalidate`
(`WEB_REVALIDATE_SECRET`); a night that changed nothing sends nothing and no site build runs
(decision 0119). Releases and "Start a build" in admin settings still build through the Vercel
deploy hook, read from `/kalavigyan/env/VERCEL_DEPLOY_HOOK_URL` (SecureString; never printed);
without it "Start a build" answers 503.

To publish without waiting for the night (decision 0170), an Admin presses Refresh pages now in admin
settings, or an AI client with the `review` scope calls `refresh_pages {start: true}`: one
background job in the API rebuilds the stale snapshots and documents (the night's bounds, 8
minutes at most) and refreshes the pages that changed. One job runs at a time, the night's
included (a running refresh makes the night skip its page steps, reported as `pagesSkipped`); a
second start within 10 minutes is refused. The Master Admin's Refresh every page, once a day and
after a confirmation, refreshes every page the site lists. No model is called. A job that stopped
without finishing (a restart) is marked failed by the next start, 15 minutes after it began;
`PageRefreshJob` holds each job's progress and outcome, and `site.pages_refresh_started` who
started it.

## Bulk export

`python -m app.scripts.export_knowledge --out <folder> [--craft <slug> ...]` on the box writes one
JSON file per craft (`docs/contracts/knowledge-api.md`, Bulk export); the same document is served
at `GET /api/knowledge/crafts/{slug}/export`.

A page as a reader's PDF or Word document (decisions 0206, 0208, 0214) is `GET
/api/crafts/<slug>/monograph/pdf` or `/docx`, and for a family or a category page
`/api/families/<slug>/monograph/<fmt>` and `/api/categories/<slug>/monograph/<fmt>` (`lang` as the
page's route takes it), answered as a five-minute signed link; every such page offers them as its
Download menu. The file is built once per served tag, whatever the day, and kept under
`exports/00000000-0000-0000-0000-000000000001/` in the media bucket under its name without a day
(the download is named for its day), which the `expire-page-exports` lifecycle rule clears a day
after it was filed and `expire-exports` a day after that from the bucket's noncurrent versions, so
the file of a version a removal dropped is gone within two days (decision 0219); nothing else keeps
or deletes it, and no IAM change is needed (the box role, and the media user while it exists, already put and read `exports/*`). A route answering 503 `This file can't be made right now.` means
`S3_BUCKET` is not set on that process or the bucket refused; 503 with `Retry-After: 30` and
`Other files are being made just now.` means both of the process's page export slots stayed busy
for 5 s; 429 with `Retry-After` means that address or account started 10 new files in 10 minutes.
Before a file is built the API reads the open-licence pictures the page shows: Commons files from
`upload.wikimedia.org`, and the pictures the site serves itself (Kutch Ajrakh's
`/monographs/kutch-ajrakh/img/`) from the host of `PUBLIC_WEB_URL`, which must be https for them to
be read; four at once, and a picture not read within 10 s is given by its description and credit,
and that file is used again for the rest of the hour it was built in, so a download in a later hour
reads the pictures again.

## AI spend and token limits

No caps for now, on anyone, in money or tokens (owner, 2026-11-18; decision 0093). Every cap is
still a setting whose default is "none", and every call is still reserved and settled in
`UsageEvent` with its cost, so `/admin/usage` shows all spend; voice seconds and media units are
still written to `QuotaLedger`.

Migration `0029_unlimited_ai_use` is the one data step. The deploy's `alembic upgrade head` runs
it once, while the old colour serves; a second run changes nothing. It changes these production
rows:

- `AppSetting`: deletes `AI_MONTHLY_CEILING_USD`, `AI_MEDIA_CAP_USD`, `AI_ROLE_DAILY_USD`,
  `AI_DEGRADE_AT_FRACTION` and `AI_ANSWER_CAP_USD` (seeded as $800, $150, the per-role daily caps
  and 0.8; the answer caps if a Master Admin had stored them), so the code defaults, none, govern.
  `AI_MODEL_PRICES`, `SIGN_UP_MODE`, `DOMAIN_ALLOWLIST` and the `voice.*` rows are not touched.
  Until the switch the old release reads the missing rows as its own capped defaults and keeps
  answering.
- `QuotaPolicy`: `perDay` and `perMonth` to NULL on every row (the seeded seconds, images and
  videos per role). Since decision 0146 this table is the daily allowances' one home, read by
  `core/daily_allowances`; every row is unlimited.
- `RoutePolicy`: `maxOutputTokens` to NULL on every row (seeded as 8192 for `TRANSLATE` and 2048
  for `SUMMARISE`, plus any set in AI routing), so each call asks for its model's documented
  maximum: 128,000 for the Claude models, 65,536 for the Gemini text models, 16,384 for Gemini
  3.8 Flash TTS, 128,000 for the OpenAI fallbacks and 384,000 for DeepSeek, so no route asks for
  fewer tokens than the row held.

After the deploy: `GET /api/settings/ai-budget` as the Master Admin answers `null` for the
ceiling, the media cap, the degrade mark, every role's daily cap and every depth's answer cap, and
`/admin/usage` shows "This month" with "No monthly ceiling".

To bring a cap back: the AI budget screen (`/admin/budget`, Master Admin, a two-step code to
save; an empty field is no cap), or `PUT /api/settings/ai-budget` with a step-up code and the
values (`monthlyCeilingUsd`, `mediaCapUsd`, `roleDailyUsd`, `degradeAtFraction`, `answerCapUsd`,
`dailyAllowances`; an explicit `null` lifts one again). Daily seconds and media units are
`QuotaPolicy.perDay`, which every process reads within 30 s (decision 0146). A per-route output
cap is `maxOutputTokens` in AI routing (never above the model's maximum). The deploy does not
reset any of these.

To put back what the data step cleared, set each value where it now lives, as above. The seeded
daily allowances were, per role and day, Student 600 voice seconds, 5 images and no video,
Researcher 1,800, 30 and 5, Professor 1,800, 50 and 10, and Admin 3,600, 100 and 20
(`EARLIER_QUOTAS` in `backend/migrations/versions/0029_unlimited_ai_use.py`): enter them as
`dailyAllowances` on the AI budget screen. The `TRANSLATE` and `SUMMARISE` output caps were 8192 and
2048: set `maxOutputTokens` on those two routes in AI routing. Never undo the data step with
`alembic downgrade`: the head is far past `0029_unlimited_ai_use`, so a downgrade to
`0028_roles_and_contributions` would undo every later migration in turn, each committed on its own,
and drop the tables they added with their rows. In production `backend/migrations/env.py` refuses it
(Roll back, decision 0174).

## Geo ETL

**Geo ETL** (`.github/workflows/geo-etl.yml`, dispatched; on a pull request that touches `etl/geo` it runs only the lint and tests) first lints and tests `etl/geo`, then extracts the district statistics on a matrix and, for `riverlines`, the river lines and one TopoJSON per basin in a single job. With `load` it upserts the district tables, and uploads the topologies under `media/rivers/<edition>/<mainRiv>/<sha256>/` (content-addressed, decision 0050) then replaces `RiverBasin`, `RiverReach` and `RiverReachDistrict` in one transaction. The load jobs read `DATABASE_URL`; the river load assumes `kalavigyan-river-load` through GitHub OIDC (the variable `AWS_RIVER_LOAD_ROLE_ARN`; the role may only put, read and delete objects under `media/rivers/` and list that prefix) and reads `AWS_REGION` and `MEDIA_BUCKET`. It holds no long-lived AWS key. Contracts: `docs/contracts/geo.md`; datasets and licences: `docs/DATA_SOURCES.md`.

Before the first river load, once: the owner applies `infra/terraform` (it adds the role `kalavigyan-river-load`, its policy and the output `river_load_role_arn`) and sets the repository variable, by re-running `infra/scripts/seed_secrets.py` or directly:

```bash
gh variable set AWS_RIVER_LOAD_ROLE_ARN --repo craftecosystem-ui/KalaVigyan --body "$(terraform -chdir=infra/terraform output -raw river_load_role_arn)"
```

The `load-rivers` job stops with a named error when the variable is unset.

After the backend deploy that carries migration `0016_river_reaches` (decision 0043), dispatch these one at a time (the `geo-etl` concurrency group keeps one pending run):

1. River lines and basin topologies: datasets `riverlines`, load on (states and shards do not apply).
   ```bash
   gh workflow run geo-etl.yml --repo craftecosystem-ui/KalaVigyan -f datasets=riverlines -f load=true
   ```
   The `rivers` job's summary gives the reaches, basins and the largest file; `load-rivers` prints the topologies uploaded and the rows written. Check: `GET /api/rivers/<mainRiv>` for a basin of `RiverBasin` answers 200 with an `ETag`. Re-running is safe: a file already stored under its digest is not uploaded again, and a changed file goes to a new key; once the rows are committed, every file under `media/rivers/` that no basin of the load names is deleted (`load_rivers.delete_superseded`, decision 0160), and a delete the bucket refuses fails the job after the rows are in. The delete needs the role's `s3:DeleteObject`: the owner applies `infra/terraform` once before the first river load after that change.
2. Rainfall and temperature, 1981 to last year, with their trends (decision 0065): after the backend deploy that carries migration `0021_climate_trend_stats` (the load writes the stats `TREND_PER_DECADE` and `TREND_P_VALUE`, which the database refuses before it). Datasets `chirps,ghcncams`, states `all`, shards `24`, load on, prune on.
   ```bash
   gh workflow run geo-etl.yml --repo craftecosystem-ui/KalaVigyan -f datasets=chirps,ghcncams -f states=all -f shards=24 -f load=true -f prune=true
   ```
   `chirps` runs on 24 shards (45 annual and 540 monthly files a shard, about four times the old ten-year run, so each shard stays well inside the 350-minute limit) and writes the CHIRPS dataset row over `1981-<last year>`: the yearly series, the annual and twelve monthly normals and the trend of every district with all years. `ghcncams` is one job whatever the shards: it downloads the GHCN CAMS file (about 190 MB) once and writes each district's yearly mean temperature, normal and trend over the same years. `prune` deletes each loaded district's older rows of the two datasets, so the ten-year normals of the last CHIRPS load (`2016-2025`) do not linger beside the new ones. Then the seasons blocks credit the rainfall as a monthly normal over `1981-<last year>`, and the climate builder finds trends once `climate_risk` is built. Checks, read-only on the box: `select count(distinct v."districtLgd") from "DistrictEnvValue" v join "EnvDataset" d on d.id = v."datasetId" where d.code = 'CHIRPS_3_0' and v.variable = 'monthly_precipitation' and v."depthOrPeriod" like d.period || '-%'` should be 752, and `select d.code, count(distinct v."districtLgd") from "DistrictEnvValue" v join "EnvDataset" d on d.id = v."datasetId" where d.code in ('CHIRPS_3_0', 'GHCN_CAMS_T2M') and v.stat = 'TREND_PER_DECADE' and v."depthOrPeriod" = d.period group by d.code` should give 752 for CHIRPS and, for GHCN CAMS, 752 less the districts the run summary lists under `districtsWithoutCells` (a district with no 0.5 degree land cell, such as an island). Then replace the placeholder Kachchh trend in `shared/explainer.phase-d.golden.json` with the loaded row (`docs/TECH_DEBT.md`, decision 0062).
3. The districts each reach crosses, and groundwater (decision 0153): after the backend deploy that carries migration `0077_state_and_reach_districts`, which adds `RiverReachDistrict`. Until this load the table is empty and `rivers_loaded` is false, so no new region story is built and a stored one lights its districts at the source with no stretch. Datasets `riverlines,groundwater`, load on.
   ```bash
   gh workflow run geo-etl.yml --repo craftecosystem-ui/KalaVigyan -f datasets=riverlines,groundwater -f load=true
   ```
   The `rivers` job writes each basin file with each reach's districts, the river names (`river-names`, which installs `osmium-tool` and reads the Geofabrik India extract into the runner's temporary folder, never the cache) and the reach districts; `load-rivers` uploads the changed topologies and replaces `RiverBasin`, `RiverReach` and `RiverReachDistrict`. The groundwater extract reads `DATA_GOV_IN_API_KEY` (GitHub secret; Parameter Store `/kalavigyan/env/DATA_GOV_IN_API_KEY`). GitHub's runners could not connect to `api.data.gov.in` on 2026-11-23 (run 45088759547, `ConnectionError`; the address answers from India), so until the portal answers them the `groundwater` part fails and only `riverlines` loads: dispatch `-f datasets=riverlines -f load=true` for the river load alone. Check, read-only on the box: `select count(*), count(distinct "hyrivId") from "RiverReachDistrict"` matches the job summary's reach districts and is non-zero. The river names are not loaded: the two `river_names.*.json` files of the run's `geo-river-lines` artifact are copied unchanged into `backend/app/data/rivers/` in a reviewed change (`docs/DATA_SOURCES.md`, River names).

The plan job resolves the CHIRPS last year once and passes it to every shard (`--chirps-last-year`). A part fails when a district is silent, or has no valid cells and is not in `etl/geo/geo_etl/coverage.EXPECTED_WITHOUT_CELLS`: check the grid, then add the district there with its evidence, or fix the read. A remote file is probed first (only 404 or 410 means absent) and every read finishes within 600 s (`geo_etl/remote.py`).

## How to curate a craft

The plan is `docs/plans/dataset-curation.md`; the dossier format and every rule are in
`docs/contracts/curation.md` (decision 0051). Run from the repository root on the laptop with the
backend environment (`backend\.venv\Scripts\python.exe` on Windows; `backend/.venv/bin/python`
elsewhere). No model or keyed API is called; `fetch.py` and `verify.py` make plain HTTP requests.

1. Read each source as the verifier will, and copy quotes only from these numbered lines:
   ```bash
   backend/.venv/Scripts/python.exe tools/curation/fetch.py "https://<the source page or PDF>" --out <scratch file>
   ```
   When it prints `read: ARCHIVE ...`, the live page refused and the text came from the Wayback
   Machine: put the printed `archivedUrl` on the source. For each picture, read its Commons file
   page the same way and copy the printed `url`, `width`, `height`, `author`, `licence` and
   `licenceUrl` into the dossier:
   ```bash
   backend/.venv/Scripts/python.exe tools/curation/fetch.py --picture "https://commons.wikimedia.org/wiki/File:<name>"
   ```
2. Write `backend/app/data/curation/<CraftSlug>.json` (`<CraftSlug>` as on the master list or the
   portal craft register `backend/app/data/portal_craft_register.json`, for example
   `Kutch-Ajrakh`), recording every query in `searched`. A catch-all or All India craft is
   `"scope": "FAMILY"`; a category master document is
   `backend/app/data/curation/categories/<CategorySlug>.json` with `"scope": "CATEGORY"` and
   `categorySlug`, and the steps below take its path the same way (contract, Scope).
3. Verify every quote against a fresh fetch; this writes `<CraftSlug>.check.json` beside it and
   prints one line per source that could not be read and per quote not found:
   ```bash
   backend/.venv/Scripts/python.exe tools/curation/verify.py backend/app/data/curation/<CraftSlug>.json
   ```
   Drop each failing quote, each claim left without one, and each unreadable source with its
   claims, then verify again.
4. Run the offline checks; this prints one line per problem and writes nothing (the index is
   the lead's, step 5):
   ```bash
   backend/.venv/Scripts/python.exe tools/curation/check.py backend/app/data/curation/<CraftSlug>.json
   ```
   Fix and repeat steps 3 and 4 until both print nothing. An edit to a source or a quote needs
   step 3 again; prose and structure edits need only step 4. The draft follows the curator
   checklist in `docs/contracts/curation.md`.
5. Once per batch, the lead checks every dossier and regenerates
   `backend/app/data/curation/index.json`, then confirms it as CI will (`--check-index` writes
   nothing and fails on a stale index):
   ```bash
   backend/.venv/Scripts/python.exe tools/curation/check.py --write-index
   backend/.venv/Scripts/python.exe tools/curation/check.py --check-index
   ```

After a change of the dossier schema version (`docs/contracts/curation.md`, Migrating a
dossier), the lead rewrites every dossier once, then runs step 5:

```bash
backend/.venv/Scripts/python.exe tools/curation/migrate.py
```

## Import the curated dossiers again

The deploy imports every checked dossier after the seeds (above). To re-run it on the box by hand
(it is idempotent: a second run reports an empty `changed` for every dossier and withdraws no
more edge sentences):

```bash
cd /opt/kalavigyan/current/backend && sudo -u kalavigyan bash -c 'set -a; . /opt/kalavigyan/.env; set +a; .venv/bin/python -m app.scripts.import_curation'
```

It prints one JSON report: `withdrawnEdgeSentences`, `imported`, `refused`, `waiting`, and per
dossier its `status`, `changed` row counts, `problems` and `droppedSentences` (overview sentences
the prose validator refused). Exit 2 means a dossier was refused; its `problems` are the
checker's lines. `WAITING` is a portal-added craft the portal craft sync has not stored yet.
To see a dossier's craft page without a database, from `backend/` on the laptop:

```bash
.venv/Scripts/python.exe -m app.scripts.import_curation --preview Kutch-Ajrakh --family Textiles-Based-Craft-Category --inputs ../shared/craft.page.inputs.json --out ../shared/craft.page.golden.json
```

`--family` borrows a family dossier's science (its reactions and claims) and `--inputs` adds the
stored rows of a fixture file (geo values, conformers, explainers); without them the chapters show
only what the dossier holds. That command also regenerates the craft page fixture after a change
to the Kutch Ajrakh dossier, the Textiles family dossier, the inputs file or the page; `tests/contracts/test_craft_page_contract.py` fails until it is rerun. The page of a
craft with no dossier, beside the Kutch Ajrakh one, is the second fixture:

```bash
.venv/Scripts/python.exe -m app.scripts.import_curation --register-preview Farrukhabad-Prints --with-dossier Kutch-Ajrakh --family Textiles-Based-Craft-Category --out ../shared/craft.page.register.golden.json
```

The same run imports the category dossiers of `curation/categories/` and reports them under
`categories` (`imported`, `refused`, per dossier `status`, `changed`, `problems`); a refused one
also exits 2. The category goldens are regenerated, from `backend/`, with:

```bash
.venv/Scripts/python.exe -m app.scripts.import_curation --category-page Leather-Craft-Category --dossier tests/curation/fixtures/categories/Leather-Craft-Category.json --out ../shared/category.page.golden.json
.venv/Scripts/python.exe -m app.scripts.import_curation --category-page Paper-Craft-Category --out ../shared/category.page.not-curated.golden.json
.venv/Scripts/python.exe -m app.scripts.import_curation --category-list --dossier tests/curation/fixtures/categories/Leather-Craft-Category.json --out ../shared/category.list.golden.json
```

`tests/contracts/test_category_contract.py` fails until they are rerun after a change to the
fixture or the category page (`docs/contracts/category-page.md`).

## Release gate (round 7)

- **Post-deploy check** (`.github/workflows/post-deploy.yml`): runs after Deploy web app and Deploy
  backend on main once production serves the deployed commit (the site's `/api/version` names it or a
  later commit, and the API's `/health` names that release, a later one, or one since which main
  changes nothing the API serves, `.github/actions/await-build/served.sh`, decision 0249; a commit
  the 2026-12-11 rewrite replaced is read by its id now, decision 0274), hourly (is
  production serving the newest main commit, or did that commit reach
  main less than 90 minutes ago, counted from its newest run of Backend checks, Deploy backend or
  Deploy web app?), in full daily at 03:17
  UTC, and by hand: `gh workflow run post-deploy.yml -R craftecosystem-ui/KalaVigyan -f
  commit=<sha>`. It reads the key pages (`KEY_PAGES`, `frontend/e2e/release/keyPages.ts`), the public MCP tools and `GET /api/site/dropped-pieces` (it
  fails naming each published page that drops a piece, decision 0306; `E2E_PRODUCTION_DATA` keeps it off pull requests), and keeps two issues: `Production is
  not serving main` and `Production pages or MCP tools are failing`, each closed when its check
  passes. Once production serves the deployed commit it starts **MCP client** and **Monograph parity** on
  main. After Deploy backend only (`E2E_SIGN_IN_PROBE`), it also starts one Expert answer with the
  E2E account, waits for its research to begin, signs in twice beside it and fails when a sign-in
  takes more than 10 s (`frontend/e2e/release/signInProbe.ts`, decision 0146); it then closes the
  answer, so the probe spends one partly researched Expert answer per backend deploy.
- **`/api/version`**: `curl -s https://kalavigyan.vercel.app/api/version` names the commit production
  was built from.
- **MCP client** (`mcp-client.yml`): the official MCP TypeScript SDK signs in through OAuth (dynamic
  registration, PKCE, the consent page with the E2E account) and calls tools against production,
  daily and after each post-deploy check. It needs the secrets `E2E_EMAIL` and `E2E_PASSWORD` and the
  variable `API_BASE_URL`, and keeps the issue `The MCP client cannot sign in to production`.
- **Agent acceptance** (`agent-acceptance.yml`, by hand only, decisions 0234, 0237 and 0240): a
  contributor's AI builds a page from one line. The Professor E2E account signs an MCP client in
  through the consent page (`read contribute`), then Claude, driven through the Claude API's MCP
  connector with only the reading, source and draft tools offered, and `preview_page` called by the
  run itself, works on the request until it stops or reaches the cap. Nothing is proposed, published
  or reviewed; the connection is revoked at the end. Run it after a release that touches the MCP
  path, from main:
  `gh workflow run agent-acceptance.yml -R craftecosystem-ui/KalaVigyan --ref main -f
  craft=Sanganeri-Hand-Block-Printing -f request="Deepen this craft's page to the KalaVigyan bar." -f
  cap=25 -f model=claude-opus-5-5` (every input has that default, so a bare dispatch runs it). A run
  costs at most about its cap in API spend (above 1 and at most 40 US dollars; the loop stops before
  the cap less the 1 dollar kept for the second opinion, passing it by at most one turn) and up to
  three hours of runner time. The artifact `agent-acceptance-<run id>` holds the transcript (every
  call's arguments and result, cut at 4,000 characters with their full sizes), the model's last
  preview with its pictures (kept by the run, never sent to the model; the run adds `read_pictures`
  to every preview it calls, since the model cannot see them, so the server reads them too: at most
  0.50 US dollars of the site's own judge budget for each new set of pictures, outside the cap,
  decision 0237), the private link and the cost with each tool's estimated share; the job summary
  says how far the build got, lists the tool calls with their estimated tokens and dollars, each tool
  error with its message, the components by kind, the preview's verdicts, the pictures and the cost,
  the model's own design critique and the server's notes, and a second opinion on the pictures that
  weighs those notes and never passes or fails the run. It needs the secrets `ANTHROPIC_API_KEY` and
  `E2E_PROFESSOR_*` and the variable `API_BASE_URL`.
- **Retrieval evaluation** (`retrieval-eval.yml`): runs `app.scripts.eval_retrieval` on the box,
  weekly and by hand, from main only (the jobs role trusts main and this workflow's file):
  `gh workflow run retrieval-eval.yml -R craftecosystem-ui/KalaVigyan --ref main` (`-f cap=<USD>`
  lowers the judge's spend, at most 1 US dollar). It scores the hand-written and generated questions
  in the reranked and the fused order against `backend/app/data/eval/floors.json`, one Voyage rerank
  per question, and keeps the issue `Retrieval fell below its floor`; a run whose rerank failed warns
  and leaves the issue as it is.
  Its artifact holds the judged revision of the generated questions: commit `retrieval_questions.json`
  over `backend/app/data/eval/generated/retrieval_questions.json` when `generatedRevision` rose.
  Each finished run, as each answer-quality run and each release's retrieval check, also stores its
  summary in `EvalRun`, which the admin `evaluations` report over MCP reads (decision 0176); the full
  report stays the workflow's artifact.
- **Gate judge evaluation** (`judge-eval.yml`): runs `app.scripts.eval_judges` on the box every night
  at 01:37 UTC and by hand from main: `gh workflow run judge-eval.yml -R craftecosystem-ui/KalaVigyan
  --ref main`. Judge calls score the duplicate and novelty judges on the labelled cases in
  `backend/app/data/eval/judge_cases.json` and fail below its floors (decision 0149); the summary lists
  each case judged otherwise than labelled. The same run scores a section's faithfulness
  (decision 0250) and the SUPPORT gate whole on its labelled statements (decision 0278).
- **MCP contribution round trip** (the `contribution` job of `post-deploy.yml`): after a release is
  served, the Professor E2E account (`E2E_PROFESSOR_*` secrets) proposes a test fact through MCP
  quoting a page with no open licence, whose statement is the quote itself, so the SUPPORT gate passes it
  in code under any mode (decision 0278; a marked statement its quote does not state was held for review
  under HOLD, and a held draft cannot be retracted), checks that `get_facts`, the field's coverage count and the
  craft page show it to a signed-out reader without the quote, retracts it and checks it is gone. The
  craft and field are chosen when it runs (decision 0251): the first craft page in slug order that is
  not authored and holds no fact in some field (`GET /api/crafts/coverage`), at its first such field,
  or past them the catalogue's other crafts read on their record page; the summary names the choice.
  Before that it retracts its own published test facts of earlier runs (idempotency key
  `release-check:`, among the account's 50 newest proposals). A proposal not checked within 4 minutes is
  waited for 10 more, retracted if published, and fails the check as a slow queue.
- **Lead scripts for contributions** (on the box, as `kalavigyan` with the box's `.env`):
  `python -m app.scripts.rejudge_differing` re-judges every live pair flagged sources differ and
  writes nothing; `python -m app.scripts.retitle_sources` prints `{titles, authors}`: the sources whose title is a
  file name or under three words, and those whose authors hold a PDF producer's word such as `sys`
  (`research/front_page.producer_token`), each with its id, title, url and citations, for the lead
  to correct by hand; `--set <id> --title "<the work's title>"` replaces a title with an audit row;
  `python -m app.scripts.source_journals` reads the journal of every stored source with a DOI and no
  journal from Crossref and prints it (`--limit <n>` to read fewer), and `--write` stores each one found;
  `python -m app.scripts.source_grades` reads every held source graded by its host whose DOI is known
  (proposed or found by web search at its DOI address) from Crossref and OpenAlex, and every one read
  through an archive (a Wayback Machine copy by its original's host, an Internet Archive item by its
  record at `archive.org/metadata`), and every other one by the work OpenAlex lists at its address or
  the one work of its exact title and year, and prints `{read, changes, doisFound, written,
  pagesRefreshed, sources [{id, doi, copy, from, to, foundIn, record, matched, storesDoi}]}`
  (`--limit <n>` to read fewer); `--write` stores each grade that differs, and each DOI found that no
  other source holds, with a `source.regraded` audit row and refreshes the pages citing it (decisions
  0265, 0266, 0267); `python -m app.scripts.signed_sources` lists every source held at an address
  signed for a storage grant (`X-Amz-Signature`, `X-Goog-Signature`, `Key-Pair-Id`, `Signature` with
  `Expires`) with the unsigned address its proposals or its evidence id gave, or figshare's
  `ndownloader/files/<id>` for a figshare storage key, and prints `{read, found, written,
  pagesRefreshed, sources [{id, from, to, foundIn, given}], sharedAddresses [{address, sources}]}`;
  `--write` stores each address found that no other record holds, with a `source.unsigned` audit row,
  and refreshes the pages citing it; an address `sharedAddresses` names as another record's stays
  signed on the record that would have taken it (decisions 0271 and 0284);
  `python -m app.scripts.recheck_failed_quotes` re-reads every source holding a `ClaimSource` with
  `quoteCheck = FAIL` and a quote, as the nightly re-check reads it (decision 0304), and prints `{write, sources, failing, found,
  written, claimsLifted, pagesRefreshed, bySource [{url, failing, found, outcome, problem}]}`;
  `--write` sets `PASS` and `checkedAt` on each failing quote now found, leaves every other row as
  it was, and refreshes the pages of the claims whose hold that lifts (`claimsLifted`, their ids).
  Run it once after the release that carries decision 0304, without `--write`, to count what returns:
  `cd /opt/kalavigyan/current/backend && sudo runuser -u kalavigyan -- bash -c "set -a; . /opt/kalavigyan/.env; set +a; exec ./.venv/bin/python -m app.scripts.recheck_failed_quotes"`,
  the next night judges them; `--write` is needed only to pass them sooner.
  On 5 December 2026 a one-off step after that release, not done by the script, reset about 110
  `FAIL` quotes on sources the matcher could not judge to `NA`, and since decision 0288 the SUPPORT
  re-check judges facts with `NA` quotes.
  `python -m app.scripts.recheck_structure_facts` puts every fact an approved structure proposal wrote
  with a `QUOTES` row and no `DUPLICATE` or `NOVELTY` row through those two gates, against the facts its
  page held before it, and prints `{write, facts, passed, refused, written, byFact [{claim, kind, page,
  gates, refusedAt, reasons, related}]}`; `--write` records the outcomes as `CandidateCheck` rows and
  changes no fact. Each fact it refuses is healed through the review path, as decision 0268 says: the
  entries resting on a duplicate are proposed again with `claim_id` the fact it repeats, then its
  retraction is staged and confirmed on the Review page (decision 0275). Run it once after the release
  that carries decision 0275:
  `cd /opt/kalavigyan/current/backend && sudo runuser -u kalavigyan -- bash -c "set -a; . /opt/kalavigyan/.env; set +a; exec ./.venv/bin/python -m app.scripts.recheck_structure_facts"`,
  then again with `--write` added after the `byFact` list is read.
  `python -m app.scripts.repoint_piece_sources` reads every block piece that fails the piece contract.
  The source merges of migration 0132 and of the owner's named corrections (decision 0303) moved a
  piece's `sourceIds` onto the record kept but left its block citing the record merged away, so each
  such piece reads as "lists the sources its block cites" and its page leaves its lede or section out.
  For each one it moves every cited record through `SourceMerge` to the one kept, recomputes
  `claimIds`, `sourceIds` and `contentHash` from the block (`piece_rewrite`, decision 0306), checks the result against the contract and every
  source against `Source`, and prints `{write, checked, failing, repointed, superseded, left, written,
  byCraft, pieces [{id, craft, kind, facet, outcome, moved, problem}]}`. `REPOINTED` pieces are the
  ones `--write` rewrites; `SUPERSEDED` ones are counted and left, as no page reads them; `LEFT` ones
  have another cause, named in `problem`, and are not written. Rewriting a piece moves its craft's page
  stamp, so the next page rebuild shows it. It is idempotent: a second run finds nothing failing. Run it
  dry once after the release that carries it:
  `cd /opt/kalavigyan/current/backend && sudo runuser -u kalavigyan -- bash -c "set -a; . /opt/kalavigyan/.env; set +a; exec ./.venv/bin/python -m app.scripts.repoint_piece_sources"`,
  then with `--write` added once `left` is 0 and the `moved` lists are read.
  **Dropped pieces** (decision 0306). `rebuild_stale_pages` and `refresh_served_pages` end their
  reports with `droppedPieces {checked, dropped, pages, summary, line, pieces [{page, slug, section,
  piece, problem}]}` and print its `line` to stderr: `::warning::published pages drop pieces: ...`
  while any published page drops a piece, so the deploy log shows it as an annotation and the run
  summary repeats it. `GET /api/site/dropped-pieces` serves the same list, and the post-deploy check
  (after each deploy and nightly) fails naming each page until it is empty. A piece with `lists the
  sources its block cites` is repaired by `repoint_piece_sources` above, or replaced by importing its
  craft's dossier again; one an index names and no row holds (`no stored piece has this id`) needs its
  craft's dossier imported again.
  `python -m app.scripts.apply_release_corrections` (decision 0308) applies the closed list in
  `backend/app/data/release_corrections.json`: the source records whose title or authors the reader
  took from the wrong part of an encyclopedia page, the Sanganeri CHEMISTRY section's two sentences
  that cite retracted facts, and the stored fact quotes under the 25-character floor. It prints its
  plan first, `{"plan": {write, counts, entries [{key, outcome, detail}]}}`, the outcomes being
  `APPLIED` (applies, or would), `ALREADY`, `DIFFERS` (the database no longer holds the value the
  list names), `REFUSED`, `NOT_RUN` (a source could not be read just then) and `FAILED`; without
  `--write` that is all it does. With `--write` it then applies the list and prints
  `{"applied": ...}`: the record corrections are staged as `SOURCES` `correct` decisions, at most 20
  a batch, with the list's reason (`stage_decisions`), and each batch is confirmed at once through
  `confirm_as_staged`, the service the Review page's confirm runs, so every change has its
  `review.staged_applied` and `source.corrected` audit rows with actor kind `SYSTEM`; the section is
  republished one version up with a `section.corrected` row; a quote is widened only when the wider
  quote meets the QUOTES gate's rule for a quote, at least 25 characters and found in today's
  reading of its source (or, when the source cannot be read just then, in the passages stored for
  it), with a `quote.widened` row. Then it refreshes the
  pages it changed. It exits 3 when any entry is `DIFFERS`, `REFUSED`, `NOT_RUN` or `FAILED`, and a
  second run reads `ALREADY` throughout. Run it dry once the release that carries it serves, after
  `repoint_piece_sources --write` and once the dropped-pieces list is empty:
  `cd /opt/kalavigyan/current/backend && sudo runuser -u kalavigyan -- bash -c "set -a; . /opt/kalavigyan/.env; set +a; exec ./.venv/bin/python -m app.scripts.apply_release_corrections"`,
  then with `--write` added once every entry of the plan reads `APPLIED` or `ALREADY`. Once the
  written run reads `APPLIED` or `ALREADY` throughout, the script, the list, its service and the
  system actor are removed in one change, as decision 0308 says.
  `python -m app.scripts.recheck_support --max-usd <USD> [--write] [--craft <slug>]
  [--failed-before <ISO time>]` (decision 0278) runs the SUPPORT gate on every shown fact with a quote
  that has not failed its check and no SUPPORT check since its last change (and, with
  `--failed-before`, on every fact whose SUPPORT check failed before that time, as after a release
  that changes the gate's rules, decisions 0288 and 0289), with the thrifty judges under that spend cap, and prints `{write, facts, passed, notStated,
  contradicted, skipped, spentUsd, stopped, byFact [{claimId, craft, field, verdict, unsupported,
  reasons, model}]}`; `--write` records the SUPPORT rows and changes nothing else, and a second run
  skips what the first recorded; its judges ask for at most 16,000 output tokens (decision 0279), so a
  cap of a few dollars is not spent on an estimate. Run it, after the release before the gate's has stopped and the mode
  is `HOLD`, once dry:
  `cd /opt/kalavigyan/current/backend && sudo runuser -u kalavigyan -- bash -c "set -a; . /opt/kalavigyan/.env; set +a; exec ./.venv/bin/python -m app.scripts.recheck_support --max-usd 5"`,
  then with `--write` once its `byFact` list is read; facts not stated wait for people in review.
- **Gate trial** (decision 0281): `python -m app.scripts.gate_trial <facts.jsonl> --pages <folder>
  --max-usd <USD> [--replies <replies.jsonl> --pending <pending.jsonl>]` puts each trial fact
  (`{ref, kind, proposal, without}` a line, `proposal` a `FactProposal`) through the proposal gates in
  a read-only transaction, with the facts in `without` left out of the held facts, keeps each page in
  `--pages` as first read, writes nothing to the store and prints `{startedAt, facts, judge, pending,
  spentUsd, byFact [{ref, kind, refusedAt, heldAt, error, gates}]}`. Without `--replies` the production
  judges answer. With it, each judge request is answered from that file and one it lacks goes to
  `--pending`; on this machine `python tools/gate_trial_judges.py <pending.jsonl> <replies.jsonl>`
  answers them with Claude Code (`--with claude-code --model claude-opus-5-5`, the default), or
  `--with gemini` or `--with openai` with `GEMINI_API_KEY` or `OPENAI_API_KEY` set; copy the replies to
  the box and run the trial again until `pending` is 0. Run it as the service user, like the re-checks
  above, with the facts, pages and replies in a folder that user can read and write.
- **The SUPPORT gate's modes** (decision 0278): Settings hub, "Facts their quotes state", one choice
  per origin (Our research, Contributors, Outside agents) of Off, Hold for review or Refuse, kept as
  `knowledge.support_gate` and audited `settings.support_gate_updated`; or `PUT /api/knowledge/support-gate`
  with `{"research": "HOLD", "contribution": "HOLD", "agent": "HOLD"}` as an Admin or above. Every
  origin ships `OFF`; switch to `HOLD` only once the release that adds the gate serves and the one
  before it has stopped, and choose `REFUSE` only after the bulk re-check's verdicts match a labelled
  sample.
- **Generated retrieval questions** (`eval-questions.yml`): by hand only, from main:
  `gh workflow run eval-questions.yml -R craftecosystem-ui/KalaVigyan --ref main` (`-f cap=<USD>`,
  3 by default). It writes a question for each sampled published fact on the box and keeps the set as
  the `eval-questions-<run id>` artifact; commit its `retrieval_questions.json` as
  `backend/app/data/eval/generated/retrieval_questions.json`. A later run reuses the kept questions
  and pays only for new facts. A fact whose question reused its words is asked once more, naming the
  words (decision 0151); the summary reports `asked`, `keptEnglish`, `keptShare`, `askedAgain` and
  `rewritten`.
- **Fusion weights** (decision 0151): read-only, on the box, after a release that carries the sweep:
  `cd /opt/kalavigyan/current/backend && sudo -u kalavigyan bash -c 'set -a; . /opt/kalavigyan/.env; set +a; .venv/bin/python -m app.scripts.eval_retrieval --fusion --out /tmp/fusion.json'`.
  It embeds every hand-written and generated question once (no rerank, no judge), reads each one's
  three claim rankings and scores the 60 weightings of `FUSION_GRID` in the fused order per set; the
  printed `picked` row is the weighting that scores the generated English questions best without
  lowering the hand-written ones. Commit `/tmp/fusion.json` over `backend/app/data/eval/fusion.json`
  when `changed` is true, and raise the fused floors in `floors.json` to the picked row's numbers
  less 0.05 in the same change.
- **Paid voice and media checks** (`paid-checks.yml`, decision 0154): by hand only, from main, once
  the owner has approved the spend (US$5 on 2026-11-22):
  `gh workflow run paid-checks.yml -R craftecosystem-ui/KalaVigyan --ref main -f cap=5`. On the box
  it makes one English and one Hindi narration, a 10 s music bed, a Gemini image, a Gemini voice
  reading and one agent turn (a Master Admin voice session bound to the conversation it opens,
  ended and deleted after one question), each estimated first and skipped when the total would pass
  the cap. Each is a boolean input (`narration`, `music`, `image`, `speech`, `agent`, on by
  default); `video` (off by default) makes one 8 s Gemini clip, estimated at US$0.56, polled for up
  to 15 minutes and deleted after (decision 0179). The owner approved one clip on 2026-11-23; make
  it alone with `-f video=true -f narration=false -f music=false -f image=false -f speech=false
  -f agent=false`. The
  `paid-checks-<run id>` artifact holds every reply and `paid_checks_report.json` (the spend and
  each finding); commit the replies as the fixtures `docs/TECH_DEBT.md` names.
- **Re-embedding after a recipe change** (decision 0129): the daily Coverage enrichment runs
  `embed_craft_descriptors` and then `embed_knowledge` with no time limit, which embed every claim
  and passage vector that does not carry the current stamp, so a release that changes the embedding
  stamp's recipe is caught up the following night. The hand-run Re-embed knowledge workflow
  (`embed-knowledge.yml`) was retired on 2026-12-13.
- **Answer quality** (`answer-quality.yml`): by hand, from main (`-f limit=`, `-f only=`, `-f cap=`;
  `-f fresh=true` answers each question afresh, reusing no stored section, so two routes compare on
  equal terms).
  A run that asks every question compares the judge and rubric means with the answer floors and
  keeps the issue `Answers fell below their floor`; a question it asked and did not score (a
  failed or timed-out answer, or one the judge did not score) breaks the floors too, and the
  report's `unscored` lists them (decision 0188).
- **Floors**: raise a floor in `backend/app/data/eval/floors.json` (version 2: per question set,
  `handWritten`, `generated` for the weekly whole set and `releaseSample` for the release check's
  sample, and per order, `reranked` and `fused`) as the live numbers improve; a `null` floor is
  reported and never alerts. The release (`blue_green.sh`, `check_retrieval`, within
  `CHECK_SECONDS`, 330 at most, timed from after both sets are embedded) stops below a retrieval
  floor of any set it asked in full and warns when it could not compare one, naming the set,
  including when a rerank failed and kept the fused order.
- **Craft-matching cases**: after the craft master list or `craft_aliases.json` changes, rebuild them
  from `backend/` with `.venv/Scripts/python.exe -m app.scripts.build_craft_cases`;
  `tests/retrieval/test_craft_cases.py` fails until they are rebuilt. `python -m
  app.scripts.eval_retrieval --crafts` on the box scores them with the embedding route.
- **Capture audit**: axe (WCAG A and AA) and Lighthouse at 360 and 1440 on every Capture run;
  `-f audit=false` skips it. To ratchet the budgets, copy `audit-baseline.candidate.json` from a
  production run's artifact over `frontend/e2e/release/audit-baseline.json`. A new axe rule on a
  recorded page is fixed, never accepted by the candidate.
- **Phone budget**: by hand only (pull requests no longer run it), Frontend checks dispatched with
  `phone_budget` (`gh workflow run frontend-checks.yml -R craftecosystem-ui/KalaVigyan --ref <branch>
  -f phone_budget=true`) measures, in its smoke job, `/crafts/Kutch-Ajrakh` and
  `/crafts/Phone-Fixtures` (every kind, served by the smoke API) at 360 with the CPU slowed four
  times and Lighthouse's slow 4G, three loads each and a read to the end, and warns (an annotation
  for each breach and the job summary; the check passes, decision 0262) when a page passes the
  limits drawn from its recorded numbers in `frontend/e2e/phone-budget.json`, naming the
  scripts, pictures, element or nodes that grew (decision 0205). Each page's `phone-measure.json`
  is in the run's `frontend-smoke-part-1` artifact under `phone-budget/`; its `paths` hold each load's
  path to the largest element (every request started before it, from the page's resource timings,
  with the priority Chrome gave it, its start, first byte and end; the render-blocking requests;
  the fonts; the picture's own request; what shared the network while it came; the long tasks
  before it), and the log prints one line per load (decision 0209). A request's first byte less
  562.5 ms is when it got a connection: on the local server's HTTP/1.1 a page has six, so a request
  queued behind others shows there. To record a deliberate change, copy each page's `numbers` from
  that artifact into the record with the run id and date, in the change that says why.

## One record per source (decision 0284)

The release that carries migrations `0131_canonical_source_urls` and `0132_one_record_per_source` merges
every group of source records that name one work and cannot be undone by a downgrade: the way back
drops the new column, table and keys but leaves the merged records merged. Before releasing it:

1. **Take a database snapshot** and note where it is: in the Supabase dashboard (the project, Database,
   Backups) start one or note the latest, or run `pg_dump --format=custom` against the production
   database from a machine that has the client. A restore from it is the only way back.
2. **Count the groups before.** From `backend` of the release's commit, with the production
   `DATABASE_URL` in `backend/.env`: `python -m app.scripts.source_groups`. It sets its transaction read
   only and prints `{sources, urlGroups, doiGroups, workGroups, mergedRows, gradeConflicts}`: the records,
   the canonical addresses and DOIs more than one record shares, the works the merge will join, the
   records it will remove and the works whose records disagree on the grade. On 2026-12-13 production
   held 3,284 sources, 98 shared addresses and 1 shared DOI, and the merge would join 93 works and
   remove 128 records. Keep the output.
3. **Release** as usual. The merge locks `Source` and the tables that cite it for writes while it runs
   (reads go on) and gives up after 60 seconds' wait for a lock, which the deploy retries. A source whose
   address cannot be read as a URL stops the first migration with its id; correct its `url` and release
   again.
4. **Count after**, on the box:
   `cd /opt/kalavigyan/current/backend && sudo runuser -u kalavigyan -- bash -c "set -a; . /opt/kalavigyan/.env; set +a; exec ./.venv/bin/python -m app.scripts.source_groups"`.
   `workGroups`, `mergedRows` and `gradeConflicts` read 0 and `doiGroups` 0; `sources` is the count before
   less `mergedRows` before, give or take what was written since; `urlGroups` counts only the addresses
   that hold several parts of one document under different titles, or works with different DOIs. In
   SQL, `SELECT count(*) FROM "SourceMerge"` equals `mergedRows` before, and
   `SELECT count(*) FROM "Source" WHERE "url" <> '' AND "canonicalUrl" IS NULL` reads 0; a row it finds
   was written by the release before while it served (or after a rollback) and is matched by its DOI
   only.

A merged record's id stays in `SourceMerge.fromId`, beside the record it became (`intoId`), for an
answer or saved explainer that still names it. The survivor of a work a dossier holds takes its
dossier's grade again when the deploy imports the dossiers; the worst grade holds for works no dossier
holds (decision 0284, Consequences).

## Roll back

Backend, on the box. This is instant: the previous release is still in the other slot, because a
release that stops before its switch points that slot back at the release it held.

```bash
sudo kv-blue-green status
sudo kv-blue-green rollback            # back to the release the idle slot holds, if it has served
sudo kv-blue-green rollback <sha>      # or any kept release: ls -t /opt/kalavigyan/releases
```

A plain `rollback` promotes the idle slot only when its release has served before (it carries
`.released`, which every switch writes); otherwise it names what the slot holds and changes
nothing, so a release that stopped before its switch is never promoted by accident. Name the
release to go back to instead. Either way the new colour must answer `/health/ready` before nginx
switches.

Once it serves, the rollback rebuilds the stale pages and stored documents with the release it
went back to (`rebuild_stale_pages`) and then refreshes the pages the web holds, so the switch
stays instant. A newer release may have written those bodies in a shape the older one refuses, so
until the rebuild reaches a page that page can answer 500 on the release rolled back to; the
rebuild takes at most about 16 minutes, and the nightly upkeep finishes what it leaves (decision
0186). Deploy backend never moves production back: it refuses a commit that does not come after
the release `/health` names, so an older release is served only through this command.

A rollback does not reverse migrations. If a migration has to be undone, run `alembic downgrade -1` from the release that added it, while that migration is still the head, before rolling back; it undoes that one revision. In production (`APP_ENV=production`) `backend/migrations/env.py` refuses any downgrade that would undo more than one revision, before any step runs, and names how many it would undo; each step commits on its own and may drop a table with its rows. To undo more on purpose, run the same command again with `CONFIRM_DOWNGRADE_STEPS` set to that exact number (decision 0174).

A rollback keeps each release on the interpreter it was built with: its `.venv` points into its own `/opt/cpython/<version>+<build>`, and no release removes one. To go back to an older Python for new releases, revert `infra/deploy/python.pin`, `requires-python` and `backend/uv.lock` together and deploy; the release finds that interpreter installed and builds on it (decision 0118). `readlink -f /opt/kalavigyan/releases/*/backend/.venv/bin/python` shows which interpreter each kept release runs on.

Frontend: `vercel rollback --scope cxacraftecosystem-8028s-projects` (or Instant Rollback in the dashboard). A rollback stops automatic domain assignment until the next `vercel promote` or `--prod` deploy.

## Checks

```bash
curl -s -o /dev/null -w '%{http_code}\n' https://d89rsltpszebp.cloudfront.net/health   # 200 once a backend is deployed (502 = nginx up, no API yet)
curl -m 8 http://13.206.8.117/health                                                     # must time out: the origin is CloudFront-only
aws cloudfront get-distribution --id E3J72POLWOPQ8T --query "Distribution.DistributionConfig.Origins.Items[0].CustomHeaders.Items[].HeaderName"
aws ssm get-parameters-by-path --region ap-south-1 --path /kalavigyan/env --query "Parameters[].Name"
```

As provisioned on 2026-11-16, each layer was checked:

- CloudFront → nginx answered 502 from nginx (the origin header was accepted and no API exists yet).
- The Elastic IP gave no answer.
- SearXNG JSON returned results, and Redis answered PONG.
- The box reached Postgres 17.11 through the session pooler, with the five extensions and the RLS event trigger present.

## E2E accounts

The release checks sign in as reserved E2E accounts: the post-deploy check and the MCP client as the
Researcher, the MCP contribution round trip and Agent acceptance as the Professor. The E2E production
run that drove every screen with them (decisions 0029 and 0076) was retired on 2026-12-13; the
post-deploy check, Capture screens and Monograph parity read production since.

The Researcher is `e2e-researcher@kalavigyan.example`: Researcher (Deep allowed, no two-step), active on the roster, email verified, voice consent unset.

1. Provision it on the box, once a backend deploy has shipped `app.scripts.provision_e2e_account`. It prompts for the password (12 to 200 characters) and never prints it. Running it again resets the password, role, roster row and two-step, and ends the account's sessions.
   ```bash
   aws ssm start-session --target i-0a58a2feb528241aa --region ap-south-1
   cd /opt/kalavigyan/current/backend && sudo -u kalavigyan bash -c 'set -a; . /opt/kalavigyan/.env; set +a; .venv/bin/python -m app.scripts.provision_e2e_account'
   ```
2. Store the address and the same password as GitHub secrets, pasting each value at the prompt:
   ```bash
   gh secret set E2E_EMAIL --repo craftecosystem-ui/KalaVigyan
   gh secret set E2E_PASSWORD --repo craftecosystem-ui/KalaVigyan
   ```

### Professor and Admin E2E accounts

The accounts are `e2e-professor@kalavigyan.example` (Professor) and `e2e-admin@kalavigyan.example` (Admin): active on the roster, email verified, two-step on with a TOTP secret made on the operator's machine, no recovery codes. Their secrets are `E2E_PROFESSOR_EMAIL`, `E2E_PROFESSOR_PASSWORD`, `E2E_PROFESSOR_TOTP_SECRET` and `E2E_ADMIN_EMAIL`, `E2E_ADMIN_PASSWORD`, `E2E_ADMIN_TOTP_SECRET`. Each password and secret is kept in two places: a GitHub secret, which the release checks read, and a SecureString parameter under `/kalavigyan/e2e/`, which the box reads. That path is outside `/kalavigyan/env/`, so the values never reach the box `.env`. A run against a preview gets none of them, because a preview can be built from any branch's code and must never receive an Admin sign-in.

1. Once, let the box role read `/kalavigyan/e2e/*` (`ReadE2EAccountParameters` in `infra/terraform/iam.tf`). The plan must change only `aws_iam_role_policy.box`, in place:
   ```bash
   cd infra/terraform
   terraform init
   terraform plan -target=aws_iam_role_policy.box
   terraform apply -target=aws_iam_role_policy.box
   ```
2. Make the secrets on your machine and store them. Use a Python that has `boto3` (`backend/.venv` has it) and AWS credentials for the account above. `infra/scripts/seed_e2e_accounts.py` makes each password from 32 random bytes (URL-safe) and each TOTP secret from 20 random bytes (base32). It writes `/kalavigyan/e2e/E2E_<ROLE>_PASSWORD` and `/kalavigyan/e2e/E2E_<ROLE>_TOTP_SECRET` as SecureString, then sends all six GitHub secrets to `gh secret set` on stdin. It prints names and sha256 fingerprints, never a value. Run again, it keeps the stored values and sets the GitHub secrets from them. `--rotate` makes new values. From the repository root on Windows (`backend/.venv/bin/python` elsewhere):
   ```bash
   backend/.venv/Scripts/python infra/scripts/seed_e2e_accounts.py
   ```
3. Once a backend deploy has shipped `app.scripts.provision_e2e_role_accounts`, dispatch **E2E accounts** (`.github/workflows/e2e-accounts.yml`, dispatch only, from `main`). It runs the script on the box as `kalavigyan` over SSM, and no secret is in the command. The script reads the four parameters with the box's instance role, not the media user's keys in the `.env`. It refuses a parameter that is missing or not SecureString, a password outside 12 to 200 characters, and a secret that is not base32 or is under 16 bytes; then nothing is changed. Otherwise it creates or resets both accounts: role, password, verified email, ACTIVE roster row, two-step on with that secret, lockouts cleared, sessions ended. It touches only the two reserved addresses, takes no arguments, and prints `{ok, accounts: [{email, role, outcome, twoStep}]}` to `deploy/logs/e2e-accounts/<run id>/`.
   ```bash
   gh workflow run e2e-accounts.yml --repo craftecosystem-ui/KalaVigyan --ref main
   ```

After `--rotate`, dispatch E2E accounts again before the next release, or the Professor's round trip fails at sign-in.

### Driving a Vercel preview

The post-deploy check (`base_url`), Capture screens and Monograph parity read a preview of this project, `https://kalavigyan-<9 characters>-cxacraftecosystem-8028s-projects.vercel.app`, instead of production. Once per environment:

1. Let the API accept preview origins. Put the two slugs in Parameter Store, either by hand or with `seed_secrets.py --preview-cors`, and run **Deploy backend** (it rewrites the box `.env` and restarts the API):
   ```bash
   aws ssm put-parameter --region ap-south-1 --type SecureString --overwrite --name /kalavigyan/env/BACKEND_CORS_PREVIEW_PROJECT --value kalavigyan
   aws ssm put-parameter --region ap-south-1 --type SecureString --overwrite --name /kalavigyan/env/BACKEND_CORS_PREVIEW_SCOPE --value cxacraftecosystem-8028s-projects
   ```
   `seed_secrets.py` writes them only with `--preview-cors`; a run without it leaves them as they are. The API builds `https://kalavigyan-[a-z0-9]{9}-cxacraftecosystem-8028s-projects\.vercel\.app` from them and accepts nothing else on `vercel.app`; one without the other stops the API at start. Delete both parameters and deploy to stop accepting previews.
2. Let the run past Vercel's deployment protection. In the Vercel project, Settings, Deployment Protection, Protection Bypass for Automation, create a secret, then store it as a GitHub secret, pasting the value at the prompt:
   ```bash
   gh secret set VERCEL_AUTOMATION_BYPASS_SECRET --repo craftecosystem-ui/KalaVigyan
   ```
   The run sends it once, as `x-vercel-protection-bypass` with `x-vercel-set-bypass-cookie`, to the preview origin only, and the browser keeps Vercel's bypass cookie. Without it a protected preview answers 401.

The media bucket's CORS lists only production and localhost, so media a script fetches is refused on a preview. Google takes no wildcard in a client's authorised JavaScript origins, so on a preview the Google button on Login and Sign up does not load.

## Terraform

`infra/terraform`, Terraform ≥ 1.17.2, aws provider ~> 6.73, random ~> 3.9. The lock file is committed for linux/windows/darwin.

```bash
cd infra/terraform
terraform init
terraform plan      # must read "No changes" before any edit
```

- The instance and the bucket have `prevent_destroy`.
- `ami` and `user_data` are ignored after creation, so an edit to `user_data.sh` only affects a rebuilt box.
- State holds the media user's secret (until `media_user_enabled` is false) and the origin header value. It lives only in the state bucket.
- `logs.tf` holds the seven log groups (`aws_cloudwatch_log_group.box`, retention `log_retention_days`
  = 30) and the box role's `kalavigyan-box-logs` policy (create streams, put events, describe
  streams, on those groups only). Apply it before the first release that ships the agent's files,
  or the agent logs `ResourceNotFoundException` until it is applied; nothing else waits on it.
- `iam.tf`'s `AppStoppedShareFiles` lets the media user delete objects under
  `exports/00000000-0000-0000-0000-000000000000/` only, the files a share link's readers are given
  (decision 0155); the owner's own exports stay put-and-read. The statements are one list
  (`local.media_statements`) held by the user's policy and the box role's `kalavigyan-box-media`;
  apply a change to them with `terraform plan -target=aws_iam_user_policy.media -target=aws_iam_role_policy.box_media`
  (the plan must change only those policies, in place) and the same with `apply`. Until it is applied, stopping a
  share logs that its files are kept for the next sweep, and the `exports/` lifecycle rule removes
  them as before.

### Rolling out the jobs role and the box's media access (decision 0290)

In this order. The jobs role is created first on its own, so the twelve job workflows on `main`,
which still name the deploy role, and Deploy backend keep working until the merge, and the deploy
role's trust is narrowed only after a real token has proved the jobs role's `job_workflow_ref` claim.

1. Additive apply only, from the branch's tree:
   `terraform apply -target=aws_iam_role.jobs -target=aws_iam_role_policy.jobs -target=aws_iam_role_policy.box_media -target=aws_iam_user.media -target=aws_iam_user_policy.media -target=aws_iam_access_key.media`.
   The plan must read "3 to add, 1 to change, 0 to destroy": the jobs role and its policy and the
   box's `kalavigyan-box-media` policy are added, and the box role's description changes in place.
   The deploy role is untouched. The three media targets are named because Terraform refuses a
   targeted plan that leaves the `moved` addresses of the media user, its policy and its key out;
   they show as "has moved" and change nothing.
2. Set the repository variable `AWS_JOBS_ROLE_ARN` to `arn:aws:iam::<account-id>:role/kalavigyan-jobs`
   (`gh variable set AWS_JOBS_ROLE_ARN --repo craftecosystem-ui/KalaVigyan --body ...`). Nothing on
   `main` reads it yet.
3. Merge the pull request. Deploy backend runs on the unchanged deploy trust and must go green.
4. Dispatch **Craft sync** and read its "Assume the jobs role" step: it must pass, which proves
   `job_workflow_ref` on the jobs role. If it says `Not authorized to perform sts:AssumeRoleWithWebIdentity`,
   the claim does not read as `craftecosystem-ui/KalaVigyan/.github/workflows/<file>@refs/heads/main`:
   remove that one condition line from the jobs role's trust only and apply it with
   `terraform apply -target=aws_iam_role.jobs`; the plan must read "0 to add, 1 to change, 0 to
   destroy" (the jobs role's trust). Never run a plain `terraform apply` here, which would also
   narrow the deploy role. Read a real token's claim before restoring the condition.
5. Only after step 4 passed with the condition in place; if it was backed out, stop here and leave
   the deploy trust as it is until a real token's claim has been read and both file lists
   corrected. Run a full `terraform apply`. It narrows the deploy role's trust to the two deploy workflow
   files; the plan must read "0 to add, 1 to change, 0 to destroy" (the deploy role's trust).
   Then re-run the newest Deploy backend run: it must go green on the narrowed trust.
6. `seed_secrets.py` now sets `AWS_JOBS_ROLE_ARN` with the other variables and no longer writes the
   media key to Parameter Store or GitHub.

### Retire the media key (decision 0290)

The box already uses the default credential chain (`services/object_store.py`); the key only
reaches it through `/opt/kalavigyan/.env`. After step 1 above the box role holds the same four
statements as the media user, so the key can go. Order matters: remove it from every place it is
copied, or the next deploy puts it back.

Precondition: the web client's ListenDock and FilmSound must fetch the listing again when their audio
fails to load, or Listen audio must be served through an API redirect as field photos are. Until
then do not start step 2: after the key is retired a link of an hour is cut short on about 46
minutes of every six-hour credential cycle, and a reader still listening past it gets a track that
fails to load with no refetch (decision 0290, left).

1. Prove the role on the box, over SSM, with the key hidden from the process:
   `env -u AWS_ACCESS_KEY_ID -u AWS_SECRET_ACCESS_KEY aws sts get-caller-identity` must name
   `assumed-role/kalavigyan-box`; then
   `env -u AWS_ACCESS_KEY_ID -u AWS_SECRET_ACCESS_KEY aws s3 cp - s3://kalavigyan-media-<account-id>/exports/_role-probe/ok.txt --sse AES256 <<< ok`
   and the same `cp` back out must succeed (the probe expires with `exports/` in 7 days). Then,
   as the `kalavigyan` user from the release venv with the key unset, print only the length of a
   link signed with the role: `len(media_bucket().presigned_get(...).url)` for a Listen part and an
   export. It must be under 8192 (`SIGNED_URL_MAX_CHARS`, the ceiling of the models that carry
   presigned links); print the count, never the link. Also record the role credential's
   `LastUpdated` and `Expiration` from instance metadata (those two timestamps only, never the
   keys) at two times an hour apart, so the real rotation lead is known.
2. Delete the GitHub secrets `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY`
   (`gh secret delete ... --repo craftecosystem-ui/KalaVigyan`). Deploy backend no longer reads them.
3. Delete the two parameters (`MSYS_NO_PATHCONV=1` in Git Bash):
   `aws ssm delete-parameters --names /kalavigyan/env/AWS_ACCESS_KEY_ID /kalavigyan/env/AWS_SECRET_ACCESS_KEY`.
4. Run Deploy backend (or `sudo kv-render-env` then `sudo kv-blue-green restart`, which restarts the
   API colour and the four workers). `grep -c '^AWS_ACCESS_KEY_ID' /opt/kalavigyan/.env` must print 0.
   For `kv-worker` and `kv-contributions`, `tr '\0' '\n' < /proc/<MainPID>/environ | grep -c '^AWS_ACCESS_KEY_ID'`
   (`<MainPID>` from `systemctl show -p MainPID <unit>`) must also print 0: a process started
   before the render keeps the old key in its environment. The API and the workers now sign with
   the box role.
5. Watch for a day: open a page's media, a field photo, an export download and a Listen play;
   `kv-api` and `kv-worker` in CloudWatch Logs must show no `AccessDenied` and no
   `The media credentials are about to expire` and no `Attempting credential expiration extension`
   (botocore's own made-up expiry, decision 0290, left). Links signed with role credentials end when the
   role's session ends, so `ObjectStore.presigned_get` ends a link a minute before the session and
   states the shorter `expires_at`; Listen and film links ask for an hour and, while the cached credentials have between 61 and 15
   minutes left, last 14 to 59 minutes (decision 0290, left).
6. `aws iam update-access-key --user-name kalavigyan-media --access-key-id <id> --status Inactive`
   (id from `aws iam list-access-keys`). A `terraform plan` now shows the key's status as drift;
   do not apply it. If anything breaks, set it Active again, put the key back in Parameter Store and
   GitHub, and the old path is whole.
7. After a quiet day, change the default of `media_user_enabled` in `infra/terraform/variables.tf` to
   `false` in a pull request, then `terraform plan`: "3 to destroy" (the key, the user policy, the
   user) and the bucket policy loses the statement `ApiKeyNeverTouchesBackupsOrDeploys` in place.
   Apply. Turning it back to `true` makes a new user and a new key, never the old one.

The box role also holds `deploy/backend/*` reads and `deploy/logs/*` writes, and the media user
was denied `backups/*` and `deploy/*` by that bucket statement. With the key retired the API
process shares the box role, so it can read release tarballs and write deploy logs; nothing in
the box role reaches `backups/`.

### Custom API domain (decision 0290)

Off while `api_domain` is empty: a plan with the default reads no CloudFront or security group
change. It needs an existing public Route 53 hosted zone for the domain (the zone is looked up,
never created; delegating the domain to it is done at the registrar). Set `api_domain`
(`api.example.org`) and `api_zone_name` (`example.org`).

1. `terraform apply -var api_domain=api.example.org -var api_zone_name=example.org`
   (`origin_https` defaults to false) creates the certificate in us-east-1 with its DNS validation records, waits for it to be issued,
   adds the CloudFront alias with viewer policy `TLSv1.2_2021` and SNI, the `A` and `AAAA` alias
   records, the `origin.api.example.org` record to the Elastic IP, and the box role's policy to
   prove `_acme-challenge.origin.api.example.org` over DNS. The origin and the security group stay
   as they are.
2. On the box, issue a certificate for `origin.api.example.org` with certbot's `dns-route53`
   plugin, add an nginx server on 443 for that host with the same `X-Origin-Verify` guard, and
   renew it on a timer. This change does not ship that nginx work: it is an open item, and
   without it step 3 takes the API down.
3. Only when, on the box over SSM, `curl -sS -o /dev/null -w '%{http_code}' --resolve origin.api.example.org:443:127.0.0.1 -H "X-Origin-Verify: $ORIGIN_VERIFY_SECRET" https://origin.api.example.org/health`
   prints 200 (the certificate must verify; no `-k`): apply again with
   `-var origin_https=true` and the same two variables. CloudFront then calls the origin over HTTPS and the security group
   swaps port 80 for 443 from the CloudFront prefix list. The prefix list weighs about 55 of the
   60 rules a group may hold, so both ports at once (`origin_http_ingress=true`) need the quota
   "Inbound or outbound rules per security group" raised to at least 120 first. With the swap, a
   few minutes of 502 are possible while CloudFront finishes deploying.
4. Point `NEXT_PUBLIC_API_URL`, `API_BASE_URL`, `PUBLIC_API_URL` and the web CSP at the new host in
   their own change; this one does not.

The viewer still accepts TLS 1.0 and 1.1 on `*.cloudfront.net`, and CloudFront still calls the
origin over HTTP, until a domain is set and step 3 is done. Setting `origin_https=true` before
the box serves 443 closes port 80 and answers 502 on the whole API until the next apply.

Rebuilding the box:

1. Taint or replace `aws_instance.api` after lifting `prevent_destroy`.
2. Apply. The Elastic IP and CloudFront origin follow.
3. Run `seed_secrets.py --skip-github --skip-vercel` to render the env.
4. Run Deploy backend.

## Supabase lockdown

`infra/supabase/lockdown.sql` was applied through the Management API (`/v1/projects/<project-ref>/database/query`):

- the extensions in schema `extensions`;
- all privileges in `public` revoked from `anon` and `authenticated`, including default privileges;
- RLS on every public table;
- event trigger `enable_rls_on_new_tables`.

The Data API therefore exposes nothing. Re-run the file after anything recreates the schema.

## How this document is kept true

| Claim | Kept true by |
|---|---|
| Ids and names of what exists | `infra/terraform` (`terraform plan` must read "No changes") and the AWS, Supabase and Vercel consoles |
| The box's units and scripts | `infra/deploy/`, installed on every release |
| The deploy steps | `.github/workflows/deploy-backend.yml`, `infra/deploy/release.sh` and `infra/deploy/blue_green.sh` |
| The names of secrets and variables | `infra/.env.example` and `infra/scripts/seed_secrets.py`; values are never written here |
| The scheduled runs | each workflow's own `schedule` |

Re-read it when a workflow, a box unit, a secret or a provisioned resource is added or changed, and
after every rollback.
