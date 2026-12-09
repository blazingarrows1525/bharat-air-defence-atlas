# Launch simulator realism, pass 2

- **Date:** 9 December 2026
- **Branch:** `feat/sim-realism-v2` (from `main` `5386a3d`)
- **Asked for:** "too basic animations … make it more realistic … the simulations are not up to the mark."

## What was wrong, frame by frame

Frames captured from the Akash 3D stage at 0.4, 1, 2.5, 5 and 10 s of real time after pressing Launch:

1. **The launch itself was skipped.** Flights over 60 s defaulted to 4× playback, so by 0.4 s of real time the clock read T+2.1 s and the missile was already away. The ignition blast was never seen.
2. **The smoke trail was a flat ribbon.** It read as a thin, pale, paper-like strip that faded quickly.
3. **The missile was a dot.** The tracking camera framed about 14 missile lengths at a distance, against empty sky.
4. **After burnout the screen was empty sky** with a dashed path line.

## What changed (all procedural; no downloads, no new dependency)

| Element | Before | After |
|---|---|---|
| Launch pacing | default 4× from the start | **real time for 5 s after ignition**, then eases to the default speed over 3 s (`domain/launch-playback.ts`); a speed the reader picks is always honoured |
| Smoke trail | billboard ribbon | **thousands of lit, billowing puffs** along the powered path, one every 2.2 (Cinematic) or 3.5 (Standard) body diameters, at least 140 or 60 per second, up to 14,000 or 6,000 per flight. Each is pushed out by the exhaust, slowed by drag, rises slightly, drifts with the wind and grows with age (radius about √age), and lingers 140–220 s. The billowing comes from fractal noise, so every puff differs; each is lit as a lumpy sphere, so the sun side is bright and the shaded side darker than the sky. The ribbon stays as a faint core. |
| Distant trail | vanished below a pixel | puffs keep a minimum of 5 px, so a trail kilometres away still reads as a thin white line, as it does to the eye |
| Ignition blast | separate floating balls | larger blast puffs overlap into one billowing cloud around the launcher |
| Motor at range | small glowing cone | a nozzle glare (hot core, halo, faint streak) with a minimum on-screen size, scaled by thrust |
| Tracking shot | about 14 missile lengths | about 30, so the plume and young trail are in frame |
| After burnout (director camera) | tracked an unlit missile in empty sky | cuts to a wide shot of the whole lingering trail from the ground observer, then the side view |
| Ignition shot | 3.5 s | 4.5 s (now in real time) |

Evidence in `reports/sim-realism-v2/`:

- `akash-before.jpg` and `akash-after.jpg`: the same capture points;
- `qrsam-after.jpg`: a vertical cold launch.

## What is modelled, not footage

The smoke trail, the blast cloud and the glare are modelled from the launch type and the flight. They are not taken from footage of these launches. The simulator's scenery note already says so ("Exhaust smoke, the launch cloud and any ground cloud are modelled from the launch type, not taken from footage"). Nothing here changes the flight model or any cited figure.

## Frame rate

Measured with the opt-in probe (`PERF=1`) under Pixel 5 emulation with 4× CPU throttling, on the host's desktop GPU:

| Run (launch phase) | Before (after PR #26) | After |
|---|---|---|
| Phone, CPU 4×, Standard | 160.5 fps | 69.6 fps |
| Phone, CPU 4×, Cinematic | 113.3 fps | 36.2 fps |
| Desktop and unthrottled phone | about 300 | 287–296 |

Both qualities stay above the 30 fps target. The existing `PerformanceMonitor` still drops Cinematic to Standard if a device falls behind. Raw numbers are in `fps-before.txt` and `fps-after.txt`.

## Verification

- **Unit:** `tests/unit/sim-realism-v2.test.ts` checks three things:
  - the first 5 s after ignition play in real time;
  - playback then eases to the default speed;
  - a picked speed and slow motion are never changed.
- **Full suite:** see the PR.

## Not done (would need downloads, which need your approval file by file)

- **Photographic environments:** CC0 HDRI skies and photoscanned ground textures, for example from Poly Haven, at 4K–8K. Roughly 50–300 MB per environment.
- **Photoscanned launcher models:** none are openly licensed for these systems. Procedural models stay labelled as procedural.
- **Real-phone frame rate:** needs a physical device.
