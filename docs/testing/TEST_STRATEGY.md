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
| **Data & Provenance Integrity** | `node scripts/validate_seed_and_export.mjs` | Zero unresolved URLs, zero approved claims without evidence/locator, zero `unknown -> 0` coercion, schematic profile completeness (`ISS-007`), `conflicts.jsonl`, `countries.json`, `research_gaps.jsonl`, `glossary.json`, `museum_trails.json`, & `releases.jsonl` integrity (`CONFLICT_REGISTER.csv`, `COUNTRY_PROFILES.csv`, `RESEARCH_GAP_REGISTER.csv`, `GLOSSARY_REGISTER.csv`, `MUSEUM_TRAILS.csv`, `RELEASE_REGISTER.csv`), plus conservative `check_source_links.mjs` link audit | `< 1s` |
| **Unit, Golden & Domain Logic** | `vitest` (`domain.test.ts` + `golden/slice{2,3,4,5,6,7}-fixtures.test.ts`) | Search normalization, variant spec formatting, non-inference lineage checks, MoU vs production status guards, rubric deduplication/hard-stop fixtures, `CoverageUniverse` heatmap (`unknown !== 0`), conservative link-audit triage, SHA-256 JSONL determinism, EN/HI glossary `machine_draft` fallback, Python `pypdf` quarantine spoof rejection, HMAC RBAC fail-closed gate, Postgres mock parity, Slice 6 ML model-card + PII correction-sanitization fixtures, and Slice 7 `manpads_tube` SVG pin bounds + media host/rights + `/compare` variant-isolation fixtures | `< 4s` |
| **Repository & API Integration / Contract** | `vitest` (real `node:sqlite` DB seeded from `data/seed/`) | SQLite FTS5 seeding across `19` verified systems, `/api/v1/systems`, `/systems/[slug]`, `/compare`, `/countries`, `/countries/[slug]`, `/research-gaps`, `/datasets`, `/datasets/[releaseId]`, `/glossary`, `/glossary/[termId]`, `/museum/trails`, `/museum/trails/[trailId]`, `/editorial/*` (RBAC/CSRF/quarantine), `/research-lab`, `/conflicts`, `/conflicts/[conflictId]`, `/evidence/coverage`, `/media`, `/lineage`, `/industry`, `/organisations/[slug]`, `/procurement`, `/sources`, `/timeline`, `/assistant/query`, `/corrections`, `/exports/*` (`json \| csv \| jsonl`) | `< 7s` |
| **RAG Benchmark Suite** | `vitest` (`EVAL-01`..`EVAL-28` + `cloud-providers.test.ts`) | Citation precision, abstention (`2K12 Kub`, `S-400` squadron totals, `Project Kusha`, `VL-Shtil` & `Igla` undisclosed bounds/inventory), verified `Barak-8 MR-SAM` `70 km`, `VL-Shtil` Rs 2,182 cr contract & Army Make-II ARHMD PSO for IGLA (`556` kits), conflict preservation, Trishul foreclosed TD & OSA-AK inventory guards, QRSAM MFR/seeker, prompt injection & operational refusal, and `THR-02` quarantined PDF / pending correction non-leakage (`73 / 73` Vitest total across `11` suites) | `< 2s` |
| **E2E & Responsive Browser + A11y** | `@playwright/test` + `@axe-core/playwright` (real Chromium) | Full-route journeys (`/`, `/catalogue`, `/media`, `/compare`, `/countries`, `/countries/india`, `/countries/united-states`, `/research-gaps`, `/datasets`, `/datasets/rel_2026_11_v7_slice7`, `/glossary`, `/glossary/gls_hypergolic`, `/museum`, `/museum/trails`, `/editorial`, `/research-lab`, `/lineage`, `/industry`, `/organisations/bdl`, `/procurement`, `/conflicts`, `/conflicts/CNF-AKASH-01`, `/evidence/coverage`, `/systems/{akash,vlsrsam,barak-8,project-kusha,s125-pechora,sea-cat,trishul,9k33-osa,vl-shtil,barak-1,2k22-tunguska,strela-igla-manpads,unknown-missile}`, `/timeline`, `/sources`, `/methodology`, `/assistant`), desktop `1440px` & mobile `360px` WCAG 2.1 AA sweeps (`6 / 6` tests) | `< 150s` |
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
