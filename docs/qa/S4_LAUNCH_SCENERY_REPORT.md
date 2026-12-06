# Slice S4 report: launch-site scenery

- **Date:** 6 December 2026
- **Branch:** `feat/s4-launch-scenery` (from `main` `94342ab`)
- **Closes:** R-05 in part, R-13 (see "Still open")

## What changed

| Part | Change |
|---|---|
| Relief | A 1.2 km near-field ground patch around land launchers: flat within 60 m of the pad, gently rolling beyond (2–9 m by biome; the exhibition apron stays flat), back to zero at the edge. Its texture coordinates are computed from world position so it meets the far ground with no seam (`domain/launch-scenery.ts`). |
| Vegetation and rocks | Seeded instanced bushes, trees, grass tufts and rocks per biome (none on the apron), denser near the pad; 40 % of the count at Standard quality; shadows only at Cinematic. Same layout on every visit. |
| Structures | Two shelters, a generator, a lighting mast and a low berm beside the pad. Generic and representative: no layout of any real site or unit. |
| Lighting | The sky's environment light outweighed the sun and bleached every biome and ship hull to a pale blue-grey. Measured on the proving ground: rendered ground 223,217,201 against a tan texture averaging 181,153,111; with the environment light off it was 113,87,49. Daytime environment light is now 0.1 (was 0.35); dawn 0.16 and dusk 0.15 (was 0.30 and 0.28) with their sun and sky fill unchanged; night unchanged. Daytime sun 1.6 (was 2.4), sky fill 0.5 (was 0.95). |
| Ships (R-13) | Naval launches now default to the naval deck (the default check looked for a platform called "ship", which never matched, so Barak-8 opened on the coastal range standing on the sand). Ships are offered only the naval deck and the coast, with the shoreline behind the ship; land launchers are no longer offered the naval deck. Ship paint is less metallic. |

Not added: ambient wind-blown dust. The project's direction rule 5 ("motion answers an action; no ambient decoration") excludes it; dust stays tied to the launch itself.

## Evidence

- `reports/scenery-s4/biomes-after.jpg`: proving ground, coastal range, scrubland, highland, exhibition apron, Barak-8 at sea.
- `reports/scenery-s4/scrubland-before-after.jpg`: the live site (left) and this branch (right).
- `reports/scenery-s4/time-of-day-new-vs-live.jpg`: dawn, dusk and night, this branch (top) against the live site (bottom).

## Performance

Uncapped frame rate in headless Chrome on the local GPU (ANGLE/Direct3D, NVIDIA RTX 3060 Laptop), 3-second samples, this branch against the live site without S4:

| Window | Page | Cinematic (S4 / live) | Standard (S4 / live) |
|---|---|---|---|
| 1440×900 | Akash | 520 / 419 | 836 / 591 |
| 1440×900 | VSHORADS | 967 / 778 | 1,727 / 1,741 |
| 1440×900 | S-400 | 903 / 884 | 1,613 / 1,528 |
| 390×844 @3x | Akash | 535 / 551 | 817 / 735 |
| 390×844 @3x | S-400 | 881 / 901 | 1,617 / 1,650 |

No measurable cost on this GPU. The "phone" row is only a phone-sized window on the same laptop GPU: **performance on a real phone was not measured.** The added load is one 12,321-vertex ground patch and at most about 1,300 instances in four or five draw calls.

## Verification

- Vitest 218/218 (4 new in `tests/unit/launch-scenery.test.ts`: flat pad, zero at the edge, bounded and deterministic, apron flat).
- Playwright 112 passed, 20 skipped by design, 0 failed (2 new tests × 2 viewports in `tests/e2e/s4-launch-scenery.spec.ts`).
- Typecheck and lint clean.

## Still open

- Night is near-black on the live site and on this branch alike (the launcher is hard to see); a night lighting pass is needed.
- No height-map level of detail beyond the 1.2 km patch; distant ground is still the flat plane and ridge ring.
- Vegetation and structures are simple low-poly shapes; no photogrammetry or splats.
- Naval scenes still use one generic hull.
