# P2-18 report: the stand-in ground has the scan's colour

- **Date:** 10 December 2026
- **Branch:** `feat/p2-17-smoke-sort` (shipped with P2-17)

## What was wrong

**Live, the procedural stand-in ground is on screen until the 2K scans arrive.** That is up to 19 s on a slow line, measured live on 10 December with a request log. For Highland it was a pale blue-grey (ground luminance 79). The photographed ground that replaces it is olive green (51), so visitors saw a large colour jump.

## What changed

- **Recorded colours:** each biome in `PHOTO_GROUND` now records its scan's average colour (`mean`). It is read from the shipped 2K colour map at the same 32 × 32 size the simulator measures.
- **Far ground:** until the scans load, the far-ground tint uses this recorded colour. It already used the scan's measured colour once the scan was in.
- **Near ground:** the near stand-in takes the same tint, so near and far ground both start at the colour they will have once the photograph is in.

## Result

With every ground scan blocked locally, which leaves only the stand-in, the Highland stand-in reads olive at luminance 60, close to the loaded photograph at 51. Before, it was pale grey at 79.

Evidence: `reports/p2-18/standin-live-before-local-after-loaded-photo.jpg`. Left to right:
- the live stand-in before this change;
- the stand-in after;
- the loaded photograph.

The stand-in is still smoother than the scan, because it has no photographed detail. Its colour now matches.

## Checks

| Check | Result |
|---|---|
| Unit tests | 354 of 354 passed (new: `p2-18-standin-ground.test.ts`) |
| Browser suite | 193 of 193 passed |
