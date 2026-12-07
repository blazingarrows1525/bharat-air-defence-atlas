# Night lighting report (open item from S4)

- **Date:** 7 December 2026
- **Branch:** `feat/night-lighting` (from `main` `c55e4e0`)
- **Problem:** night launches rendered near-black and the launcher could not be seen (S4 report, "Still open").

## Cause

The scene's only key light followed the sun. At night the sun sits 12° below the horizon, and the light was clamped to 20 m above the ground at about 200 m out. It therefore skimmed the ground from about 6°, lighting almost nothing from above. The night sun intensity was also only 0.12.

## Change

| Setting (night only) | Before | After |
|---|---|---|
| Key light direction | the sun's (−12°, clamped to a ~6° graze) | a separate night key at 32° elevation, azimuth 70° |
| Key light intensity | 0.12 | 0.45 (colour unchanged, #9db4d6) |
| Sky fill (hemisphere) | 0.12, #3a4a66 | 0.3, #4a5d80 |
| Environment light | 0.05 | 0.08 |
| Exposure | 0.7 | 0.8 |

- **Sky:** the sky, stars and the sun's own position are unchanged.
- **Smoke:** smoke shading now takes its lit side from the same key light. By day that is the sun, as before.
- **The night key is a representative moonlight**, placed for readability. It is not an astronomical moon position for any date or place.

## Measurements

Measured on the Akash 3D launch stage at 1440 px, local production build. Luminance runs 0 to 255; "centre" is the middle ninth of the frame, where the launcher stands.

| Time | Mean before | Mean after | Centre before | Centre after |
|---|---|---|---|---|
| Night | 17.7 | 26.3 | 5.4 | 16.1 |
| Dusk | 79.4 | 79.4 | 41.1 | 41.1 |
| Day | 182.5 | 182.5 | 165.6 | 165.6 |

- **Night:** the launcher, its rounds, the lighting mast and the shelters are now visible. The frame still reads as night: 64% of pixels stay below 20.
- **Dawn, day and dusk:** unchanged; the frames are identical.

Evidence is in `reports/night-lighting/`: `night-before-after.jpg` (before on top) and `luminance.txt`.

## Verification

- Lint and typecheck are clean.
- Playwright: see the PR. The simulator specs (S1 to S5, F8, F11, F14) run on desktop and phone.
- No automated brightness test was added, because headless WebGL output varies between machines. The numbers above come from the same capture before and after.
