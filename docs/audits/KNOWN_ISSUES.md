# Known Issues, Defects & Roadmap Gaps (`KNOWN_ISSUES.md`)

- **Audit Baseline:** Commit `a732e48` (`main`), audited `2026-11-28` · **Slice 1 Status Sync:** `2026-11-28` (`ISS-001`..`ISS-004`, `ISS-006`, `ISS-008` resolved; `ISS-005` & `ISS-007` partially delivered)
- **Classification Vocabulary:** `bug`, `usability`, `visual quality`, `accessibility`, `performance`, `research gap`, `architecture risk`, `technical debt`
- **Owner:** QA & Accessibility Lead / Integrator

---

## Active & Remediated Slice 1 Issues (`ISS-001` .. `ISS-008`)

### `ISS-001` — **[RESOLVED IN SLICE 1]** Mobile `/catalogue` horizontal scroll container fails `scrollable-region-focusable` WCAG 2.1 AA rule and E2E misses full route axe sweep
- **Category:** `accessibility` / `bug`
- **Severity:** Serious
- **Priority:** `P0`
- **Affected Location:**
  - `apps/web/src/app/catalogue/page.tsx` lines `229-230`
  - `apps/web/tests/e2e/vertical-slice.spec.ts` lines `35-136`
- **Reproducible Evidence:**
  - Running `AxeBuilder` (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`) against `/catalogue` at `360x800` reports `{ id: "scrollable-region-focusable", impact: "serious", nodes: 1 }` because `<div className="overflow-x-auto ...">` wraps `<table className="w-full min-w-[760px] ...">` without keyboard focusability (`tabIndex={0}` or accessible region landmark).
  - Existing `vertical-slice.spec.ts` only invoked `AxeBuilder` on `/`, `/systems/akash`, `/systems/sea-cat`, and `/assistant`, allowing `/catalogue` mobile violations to pass CI undetected.
- **Proposed Fix:** Add `tabIndex={0}`, `role="region"`, `aria-label="Queued discovery candidate SAM families table"`, and visible focus styling on the scroll container in `catalogue/page.tsx:229`. Expand Playwright E2E axe assertions to cover all public routes at desktop and mobile viewports.
- **Verification Test:** Playwright E2E `AxeBuilder` check across `/catalogue`, `/timeline`, `/sources`, and `/methodology` at `360x800` and `1440x900` returning `violations: []`.

### `ISS-002` — **[RESOLVED IN SLICE 1]** Sea Cat `System2DSchematic` callout pin `(4)` floats outside missile rear fin silhouette
- **Category:** `visual quality` / `bug`
- **Severity:** Medium
- **Priority:** `P1`
- **Affected Location:**
  - `apps/web/src/components/System2DSchematic.tsx` lines `279-286` (`naval_short` tail fin polygons ending at `x = 655`) vs lines `393-398` (shared pin `{ id: "fins", cx: 675, cy: 76, num: "4" }`)
- **Reproducible Evidence:**
  - Directly observed in `desktop-sea-cat.png` screenshot: callout circle `4` (`cx = 675`) sits in empty space past the right trailing edge (`x = 655`) of Sea Cat's upper stabilizer fin because the pin coordinate was chosen for the longer `two_stage_command` booster (`x = 715`).
- **Proposed Fix:** Parameterize callout pin coordinates per `silhouetteType` inside `System2DSchematic.tsx` (placing Sea Cat's pin `4` over the rear stabilizer polygon around `cx: 632, cy: 82`, and aligning guidance/midbody/propulsion pins squarely within `naval_short` body bounds).
- **Verification Test:** Playwright screenshot visual inspection of `/systems/sea-cat` plus unit assertion checking callout pin coordinates fall inside each silhouette's bounding polygon box.

### `ISS-003` — **[RESOLVED IN SLICE 3]** Generalized multi-system exterior 3D viewer, WebGL recovery, and asset provenance register
- **Resolution Note (Slice 3):** Expanded `docs/3D_ASSET_REGISTER.csv` (`9` entries covering all `8` verified SAMs) parsed cleanly via `asset-register-parser.ts`, built reusable `System3DViewerShell` & `System3DScene` with WebGL error boundary / `webglcontextlost` 2D recovery, non-sensitive exterior-only `"Explode Exterior"` separation, and `"Model Provenance"` disclosures across all verified system dossiers.
- **Resolution Note (Slice 1):** Added `ViewerErrorBoundary`, `webglcontextlost` capture listener reverting to `2D Profile`, and wireframe schematic loading box in `AkashViewerShell.tsx`.
- **Category:** `performance` / `usability`
- **Severity:** Medium
- **Priority:** `P1`
- **Affected Location:**
  - `apps/web/src/components/AkashViewerShell.tsx` lines `9-20` & `38-95`
  - `apps/web/src/components/Akash3DViewer.tsx`
  - `docs/3D_ASSET_REGISTER.csv` (`2` Akash entries only)
- **Reproducible Evidence:**
  - Clicking `Launch 3D View` on `/systems/akash` in `inspect_routes.mjs` produced `desktop-akash-3d.png` displaying centered text `"Loading interactive 3D exterior scene..."` (`canvasVisible: false` right after click) inside an undecorated `340px`/`380px` box without an error boundary for mid-session WebGL context loss (`webglcontextlost`).
  - Only `sys_akash` has a procedural 3D model (`4/5` verified systems show `System2DSchematic` 2D only).
- **Proposed Fix:** Wrap `LazyAkash3DViewer` in a React Error Boundary + `webglcontextlost` listener reverting cleanly to `2D` mode with an accessible status banner; replace plain loading text with a proportioned architectural schematic skeleton; introduce a generalized `System3DViewerShell` contract in Slice 1/Slice 3 backed by `3D_ASSET_REGISTER.csv`.
- **Verification Test:** Component unit test simulating chunk failure / WebGL context loss + Playwright E2E toggle confirming clean `2D <-> 3D` state recovery with zero console errors.

### `ISS-004` — **[RESOLVED IN SLICE 1]** Navigation, homepage copy, mobile search placeholder, and 404 route reflect Akash-only Release 1 assumptions
- **Category:** `usability`
- **Severity:** Medium
- **Priority:** `P1`
- **Affected Location:**
  - `apps/web/src/components/SiteHeader.tsx` line `12` (`{ href: "/systems/akash", label: "Akash Dossier" }`)
  - `apps/web/src/components/SiteFooter.tsx` line `27` (`Akash Dossier`)
  - `apps/web/src/app/page.tsx` lines `56-61` (`"Explore Akash Dossier"`) & `137-139` (`"Four Decades of Akash Evolution"`)
  - `apps/web/src/app/catalogue/page.tsx` line `63` (`placeholder="e.g., Akash, Pechora, S-75, Sea Cat, Volna"`)
  - `apps/web/src/app/systems/[slug]/page.tsx` lines `16-18` (calls default `notFound()`)
- **Reproducible Evidence:**
  - Observed across `desktop-home.png`, `mobile-catalogue.png` (placeholder truncates to `"...Sea Cat, "`), and `/systems/unknown-missile` returning bare Next.js `404` HTML with zero navigation link back to verified dossiers or unverified candidate list (`audit_results.json:140-151`).
- **Proposed Fix:** Update nav/hero copy to spotlight the multi-system verified archive cleanly while retaining `/systems/akash` deep links; shorten mobile-safe placeholder (`"Search name, alias, variant..."`); add dedicated `apps/web/src/app/systems/[slug]/not-found.tsx` explaining unverified candidates and linking to `/catalogue`.
- **Verification Test:** Playwright check verifying `/systems/unknown-missile` renders bespoke `404` page with link to `/catalogue`, and visual screenshot confirmation at `360x800` showing untruncated catalogue search placeholder.

### `ISS-005` — **[PARTIAL — DELIVERED FOR `Akash` & `VL-SRSAM` IN SLICE 1]** Documentary launch/test video archive, photo gallery, `MediaAsset`/`MediaClaimLink` contracts, and CSP frame allowlist
- **Slice 1 Progress:** `MediaAsset` & `MediaClaimLink` contracts, anti-inflation validator, `/api/v1/media`, `/api/v1/exports/media`, `youtube-nocookie.com` + verified PIB/Wikimedia CSP allowlist, click-to-load `DocumentaryMediaGallery`, and bidirectional `CitationDrawer` media linkage are delivered and verified across `Akash` (`4` assets) and newly verified `VL-SRSAM` (`3` assets). Systems lacking verified media render `"No verified public launch footage located"`. Expanding media archives across remaining systems continues in Slices 2–4.
- **Category:** `research gap` / `architecture risk`
- **Severity:** High
- **Priority:** `P0` (Immediate Slice 1 Focus)
- **Affected Location:**
  - `data/seed/` (zero `media` / `media_claim_links` datasets)
  - `apps/web/src/domain/types.ts` (lacks `MediaAsset` and `MediaClaimLink`)
  - `apps/web/next.config.ts` lines `24-36` (`Content-Security-Policy` omits `frame-src` and restricts `img-src` to `'self' data: blob:`)
  - `apps/web/src/components/SystemDossierClient.tsx` & `CitationDrawer.tsx`
- **Reproducible Evidence:**
  - Inspected `data/seed/` directory listing (`systems.json`, `sources.jsonl`, `claims.jsonl`, `timeline_events.jsonl`, `organisations.json`, `glossary.json`) — zero video or documentary photo assets exist despite Master Upgrade Prompt Section 5 & Section 26 prioritizing documentary launch/test media and rights-aware galleries.
- **Proposed Fix:** Execute Post-Gate-0 Slice 1: add `MediaAsset` + `MediaClaimLink` contracts, seed/CSV validation rules, click-to-load `youtube-nocookie.com` allowlisted CSP (`frame-src` / thumbnail strategy with zero pre-click external frames), `"what it shows"` / `"what it does not prove"` boundaries, fallback tombstones, and proof across `sys_akash` plus one additional independently verified system.
- **Verification Test:** Seed integrity script, media-to-claim unit/golden tests, Playwright test checking pre-click zero iframe -> post-click embed trigger -> fallback external watch link + claim drawer linkage.

### `ISS-006` — **[RESOLVED IN SLICE 1]** Post-Release-2 documentation and OpenAPI contract lag
- **Category:** `technical debt`
- **Severity:** Low-Medium
- **Priority:** `P2`
- **Affected Location:**
  - `docs/API_CONTRACTS/openapi.yaml` lines `9-12` (lacks production server URL, `/sources/{sourceId}` path, and Batch 2 counts)
  - `docs/testing/TEST_STRATEGY.md` line `18` (`EVAL-01..12` instead of `EVAL-01..16` + `cloud-providers.test.ts`)
  - `docs/operations/DEPLOYMENT_RUNBOOK.md` lines `49-51` (`20` claims / `16` sources smoke numbers)
  - `README.md` line `61` (index omits Batch 2 dossier docs)
- **Reproducible Evidence:** Direct diff inspection between live routes/tests (`GET /api/v1/sources/[sourceId]`, `35` tests in `vitest run`) and Release 1 docs.
- **Proposed Fix:** Sync OpenAPI 3.1 spec, test strategy counts, deployment smoke assertions, and `README.md` links during Slice 1 cleanup.
- **Verification Test:** CI/doc consistency check & manual diff confirmation that every documented API route matches `apps/web/src/app/api/v1/*`.

### `ISS-007` — **[RESOLVED IN SLICE 2]** Per-system known/unknown bullets and schematic zone descriptions hardcoded in JSX components
- **Slice 2 Completion:** Both `SystemDossierClient.tsx` Known/Unknown highlights (`Slice 1`) and `System2DSchematic.tsx` SVG exterior profile zones (`Slice 2`) have been completely migrated out of JSX switch branches into canonical `systems.json` (`schematic_profile`) seed fields validated by `validate_seed_and_export.mjs`.
- **Category:** `architecture risk` / `technical debt`
- **Severity:** Medium
- **Priority:** `P1`
- **Affected Location:**
  - `apps/web/src/components/SystemDossierClient.tsx` lines `24-95` (`getKnownUnknownProfile`)
  - `apps/web/src/components/System2DSchematic.tsx` lines `26-186` (`getSystemProfileMeta`)
- **Reproducible Evidence:** Inspecting both client components shows `if (id === "sys_akash") ...` switch branches holding unvalidated text summaries and schematic notes inside React UI code rather than reading canonical approved records from `data/seed/` via `AtlasRepository`.
- **Proposed Fix:** Migrate structured known/unknown scope notes and schematic zone annotations into canonical seed metadata validated by `scripts/validate_seed_and_export.mjs` so adding a new system (`BATCH-03`+) never requires editing component conditionals.
- **Verification Test:** Add `SystemDossierClient` + `System2DSchematic` unit/rendering tests using fixture payloads with zero system-ID branches in JSX.

### `ISS-008` — **[PARTIALLY RESOLVED IN SLICE 1]** CI portability issue in Playwright screenshot path & Vite CJS config warning
- **Slice 1 Progress:** Hardcoded Windows scratch path removed from `vertical-slice.spec.ts` (now uses `testInfo.outputPath(...)`). Non-blocking Vite CJS notice on `vitest.config.ts` remains cleanly queued for tooling cleanup.
- **Category:** `technical debt`
- **Severity:** Low
- **Priority:** `P2`
- **Affected Location:**
  - `apps/web/tests/e2e/vertical-slice.spec.ts` lines `5-6` (hardcoded Windows path `C:\Users\ASUS\...`)
  - `apps/web/vitest.config.ts` (emits Vite CJS deprecation notice under Node 25)
- **Reproducible Evidence:** Observed verbatim in `vertical-slice.spec.ts:5-6` and `pnpm test` stdout (`vitest run`).
- **Proposed Fix:** Store Playwright screenshots cleanly under `apps/web/test-results/` or temp dir relative to `testInfo.outputPath(...)`; configure `vitest.config.mts` ESM extension when upgrading/tidying build config.
- **Verification Test:** Clean execution on both Windows local & GitHub Actions `ubuntu-latest` with zero host-specific directory artifacts created.

---

## Roadmap & Target Scope Gaps (`ISS-009` .. `ISS-012` — Master Upgrade Sections 3, 9, 12, 16, 23)

### `ISS-009` — Remaining `14 / 22` India candidate families unverified; global country register not started (`8 / 22` verified through `BATCH-03`)
- **Category:** `research gap`
- **Severity:** High
- **Priority:** `P1` (Batches `04..05` in Slice 4)
- **Affected Location:** `docs/SYSTEM_CANDIDATES.md`, `data/seed/`
- **Reproducible Evidence:** `8 / 22` India systems verified (`Akash`, `VL-SRSAM`, `Trishul`, `9K33 Osa`, `S-75`, `S-125 Pechora`, `Sea Cat`, `M-1 Volna`; `2K12 Kub` held `unverified_candidate` per finite primary-source stop rule); zero non-India country profiles exist yet.
- **Proposed Fix:** Execute sequential, bounded primary-source research batches (`BATCH-04..05`) and define an explicit `CoverageUniverse` before adding global country modules in Slice 4.
- **Verification Test:** `validate_seed_and_export.mjs` clean pass + zero unverified specs in `CataloguePage` or API outputs.

### `ISS-010` — Remaining `4 / 9` Section 23 signature models and views queued after Slice 3 (`23.1`–`23.4`, `23.10` DELIVERED IN SLICES 2–3)
- **Category:** `architecture risk` / `research gap`
- **Severity:** High
- **Priority:** `P1`–`P2` (Slices 4–5)
- **Affected Location:** `apps/web/src/domain/types.ts`, `apps/web/src/app/`, `apps/web/src/app/api/v1/`
- **Reproducible Evidence:** Items 1–5 (`LineageRelationship` + `/lineage`, `OrganisationRelationship` + `/industry` + `/organisations/[slug]`, `ProcurementMilestoneView` + `/procurement`, Rubric-versioned `EvidenceCoverageSnapshot` + `/evidence/coverage`, and first-class `SourceConflict` + `/conflicts` + `/conflicts/[conflictId]`) are delivered and tested across Slices 2–3; remaining items queued:
  6. `ResearchGap` + `CoverageUniverse` heatmap `/research-gaps` (`23.6` — Slice 4)
  7. Immutable versioned `DatasetRelease` `/datasets` & checksum manifests (`23.8` — Slice 4)
  8. Multilingual `GlossaryTerm` `/glossary` EN + HI (`23.9` — Slice 5)
  9. Kiosk-safe `MuseumTrail` `/museum` (`23.7` — Slice 5)
- **Proposed Fix:** Implement in strict dependency order per `UPGRADE_PLAN.md`, reusing canonical `AtlasRepository` contracts and golden fixture suites (Section 17.2B).
- **Verification Test:** Dedicated Section 17.2A invariant checks + cross-feature integration E2E tests (Section 23.11) per slice.

### `ISS-011` — Postgres driver execution, cloud LLM keys, upload quarantine pipeline, and RBAC editor console incomplete
- **Category:** `architecture risk`
- **Severity:** High
- **Priority:** `P2` (Slice 5)
- **Affected Location:** `apps/web/src/infrastructure/postgres/postgres-repository.ts`, `.env.example`, missing admin/upload routes
- **Reproducible Evidence:** `postgres-repository.ts` exports `getStorageBackendStatus()` and SQL string constants (`POSTGRES_ATLAS_SQL`), not a live async `PostgresAtlasRepository` client; Vercel project holds no `DATABASE_URL` or LLM API keys; zero RBAC session/upload quarantine endpoints exist.
- **Proposed Fix:** Wire full async Postgres repository implementation + connection tests when a Neon/Postgres `DATABASE_URL` is provisioned, followed by isolated upload quarantine (`Python 3.12+` / `pypdf`) and authenticated RBAC editorial workflow.
- **Verification Test:** Postgres container/branch integration test + RBAC auth bypass negative tests (`THREAT_MODEL.md` `THR-02`, `THR-04`, `THR-07`).

### `ISS-012` — Automated source link-rot monitor (`RSK-15`) & optional Section 12 ML Research Lab unbuilt
- **Category:** `technical debt` / `research gap`
- **Severity:** Medium
- **Priority:** `P2`–`P3`
- **Affected Location:** `docs/operations/RISK_REGISTER.md` (`RSK-15`), `.github/workflows/ci.yml`, `apps/web/src/app/`
- **Reproducible Evidence:** No scheduled HTTP URL health checker (`availabilityStatus` / tombstone detector) or CPU/GPU ML module + model card exists in CI or repository.
- **Proposed Fix:** Add conservative rate-limited source & media health check script generating review-flagged availability reports cleanly in Slice 4, and add one reproducible offline/CPU-fallback ML Research Lab prototype with model card in Slice 6.
- **Verification Test:** Link-check mock HTTP status test (`200/404/410` -> review queue) + reproducible ML dataset/eval runner script.
