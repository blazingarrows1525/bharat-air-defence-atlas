# Frontend Slice F13 Plan — Modular SEO Architecture, 3D GPU Polish, Typography Scale & Architecture Hardening

- **Branch:** `feat/frontend-slice-f13-seo-ui-architecture-3d` (branched from `main` @ `cad0193`, post-PR #8)
- **Date:** 2026-12-04
- **Owner Confirmation:** `rel_2026_12_v13_f12` (`v1.5.0`) explicitly confirmed approved; dependency versions remain pinned at the Slice F12 zero-vulnerability baseline (`next 16.4.6`, `vite 8.4.0`, `playwright 1.65.1`).
- **Skills Applied:** `frontend-seo`, `fixing-metadata`, `frontend-architecture`, `frontend-design`, `frontend-developer`, `frontend-ui-engineering`, `senior-frontend`, `ui-ux-pro-max`, `design-taste-frontend-v1`, `3d-web-experience`, `premium-3d-website`, `fixing-accessibility`, `fixing-motion-performance`, `nextjs-best-practices`, `react-component-performance`.
- **Non-Negotiable Constraints Preserved:**
  - **No Spline Cloud Embeds:** External `.splinecode` runtime embeds remain excluded per `ADR-003` and CSP self-containment.
  - **No AI-Generated Documentary Imagery:** Only rights-verified archival photographs and procedural CAD/schematic geometry (`ART_DIRECTION.md`).
  - **Frozen Release Integrity:** `rel_2026_12_v13_f12` (`v1.5.0`) seed inputs stay immutable (`matches_release: true`); `/api/v1/health` exposes both `datasetVersion` and `latestApprovedRelease`.

---

## Audit Findings on `main` (`cad0193`)

1. **SEO & Discoverability (`frontend-seo`, `fixing-metadata`):**
   - `30` of `32` `page.tsx` routes lacked route-level metadata (`title`, `description`, `alternates.canonical`, `openGraph`, `twitter`, `robots`), falling back to a single root string title without `%s` templating.
   - Zero pages emitted Schema.org JSON-LD (`WebSite` `SearchAction`, `TechArticle`, `Dataset`, `DefinedTerm`, `BreadcrumbList`).
   - `/sources/[sourceId]` was absent from `sitemap.ts`; `/feed.xml` RSS and `/manifest.webmanifest` were absent; `/editorial` needed explicit `noindex, nofollow`.
2. **3D Runtime Performance (`3d-web-experience`, `premium-3d-website`):**
   - `System3DScene.tsx` mounted `<ContactShadows>` without `frames={1}`, forcing a per-frame offscreen shadow blur FBO pass at `60fps` even when static.
   - `LaunchSimulatorScene.tsx` enabled heavy `shadows="percentage"` unconditionally even in `"standard"` low-core/touch mode.
   - `System3DViewerShell.tsx` probed a temporary WebGL canvas without releasing its context via `WEBGL_lose_context`.
3. **Dense Research Typography & UI Polish (`ART_DIRECTION.md`, `ui-ux-pro-max`, `design-taste-frontend-v1`):**
   - High concentration of `text-xs` (`487` occurrences across TSX files) kept narrative summaries, descriptions, and empty/loading states at `12px` across dense research views instead of reserving `font-mono text-xs` for identifiers/dates/units and keeping explanatory copy at `14px`–`16px` (`text-sm` / `text-base`).

---

## Ordered Execution Tracks

1. **Track 1 — Modular SEO System (`constants/seo.ts`, `types/seo.ts`, `services/seo/`, `sitemap.ts`, `robots.ts`, `manifest.ts`, `feed.xml`, 32 routes + JSON-LD)**
2. **Track 2 — 3D GPU Performance & Fallbacks (`System3DViewerShell.tsx`, `System3DScene.tsx`, `LaunchSimulator.tsx`, `LaunchSimulatorScene.tsx`)**
3. **Track 3 — Typography Scale, Focus/Accessibility Polish & `v1.5.0` Status/Health Sync (`PROJECT_STATUS.md`, `/api/v1/health`, dense UI components)**
4. **Track 4 — Unit/Integration Tests (`tests/unit/seo.test.ts`, `api-routes.test.ts`), Full Verification & Clean PR**
