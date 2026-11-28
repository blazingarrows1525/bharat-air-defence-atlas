# Test and Quality Assurance Strategy (`TEST_STRATEGY.md`)

- **Owner:** QA / Test Automation Lead
- **Version:** 1.0.0
- **Status:** Accepted Baseline (Step 6 Complete)
- **Last Updated:** 2026-11-28
- **Dependencies:** [PROJECT_CHARTER.md](../PROJECT_CHARTER.md), [DATA_DICTIONARY.md](../DATA_DICTIONARY.md), [THREAT_MODEL.md](../security/THREAT_MODEL.md)

---

## 1. Test Pyramid & Resource Layers

| Layer | Runner / Tool | Scope Verified | Target Execution Time |
|---|---|---|---|
| **Data & Provenance Integrity** | `node scripts/validate_seed_and_export.mjs` | Zero unresolved URLs, zero approved claims without evidence/locator, zero `unknown -> 0` coercion, schematic profile completeness (`ISS-007`), `conflicts.jsonl`, `countries.json`, `research_gaps.jsonl`, & `releases.jsonl` integrity (`CONFLICT_REGISTER.csv`, `COUNTRY_PROFILES.csv`, `RESEARCH_GAP_REGISTER.csv`, `RELEASE_REGISTER.csv`), plus conservative `check_source_links.mjs` link audit | `< 1s` |
| **Unit, Golden & Domain Logic** | `vitest` (`domain.test.ts` + `golden/slice{2,3,4}-fixtures.test.ts`) | Search normalization, variant spec formatting, non-inference lineage checks, MoU vs production status guards, rubric deduplication/hard-stop fixtures, `CoverageUniverse` heatmap (`unknown !== 0`), conservative link-audit triage, and SHA-256 JSONL checksum determinism | `< 3s` |
| **Repository & API Integration / Contract** | `vitest` (real `node:sqlite` DB seeded from `data/seed/`) | SQLite FTS5 seeding across `15` verified systems, `/api/v1/systems`, `/systems/[slug]`, `/countries`, `/countries/[slug]`, `/research-gaps`, `/datasets`, `/datasets/[releaseId]`, `/conflicts`, `/conflicts/[conflictId]`, `/evidence/coverage`, `/media`, `/lineage`, `/industry`, `/organisations/[slug]`, `/procurement`, `/sources`, `/timeline`, `/assistant/query`, `/corrections`, `/exports/*` (`json \| csv \| jsonl`) | `< 6s` |
| **RAG Benchmark Suite** | `vitest` (`EVAL-01`..`EVAL-22` + `cloud-providers.test.ts`) | Citation precision, abstention (`VL-Shtil / 2K12 Kub`, `S-400` squadron totals, `Project Kusha` undisclosed range), verified `Barak-8 MR-SAM` `70 km`, conflict preservation, Trishul foreclosed TD & OSA-AK inventory guards, prompt injection & operational refusal (`54 / 54` Vitest total across `8` suites) | `< 2s` |
| **E2E & Responsive Browser + A11y** | `@playwright/test` + `@axe-core/playwright` (real Chromium) | Full-route journeys (`/`, `/catalogue`, `/countries`, `/countries/india`, `/countries/united-states`, `/research-gaps`, `/datasets`, `/datasets/rel_2026_11_v4_slice4`, `/lineage`, `/industry`, `/organisations/bdl`, `/procurement`, `/conflicts`, `/conflicts/CNF-AKASH-01`, `/evidence/coverage`, `/systems/{akash,vlsrsam,barak-8,project-kusha,s125-pechora,sea-cat,trishul,9k33-osa,unknown-missile}`, `/timeline`, `/sources`, `/methodology`, `/assistant`), desktop `1440px` & mobile `360px` WCAG 2.1 AA sweeps (`4 / 4` tests) | `< 80s` |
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
