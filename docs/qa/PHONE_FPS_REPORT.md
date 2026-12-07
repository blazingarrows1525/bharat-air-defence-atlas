# Phone frame-rate report: launch simulator

- **Date:** 7 December 2026
- **Branch:** `feat/phone-fps` (from `main` `944311c`)
- **Open item:** S4 set a goal of at least 30 fps on a mid-range phone at "Standard" quality, but phone frame rate had never been measured.

## Method

There is no physical phone here, so this is an emulation, not field data:

- **Device:** Chrome's Pixel 5 emulation (393 × 727 viewport, touch, Chrome's mobile user agent).
- **CPU:** throttled 4× with the Chrome DevTools Protocol (`Emulation.setCPUThrottlingRate`) to approximate a mid-range phone.
- **GPU:** the host's NVIDIA RTX 3060 Laptop GPU (Direct3D 11 through ANGLE). **GPU cost is therefore not represented:** a real phone GPU will be slower at fill-heavy settings (Cinematic's post-processing and 2× pixel ratio).
- **Counting:** frames counted with `requestAnimationFrame` over 8 s, once with the Akash stage idle on its launcher and once from "Launch" onward.
- **Probe:** `tests/e2e/perf-sim-fps.spec.ts`, opt-in with `PERF=1`, never in CI.

## Finding and fix

A CPU profile of a throttled launch showed:

- 20.5% of samples in the terrain value-noise function (`terrainHeight`);
- about 11% in `computeVertexNormals` and buffer-attribute work.

The cause: S4's near-field ground patch (`NearTerrain`, 110 × 110 segments, 12,321 vertices, three noise octaves each) was rebuilt on **every render** of the scene. Its memo depended on a `plane` object that the parent creates afresh on each render, and the scene re-renders repeatedly during a flight. The memo is now keyed on the plane's numbers. After the fix the profile shows no terrain or normal computation during flight, and the throttled CPU has idle time (10% of samples).

## Results (frames per second; worst frame in ms)

| Run | Before: idle | Before: launch | After: idle | After: launch |
|---|---|---|---|---|
| Phone, CPU 4×, Standard | 177.5 (23) | **30.6 (87)** | 164.6 (27) | **160.5 (33)** |
| Phone, CPU 4×, Cinematic | 108.6 (27) | **23.9 (117)**, auto-dropped to Standard | 105.2 (27) | **113.3 (37)**, stays Cinematic |
| Phone, no throttle (both qualities) | about 300 | 277–282 | about 300 | 300 |
| Desktop 1440 (both qualities) | 300 | 283–286 | 300 | 299–300 |

About 300 fps is the display's refresh cap. Raw output, including both CPU profiles, is in `reports/phone-fps/`.

**Standard on an emulated phone CPU** now holds 160 fps through a launch (was 31), well above the 30 fps target. The existing `PerformanceMonitor` fallback from Cinematic to Standard is unchanged.

## Still not measured

- Frame rate on a real phone, which needs a physical device.
- Phone GPU cost for Cinematic quality.
