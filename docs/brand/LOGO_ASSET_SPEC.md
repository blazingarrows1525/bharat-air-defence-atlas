# Logo Asset Specification: Open Folio (Round 2)

- **Status:** Round 2 complete (2026-11-30). The owner approved Concept C, Open Folio.
- **Sources:** `docs/brand/logo/*.svg` (editable vector, with `<title>`/`<desc>`); runtime component `apps/web/src/components/BrandMark.tsx`; favicon `apps/web/src/app/icon.svg`; social card `apps/web/src/app/opengraph-image.tsx`.

## Files

| File | Use |
|---|---|
| `symbol-light.svg` / `symbol-dark.svg` | Mark only, on paper / on midnight |
| `symbol-mono-black.svg` / `symbol-mono-white.svg` | Single-colour reproduction (print, embossing, watermark) |
| `lockup-horizontal-{light,dark,mono-black,mono-white}.svg` | Primary lockup: mark + wordmark + "INDEPENDENT ARCHIVE" descriptor |
| `lockup-stacked-{light,dark,mono-black,mono-white}.svg` | Square-ish placements (posters, slide covers, exhibition screens) |
| `favicon.svg` | Simplified 32 px tile: solid left page, outlined right page, trajectory |
| `apps/web/src/app/opengraph-image.tsx` | 1200×630 social preview, generated with no photograph and no counts |

## Construction and geometry (64-unit symbol grid)

- Left page: solid quadrilateral (6,20)–(30,24)–(30,56)–(6,52).
- Right page: outlined quadrilateral (34,24)–(58,20)–(58,52)–(34,56), stroke 3.5.
- Trajectory: cubic curve from (32,50) to (58,8), stroke 4.5, round cap, accent colour.
- The 4-unit spine gap between the pages is the base unit **x**.

## Clear space and minimum size

- **Clear space:** at least **2x** (8 units at the 64-unit grid, i.e. 1/8 of the symbol height) on every side of the symbol or lockup. Nothing (text, image edge or rule) may enter this zone.
- **Minimum size:** symbol 20 px on screen and 6 mm in print. Below 20 px use `favicon.svg`. Horizontal lockup 160 px wide; stacked lockup 120 px wide.
- **Colours:**
  - On paper: ink `#12283B`, accent `#C8661A`. The accent is 3.43:1 on `#F3F0E7`, which passes the non-text threshold.
  - On midnight: ink `#FFFFFF`, accent `#F28C28` (7.18:1 on `#071A2B`).

## Do and don't

- **Do** use the supplied files unmodified; place the mark on paper, white, midnight or black only; keep the descriptor "INDEPENDENT ARCHIVE" with the full lockup in formal contexts.
- **Don't** recolour the trajectory red or green, add glow, chrome, gradients or shadows, place the mark in a shield, roundel, star or flag, add reticles or radar sweeps, rotate or skew it, or set the wordmark in another typeface.
- **Don't** pair the mark with the State Emblem, service crests, insignia or any government logo.

## Small-size check

The Round 1 legibility sheet (16/24/48/128 px on paper and midnight) is recorded in `LOGO_CONCEPT_EVALUATION.md`. The Round 2 files keep the same geometry, so that result still applies. The favicon variant exists because the outlined right page thins out at 16 px.
