# Frontend Slice F13: Modular SEO Architecture, 3D GPU Performance, Dense Research Typography & Status Sync

Date: 4 December 2026. Branch: `feat/frontend-slice-f13-seo-ui-architecture-3d`, from `main` (`cad0193`, PR #8).

## Scope

Following owner sign-off on Slice F12 and explicit confirmation of frozen dataset release `rel_2026_12_v13_f12` (`v1.5.0`), Slice F13 implements four architectural and frontend polish tracks while preserving frozen seed digests (`v1.5.0`) and pinning tooling dependencies at the F12 baseline:

1. **Modular SEO Architecture (`frontend-seo`, `fixing-metadata`):** centralized SEO identity constants/types/pure builders, canonical URL normalization, dynamic OpenGraph/Twitter metadata across all 32 App Router `page.tsx` routes, `/sources/[sourceId]` sitemap coverage, `/manifest.webmanifest`, `/feed.xml` RSS 2.0 release feed, and schema.org JSON-LD.
2. **3D GPU Performance & Fallback Polish (`3d-web-experience`, `premium-3d-website`):** single-frame baked `ContactShadows`, GPU-safe `dpr={[1, 1.5]}`, cinematic shadow gating in the launch simulator, WebGL capability probe context release (`WEBGL_lose_context`), and animated reduced-motion-aware loading skeletons.
3. **Dense Research Typography & Accessibility (`ui-ux-pro-max`, `frontend-ui-engineering`, `ART_DIRECTION.md`):** readability upgrade of explanatory body prose, tables, caveats, and empty states from `text-xs` (`12px`) to `text-sm` (`14px`, `leading-relaxed`) / `text-base` (`16px`) across research workspaces while keeping monospace IDs, badges, timestamps, and table headers compact.
4. **Status & API Contract Sync (`frontend-architecture`, `senior-frontend`):** synced `PROJECT_STATUS.md` (covering Slices F1–F13 and confirming `v1.5.0` approval), exposed non-secret `latestApprovedRelease` on `GET /api/v1/health`, and updated `docs/API_CONTRACTS/openapi.yaml`.

## What shipped

### 1. Modular SEO Infrastructure & Schema.org JSON-LD

- **Domain & Service Layer:**
  - `apps/web/src/types/seo.ts`: shared `RouteDescriptor`, `SitemapEntry`, `RobotsConfig`, `RssItem`, `JsonLd`, and `SchemaType` contracts.
  - `apps/web/src/constants/seo.ts`: centralized `SITE_URL`, `SITE_NAME`, `SITE_TITLE_DEFAULT`, `SITE_TITLE_TEMPLATE`, `SITE_KEYWORDS`, `AUTHOR_NAME`, `OG_IMAGE_*`, and `STATIC_ROUTE_METADATA`.
  - `apps/web/src/services/seo/index.ts` & `apps/web/src/services/seo/structured-data.ts`: pure `canonicalUrl`, `buildMetadata`, `buildSitemapEntries`, `buildRobotsConfig`, `buildRssItems`, and schema.org JSON-LD factories (`Organization`, `WebSite` with `SearchAction`, `BreadcrumbList`, `TechArticle`, `Dataset`, `DefinedTerm`, `CreativeWork`).
  - `apps/web/src/components/JsonLdScript.tsx`: XSS-safe JSON-LD `<script type="application/ld+json">` renderer (`<` escaped cleanly).
- **App Router & Feed Endpoints:**
  - Updated `apps/web/src/app/layout.tsx` with `title.template`, `alternates.types["application/rss+xml"]` pointing to `/feed.xml`, OpenGraph/Twitter defaults, `robots` `max-image-preview: large`, and `/manifest.webmanifest` link.
  - Added per-route static `metadata` / dynamic `generateMetadata` + `<JsonLdScript>` across all 32 App Router routes (`/` home, `/systems/[slug]`, `/conflicts/[conflictId]`, `/glossary/[termId]`, `/countries/[slug]`, `/organisations/[slug]`, `/datasets/[releaseId]`, `/sources/[sourceId]`, `/search` with `indexable: !q`, `/editorial` with `indexable: false`, and all 22 research/archive pages).
  - Updated `apps/web/src/app/sitemap.ts` (including every `/sources/[sourceId]` record), refactored `apps/web/src/app/robots.ts`, added `apps/web/src/app/manifest.ts` (`/manifest.webmanifest`), and added `apps/web/src/app/feed.xml/route.ts` (newest-first RSS 2.0 feed of dataset releases).

### 2. 3D GPU Performance & Loading Skeletons

- `apps/web/src/components/System3DScene.tsx`: capped `dpr={[1, 1.5]}` and baked `<ContactShadows frames={1} key={`${exhibitKey}:${props.explodedExterior}:${props.showContainer}:${props.showScale}`} ... />` so frame-time FBO shadow blurs run only when fixture/explode/scale/container state changes.
- `apps/web/src/components/LaunchSimulatorScene.tsx`: enabled dynamic shadow maps only in `cinematic` quality (`shadows={props.quality === "cinematic" ? "percentage" : false}`), saving GPU pass budget in `standard` mode.
- `apps/web/src/components/System3DViewerShell.tsx` & `apps/web/src/components/LaunchSimulator.tsx`: explicitly released WebGL capability-detection contexts via `WEBGL_lose_context` and added animated (`motion-reduce:animate-none`) stage loading skeletons.

### 3. Dense Research Typography & Contrast-Safe Hierarchy

- Raised dense explanatory prose, citations, caveats, table cells, and empty-state notices from `text-xs` (`12px`) to `text-sm` (`14px`, `leading-relaxed`) across `SystemDossierClient`, `EvidenceCoverageClient`, `GlossaryClient`, `CitationDrawer`, `AssistantClient`, `MediaArchiveClient`, `MediaItemCard`, `ResearchLabClient`, `TechnologyExplainerClient`, `MuseumShell`, and `System3DViewerShell` while preserving `font-mono text-xs` / `text-[11px]` for technical IDs, timestamps, badges, and buttons.

### 4. Status, Health Endpoint & Contract Sync

- Updated `apps/web/src/app/api/v1/health/route.ts` to expose `latestApprovedRelease` (`rel_2026_12_v13_f12`, `version: "1.5.0"`, `dataCutoff: "2026-12-03"`, `freezeStatus: "frozen"`) selected deterministically from approved releases without exposing secrets.
- Updated `docs/API_CONTRACTS/openapi.yaml` (`HealthResponse.properties.latestApprovedRelease`) and `PROJECT_STATUS.md` (synced Slices F1–F13 and recorded explicit owner confirmation of `v1.5.0`).

## Verification

| Check | Result |
| --- | --- |
| `node scripts/validate_seed_and_export.mjs` | Pass: 236 sources, 107 claims, 82 events, 25 verified systems, 39 variants, 103 media assets, 13 releases (4 frozen) |
| `pnpm --dir apps/web exec next typegen` & `pnpm --dir apps/web typecheck` | Pass (`tsc --noEmit` exit 0) |
| `pnpm --dir apps/web lint` | Pass (`eslint .` exit 0) |
| `pnpm --dir apps/web test` (`vitest run`) | Pass: 25 test files, 192 / 192 tests (includes `tests/unit/seo.test.ts` [6] and extended `tests/integration/api-routes.test.ts` [12]) |
| `pnpm --dir apps/web build` (`next build`) | Pass: compiled in 4.9s, 31/31 static/pre-rendered pages generated |
| `pnpm --dir apps/web test:e2e` (desktop + mobile Chrome, WCAG 2.2 AA `axe-core`) | Pass: 57 passed, 19 skipped (desktop-only suites on mobile), 0 failed |
| `pnpm --dir apps/web audit --audit-level=high` | Pass: No known vulnerabilities found |

## Limits and owner notes

- **Dependency versions:** Core frameworks and Playwright remain pinned at the Slice F12 versions (`next 16.4.6`, `@playwright/test 1.65.1`, `three 0.187.0`).
- **Frozen seed preservation:** Zero files under `data/seed/` were modified; `rel_2026_12_v13_f12` (`v1.5.0`) checksums remain intact and verified.
- **Other browsers:** E2E verification covered Chromium desktop and mobile viewports (`Desktop Chrome` / `Mobile Chrome`); Firefox and WebKit were not run.
