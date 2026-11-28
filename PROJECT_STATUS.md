# Project Status (`PROJECT_STATUS.md`)

- **Owner:** Product Director / Integrator
- **Version:** 0.7.0-slice5
- **Status:** Release 3 Slice 5 Delivered (EN/HI Multilingual `/glossary`, Kiosk-Safe `/museum` & `/museum/trails`, Fail-Closed RBAC `/editorial` & Python `pypdf` Upload Quarantine, Async `PostgresAtlasRepository` Driver Parity)
- **Last Updated:** 2026-11-29
- **Dependencies:** [PROJECT_CHARTER.md](./docs/PROJECT_CHARTER.md), [RESEARCH_PLAN.md](./docs/RESEARCH_PLAN.md), [RELEASE_3_SLICE_5_REPORT.md](./docs/qa/RELEASE_3_SLICE_5_REPORT.md), [UPGRADE_PLAN.md](./docs/operations/UPGRADE_PLAN.md)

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
  - **Release 3 Slice 3 (Canonical `SourceConflict` Explorer, Rubric `2026.11.v1` Evidence Coverage & Generalized 8-System Exterior 3D):** **Passed** — promoted `KNOWN_CONFLICTS` into `data/seed/conflicts.jsonl` (`11` conflicts) + `source_conflicts` table + `/conflicts` + `/conflicts/[conflictId]` + `/api/v1/conflicts*`; implemented `RUBRIC_VERSION = "2026.11.v1"` (`/evidence/coverage` + `/api/v1/evidence/coverage` + `/api/v1/exports/{conflicts,coverage}`) and `docs/3D_ASSET_REGISTER.csv` (`ISS-003` resolved).
  - **Release 3 Slice 4 (`CoverageUniverse`, `ResearchGap` Heatmap, Global `/countries` & Safe Map, Immutable SHA-256 `/datasets` + JSONL, `BATCH-04..05`, & `ISS-012` Link Monitor):** **Passed** — locked `universe_global_2026_11` (`v2026.11.v1`), shipped `/research-gaps` (`Country × Decade` & `Category × Decade` matrices preserving `unknown !== 0`), `/countries` & `/countries/[slug]` (`SafeAtlasMap`, `8` countries incl. `USA`, `France`, `China` queued comparators showing `0` verified dossiers), `/datasets` & `/datasets/[releaseId]` (`4` releases, `33` SHA-256 checksum artifacts across `11` datasets × `json | csv | jsonl`), conservative `scripts/check_source_links.mjs` (`ISS-012` resolved), and promoted India `BATCH-04` (`QRSAM`, `VSHORADS`, `SPYDER / SAKSHAM`, `SAMAR`) & `BATCH-05` (`Barak-8`, `S-400 Triumf`, `Project Kusha`) alongside `VL-SRSAM` (`15 / 22` systems).
  - **Release 3 Slice 5 (EN/HI Multilingual Glossary, Kiosk-Safe Museum Mode, RBAC Editorial & Python `pypdf` Quarantine, Async `PostgresAtlasRepository` Parity):** **Passed** — delivered `14` canonical bilingual EN/HI `/glossary` terms excluding `machine_draft` translations (`23.9`, `ISS-010` `9/9` closed), `/museum` & `/museum/trails` (`3` curated trails over approved IDs with `review_health`, keyboard navigation, zero autoplay, EN/HI glossary toggle, `No-WebGL` fallback, and kiosk isolation, `23.7`), fail-closed HMAC-SHA256 RBAC workspace (`/editorial`, `/api/v1/editorial/*`) with same-origin CSRF enforcement and isolated Python `pypdf` upload quarantine (`scripts/quarantine_extract.py`), plus async `PostgresAtlasRepository` (`pg 8.23.1`, `postgres-repository.ts`, `scripts/postgres_migrate_and_seed.mjs`) and immutable `rel_2026_11_v5_slice5` (`5` releases, `36` SHA-256 files across `12` datasets).
- **Remaining Pending User Credentials (Optional Cloud Activation):**
  - Cloud LLM synthesis: Set `ATLAS_AI_PROVIDER=gemini` + `GEMINI_API_KEY` (or `anthropic` + `ANTHROPIC_API_KEY`) in Vercel Project Environment Variables. Until set, assistant cleanly runs fail-closed `ExtractiveCitationAdapter`.
  - Managed PostgreSQL + `pgvector`: Provision a Vercel Marketplace Postgres store (e.g., Neon), run `node scripts/postgres_migrate_and_seed.mjs`, and configure `DATABASE_URL` + `ATLAS_STORAGE_BACKEND=postgres`. Until set, embedded SQLite + FTS5 serves production reads seamlessly.
  - Live `/editorial` RBAC Login: Configure `ATLAS_SESSION_SECRET` (>=32 chars) and `ATLAS_ADMIN_CREDENTIALS` (`username:role:password`) in Vercel Project Environment Variables. When unset, editorial endpoints fail closed with `HTTP 503` without weakening public read isolation.

## 2. Research Coverage & Denominator Transparency

- **Candidate Families Inventoried:** `22` SAM candidate families + `1` contextual architecture programme (`SYSTEM_CANDIDATES.md`) plus `8` global `CoverageUniverse` country profiles (`countries.json`).
- **Fully Verified & Approved for Public Display:** **`15 / 22`** (`sys_akash`, `sys_vlsrsam`, `sys_trishul`, `sys_9k33_osa`, `sys_s75_dvina`, `sys_s125_pechora`, `sys_sea_cat`, `sys_m1_volna`, `sys_qrsam`, `sys_vshorads`, `sys_spyder`, `sys_samar`, `sys_barak_8`, `sys_s400`, `sys_kusha` across `23` variants, `64` sources, `78` atomic claims, `63` timeline events, `7` documentary media assets, `17` lineage edges, `17` industrial relationships across `15` organisations, `13` canonical source conflicts, `16` documented research gaps, `16` 3D exterior assets, `14` EN/HI glossary terms, and `3` curated museum trails).
- **Held as `unverified_candidate`:** `7 / 22` legacy/naval/MANPADS candidate families (`2K12 Kub`, `9K35 Strela-10`, `Strela/Igla`, `2K22 Tunguska`, `Osa-M`, `Shtil/VL-Shtil`, `Barak-1`; zero guessed specs seeded, all explicitly logged in `research_gaps.jsonl`).

## 3. Open Blockers & Environment Constraints

- Local Docker daemon is stopped (`dockerDesktopLinuxEngine` unreachable); runtime uses Node 25 built-in `node:sqlite` + FTS5 while async PostgreSQL 16 + `pgvector` driver (`PostgresAtlasRepository` + `scripts/postgres_migrate_and_seed.mjs`) activates cleanly once `DATABASE_URL` is configured (`ISS-011`).
- No external LLM keys (`GEMINI_API_KEY` / `ANTHROPIC_API_KEY`), Neon `DATABASE_URL`, or `ATLAS_ADMIN_CREDENTIALS` secrets are provisioned in Vercel project `bharat-air-defence-atlas`; runtime fails closed (`ExtractiveCitationAdapter` for AI, SQLite for DB, `503` for `/editorial/login`).

## 4. Next Three Highest-Value Actions

1. **Execute Slice 6 (CPU/GPU ML Research Lab, Remaining Candidates & Public Beta Hardening):** Deliver reproducible offline/optional-GPU ML Research Lab (`/research-lab`) with published model card (`THREAT_MODEL.md`), evaluate remaining `7 / 22` candidate SAMs, and complete final Release 7 security & accessibility audits.
2. **Optional Cloud Provisioning:** Configure Neon `DATABASE_URL` + `node scripts/postgres_migrate_and_seed.mjs`, `ATLAS_SESSION_SECRET` / `ATLAS_ADMIN_CREDENTIALS`, and `GEMINI_API_KEY` / `ANTHROPIC_API_KEY` in Vercel when activating managed staging/editorial workflows.
3. **Ongoing Scheduled Link Audits:** Run `node scripts/check_source_links.mjs --write-report` periodically to surface any upstream GoI/archive URL `404/410` tombstones for editorial review.
