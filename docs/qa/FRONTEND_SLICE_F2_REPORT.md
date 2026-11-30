# Frontend Slice F2 Report: Brand, Semantic Tokens, Grouped Navigation and Source Deep Links

- **Date:** 2026-11-30
- **Branch:** `feat/visual-identity-audit`. It stacks on `feat/frontend-slice-f1-documentary-imagery` (PR #1). Nothing has been pushed or deployed.
- **Owner approval:** "Approve, start F2", covering the Museum Light direction, logo Concept C and the F2 scope as proposed in `docs/audits/VISUAL_AND_INTERACTION_BASELINE.md` §7. The staged theme rollout was accepted as proposed.

## Delivered

| Item | Files | Result |
|---|---|---|
| P0 dead source links | `app/sources/[sourceId]/page.tsx` (new) | `/sources/<id>` renders the source record and the approved claims that cite it; unknown IDs return 404. The internal link crawl now finds no broken links. |
| Semantic token layer | `app/globals.css`, 64 `.tsx` files (codemod) | 2,717 literals became tokens with 0 unmapped. Three runtime scopes: legacy, museum, stage. |
| No-regression proof | — | 18-route full-page screenshots before and after the codemod. 16 are byte-identical. `/museum` and `/timeline` differ by one 1×1 px anti-aliasing region, and the same pixel also varies between two runs of the same build. |
| Brand | `components/BrandMark.tsx`, `app/icon.svg` | Open Folio mark, lockup and simplified favicon. The shield-check icon is removed. |
| Navigation | `components/site-navigation.ts`, `SiteHeader.tsx`, `SiteFooter.tsx` | 4 grouped disclosure menus, Escape with focus return, outside-click close, search-catalogue entry, a complete grouped mobile drawer (22 routes + Home), and a generated footer sitemap. |
| Museum Light | `app/page.tsx`, `app/systems/[slug]/page.tsx`, `SystemDossierClient.tsx`, `MediaItemCard.tsx` | Homepage and all 25 dossiers are on archival paper. Exhibit stages are midnight navy, and the video scrim overlay is stage-scoped. |

## Tests executed after the final code change

| Command | Result |
|---|---|
| `pnpm tsc --noEmit` | PASS |
| `pnpm lint` | PASS |
| `pnpm test` (Vitest) | PASS: 15 files, **111/111** (91 before F2, plus 20 token/navigation tests) |
| `pnpm build` | PASS |
| `pnpm test:e2e` (desktop 1440×900 + mobile 360×800) | PASS: **13/13** (6 existing + 7 new) |

New e2e coverage:
- desktop menus, including Escape and focus return;
- mobile drawer completeness and Escape;
- source page plus axe, and a 404 for an unknown source;
- an internal-link crawl over 7 key pages (more than 50 unique URLs, 0 with status ≥ 400);
- axe at WCAG 2.2 AA (`wcag22aa` tag) on `/`, `/systems/akash` and `/systems/sea-cat`.

## Defects found and fixed during validation

1. **Label in name (WCAG 2.5.3).** The logo links carried `aria-label="…, home"`, which did not contain the visible lockup text. Axe `label-content-name-mismatch` fired on every page (30 occurrences). The aria-label was removed, so the visible text is now the accessible name. Retested: 0 violations.
2. **Test bug.** The nav label `Glossary (EN/HI)` was interpolated into a RegExp without escaping. Fixed.

A first build attempt failed because it raced my in-progress edit of the token test. It was rerun after the fix (PASS).

## Not done or not run

- **Legacy dark routes.** Every route except `/` and `/systems/[slug]` still renders the legacy dark content theme under the new navy header and footer. These need per-route visual review before they switch to Museum Light (next slices).
- **Colour literals in illustrations.** 239 hex literals remain inside SVG and canvas illustrations: `System2DSchematic`, `SafeAtlasMap`, `TechnologyExplainerClient`, `LineageExplorerClient`, `ResearchLabClient` and the 3D scenes. They are intentionally dark "stage" art.
- **Logo Round 2 remainder.** The stacked lockup, monochrome and light-background lockup files and the clear-space dimensions are not produced yet.
- **Not run:** Lighthouse/Web Vitals; viewports 390, 768, 1024, 1366 and 1920 (only 360 and 1440 were tested); a screen-reader pass.
