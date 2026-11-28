# Changelog

All notable changes to **Bharat Air Defence Atlas** are documented in this file following semantic versioning and human-impact grouping.

## [0.6.0-slice4] - 2026-11-28 (Master Upgrade Slice 4)

### Added
- **India `BATCH-04` & `BATCH-05` (`15 / 22` Verified SAMs):** Promoted `QRSAM`, `VSHORADS`, `SPYDER / SAKSHAM`, `SAMAR`, `Barak-8 (LR-SAM & MR-SAM)`, `S-400 Triumf`, and `Project Kusha` backed strictly by verified `pib.gov.in` official disclosures while holding `7` legacy/naval/MANPADS candidates (`2K12 Kub`, `9K35 Strela-10`, `Strela/Igla`, `2K22 Tunguska`, `Osa-M`, `Shtil/VL-Shtil`, `Barak-1`) as `unverified_candidate`, adding `CNF-SAMAR-01` & `CNF-BARAK8-01` (`13` conflicts), `16` verified lineage edges (`17` total), `17` industry links across `15` organisations, `64` sources, `78` claims, `63` events, and `16` 3D exterior register entries (`docs/3D_ASSET_REGISTER.csv`) across all `15` published systems.
- **Section 23.6 `CoverageUniverse` & `ResearchGap` Heatmap (`data/seed/research_gaps.jsonl`, `/research-gaps`, `/api/v1/research-gaps`):** Locked `universe_global_2026_11` (`v2026.11.v1`), `16` documented gaps with typed reason codes (`not_yet_researched`, `no_accessible_primary_source`, `source_conflict`, `media_unavailable`, `identity_uncertain`, `translation_needed`, `public_information_limited`), interactive `Country × Decade` & `Category × Decade` heatmaps preserving `unknown !== 0`, and filterable gap register cards.
- **Section 8 Global Origin Countries & Safe Geography (`/countries`, `/countries/[slug]`, `/api/v1/countries`, `/api/v1/countries/[slug]`):** Added `data/seed/countries.json` (`8` country anchors: `India`, `Russia / USSR`, `Israel`, `United Kingdom`, `Armenia` export clearance link, plus queued comparator anchors `United States`, `France`, `China` showing `0` verified dossiers paired with `ResearchGap` records), stylised non-operational transfer map (`SafeAtlasMap`), and public test/industrial site references strictly omitting operational battery coordinates.
- **Section 23.8 Immutable `DatasetRelease` Manifests & JSONL Exports (`/datasets`, `/datasets/[releaseId]`, `/api/v1/datasets`, `/api/v1/datasets/[releaseId]`, `/api/v1/exports/[dataset]`):** Added `data/seed/releases.jsonl` (`4` releases), deterministic `json | csv | jsonl` exports across `11` datasets (`33` downloadable artifacts on `rel_2026_11_v4_slice4`) paired with live SHA-256 verification checksums and explicit CC BY 4.0 vs underlying publisher rights caveats.
- **Conservative Source Link-Health Monitor (`scripts/check_source_links.mjs`, `RSK-15` / `ISS-012`):** Implemented rate-limited link auditing separating `ok`, `redirected`, `rate_limited_or_blocked`, timeouts, and `404/410` editorial tombstone review queues without deleting historical provenance (`LINK_HEALTH_REPORT.json`).
- **Verification & Accessibility Remediation:** Added `tests/golden/slice4-fixtures.test.ts`, expanded `EVAL-01..22`, integration/API route tests (`8` suites, `54/54`), fixed WCAG 2.1 `label-content-name-mismatch` on heatmap cells, fixed `.sr-only` containing-block mobile layout overflow and sticky header scroll clearance (`globals.css`), and synced documentation (`RELEASE_3_SLICE_4_REPORT.md`, `openapi.yaml` `1.4.0`).

## [0.5.0-slice3] - 2026-11-28 (Master Upgrade Slice 3)

### Added
- **Section 23.10 Canonical Source Conflict Explorer (`data/seed/conflicts.jsonl`, `/conflicts`, `/conflicts/[conflictId]`, `/api/v1/conflicts`, `/api/v1/conflicts/[conflictId]`, `/api/v1/exports/conflicts`):** Promoted `KNOWN_CONFLICTS` into `11` first-class SQLite & Postgres-ready `SourceConflict` records preserving Side A vs Side B assertions without averaging, complete `disposition_history` logs, and auditable workflow state transitions (`open`, `partially_resolved`, `editorially_resolved`, `unresolved`, `superseded`).
- **Section 23.4 Versioned Evidence Coverage Rubric (`coverage-rubric.ts`, `/evidence/coverage`, `/api/v1/evidence/coverage`, `/api/v1/exports/coverage`):** Implemented `RUBRIC_VERSION = "2026.11.v1"` evaluating deduplicated approved claims/sources across `14` weighted dimensions, excluding `not_applicable` dimensions on closed programmes, surfacing completeness bands, Tier-1 source share, freshness, and explicit hard-stop warnings separately without single-number reductionism, plus compact dossier coverage strips.
- **Section 6 Generalized 8-System Exterior 3D Viewer & Provenance (`System3DViewerShell`, `System3DScene`, `asset-register-parser.ts`, `docs/3D_ASSET_REGISTER.csv`):** Expanded `3D_ASSET_REGISTER.csv` across all `8 / 8` verified SAMs (`9` CC BY 4.0 records), enabled interactive WebGL 3D across every verified dossier with safe `2D Profile` defaults, non-operational exterior-only `"Explode Exterior"` longitudinal separation, GPU disposal, and `"Model Provenance"` disclosures, closing `ISS-003`.
- **Golden Fixture & Verification Tests:** Added isolated synthetic Section 17.2B fixtures (`tests/golden/slice3-fixtures.test.ts`), expanded integration/API contract checks, and Playwright + Axe WCAG 2.1 AA sweeps across all Slice 3 routes and multi-system 3D toggles.

## [0.4.0-slice2] - 2026-11-28 (Master Upgrade Slice 2)

### Added
- **Section 23.1 Lineage Explorer (`/lineage`, `/api/v1/lineage`, `/api/v1/exports/lineage`):** Added `LineageRelationship` seed (`data/seed/lineage.jsonl`, `13` directed edges) and interactive SVG + chronology + accessible table explorer enforcing Section 17.2A non-inference checks (`assertNoTransitiveLineageInference`) and separating verified edges (`12`) from disputed comparisons (`lin_kub_akash_disputed_layout`) behind an explicit toggle.
- **Section 23.2 Defence Industry Graph (`/industry`, `/organisations/[slug]`, `/api/v1/industry`, `/api/v1/organisations/[slug]`, `/api/v1/exports/industry`):** Added `OrganisationRelationship` schema (`data/seed/organisation_relationships.jsonl`, `12` links across `13` organisations), separating exploratory MoUs (`mou_proposed_only`: Oct 2009 BDL-Tetraedr talks) and Tier-2/3 subsystem suppliers from prime integrators.
- **Section 23.3 Procurement Swimlanes (`/procurement`, `/api/v1/procurement`):** Projected canonical `timeline_events.jsonl` across 5 lifecycle swimlanes with explicit status tags (`planned`, `approved`, `contracted`, `occurred`, `delayed`, `cancelled`, `disputed`), qualified quantities, nominal rupee scope caveats, conflict notices, and interactive `Event Definitions` drawer without summing stages.
- **`BATCH-03` Verified Systems (`8 / 22` Total):** Verified and published `Trishul` (`sys_trishul`, `cancelled_closed` IGMDP Technology Demonstrator backed by PIB `relid=28044`, `35689`, `45524` and `CNF-TRISHUL-01`) and `9K33 Osa / OSA-AK / OSA-AK-M` (`sys_9k33_osa` backed by PIB `relid=53377`, `PRID=1513066`, `1555285`, `2128746` and `CNF-OSA-01`), plus `CNF-LINEAGE-01`, `EVAL-19..20`, and isolated Section 17.2B golden fixtures (`tests/golden/slice2-fixtures.test.ts`).

### Fixed
- **`ISS-007` Complete JSX Data Extraction:** Migrated all per-system `System2DSchematic.tsx` profile zone descriptions and dimensions into canonical `data/seed/systems.json` (`schematic_profile`) with validator enforcement.
- **FTS5 Multi-System Query Ranking & Contrast Stability:** Removed legacy `"akash"`/`"baseline"` stopwords in `SqliteAtlasRepository.searchApprovedClaims`, added system-name match weighting, and removed tab-button CSS color transitions that caused transient mid-fade Axe contrast errors.

## [0.3.0-slice1] - 2026-11-28 (Master Upgrade Slice 1)

### Added
- **Documentary Launch Video & Rights-Aware Media Gallery (`Section 5` & `Section 23.5`):** Added canonical `MediaAsset` and `MediaClaimLink` schemas (`media.jsonl`, `media_claim_links.jsonl`), SQLite & Postgres staging tables, `validate_seed_and_export.mjs` anti-inflation & timecode validation (`MEDIA_REGISTER.csv`), `GET /api/v1/media`, `/api/v1/exports/media`, `DocumentaryMediaGallery` (zero pre-click external iframes, privacy-enhanced `youtube-nocookie.com` click-to-load embeds, `"what it shows"` / `"what it does not prove"` boundaries, fallback link-only/tombstone cards, honest empty-footage state), and bidirectional `Related Documentary Media` citations inside `CitationDrawer`.
- **Independently Verified `VL-SRSAM` Naval Dossier (`sys_vlsrsam`):** Verified and published `VL-SRSAM` (`6 / 22` systems) backed by `5` primary Tier-1 GoI PIB releases (`PRID=1700039`, `1836721`, `2054307`, `2054488`, `2115509`), official Ministry of Defence (`@DefenceMinIndia`) launch video (`qLJ9uD3umWk`), official PIB trial photographs, `vertical_launch_naval` 2D schematic, strict `Not publicly verified` numerical bounds, and `EVAL-17..18` assistant tests.

### Fixed
- **`ISS-001` Mobile `/catalogue` Accessibility:** Added focusable region container (`tabIndex={0}`, `role="region"`) eliminating `scrollable-region-focusable` on mobile and expanded Playwright `AxeBuilder` checks across all public routes.
- **`ISS-002` Sea Cat Schematic Pin Alignment:** Parameterized per-silhouette SVG pin coordinates in `System2DSchematic.tsx` placing Pin `(4)` cleanly inside Sea Cat's rear fin (`cx <= 650`).
- **`ISS-003`, `ISS-004`, `ISS-006`, `ISS-008` UX, Error Boundary & Doc Sync:** Added `ViewerErrorBoundary` + `webglcontextlost` 2D recovery + structured wireframe skeleton to `AkashViewerShell.tsx`; updated `SiteHeader`, `SiteFooter`, and `HomePage` away from Akash-only links; shortened mobile `/catalogue` placeholder; added bespoke `/systems/[slug]/not-found.tsx`; synced `openapi.yaml`, `README.md`, `TEST_STRATEGY.md`, `DEPLOYMENT_RUNBOOK.md`, `AI_EVALUATION.md`; replaced hardcoded Windows Playwright screenshot path with `testInfo.outputPath(...)`.
- **`ISS-007` (Partial):** Extracted known/unknown system highlights and evidence gaps out of JSX conditionals (`SystemDossierClient.tsx`) into canonical `systems.json` seed records.

### Audited
- **Phase 0 Baseline Reconnaissance & Gate 0 Artefacts (`03fccad`):** Completed full unmodified baseline gates, `13` desktop / `11` mobile route inspections, and published `docs/audits/BASELINE_AUDIT.md`, `docs/audits/ROUTE_AND_COMPONENT_INVENTORY.csv`, `docs/audits/KNOWN_ISSUES.md`, and `docs/operations/UPGRADE_PLAN.md`.

## [0.2.0] - 2026-11-28

### Added
- **Vercel Public Production Deployment (`bharat-air-defence-atlas`):** Enabled public anonymous production access while preserving preview deployment authentication (`ssoProtection.deploymentType = "preview"`).
- **Release 2 (`BATCH-02`) Early Cold War SAMs:** Verified and published dossiers, variants, subsystems, organisations, atomic claims, and timeline events for `S-75 Dvina / SA-2 Guideline`, `S-125 Pechora / SA-3 Goa`, `Sea Cat (GWS-22)`, and `M-1 Volna / SA-N-1 Goa` (growing corpus to `5 / 22` systems, `10` variants, `35` canonical sources, `46` approved claims, and `34` timeline events).
- **Conflict Register Expansion:** Logged `CNF-S75-01`, `CNF-PECHORA-01`, `CNF-SEACAT-01`, and `CNF-VOLNA-01` across domain invariants, markdown conflict logs, and UI dossier views.
- **Per-System 2D Visualization & Multi-System UI:** Added parametric `System2DSchematic` component, generalised `SystemDossierClient`, expanded Timeline/Sources/Catalogue service filtering (`Indian Navy`), and added `EVAL-13..16` Batch 2 RAG checks.
- **Release 3 Staging Integrations:** Implemented fail-closed `GeminiProviderAdapter` and `AnthropicProviderAdapter` (`cloud-providers.ts`) behind `ModelProviderPort`, plus PostgreSQL 16 + `pgvector` staging schema (`001_initial_pgvector_schema.sql`) and connection descriptor (`postgres-repository.ts`) verified by mocked-fetch unit tests.

## [0.1.0-alpha] - 2026-11-28

### Added
- Initialized Git repository and remote GitHub mirror (`blazingarrows1525/bharat-air-defence-atlas`).
- Completed Phase 0 workspace and environment audit (`REPO_AUDIT.md`) and live registry compatibility check (`TOOLING_EVALUATION.md`, pinning TypeScript `5.9.3` over `7.0.2` for ESLint compatibility).
- Authored project charter, multi-axis SAM taxonomy, six-tier evidence methodology, 22-candidate discovery register (`SYSTEM_CANDIDATES.md`), taxonomic exclusions (`EXCLUSIONS.md`), and source conflict register (`CONFLICTS_AND_GAPS.md`).
- Verified and published initial anchor dossier (`SYS-AKASH.md`) backed by 16 resolved canonical sources, 20 atomic claims, and 16 timeline events (`data/seed/` + generated CSV registers).
- Audited 15 live web references (`DESIGN_RESEARCH.md`), locked the **Graphite Aerospace Atlas** visual system (`DESIGN_SYSTEM.md`), and registered procedural CC BY 4.0 3D/2D educational assets (`3D_ASSET_REGISTER.csv`).
- Completed architecture options, 4 ADRs, 26-entity data dictionary, OpenAPI 3.1 contract, STRIDE threat model, privacy/copyright policies, RAG design/eval specs, QA strategy, risk register, and deployment/rollback runbooks.
- Implemented and verified the Release 1 end-to-end vertical slice in `apps/web/` (Next.js 16 + React 19 + Tailwind v4 + `node:sqlite` + FTS5 + Zod OpenAPI validation): Home showcase, Candidate Catalogue, `Akash` dossier with strict variant isolation, interactive `CitationDrawer`, procedural CC BY 4.0 2D SVG exterior profile + on-demand React Three Fiber 3D viewer, interactive timeline, primary source ledger, fail-closed `ExtractiveCitationAdapter` research assistant, public correction intake queue, and `/api/v1/*` JSON/CSV export routes.
- Added automated Vitest unit, integration, API, and 12-case RAG evaluation tests (`25 / 25` passing), Playwright Desktop/Mobile E2E + `@axe-core/playwright` WCAG 2.1 AA checks (`2 / 2` passing, 0 violations), GitHub Actions CI workflow (`.github/workflows/ci.yml`), and `docs/qa/RELEASE_1_SLICE_REPORT.md`.
