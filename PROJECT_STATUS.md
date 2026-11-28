# Project Status (`PROJECT_STATUS.md`)

- **Owner:** Product Director / Integrator
- **Version:** 1.0.0
- **Status:** Active (Transitioning Step 6 Gate -> Step 7 Vertical Slice)
- **Last Updated:** 2026-11-28
- **Dependencies:** [PROJECT_CHARTER.md](./docs/PROJECT_CHARTER.md), [RESEARCH_PLAN.md](./docs/RESEARCH_PLAN.md)

---

## 1. Current Phase & Gate Status

- **Completed Gates:**
  - Step 1 (Workspace & Repo Reconnaissance): **Passed** (`REPO_AUDIT.md`)
  - Step 2 (Current Tooling Compatibility Research): **Passed** (`TOOLING_EVALUATION.md`)
  - Step 3 (Model Selection & Adapter Plan): **Passed** (`MODEL_EVALUATION.md`)
  - Step 4 (Research & Evidence Foundation + `sys_akash` Anchor): **Passed** (`validate_seed_and_export.mjs` passed cleanly: 16 sources, 20 claims, 16 timeline events)
  - Step 5 (Design Reference Audit & Design System): **Passed** (`DESIGN_RESEARCH.md`, `DESIGN_SYSTEM.md`, `3D_ASSET_REGISTER.csv`)
  - Step 6 (Architecture, ADRs, Data Dictionary, OpenAPI, Security & Runbooks): **Passed**
- **Active Step:** Step 7 — Implement Thin Vertical Slice (`source record -> atomic claim -> approved data -> API -> system detail UI -> citation click-through -> automated tests`)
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

1. **Implement & Verify Step 7 Thin Vertical Slice (`apps/web`):** Build clean domain/repository/API/UI slice for `Akash`, interactive citation drawer, lazy 3D/2D viewer, fail-closed assistant, and correction queue, passing `tsc`, `eslint`, `vitest`, `build`, `playwright`, and `axe-core` AA checks.
2. **Execute `BATCH-02` & `BATCH-04` Primary Research:** Complete verified dossiers for early Cold War IAF/Navy SAMs (`S-75`, `S-125 Pechora`, `Sea Cat`, `M-1 Volna`) and `Trishul` / `SPYDER` / `QRSAM`.
3. **Provision PostgreSQL + Editorial RBAC Auth in Staging (Release 3):** Stand up Docker/managed PostgreSQL with `pgvector`, authenticated editorial review flows, and `pypdf` upload quarantine.
