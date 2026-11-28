# Project Status (`PROJECT_STATUS.md`)

- **Owner:** Product Director / Integrator
- **Version:** 1.0.0
- **Status:** Release 1 Vertical Slice Complete & Verified (Steps 1-8 Done)
- **Last Updated:** 2026-11-28
- **Dependencies:** [PROJECT_CHARTER.md](./docs/PROJECT_CHARTER.md), [RESEARCH_PLAN.md](./docs/RESEARCH_PLAN.md), [RELEASE_1_SLICE_REPORT.md](./docs/qa/RELEASE_1_SLICE_REPORT.md)

---

## 1. Current Phase & Gate Status

- **Completed Gates:**
  - Step 1 (Workspace & Repo Reconnaissance): **Passed** (`REPO_AUDIT.md`)
  - Step 2 (Current Tooling Compatibility Research): **Passed** (`TOOLING_EVALUATION.md`)
  - Step 3 (Model Selection & Adapter Plan): **Passed** (`MODEL_EVALUATION.md`)
  - Step 4 (Research & Evidence Foundation + `sys_akash` Anchor): **Passed** (`validate_seed_and_export.mjs` passed: 16 sources, 20 claims, 16 timeline events, 1 verified system, 4 variants)
  - Step 5 (Design Reference Audit & Design System): **Passed** (`DESIGN_RESEARCH.md`, `DESIGN_SYSTEM.md`, `3D_ASSET_REGISTER.csv`)
  - Step 6 (Architecture, ADRs, Data Dictionary, OpenAPI, Security & Runbooks): **Passed**
  - Step 7 (End-to-End Thin Vertical Slice in `apps/web/`): **Passed** (`tsc --noEmit`, `eslint .`, `vitest run` 25/25, `next build`, `playwright test` 2/2 desktop + mobile with `axe-core` WCAG 2.1 AA = 0 violations, `pnpm audit --audit-level=high` = 0 high/critical)
  - Step 8 (QA Report, Final Sync, CI & GitHub Release Tagging): **Passed** (`docs/qa/RELEASE_1_SLICE_REPORT.md`, `docs/ai/AI_EVALUATION.md`)
- **Active Step:** Ready for **Release 2 Planning (`BATCH-02` Primary Research)**
- **Deferred Release Phases (Explicitly Not Claimed Complete):**
  - Release 2: Full historical catalogue (`BATCH-02`..`BATCH-05` verified dossiers beyond `Akash`) and interactive industry relationship graph across all 22 families.
  - Release 3: Authenticated RBAC editorial console, quarantined file upload pipeline (`pypdf`/malware scan), PostgreSQL + `pgvector` staging migration, and cloud LLM adapter benchmarks (`GEMINI_API_KEY` / `ANTHROPIC_API_KEY`).

## 2. Research Coverage & Denominator Transparency

- **Candidate Families Inventoried:** `22` SAM candidate families + `1` contextual architecture programme (`SYSTEM_CANDIDATES.md`).
- **Fully Verified & Approved for Public Display:** `1 / 22` (`sys_akash`: 4 distinct variants, 16 verified sources, 20 atomic claims, 16 timeline events).
- **Held as `unverified_candidate`:** `21 / 22` candidate families (no guessed specs seeded).

## 3. Open Blockers & Environment Constraints

- Local Docker daemon is stopped (`dockerDesktopLinuxEngine` unreachable); Release 1 uses Node 25 built-in `node:sqlite` + FTS5 behind `AtlasRepository` interfaces.
- Local Ollama daemon failed initialization and no external cloud LLM API keys exist in env; Release 1 assistant runs the deterministic fail-closed `ExtractiveCitationAdapter`.

## 4. Next Three Highest-Value Actions

1. **Execute `BATCH-02` Primary Research (Early Cold War SAMs):** Complete source-verified dossiers, atomic claims, and timeline events for `S-75 Dvina / SA-2`, `S-125 Pechora`, `Sea Cat`, and `M-1 Volna / SA-N-1`.
2. **Execute `BATCH-03` & `BATCH-04` Research (`Trishul`, `SPYDER`, `Barak-8`, `QRSAM`):** Expand the verified system matrix across IGMDP legacy prototypes and joint/modern tactical SAM families with explicit conflict reconciliation.
3. **Provision PostgreSQL + `pgvector` Staging & Editorial RBAC Auth (Release 3):** Stand up Docker/managed PostgreSQL, authenticated editorial review workflows, `pypdf` upload quarantine, and comparative cloud LLM adapter benchmarks.
