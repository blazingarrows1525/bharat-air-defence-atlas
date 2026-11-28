# Release 1 Vertical Slice QA & Accessibility Report (`RELEASE_1_SLICE_REPORT.md`)

- **Owner:** QA & Accessibility Lead / Integrator
- **Version:** 1.0.0
- **Status:** Release 1 Gate Passed (Scoped to `sys_akash` Vertical Slice)
- **Execution Date:** 2026-11-28 (UTC+05:30)
- **Runtime Toolchain:** Node `v25.2.1`, pnpm `9.15.9`, Next.js `16.4.6`, TypeScript `5.9.3`, ESLint `9.39.4`, Vitest `5.1.2`, Playwright `1.65.1`, `@axe-core/playwright` `4.14.1`

---

## 1. Release 1 Acceptance Summary

All Release 1 vertical-slice gates for **Bharat Air Defence Atlas** (`sys_akash`: 4 variants, 16 verified sources, 20 atomic claims, 16 timeline events, 22 inventoried candidate families) executed and passed after the final `apps/web` dependency and application updates:

| Check Category | Command | Outcome | Observed Metrics |
|---|---|---|---|
| Seed & Export Integrity | `node scripts/validate_seed_and_export.mjs` | **Passed** (`exit 0`) | `16` sources, `20` claims, `16` timeline events, `1` verified system (`sys_akash`), `4` variants |
| Static Type Safety | `pnpm typecheck` (`tsc --noEmit`) | **Passed** (`exit 0`) | `0` compiler errors across `src/` and `tests/` |
| Static Lint | `pnpm lint` (`eslint .`) | **Passed** (`exit 0`) | `0` errors and `0` warnings (`eslint@9.39.4` + `eslint-config-next@16.4.6`) |
| Automated Unit, Integration & RAG Eval | `pnpm test` (`vitest run`) | **Passed** (`exit 0`) | `4` test files passed (`25 / 25` tests in `694ms`): Unit (`5`), RAG Eval (`12`), Integration/Repo (`3`), Integration/API (`5`) |
| Production Bundle Build | `pnpm build` (`next build`) | **Passed** (`exit 0`) | Compiled in `1395ms`, TypeScript in `6.4s`, static/SSR routes (`9/9`) generated cleanly |
| E2E User Journeys & WCAG 2.1 AA | `pnpm test:e2e` (`playwright test`) | **Passed** (`exit 0`) | `2 / 2` browser runs passed (`12.7s`): `desktop-chrome` (`4.4s`), `mobile-chrome` (`4.1s`) |
| Security Dependency Audit | `pnpm audit --audit-level=high` | **Passed** (`exit 0`) | `0` critical, `0` high (`2` moderate transitive advisories only in runtime deps) |

---

## 2. Detailed Functional & UI Journey Coverage (`vertical-slice.spec.ts`)

Both Chromium Desktop (`desktop-chrome`) and Chromium Mobile (`mobile-chrome`) verified the complete end-to-end flow against a live production build (`next start`):

1. **Home Page (`/`)**: Verified `<h1>` ("Indian SAM history, verified claim by claim"), visible independent non-affiliation notice ("Not affiliated with, endorsed by..."), zero horizontal overflow, immediate SVG 2D exterior profile render, and `0` WCAG 2.0/2.1 A/AA violations via `AxeBuilder`.
2. **System Dossier (`/systems/akash`) & Variant Isolation**:
   - Verified `Akash (Baseline / Mk-1)` displays verified length `5,870 mm`.
   - Switched tab to `Akash-NG` and confirmed missing dimensions render explicitly as `Not publicly verified` (never inherited from Mk-1).
   - Verified default 2D SVG exterior profile renders immediately (`Illustrative 2D exterior profile`) and validated lazy-loaded Three.js `<canvas>` WebGL toggle when `Launch 3D View` is enabled.
   - Clicked `Inspect Evidence` on a claim row, confirmed `CitationDrawer` (`role="dialog"`) opens with canonical `Open Primary Record` link, and confirmed `Escape` closes the drawer cleanly.
   - Submitted a public correction via the UI (`POST /api/v1/corrections`) and confirmed queued confirmation (`Queued as cor_...`), enforcing strict separation between pending submissions and published data.
   - Verified `0` horizontal overflow and `0` WCAG 2.0/2.1 A/AA violations.
3. **Catalogue (`/catalogue`), Timeline (`/timeline`), and Sources (`/sources`)**:
   - Verified `sys_akash` published badge and queued `unverified_candidate` disclosure (`S-400 Triumf` visible with zero fabricated metrics).
   - Verified timeline filter/ordering (`2015-05-05` Army induction event) and primary source ledger (`src_cag_24_2017`).
4. **Fail-Closed Research Assistant (`/assistant`)**:
   - Verified `answered` path (`4.5 km to 25 km` cited to `src_ddp_akash` / `src_bdl_akash`).
   - Verified `abstained` path for `Akash-NG` warhead mass (`Not publicly verified`).
   - Verified `refused_policy` path for operational battery coordinate request (`0` citations).
   - Verified `0` WCAG 2.0/2.1 A/AA violations, `0` mobile overflow, and `0` browser console/page errors on desktop.

---

## 3. Defects Caught & Remediated During Step 7 Verification

1. **Node `node:sqlite` Null-Prototype Serialization in RSC:** `DatabaseSync.prepare().all()` returns rows with `Object.getPrototypeOf(row) === null`, which Next.js Server Component -> Client Component serialization rejects. Remediated in `atlas-repository.ts` by mapping all returned rows to plain objects and covered with a permanent integration regression test (`Object.getPrototypeOf(...) === Object.prototype`).
2. **WCAG 1.4.1 `link-in-text-block` Flag:** `@axe-core/playwright` flagged inline source/glossary links inside paragraphs lacking non-color differentiation. Fixed with `underline underline-offset-4` on inline contextual links in `AkashDossierClient.tsx` and `AssistantClient.tsx`.
3. **Missing Application Icon `404` Console Error:** Playwright desktop console listener caught a `404` on `/favicon.ico`; resolved by adding `apps/web/src/app/icon.svg`.
4. **Transitive Dev Dependency Security Advisories:** Initial `pnpm audit --audit-level=high` flagged 2 high dev/build advisories (`source-map-js@1.2.1` and `vite@8.0.16`). Remediated with `pnpm.overrides` (`source-map-js >=1.2.2 <2.0.0`) and `vite: ^8.1.6` (`vite@8.4.0`), eliminating all high/critical vulnerabilities and peer dependency warnings.

---

## 4. Explicit Scope Boundaries & Unresolved Deferred Items

- **Public Catalogue Coverage:** `1 / 22` SAM candidate families (`sys_akash`) is `verified_published`; `21 / 22` candidate families remain intentionally gated as `unverified_candidate` for Release 2 primary research (`BATCH-02`..`BATCH-05`).
- **Storage & Auth Runtime Mode (Release 1):** Local Docker daemon was stopped (`dockerDesktopLinuxEngine` unavailable), so Release 1 persists to Node 25 built-in `node:sqlite` + FTS5 via `AtlasRepository` interfaces; PostgreSQL + `pgvector` and authenticated RBAC editorial console routes remain deferred to Release 3.
- **Model Provider Runtime Mode (Release 1):** Local Ollama instance failed initialization and no external cloud LLM API keys exist in the environment; the assistant runs the deterministic `ExtractiveCitationAdapter` enforcing zero-hallucination citation binding and fail-closed abstention/refusal.
