# P2-4 report: launch sites

- **Date:** 9 December 2026
- **Branch:** `feat/p2-4-sites`
- **Closes:** P2-08 (site reads empty), P2-09 (ships static on flat water), P2-11 (night ground black). P2-12 (more skies) is waiting for download approval.

## What changed

**Vegetation and rocks.** New in `apps/web/src/components/site-flora.ts`: ten procedural models.

| Group | Models |
|---|---|
| Rocks | boulder, slab, cluster |
| Plants | round shrub, sparse shrub, grass tuft, umbrella-crowned tree, broadleaf tree, conifer, palm |

- **Build:** each model is one geometry with vertex colours, drawn instanced, with a small per-instance tint.
- **Per biome:** every natural biome has at least three plant models and all three rock models:

  | Biome | Plants |
  |---|---|
  | Proving ground | sparse shrubs, grass, umbrella trees |
  | Coastal range | palms, broadleaf trees, round shrubs, grass |
  | Scrubland | round and sparse shrubs, grass, umbrella and broadleaf trees |
  | Highland | grass, sparse shrubs, a few conifers, mostly rock |

- **Placement:** trees stand back from the pad, and nothing grows on the battery site.
- **Exhibition apron:** it is paved, so it has no vegetation.

**Crew.**
- Six generic figures stand at the battery site in three poses: at ease, pointing, and with binoculars.
- All stand at least 40 m from the launcher, checked by a unit test; the nearest is 45 m.
- The note says the crew are generic, not this system's people.

**After launch (land, near-ground ignition, and shoulder backblast):**
- **Scorch:** a scorch mark with a ragged edge and radial streaks darkens in over 1.5 s where the exhaust meets the ground.
- **Dust:** 260 particles in the biome's ground colour spread from there along the ground.
- **Heat haze:** Cinematic only. A refracting, rising shimmer over the pad for about 6 s.
- All of these follow the flight clock, so pause, scrub and replay are exact.

**Default scenery from evidence.** `apps/web/src/domain/site-biome.ts` replaces the old rule, which matched substrings of the system name (NP-15).
- **How it chooses:** the default biome is chosen from the system's approved claims about where it was fired or serves. The place is never shown.
- **On the page:** the note cites the claims and says "the scene is generic, not that place". With no record, it says so.
- **What isn't evidence:** words that describe a target or threat. Barak-8's "sea-skimming missiles" and Kusha's "high-altitude threat" are not evidence of where those systems were fired.

| Default | Systems |
|---|---|
| Coastal range | VL-SRSAM, QRSAM, VSHORADS, SPYDER, Osa (9K33), Igla, Kusha |
| Highland | Akash (clm_akash_018, high-altitude trials) |
| Proving ground, with evidence | SAMAR, S-125, Strela-10 (firings in desert country) |
| Proving ground, "no record" | the rest |

**Ships.**
- **Motion:** pitch, roll and heave run on the clock and scale with the wind setting (calm × 0.5, strong × 1.8). Reduced motion turns them off.
- **Launcher and round:** the ship, its launcher and cells move together, and the round rides the deck until it leaves the launcher.
- **Wake:** a turbulent wash, both Kelvin arms at about 19.5°, foam that streams aft, and fading over about 400 m.
- **Bow:** a foam wave along the hull and a fine spray.
- **Water:** the normal map is sampled twice at different scales and rotations, so its repeat doesn't show.

**Night.**
- The moonlight and sky fill are raised.
- The photographed night sky is drawn about four times darker, with a matching gain, so its light on the ground is unchanged while the sky reads as night.

**Ground tiling.** The near ground's photo scan (colour, normal and roughness) uses texture sampling without a visible repeat: per-region offsets blended by a smooth noise field.

## Measurements

**Night.** The pad view, Standard quality, measured on 8-bit luminance:

| Pad | Ground centre (target ≥ 30) | Sky, top band | Pixels below 20 |
|---|---|---|---|
| Akash (highland) | 30.4 | 8.9 | 28.1% |
| S-400 (proving ground) | 62.5 | 8.4 | 31.4% |
| SPYDER (coastal) | 52.7 | 15.4 | 24.5% |
| Barak-8 (ship) | 33.9 | 22.6 | 61.9% |

- **Ground target (≥ 30):** met on all four pads. Before this slice the Akash pad measured 3.2.
- **"≥ 55% of pixels below 20":** met only for the ship view. In the land pad views the ground fills most of the frame, so a readable ground (≥ 30) and that pixel share cannot both hold.
- **Evidence it still reads as night:** the sky band measures 8 to 23, with stars; see `reports/p2-4/night.jpg`.
- **Proposed revision:** restate the criterion as "sky band below 20 and ground centre at least 30".

**Ground repetition.** This is the strongest repeat correlation in the ground band about 50 m from the camera; a visible tile repeat would show as a clear peak.

| Pad | Before | After |
|---|---|---|
| S-400 | 0.029 | 0.023 |
| Akash | 0.026 | 0.081 at 12 px (local texture, not a tile period) |

No tile repeat is visible at this distance either before or after. The anti-tiling change mostly matters closer to the ground and under wider lenses.

**Frame rate.**

| Profile | Standard launch | Cinematic launch |
|---|---|---|
| Desktop | 289.9 fps | 295.4 fps |
| Phone | 294.7 fps | 288.6 fps |
| Phone, CPU 4× | 141.7 fps | 39.0 fps |

All are above the 30 fps target. In the phone CPU 4× Cinematic run the stage stepped itself down to Standard, as designed for slow devices.

## Software rendering fallback

The first CI run of this slice (PR #35) failed with simulator tests timing out. CI draws WebGL on the CPU (SwiftShader), and its frame rate fell so far that time-based tests could not finish.

Measured locally under SwiftShader:
- The **photographed HDR sky** was the heaviest pass: removing it lifted the ship scene from 2.3 to 12.9 fps.
- **Resolution, ship motion and the ship model** barely mattered.

A browser without graphics acceleration (SwiftShader, llvmpipe and similar) is now detected when the stage opens. The stage then:
- draws at 0.6 resolution;
- uses the computed sky instead of the photograph;
- leaves out vegetation, crew, wake, dust and the ground scans;
- says so on the page ("This browser is drawing 3D without graphics acceleration, so the scenery is simplified …").

GPU visitors are unaffected.

| Stage, under SwiftShader | Live site before P2-4 | P2-4 with the fallback |
|---|---|---|
| Ship (VL-SRSAM) | 4.1 to 4.9 fps | 11.9 fps |
| Akash | 1.5 to 1.6 fps | 3.7 fps |
| S-400 | | 4.8 fps |

## Evidence

In `reports/p2-4/`:
- `sites-day.jpg`: pads for Akash (highland), S-400 (proving ground) and SPYDER (coastal), plus the Akash pad 7 s after launch with the ground cloud.
- `night.jpg`: four pads at night.
- `ship-motion-wake.jpg`: VL-SRSAM's ship 4.6 s apart, with bow foam and spray.

## Tests

- **`tests/unit/p2-4-sites.test.ts`** checks four things:
  - the default biome from evidence, with citations, including the target and threat exclusions;
  - three or more plant and three rock models per biome;
  - every model built with vertex colours and within budget;
  - the crew stand at least 40 m from the launcher.
- **`tests/e2e/p2-4-sites.spec.ts`** (desktop and phone) checks three things:
  - Akash defaults to highland and cites its claim;
  - S-400 says there is no record;
  - a ship launch shows no biome note.

Full run: type-check and lint clean; Vitest 318 of 318; Playwright 169 passed, 33 skipped, 0 failed.

## Still open, and needing approval

- **More photographed skies** (overcast, haze, high-altitude clear, monsoon) and **CC0 scanned vegetation and rock models** would raise realism further. Both are downloads from Poly Haven (CC0), so they need your approval of the file list and sizes first.
- **Heat haze** is subtle and hard to show in a still frame. It is Cinematic only, because it costs an extra render pass.
- **No spray where the plume meets the sea:** the plumes modelled here do not reach the water, so none is drawn.
