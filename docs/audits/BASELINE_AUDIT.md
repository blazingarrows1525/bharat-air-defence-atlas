# Phase 0 Baseline Repository & Experience Audit (`BASELINE_AUDIT.md`)

- **Audit Date / Timestamp:** 2026-11-28 (UTC+05:30; clean baseline suite completed `2026-11-28T21:07:51+05:30`)
- **Repository:** `https://github.com/blazingarrows1525/bharat-air-defence-atlas`
- **Branch / Head Commit:** `main...origin/main` at `a732e48` (0 Git tags; clean working tree before baseline runs)
- **Live Production Target:** `https://bharat-air-defence-atlas.vercel.app` (`dpl_VcuAtZ6oERD5kmwAxdiqK98uwbih`, state `READY`)
- **Scope:** Phase 0 reconnaissance only (zero application code modified during audit)
- **Owner:** Principal Product Architect / Integrator

---

## 1. Executive Summary & Actual vs Expected Repo State

Before planning any upgrade work, full inspection of git history (`a732e48 -> 5c010d2 -> 3d3bfad -> cbbc164 -> 16b4b71 -> bbdb4b0 -> 1a1e578 -> 6602ca1`), documentation (`36` files under `docs/`), seed data (`6` files under `data/seed/`), and application source (`46` files under `apps/web/src/`, `6` test files under `apps/web/tests/`) establishes that **the repository has already advanced past the Release 1 Akash-only baseline referenced in Section 0 of the Master Upgrade Prompt**:

- **Live Verified Corpus (`Release 2 / BATCH-02`):** `5 / 22` candidate SAM families are verified and published (`sys_akash`, `sys_s75_dvina`, `sys_s125_pechora`, `sys_sea_cat`, `sys_m1_volna`) across `5` families, `10` variants, `10` subsystems, `3` services (`svc_iaf`, `svc_army`, `svc_navy`), `9` organisations, `10` glossary terms, `35` canonical sources, `46` approved atomic claims, `34` timeline events, and `8` documented conflicts (`KNOWN_CONFLICTS`).
- **Remaining Unverified Scope:** `17 / 22` candidate SAM families (plus contextual entry `ctx_iadws`) in [docs/SYSTEM_CANDIDATES.md](../SYSTEM_CANDIDATES.md) remain strictly gated as `unverified_candidate` with zero fabricated specs.
- **Staging Cloud & Postgres Readiness (`Release 3 Wiring`):** `GeminiProviderAdapter` and `AnthropicProviderAdapter` ([cloud-providers.ts](../../apps/web/src/infrastructure/rag/cloud-providers.ts)) and a PostgreSQL 16 + `pgvector` schema + SQL contract descriptor ([001_initial_pgvector_schema.sql](../../apps/web/src/infrastructure/postgres/001_initial_pgvector_schema.sql), [postgres-repository.ts](../../apps/web/src/infrastructure/postgres/postgres-repository.ts)) are staged and covered by mocked unit tests.
- **Unprovisioned Cloud Runtime Integrations:** No LLM API keys (`GEMINI_API_KEY`, `ANTHROPIC_API_KEY`) and no live PostgreSQL (`DATABASE_URL`) exist in local environment or live Vercel runtime; production cleanly defaults to deterministic fail-closed `ExtractiveCitationAdapter` backed by embedded `node:sqlite` + FTS5.
- **Critical Baseline Defects Identified:** While all existing CI gates exited `0`, deeper browser + Playwright `AxeBuilder` + visual inspection across all routes surfaced one serious WCAG 2.1 AA accessibility failure (`ISS-001` on `/catalogue` at `360x800`), one SVG pin alignment bug (`ISS-002` on `/systems/sea-cat`), Akash-centric navigation/CTA copy (`ISS-004`), hardcoded JSX dossier narratives (`ISS-007`), and a complete absence of documentary launch video/media assets & rights metadata (`ISS-005`).

---

## 2. Architecture & Dependency Call-Path Verification

Tracing imports and runtime execution from `apps/web/src` confirms clean adherence to Clean/Hexagonal layering (`ADR-001`..`ADR-004`):

1. **Page / RSC Data Flow:** Server Components (`page.tsx`, `catalogue/page.tsx`, `systems/[slug]/page.tsx`, `timeline/page.tsx`, `sources/page.tsx`, `methodology/page.tsx`) invoke `getAtlasService()` ([atlas-service.ts](../../apps/web/src/application/atlas-service.ts)), which reads through `AtlasRepository` implemented by `SqliteAtlasRepository` ([atlas-repository.ts](../../apps/web/src/infrastructure/sqlite/atlas-repository.ts)) using Node 25 built-in `node:sqlite` (`DatabaseSync` + FTS5) seeded deterministically from `data/seed/*.json*` and `docs/SYSTEM_CANDIDATES.md`.
2. **Public HTTP API (`/api/v1/*`):** Route handlers (`systems`, `systems/[slug]`, `sources`, `sources/[sourceId]`, `timeline`, `assistant/query`, `corrections`, `exports/[dataset]`) validate inputs using Zod schemas ([schemas.ts](../../apps/web/src/contracts/schemas.ts)), apply sliding-window rate limits (`assistantLimiter`: `30 req/60s`, `correctionLimiter`: `10 req/60s`) on `POST` endpoints via [rate-limiter.ts](../../apps/web/src/infrastructure/security/rate-limiter.ts), and enforce URL sanitization (`sanitizeExternalUrl`).
3. **Fail-Closed Research Assistant:** `queryResearchAssistant()` ([assistant-service.ts](../../apps/web/src/application/assistant-service.ts)) delegates to `runFailClosedAssistantQuery()` ([extractive-provider.ts](../../apps/web/src/infrastructure/rag/extractive-provider.ts)) -> `checkAssistantSafetyPolicy()` pre-retrieval filter -> FTS5 claim retrieval -> unverified candidate guard -> `ExtractiveCitationAdapter` (default) or `GeminiProviderAdapter` / `AnthropicProviderAdapter` -> `validateAssistantCitations()` post-generation check.
4. **3D / 2D Exterior Visualization Split:** Only `sys_akash` renders an interactive Three.js canvas (`AkashViewerShell` lazy-loading `Akash3DViewer` via `next/dynamic(..., { ssr: false })` paired with `Akash2DFallback`). All Batch 2 systems (`S-75 Dvina`, `S-125 Pechora`, `Sea Cat`, `M-1 Volna`) render procedural inline SVGs through `System2DSchematic` inside `SystemDossierClient`.

---

## 3. Clean Unmodified Baseline Gate Execution Results

All documented baseline gates were executed directly against unmodified commit `a732e48` on `Windows PowerShell` with `Node v25.2.1` and `pnpm 9.15.9` (completed `2026-11-28T21:07:51.8668569+05:30`):

| Gate / Verification Step | Exact Command | Working Dir | Exit Code | Measured Output & Timings | Notes / Warnings |
|---|---|---|---|---|---|
| Seed & CSV Consistency | `node scripts/validate_seed_and_export.mjs` | Repo root | `0` | `SEED VALIDATED: 35 sources, 46 claims, 34 timeline events, 5 verified system(s), 10 variant(s).` | Zero errors |
| Seed CSV Diff Check | `git diff --exit-code docs/SOURCE_REGISTER.csv docs/CLAIM_REGISTER.csv docs/TIMELINE_EVENTS.csv` | Repo root | `0` | Clean working tree after export check | Zero drift |
| Locked Dependency Install | `pnpm install --frozen-lockfile` | `apps/web` | `0` | Completed in `1.1s` | Lockfile valid |
| Static Type Safety | `pnpm typecheck` (`tsc --noEmit`) | `apps/web` | `0` | `0` compiler errors across `src/` & `tests/` | TS `5.9.3` |
| Static Lint | `pnpm lint` (`eslint .`) | `apps/web` | `0` | `0` errors, `0` warnings | ESLint `9.39.4` + Next `16.4.6` |
| Unit, Integration & RAG Eval | `pnpm test` (`vitest run`) | `apps/web` | `0` | `5` test files passed, `35 / 35` tests passed in `769ms` (`domain.test.ts`: 5, `repository-and-api.test.ts`: 5, `eval-suite.test.ts`: 16, `cloud-providers.test.ts`: 4, `api-routes.test.ts`: 5) | Non-blocking Vite CJS warning on `vitest.config.ts:1:1` + Node `ExperimentalWarning: SQLite`; cloud adapter tests use mocked `fetch` |
| Production Bundle Build | `pnpm build` (`next build`) | `apps/web` | `0` | Compiled in `575ms`; TS check `5.2s`; `9/9` static/SSR routes built | Next `16.4.6` |
| Playwright E2E + Axe | `pnpm test:e2e` (`playwright test`) | `apps/web` | `0` | `2 passed (15.4s)`: `desktop-chrome` (`5.6s`), `mobile-chrome` (`5.3s`) | `AxeBuilder` runs only on 4 of 12 routes |
| Dependency Security Audit | `pnpm audit --audit-level=high` | `apps/web` | `0` | `2 vulnerabilities found` (`Severity: 2 moderate`, `0` high/critical) | Advisory tolerance satisfied |

### Environment Conditions Not Run Live (Recorded Honestly)
- **Live PostgreSQL (`pgvector`) Integration:** `NOT RUN` (local Docker daemon `dockerDesktopLinuxEngine` stopped per [REPO_AUDIT.md](../../REPO_AUDIT.md); `DATABASE_URL` unset). Only schema file presence and static status inspection ran.
- **Live Cloud LLM Inference (`Gemini` / `Anthropic`):** `NOT RUN` (no `GEMINI_API_KEY` or `ANTHROPIC_API_KEY` configured). Only mocked-fetch unit tests in `tests/rag/cloud-providers.test.ts` verified fail-closed handling.
- **Python PDF Extraction / ML Environment:** `NOT RUN` (no Python services exist yet; host Python is `3.10.11`, requiring `uv` Python `3.12+` when added).

---

## 4. Multi-Route Browser, Responsive, Accessibility & Visual Audit

An automated Playwright + `@axe-core/playwright` (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`) sweep against a live production build (`next start`) inspected **`13` Desktop routes (`1440x900`)**, **`11` Mobile routes (`360x800`)**, **`200%` root font scaling**, **`Interactive 3D` -> `Static Mode` toggle**, and captured **`15` full-page PNG screenshots** for direct visual review.

### Summary of Observed Browser Metrics
- **HTTP Status & Console Hygiene:** All `12` public routes (`/`, `/catalogue`, `/catalogue?q=zzzz`, `/systems/akash`, `/systems/s75-dvina`, `/systems/s125-pechora`, `/systems/sea-cat`, `/systems/m1-volna`, `/timeline`, `/sources`, `/assistant`, `/methodology`) returned `HTTP 200` with `0` console errors and `0` failed requests on Desktop and Mobile. `/systems/unknown-missile` returned `HTTP 404` with generic Next.js `404` heading (`h1: "404"`).
- **Horizontal Overflow (`scrollWidth <= innerWidth`):** `0` horizontal overflows detected across all `13` Desktop views, all `11` Mobile (`360x800`) views, and all `13` Desktop `200%` text-zoom checks (`overflowOk: true`, `zoom200OverflowOk: true`).
- **Accessibility Violations (`@axe-core/playwright`):**
  - Desktop (`1440x900`): `0` violations across all `13` tested URLs.
  - Mobile (`360x800`): **`1` Serious WCAG 2.1 AA violation on `/catalogue`** — `scrollable-region-focusable` (`impact: "serious"`, `nodes: 1`) on the `<div className="overflow-x-auto ...">` candidate table container ([catalogue/page.tsx:229](../../apps/web/src/app/catalogue/page.tsx#L229)), which scrolls horizontally (`min-w-[760px]` inside `360px` viewport) without `tabIndex={0}` or accessible region semantics (`ISS-001`). Existing `tests/e2e/vertical-slice.spec.ts` missed this because it did not run `AxeBuilder` on `/catalogue`, `/timeline`, `/sources`, or `/methodology`.
- **Interactive Control Checks (`/` & `/systems/akash`):**
  - Header toggle transitioned cleanly `Interactive 3D -> Static Mode` (`launch3dDisabledInStatic: true`).
  - Clicking `Launch 3D View` on `/systems/akash` rendered `Loading interactive 3D exterior scene...` (`canvasVisible: false` at screenshot capture before async WebGL chunk finished mounting) — legible feedback exists, though visual box lacks skeleton geometry and explicit WebGL context-loss fallback (`ISS-003`).
- **Visual & Aesthetic Review Findings (Observed Directly in 15 Screenshots):**
  - **Strong Cohesion & Restraint:** Graphite (`#0B1016`) + Surface (`#121923`) + Amber (`#E08E36` / `#F3AE5C`) editorial typography reads cleanly as an archival publication rather than a cluttered tactical HUD. Variant isolation tabs, `Not publicly verified` cell badges, evidence status badges, and slide-over `CitationDrawer` hierarchy remain crisp across both `1440px` and `360px`.
  - **Sea Cat Schematic Alignment Bug (`desktop-sea-cat.png`):** On `/systems/sea-cat`, interactive callout circle `(4)` floats visibly to the right of the tail stabilizer fin (`System2DSchematic.tsx:397` puts `cx: 675` whereas Sea Cat's `naval_short` tail fin ends at `x = 655`, line `280`) (`ISS-002`).
  - **Mobile Input Truncation (`mobile-catalogue.png`):** On `360px` width, `/catalogue` search input placeholder (`"e.g., Akash, Pechora, S-75, Sea Cat, Volna"`) cuts off mid-text (`...Sea Cat, `) (`ISS-004`).
  - **Navigation & Hero Akash Lock-In (`desktop-home.png`, `SiteHeader.tsx`, `SiteFooter.tsx`):** Top navbar links `"Akash Dossier"` and Hero CTA `"Explore Akash Dossier"` / Section 3 `"Four Decades of Akash Evolution"` still frame the site around Akash alone despite 5 verified dossiers being live (`ISS-004`).

---

## 5. Security, Privacy & Licensing Posture

- **HTTP Security Headers (`apps/web/next.config.ts`):** `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, `poweredByHeader: false`, and strict `Content-Security-Policy` (`default-src 'self'`, `script-src 'self' 'unsafe-inline' 'unsafe-eval'`, `img-src 'self' data: blob:`, `connect-src 'self'`, `frame-ancestors 'none'`).
  - **Important Release 3 Implication:** The current CSP sets `default-src 'self'` without `frame-src`, so embedding official YouTube (`https://www.youtube-nocookie.com`) or external publisher frames/thumbnails will fail cleanly until an explicit, strictly allowlisted CSP policy is added alongside `MediaAsset` validation (`ISS-005`).
- **Input & Query Boundaries:** Parameterized `node:sqlite` queries, Zod query/body schemas, HTTP/HTTPS protocol allowlist (`sanitizeExternalUrl`), pre-retrieval tactical refusal filter (`checkAssistantSafetyPolicy`), and read-only public claims (`POST /api/v1/corrections` queues `status = 'pending'` only).
- **Secrets & Privacy:** Zero secrets in git or `.env*` files; no analytics trackers or personal data storage on public read routes.

---

## 6. Documentation & Contract Drift Discovered

Comparing actual code (`a732e48`) against existing project docs identified minor post-Release-2 doc lag (`ISS-006`):
- [docs/testing/TEST_STRATEGY.md](../testing/TEST_STRATEGY.md#L18) lists `EVAL-01..EVAL-12` (suite now covers `EVAL-01..EVAL-16` plus `cloud-providers.test.ts`).
- [docs/operations/DEPLOYMENT_RUNBOOK.md](../operations/DEPLOYMENT_RUNBOOK.md#L49-L51) pre-release smoke checklist checks Release 1 figures (`20` claims, `16` sources instead of current `46` claims, `35` sources).
- [docs/API_CONTRACTS/openapi.yaml](../API_CONTRACTS/openapi.yaml#L9-L11) declares only `http://localhost:3000/api/v1` and does not document the live `/api/v1/sources/[sourceId]` route handler or Release 2 response shape updates.
- [README.md](../../README.md#L61) Documentation Index links only `SYS-AKASH.md` explicitly, omitting the 4 Batch 2 dossiers (`SYS-S75-DVINA.md`, `SYS-S125-PECHORA.md`, `SYS-SEA-CAT.md`, `SYS-M1-VOLNA.md`) and audit artefacts.

---

## 7. Phase 0 Gate Decision

- **Gate 0 Result:** **PASSED**
- **Rationale:** Repository structure, unmodified baseline build/test/security checks, multi-viewport visual & a11y evidence, security boundaries, and doc/code deltas are completely verified and recorded in `KNOWN_ISSUES.md`, `ROUTE_AND_COMPONENT_INVENTORY.csv`, and `UPGRADE_PLAN.md`. No application code has been modified ahead of gate sign-off.
