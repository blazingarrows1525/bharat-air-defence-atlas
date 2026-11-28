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
| **Data & Provenance Integrity** | `node scripts/validate_seed_and_export.mjs` | Zero unresolved URLs, zero approved claims without evidence/locator, zero `unknown -> 0` coercion, schematic profile completeness (`ISS-007`), `conflicts.jsonl` foreign keys & history (`CONFLICT_REGISTER.csv`), valid media/lineage/industry links & anti-inflation rules | `< 1s` |
| **Unit, Golden & Domain Logic** | `vitest` (`domain.test.ts` + `golden/slice2-fixtures.test.ts` + `golden/slice3-fixtures.test.ts`) | Search normalization, variant spec formatting, non-inference lineage checks, MoU vs production status guards, rubric deduplication/denominator/hard-stop & conflict workflow reopen/supersede golden fixtures (`48 / 48` tests across `7` suites) | `< 3s` |
| **Repository & API Integration / Contract** | `vitest` (real `node:sqlite` DB seeded from `data/seed/`) | SQLite FTS5 seeding, `/api/v1/systems`, `/systems/[slug]`, `/conflicts`, `/conflicts/[conflictId]`, `/evidence/coverage`, `/media`, `/lineage`, `/industry`, `/organisations/[slug]`, `/procurement`, `/sources`, `/timeline`, `/assistant/query`, `/corrections`, `/exports/*` | `< 5s` |
| **RAG Benchmark Suite** | `vitest` (`EVAL-01`..`EVAL-20` + `cloud-providers.test.ts`) | Citation precision, abstention, conflict preservation, Trishul foreclosed TD & OSA-AK inventory guards, prompt injection & operational refusal | `< 2s` |
| **E2E & Responsive Browser + A11y** | `@playwright/test` + `@axe-core/playwright` (real Chromium) | Full-route journeys (`/`, `/catalogue`, `/lineage`, `/industry`, `/organisations/bdl`, `/procurement`, `/conflicts`, `/conflicts/CNF-AKASH-01`, `/evidence/coverage`, `/systems/akash`, `/systems/vlsrsam` 3D+Explode+Provenance, `/systems/s125-pechora`, `/systems/sea-cat`, `/systems/trishul`, `/systems/9k33-osa`, `/systems/unknown-missile`, `/timeline`, `/sources`, `/methodology`, `/assistant`), desktop `1440px` & mobile `360px` WCAG 2.1 AA sweeps | `< 65s` |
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
