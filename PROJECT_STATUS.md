# Project Status (`PROJECT_STATUS.md`)

- **Owner:** Product Director / Integrator
- **Version:** 0.2.0
- **Status:** Release 2 (`BATCH-02`) Live + Release 3 Staging Adapters Ready + Master Upgrade Phase 0 Gate Passed
- **Last Updated:** 2026-11-28
- **Dependencies:** [PROJECT_CHARTER.md](./docs/PROJECT_CHARTER.md), [RESEARCH_PLAN.md](./docs/RESEARCH_PLAN.md), [RELEASE_1_SLICE_REPORT.md](./docs/qa/RELEASE_1_SLICE_REPORT.md), [UPGRADE_PLAN.md](./docs/operations/UPGRADE_PLAN.md)

---

## 1. Current Phase & Gate Status

- **Completed Gates:**
  - Release 0 & Release 1 Anchor (`sys_akash`): **Passed & Deployed** (`4` Akash variants, `16` sources, `20` claims, `16` timeline events, interactive 2D + Three.js 3D viewer).
  - Production Deployment & Public Access: **Passed** (`https://bharat-air-defence-atlas.vercel.app`, `ssoProtection.deploymentType = "preview"`).
  - Release 2 (`BATCH-02` Early Cold War SAMs): **Passed & Deployed** (`S-75 Dvina / SA-2`, `S-125 Pechora / SA-3`, `Sea Cat`, `M-1 Volna / SA-N-1`, plus per-system `System2DSchematic`, multi-system timeline/source ledgers, `CNF-S75-01`, `CNF-PECHORA-01`, `CNF-SEACAT-01`, `CNF-VOLNA-01`).
  - Release 3 Staging Integration Wiring: **Staged & Tested** (`GeminiProviderAdapter` & `AnthropicProviderAdapter` behind `ModelProviderPort` with mocked-fetch tests; `001_initial_pgvector_schema.sql` & `postgres-repository.ts` backend status/queries staged behind `ATLAS_STORAGE_BACKEND`).
  - Master Upgrade Phase 0 Reconnaissance & Gate 0 Audit (`a732e48`): **Passed** — clean unmodified baseline gates (`35/35` Vitest, `2/2` Playwright, `validate_seed_and_export.mjs` exit `0`), `13` Desktop + `11` Mobile route inspection, and published [BASELINE_AUDIT.md](./docs/audits/BASELINE_AUDIT.md), [ROUTE_AND_COMPONENT_INVENTORY.csv](./docs/audits/ROUTE_AND_COMPONENT_INVENTORY.csv), [KNOWN_ISSUES.md](./docs/audits/KNOWN_ISSUES.md), and [UPGRADE_PLAN.md](./docs/operations/UPGRADE_PLAN.md).
- **Remaining Pending User Credentials (Optional Cloud Activation):**
  - Cloud LLM synthesis: Set `ATLAS_AI_PROVIDER=gemini` + `GEMINI_API_KEY` (or `anthropic` + `ANTHROPIC_API_KEY`) in Vercel Project Environment Variables. Until set, assistant cleanly runs fail-closed `ExtractiveCitationAdapter`.
  - Managed PostgreSQL + `pgvector`: Provision a Vercel Marketplace Postgres store (e.g., Neon), execute `apps/web/src/infrastructure/postgres/001_initial_pgvector_schema.sql`, and configure `DATABASE_URL` + `ATLAS_STORAGE_BACKEND=postgres`. Until set, embedded SQLite + FTS5 serves production reads seamlessly.

## 2. Research Coverage & Denominator Transparency

- **Candidate Families Inventoried:** `22` SAM candidate families + `1` contextual architecture programme (`SYSTEM_CANDIDATES.md`).
- **Fully Verified & Approved for Public Display:** `5 / 22` (`sys_akash`, `sys_s75_dvina`, `sys_s125_pechora`, `sys_sea_cat`, `sys_m1_volna` across `10` variants, `35` sources, `46` atomic claims, `34` timeline events).
- **Held as `unverified_candidate`:** `17 / 22` candidate families (no guessed specs seeded).

## 3. Open Blockers & Environment Constraints

- Local Docker daemon is stopped (`dockerDesktopLinuxEngine` unreachable); runtime uses Node 25 built-in `node:sqlite` + FTS5 while PostgreSQL 16 + `pgvector` schema (`001_initial_pgvector_schema.sql`) and SQL query adapters are staged for managed Postgres (`DATABASE_URL`).
- No external LLM keys (`GEMINI_API_KEY` / `ANTHROPIC_API_KEY`) or Vercel Marketplace DB integrations are provisioned yet in Vercel project `bharat-air-defence-atlas`; runtime defaults cleanly to fail-closed `ExtractiveCitationAdapter`.

## 4. Next Three Highest-Value Actions

1. **Execute Master Upgrade Slice 1 (Pending Approval):** Remediate Gate 0 P0/P1 findings (`ISS-001` mobile `/catalogue` a11y fix, `ISS-002` Sea Cat pin alignment, `ISS-004` multi-system IA + `/systems/[slug]` 404, `ISS-006` OpenAPI/doc sync) and deliver the **Reusable, evidence-grounded SAM dossier with documentary launch/test media & rights-aware gallery** (proved on `Akash` + one additional verified system).
2. **Execute Slices 2–3 (`Lineage`, `Industry Graph`, `Procurement`, `Conflicts`, `Completeness` & `BATCH-03`):** Replace hardcoded JSX dossier prose (`ISS-007`), add canonical `LineageRelationship` / `OrganisationRelationship` / `ProcurementMilestoneView` / `/conflicts` / `/evidence/coverage`, and audit mechanised tactical SAMs (`2K12 Kub`, `9K33 Osa`, `Trishul`).
3. **Optional Cloud Provisioning + Later Slices (`4–6`):** Add `GEMINI_API_KEY` / `ANTHROPIC_API_KEY` or Neon `DATABASE_URL` when ready, then advance to `CoverageUniverse` global profiles, immutable `DatasetRelease`, EN/HI glossary, kiosk `MuseumMode`, and quarantined RBAC/ML Lab workflows.
