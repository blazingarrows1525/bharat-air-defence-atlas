# Project Status (`PROJECT_STATUS.md`)

- **Owner:** Product Director / Integrator
- **Version:** 0.2.0
- **Status:** Release 3 Slice 1 Delivered (`VL-SRSAM` + Documentary Media & Gallery) + Gate 0 P0/P1 Fixes Applied
- **Last Updated:** 2026-11-28
- **Dependencies:** [PROJECT_CHARTER.md](./docs/PROJECT_CHARTER.md), [RESEARCH_PLAN.md](./docs/RESEARCH_PLAN.md), [RELEASE_1_SLICE_REPORT.md](./docs/qa/RELEASE_1_SLICE_REPORT.md), [UPGRADE_PLAN.md](./docs/operations/UPGRADE_PLAN.md)

---

## 1. Current Phase & Gate Status

- **Completed Gates:**
  - Release 0 & Release 1 Anchor (`sys_akash`): **Passed & Deployed** (`4` Akash variants, `16` sources, `20` claims, `16` timeline events, interactive 2D + Three.js 3D viewer).
  - Production Deployment & Public Access: **Passed** (`https://bharat-air-defence-atlas.vercel.app`, `ssoProtection.deploymentType = "preview"`).
  - Release 2 (`BATCH-02` Early Cold War SAMs): **Passed & Deployed** (`S-75 Dvina / SA-2`, `S-125 Pechora / SA-3`, `Sea Cat`, `M-1 Volna / SA-N-1`, `8` logged conflicts).
  - Release 3 Staging Integration Wiring: **Staged & Tested** (`GeminiProviderAdapter` & `AnthropicProviderAdapter`; `001_initial_pgvector_schema.sql` & `postgres-repository.ts`).
  - Master Upgrade Phase 0 Reconnaissance & Gate 0 Audit (`03fccad`): **Passed** ([BASELINE_AUDIT.md](./docs/audits/BASELINE_AUDIT.md), [ROUTE_AND_COMPONENT_INVENTORY.csv](./docs/audits/ROUTE_AND_COMPONENT_INVENTORY.csv), [KNOWN_ISSUES.md](./docs/audits/KNOWN_ISSUES.md), [UPGRADE_PLAN.md](./docs/operations/UPGRADE_PLAN.md)).
  - **Release 3 Slice 1 (Documentary Media Gallery + `VL-SRSAM` + Gate 0 P0/P1 Remediation):** **Passed** — fixed mobile `/catalogue` a11y (`ISS-001`), Sea Cat SVG fin pin (`ISS-002`), `AkashViewerShell` error/context-loss fallback (`ISS-003`), multi-system IA + bespoke `/systems/[slug]` 404 (`ISS-004`), doc sync (`ISS-006`), and CI path portability (`ISS-008`); delivered `MediaAsset` + `MediaClaimLink` + `/api/v1/media` + click-to-load `youtube-nocookie.com` embeds + bidirectional `CitationDrawer` media links on `Akash` and newly verified `VL-SRSAM` (`39/39` Vitest, `2/2` full-route Playwright/Axe).
- **Remaining Pending User Credentials (Optional Cloud Activation):**
  - Cloud LLM synthesis: Set `ATLAS_AI_PROVIDER=gemini` + `GEMINI_API_KEY` (or `anthropic` + `ANTHROPIC_API_KEY`) in Vercel Project Environment Variables. Until set, assistant cleanly runs fail-closed `ExtractiveCitationAdapter`.
  - Managed PostgreSQL + `pgvector`: Provision a Vercel Marketplace Postgres store (e.g., Neon), execute `apps/web/src/infrastructure/postgres/001_initial_pgvector_schema.sql`, and configure `DATABASE_URL` + `ATLAS_STORAGE_BACKEND=postgres`. Until set, embedded SQLite + FTS5 serves production reads seamlessly.

## 2. Research Coverage & Denominator Transparency

- **Candidate Families Inventoried:** `22` SAM candidate families + `1` contextual architecture programme (`SYSTEM_CANDIDATES.md`).
- **Fully Verified & Approved for Public Display:** **`6 / 22`** (`sys_akash`, `sys_vlsrsam`, `sys_s75_dvina`, `sys_s125_pechora`, `sys_sea_cat`, `sys_m1_volna` across `11` variants, `44` sources, `51` atomic claims, `39` timeline events, `7` documentary media assets, and `7` reviewed media-claim links).
- **Held as `unverified_candidate`:** `16 / 22` candidate families (no guessed specs seeded).

## 3. Open Blockers & Environment Constraints

- Local Docker daemon is stopped (`dockerDesktopLinuxEngine` unreachable); runtime uses Node 25 built-in `node:sqlite` + FTS5 while PostgreSQL 16 + `pgvector` schema (`001_initial_pgvector_schema.sql`) and SQL query adapters remain staged (`postgres-repository.ts`).
- No external LLM keys (`GEMINI_API_KEY` / `ANTHROPIC_API_KEY`) or Vercel Marketplace DB integrations are provisioned yet in Vercel project `bharat-air-defence-atlas`; runtime defaults cleanly to fail-closed `ExtractiveCitationAdapter`.

## 4. Next Three Highest-Value Actions

1. **Execute Master Upgrade Slice 2 (`Lineage`, `Industry Graph`, `Procurement` & `BATCH-03`):** Build canonical `LineageRelationship`, `OrganisationRelationship`, and `ProcurementMilestoneView` swimlanes (`/lineage`, `/industry`, `/organisations/[slug]`, `/procurement`), migrate `System2DSchematic` copy out of JSX (`ISS-007`), and audit `BATCH-03` (`2K12 Kub`, `9K33 Osa`, `Trishul`).
2. **Execute Slice 3 (`Conflict Explorer`, `Evidence Completeness` & Generalized 3D):** Promote `KNOWN_CONFLICTS` into `/conflicts`, obtain editorial rubric approval for `/evidence/coverage`, and extend procedural/GLB 3D viewer assets beyond Akash.
3. **Optional Env / DB Provisioning + Slices 4–6:** Add `GEMINI_API_KEY` / `ANTHROPIC_API_KEY` or Neon `DATABASE_URL`, then advance through `CoverageUniverse` global profiles & `ResearchGap` heatmap (`/research-gaps`), immutable `DatasetRelease`, EN/HI glossary, kiosk `MuseumMode`, quarantined RBAC uploads, and CPU/GPU ML Research Lab.
