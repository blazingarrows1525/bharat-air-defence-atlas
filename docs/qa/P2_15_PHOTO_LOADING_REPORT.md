# P2-15 report: photographs load smallest first

- **Date:** 10 December 2026
- **Branch:** `feat/p2-15-photo-ladder`

## What was wrong

**Live, the stage spent many seconds on the procedural stand-in.** Checking P2-13 on the live site showed a flat pale grey ground for every time of day, and a dusk darker than night: frames from the stand-in sky and ground, not the photographs.

- **Asset sizes:** Cinematic quality on a wide canvas loads the 4K set, about 32 MB of ground scans and a 17–21 MB sky. Locally these load at once; over a real connection they take many seconds.
- **The sky:** waited for the 4K file before showing anything.
- **The ground:** switching quality threw away the 2K scans already on screen and showed the stand-in until the 4K scans arrived.
- **Time-of-day switches:** each switch fell back to the stand-in sky until the new 4K sky had downloaded.

## What changed

- `photoLoadLadder(res)` returns the order to fetch a set: 2K and then 4K when 4K is wanted.
- **Sky:** shown at 2K first; the 4K sky replaces it when it arrives, and the smaller one is then freed.
- **Ground:** the scans on screen stay until the next set has loaded; a replaced set is freed after the render that swapped it out.
- No new assets: the 2K files already ship with the site.

## Result

Measured locally with the connection throttled to 50 Mbit/s and the cache off (Akash, Highland, desktop):

| Moment | Before | After |
|---|---|---|
| After choosing Cinematic | Stand-in ground for 6–8 s (luminance 123) | Photographed ground in every frame; 4K replaces 2K at about 10 s |
| After switching to Dusk | Stand-in sky for 3–4 s (luminance 18, darker than night) | Dusk photograph within 1 s (luminance 32) |

Evidence: `reports/p2-15/throttled-load-before-left-after-right.jpg`.

## Checks

| Check | Result |
|---|---|
| Unit tests | 350 of 350 passed (new: `p2-15-photo-ladder.test.ts`, which also checks every file on the ladder ships) |
| Browser suite | 193 of 193 passed |
