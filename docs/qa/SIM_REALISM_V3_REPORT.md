# Launch simulator realism, pass 3: photographed skies and scanned ground

- **Date:** 9 December 2026
- **Branch:** `feat/sim-photo-environment` (from `main` `0aa21a5`)
- **Approved by the owner:**
  - four CC0 pure-sky HDRIs at 2K, 4K and 8K;
  - five CC0 ground scans at 2K and 4K, each with colour, normal, roughness and displacement maps;
  - all from Poly Haven, with names and sizes listed before download.

## Files

- **Downloaded:** 52 files, 634.6 MB. Every file matched Poly Haven's published MD5 checksum.
- **Register:** source URL, size, checksum and location of each file in `docs/research/SIM_ENVIRONMENT_ASSETS.csv`.
- **In the site** (`apps/web/public/simulator/`, 38 files, 307 MB):
  - the 2K and 4K skies;
  - the 2K and 4K colour, normal and roughness maps.
  - Standard quality loads 2K, Cinematic loads 4K, and only when the 3D launch stage is opened, for the chosen time of day and biome.
- **Kept local, not deployed:**
  - **8K skies** (65–81 MB each): too heavy for visitors to download, and several exceed GitHub's 50 MB warning size.
  - **Displacement maps:** the terrain mesh has about 11 m between vertices, far too coarse to use centimetre displacement. The normal maps carry that relief instead.
- **Spare scan:** `sandy_gravel_02` is placed but not yet assigned to a biome.
- **Server bundles:** no server function's file trace includes these assets, which keeps the functions under the 250 MB limit.

| Use | Asset |
|---|---|
| Dawn sky | Qwantani Dawn (Pure Sky) |
| Day sky | Kloofendal 43d Clear (Pure Sky) |
| Dusk sky | Qwantani Dusk 2 (Pure Sky) |
| Night sky | Qwantani Night (Pure Sky) |
| Proving ground | Dry Ground 01 |
| Coastal range | Coast Sand 01 |
| Scrubland | Grass Ground |
| Highland | Rocky Terrain 02 |

## How they are used (`apps/web/src/domain/photo-environment.ts`, `LaunchSimulatorScene.tsx`)

- **Sky.** The HDRI becomes the background and the image-based light.
  - **Brightness** is normalised per time of day, so exposure and bloom keep working.
  - **The sun:**
    - its direction is measured from the brightest 0.05% of pixels;
    - the sky is rotated so that sun sits on the time of day's design bearing, which the camera framings were composed around, keeping the photograph's own sun height;
    - the scene's sun light, shadows and smoke lighting use that direction.
  - **The sun disc** is clamped after the measurement. The directional light already carries the sun, and the clamp stops bloom washing the frame white.
  - **Haze:** the colour just above the photograph's horizon becomes the fog colour.
  - **At night** the existing representative moonlight key light is kept.
  - **Fallback:** the procedural sky stays until the file loads, or if it cannot load.
- **Ground.** The 1.2 km patch around the launcher uses the biome's scan.
  - **Relief and roughness:** the scan's normal and roughness maps, on a second UV set in world metres (4 m tile, 6 m for highland).
  - **Colour:** mixed at two scales to hide tiling, then tinted halfway towards the far ground's colour.
  - **Fade:** the scan fades into the existing far ground between 350 m and 600 m, so there is no seam.
  - **Filtering:** anisotropic filtering keeps it sharp at low angles.
  - **Exhibition apron and the naval deck** keep their procedural surfaces.
- **Credit.** The simulator's scenery note now names the sky and ground photographs and Poly Haven, and says they are generic photographs, not of any launch site.

## Results

Evidence in `reports/sim-realism-v3/`:

- `photo-environment-after.jpg`: day, dusk, night and dawn on the pad, scrubland, highland, proving ground, ignition and climb;
- `climb-before-after.jpg`;
- `photo-environment-first-pass.jpg`: the first attempt, before the sun clamp and rotation.

Mean luminance of the frame (0–255), Akash stage, 1440 px:

| Frame | Before (pass 2) | First photo attempt | After |
|---|---|---|---|
| Day pad | 182.5 | 179.1 | 132.7 |
| Climb, T+4.9 s | — (washed sky) | 222.3 (frame nearly white) | 143.1 (deep blue sky, sunlit trail) |
| Night pad, centre | 16.1 | 14.1 | 17.2 |

## Frame rate (opt-in probe, Pixel 5 emulation, CPU 4×, host GPU)

| Launch phase | Pass 2 | After |
|---|---|---|
| Standard | 69.6 fps | 135.7 fps |
| Cinematic | 36.2 fps | 77.8 fps |

The photographed background is cheaper to draw than the procedural sky shader it replaces. Raw numbers are in `fps-after.txt`.

## Still not done

- **Night ground** stays very dark; the launcher reads, the ground does not.
- **No more HDRIs:** one sky per time of day. More variety (overcast, haze) would need further downloads.
- **8K ground textures** were not downloaded. Their sizes were not listed for approval.
- **Real-phone frame rate** is still unmeasured.
