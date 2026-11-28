# Project Status (`PROJECT_STATUS.md`)

- **Owner:** Product Director / Integrator
- **Version:** 0.2.0
- **Status:** Release 2 (`BATCH-02`) Live + Release 3 Staging Adapters Ready
- **Last Updated:** 2026-11-28
- **Dependencies:** [PROJECT_CHARTER.md](./docs/PROJECT_CHARTER.md), [RESEARCH_PLAN.md](./docs/RESEARCH_PLAN.md), [RELEASE_1_SLICE_REPORT.md](./docs/qa/RELEASE_1_SLICE_REPORT.md)

---

## 1. Current Phase & Gate Status

- **Completed Gates:**
  - Release 0 & Release 1 Anchor (`sys_akash`): **Passed & Deployed** (`4` Akash variants, `16` sources, `20` claims, `16` timeline events, interactive 2D + Three.js 3D viewer).
  - Production Deployment & Public Access: **Passed** (`https://bharat-air-defence-atlas.vercel.app`, `ssoProtection.deploymentType = "preview"`).
  - Release 2 (`BATCH-02` Early Cold War SAMs): **Passed & Deployed** (`S-75 Dvina / SA-2`, `S-125 Pechora / SA-3`, `Sea Cat`, `M-1 Volna / SA-N-1`, plus per-system `System2DSchematic`, multi-system timeline/source ledgers, `CNF-S75-01`, `CNF-PECHORA-01`, `CNF-SEACAT-01`, `CNF-VOLNA-01`).
  - Release 3 Staging Integration Wiring: **Staged & Tested** (`GeminiProviderAdapter` & `AnthropicProviderAdapter` behind `ModelProviderPort` with mocked-fetch tests; `001_initial_pgvector_schema.sql` & `postgres-repository.ts` backend status/queries staged behind `ATLAS_STORAGE_BACKEND`).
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

1. **Optional Env / DB Provisioning (Vercel Dashboard):** Add `ATLAS_AI_PROVIDER` + `GEMINI_API_KEY` (or `ANTHROPIC_API_KEY`) for cloud RAG synthesis, or provision a Vercel Marketplace PostgreSQL store (e.g., Neon) with `001_initial_pgvector_schema.sql` and `DATABASE_URL`.
2. **Execute `BATCH-03` & `BATCH-04` Research (`2K12 Kub`, `9K33 Osa`, `Trishul`, `SPYDER`, `QRSAM`, `VSHORADS`, `SAMAR`):** Expand the verified system matrix across mechanised tactical and modern indigenous tactical SAM families.
3. **Execute `BATCH-05` Research & Editorial RBAC Console (`Barak-8`, `S-400`, `VL-SRSAM`, `Project Kusha`):** Complete remaining modern naval/area shield families and wire authenticated editorial workflows + quarantined document ingestion over PostgreSQL.
