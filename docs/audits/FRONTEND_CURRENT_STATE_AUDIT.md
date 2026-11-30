# Frontend Current-State Audit (Gate 0 for Slices F3–F5)

- **Date:** 2026-11-30
- **Baseline:** `main` @ `f4e325a5c2e9d412cfe171104b7f48ae50b8dba0` (F1 + F2 merged). Clean working tree, in sync with `origin/main`.
- **Scope:** every public page route, generated from `apps/web/src/app`: 31 page routes, 38 API routes. Dynamic routes were sampled with real records.
- **Companion documents (not repeated here):**
  - [FRONTEND_EXPERIENCE_AUDIT_2026-11-30.md](./FRONTEND_EXPERIENCE_AUDIT_2026-11-30.md)
  - [VISUAL_AND_INTERACTION_BASELINE.md](./VISUAL_AND_INTERACTION_BASELINE.md)
  - per-route state: [ROUTE_VISUAL_MATRIX.csv](./ROUTE_VISUAL_MATRIX.csv)
  - control inventory: [../frontend/INTERACTION_AND_LINK_MAP.csv](../frontend/INTERACTION_AND_LINK_MAP.csv). This is kept in `docs/frontend/` to avoid a duplicate copy.

## Tooling used

- Claude Code CLI 2.1.316; `gh` (authenticated).
- In-app browser and Playwright (local Chrome) for screenshots.
- Python/PIL contact sheets; Node scripts for scans.
- Context7, Figma and Vercel MCPs are available but were not needed. No Figma file is connected, and no deployment was requested.

## Baseline checks (before any F3 edit)

The F2 merge commit's build and tests were green on 2026-11-30 (PR #2: verify CI pass, 111/111 Vitest, 13/13 e2e).

## Screenshot evidence (before)

- 32 routes captured full-page at 1440×900 and 360×800 from the `f4e325a` production build. Remote images were blocked for determinism, so heroes show the honest tombstone.
- Stored in the session scratchpad, not the repository (about 64 PNGs, too large to commit). Contact sheets were reviewed in-session.

## Findings (severity, then acceptance)

| ID | Sev | Finding | Acceptance |
|---|---|---|---|
| G0-01 | P0 | 29 of 32 routes rendered legacy dark content under the navy header/footer: a hybrid theme patchwork (F2 known debt) | Every route reports `data-theme="museum"` and passes axe |
| G0-02 | P0 | Public headings exposed internal spec references ("Section 23.4 ·", "THREAT_MODEL THR-04") on 16 routes and in 8 components (30 strings) | No `Section NN` string in UI copy |
| G0-03 | P1 | Homepage lower half: release-jargon heading, hardcoded "3 Guided Trails", four hardcoded teaser event IDs, architecture-stage cards with factual bodies not linked to claims | Sections derived from canonical services; no hardcoded IDs or counts |
| G0-04 | P1 | Catalogue: hardcoded "22 / 22" sentence and a stale "Release 2 contains…" empty state | Counts come from `getCoverageSummary()` |
| G0-05 | P1 | Dossier opening: four badges, alias chips, six cross-link pills and a rubric strip before the object; no breadcrumb; no chapter navigation | Breadcrumb, object-first opening, chapter navigator |
| G0-06 | P1 | Variant `role="tab"` without tabpanel, `aria-controls`, roving tabindex or arrow keys | Full WAI-ARIA tabs pattern, keyboard e2e |
| G0-07 | P1 | `aria-labelledby="correction-heading"` on the dossier correction section referenced a non-existent ID (broken accessible name) | Valid label |
| G0-08 | P2 | Single-still dossiers rendered the same photograph twice (hero + gallery) | Gallery keeps provenance and links to the hero instead of repeating the image |
| G0-09 | P2 | No breadcrumbs on list routes; detail routes had only "← Back" links | Breadcrumb on every non-home route |
| G0-10 | P2 | Brand kit incomplete (stacked, monochrome and light/dark lockups; clear space; social image) | Files plus spec |
| G0-11 | P2 | `/sources` filter collapses to one word per line at 360 px (pre-existing; `flex-1` basis 0) | Filter readable at 360 px |
| G0-12 | P2 | No automated guard against new colour literals | Unit test |

## 3D and media truth (unchanged since F2 audit)

- 26 register rows, all procedural or in-house. No GLB/GLTF on disk. Acquisition `not_started`.
- 29 media records; 18 of 25 dossiers have a hero-eligible still.
- Labels remain honest. No new assets were added in F3–F5, and no external asset searches were run (Phase 6/7 not started; see report).
