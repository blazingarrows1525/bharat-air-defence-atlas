# Brutal Reverse-Engineering Audit (`BRUTAL_REVERSE_ENGINEERING_AUDIT_2026-12.md`)

- **Audit Date:** 6 December 2026
- **Audited Branch / State:** `feat/frontend-slice-f14-playback-audit-launch` off `main` (`462cc679fd88ea00f066c620a97c0006f7819962` + uncommitted partial Slice F14 playback-coordination edits)
- **Live Deployment Inspected (`HTTP 200`, `blocked=false`):** `https://bharat-air-defence-atlas.vercel.app/` and `https://bharat-air-defence-atlas.vercel.app/systems/akash`
- **Local Production Build Inspected:** `apps/web` (`next start` on ports `3005`, `3006`, `3007`, `3008`), `34` URLs × `9` viewports (`306` checks) + `7` dynamic 404 probes + `14` Web Vitals runs.

---

## 1. Reconciliation of Prior Slices (F8–F13): Closed vs Still Open

| Prior Issue / Claim | Status After Verification | Observed Evidence in Current Codebase / Build |
|---|---|---|
| Legacy dark `:root` theme masking 29/32 routes | **CLOSED (F10)** | `apps/web/src/app/globals.css` uses `:root, [data-theme="museum"]` ivory canvas (`#f3f0e7`) everywhere except intentional `[data-theme="stage"]` (`#071A2B`) bands (`SiteHeader`, `SiteFooter`, diagram/simulator frames). However, `:root` still remaps `--color-emerald-950` / `--color-emerald-300` to mask leftover dark badge classes inside light components (`datasets/page.tsx:118`, `MediaArchiveClient.tsx:88`, etc.). |
| Zero photography on dossiers | **CLOSED (F10/F13)** | All 34 sampled URLs loaded with `brokenImgCount: 0`; 24/25 systems carry hero photography (Trishul explicitly notes lack of openly licensed photograph). |
| YouTube pre-click thumbnail leak (`i.ytimg.com`) | **CLOSED (F9)** | Confirmed CSP in `apps/web/next.config.ts:30` excludes `i.ytimg.com`; Playwright `f14-media-playback` + `f9-catalogue-search-privacy` confirm zero pre-click YouTube/Google requests (`0` third-party leakage). |
| `docs/3D_ASSET_REGISTER.csv` shifted rows | **CLOSED (F12)** | `scripts/sync_3d_asset_register.py` & `validate_seed_and_export.mjs` enforce 21-column width (`EXIT=0`). **Note:** `docs/3d/3D_ASSET_ACQUISITION_REGISTER.csv` was *not* updated and **remains broken** (see Finding **P0-1**). |
| WCAG 2.2 AA sweep & WebGL context leak | **MOSTLY CLOSED (F12/F13)** | Axe WCAG 2.2 AA sweeps run cleanly on desktop & mobile (`70 passed` in working-tree Playwright run), `WEBGL_lose_context` releases probe contexts cleanly, `dpr` capped `[1, 1.5]`. |
| Single active video playback app-wide (§3.5 / §13) | **IN PROGRESS (Uncommitted F14 Draft)** | `application/media-playback.ts`, `useExclusivePlayback.ts`, `MediaItemCard.tsx`, `LaunchSimulator.tsx`, `MuseumShell.tsx` implement shared focus, but edge cases and `f14-media-playback.spec.ts` coverage gaps remain (see **P1-1**). |
| `v1.5.0` dataset / E2E Playwright 100% pass | **FAILED ON BASELINE WORKING TREE** | `[desktop-chrome] tests/e2e/vertical-slice.spec.ts:283` failed waiting `5000ms` for `/datasets/[releaseId]` H1 after click (see **P1-2**). |

---

## 2. Phase A Automated Baseline Test Results (Exact Measurements)

| Check / Command | Scope | Result on Uncommitted Working Tree |
|---|---|---|
| `node scripts/validate_seed_and_export.mjs` | Canonical seed + 13 releases (4 frozen) + `docs/3D_ASSET_REGISTER.csv` | **PASS (`0`)** — `236` sources, `107` claims, `82` events, `25` systems, `39` variants, `103` media assets, `39` missile types, `11` launch recordings (`note:` rewrites LF->CRLF on 4 docs CSVs on Windows). |
| `pnpm --dir apps/web typecheck` (`tsc --noEmit`) | Entire TypeScript codebase | **PASS (`0`)**. |
| `pnpm --dir apps/web lint` (`eslint .`) | ESLint + React hooks rules | **PASS (`0`)**. |
| `pnpm --dir apps/web test` (`vitest run`) | `26` files (domain, integration, SEO, F14 unit tests) | **PASS (`197 / 197`)**. |
| `pnpm --dir apps/web build` (`next build`) | `32` page routes + `39` route handlers | **PASS (`0`)** (`31/31` static/prerendered). |
| `pnpm --dir apps/web test:e2e` (`playwright test`) | Desktop & Mobile Chrome (`90` total test cases) | **FAIL (`1 failed`, `70 passed`, `19 skipped`)** — `[desktop-chrome] tests/e2e/vertical-slice.spec.ts:283` timed out (`5000ms`) waiting for `h1 /Release Manifest/i` after clicking `"Inspect Manifest & SHA-256"` on `/datasets`. (Uncommitted `f14-media-playback.spec.ts` `7` desktop + `7` mobile tests passed.) |
| `pnpm --dir apps/web audit --audit-level=high` | Dependency audit | **PASS (`0`)** (`1 low` vulnerability). |
| `scratch/audit_routes.mjs` (Playwright) | `34` URLs × `9` viewports (`320px`–`1920px` + `200%`/`400%` zoom) | `306 / 306` checks: `0` HTTP >=400 errors, `0` console/page errors, `0` horizontal overflows, `0` broken images, `34 / 34` single H1. **Visual/typography audit flagged severe sprawl & `<12px` bloat.** |
| `apps/web/scripts/measure-web-vitals.mjs` (local `port 3008`) | `7` core routes × `phone (375)` & `desktop (1440)` | Phone `/` LCP `2276ms` (`CLS 0`), `/catalogue` `284ms`, `/media` scroll `13,764 KB` (`CLS 0`); Desktop `/` LCP `1672ms` (`CLS 0.018`), `/media` scroll `5,991 KB`. Zero pre-click third-party hosts beyond `static.pib.gov.in` & `upload.wikimedia.org`. |

---

## 3. Verified Defects & Critical Visual / Architectural Weaknesses

### P0 — Integrity / Broken Canonical Register Data
1. **P0-1 — `docs/3d/3D_ASSET_ACQUISITION_REGISTER.csv` Column Shift & Stale Status:** Rows `12–21` suffer unquoted comma column shifts (`" propulsion grain"` under `existing_accuracy_label`, `"< 4000 triangles"` under `status_existing`), and all `26` rows still declare `acquisition_status: "not_started"` despite F11's verified survey in `research_notes/SAM missile exterior configurations/open_3d_models.md`.

### P1 — Reproducible Test Failures, Functional Bugs & Security/Data Hygiene
2. **P1-1 — `/datasets` -> `/datasets/[releaseId]` Cold Render Latency & E2E Failure (`vertical-slice.spec.ts:350`):**
   - **Root Cause:** `AtlasService.getDatasetReleaseDetail()` recomputes SHA-256 checksums across all `12` exported datasets × `3` formats (`36` serializations from SQLite) on every page request (`navMs: 2,462 ms` observed on idle local build `audit_routes.mjs`). Under E2E suite contention, client `<Link>` navigation exceeds Playwright's default `5,000 ms` assertion window (`vertical-slice.spec.ts:353`), failing deterministically on `desktop-chrome` while leaving `error-context.md` still showing `/datasets`.
   - **Fix:** Memoize deterministic immutable seed export checksums / optimize `getDatasetReleaseDetail` live-digest check against process-lifetime hash cache derived from seed mtimes/checksums so manifest detail pages respond in `< 80 ms`.
3. **P1-2 — Slice F14 Single-Player Media Coordination Incomplete (`application/media-playback.ts`):**
   - `LaunchSimulator.tsx:144` masks `sound` to `"off"` when `!soundFocus.isActive`, without syncing React `soundMode` state cleanly on external interruption.
   - `tests/e2e/f14-media-playback.spec.ts` omits E2E assertions covering **`MuseumShell` (`museum-embed`)** mutual exclusion against cards/simulator and **simulator `Model sound`** yielding cleanly and staying off cleanly.
   - Homepage (`/`) documentary clips band only links to dossier routes rather than offering inline exclusive Film Room playback sharing the root coordinator.
4. **P1-3 — Missing Missile Airframes in `/museum` & Missing Audio Verdicts in `/media`:**
   - `apps/web/src/app/museum/page.tsx` does not load `missiles`, and `MuseumShell.tsx:370` omits `missiles` when mounting `System3DViewerShell`, degrading all guided museum 3D exhibits to generic `CLASS_SPECS`.
   - `MediaArchiveClient.tsx:182` omits `audio` verdict props (`launch_audio.json`) on `MediaItemCard`.
5. **P1-4 — `quarantine-worker.ts:146` Unguarded JSON Parse & `.data/quarantine` Test Debris:**
   - `JSON.parse(stdoutText)` runs without `try/catch`, crashing if Python extraction emits non-JSON diagnostics.
   - **Dozens of leftover `upl_*_note.txt`, `upl_*_pib_release_test.pdf`, and `upl_*_malware.pdf` artifacts** clutter `apps/web/.data/quarantine/` from previous test runs.
6. **P1-5 — Unguarded External URLs & Hardcoded Prefix Maps:**
   - External URLs in `organisations/[slug]/page.tsx`, `countries/[slug]/page.tsx`, `conflicts/[conflictId]/page.tsx`, `glossary/[termId]/page.tsx`, `MissileFamilyExhibit.tsx`, and `OperationalHistoryClient.tsx` omit `sanitizeExternalUrl()`.
   - `LineageExplorerClient.tsx:30-39` hardcodes `8` `var_*` system ID prefix branches instead of resolving variant-to-system links from canonical data.
   - `GET /api/v1/countries` (`route.ts:6-13`) bypasses Zod query validation.
7. **P1-6 — `PostgresAtlasRepository` Fidelity Gaps (`postgres-repository.ts`):**
   - `listSourceConflicts()` (`L537-546`) reconstructs `competing_claims_side_a/b` from `summary` and `editorial_disposition` while ignoring `competing_claims_side_a_json` / `competing_claims_side_b_json`.
   - `listVerifiedSystems()` omits `secondary_taxonomy` and variant-name matching in `q`.
   - SSR `/glossary` and `/glossary/[termId]` bypass async repository patterns and lack uniform draft translation parity filtering.
8. **P1-7 — `EditorialConsoleClient` Missing Auto-Load & Mutation Controls:**
   - Authenticated SSR sessions (`initialUser !== null`) lack an initial `useEffect` fetch and UI controls for correction decisions, quarantine upload promotion, and glossary translation approvals.

### P2 — Visual Design, Typography, 3D Realism, Launch Scenery & Brand Completeness
9. **P2-1 — Severe Scroll Sprawl & `<12px` Micro-Text Bloat (Measured `audit_routes.mjs`):**
   - `/media`: **`50,401 px` (`35×`)** tall at `1440px`, **`53.6%` visible text `<12px`**.
   - `/sources`: **`35,753 px` (`24.8×`)** tall.
   - `/systems/akash`: **`17,286 px` (`12×`)** tall, **`26.0%` `<12px`**.
   - `/timeline`: **`15,303 px` (`10.6×`)** tall; `/catalogue`: **`13,821 px`**, **`29.6%` `<12px`**; `/procurement`: **`12,108 px`**; `/': **`11,671 px`**; `/evidence/coverage`: **`11,410 px`**, **`34.3%` `<12px`**; `/industry`: **`39.0%` `<12px`**; `/glossary`: **`29.9%` `<12px`**.
10. **P2-2 — Homepage Hero, Dossier Hierarchy & Corner-Badge Photo Occlusion (`contact_sheets/desktop_1440_1.png` & `mobile_390_1.png`):**
    - Homepage jams CTA buttons, 5 utility links, and 3 KPI numbers ahead of the photo on desktop and above the fold on mobile; lacks **India's Development Story** (imports vs licensed vs co-development vs indigenous) and an exclusive **Film Room**.
    - System dossiers precede the exhibit with alias rows, italic system IDs (`sys_samar`), long caveats, and stamp `FLIGHT TRIAL` / `STATIC DISPLAY` tags over photo subjects; variant switching does not update URL `?variant=`.
    - `/compare` and `/assistant` bury mobile users under `12–25` pill buttons before primary content.
    - 6 dynamic routes (`/organisations/*`, `/countries/*`, `/sources/*`, `/conflicts/*`, `/datasets/*`, `/glossary/*`) fall back to bare Next.js `404` without helpful archive navigation.
11. **P2-3 — Brand Icons & Dark-Token CSS Hacks (§6.4):**
    - `apps/web/src/app/manifest.ts` only registers `/icon.svg`, lacking `192×192`, `512×512`, and Apple `180×180` icons.
    - `globals.css:93-100` remaps `--color-emerald-950` / `-300` to mask hardcoded dark badge classes in JSX.
12. **P2-4 — 3D Studio Craft, Reusable GPU Buffers & Generic Launch Scenery:**
    - `airframe-model.tsx` builds sharp slab fins (`bevelEnabled: false`), creates per-component materials without shared material pooling, and has no interactive exterior hotspot annotations cleanly unified with camera/zone selection; `System3DScene.tsx` renders a crude 3-capsule/sphere snowman `ScaleFigure`.
    - `LaunchSimulatorScene.tsx` (`1,348` lines) has only time-of-day sky presets (`dawn`/`day`/`dusk`/`night`), no swappable representative location environments (proving ground, coastal range, scrubland, highland horizon, naval deck display, indoor exhibition apron), no settling dust contact or realistic canister-cover ground settling, and `launch_audio.json` mixes system-level clips (`missile_ids: []` on S-400/Patriot) into per-missile menus without clear round-vs-system disambiguation in all views.
