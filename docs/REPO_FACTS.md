# Repository facts

Every count that changes with the code, generated from the working tree by `tools/repo_facts_build.py`; never edit this file by hand. Other documents link here instead of restating a number, so a new table, route, tool or test makes exactly one file stale and one command makes it right. The figures describe the tree, not production: the deployed API lags the tree by the commits not yet released.

## Data model

| What | Count |
| --- | ---: |
| Tables (`__tablename__` in `backend/app/models/`) | 167 |
| Migrations (`backend/migrations/versions/`) | 108 |

Newest migration: `0132_one_record_per_source`.

Tables: `AccessRoster`, `AdminDistrict`, `AdminState`, `AlertDigestSend`, `AllowanceBucket`, `Answer`, `AnswerCitation`, `AnswerGap`, `AnswerSentence`, `AnswerTrace`, `AnswerVerdict`, `AppSetting`, `ArticleSection`, `ArtisanContribution`, `ArtisanConversation`, `ArtisanConversationAudio`, `ArtisanCraft`, `ArtisanProfile`, `AuditLog`, `AuthNonce`, `CandidateCheck`, `Chunk`, `Claim`, `ClaimSource`, `ClaimTranslation`, `ComponentProposal`, `Compound`, `Concept`, `ConceptEdge`, `ConditionReading`, `ConsentRecord`, `Conversation`, `Craft`, `CraftAlias`, `CraftCategory`, `CraftCode`, `CraftGiRecord`, `CraftGroupName`, `CraftLocation`, `CraftPageSnapshot`, `CraftPrice`, `CraftSpelling`, `CraftSteward`, `CraftSubCategory`, `CraftWorkforce`, `CuratedCategory`, `CuratedCategoryClaim`, `CuratedClaim`, `CuratedCraft`, `CxaCraftMap`, `DataRequest`, `DatasetTable`, `DatasetUpload`, `DesignReadCache`, `DistrictEnvValue`, `DistrictGeology`, `DrawnPicture`, `EnrichmentJob`, `EnrichmentProposal`, `EnvDataset`, `EvalCase`, `EvalResult`, `EvalRun`, `FieldImage`, `FieldImageCraft`, `FieldPhotoReview`, `FieldPhotoScreen`, `FieldRecording`, `FieldRecordingCraft`, `FieldSegment`, `FieldVoiceStream`, `ImageContribution`, `ImageFingerprint`, `ImageScreen`, `Invite`, `Job`, `KnowledgePiece`, `KnowledgePieceSubject`, `KnowledgePieceUnlink`, `LayoutProposal`, `LessonPack`, `ManagedSecret`, `MapLayerProposal`, `Material`, `McpTask`, `McpTermsAcceptance`, `McpToolCall`, `McpToolCallDay`, `MediaAsset`, `MediaJob`, `MediaRef`, `MediaRefClaim`, `Message`, `MonographDocument`, `Notification`, `OAuthClient`, `OAuthCode`, `OAuthGrant`, `OAuthToken`, `Objection`, `OpenDataRelease`, `OpenPicture`, `PageDraft`, `PageHold`, `PageLayout`, `PagePreview`, `PageProposal`, `PageRefreshJob`, `PageTextUnit`, `PageTranslation`, `PageUpgrade`, `PasswordResetRequest`, `PasswordResetToken`, `PictureCheck`, `PictureDeclaration`, `PlaceLookup`, `Process`, `ProcessCondition`, `ProcessStage`, `Provider`, `QueuedProposal`, `QuotaLedger`, `QuotaPolicy`, `Reaction`, `ReactionCitation`, `ReviewEvent`, `RiverBasin`, `RiverReach`, `RiverReachDistrict`, `RoleRequest`, `RoutePolicy`, `SavedItem`, `SecretTestResult`, `SectionProposal`, `SharedExportFile`, `SharedTermCraft`, `SiteSession`, `Source`, `SourceLease`, `SourceMerge`, `SourcePace`, `SourceUpkeep`, `StageMaterial`, `StageReview`, `StagedReview`, `StagedReviewItem`, `StateEnvValue`, `StoredDocument`, `StoredDocumentVersion`, `StructureProposal`, `StudentProfile`, `SuppliedSource`, `TaskReservation`, `Term`, `TermConcept`, `TermCraft`, `TermSummary`, `TranslationReader`, `TrustTierOverride`, `TwoFactorChallenge`, `UploadLink`, `UsageEvent`, `User`, `UserPreference`, `VoiceSession`, `WebFetch`, `WikidataPoint`.

## HTTP API

**280 operations** in `backend/app/api/routes/` and `backend/app/main.py`: 153 GET, 86 POST, 26 PUT, 2 PATCH, 13 DELETE.

| Module | Operations |
| --- | ---: |
| `contribution_streams.py` | 12 |
| `auth.py` | 10 |
| `profile.py` | 10 |
| `settings.py` | 9 |
| `users.py` | 9 |
| `lessons.py` | 8 |
| `own_proposals.py` | 7 |
| `page_proposals.py` | 7 |
| `page_translations.py` | 7 |
| `two_factor.py` | 7 |
| `voice.py` | 7 |
| `access.py` | 6 |
| `artisan_contributions.py` | 6 |
| `crafts.py` | 6 |
| `explainers.py` | 6 |
| `image_contributions.py` | 6 |
| `knowledge_writes.py` | 6 |
| `oauth_consent.py` | 6 |
| `page_proposal_reviews.py` | 6 |
| `password_links.py` | 6 |
| `shared.py` | 6 |
| `site_build.py` | 6 |
| `artisan_conversations.py` | 5 |
| `knowledge.py` | 5 |
| `learning_views.py` | 5 |
| `review_queue.py` | 5 |
| `coverage.py` | 4 |
| `field_voices.py` | 4 |
| `map_layers.py` | 4 |
| `page_documents.py` | 4 |
| `secrets.py` | 4 |
| `testimony_review.py` | 4 |
| `upload_links.py` | 4 |
| `craft_media.py` | 3 |
| `explainer_exports.py` | 3 |
| `field_photo_reviews.py` | 3 |
| `media.py` | 3 |
| `notifications.py` | 3 |
| `oauth.py` | 3 |
| `oauth_well_known.py` | 3 |
| `open_work.py` | 3 |
| `page_exports.py` | 3 |
| `saved_explainers.py` | 3 |
| `staged_reviews.py` | 3 |
| `usage.py` | 3 |
| `categories.py` | 2 |
| `field_voices_held.py` | 2 |
| `field_voices_held_facts.py` | 2 |
| `main.py` | 2 |
| `me.py` | 2 |
| `page_holds.py` | 2 |
| `password_change.py` | 2 |
| `place_ground.py` | 2 |
| `supplied_sources.py` | 2 |
| `auth_signup.py` | 1 |
| `contributed_pictures.py` | 1 |
| `craft_monograph.py` | 1 |
| `dataset_uploads.py` | 1 |
| `design.py` | 1 |
| `film.py` | 1 |
| `knowledge_export.py` | 1 |
| `listen.py` | 1 |
| `map_districts.py` | 1 |
| `mcp.py` | 1 |
| `mcp_activity.py` | 1 |
| `molecules.py` | 1 |
| `open_data.py` | 1 |
| `public.py` | 1 |
| `rivers.py` | 1 |
| `science.py` | 1 |
| `simulations.py` | 1 |
| `structure_proposals.py` | 1 |
| `terms.py` | 1 |

## MCP server

**32 tools**, each a `Tool(...)` declared in `backend/app/api/`.

| Module | Tools |
| --- | ---: |
| `mcp_answer_tools.py` | 2 |
| `mcp_ask_tools.py` | 1 |
| `mcp_check_tools.py` | 1 |
| `mcp_compose_tools.py` | 1 |
| `mcp_dataset_tools.py` | 1 |
| `mcp_fact_tools.py` | 2 |
| `mcp_field_photo_tools.py` | 1 |
| `mcp_gap_tools.py` | 1 |
| `mcp_lookup_tools.py` | 3 |
| `mcp_page_read.py` | 1 |
| `mcp_page_tools.py` | 3 |
| `mcp_picture_tools.py` | 1 |
| `mcp_read_tools.py` | 3 |
| `mcp_report_tools.py` | 1 |
| `mcp_review_tools.py` | 3 |
| `mcp_source_tools.py` | 1 |
| `mcp_structure_tools.py` | 1 |
| `mcp_studio_sources.py` | 1 |
| `mcp_work_tools.py` | 4 |

## Tests

| Python suite | Files | Tests |
| --- | ---: | ---: |
| Backend, without a database | 912 | 6615 |
| Backend, on Postgres | 264 | 1193 |
| Tools | 35 | 289 |
| Craft data ETL | 7 | 51 |
| Geo ETL | 21 | 223 |

| Frontend (`frontend/e2e/`) | Files | Tests |
| --- | ---: | ---: |
| Unit specs (`*-unit.spec.ts`) | 247 | 1819 |
| Browser and release specs | 29 | 168 |

A Python test is a `test_` function in a `test_` file; a frontend test is a `test(` call at the start of a line. Every suite runs on GitHub Actions, never on a development machine.

## Records

| What | Count |
| --- | ---: |
| Decision records (`docs/decisions/`) | 302 |
| Contracts (`docs/contracts/`) | 40 |
| Workflows (`.github/workflows/`) | 31 |
| Curated craft dossiers | 32 |
| Curated category dossiers | 9 |

## Code volume

| Area | Files | Lines |
| --- | ---: | ---: |
| `backend/app` | 1737 | 247,037 |
| `backend/tests` | 1372 | 181,171 |
| `backend/migrations` | 109 | 13,235 |
| `frontend/app` | 140 | 10,961 |
| `frontend/components` | 857 | 59,831 |
| `frontend/lib` | 426 | 41,783 |
| `frontend/e2e` | 382 | 44,021 |
| `etl` | 80 | 11,546 |
| `tools` | 139 | 13,806 |
| `infra` | 20 | 2,847 |

Code files are `.py`, `.ts`, `.tsx`, `.mjs`, `.css`, `.sh`, `.tf` and `.sql`; lines are newlines.

## How this document is kept true

| What | How |
|---|---|
| Regenerate | `backend/.venv/Scripts/python.exe tools/repo_facts_build.py` from the repository root (`backend/.venv/bin/python` off Windows) |
| Diff against | `--check`, which exits 1 when this file differs from a fresh count and writes nothing |
| Counted from | the files `git ls-files` lists and the untracked files that are not ignored, the list the hygiene check reads, so regenerate on a clean tree after a round's last merge |
| Rules | `tools/repo_facts/counts.py`, tested by `tools/tests/test_repo_facts.py` on a small tree whose counts are worked out by hand |

Re-read the counting rules when a new kind of table, route, MCP tool or test layout appears: a count is only as true as the pattern that finds it.
