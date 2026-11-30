# Frontend Slices F3–F5 Report: Site-Wide Museum Theme, Homepage Narrative, Dossier Exhibit

- **Date:** 2026-11-30
- **Base:** `main` @ `f4e325a`
- **Branch:** `feat/frontend-f3-f5-museum-experience` (uncommitted at report time)
- **Deployment:** NOT DEPLOYED
- **Spec:** "Complete Frontend Transformation & Experience Engineering Master Prompt", backlog BAA-UX-001 to 005. Gate 0 audit: [../audits/FRONTEND_CURRENT_STATE_AUDIT.md](../audits/FRONTEND_CURRENT_STATE_AUDIT.md).

## F3: one coherent theme on every route, plus the global shell

| Change | Files |
|---|---|
| `<html data-theme="museum">`: all 31 page routes on Museum Light; header and footer stay on the midnight stage | `app/layout.tsx` |
| Illustration containers scoped to `stage` so literal-colour art sits on navy exhibit panels | `System3DViewerShell`, `AkashViewerShell`, `System2DSchematic`, `Akash2DFallback`, `LineageExplorerClient`, `TechnologyExplainerClient`, `ResearchLabClient`, `SafeAtlasMap` |
| 30 internal "Section NN" spec references removed from public headings | 16 route pages + 8 components |
| Layout-level breadcrumbs derived from `site-navigation.ts`; detail pages supply human-readable names | `components/Breadcrumbs.tsx`, `app/layout.tsx`, `app/sources/[sourceId]/page.tsx` |
| Canonical denominators via `AtlasService.getCoverageSummary()`; catalogue "22 / 22" literal and stale "Release 2" empty state replaced | `application/atlas-service.ts`, `app/catalogue/page.tsx` |
| Inline links in running text are underlined (WCAG 1.4.1); anchor scroll padding clears the sticky bars | `app/globals.css` |
| Brand kit Round 2: 12 lockup/symbol SVGs + favicon; asset spec; generated 1200×630 social image | `docs/brand/logo/*`, `docs/brand/LOGO_ASSET_SPEC.md`, `app/opengraph-image.tsx` |
| Colour-literal guard test | `tests/unit/colour-literal-guard.test.ts` |
| Sources filter collapsed at 360 px (pre-existing flex-basis bug) | `components/SourcesClient.tsx` |

## F4: homepage narrative from canonical data

The homepage is restructured into these sections:
1. hero (unchanged composition);
2. "Explore the systems": one large plus three stacked exhibits, chosen by `selectEraExhibits()` across the timeline, excluding the hero's system so no photograph repeats;
3. a decade rail from `selectDecadeHighlights()`, one event per decade by evidence strength;
4. the exhibit stage;
5. official clips as text records (no pre-click third-party thumbnail requests);
6. a "How the atlas earns trust" typographic index with live counts;
7. a research-tools list.

Removed: the release-jargon heading, hardcoded "3 Guided Trails", the four hardcoded teaser event IDs, and the unlinked architecture-stage cards (the `/technology` route covers that subject). Every exhibit credit shows the photo's own date, separate from the system's first-recorded year.

New pure selectors are in `domain/homepage-curation.ts`, with tests in `tests/unit/homepage-curation.test.ts`.

## F5: dossier exhibit template (one template, all 25 dossiers)

- **Opening:**
  - breadcrumb (Home / Explore / Catalogue / System);
  - a one-line category/status eyebrow;
  - title and summary;
  - the comparator disclosure, now directly under the summary;
  - aliases as text;
  - a secondary dossier ID / review line;
  - the photograph or an honest empty state (`#dossier-hero`).

  The four badges, six pills and rubric strip no longer precede the object.
- **Sticky chapter navigator:** At a glance, Exhibit, Variants, Known and unknown, Documentary media, Industry, Claims, Conflicts (only when present), Report an error.
- **"At a glance":** the rubric is shown as a readable definition list, next to a "Related research" ruled list with counts.
- **Variant tabs:** full WAI-ARIA pattern. Roving tabindex; Left/Right/Up/Down/Home/End; `aria-controls`; a `tabpanel` labelled by the active tab.
- **Fixed broken label:** the correction section referenced a non-existent `correction-heading`.
- **Gallery de-duplication:** the hero still's gallery card keeps provenance and claim links and points to the hero instead of rendering the image again.
- **Reference images:** `illustration`-role stills state "Reference image: it may not show the configuration used in Indian service."

## Tests (final code)

| Command | Result |
|---|---|
| `node scripts/validate_seed_and_export.mjs` | PASS |
| `pnpm tsc --noEmit` | PASS |
| `pnpm lint` | PASS |
| `pnpm test` | PASS: 17 files, 118/118 (adds 5 curation + 2 colour-guard tests) |
| `pnpm build` | PASS |
| `pnpm test:e2e` (desktop 1440×900, mobile 360×800) | PASS: 17/17 |

New e2e coverage:
- WCAG 2.2 AA axe plus overflow on **all 32 sampled routes** (both viewports), asserting `data-theme="museum"` on each;
- dossier breadcrumb, chapter navigator, and variant tab keyboard behaviour.

The existing Slice 1–9 journeys still pass. After the last code change (the `/sources` flex-basis fix), the full suite was rerun: typecheck, lint, Vitest 118/118, build and e2e 17/17 all pass. `/sources` was then checked visually at 360 px.

## Defects found during validation and fixed

1. **`link-in-text-block` (WCAG 1.4.1)** on 9 routes. On paper, the link ink and body ink differ too little in luminance. Fixed with an underline rule.
2. **Invalid `<dl>` markup.** A draft homepage section put paragraphs and links inside a `<dl>`; converted to a list before testing.
3. **Comparator disclosure.** My rewording removed the tested phrase "Global Comparative Benchmark Only (NOT in Indian Service)". The phrase was restored as the disclosure's lead.
4. **Misleading homepage heading.** "From imported batteries to indigenous programmes" over four non-indigenous picks became the neutral "Systems across the decades of the record".

## Screenshots

- Before and after full-page captures for 32 routes at 1440 and 360 are stored in the session scratchpad. They were not committed because of size.
- Contact sheets and full-page previews of the homepage, `/systems/sea-cat` and `/systems/s400-triumf` were reviewed in the browser session.

## Not done or not run

- **Phase 6 (media acquisition) and Phase 7 (authentic 3D):** not started. No external asset searches, downloads or purchases. 18 of 25 dossiers have a hero still; 7 show the honest empty state.
- **Catalogue image-led rows** (BAA-UX-006) and per-route editorial recomposition beyond theming and jargon removal (BAA-UX-007). Pages are coherent and accessible but keep their existing layouts.
- **Unified search** (spec §6.3): not built. The header entry still goes to `/catalogue`.
- **Dense component typography:** 12–14 px supporting text remains in research components.
- **Not run:** Lighthouse/Web Vitals; viewports 390, 768, 1024, 1366 and 1920; 200% zoom; screen reader; cross-browser; WebGL context-loss tests.
- **Legacy tokens:** the legacy `:root` token block remains only as an inherited fallback (no route uses it). Removal is deferred to avoid touching the token test baseline mid-slice.
