# Changelog

All notable changes to **Bharat Air Defence Atlas** are documented in this file following semantic versioning and human-impact grouping.

## [Unreleased] - 2026-11-28 (Master Upgrade Phase 0)

### Audited & Documented
- **Phase 0 Baseline Reconnaissance & Gate 0 Artefacts (`a732e48`):** Re-verified all unmodified baseline quality gates (`node scripts/validate_seed_and_export.mjs` exit `0`, `35/35` Vitest tests, `2/2` Playwright Chromium E2E runs, `0` high/critical audit issues), completed multi-viewport (`1440x900`, `360x800`, `200%` zoom) Playwright + `@axe-core/playwright` route audit across `13` desktop / `11` mobile URLs, and published `docs/audits/BASELINE_AUDIT.md`, `docs/audits/ROUTE_AND_COMPONENT_INVENTORY.csv`, `docs/audits/KNOWN_ISSUES.md` (`ISS-001`..`ISS-012`), and `docs/operations/UPGRADE_PLAN.md`.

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
