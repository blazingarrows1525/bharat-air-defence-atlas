# Release 3 Slice 9 Verification Report (`RELEASE_3_SLICE_9_REPORT.md`)

- **Baseline Commit Prior to Slice 9:** `ad457bd` (`Release 3 v1.0.0`)
- **Execution Date:** `2026-11-29`
- **Target Scope:** Release 3 `v1.1.0` (`rel_2026_11_v9_slice9`, `schema_version 1.9.0` — `Batch 09` Naval Archival Supplement for `4K33 Osa-M / SA-N-4 Gecko`, Completing `22 / 22` India SAM Candidate Families + Node 24 CI Workflow Upgrade)

---

## 1. Delivered Capabilities (`1.1.0` / `rel_2026_11_v9_slice9`)

1. **Batch 09 Naval Verification (`21 / 22 -> 22 / 22` India SAM Families Verified):**
   - Verified and published **`4K33 Osa-M / SA-N-4 Gecko`** (`sys_osa_m`, slug `/systems/osa-m`) across two isolated variants:
     - `var_osam_durg`: Project 1234E *Durg* (*Nanuchka II*) corvettes (*INS Vijaydurg* K71, *INS Sindhudurg* K72, *INS Hosdurg* K73; 21st Missile Vessel Squadron, Mumbai, 1976–2004).
     - `var_osam_godavari`: Type 16 *Godavari*-class guided-missile frigates (*INS Godavari* F20, *INS Ganga* F22, *INS Gomati* F21; 1983–2003 prior to *Barak-1* VLS mid-life upgrades).
   - Grounded across `6` verified sources (`src_br_durg_class`, `src_br_godavari_class`, `src_ws_osam`, `src_pib_1829097`, `src_nie_godavari_2015`, `src_wm_nanuchka_pd`), preserving undecided Indian `9M33M` round dimensions/weights strictly `null -> Not publicly verified`.
2. **Logged Source Conflict (`CNF-OSAM-01`) & Negative Constraints:**
   - Documented *Bharat Rakshak* (`SAR homing`, `15 km`, `3,048 m`, `50 kg` warhead, `20` rounds aboard) vs *WeaponSystems.net* (`RF command guidance` via *Pop Group*, `10 km`, `>3.5 km`, `40`-round Soviet magazines) transparently without averaging (`CNF-OSAM-01`).
   - Added US DoD public-domain *Nanuchka* hull photograph (`med_osam_nanuchka_pd`, explicit `what_it_does_not_prove` scope caveat), `lin_osa_to_osam` (`naval_adaptation_of`), `lin_osam_to_barak1_godavari` (`predecessor_to`), `orel_ussr_mod_osam`, `orel_mdl_navy_godavari_osam`, and `ast_osam_3d_01` (`27` 3D asset register rows / `26` procedural 3D meshes).
3. **UI, RAG Evaluation & CI Infrastructure Updates:**
   - Updated `/`, `/catalogue` empty candidate register notice (`All 22 / 22 India candidate families...`), `/technology`/footer count copy, and `extractive-provider.ts` undisclosed `9M33M` round weight/length abstention guard (`EVAL-06` & `EVAL-29`).
   - Upgraded `.github/workflows/ci.yml` actions to native Node 24 releases (`actions/checkout@v7`, `actions/setup-node@v7`, `actions/setup-python@v7`, `pnpm/action-setup@v6`).

---

## 2. Corpus & Verification Scope (`1.1.0`)

| Entity | Count |
|---|---|
| Verified India SAM Systems | **`22 / 22` (`100%` of inventoried India families)** |
| Isolated Global Comparative Benchmarks | `3` (`MIM-104 Patriot`, `SAMP/T & Aster 30`, `HQ-9`) — excluded from India denominator |
| Total Verified Atlas Dossiers | `25` (`39` isolated variants) |
| Approved Sources | `107` |
| Approved Atomic Claims | `107` |
| Timeline Milestones | `82` |
| Documentary Media Assets & Links | `29` assets / `29` reviewed links |
| Lineage Edges | `23` (`22` verified + `1` disputed edge held behind toggle) |
| Industry Links | `25` (`18` organisations) |
| Source Conflicts | `15` (`+CNF-OSAM-01`) |
| Dataset Releases | `9` (`rel_2026_11_v9_slice9`) |

---

## 3. Observed Local Verification Gates

| Check | Command | Observed Result |
|---|---|---|
| **ML Reproducibility Report** | `python scripts/ml_research_lab.py` | Exited `0` (`mode=pytorch_cuda device='cuda:0 (NVIDIA GeForce RTX 3060 Laptop GPU)'`, `acc=1.0`, `dedupe_prec=1.0`, `dedupe_rec=1.0` -> `data/seed/ml_lab_report.json`) |
| **Source Link Audit Snapshot** | `node scripts/check_source_links.mjs --write-report` | Exited `0` (`total_checked: 100`, `ok: 99`, `redirected: 1`, `broken_404_410: 0`, `rate_limited_or_blocked: 0`, `errors: 0`, `review_queue: []` -> `docs/audits/LINK_HEALTH_REPORT.json`) |
| **Seed & Export Integrity** | `node scripts/validate_seed_and_export.mjs` | Exited `0` (`107` sources, `107` claims, `82` timeline events, `25` verified systems, `39` variants, `29` media assets, `23` lineage edges, `25` industry links, `15` conflicts, `8` countries, `16` gaps, `16` glossary terms, `3` museum trails, `9` releases, `17` synced dossier markdowns incl. `SYS-OSA-M.md`) |
| **TypeScript & ESLint** | `pnpm --dir apps/web typecheck` & `pnpm --dir apps/web lint` | Exited `0` (`0` TypeScript errors, `0` ESLint errors/warnings) |
| **PostgreSQL Runtime Route Wiring & Parity Tests** | `pnpm --dir apps/web test` | `Test Files 13 passed (13)`, `Tests 84 passed (84)` in `7.55s` (`getSharedPostgresRepositoryIfConfigured`, `createAssistantRetrievalPort`, `reviewGlossaryTranslation`, `decideCorrection`, `promoteQuarantinedUpload`, `mergeResearchLabGovernance`, SQL column 1:1 check, OpenAPI path check, `/api/v1/health`, `sitemap.xml`, `robots.txt`) |
| **Production Build** | `pnpm --dir apps/web build` | Next.js `16.4.6` (Turbopack), `29/29` static pages generated in `1750ms` incl. `/robots.txt`, `/sitemap.xml`, and `/api/v1/health` |
| **Playwright E2E & Axe WCAG 2.1 AA** | `pnpm --dir apps/web test:e2e` | `6 passed (2.7m)` across `desktop-chrome` (`1440x900`) & `mobile-chrome` (`360x800`), `0` overflow, `0` Axe violations |
| **Dependency Security Audit** | `pnpm --dir apps/web audit` | Exited `0` (`No known vulnerabilities found` — patched via `fflate >=0.6.11 <0.7.0` & `baseline-browser-mapping >=2.11.0 <3.0.0` overrides in `apps/web/package.json`) |

---

## 4. Schema, OpenAPI, Runtime Postgres Bridge & Dependency Hardening (`Slice 9 Hardening`)

- **PostgreSQL Migration & Repository Parity (`scripts/postgres_migrate_and_seed.mjs` & `postgres-repository.ts`):** Aligned `source_conflicts` `INSERT` columns (`competing_claims_side_a_json`, `competing_claims_side_b_json`) with `001_initial_pgvector_schema.sql`, added `atlas_scope`, `country_of_origin`, `correction_submissions` review columns, and `subsystems` seeding; implemented `scope` filtering, `createArchiveContribution` / `listArchiveContributions` / `decideArchiveContribution`, `decideCorrection`, `promoteQuarantinedUpload`, `listAuditLogs`, and `getSharedPostgresRepositoryIfConfigured()` in `PostgresAtlasRepository`.
- **Runtime API Route Persistence Bridge:** Wired `/api/v1/contributions`, `/api/v1/corrections`, `/api/v1/editorial/contributions*`, `/api/v1/editorial/corrections*`, `/api/v1/editorial/quarantine*`, `/api/v1/research-lab`, and `/research-lab` through `getSharedPostgresRepositoryIfConfigured()` so public submissions, quarantine uploads, editorial decisions, and PII-sanitized counts persist seamlessly to managed PostgreSQL when `ATLAS_STORAGE_BACKEND=postgres` + `DATABASE_URL` are configured in Vercel.
- **OpenAPI 3.1 Contract & Owner Runbook (`docs/API_CONTRACTS/openapi.yaml` & `DEPLOYMENT_RUNBOOK.md`):** Bumped spec to `1.9.0`, relocated `/contributions`, `/editorial/contributions`, and `/editorial/contributions/{id}` under `paths:` prior to `components:`, added `/api/v1/health` (`HealthResponse`), documented `contributionSummary` on `ResearchLabResponse`, synced `DATA_DICTIONARY.md` `v1.1.0` and `RESEARCH_PLAN.md` `v1.1.0`, and added the Owner Cloud Activation Guide to `DEPLOYMENT_RUNBOOK.md`.
- **PostgreSQL Hybrid RAG & Glossary Editorial Parity + Production SEO/Health:** Routed `queryResearchAssistant` (`assistant-service.ts` + `extractive-provider.ts` `AssistantRetrievalPort`) through `PostgresAtlasRepository.searchApprovedClaimsHybrid`, added `getGlossaryTerm` & `reviewGlossaryTranslation` parity across `/api/v1/editorial/glossary/[termId]` & `/api/v1/glossary*`, added `apps/web/src/app/sitemap.ts` (`sitemap.xml`), `apps/web/src/app/robots.ts` (`robots.txt`), `metadataBase` + OpenGraph in `layout.tsx`, and non-secret runtime health telemetry (`GET /api/v1/health`).
