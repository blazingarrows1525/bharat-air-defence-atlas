# P2-2 report: launch choreography per launch method

- **Date:** 9 December 2026
- **Branch:** `feat/p2-2-launch-choreography`
- **Closes:** P2-02 (floating black canister cover), P2-04 (no shoulder backblast), P2-05 (one choreography for every method). P2-14 (the end shot of short flights) is left for P2-6, cinematography.

## What each launch now does

The plan is a pure function, `launchChoreography()` in `apps/web/src/domain/launch-choreography.ts`. It is keyed on the launch platform (from the variant's launcher text), with refinements from the airframe's `launch.method` and the launcher record's chassis.

| Platform / method | Systems (examples) | Pre-launch (T−, illustrative) | At launch |
|---|---|---|---|
| Ship vertical cell | Barak-8, VL-SRSAM, Shtil, Barak-1 | **Opening cell hatch**, 1.2 s: the hatch swings up and over on its aft hinge | **Uptake efflux:** a column of motor gas vents beside the cell for about a second after ignition |
| Ship trainable launcher (twin arm, rail) | M-1 Volna, Osa-M, Sea Cat | **Training launcher**, 2.5 s: from 100° off the bearing with the arm vertical for loading, it swings and elevates; the round rides the arm | — |
| Land TEL with canisters (wheeled, tracked, semi-trailer) | S-400, SAMP/T, HQ-9, QRSAM | **Raising canisters**, 3.0 s: from lowered for travel to vertical, pivoting at the base | **Cover off:** shaded in the launcher's paint, tumbles about two axes, bounces once and settles. Hidden until the pack is raised |
| Land vertical on a fixed pedestal | — | none | Cover off |
| Inclined rail | Akash, Kub, Osa | none | **Rail recoil:** the launcher kicks back along the rails (0.16 m, damped about 0.14 s) and settles |
| Inclined canister | SPYDER | none | Rail recoil, cover off |
| Shoulder tube | VSHORADS, Igla family, Strela | none | A small ejection puff at the muzzle, then a **backblast jet** out of the rear of the tube at 40–110 m/s. Where it aims into the ground it spreads along the ground |

**Clocks and recordings.** The pre-launch phase plays before the flight clock starts: the HUD counts T− and names the step. Model sound and original recordings follow the flight clock, so they stay in sync; the recording player waits through the pre-launch phase. With reduced motion there is no pre-launch phase.

**Labelling.** No source in the archive gives these timings for any real launcher, so the simulator's note now says: "Hatch opening, launcher training, canister raising, recoil and backblast follow the launch method; their timings are illustrative, not published figures for this system."

## Evidence

Frame sheets in `reports/p2-2/` (pad, then 0.3, 0.9, 1.8, 3, 5 and 9 s of real time after "Launch"):

| Sheet | Shows |
|---|---|
| `barak-8.jpg` | Hatch opening at T−0.9 and T−0.3, efflux at T+0.4 |
| `m1-volna.jpg` | The launcher training from T−2.1 to T−0.7 |
| `s400-triumf.jpg` | Canisters raising from T−2.6 to T−0.6, then the cover off at T+0.6 |
| `akash.jpg` | Rail launch |
| `spyder.jpg` | Inclined canister launch |
| `vshorads.jpg` | Shoulder launch with the backblast at T+0.2 |

## Frame rate

Opt-in probe (`PERF=1 … perf-sim-fps`), run on a quiet machine after the full suite:

| Profile | Standard launch | Cinematic launch |
|---|---|---|
| Desktop | 298.9 fps | 298.5 fps |
| Phone (Pixel 5) | 297.5 fps | 290.2 fps |
| Phone, CPU 4× | 138.1 fps | 78.2 fps |

All are above the 30 fps target. A run made while the full suite was still loading the machine gave 50.7 / 21.5 fps for phone CPU 4×, with Cinematic falling back to Standard. That is load from the suite, not from this change, and the quiet rerun above is the figure to use.

## Tests

- `tests/unit/p2-2-choreography.test.ts` checks four things:
  - each platform and method's steps and pre-launch time;
  - the six methods give six distinct sequences;
  - reduced motion removes the pre-launch phase;
  - easing.
- `tests/e2e/p2-2-choreography.spec.ts` (desktop and phone) checks three things:
  - Barak-8, M-1 Volna and S-400 show their pre-launch label with a T− countdown, then fly;
  - a rail launch has no pre-launch phase;
  - reduced motion skips it.
- Full run: type-check and lint clean; Vitest 285 of 285; Playwright 157 passed, 33 skipped, with 2 failures on the phone project (`f14` "nothing loads before a click" and the Barak-8 case above). Both passed on a quiet rerun (16 of 16), so they were timing flakes under load.
- After the final backblast change: Vitest 285 of 285; simulator specs (`f11`, `launch-sound`, `p2-2`, `s3`, `s4`, `s5`) 32 passed, 4 skipped, desktop and phone.

## Still open

- **Ships and launchers** are still box-built (P2-3). The hatch, arm and canister motions are driven by these simple models.
- **Twin-arm arms** both swing together; there is no reload or second round.
- **No ground dust ring** from rail recoil; the existing ground cloud covers near-ground ignition.
- **The end shot of short flights** (P2-14) goes to P2-6.
