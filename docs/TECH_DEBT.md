# Technical debt register

What is knowingly below standard, why it was left, and what clears it. Add an entry in the same
change that takes the shortcut; delete it in the change that clears it. Engineers and reviewers read
it before changing an area. The number of entries may only fall: `tools/hygiene_check.py` fails a
change that leaves more `### ` entries than `tools/hygiene_baseline.json` records (decision 0163).

| For | Read |
|---|---|
| Why an area is built the way it is | [decisions/README.md](decisions/README.md) |
| Where the work stands | [PROGRESS.md](PROGRESS.md) |
| The hygiene baseline of files and functions over budget, and of this register's entries | `tools/hygiene_baseline.json` |

```mermaid
%%{init: {"theme":"base","fontFamily":"Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif","themeVariables":{"fontSize":"15px","primaryColor":"#F2E9FE","primaryTextColor":"#1E1B2E","primaryBorderColor":"#9148D2","secondaryColor":"#FAEECD","secondaryTextColor":"#1E1B2E","secondaryBorderColor":"#CD9200","tertiaryColor":"#F3F1FA","tertiaryTextColor":"#1E1B2E","tertiaryBorderColor":"#A7A3BC","mainBkg":"#F2E9FE","nodeBorder":"#9148D2","nodeTextColor":"#1E1B2E","lineColor":"#AA69E9","textColor":"#857F9E","edgeLabelBackground":"#F9F5FF","clusterBkg":"#F9F5FF","clusterBorder":"#D6B6FB","titleColor":"#762CB1"}}}%%
flowchart LR
  S([A shortcut taken]) --> E[An entry<br/>what, why, what clears it]
  E --> C[The work that clears it]
  C --> D([The entry deleted<br/>in the same change])
  classDef accent fill:#762CB1,stroke:#5F1C93,color:#FFFFFF
  class E accent
```

Last reviewed: 2026-11-22.

## Infrastructure

### A rollback serves stored pages its release cannot read until they are rebuilt

- **What:** since decision 0186 a release rebuilds stored documents only once it serves, and a
  rollback rebuilds them with the release it goes back to right after its switch. Until that
  rebuild reaches a page (at most about 16 minutes), the older release reads the newer body with
  its own closed models and may answer that page with an error when a later release added a field.
  A kept version (decisions 0210 and 0219) is never rebuilt, and one read in another language is
  validated by the same models, so after a rollback a version the newer release kept may answer
  that error in that language for as long as it is kept (at most 168 versions of the page later).
- **Why left:** the readers of a stored body (`page_translation_serving`,
  `monograph_document.stored_document`, `page_english`) validate strictly, and a lenient read
  protects only releases that ship it; the review lane that found this owned the deploy only.
- **Clears it:** every reader of a stored body validates with unknown keys ignored (pydantic
  `model_validate(..., extra="ignore")` or a reading model without `extra="forbid"`), with a test
  that a body carrying a key the reader does not know is served; after one release carrying it,
  a rollback to that release or later has no window.

### CloudFront to origin is plain HTTP

- **What:** CloudFront reaches nginx on the EC2 box over HTTP on port 80 (`docs/RUNBOOK.md`,
  `infra/terraform/cloudfront.tf`). The origin is protected by the CloudFront-only security
  group and the `X-Origin-Verify` header, but the hop between CloudFront and the box is not
  encrypted. The designer and documentation portals use the same pattern.
- **Why left:** TLS ends at CloudFront; there is no custom domain or origin certificate yet, and
  the pattern matches the portals so they can be changed together. Deferred by the owner on
  2026-11-22 ("we will take care of it later on") as D43 of the cross-portal list of decisions
  deferred to launch (`C:/dev/IIT/docs/DEFERRED_FOR_LAUNCH.md`).
- **Clears it:** an origin certificate (custom domain with certbot, already installed and
  unused on the box) and `https-only` origin protocol, done for all three portals in one change,
  with a certificate-expiry check in each post-deploy run.

## Backend structure

### Scholarly adapters: what waits on keys and Wiley's token (decisions 0005, 0139)

- **What:**
  - Fixtures that are not recordings: `semantic_scholar_search.json` wraps two recorded paper
    records in the search envelope (search answered 429 without a key);
    `springer_nature_search.synthetic.json`, `springer_nature_jats.synthetic.xml`,
    `springer_nature_jats_none.synthetic.xml` and `elsevier_article.synthetic.xml` are hand-written
    from the documented shapes (`backend/tests/sources/fixtures`); CORE's `journals` is tested on the
    recorded work with the documented field added, since the recording carries none.
  - The configured `ELSEVIER_API_KEY` may search Scopus but not read abstracts or full text
    without an institution token, so `elsevier` fetch is `not_found` for every record.
  - OpenAlex without `OPENALEX_API_KEY` allows $0.10 a day per address, about 100 searches; after
    that it answers 429 until midnight UTC and the shared hold pauses every process.
  - The planner reads a closed DOI from its publisher (`LiveSources.publisher`, decision 0167), but
    no publisher is built until `ELSEVIER_INSTTOKEN` or `SPRINGER_NATURE_API_KEY` is set.
  - Wiley TDM is not read: it serves PDF only, behind a redirect, with its token, and the fetcher
    sends no keys.
- **Why left:** no `OPENALEX_API_KEY`, `SEMANTIC_SCHOLAR_API_KEY` or `SPRINGER_NATURE_API_KEY` and
  no Elsevier institution token exist yet (the owner's to obtain); Wiley's PDF needs the fetcher to
  carry one host's token.
- **Clears it:** the owner sets the three keys (Springer Nature's with text-mining terms) and
  `ELSEVIER_INSTTOKEN`, each tested from the settings screen, and the fixtures are recorded then
  (CORE's with `journals`); read Wiley's PDF once the fetcher can carry one host's token.

## Checks not automated yet

- **Nesting depth** (budget 3) is not measured by the hygiene check.
- **Frontend size budget** (about 150 lines per component file): 33 `.tsx` files are over it on
  2026-11-16, the largest `components/ui/SearchableSelect.tsx` (1243),
  `app/(protected)/admin/access/page.tsx` (813), `components/forms/DateTimeField.tsx` (743).
  Many are ports from the designer portal.
- **Frontend import boundaries** are not linted.
- **Geo ETL tests** (`etl/geo/tests`) run, with ruff, only at the start of a Geo ETL dispatch
  (decision 0043); a push that changes `etl/geo` is not tested until the next dispatch.
- Clears it: a lint rule set for size and boundaries with a baseline for the existing files, a
  nesting count in `tools/hygiene/budgets.py`, and a push-triggered test job for `etl/geo`.

### Planner and tiered research: the reader and the facet routing (decisions 0009, 0181)

- **What:** (1) The pack holds documents, not quotes: the `WEB_READ` reader that extracts verbatim
  quotes for the composer is not built, and the links inside a fetched page are not followed.
  (2) Facet coverage counts claims that share a word with the target; it does not judge whether they
  answer it. (3) Every query runs on every source of its tier, including Commons and PubChem for
  questions they cannot serve (each answers quickly with no hits). Expert research follows cited DOIs
  and, since decision 0181, OpenAlex reference lists.
- **Why left:** the reader is a model call per document read, and the owner's rule of 2026-11-23
  keeps each answer's model calls and input tokens at today's while answers are measured (decision
  0165); a better coverage judgement and the routing need the known-answer checks to calibrate
  against.
- **Waits on:** the owner allowing the reader's calls, and measurements of which facet types each
  source serves.
- **Clears it:** the reader turns documents, and the links in them, into quoted evidence once its
  calls are allowed; coverage is judged and facet types are routed to the sources the measurements
  show can serve them.

## Science, region, voice and media contracts (decision 0014)

### ElevenLabs behaviour not yet verified

- **What:** the binding is settled (decision 0190): with the conversation header a
  dynamic-variable reference, the bearer as the agent's `api_key` and a 15 s cascade timeout, the
  agent-only paid check of 2026-11-24 (run 45343985030) was answered in one request of 10.1 s with
  a cited reply (`backend/tests/voice/fixtures/agent_turn_events.json`). Still unverified are
  custom-LLM tool calls reaching `end_call` and the client tools, Hindi and the other languages in
  agents, the CSP hosts and the plan's retention minimum (`docs/contracts/voice.md`), and whether
  answers stay under the 15 s timeout, ElevenLabs' most, on Detailed questions. Relay text to
  speech cannot run with zero retention (`enable_logging=false` is enterprise only).
  `voice.transport` stays `RELAY`.
- **Waits on:** a browser call on the box for tool calls, languages and the CSP hosts; the
  owner's choice to switch `voice.transport` to `AGENT`; retention needs an enterprise plan or the
  Gemini voice.

## Voice backend (decision 0017)

### Voice in other languages is not yet heard or read by its speakers (decisions 0025, 0157)

- **What:** what a test can check is checked for every offered language: a relay turn sends Scribe
  and speech their codes and speaks the language's source word, and every phrase whose English says
  no carries its language's negation (decision 0157, item 7). No call with a real key has run in a
  language other than English, and Scribe's published accuracy is Scribe v2's: Urdu's band is
  moderate (25-50% word error), so an Urdu question may often be misheard. The spoken phrases (the
  `voice.*` entries of `backend/app/data/interface_words/`) were written by the voice lane and no
  native speaker has reviewed them. In `AGENT` nothing yet tells the agent a session's language: the
  token takes none and client overrides are off, so the agent hears in its own language until
  `language_detection` switches; the presets are not provisioned.
- **Why left:** a recorded turn needs the owner's ElevenLabs key, and a review needs a reader of
  each language.
- **Clears it:** a reader of each language records a review on the `voice.*` entries of its file,
  correcting any phrase first (decision 0157, item 5); the spike records one relay turn per language
  and one agent call in Hindi; if Urdu misses too often, drop `ur` from `STT_LANGUAGE_CODES` (voice
  then stops offering it) or try `scribe_v3` with Hindi as a `secondary_language_codes` hint; the
  spike decides whether the agent gets an `agent.language` override or one agent per language.

### An agent call cannot be hung up from our side

- **What:** after an `AGENT` call's row ends, the ElevenLabs call can run on to the agent's 600 s,
  which reconciliation charges, so the user may go below zero for the call's day (the settlement
  row counts on that day, decision 0140).
- **Why left:** ending a conversation needs an ElevenLabs endpoint the spike has not confirmed; it
  is bounded by the day's seconds, the turn and replay limits and the 40-turn cap (decision 0022).
- **Clears it:** end the ElevenLabs conversation when the row ends, once the spike shows how.

## Voice UI (decision 0020)

### The live agent call has not run in a browser

- **What:** `e2e/voice-rate.smoke.spec.ts` drives the dock on `/design/voice` against the built
  site on every pull request: the notice, a relay turn recorded from Chromium's fake microphone,
  sent and answered from the relay goldens (decision 0140). The `AGENT` path (the ElevenLabs
  WebRTC call joining a LiveKit room, the server writing each turn to the transcript as it is
  spoken) has not run, nor has the dock above the bottom island, since no page with the island
  mounts it while the call is switched off (decision 0035).
- **Why left:** an `AGENT` call needs a real ElevenLabs agent and conversation (the spike); the
  dock's page comes back with the call.
- **Clears it:** one real `AGENT` call once the spike passes, and the same check run on the page
  that mounts the dock when `VOICE_CALL_ENABLED` brings the call back.

### The dock's recorded bit rate is unmeasured in Safari

- **What:** the relay recorder asks `MediaRecorder` for the session's `audioBitsPerSecond`
  (32 kbit/s) and sends a turn at nine tenths of `maxAudioBytes`, so a full minute fits only at
  36,000 bit/s or less. The browser smoke measures Chromium on every pull request
  (`frontend/e2e/voice-rate.smoke.spec.ts`: `audio/webm` at 28,269 and 28,245 bit/s on 2026-11-23,
  decision 0161); Safari records `audio/mp4` (AAC), and whether it keeps to the asked rate is
  unmeasured.
- **Waits on:** a Safari run, which no GitHub runner has (Playwright's WebKit is not Safari's media
  stack): a person with a Mac runs the smoke spec in Safari once. If it records above 36,000 bit/s,
  raise the `audio/mp4` byte ceiling in `docs/contracts/voice.md` and `schemas/voice.py` by its
  measured rate.

## Science engine (decision 0015)

### Seeded crafts without a cited reaction, a stage's place or a checked reading

- **What:** reactions come from the science seed (Kutch Ajrakh, Bagh, Machilipatnam) and from the
  curated dossiers of ten crafts (those three, Bagru, Sanganeri, Dabu since decision 0181, Bastar
  Dhokra, Agates of Cambay, Firozabad Glass, Cane and Bamboo). Left: Akola's stages have materials
  and tools but no reaction; Akola's mud soaking and paste preparation, and Machilipatnam's and
  Sanganeri's block carving, state no place in their ladders (seed concepts with no ordinal and no
  `PRECEDES` edge, `tests/science/test_seed_stage_order.py`; the dossier stages Machilipatnam P11 and
  Sanganeri P13 have no order either); the curated clay crafts have `FIRE` stages with stated temperatures (Ghurni P04,
  Krishnanagar P03, Nizamabad P08; Blue Pottery's body is quartz) but none of their sources states
  kaolinite dehydroxylation, so it is no reaction of theirs, and their temperatures are claim text,
  not readings; no seed claim states a temperature or pH, so no seeded reading is checked against an
  envelope.
- **Why left (searched 2026-11-23, decision 0181):** Akola's GI application 845 (Aakola Dabu Prints)
  puts the overnight mud soaking and the resist, prepared before every printing, ahead of step 12,
  block printing (statement of case, p. 5, section 6), but the registry serves it only by POST, so
  the reader cannot fetch it, and Akola's stages are seed concepts (`etl/crafts`, `claim_seed.stage_rows`);
  no Akola source states a reaction. Machilipatnam's GI journal (application 90, method of production)
  names block making first and fibre2fashion's Sanganer article (the dossier's S08) puts carving
  before printing; since decision 0260 a dossier has no claim ceiling, so both may take them. No clay dossier's source
  states the kaolinite reaction. No dyeing source stating a bath temperature or pH was searched.
- **Waits on:** someone who can open GI application 845 supplying it (`supply_source`) and a seed
  change for Akola's stages in `etl/crafts`; a curator adding the order claims to Machilipatnam's
  and Sanganeri's dossiers, or seed `PRECEDES` edges `claim_seed.stage_rows` learns to read;
  a source on a curated clay craft's firing that states the reaction; a dyeing source stating a bath
  temperature or pH.
- **Clears it:** Akola's reaction and stage places from such a source, each unordered stage's place
  written from a source that states it, a curated clay craft's kaolinite reaction cited to its own
  source, and a reading checked against its stage envelope.

## Answers in Indian languages (decision 0023)

### The read-back check is not yet calibrated by readers

- **What:** a translation is read back into English and refused when its reading loses a figure,
  a negation or a hedge, adds one, or keeps fewer than half the English's terms (decision 0157,
  item 1). That half is the quote overlap floor, chosen without a reader: no speaker of Hindi or
  Tamil has yet judged which sentences drifted, so the check may refuse a faithful sentence (it
  then shows in English) or keep a drifted one whose reading happens to share the English words.
- **Why left:** the calibration needs a reader of each language.
- **Clears it:** a reader of Hindi and one of Tamil read a known-answer answer in their language
  (the production E2E's Known Answers report gives each translated sentence beside its English;
  the Tamil one is asked on the site), and for every sentence they record, as a case in
  `backend/tests/research/test_translation_meaning.py`, the English, their own literal English of
  the translation and whether it kept the meaning; `READ_BACK_TERMS_KEPT_MIN` is then set so the
  check decides every recorded case as its reader did.

### Interface words in other languages wait for their readers

- **What:** the fixed words of the answer screen (the provenance rail and the actions), a stored
  answer's headings and follow-ups and the status lines are shown in an answer language only from
  a reviewed entry of `backend/app/data/interface_words/` (decision 0157, items 3 to 6). The Hindi
  and Urdu essay words are sourced from the Kutch Ajrakh monograph and the Urdu board (جواب, ماخذوں
  سے, محفوظ کریں, اس جواب کا حوالہ دیں and the rest) but no entry is reviewed yet, "Saved",
  "Saving", "Removing" and one source have no source, and the other languages, the headings, the
  follow-ups and the status lines have no entries. The not-enough-evidence message and the errors
  are composed in English and have no entries at all. A page export's own words (`export.heading`,
  `.note`, `.paperNote`, `.kind`, `.label`, `.phrase`, `.pictureNote`, decision 0208) have keys
  holding the code's English and no entry in any language, so every export word is English. A craft's name stays as it is written in
  English, as the monograph writes it.
- **Why left:** a reviewed word needs a reader of its language; approving a design is not
  reviewing its words (the board and the monograph disagree on two Urdu words).
- **Clears it:** a reader of each language supplies the missing words and records a review on
  each entry they approve (decision 0157, item 5), the Urdu reader first, choosing between the
  board's and the monograph's readings; then the templates of the not-enough-evidence message and
  the errors join the lists the same way.

## Media backend (decision 0018)

### A Gemini clip's first frame and its safety block are not yet seen live

- **What:** paid check run 45259180160 (2026-11-23) made one clip live: `gemini-omni-1.2-flash`
  served 8.0 s at 1280×720 in 40 s, 46,336 video tokens ($0.56 at seven cents a second), and the
  `DELETE /v1beta/interactions/{id}` reply was 200 `{}`. Its replies are now the fixtures in
  `backend/tests/media/fixtures` (`video_started.json`, `video_polling.json`,
  `video_completed.json` with the clip's base64 cut to a small MP4 and the thought signature cut,
  `video_deleted.json`); the finished interaction holds `user_input`, `thought` and
  `model_output` steps, which `gemini_media` already read. The clip came with a sound track although
  the prompt asked for none (`silentAsAsked: false`), and `media/mp4.without_audio` removed it, so
  stored clips stay silent as `MEDIA_OUTPUT` requires (checked on the recorded clip: its one `soun`
  track dropped and all 17 video chunk offsets moved with it). Two shapes are still unseen. The
  `image` input that would make the requester's stage image the clip's first frame is ambiguous in
  the documentation (an `image` block before the text in `input`, with
  `generation_config.video_config.task` `image_to_video` shown only as an optional fallback; no
  field names the first frame, which the position and the prompt imply; and the examples wrap
  `input` both as a plain list of blocks and in a `user_input` step), so videos stay
  `text_to_video`, since a wrong input fails every clip. How a safety block reads cannot be shown
  by any paid call.
- **Why left:** the first-frame input costs a paid clip with a stage image to see, and no owner
  approval covers one; a safety block cannot be made on purpose.
- **Clears it:** with the owner's approval, one paid clip with a stage image as the first `image`
  block (the paid checks' `gemini_video` step taking an image), its reply recorded as a fixture and
  `interaction_body` sending that shape; the safety shape is recorded the first time production
  meets one (`video_failed_safety.json` follows the documented shape until then).

## Yahoo sign-in (decision 0026)

### Yahoo sign-in not yet seen running

- **What:** the Yahoo app is registered and live: `YAHOO_CLIENT_ID`, `YAHOO_CLIENT_SECRET` and
  `NEXT_PUBLIC_YAHOO_CLIENT_ID` were set on 2026-11-16 and production's `/auth/config` reports
  `yahooEnabled` (checked 2026-11-23). No account has signed in with Yahoo yet (production has
  password and Google accounts only), so the token endpoint's acceptance of the secret in the form
  body and of the PKCE parameters is still taken from DR, where it has run since 2026-10-10.
- **Clears it:** one sign-in with a rostered Yahoo address on the production login page.

## First-password proof (decision 0028)

### First-password proof not yet seen in a browser

- **What:** the route tests (`backend/tests/db/test_first_password_db.py`, the Google and Yahoo
  proofs, the two-step order, a recovery code and a locked second factor) and the card's unit spec
  (`frontend/e2e/first-password-unit.spec.ts`) run on every push, and migration
  `0011_first_password_proof` runs on Postgres in Backend checks, but no person has yet added a
  password in Settings through the real Google or Yahoo round trip.
- **Why left:** the round trip signs in to Google or Yahoo in a browser with a real account, which
  no check in the repository can do.
- **Clears it:** after a deploy, a person adds a password in Settings from a Google-only account and
  from a Yahoo-only one.

## Understanding and depth (decision 0031)

### Comparison questions research the lead craft only

- **What:** since decision 0064 a comparison sets up to three crafts beside the lead one and each
  section shows a `compare` block, but live research and composition still run for the lead craft;
  the compared crafts' cells come from what is already stored about them.
- **Why left:** researching every compared craft multiplies the answer's spend; the curation run
  fills the stored claims each craft's cells read.
- **Clears it:** a per-craft research share inside the answer's budget for compared crafts with
  few stored claims in the section's field.

## Asking screen (decision 0036)

### Dictation languages not yet tried on each browser

- **What:** the plan (2.5) asks for each answer language to be checked on each target browser
  before it is offered. The screen offers dictation in all 13 answer languages (`<code>-IN`
  locales, `lib/dictation.ts`) wherever the browser has the Web Speech API, hides a language the
  browser reports unavailable (`SpeechRecognition.available`) or refuses
  (`language-not-supported`), but nobody has yet dictated in Odia, Punjabi, Assamese or Urdu on
  Chrome, Edge and Safari, or checked Android Chrome's continuous mode, which is known to repeat
  final words.
- **Why left:** nothing runs on the laptop, and the production E2E drives a headless browser with
  no microphone.
- **Clears it:** after the deploy, dictate one sentence per language on Chrome, Edge and Safari
  (desktop and Android Chrome) and record what each does here; switch Android Chrome to
  single-utterance mode if its repeats show.

## Pictures and terms (decision 0034)

### Relevance is by text only

- **What:** plan 2.7 asks for one cheap vision call on the top candidates; every picture is
  chosen by its words against the claim text (`relevance: TEXT`). Decision 0207 closed the worst
  of it: a searched picture must also name the craft's world in its title (its names, places or
  family's picture words), so the farm on Lime Avenue, the lemons and limes and the brick wall of
  the 2026-11-25 Kutch Ajrakh run are refused, and a stored `TEXT` link that fails is no longer
  served. Decision 0222 hands the looking to contributors' AI clients at no cost to any answer:
  `check_pictures` gives the stored searched links, most-served first, as images; a `does_not_show`
  hides a link at once, and a `shows` marks it `VISION` from a trusted account or two agreeing,
  every verdict kept and disagreement decided by an Admin. On 2026-11-25 production held 520 such
  links (150 pictures, 248 facts), shown in 153 of 156 stored answers and on 13 crafts' pages. What
  is left: a picture found for a new answer is unchecked until a client checks it; the 175 links of
  SearXNG pictures on hosts the site's picture fetch does not read (shops, magazines, publishers)
  cannot be offered for a look; a stored answer keeps the pictures it was given.
- **Why left:** a `CAPTION` call on the top two candidates of every section adds two model calls
  and their image tokens to every answer, and the owner's rule of 2026-11-23 keeps each answer's
  model calls and input tokens at or below today's while answers are measured against Opus and
  Sonnet (decision 0165).
- **Waits on:** contributors' checks for what is stored; for the rest, the owner's choice after
  that measurement, then a `CAPTION` route call on the top two candidates per section recorded as a
  verdict, so `served_picture` drops a refused link as it does a contributor's refusal. The zoom
  story's own level pictures do not use decision 0207's rule yet.

## Listen and the switched-off call (decision 0035)

### Listen's dock opens without keyboard focus or an announced first line

- **What:** pressing Listen in an answer's reading tools band replaces the Listen button with the
  dock, so a keyboard reader's focus drops to the page; and the dock's first "Preparing the
  audio…" line is mounted together with its `role="status"` region, so many screen readers never
  announce it. Decision 0187 kept the dock's play button focusable through its waits and its later
  status lines announced, but not these two first moments.
- **Why left:** the review lane that found them owned the five confirmed findings; these came up
  while fixing them.
- **Clears it:** when the dock opens from a focused Listen button, focus moves to the dock's play
  button; the reading tools band keeps one always-mounted status region whose text the dock sets,
  so the first line is announced; a unit spec checks both with the keyboard.

### Listen's voices heard in English and Hindi only

- **What:** the paid checks of 2026-11-23 heard both voices. `eleven_v4` on `/with-timestamps`
  (runs 45112123057 and 45164894170) was accepted in English and Hindi, its alignment spelling the
  text code point for code point, and speaks the parenthesised words Listen now sends for square
  brackets in both (1.32 s and 1.12 s; `backend/tests/voice/fixtures/narration_parenthesised.json`
  and its Hindi sibling, `test_recorded_narration.py`). `gemini-3.8-flash-tts` (run 45164894170)
  answered the documented interaction with the media wire's `Api-Revision` header: a 24 kHz mono
  16-bit WAV in the last `audio` block, 5.44 s for 81 English characters, 893 a minute, under the
  1,000 the hold assumes (`backend/tests/media/fixtures/speech_completed.json`,
  `test_gemini_speech.py`). Unheard: the ElevenLabs alignment in the eleven other answer languages,
  the Gemini voice in any language but English, and whether Gemini reads a cited sentence's angle
  brackets as text or as an inline speech tag. A mismatch fails loudly; ElevenLabs then falls back
  to Gemini.
- **Waits on:** a reviewed sentence in each other language for `paid_check_steps.NARRATIONS` and
  `SPEECH_TEXT`, as interface words are reviewed (decision 0157), one with angle brackets among
  them, and a paid check the lead runs with them.

## Expert panel (decision 0046)

### The reading share does not steer queries

- **What:** each seat's preferred kinds take every other early read of what was found, but which
  kinds are found depends on the queries the plan call writes; GI journals and government reports
  come mostly from the web tier and only when a query looks for them.
- **Why left:** the plan call is told each seat's kinds; reserving queries per tier would split an
  already small section share further.
- **Clears it:** a measured look at which kinds Expert sections read, then a tier share in
  `planned_queries` if seats' kinds are missed.

### The panel call has not met Claude Sonnet yet

- **What:** the seat, retake and difference calls are tested on their route (the builder compose
  model, `answer_routes.BUILDER_TUNING`, Claude Sonnet 5.5 on the answer's headroom;
  `tests/experts/test_panel_retakes.py`) and against recorded replies, but no production answer
  has been read for its views and an "Experts differ" card.
- **Why left:** it needs a paid production run, which only the lead dispatches.
- **Clears it:** an Expert answer asked on production and read for its panel's views and Experts
  differ pairs, with the `COMPOSE` spend of that answer in Usage (the E2E production questions run
  that once did this is retired).

## Phase C contract (decision 0054)

### Numbers the explainer computes are not checked

- **What:** the static check reads the numerals a generated explainer writes (decision 0061 added
  figures against letters, list starts and CSS counters), not the numbers its code computes. A
  value worked out from data values and an input's position (the fixture's `n *
  data.fallLowFeet`, which shows 20 to 150 feet as the slider moves), a numeral assembled from
  allowed constants (`'1' + '8' + '6' + '8'`, `1000 + 12 * 12 * 6`) or a unit conversion
  (`data.depth * 9 / 5 + 32`) reaches the reader without being a cited value.
- **Why left:** a frame guard that refused every shown numeral missing from `kv-data` (a
  `MutationObserver` and wrapped `fillText`) would hide the fixture's own explainer the moment
  its slider moves, since 20 is not a data value; telling a derived figure from an invented one at
  run time needs a rule the plan does not have.
- **Clears it:** an owner rule for derived figures (for example, only products of a data value and
  an input step the data object names), then that runtime guard in `lib/sandboxFrame`'s prelude
  posting a refusal that `SandboxFrame` turns into hiding the block. Waits on the owner's rule
  (checked again on 2026-11-22: the static check covers code numerals since decision 0061).

## Generated explainers (decision 0055)

### A redraft can run past the builder's wait

- **What:** the generated explainer drafts within `SIMULATION_BUDGET_SECONDS` (60 s) and redrafts
  only when the time left is at least what the first draft took (decision 0142), so the registry's
  wait no longer cuts a redraft, but a slow route can still leave a section without its explainer:
  the builder then records `OUT_OF_TIME` or `NO_TIME_TO_REDRAFT` under `Answer.plan.builds`.
- **Why left:** how often that happens is a production measurement. Checked 2026-11-23: no
  production answer has `plan.builds` yet, because the record shipped late on 2026-11-22 and no
  answer has finished since (the two later rows are production checks stopped mid-stream).
- **Clears it:** the lead reads `plan->'builds'` of a week of Expert answers on production. If
  `OUT_OF_TIME` and `NO_TIME_TO_REDRAFT` are a large share of the `simulation` outcomes, build the
  explainer after `section_done` as a late block, which needs a stream event the contract does not
  have yet; otherwise delete this entry.

## What-if lab (decision 0056)

### Temperatures and water sources are not offered as inputs

- **What:** inputs are only a stage's stored materials. A temperature (a stage condition's
  readings) or a water source held only as a concept ("Iron content of process water") is never
  an input, so the plan's "temperature" and "river or well water" examples appear only when the
  waters are stored materials with alternatives.
- **Why left:** no stored row relates a condition's stated range, or one water source, to an
  outcome; a what-if over them would need numbers or outcomes a model would have to supply.
  Checked 2026-11-23 (decision 0160): the dossier model holds no stage conditions and the science
  seed's conditions carry readings and no outcome; it waits on condition ranges a source ties to
  outcomes, found and cited through the KalaVigyan MCP research tools and curated.
- **Clears it:** curation storing condition ranges with the outcomes a source ties to each, or
  water sources as materials with their relations; then an input kind over them in a version 2.

## ElevenLabs music, sound effects, image and video (decision 0058)

### ElevenLabs prices are unverified

- **What:** the API pricing page, its own FAQ and the scale-tier page disagree (music $0.150 or
  $0.275 a minute, sound effects $0.120 or $0.060 a minute or per generation); image and video
  prices appear only on the scale-tier page. The catalogue keeps the higher figure per second or
  image (`providers/catalogue_specs.py`, `_ELEVENLABS`), so Usage may show more than ElevenLabs bills.
- **Waits on:** the paid check run by the lead and the ElevenLabs invoice of that month: compare
  the invoice with the check's `paid_checks_report.json` and Usage, then set the confirmed prices
  and `price_verified` true, or set admin price overrides.

### Flows content is fetched only from the host the reference shows

- **What:** since decision 0061 a finished image or video is fetched only from
  `storage.googleapis.com` (`providers/elevenlabs_download.DOWNLOAD_HOSTS`), the host of the
  reference's example; the OpenAPI document describes `content_url` only as a signed URL and
  promises no host, so a move to another host fails every ElevenLabs picture and clip loudly.
- **Why left:** an unpinned host could stream any body into the API box; ElevenLabs image and video
  are route choices no seeded chain uses.
- **Waits on:** one paid ElevenLabs image or video, which the owner's approval of 2026-11-22 does
  not include; if it names another host, add it to `DOWNLOAD_HOSTS` after checking the reference.

## Zoom, timeline and film renderers (decision 0060)

### Film volumes on iPhones and iPads not yet heard

- **What:** where a browser fixes `HTMLMediaElement.volume` (iOS Safari), the bed and the cues now
  play through one Web Audio gain each (`components/answer/film/FilmSound.tsx`, decision 0154),
  loaded with CORS from the media bucket (`cors_allowed_origins` holds the site's origin). The unit
  specs check the detection and the levels; the production E2E's Chromium never takes that path.
- **Waits on:** a person playing a film with music on an iPhone or iPad and moving both sliders.

## Climate and risk, and ask the map (decision 0065)

### Groundwater values only for Rajasthan, and not yet loaded

- **What:** `climate_risk.groundwater` can show stored groundwater figures only for Rajasthan's 33
  districts as on 31 March 2023 (`OGD_GW_RESOURCES_RAJASTHAN_2023`); a craft in any other state shows
  groundwater only through cited claims. None is loaded yet: the Geo ETL run of 2026-11-23 (run
  45088759547) could not connect to `api.data.gov.in` from GitHub's runners (`ConnectionError` on
  every try, the part failed as it should), while the same address answers from India.
- **Why left:** the India data portal holds no all-India district table of the Dynamic Ground Water
  Resources assessment as an API resource (searched 2026-11-23): the Ministry of Jal Shakti's
  assessment catalogues there are empty, the National Compilation gives district tables only in PDF
  annexures, and the portal's other district-wise tables are Rajya Sabha answers for single states or
  urban areas (Delhi and Bengaluru by assessment unit).
  The portal refuses connections from GitHub's runners.
- **Clears it:** one `groundwater` extract and load from a network the portal answers (for example a
  self-hosted runner in India, or the portal's allowance for GitHub's addresses); then a district table
  for more states on the portal (each a new dataset row and a table in
  `etl/geo/geo_etl/layers/groundwater.py`), or the owner's choice to load the National Compilation's
  district annexure another way (for example a transcription recorded as its own dataset).

## Public transcripts and share links (decision 0097)

### Kutch Ajrakh's timeline pins and named river are not yet seen, and three why claims describe steps

- **What:** job step 1 (`app.scripts.build_craft_chapters`, nightly from Coverage enrichment) stored
  the curated places' Wikidata points on production on 2026-11-19 (run 44452306889, `pointsKept`
  46; every later run found none missing), so Khavda, Barmer, Sindh and Pethapur have their
  `timeline_map` pins; Ajrakhpur and Dhamadka have no Wikidata item that names them. A region story
  now names its river from the river names datasets and is offered the rivers its statements name
  first (decision 0153), but no capture of Kutch Ajrakh's timeline map or of a Kutch Ajrakh water
  answer's region story has been taken on production. Several curated `whyClaimId`s (C062, C080,
  C088) describe a step rather than explain it.
- **Why left:** a capture needs a browser on production, after the river load of decision 0153 (the
  E2E production run that would have taken it is retired); the why claims are dossier content a
  reviewer rewrites (the curation lane, one agent per dossier).
- **Clears it:** a Capture screens run (`capture.yml`) of Kutch Ajrakh's timeline map and a water
  answer's region story read on production after the river reload; the three why claims reviewed
  in the dossier.

### The craft page's film score and its AI media on the monograph

- **What:** AI images and clips get a page copy, join their craft's chapters as `ai_media` and are
  served at `GET /api/crafts/media/{assetId}` (decision 0154). Left: the page's film score (job step
  5 and `GET /api/crafts/{slug}/film-score`) is not built, and the monograph document the craft page
  renders does not draw the chapters' `ai_media` part.
- **Waits on:** for the score, the owner's approval of a nightly ElevenLabs music and sound spend for
  every curated page (step 5 makes it from the job, unasked, where an answer's score is made only
  when a reader turns Music on) together with a film player on the craft page to play it: no page
  plays a film since decision 0162 retired the chapters screen, and the monograph's authored `film`
  carries no score, so a score made now would be heard by no one (decision 0180). For the AI media
  slot, the owner's ruling on principle 9 (pictures are plates: no AI imagery).

## Track 1, round 1 (decision 0101, 2026-11-19)

### Gate thresholds are first guesses

- **What:** the duplicate gate's 0.8 cosine floor and its neighbour counts (8 compared, 12 for
  novelty) were chosen without data; facts with no embedding are matched only by identical text.
- **Clears it:** tune them on the first month of proposals and record the values in a decision.

### A component card's kicker stays English in non-English answers

- **What:** a component card's title is translated with the answer's sentences (decision 0159), but
  its kicker ("Figure from the <craft> monograph" on the site, the kind's words in the MCP answer
  view) and its link ("Open the figure") are English chrome, not interface words.
- **Why left:** interface words are shown in another language only from a cited source a reader has
  reviewed (decision 0157), none holds these words yet, and the site's block renderers are not given
  the answer's language.
- **Clears it:** an interface word group for the card (kicker and link) with sourced, reviewed
  words, the answer's language passed to `components/answer/blockRenderers.ts`, and the answer view
  reading the same words from the ask result.

## Track 1, round 3 (decision 0106, 2026-11-19)

### Fragments are a bridge

- **What:** 7 of Kutch Ajrakh's 80 components still draw from their fragments (73 are native since
  decision 0164, `monographs/Kutch-Ajrakh/native.json`). The ground figure
  (`kutch-ajrakh/geography/why-here`, decision 0151) is the React page's drawing with the app rules
  that draw it, captured by **Capture screens** with `figure`, because its map
  (`components/map/place-context/GroundFigure`) fills the neighbouring countries and sizes its pins
  only after it is drawn in the browser, so its view's first drawing is not the figure readers see;
  once the stored document carries it, a change to the ground data reaches the page only through a
  new capture. The six page tools' views (`kinds/tools`) draw their own markup, React behaviour and
  legacy scope (`LegacyScope`) for generated pages, while the approved page's tools are markup the
  kit's script drives through ids (`#quiz*`, `#lang-*`, `#gen*`), so inside the authored shell a
  tool view would nest a second `div.bx` scope, differ from the approved markup the native proof
  compares element for element, and be driven twice. The kit's script still drives the native
  views' behaviour by ids and classes, and a generated page still reuses a borrowed component's
  fragment when it has no spec (every Kutch Ajrakh component has one, so the path serves only a
  future authored monograph). A Vercel preview reads the production API's stored document, so a
  branch's `native.json` is proven by `e2e/monograph-native-unit.spec.ts` and the smoke on the
  golden document and seen only after its release's `load_monograph` (checked 2026-11-23, decision
  0177).
- **Clears it:** the ground map drawing its neighbours and pins in its first drawing (the map is the
  place builders' `components/map`), then the figure listed in `native.json`; the six tools drawn
  natively once the React page draws Kutch Ajrakh without its authored shell (the next entry but
  one), each drawing the approved markup; then the kit's behaviour moved into the views and the
  fragments and the generated pages' fragment reuse retired.

### A plate's crop is a class or a focal box

- **What:** three of Ajrakh's plate specs carry a crop class (`natural-dye-materials-photo` `tall`,
  `banni-grasslands-photo` `r32`, `madder-roots-and-dyed-silk-photo` `r43`), which the kit draws as
  the frame's aspect ratio (3 / 4, 3 / 2, 4 / 3, `.ph.tall`, `.ph.r32`, `.ph.r43`); a generated plate
  carries the layout's focal box, which `SpecPicture.focalPosition` draws as `object-position` only
  and which sets no frame. Two ways to say one thing, and a focal box cannot yet say what a class
  says. It cannot be cleared while the authored shell holds (checked 2026-11-23, decisions 0164
  and 0177): the native proof (`e2e/monograph-native-unit.spec.ts`) needs each native plate to
  draw the approved markup element for element, and the approved page writes `div.ph.tall`,
  `.ph.r32` and `.ph.r43`, so a frame set by a style fails it; and stored document versions are
  never changed (`monograph-document.md`, Versions), so the editions stored before the change keep
  `crop`.
- **Clears it:** once the shell retires (the next entry), a focal box that also sets its frame's
  aspect ratio (the box's width and height times the picture's), the three crops written as such
  boxes (each picture's own ratio is its class's: 1280 by 1707, 853 and 960, so each box is the
  whole picture) and `crop` dropped from `component_specs_plates` and `PicturePlateView`, proven by
  Monograph parity (`check=all`) and a generated page's capture, since every generated plate with a
  focal box would then be framed by it; the web keeps drawing `crop` for the stored editions that
  carry it unless the owner lets them be stored again.

### Kutch Ajrakh's React page draws the authored shell

- **What:** `MonographDocument.shell` carries the approved page's main markup with its units filled
  and the seven components "Fragments are a bridge" names inlined from their fragments, so Kutch
  Ajrakh's React page matches the approved one by construction (decision 0106, the first parity
  run); 73 components are native views inside it and the rail takes the content's chapter names
  (decision 0164). Since decision 0183 the shared template (`MonographDocumentPage`) draws the
  approved page's parts for every generated page and every page an MCP draft builds: the masthead
  with the label on the photograph, its tools and the page's own sources counted apart from the kin
  crafts', the table of contents, margin notes beside each paragraph from 1200px, the sub-rail of a
  chapter's sections, and the sources chapter's five groups with the kin crafts' sources apart.
  Kutch Ajrakh's own document is not drawn that way yet, because what its page shows is not all in
  its content: the shell's 365 runs of hand-written text in 13 chapters (decision 0177; the
  masthead's name, its answer and curation dates and its second count, two table of contents
  entries, chapter heads, the five group names and 44 hand-made source entries) are not units; its
  opening has no `h1` unit, so the template draws it as an authored masthead, not the label on the
  photograph; its sources carry no `kind`, so they would be grouped by reliability; and its
  chapter-specific frames (the cloth chapter's four colours and colour key, the what-if, people and
  reading tools screens) have no structure the template draws for any page. Stored versions are
  never changed (`monograph-document.md`, Versions), so every edition stored with a shell keeps it,
  and `/crafts/<slug>/v<N>` serves them.
- **Clears it:** Kutch Ajrakh's content carrying what its shell writes by hand (its opening's label
  units, each source's `kind` from its dossier source, its hand-written heads and entries as units
  or as the sources themselves), and its frames either given structure the template draws for any
  page (a material's depicted colour on the section it colours, for the colour key) or, with the
  owner's leave, the template's drawing let stand for them, as the ground figure's capture did
  (decision 0151); then its document drawn by the shared template compared with the approved page
  by Monograph parity (`check=all`) on a preview after the release that loads it, the owner's
  sight of the two side by side, and only then its route switched from `MonographShellPage` to
  `MonographDocumentPage`, the shell retired for new editions and the stored ones kept readable or
  stored again with the owner's leave. The template's main carried as a tree of elements was
  weighed and refused (decision 0177): it is the same hand-made markup under another name.

### The authored shell keeps the app's CSS out by name

- **What:** the React page draws the approved markup inside the app, so the app's CSS reached it:
  Tailwind's preflight (heading sizes, sub and sup, button and list resets) and seven class names
  the shell shares with the app (`kv-btn`, `kv-tabs`, `kv-cite`, `kicker`, `panel` and the
  utilities `grid`, `inline`, `ring`). `components/monograph/authoredShell.css` reverts preflight
  in the base layer and gives the colliding names `all: revert` in a layer above the utilities,
  outside native views (`[data-kind]`). A new app class with a name the shell uses would leak
  again; the parity run's drift finder names it.
- **Clears it:** retire the shell (the previous entry: every component a native view, the kit's
  styles in the views), or prefix the kit's classes so no name can collide, which renames classes in
  the approved page's markup and so needs the owner's leave (decision 0100 serves it as built).

### Curated craft documents: the kin crafts not yet captured, and no AI imagery

- **What:** a generated craft document now draws its kin crafts as a `related_crafts` component in
  the kin chapter (decision 0180), but no capture of a generated page showing it has been taken; and
  AI images and videos made from a craft's claims are not carried on the page.
- **Waits on:** the lead's capture of a generated craft page with kin crafts after the release (the
  capture workflow against production); the owner's ruling on principle 9 (pictures are plates: no
  AI imagery) before any AI media joins a page (see the production E2E defects below).

## Round 6 (2026-11-20)

### Review cards not yet seen in a browser

- **What:** the review page's STRUCTURE card (a category's proposal and an alternative among them,
  decision 0169), its READINGS card and its LAYERS card are covered by unit specs of their shapes and
  lines only; no one has seen them drawn at the acceptance widths in light and dark.
- **Why left:** the capture needs a Professor's and an Admin's signed-in browser on a release that
  carries these cards and a waiting item of each kind; production holds no reading outside its range
  and no map layer proposal yet.
- **Clears it:** a signed-in capture of `/admin/review` with one item of each kind at 360 and 1440,
  light and dark, against the design system's boards.

### Defects the production E2E suite found in round 6

- **What:** on Kutch Ajrakh, the labels under the equation's species ("leucoindigo, on the fibre")
  overflow their 15ch box (`white-space: nowrap` on `.bx-chem .eq .side` in the kit's
  `monograph.css`), and at 360 the ion charges spill out of the formula; Kutch Ajrakh's document
  carries aria-labels that begin "AI illustration:", which principle 9 (no AI imagery) may not
  allow. The answer essay check waits for one paid `questions=true` run to save an answer. (The
  Textiles hub draws its science from the category's own monograph, served since round 7.)
- **Why left:** the kit is the owner-approved page's stylesheet, so a fix changes the approved page
  at 360 and needs the owner's sight of it beside the parity run; the labels wait on the owner's
  ruling; the paid run is the lead's.
- **Clears it:** a kit fix shown to the owner at 360 and proven by Monograph parity; the owner's
  ruling on the illustrations' labels; the lead's paid run.

## Round 7 (2026-11-20)

### Write-back rows stored before decision 0188 keep the old filing and subject

- **What:** decision 0188 files an any-craft write-back under the one catalogued craft it names
  (or refuses it when it names several, or a practice abroad), and stores a duplicate check's
  "differs on" subject only when every differing pair names the same one. Rows stored before it
  keep the old outcome: any-craft facts filed on shared concepts that name one craft (and so reach
  every craft the concept links to since decision 0179), and `CandidateCheck.differsOn` values,
  with the `Claim.differsOn` written from them, that name the first pair's subject for every
  related fact.
- **Why left:** stored facts on production are a person's to review, and storing each pair's own
  subject needs a migration the review lane did not have.
- **Clears it:** the lead runs `python -m app.scripts.write_back_filing` on production and re-files
  or rejects each shared-concept fact that now files under a craft; reads the `CandidateCheck` rows
  with several related facts and a `differsOn` and clears the subject on the claims it misnames
  (as `review.sources_differ_cleared` was cleared on 2026-11-22); and a later change stores a
  subject per held fact.

### Speed left after the quality lane

- **What:** on the phone budget's slowed phone (360 px, the CPU slowed four times, slow 4G,
  decision 0205) Kutch Ajrakh's masthead photograph paints at 2,772 ms and the page of every
  kind's at 2,936 ms (run 45608217451, decision 0221), against the 2.5 s target. No long task runs
  before the paint, and the first paint (2.1 and 2.6 s) comes before the photograph ends. The
  photograph is asked for first and has a connection at once, but shares 1.47 Mbit/s with both
  Newsreader faces (270 KB), which the head asks for after it at High priority and so take the next
  free connections ahead of the scripts, and with the first sheet and the app's sheets, until 2.74
  and 2.90 s. Newsreader italic (142.8 KB) is preloaded for one caption line of Kutch Ajrakh's first
  screen, the landing's emphasis and the sign-in caption. The page of every kind's lead draws three
  of the kit's six box scopes, so its first sheet is 55.8 KB.
- **Why left:** the faces' priority and Newsreader italic's preload are design-system decisions: a
  face asked for at low priority, or not preloaded, would leave a first screen in its metric-matched
  fallback face until after the photograph. A first sheet narrower than its sections would keep only
  the rules a page's lead elements match, which needs the lead's markup at build or render, not its
  scopes.
- **Clears it:** each measured by the phone budget's path record (`phone-measure.json` `paths`,
  decision 0209), from a Frontend checks run dispatched with `phone_budget`; the entry is deleted when both pages paint their largest element within 2.5 s,
  or rewritten to what is left.

### The geo ETL stays on Python 3.14

- **What:** the backend, the tools and the craft ETL run on Python 3.15 (decision 0118), but
  `etl/geo` and `geo-etl.yml` stay on 3.14, because `exactextract` 0.3.0, its newest release, has
  wheels for cp39 to cp314 only.
- **Why left:** building `exactextract` from source needs GEOS and GDAL headers on every runner.
- **Clears it:** when `exactextract` publishes a cp315 wheel, move `etl/geo/pyproject.toml` and
  `geo-etl.yml` together.

### Goldens that do not yet show every field

- **What:** `backend/tests/contracts/unshown_fields.json` still lists the fields of a served payload
  that no golden in `shared/` shows, each waiting on data the repository does not hold
  (`test_golden_fields.py` fails on any other unshown field and on a listed one that is shown, so
  the list only shrinks; decision 0168 left out what the web never parses and showed the DOI, the
  understanding's basis, a translated answer and the craft page's voices and field photos):
  - `GroundwaterValue`: the climate fixtures are Kachchh's, and groundwater is stored only for
    Rajasthan's districts and not loaded yet ("Groundwater values only for Rajasthan, and not yet
    loaded"); no Geo ETL run has recorded a groundwater row (decision 0178 recorded Kachchh's CHIRPS
    monthly normals from run 44204618054 for the seasons fixture).
  - `MeasureRegion`, `ReactionStep.delta_h` and `StepEnergy`: no stored claim states a regional
    factor (decision 0163's kept limit) or a step's ΔH (decision 0152).
  - `ReactionStep.formula_basis` and `formula_sources`: only the craft page's chapters infer
    formulas (`services/chapter_balance`), and the web drops the chapters; an answer's reaction
    player never sets them.
  - `SourceRef.container_title`, `PageSource.container_title` and `NumberedSource.container_title`:
    only live research stores a journal name (a dossier writes its journal into `publisher`), and no
    live-research answer with a paper is recorded here; recording one is a paid answer run, which
    decision 0165 keeps from adding calls while answers are measured.
  - `AnswerSentence.original`: only the category page's lede is a plain answer sentence, and
    category pages are not translated.
- **Why left:** a golden shows recorded or stated data, never a value made up for the test.
- **Waits on:** a Geo ETL run that loads groundwater for a fixture's district; a curated quote
  stating a regional factor or a ΔH; an answer's reaction player that infers a step's formula from a
  stored compound record, or the owner's choice to keep those two fields to the chapters; a recorded
  live-research answer citing a paper with its journal, from a run the lead pays for after the
  measurement; and the owner's decision on translated category pages. Then empty the list.

### The answer did not name the oxides behind Khurja's blue and turquoise glazes

- **What:** answer 504968ea-49cc-469c-88f9-205a2ea90e8a was asked what gives Khurja's glazes their
  blue and turquoise colours and named no oxide. An open-source search on 2026-11-23 found none that
  names them for Khurja: the GI record (application 178) lists a statement of case of 2009 and a reply
  of 2013 as PDFs the text fetcher does not reach; the RIPA Khurja leaflet names only cupric oxide for
  the hand-painted designs and is all rights reserved; khurjaceramic.com (a maker's site) says
  "cobalt for blue" without a licence; the cobalt and copper account of blue and turquoise (imp-art.org)
  is about Jaipur blue pottery.
- **Why left:** the colourant must come from a source that names it for Khurja and can be cited, and
  Khurja Pottery's facts are written through the MCP server, not a dossier.
  The planner now searches the colourant oxides when a question asks what gives a glaze its colour
  (decision 0167), so a citable source that names them is found once one is open to the fetcher.
- **Clears it:** a person opens the two statement-of-case PDFs of application 178 at
  search.ipindia.gov.in in a browser, reads the glaze and colour section, and proposes its sentence
  (cobalt, copper, or whatever it names) through `propose_facts` with `supply_source` for the PDF.

## How this document is kept true

| Change | What to do here |
|---|---|
| A shortcut is taken | add its entry, with what is wrong, why it was left and what clears it, in the same change, and clear another entry there so the count does not rise; when none can be cleared, that change's decision record says why and raises `registerEntries` in `tools/hygiene_baseline.json` by hand (the check never raises it) |
| A shortcut is cleared | delete its entry in the change that clears it |
| A limit is kept on purpose | move it to a decision record of limits kept by choice (decisions 0137, 0163) |
| A round ends | the lead re-reads the round's entries, updates "Last reviewed" and lowers the recorded count with `tools/hygiene_check.py --update-baseline` |

An entry is true only while its "What" still describes the code; when a change makes it untrue,
rewrite or delete the entry in that change.
