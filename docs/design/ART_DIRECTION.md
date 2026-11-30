# Art Direction: Museum Light with Midnight Exhibit Stages

- **Status:** Approved (owner, 2026-11-30: "Approve, start F2"). Applied site-wide in Slice F3 (2026-11-30).
- **Tokens:** [../brand/DESIGN_TOKENS.md](../brand/DESIGN_TOKENS.md). **Brand:** [../brand/BRAND_GUIDELINES.md](../brand/BRAND_GUIDELINES.md), [../brand/LOGO_ASSET_SPEC.md](../brand/LOGO_ASSET_SPEC.md).

## Core idea

An independent digital aerospace-history museum. Reading happens on warm archival paper (`museum` theme). Objects, photographs, video and diagrams are shown on midnight navy stages (`stage` theme), the way a museum lights an exhibit case. The global shell (header and footer) is also a stage band, so the paper pages read as galleries between two dark frames.

## Theme assignment rules

- `<html data-theme="museum">` is the default for every route. No route may render legacy dark content.
- `data-theme="stage"` is used only for:
  - the site header and footer;
  - 2D/3D exhibit viewers (`System3DViewerShell`, `AkashViewerShell`, `System2DSchematic`, `Akash2DFallback`);
  - SVG diagram panels (lineage graph, country map, technology chain, research-lab taxonomy);
  - the homepage exhibit band;
  - video poster overlays.
- Artwork that keeps literal colours must sit inside a stage panel. It is listed as an exception in `tests/unit/colour-literal-guard.test.ts`.

## Composition vocabulary

| Pattern | Where |
|---|---|
| 7/5 editorial split (text, then credited photograph) | Homepage hero, dossier opening |
| One large exhibit plus a stacked column | Homepage "Explore the systems" |
| Horizontal decade rail with a heavy top rule | Homepage chronology |
| Typographic index (large numerals, ruled columns) | Homepage method section, dossier "At a glance" |
| Ruled text list (no cards) | Homepage clips and tools, dossier "Related research" |
| Full-width midnight stage | Exhibits and diagrams |
| Sticky chapter navigator | Long dossiers |

Avoid repeating the same bordered card grid in consecutive sections. Cards remain for genuinely parallel records (claims, conflicts, media items).

## Typography

- Space Grotesk 700 for display.
- IBM Plex Sans for reading: 17–20 px in heroes and editorial copy.
- IBM Plex Mono only for identifiers, dates, units and eyebrows.

The hero/dossier display scale is recorded in `DESIGN_SYSTEM.md` §6. Dense research components still use 12–14 px supporting text; raising those is the next typography pass (backlog).

## Imagery rules

- Only canonical media chosen by `selectHeroStill()` or `selectEraExhibits()`. There are no stock images and no generated documentary images.
- Every visible photograph carries attribution, photo date (event vs publication), rights and source ID close to the image.
- Reference images (`illustration` role) state that they may not show the Indian service configuration.
- A photograph appears at most once per page. The dossier gallery keeps its provenance card and points to the hero.
- Third-party video thumbnails are not shown on the homepage. Clips are listed as text records, and playback is click-to-load inside the dossier.

## Links and controls

- Links in running text are underlined (colour is never the only cue).
- Navigation uses `<Link>`, actions use `<button>`, and downloads use `<a download>`.
- Breadcrumbs appear on every non-home route.
