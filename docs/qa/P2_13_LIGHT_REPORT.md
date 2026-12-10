# P2-13 report: dawn, dusk and night light

- **Date:** 10 December 2026
- **Branch:** `feat/p2-13-light`

## What was wrong

Captured on the Akash stage (Highland, Cinematic, opening shot):

- **Dawn and dusk were darker than night.** Ground luminance (lower-left ground, 0-255) was 23.5 at dawn and 19.7 at dusk, against 28 at night. With the sun 6° and 2.5° up, the ground got almost no direct light. The sky fill (0.55 and 0.45) was far weaker than the boosted moonlight that P2-4 gave the night.
- **At night, stars bloomed into soft blobs and the labels into a white glare.** The night bloom threshold (0.85) sat below the stars' and labels' brightness, so they bloomed as well as the exhaust.

## What changed

| Setting | Before | After |
|---|---|---|
| Dawn sky fill | 0.55 | 0.9 |
| Dawn photographed-environment gain | 1.4 | 2.0 |
| Dusk sky fill | 0.45 | 0.9 |
| Dusk photographed-environment gain | 1.4 | 2.2 |
| Night bloom threshold | 0.85 | 1.2 (exhaust glow unchanged) |

After the change only the exhaust blooms at night.

## Result

| Time | Ground luminance after |
|---|---|
| Night | 27.9 |
| Dusk | 31.8 |
| Dawn | 33.6 |
| Day | 50.8 |

Night is now the darkest and day the brightest, with dawn and dusk between.

Evidence in `reports/p2-13/`:
- `times-of-day-after.jpg`.
- `night-bloom-before-left-after-right.jpg`: stars and labels crisp, exhaust glow unchanged.

**Seen once, not reproduced:** one capture that switched Dawn then Day straight away showed the Highland ground pale blue-grey (luminance 123). Repeating the sequence, with waits of 3.5 and 6 s, gave the normal green ground (luminance about 51). It looks like a frame caught while the day sky photograph was still loading. It is recorded here and will be watched for in later captures.

## Checks

| Check | Result |
|---|---|
| Unit tests | 348 of 348 passed |
| Browser suite | 193 of 193 passed |
