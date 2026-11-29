# Test and Quality Assurance Strategy (`TEST_STRATEGY.md`)

- **Owner:** QA / Test Automation Lead
- **Version:** 1.2.0
- **Status:** Verified Baseline (`v1.1.0`)
- **Last Updated:** 2026-11-29
- **Dependencies:** [PROJECT_CHARTER.md](../PROJECT_CHARTER.md), [DATA_DICTIONARY.md](../DATA_DICTIONARY.md), [THREAT_MODEL.md](../security/THREAT_MODEL.md)

---

## 1. Test Pyramid & Resource Layers

| Layer | Runner / Tool | Scope Verified | Target Execution Time |
|---|---|---|---|
| **Data & Provenance Integrity** | `node scripts/validate_seed_and_export.mjs` | Zero unresolved URLs, zero approved claims without evidence/locator, zero `unknown -> 0` coercion, schematic profile completeness (`ISS-007`), `atlas_scope` parity (`global_comparator` `lead_services: []`), `25` verified dossiers (`22 / 22` India + `3` Comparators; `17` auto-synced `SYS-*.md` files), `conflicts.jsonl`, `countries.json`, `research_gaps.jsonl`, `glossary.json`, `museum_trails.json`, & `releases.jsonl` integrity plus live `check_source_links.mjs` link audit (`100` live checks: `99` OK + `1` redirect, `0` broken `404/410`, `0` errors) | `< 1s` |
| **Unit, Golden & Domain Logic** | `vitest` (`domain.test.ts` + `golden/slice{2..9}-fixtures.test.ts`) | Search normalization, variant spec formatting, non-inference lineage checks, MoU vs production guards, rubric `not_applicable` comparator/closed-TD separation, `CoverageUniverse` heatmap (`unknown !== 0`), conservative link-audit triage, SHA-256 JSONL determinism, EN/HI glossary `machine_draft` fallback, Python `pypdf` quarantine spoof rejection, HMAC RBAC fail-closed gate, Postgres mock parity (`atlas_scope`, `archive_contributions`) + SQL schema/seed 1:1 column parity & OpenAPI path structure check (`slice9-fixtures.test.ts`), Slice 6 ML model-card + PII correction-sanitization, Slice 7 `manpads_tube` SVG pin bounds + media rights + `/compare` variant isolation, and Slice 8 `global_comparator` rubric + mandatory `consentConfirmed: true` PII quarantine fixtures | `< 4s` |
| **Repository & API Integration / Contract** | `vitest` (real `node:sqlite` DB seeded from `data/seed/`) | SQLite FTS5 seeding across `25` verified systems (`22` India focus + `3` global comparators), `/api/v1/systems?scope=*`, `/systems/[slug]`, `/compare`, `/countries`, `/countries/[slug]`, `/research-gaps`, `/datasets`, `/datasets/[releaseId]`, `/glossary`, `/glossary/[termId]`, `/museum/trails`, `/museum/trails/[trailId]`, `/contributions`, `/editorial/*` (RBAC/CSRF/quarantine/contributions), `/research-lab`, `/conflicts`, `/conflicts/[conflictId]`, `/evidence/coverage`, `/media`, `/lineage`, `/industry`, `/organisations/[slug]`, `/procurement`, `/sources`, `/timeline`, `/assistant/query`, `/corrections`, `/exports/*` (`json \| csv \| jsonl`) | `< 7s` |
| **RAG Benchmark Suite** | `vitest` (`EVAL-01`..`EVAL-32` + `cloud-providers.test.ts`) | Citation precision, abstention (undisclosed `9M33M / Osa-M` round dimensions/weights, `S-400` squadron totals, `Project Kusha`, `VL-Shtil`, `Igla`, `Patriot`/`HQ-9` undisclosed specs), verified `Barak-8 MR-SAM` `70 km`, `VL-Shtil` Rs 2,182 cr contract, Army Make-II ARHMD PSO for IGLA (`556` kits), Batch 08–09 `2K12E Kvadrat`, `Strela-10` Pokhran & `4K33 Osa-M` *Durg*/*Godavari* history, rejection of false Indian `Patriot`/`HQ-9` service claims, explicit `Akashteer`/`IADWS`/`IACCS` C2 network disambiguation, conflict preservation, prompt injection & operational refusal, and `THR-02` quarantined PDF / oral-history non-leakage | `< 2s` |
| **E2E & Responsive Browser + A11y** | `@playwright/test` + `@axe-core/playwright` (real Chromium) | Full-route journeys (`/`, `/catalogue`, `/technology`, `/operational-history`, `/contribute`, `/media`, `/compare`, `/countries`, `/countries/india`, `/countries/united-states`, `/research-gaps`, `/datasets`, `/datasets/rel_2026_11_v8_slice8`, `/glossary`, `/glossary/gls_hypergolic`, `/museum` + Classroom Source Exercises, `/museum/trails`, `/editorial`, `/research-lab`, `/lineage`, `/industry`, `/organisations/bdl`, `/procurement`, `/conflicts`, `/conflicts/CNF-AKASH-01`, `/evidence/coverage`, `/systems/*` incl. Batch 08–09 `osa-m` & Global Comparators, `/timeline`, `/sources`, `/methodology`, `/assistant`), desktop `1440px` & mobile `360px` WCAG 2.1 AA sweeps | `< 180s` |
| **Static Hygiene** | `tsc --noEmit`, `eslint` | Zero type errors, zero lint errors, JSX-a11y rules enforced | `< 10s` |

## 2. Mandatory User Journeys Covered in Release 1 Slice

- Visitor understands independent non-government identity (`/`).
- Visitor searches/filters systems and sees verified vs unverified candidate transparency (`/catalogue`).
- Reader inspects Akash variants separately without mixed specs, opens a claim citation drawer to inspect exact source locator & excerpt (`/systems/akash`).
- Reader switches between interactive 3D exterior model and static 2D fallback / reduced motion mode (`/systems/akash`).
- Reader explores chronological timeline with exact date-precision badges (`/timeline`).
- Reader asks supported and unsupported/prohibited questions in the Research Assistant (`/assistant`).
- Reader submits a non-publishing correction queued for editorial review (`/systems/akash` / `/methodology`).
- Mobile viewport (`360px` width) renders cleanly with zero horizontal overflow and zero `axe-core` critical/serious errors.
