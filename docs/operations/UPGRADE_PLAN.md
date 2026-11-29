# Bharat Air Defence Atlas — Master Upgrade Plan (`UPGRADE_PLAN.md`)

- **Version:** 1.0.0
- **Date:** 2026-11-28
- **Target Repo State:** Branch `main`, commit `a732e48` (`Release 2 BATCH-02 + Release 3 Staging Adapters`)
- **Governance Anchor:** Master Upgrade Prompt Sections `1`, `5`, `9`, `15`, `16`, `17`, `21`, `22`, `23`, `26`
- **Owner:** Principal Product Architect / Integrator

---

## 1. Current State vs Master Target Delta

Instead of rebuilding a working Next.js 16 + TypeScript + SQLite FTS5 platform from scratch, this plan preserves all verified Release 1–2 engineering (`a732e48`) and evolves it through tightly scoped, dependency-ordered slices:

| Capability Area | Verified Live Baseline (`a732e48`) | Master Upgrade Target |
|---|---|---|
| **Published Systems** | `5 / 22` India systems (`Akash`, `S-75`, `S-125 Pechora`, `Sea Cat`, `M-1 Volna`); `10` variants | All verified India batches (`BATCH-03..05`) + bounded Global Country Profiles & `CoverageUniverse` |
| **Media & 3D** | Akash 3D + 2D fallback (`Akash3DViewer`, `Akash2DFallback`); `System2DSchematic` for Batch 2; **0 videos/photos** | Reusable documentary launch video archive + rights-aware image gallery + `MediaClaimLink` + GLB 3D pipeline |
| **Graph & Timeline Views** | Flat `TimelineClient` (`34` events) & `organisations.json` (`9` rows) | Typed `LineageRelationship`, `OrganisationRelationship`, `ProcurementMilestoneView` swimlanes |
| **Evidence & Conflicts** | Field-level claims (`46`) + static `KNOWN_CONFLICTS` (`8` keys) | Rubric-versioned `EvidenceCoverageSnapshot`, first-class `/conflicts`, `ResearchGap` heatmap, `/datasets` |
| **UX, Accessibility & i18n** | 12 desktop 200 OK routes; 1 serious mobile axe defect (`ISS-001`) | `0` axe errors on all routes, bespoke `404`, non-Akash-locked IA, EN/HI reviewed glossary, `MuseumMode` |
| **Storage, AI & ML** | Embedded SQLite FTS5; `ExtractiveCitationAdapter` + mocked `Gemini`/`Anthropic` | Live Postgres+`pgvector` parity when `DATABASE_URL` added, quarantined upload/RBAC, Slice 6 ML Research Lab |

---

## 2. Gate Exit Discipline (Section 15 & Section 22 Compliance)

Every vertical slice requires **all** of the following before merging/tagging:
1. Canonical TypeScript + SQLite (`+Postgres schema parity`) domain contracts — **zero duplicate JSX research copy**.
2. Updated deterministic validator (`scripts/validate_seed_and_export.mjs`) verifying referential integrity, locators, URL schemes, `null !== 0` specs, and rights metadata.
3. Passing unit, integration, contract, golden fixture (Section 17.2B), and Playwright + `@axe-core/playwright` E2E tests on **every** public route at `1440x900` and `360x800`.
4. Explicit stop condition on research loops: max `2` primary/corroboration search passes per system; unresolved/missing fields remain `Not publicly verified` or move to `BLOCKED` status rather than guessing.
5. Updated `CHANGELOG.md`, `PROJECT_STATUS.md`, `OpenAPI`, and `README.md`.

---

## 3. Immediate Next Vertical Slice (Slice 1 — Proposed for Post-Gate-0 Approval)

Per Master Prompt **Section 26**, immediately after Gate 0 sign-off, implement ONE cohesive end-to-end vertical slice combining **P0/P1 Gate 0 defect remediation** with the mandated first feature capability:

> **Slice 1 Goal:** *"Remediate Gate 0 a11y/UI defects (`ISS-001..004`, `ISS-006`) and deliver the reusable, evidence-grounded SAM dossier with documentary launch/test media and a rights-aware media gallery."*

### 3.1 Exact Scope of Slice 1
1. **P0/P1 Baseline Defect Fixes (`ISS-001`, `ISS-002`, `ISS-004`, `ISS-006`, `ISS-008`):**
   - Fix mobile `scrollable-region-focusable` (`ISS-001`) on `/catalogue` candidate table (`tabIndex={0}`, `role="region"`, `aria-label`).
   - Expand `tests/e2e/vertical-slice.spec.ts` `AxeBuilder` checks to **every** public route (`/`, `/catalogue`, `/systems/akash`, `/systems/s125-pechora`, `/systems/sea-cat`, `/timeline`, `/sources`, `/assistant`, `/methodology`) and remove hardcoded Windows `C:\Users\...` path (`ISS-008`).
   - Fix Sea Cat pin `(4)` SVG coordinate offset (`ISS-002`) cleanly inside `System2DSchematic.tsx`.
   - De-center single-system Akash lock-in in `SiteHeader.tsx`, `SiteFooter.tsx`, and `app/page.tsx` CTA copy; shorten `/catalogue` mobile search placeholder; add `apps/web/src/app/systems/[slug]/not-found.tsx` (`ISS-004`).
   - Wrap `AkashViewerShell` dynamic viewer in a React error boundary + `webglcontextlost` safe fallback + dimensioned loading skeleton (`ISS-003`).
   - Sync `openapi.yaml` (document `/api/v1/sources/{sourceId}` + live Vercel URL), `TEST_STRATEGY.md`, `DEPLOYMENT_RUNBOOK.md`, and `README.md` (`ISS-006`).
2. **Documentary Media & Video-to-Claim Archive (`Section 5` & `Section 23.5`):**
   - **Data Contracts & Storage:** Add `MediaAsset` (`mediaId`, `systemId`, `variantId`, `mediaType`, `evidenceRole`, `title`, `publisher`, `canonicalUrl`, `embedUrl`, `publicationDate`, `eventDate`, `whatItShows`, `whatItDoesNotProve`, `rightsStatus`, `attribution`, `sourceId`, `reviewStatus`, `lastCheckedAt`) and reviewed `MediaClaimLink` (`direct_support`, `contextual_illustration`, `shows_event_occurrence`, `contradicts`, `does_not_establish`, optional `startSeconds`/`endSeconds`) across `domain/types.ts`, `data/seed/media.jsonl`, `data/seed/media_claim_links.jsonl`, `atlas-repository.ts`, `001_initial_pgvector_schema.sql`, and `/api/v1/media`.
   - **CSP & Security Policy:** Update `apps/web/next.config.ts` strictly to allow on-demand privacy-enhanced YouTube frames (`frame-src https://www.youtube-nocookie.com`) and curated HTTPS thumbnail origins without loading third-party scripts or iframes on initial page load; preserve click-to-load gate + fallback publisher watch card + tombstones for unavailable footage.
   - **Research & Verification Targets (Strictly Bounded):**
     - **Prove first on `sys_akash`:** Verify official PIB/DRDO/Doordarshan video & imagery leads (`PRID=1995445` Akash-NG official test release + BDL/PIB official imagery/video embeddability check).
     - **Second system dossier validation:** Either prove official imagery/video metadata on an already-verified dossier (`sys_s125_pechora` ADTL/IAF archival lead) **or** complete full independent verification of `VL-SRSAM` (`PRID=2115509` + official DRDO/IN `qLJ9uD3umWk`, `26 March 2025` lead) *only if primary source claims, variants, dates, and embeddability pass 2-pass review cleanly*. Any unavailable video renders an honest metadata tombstone card or `No verified public launch footage located`.
   - **Frontend UX:** Add `<DocumentaryMediaSection />` (click-to-load featured launch clip, `"What this shows"` / `"What this does NOT establish"` boundary box, rights/attribution panel, and image gallery) to reusable `SystemDossierClient.tsx`, and surface linked media + timecodes inside `CitationDrawer.tsx`.

### 3.2 Slice 1 Exit Gate (`Gate 1`)
- `validate_seed_and_export.mjs` checks every `MediaAsset.source_id` & `MediaClaimLink.claim_id` foreign key and valid timecode ranges.
- Unit & golden fixture tests verify: `launch_test` media cannot imply combat/range performance by default; unapproved/unavailable embeds fall back to publisher card safely; click-to-load never injects iframe pre-click.
- Full `typecheck`, `lint`, `test`, `build`, `audit`, and Playwright `1440x900` + `360x800` `AxeBuilder` suite pass across all routes with visual inspection of desktop/mobile dossier media screenshots.

---

## 4. Dependency-Ordered Roadmap (`Slices 2 .. 6`)

### Slice 2 — Canonical Lineage, Defence Industry Graph, Procurement Milestones & JSX Data Extraction (Releases 2B / 23.1–23.3) — **[DELIVERED `0.4.0-slice2`]**
- **Delivered:**
  - Migrated `System2DSchematic.tsx` zone descriptions into canonical `systems.json` (`schematic_profile`), completing `ISS-007`.
  - Delivered `LineageRelationship` schema, non-inference validator, `/lineage` SVG/chronology/table explorer + `/api/v1/lineage` & export (`23.1`).
  - Delivered `OrganisationRelationship` taxonomy, `/industry` + `/organisations/[slug]` profiles enforcing MoU vs production & supplier vs integrator distinctions (`23.2`).
  - Delivered `ProcurementMilestoneView` swimlanes (`23.3`) over canonical `timeline_events.jsonl` plus verified `BATCH-03` (`9K33 Osa`, `Trishul TD`; `2K12 Kub` held `unverified_candidate` per finite-loop stop rule).

### Slice 3 — Source Conflict Explorer, Evidence Completeness Rubric & Generalized 3D Platform (`23.4`, `23.10`, Section 6) — **[DELIVERED `0.5.0-slice3`]**
- **Delivered:**
  - Promoted `KNOWN_CONFLICTS` into canonical `SourceConflict` records (`data/seed/conflicts.jsonl`, SQLite `source_conflicts`, `CONFLICT_REGISTER.csv`, `001_initial_pgvector_schema.sql`), delivering `/conflicts`, `/conflicts/[conflictId]`, `/api/v1/conflicts`, `/api/v1/conflicts/[conflictId]`, `/api/v1/exports/conflicts`, side-by-side non-averaged assertions, and auditable `disposition_history` reopen/supersede workflows (`23.10`).
  - Implemented versioned rubric `RUBRIC_VERSION = "2026.11.v1"` (`apps/web/src/domain/coverage-rubric.ts`) evaluating deduplicated approved claims/sources across 14 dimensions, surfacing separate completeness bands, confidence counts, Tier-1 source share, freshness, and explicit hard-stops on `/evidence/coverage`, `/api/v1/evidence/coverage`, `/api/v1/exports/coverage`, and system dossier summary panels (`23.4`).
  - Expanded `docs/3D_ASSET_REGISTER.csv` across all `8 / 8` verified SAMs via `asset-register-parser.ts` and built reusable `System3DViewerShell` + `System3DScene` with non-operational exterior-only `"Explode Exterior"` separation and `"Model Provenance"` disclosures (`ISS-003` resolved).

### Slice 4 — Global Atlas (`CoverageUniverse`), Research Gap Heatmap, Safe Maps, `BATCH-04..05`, Link Monitor & Public Dataset Releases (`23.6`, `23.8`, Section 8) — **[DELIVERED `0.6.0-slice4`]**
- **Delivered:**
  - Defined versioned `CoverageUniverse` (`universe_global_2026_11`, `v2026.11.v1`) and `16` `ResearchGap` reason-coded records (`data/seed/research_gaps.jsonl`, `RESEARCH_GAP_REGISTER.csv`); launched `/research-gaps` interactive `Country × Decade` & `Category × Decade` heatmaps preserving `unknown !== 0` and `/api/v1/research-gaps` (`23.6`).
  - Launched `/countries`, `/countries/[slug]` (`SafeAtlasMap`), `/api/v1/countries`, `/api/v1/countries/[slug]` across `8` anchored profiles (`India`, `Russia / USSR`, `Israel`, `United Kingdom`, `Armenia` export link, plus queued comparator countries `United States`, `France`, `China` with zero fabricated dossiers) and public non-operational Indian test/industrial hubs (`COUNTRY_PROFILES.csv`).
  - Promoted India `BATCH-04` (`QRSAM`, `VSHORADS`, `SPYDER / SAKSHAM`, `SAMAR`) & `BATCH-05` (`Barak-8`, `S-400 Triumf`, `Project Kusha`) alongside `VL-SRSAM` (`15 / 22` verified systems; `7` remaining held as `unverified_candidate`).
  - Published immutable `DatasetRelease` manifests (`data/seed/releases.jsonl`, `RELEASE_REGISTER.csv`, `/datasets`, `/datasets/[releaseId]`, `/api/v1/datasets*`, `json | csv | jsonl` across `11` datasets with live SHA-256 digests and CC BY 4.0 vs third-party rights separation) (`23.8`).
  - Delivered conservative rate-limited external URL audit CLI (`scripts/check_source_links.mjs`, `LINK_HEALTH_REPORT.json`) flagging `404/410` tombstones without auto-deleting provenance (`RSK-15`, `ISS-012`).

### Slice 5 — Multilingual Glossary, Museum Mode, Managed PostgreSQL/Cloud AI & Quarantined Editorial Workspace (`23.7`, `23.9`, Section 13.3) — **[DELIVERED `0.7.0-slice5`]**
- **Delivered:**
  - Upgraded `GlossaryTerm` to canonical multilingual schema (`/glossary`, `/glossary/[termId]`, `/api/v1/glossary*`, `/api/v1/exports/glossary`) across `14` canonical terms with English + human-reviewed Hindi pilot, Devanagari & Latin transliteration search, and strict `machine_draft` / `rejected` exclusion (`23.9`).
  - Built kiosk-safe `/museum` & `/museum/trails` curated journeys (`3` trails in `data/seed/museum_trails.json`) referencing approved IDs only, exposing live `review_health` (`verified_clean` / `needs_review_pending_correction`), `ArrowLeft`/`ArrowRight`/`Escape` shortcuts, Pause/Reset local session controls, EN/HI glossary toggle, `Low-Bandwidth / No-WebGL` fallback, zero autoplay, and kiosk isolation (`23.7`).
  - Delivered async `PostgresAtlasRepository` driver (`pg 8.23.1`, `postgres-repository.ts`, `scripts/postgres_migrate_and_seed.mjs`) with hybrid vector/lexical query helpers ready whenever `DATABASE_URL` is configured, fail-closed HMAC-SHA256 `HttpOnly` cookie RBAC workspace (`/editorial`, `/api/v1/editorial/*`) with same-origin CSRF enforcement, and isolated Python `pypdf` upload quarantine (`scripts/quarantine_extract.py`, `quarantine-worker.ts`) (`ISS-011` code/gates complete; live Neon/LLM cloud activation remains optional via env config).

### Slice 6 — ML Research Lab, Section 23.12 Differentiators & Public Beta Hardening (Releases 6–7) — **[DELIVERED `0.8.0-slice6`]**
- **Delivered:**
  - Executed reproducible PyTorch CUDA/MPS/CPU fallback pipeline (`scripts/ml_research_lab.py`, `data/seed/ml_lab_report.json`) with published [MODEL_CARD_SLICE6.md](../ai/MODEL_CARD_SLICE6.md), synthetic zero-copyright silhouette classification, 64-bit `dHash` near-duplicate detection, and advisory curator review boundaries (`12`).
  - Launched `/research-lab` & `/api/v1/research-lab` surfacing Model Card metrics, Section 12.4 non-operational taxonomy tiers with mandatory educational disclaimer, deterministic `auditTimelineAnomalies`, conservative `LINK_HEALTH_REPORT.json` status, PII-sanitized public correction log, and **"What Changed Between Releases?"** changelog diffs across `/research-lab` and `/datasets` (`23.12`).
  - Completed India `BATCH-06` (`VL-Shtil`, `Barak-1`, `2K22 Tunguska` -> `18 / 22` verified systems; `4` unverified families preserved transparently), Release 7 accessibility/security/privacy/rights hardening, and immutable `rel_2026_11_v6_slice6` snapshot (`0.8.0-slice6`).

### Slice 7 — Batch 07 Completion (`19 / 22`), Documentary Media Expansion (`/media`), Qualified `/compare` Workspace & Tooling Polish — **[DELIVERED `0.9.0-slice7`]**
- **Delivered:**
  - Promoted `Strela / Igla MANPADS` (`sys_igla_family`) backed by `7` Tier-1 GoI PIB releases plus isolated Tier-2 `Igla-S` reporting (`19 / 22` verified families, `29` variants, `79` sources, `90` claims, `72` events, `manpads_tube` procedural 2D/3D geometry); completed 2-pass audit holding `2K12 Kub`, `9K35 Strela-10`, and `Osa-M` honestly as `unverified_candidate`.
  - Expanded verified media archive to `19` curated items & claim links (adding `@DefenceMinIndia` Kusha & VSHORADS trial clips, official PIB photos, `GODL-India` QRSAM & Barak-8 imagery, `link_only` high-res Akash-NG photo, and US Navy public-domain reference tube diagram) and launched `/media` (Section 10.6 & Section 23.12 #8 provenance).
  - Launched side-by-side qualified `/compare` & `/api/v1/compare` workspace preserving variant isolation and explicit non-ranking caveats (`10.2 #9`), migrated `vitest.config.ts` -> `.mts` (`ISS-008`), and published `rel_2026_11_v7_slice7` (`0.9.0-slice7`).

### Slice 8 — Batch 08 (`21 / 22`), Global Comparators, `/technology`, `/operational-history`, Classroom Exercises & Consent-Gated `/contribute` — **[DELIVERED `1.0.0`]**
- **Delivered:**
  - Promoted `2K12 Kub / Kvadrat` (`sys_2k12_kub`) and `9K35 Strela-10` (`sys_9k35_strela10` + `CNF-STRELA10-01`) via verified Tier-3 national/specialist reports (`21 / 22` India families verified, holding `4K33 Osa-M` naval point-defence system honestly in `unverified_candidate`); activated `3` strictly isolated Global Comparative Benchmarks (`MIM-104 Patriot`, `SAMP/T & Aster 30`, `HQ-9` tagged `atlas_scope: "global_comparator"`, `lead_services: []`) without inflating India's service count.
  - Expanded open-licensed documentary photography (`28` total media records incl. `EdictGov-India` Operation Sindoor Suratgarh `Pechora`, `Public domain` `INS Godavari` F20 & `Patriot` launch, `CC0` 3M9 loader, and `CC BY-SA` hardware displays), refreshed `LINK_HEALTH_REPORT.json` (`100` live checks, `0` broken `404/410`), synced `docs/system-dossiers/SYS-*.md` across all `24` verified dossiers inside `validate_seed_and_export.mjs`, and re-ran CUDA ML benchmarks.
  - Delivered `/technology` (Guidance, Sensors/C2 distinguishing `Akashteer` & `IADWS` from missiles, Launch modes, interactive Section 12.4 SVG schematic, and Section 3.1 out-of-scope table), `/operational-history` (Section 10.5 scrollytelling over 1965–2026 milestones & conflict caveats), Classroom Source Interpretation Exercises on `/museum` (`23.12 #4`), consent-gated `/contribute` quarantine + RBAC review (`23.12 #1`), `BACKUP_AND_RECOVERY.md`, `OpenAPI 1.8.0`, and `rel_2026_11_v8_slice8` (`1.0.0`).

### Slice 9 — Batch 09 Naval Supplement (`22 / 22` India Complete) & CI Node 24 Upgrade — **[DELIVERED `1.1.0`]**
- **Delivered:**
  - Promoted `4K33 Osa-M / SA-N-4 Gecko` (`sys_osa_m`) across Project 1234E *Durg* corvettes (1976–2004) and Type 16 *Godavari*-class frigates (1983–2003 prior to Barak-1 MLU) using Bharat Rakshak, WeaponSystems.net, MoD PIB `PRID=1829097`, and PTI/NIE `2015-12-21` with logged conflict `CNF-OSAM-01` (`22 / 22` India verified + `3` isolated Global Comparators = `25` dossiers, `107` sources, `107` claims, `82` events, `29` media assets, `23` lineage edges, `25` org relationships, `15` conflicts).
  - Upgraded `.github/workflows/ci.yml` actions to native Node 24 releases (`checkout@v7`, `setup-node@v7`, `setup-python@v7`, `pnpm/action-setup@v6`) and published dataset release `rel_2026_11_v9_slice9` (`1.1.0`, `schema_version 1.9.0`).

---

## 5. Sub-Agent Ownership Boundaries & Finite Loop Controls

- **Research Leads & Evidence Auditors:** Own `data/seed/*`, `docs/SYSTEM_CANDIDATES.md`, `CONFLICTS_AND_GAPS.md`, `validate_seed_and_export.mjs`. Stop rule: max `2` primary/secondary verification loops per candidate per batch; missing facts record `Not publicly verified`.
- **Media Curator & 3D Technical Artist:** Own `media.jsonl`, `media_claim_links.jsonl`, `3D_ASSET_REGISTER.csv`, Three.js/SVG shells. Stop rule: never invent attribution or internal cross-sections; dead URLs generate metadata tombstones.
- **Backend/Data, Frontend & AI/Security Leads:** Own `apps/web/src/*` cleanly split by layer (`domain` -> `application` -> `infrastructure` -> `app/components`). Max `3` build/test debug iterations per slice before flagging a design blocker.
- **QA & Release Integrator:** Owns Vitest/Playwright/Axe suites, Gate checklists, `CHANGELOG.md`, `PROJECT_STATUS.md`, and commits to `origin/main`.
