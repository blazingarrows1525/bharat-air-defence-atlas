# P2-11 report: realism pass (soft smoke, launcher shots, horizon)

- **Date:** 10 December 2026
- **Branch:** `feat/p2-11-soft-smoke`
- **Closes:** P2-07 (the remaining "true depth-texture soft particles") and NP-20 (land launchers read as simple boxes at normal viewing distance).
- **Advances:** R-05 (far-field terrain).

## Soft smoke (P2-07)

In Cinematic and Ultra, a half-resolution depth pre-pass records the solid scene every frame: ground, launcher, ship and sea. It hides everything that does not write depth (smoke, glare, labels, lines) and does not re-render shadows.

Every launch-cloud, trail, dust and burst puff then fades as it meets that surface, over 0.6 of its own size. Smoke settles onto the ground, deck and sea instead of being cut by the depth test. Standard is unchanged.

- **Is it working:** a debug build that tinted faded smoke red showed the fade engaging where the launch cloud touches the ground at the pad (`reports/p2-11/soft-fade-debug-akash.png`).
- **How visible it is:** from the director's camera angles little of the cloud touches a surface, so the paused, same-moment comparison changes little (`reports/p2-11/soft-before-left-after-right.jpg`: Akash, Barak-8, S-400 at 0.5-1.5 s).
- **Frame rate:** no measurable cost (Akash launch, RTX 3060 laptop).

| Run | Cinematic | Ultra |
|---|---|---|
| Desktop | 290.9 fps | 252.8 fps |
| Phone, CPU 4x | 50.4 fps (Standard 112.2) | not offered |

## Launcher opening shots (NP-20)

The detailed launchers from P2-3 were filmed from about 38 m, and P2-6's 35 mm lens limit widened the shot further. Vehicles filled a small part of the frame and read as boxes.

| Launch type | Before | After |
|---|---|---|
| Inclined land (QRSAM, SPYDER, SAMAR, Akash, Kub, Osa) | Wide shot | Three-quarter rear view through a 50 mm lens; the distance frames the launcher and its load (frame height max(12, 2L + 7) m) |
| Vertical land (S-400, HQ-9, SAMP/T, Patriot) | Low camera at a distance | Low camera brought closer |
| Inclined ship (Trishul, M-1 Volna, Osa-M) | Hull filled the foreground | Same beam shot as vertical cells |

Before and after: `reports/p2-11/launcher-shots-before.jpg` and `reports/p2-11/launcher-shots-after.jpg`.

## Horizon (R-05)

The far horizon was one ring of smooth sine waves in a single grey, so it read as a band.

| | Before | After |
|---|---|---|
| Ranges | One | Three, at 1, 1.45 and 2.1 times the horizon radius |
| Profile | Smooth sine waves | Ridged harmonics with seeded phases: sharp crests, rounded valleys, no seam around the circle |
| Shape | One step from ground to crest | Four rows from foothill to crest |
| Colour | One grey | Ground colour at the foot to rock at the crest |
| Depth | Scene fog, which flattened the colours | Fog off for the hills; each range gets its own haze toward the sky colour (25%, 40%, 55%) |

- **What it gained:** the ranges now layer back with irregular crests (`reports/p2-11/horizon-highland-before-top-after-bottom.png`).
- **Honest limit:** from the low opening camera they sit only a few degrees above the horizon and stay pale, so the gain is modest.
- **Follow-up (P2-12):** the darker strip just below the hills was the far ground plane, not the hills. The photographed ground near the pad is tinted only halfway toward the far ground's colour, so the two met as a strip. The far plane (and the far-texture edge of the near patch) is now tinted the other half toward the scan's average colour, so both meet at their geometric mean once the scan loads (`reports/p2-11/far-ground-tint-before-after.png`: Highland and Scrubland, before above after).

## Test change

`p2-6-cinematography.spec.ts` now waits for a label to appear rather than expecting one in the first few seconds. In the closer opening shot the Akash "Launch point" label has no space clear of the missile, so it correctly stays hidden until the camera follows the flight. The no-overlap check is unchanged.

## Checks

| Check | Result |
|---|---|
| Unit tests | 348 of 348 passed |
| Browser suite (includes P2-6 lens range, shake timing and label overlap) | 193 of 193 passed |
| Type check, lint, production build | clean |
