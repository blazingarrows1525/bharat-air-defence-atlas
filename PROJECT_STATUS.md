# Project Status (`PROJECT_STATUS.md`)

- **Owner:** Product Director / Integrator
- **Version:** 0.5.0-slice3
- **Status:** Release 3 Slice 3 Delivered (`SourceConflict` Explorer, Rubric `2026.11.v1` Coverage Dashboard, Multi-System 3D Exterior & Provenance `ISS-003` Resolved)
- **Last Updated:** 2026-11-28
- **Dependencies:** [PROJECT_CHARTER.md](./docs/PROJECT_CHARTER.md), [RESEARCH_PLAN.md](./docs/RESEARCH_PLAN.md), [RELEASE_3_SLICE_3_REPORT.md](./docs/qa/RELEASE_3_SLICE_3_REPORT.md), [UPGRADE_PLAN.md](./docs/operations/UPGRADE_PLAN.md)

---

## 1. Current Phase & Gate Status

- **Completed Gates:**
  - Release 0 & Release 1 Anchor (`sys_akash`): **Passed & Deployed** (`4` Akash variants, `16` sources, `20` claims, `16` timeline events, interactive 2D + Three.js 3D viewer).
  - Production Deployment & Public Access: **Passed** (`https://bharat-air-defence-atlas.vercel.app`, `ssoProtection.deploymentType = "preview"`).
  - Release 2 (`BATCH-02` Early Cold War SAMs): **Passed & Deployed** (`S-75 Dvina / SA-2`, `S-125 Pechora / SA-3`, `Sea Cat`, `M-1 Volna / SA-N-1`, `8` logged conflicts).
  - Release 3 Staging Integration Wiring: **Staged & Tested** (`GeminiProviderAdapter` & `AnthropicProviderAdapter`; `001_initial_pgvector_schema.sql` & `postgres-repository.ts`).
  - Master Upgrade Phase 0 Reconnaissance & Gate 0 Audit (`03fccad`): **Passed** ([BASELINE_AUDIT.md](./docs/audits/BASELINE_AUDIT.md), [ROUTE_AND_COMPONENT_INVENTORY.csv](./docs/audits/ROUTE_AND_COMPONENT_INVENTORY.csv), [KNOWN_ISSUES.md](./docs/audits/KNOWN_ISSUES.md), [UPGRADE_PLAN.md](./docs/operations/UPGRADE_PLAN.md)).
  - **Release 3 Slice 1 (Documentary Media Gallery + `VL-SRSAM` + Gate 0 P0/P1 Remediation):** **Passed** (`39/39` Vitest, `2/2` Playwright/Axe).
  - **Release 3 Slice 2 (Canonical Lineage, Industry Graph, Procurement Swimlanes, `BATCH-03`, & `ISS-007` Remediation):** **Passed** — delivered `/lineage`, `/industry`, `/organisations/[slug]`, `/procurement`, APIs + CSV/JSON exports, seed-driven `System2DSchematic` profiles (`ISS-007` closed), verified `Trishul (TD)` & `9K33 Osa / OSA-AK` (`8 / 22` systems; `2K12 Kub` held `unverified_candidate`).
  - **Release 3 Slice 3 (Canonical `SourceConflict` Explorer, Rubric `2026.11.v1` Evidence Coverage & Generalized 8-System Exterior 3D):** **Passed** — promoted `KNOWN_CONFLICTS` into `data/seed/conflicts.jsonl` (`11` conflicts) + `source_conflicts` table + `/conflicts` + `/conflicts/[conflictId]` + `/api/v1/conflicts*`; implemented `RUBRIC_VERSION = "2026.11.v1"` (`/evidence/coverage` + `/api/v1/evidence/coverage` + `/api/v1/exports/{conflicts,coverage}`) separating completeness bands, confidence counts, Tier-1 share, freshness, and hard-stops; expanded `docs/3D_ASSET_REGISTER.csv` (`9` entries across all `8` verified SAMs) with reusable `System3DViewerShell` / `System3DScene` (`Explode Exterior` + `Model Provenance`, `ISS-003` resolved).
- **Remaining Pending User Credentials (Optional Cloud Activation):**
  - Cloud LLM synthesis: Set `ATLAS_AI_PROVIDER=gemini` + `GEMINI_API_KEY` (or `anthropic` + `ANTHROPIC_API_KEY`) in Vercel Project Environment Variables. Until set, assistant cleanly runs fail-closed `ExtractiveCitationAdapter`.
  - Managed PostgreSQL + `pgvector`: Provision a Vercel Marketplace Postgres store (e.g., Neon), execute `apps/web/src/infrastructure/postgres/001_initial_pgvector_schema.sql`, and configure `DATABASE_URL` + `ATLAS_STORAGE_BACKEND=postgres`. Until set, embedded SQLite + FTS5 serves production reads seamlessly.

## 2. Research Coverage & Denominator Transparency

- **Candidate Families Inventoried:** `22` SAM candidate families + `1` contextual architecture programme (`SYSTEM_CANDIDATES.md`).
- **Fully Verified & Approved for Public Display:** **`8 / 22`** (`sys_akash`, `sys_vlsrsam`, `sys_trishul`, `sys_9k33_osa`, `sys_s75_dvina`, `sys_s125_pechora`, `sys_sea_cat`, `sys_m1_volna` across `14` variants, `55` sources, `61` atomic claims, `48` timeline events, `7` documentary media assets, `13` lineage edges, `12` industrial relationships across `13` organisations, `11` canonical source conflicts).
- **Held as `unverified_candidate`:** `14 / 22` candidate families (`2K12 Kub` + Batches `04..05`; zero guessed specs seeded).

## 3. Open Blockers & Environment Constraints

- Local Docker daemon is stopped (`dockerDesktopLinuxEngine` unreachable); runtime uses Node 25 built-in `node:sqlite` + FTS5 while PostgreSQL 16 + `pgvector` schema (`001_initial_pgvector_schema.sql`) and SQL query adapters remain staged (`postgres-repository.ts`).
- No external LLM keys (`GEMINI_API_KEY` / `ANTHROPIC_API_KEY`) or Vercel Marketplace DB integrations are provisioned yet in Vercel project `bharat-air-defence-atlas`; runtime defaults cleanly to fail-closed `ExtractiveCitationAdapter`.

## 4. Next Three Highest-Value Actions

1. **Execute Slice 4 (`CoverageUniverse`, `ResearchGap` Heatmap, `BATCH-04..05` & Immutable `DatasetRelease`):** Deliver `/research-gaps`, global country anchors, immutable checksummed `/datasets`, and automated source link-health checks (`ISS-012`).
2. **Optional Env / DB Provisioning & Slice 5:** Provision Neon `DATABASE_URL` / `GEMINI_API_KEY`, then deliver EN/HI `/glossary`, kiosk `MuseumMode`, and quarantined editorial uploads (`ISS-011`).
3. **Execute Slice 6 (CPU/GPU ML Research Lab & Public Beta Hardening):** Deliver reproducible offline/optional-GPU ML experiment artifacts and model cards.
