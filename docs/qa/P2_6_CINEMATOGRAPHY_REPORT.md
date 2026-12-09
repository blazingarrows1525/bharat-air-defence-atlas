# P2-6 report: cinematography

- **Date:** 10 December 2026
- **Branch:** `feat/p2-6-cinematography`
- **Closes:** P2-10 (the camera was basic; labels overlapped the action).

## What changed

All camera rules are plain functions in `apps/web/src/domain/cinematography.ts`, tested without a renderer.

**Lenses.**
- Lenses are stated as the 35 mm full-frame equivalent (24 mm image height). The director keeps to 35-600 mm.
- The HUD shows the lens in use ("Lens (35 mm equiv.)").

**An opening shot per launch method.**

| Method | Opening shot |
|---|---|
| Shoulder | from the operator's side, a little ahead, clear of the backblast |
| Vertical, ship | off the beam, a little above the deck, holding the cell and the column |
| Vertical, land | low on the ground near the launcher, looking up the column |
| Test rig | square to the rail from the side |
| Inclined | three-quarter view of the launcher, as before |

As the round climbs, the opening shot widens to keep the launch point in frame instead of zooming into the smoke.

**Camera shake timed to the sound.**
- The camera shakes when the sound of ignition (and of an illustrative intercept's burst) reaches it: emission time plus distance over the speed of sound along the path. This is the same rule the sound model uses, checked against its own event timing in unit tests.
- Shake is an angular jitter that falls off with distance and decays over about 2 s. It is deterministic in sim time, so scrubbing repeats it, and off with reduced motion.

**Depth of field (Cinematic).**
- Close shots (the opening shot and the chase) use the thin-lens circle of confusion at f/2.8, read from the scene's own depth buffer.
- It is physical, not a look: at these distances the near ground softens by a few pixels and the background barely changes.

**Motion blur on the missile (Cinematic).**
- The missile's motion relative to the camera over a 180-degree shutter (1/48 s) streaks it. A tracking shot keeps it sharp; a fixed camera sees it smear.
- The blur is masked by depth to the missile's own pixels, capped at 120 px, and skipped across cuts.

**Labels keep out of the action.**
- Each frame, every label takes the first of eight placements around its anchor that is clear of the missile, its plume, the young launch cloud and the labels already placed, and inside the frame.
- If none is clear, the label is hidden rather than drawn over the action.

**Fixes found on the way.**
- The flight model starts 2 m above the launch point, so the shoulder-launched round was drawn 2 m above the operator's tube. Visible in the new close shot; now it starts in the tube.
- The exhaust's point light sat inside the hidden plume group, so ignition changed the scene's light count and recompiled every shader: a long frame at launch. The light now stays in the scene and follows the nozzle, and hidden effects are compiled once the stage is up. The shake now lands 2-20 ms after the sound's arrival instead of up to 87 ms.

## Checks

| Check | Result |
|---|---|
| Unit tests (`tests/unit/p2-6-cinematography.test.ts`, 11, in the full suite) | 336 of 336 passed |
| Browser test (`tests/e2e/p2-6-cinematography.spec.ts`, Akash, Barak-8, VSHORADS, desktop and phone) | 6 of 6 passed |
| Full browser suite | 181 of 181 passed |
| Type check, lint, production build | clean |

**Label overlap (automated bounding boxes).** A test hook counts every rendered frame in which a shown label's rectangle overlaps the missile's or plume's projected box. On a real GPU (about 4,950 frames per launch): 0 overlapping frames for Akash, Barak-8 and VSHORADS.

**Shake timing** (real GPU, first frame of shake against the sound's arrival at the camera):

| Launch | Camera distance | Arrival after ignition | Shake began |
|---|---|---|---|
| Akash | 46 m | 136 ms | 18 ms after arrival |
| Barak-8 | 166 m | 487 ms | 2.5 ms after arrival |
| VSHORADS | 11.5 m | 34 ms | 20 ms after arrival |

All are within 50 ms. On a software renderer (CI), a frame can be longer than 50 ms; the test then allows one frame.

**Frame rate** (Akash, RTX 3060 laptop GPU, launch average):

| Run | Standard | Cinematic |
|---|---|---|
| Desktop | 290.5 fps | 273.2 fps |
| Phone | 284.1 fps | 260.1 fps |
| Phone, CPU 4× | 47.6 fps | 36.5 fps (stepped down to Standard, as designed) |

All are above the 30 fps target.

Evidence: `reports/p2-6/` holds contact sheets of each director (`director-*.jpg`), the shoulder opening shot, the launch with motion blur, and labels clear of the trail.
