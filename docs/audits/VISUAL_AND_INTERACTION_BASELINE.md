# Visual Identity and Interaction Baseline (Master Spec Phase 0/1 Read-Only Pass)

- **Date:** 2026-11-30
- **Branch:** `feat/visual-identity-audit`, cut from `feat/frontend-slice-f1-documentary-imagery` @ `4d63acf` (open PR #1). Slice F1's photo-led heroes are therefore part of this baseline. `main` is still `3addf69`.
- **This pass:** no application code, dependencies, seed data, images or models were changed. It only adds documents under `docs/`.
- **Companion:** [FRONTEND_EXPERIENCE_AUDIT_2026-11-30.md](./FRONTEND_EXPERIENCE_AUDIT_2026-11-30.md) (route-by-route UX, accessibility, performance and backlog B-01…B-13). Not repeated here.

## 1. Tool and connector discovery (names and purpose only; no secrets read)

| Capability | Found in this session | Used in this pass |
|---|---|---|
| Claude Code CLI | `2.1.316` | yes |
| `claude mcp list` (user config) | 1 server: `rea` (connected) | no |
| Claude in Chrome | available | yes (design reference audit) |
| Built-in browser pane | available | yes (logo legibility sheet; Slice F1 screenshots) |
| GitHub | `gh` CLI, authenticated, push rights on origin | earlier (PR #1) |
| Context7 docs MCP | available (`query-docs`, `resolve-library-id`) | no |
| Figma MCP | available | no (no file supplied) |
| Vercel MCP | available | no (no deploy authorised) |
| Project `.mcp.json` | none | — |
| Docker / Postgres | Docker daemon not running (per `PROJECT_STATUS.md`) | — |

## 2. Brand and palette baseline

- **Logo:** Phosphor `ShieldCheck` icon in a 28 px bordered box, plus a "Bharat Air Defence Atlas" text wordmark. Not distinctive, and the shield-check reads as a security product. Concepts: [LOGO_CONCEPT_EVALUATION.md](../brand/LOGO_CONCEPT_EVALUATION.md).
- **Palette:** a single dark graphite theme (`#0B1016` canvas) with an amber accent (`#E08E36`/`#F3AE5C`).
- **Hardcoded colour (measured):** **2,717** hex utility occurrences (`bg-[#…]`, `text-[#…]`) in **64 of 69** `.tsx` files, using 36 distinct hex values. **0** usages of the `@theme` tokens already declared in `globals.css`.
- **Small type (measured):** `text-xs` appears 496 times and `text-[10px]`/`text-[11px]` 199 times.
- **Implication:** a palette change cannot be a token swap. It needs a codemod mapping the 36 literals to semantic tokens, then a design pass. The spec forbids shipping a partially themed site, so the migration must land per route family behind visual review.
- **Proposed palette:** [DESIGN_TOKENS.md](../brand/DESIGN_TOKENS.md). **Five failures** in the candidate palette were measured:
  - saffron text on paper: 2.15
  - white on saffron: 2.45
  - steel on paper: 2.33
  - green on paper: 4.11
  - copper on paper: 4.22

  Accessible adjusted tokens are computed in that file.

## 3. Interaction and link audit

- **Static scan:** [INTERACTION_AND_LINK_MAP.csv](../frontend/INTERACTION_AND_LINK_MAP.csv), 275 rows (links, anchors, buttons, tabs, submits) across `apps/web/src/**/*.tsx`.
  - 0 `href="#"`, 0 `javascript:` hrefs, 0 empty click handlers.
  - All 86 static internal links and the 32 download links resolve to existing routes.
  - The 1 flagged button (`MuseumShell.tsx:434`) is a scanner false positive; it has `onClick={goNext}`.
  - 80 computed hrefs needed a runtime check.
- **Runtime crawl:** production build on `127.0.0.1:3007`, 220 HTML pages crawled, 498 URLs status-checked, GET only.
  - **P0 defect: `/sources/<sourceId>` has no page route.** It 404s for at least 49 distinct source IDs found within the crawl budget.
  - Four call sites generate these links: `app/organisations/[slug]/page.tsx:117` and `:152`, `components/IndustryGraphClient.tsx:324`, and `components/LineageExplorerClient.tsx:560`.
  - Every source chip on `/lineage`, `/industry` and `/organisations/*` is therefore a dead link.
  - `/sources` also has no deep-link or highlight query support, so redirecting there would not land on the record.
  - Fix options: (a) add a `/sources/[sourceId]` page backed by the existing `GET /api/v1/sources/[sourceId]` service, or (b) link to `/sources?highlight=<id>` and add highlight support. Option (a) matches the spec rule "'View evidence' must open the relevant source".
- **In-page anchors:** 0 broken anchors found in crawled pages.
- **Not yet in the CSV:** expected result, keyboard behaviour and test ID per row. These are filled in when the primary-nav and CTA tests are written (spec section 8.1).

## 4. Documentary media baseline

[MEDIA_RIGHTS_AND_ASSET_AUDIT.csv](../media/MEDIA_RIGHTS_AND_ASSET_AUDIT.csv), 29 records.

- **Licence families:**
  - GODL-India (14): provider authority must be verified per item.
  - Platform embeds (5): no rehost rights.
  - Public domain (5): verify per file.
  - CC BY-SA (4): attribution and share-alike apply.
  - CC0 (1).
- **Local copies and content hashes:** none. Every still is hotlinked full-size from `upload.wikimedia.org` or `static.pib.gov.in`.
- **Coverage:**
  - 5 systems have **no** media: S-75, Sea Cat, M-1 Volna, Trishul, SPYDER.
  - 2 systems have only contract-ceremony photos: VL-Shtil, Tunguska.
  - 4 systems have video: Akash, VL-SRSAM, VSHORADS, Kusha.
- **DRDO portal:** DRDO's stated copyright policy requires permission before reproduction. No DRDO-portal image is in the archive, and none should be added without written permission.

## 5. 3D truth audit

[3D_ASSET_ACQUISITION_REGISTER.csv](../3d/3D_ASSET_ACQUISITION_REGISTER.csv), 26 register rows. `PROJECT_STATUS.md` says 27; that figure counts the CSV header.

- **All 26 are `original_in_house` procedural illustrations:** 25 runtime-generated Three.js primitive meshes and 1 inline SVG profile. **0 authentic scans, 0 CAD, 0 licensed models, 0 GLB files on disk.**
- **Labelling is already honest** ("Illustrative exterior reconstruction", "Schematic exterior only"). Keep it.
- **Acquisition status for every system: `not_started`.** No bounded search (spec section 17.2: max 2 passes per system) has been run yet. Any search result is only a lead until identity and licence are verified (spec 7.3).

## 6. Three art directions (homepage + identity)

| | 1. Museum Light (recommended) | 2. Midnight Exhibition | 3. Archive Drawer |
|---|---|---|---|
| Canvas | Light archival paper (`#F3F0E7`) for reading; midnight stages for photo and 3D | Midnight throughout, with light reading panels | Light paper throughout; no dark stages |
| Hero | Full-bleed credited documentary still with scrim, large ink/white type, 2 CTAs, service-derived stats | Dark stage, still or 3D exhibit centred, type around it | Typographic index hero; small thumbnail strip |
| Mark | Concept C (Open Folio) | Concept C, white | Concept A (reworked ring) |
| Fits references | NASM, OceanX, IWM: real objects large, calm reading | Closest to the current site; risks "dark dashboard" again | CSIS-like research density |
| Risk | Full re-theme of 64 files; badge colours must be re-derived | Lowest migration cost, least change in feel | Under-uses the photography the owner wants |

**Recommendation: Direction 1, Museum Light.** It matches the spec's required direction (4.1/4.2), reverses the "bland dark dashboard" complaint, and has a measured accessible token set ready. Its cost is the token migration in section 2.

## 7. Proposed next slice (needs owner approval)

**Slice F2: brand + tokens foundation + source deep links.** This is a vertical slice on the homepage → dossier → evidence journey.

1. **Fix the P0 dead source links:** add `/sources/[sourceId]`, reusing the existing service and API contract, plus a link-integrity Playwright test that crawls internal links on key routes.
2. **Logo Round 2** for the selected concept: favicon, horizontal and symbol lockups. Replace `ShieldCheck` in `SiteHeader`.
3. **Semantic tokens and codemod:** introduce the semantic tokens and a codemod for the 36 literal colours. Apply Museum Light first to the header, footer, homepage and the dossier template only. The rest of the routes stay on the current dark theme behind an explicit per-route scope, so no page is half-themed. **This contradicts "no route partially themed"** unless the owner accepts a staged rollout; the alternative is converting all 64 files in one reviewed PR. Owner decision required.
4. **Grouped header navigation** (Explore / History / Research tools / About + search), with complete mobile drawer coverage, Escape-to-close and focus return.

**Acceptance:** typecheck, lint, Vitest, build and Playwright/Axe pass; the link crawl reports 0 internal 404s; contrast tests pass for every new token pair; screenshots are taken at 360/768/1366/1440.

## 8. Not run in this pass

- Lighthouse and Web Vitals.
- WCAG 2.2-tagged Axe run.
- Viewports 390, 768, 1024, 1366 and 1920.
- Live Vercel site inspection.
- `pnpm audit`.
- RAG eval suite in isolation (it runs inside `pnpm test`, which passed for PR #1).
- 3D and media acquisition searches.
- The remaining 15+ design references.
- Spec deliverables deferred to the phases that need them: `ROUTE_AND_COMPONENT_REDESIGN_MATRIX.csv`, `MEDIA_CURATOR_GUIDE.md`, `3D_VIEWER_SPECIFICATION.md`, `FRONTEND_UPGRADE_PLAN.md`, `VISUAL_QA_REPORT.md`, `FRONTEND_RELEASE_REPORT.md`.
