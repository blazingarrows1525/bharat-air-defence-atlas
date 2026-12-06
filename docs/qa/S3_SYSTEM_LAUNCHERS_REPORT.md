# Slice S3 report: a launcher per system

- **Date:** 6 December 2026
- **Branch:** `feat/s3-system-launchers` (from `main` `33981f4`)
- **Closes:** R-04 in part (see "Still open")

## What changed

The simulator's single generic truck is replaced, for every land launcher with a recorded chassis, by a procedural vehicle drawn from that chassis: wheeled (with the photographed axle count), tracked (road wheels per side), semi-trailer (with tractor, or unhitched on outrigger jacks), or a fixed ground pedestal. The mount, rails and canisters stay where they were, so the launch point does not move; rails and canister counts still come from the round's airframe record, and S1 service finishes paint the new vehicles.

| System | Chassis | Read from |
|---|---|---|
| Akash | 3-axle wheeled | Republic Day 2017 photograph |
| SPYDER | 3-axle wheeled | IDET 2025 photograph (Czech example) |
| Barak-8 (land) | 3-axle wheeled | Barak MX, Cyprus (same family, export launcher; stated in the record) |
| S-400 | 2-axle semi-trailer + 3-axle tractor | Russian reference photograph |
| Patriot | 2-axle semi-trailer, unhitched on outriggers | M901, JASDF Komatsu 2018 |
| SAMP/T | 4-axle wheeled | 14 July 2021 parade |
| HQ-9 | 4-axle wheeled | Beijing 2015 and 2009 parade photographs |
| Osa (9A33) | 3-axle (6x6) wheeled | Kapustin Yar exhibition |
| Kub (2P25) | tracked, 6 road wheels a side | Poland open-air exhibition |
| Strela-10 (9A35) | tracked, 6 road wheels a side | Tank Biathlon 2014 |
| Tunguska (2S6M) | tracked, 6 road wheels a side | Tank Biathlon 2014 |
| S-125 | fixed pedestal | Ukrainian Air Force Museum |
| S-75 | fixed pedestal | Variant text "SM-90 single-rail towed launcher" (photo is a close-up) |
| QRSAM | 3-axle wheeled, **axle count not documented** | Variant text only |

The scenery note names the chassis and links the photograph (or says it comes from the launcher record, or that the vehicle is generic). When the finish and launcher rest on the same photograph, the note says "read from the same photograph" instead of linking it twice.

## Rules enforced (validator)

- One record per system; canonical chassis; axle and road-wheel counts in range.
- A photo basis must be an approved photograph of the same system; a variant basis must quote one of that system's own launcher texts.
- `photo_read` only with a photograph; a wheeled chassis without a photograph must say `axles_documented: false`.

## Verification

- Seed validator: 14 launchers validated.
- Vitest 214/214 (3 new in `tests/unit/launcher-spec.test.ts`).
- Playwright 108 passed, 20 skipped by design, 0 failed (3 new tests × 2 viewports in `tests/e2e/s3-system-launchers.spec.ts`).
- Visual checks in the browser: Kub tracked hull with six visible road wheels; S-400 raised canisters on a trailer behind a tractor; S-125 four-rail pedestal on a cruciform base. The first tracked draft hid the road wheels inside a solid track block; fixed by drawing the upper and lower track runs.

## Still open

- No chassis recorded for SAMAR, Trishul and Project Kusha (test rig) — SAMAR and Trishul show "generic vehicle"; their variant texts do not name a chassis and no launcher photograph is in the archive.
- Naval launchers and ships are unchanged (one generic hull); shoulder launches unchanged.
- Vehicles are blocky procedural shapes: no cab glazing detail, no stowed-radar or crew equipment. Dimensions are proportional, not cited.
