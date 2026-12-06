# Baseline report — next phase after F14

- **Date:** 6 December 2026 (inspection 07:01 UTC; local runs 12:31–12:43 IST)
- **Checked-out baseline:** `main` = `origin/main` = `8129390cbbcb993924d6889854c2ec2bcc90921a` (Merge PR #10), working tree clean
- **Work branch:** `feat/next-phase-audit-f15` (created from that commit; nothing committed or pushed)
- **Machine:** Windows 11, Node 25.2.1, pnpm 9.15.9, installed Google Chrome driven by Playwright 1.65.1

## 1. Source control and deployment — four separate facts

| Fact | Result | How it was checked |
|---|---|---|
| F14 merged to `main` | **Yes** — `a62f96d` (feature) and `068eae9` (SQLite fix) merged as `8129390` | `git log --oneline --decorate`, `git show --stat 8129390` |
| Vercel production deployment built from `8129390` | **Yes** — `dpl_Dgj8ckp79SF48s5iYs6H2P6ZX964`, `READY`, source `git`, branch `main` | Vercel API `list_deployments` (target production) |
| Production alias serves that deployment | **Yes** — alias list includes `bharat-air-defence-atlas.vercel.app` | Vercel API `get_deployment` on the alias host |
| Live site shows F14 features | **Yes** — `GET /` returned `200`, served from Vercel (`x-vercel-id bom1::iad1`), HTML contains the Film Room section | `curl -D -` at 2026-12-06 07:01:49 UTC |

`docs/qa/FRONTEND_SLICE_F14_REPORT.md` and `PROJECT_STATUS.md` said F14 was unmerged and undeployed; both are corrected (defect NP-01). Live-site screenshots were **not** taken; every screenshot in `reports/route-audit/` is from the local production build.

## 2. Baseline commands on `8129390` (before any change)

| Command | Result |
|---|---|
| `node scripts/validate_seed_and_export.mjs` (repo root) | Pass — 236 sources, 107 claims, 82 timeline events, 25 systems, 39 variants, 103 media assets, 39 missile types, 11 launch recordings, 13 releases (4 frozen). It rewrites four `docs/*_REGISTER.csv` files with CRLF line endings on Windows; content unchanged, reverted. |
| `pnpm typecheck` | Pass |
| `pnpm lint` | Pass |
| `pnpm test` (Vitest) | 26 files, **200 / 200** pass |
| `pnpm build` | Pass |
| `pnpm audit --audit-level=high` | 0 high/critical; 1 low |
| `pnpm test:e2e` (desktop-chrome 1440×900 + mobile-chrome Pixel 5 360×800) | **73 passed, 19 skipped, 0 failed** (8.0 min). The 19 skips are tests marked desktop-only. |

These reproduce the F14 report's figures.

## 3. Route and viewport crawl on `8129390`

`apps/web/scripts/audit-routes.mjs` — 37 routes (every page route, dynamic routes with real IDs) × 375 / 768 / 1440 px = 111 checks, reduced motion, `networkidle`.

- HTTP 200, exactly one visible `<h1>`, no horizontal overflow, no broken images, no console or page errors, no unnamed buttons, no `href="#"` links: **111 / 111**.
- Evidence badges drawn over photographs (role words such as "flight trial", "static display" positioned on an `<img>`): **0**. A generic "Photo/Video" chip on gallery thumbnails was found by reading the code (NP-07).
- Third-party hosts requested before any click: `static.pib.gov.in`, `upload.wikimedia.org` (images only).
- Visible text nodes below 12 px: 2–5 per page from the logo, but **39–44 on every dossier**, 43 on `/organisations/drdo`, 30 on `/operational-history`, 29 on `/technology` (NP-06).
- Page height at 375 px (selected): `/media` 36,464; `/procurement` 31,790; `/evidence/coverage` 28,315; `/catalogue` 26,791; `/sources` 26,769; `/timeline` 26,442; `/systems/akash` 26,331 (NP-13).

Contact sheets: `reports/route-audit/before/contact-desktop.jpg`, `reports/route-audit/before/contact-mobile.jpg`. Raw data: `reports/route-audit/before/route-audit.{json,csv}`.

## 4. Human review of the contact sheets

- Every route uses the same header, footer, paper canvas and type; no route looks like a different product.
- Desktop dossiers lead with the photograph at the right of the title — good. On phones the photograph starts at the bottom edge of the first screen, after the summary and three stacked buttons (NP-05). The homepage hero has the same problem on phones.
- Dossier eyebrows read as database codes ("SR POINT SAM · INDIGENOUS INDUCTED") (NP-08).
- Research pages open with a heading, a one-paragraph lede and their controls; most also carry an amber policy notice before the content. Acceptable on desktop; on phones the notice plus controls fill the first screen (part of NP-13/NP-14).
- `/systems/trishul` shows the designed "no verified photograph" panel, which is correct: no rights-cleared photograph exists.

## 5. After the changes (branch `feat/next-phase-audit-f15`, uncommitted)

| Command | Result |
|---|---|
| `node scripts/validate_seed_and_export.mjs` | Pass, same counts; no file under `data/` changed |
| `pnpm typecheck`, `pnpm lint` | Pass |
| `pnpm test` | 28 files, **203 / 203** (new: `small-text-guard.test.ts`, `system-labels.test.ts`) |
| `pnpm build` | Pass |
| `pnpm test:e2e` (full, desktop + mobile) | **81 passed, 19 skipped, 0 failed** (7.4 min). New tests: Film Room + Space key, native clip end, failed simulator recording, variant Back/Forward; extended: WebGL "Try 3D again". |
| Targeted re-run after the final dust-size tweak (`f14-media-playback`, `launch-sound`, `f11-airframes`, `f10-qa-hardening`) | 44 passed, 16 skipped, 0 failed |
| Route crawl (111 checks) | 111 / 111 clean; 0 photo overlays; third-party hosts unchanged |

Per-route changes: visible sub-12 px text nodes 463 → 76 across all routes (the remaining 2 per page are the logo subtitle); `/media` at 375 px 36,464 → 20,532 px; other heights changed by under 300 px. Full table: [ROUTE_VISUAL_MATRIX_NEXT.csv](../audits/ROUTE_VISUAL_MATRIX_NEXT.csv).

Visual evidence (local build): `reports/route-audit/after/contact-{desktop,mobile}.jpg`, `reports/route-audit/mobile-before-after.jpg` (home, Akash, Trishul, S-400 on phones), `reports/route-audit/simulator-cover-dust-qrsam.jpg` (cover lands and rests; dust at T+2.8 s and T+3.4 s, gone at T+4.5 s; re-seeking to T+2.8 s gives the same frame). WebGL renders used Chrome's SwiftShader software renderer, so they show composition, not real GPU frame rate.

Not measured this phase: Web Vitals (LCP/CLS/INP), GPU frame time and draw calls, Firefox/WebKit, 200%/400% zoom (the F10 zoom tests still pass in the suite).

