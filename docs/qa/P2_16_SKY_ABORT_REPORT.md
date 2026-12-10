# P2-16 report: abandoned skies stop downloading

- **Date:** 10 December 2026
- **Branch:** `feat/p2-16-sky-abort`

## What was wrong

Checking P2-15 live, dawn, day and night showed their photographs in time, but dusk stayed on the procedural stand-in for over 6 s, though its 2K sky downloads in 2 s by itself.

Cause: a sky that was no longer wanted kept downloading. HDR skies are 4–21 MB. After a time-of-day or quality change, the old one competed for bandwidth with the one that replaced it, alongside the 4K ground scans.

## What changed

Each sky load uses its own `THREE.LoadingManager`, which is aborted when the sky is no longer wanted. The aborted fetch reports an error that the cancelled effect ignores, so the stage keeps what it shows.

## Result

Measured locally, throttled to 26 Mbit/s (about 3.3 MB/s, the speed measured against the live site) with the cache off. Akash on Cinematic, stepping Dawn, Day, Dusk, Night. The table gives the time from each click to the photographed sky:

| Time of day | Before | After |
|---|---|---|
| Dawn | 6–9.5 s | 4–6 s |
| Day | 6–9.5 s | 2–4 s |
| Dusk | 2–4 s | under 2 s |
| Night | under 2 s | under 2 s |

Evidence: `reports/p2-16/sky-switch-before-left-after-right.jpg`. It shows day at 4 s and dawn at 6 s.

**Still open:** the ground scans load through `<img>`, which cannot be aborted, and the 4K ground (32 MB) still shares bandwidth with the first skies. Loading the 4K ground only after the sky is in would shorten the first dawn and day further.

## Checks

| Check | Result |
|---|---|
| Unit tests | 349 of 350 in the full run, 350 of 350 after a rerun. The one failure was the Python PDF quarantine fixture (`slice5-fixtures`), which this change does not touch; it passed 5 of 5 when rerun alone. |
| Browser suite | 193 of 193 passed |
