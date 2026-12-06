# Slice S5 report: smoke, exhaust and blow-out

- **Date:** 6 December 2026
- **Branch:** `feat/s5-smoke-and-blowout` (from `main` `0ef1b16`)
- **Closes:** R-06 in part, R-07 (see "Still open")

## Starting point (read before changing anything)

The simulator already had: a sun-lit, wind-drifted smoke trail along the powered path; a launch cloud of point sprites (cold-launch ejection puff, ignition burst, trailing puffs); a canister cover that settles with an illustrative dust puff. All of it is a pure function of simulation time.

Gaps against S5: no ground-hugging cloud where a near-ground exhaust meets the ground; launch-cloud puffs were one flat colour; every puff shared one lifetime and size.

## What changed

| Part | Change |
|---|---|
| Ground cloud | 360 particles born under the launcher as the motor lights, pushed outwards along the ground, little lift, lingering 18–55 s and growing larger than the blast. Only for land launches whose motor lights within 30 m of the ground (`groundCloudApplies`, tested): hot rail and canister launches get it; a cold-launched S-400 round that lights about 40 m up, ships and shoulder tubes do not. A closer ignition throws a faster, thicker cloud. |
| Lit puffs | Each launch-cloud puff is shaded as a soft sphere: the sun side bright, the far side down to the sky's ambient level (even lighting at night, when the sun is below the horizon). |
| Per-particle life, lift, size | New `aLife`, `aBuoy`, `aSize` attributes, so the blast rises and thins while the ground cloud spreads low and stays. |
| Disclosure | The scenery note now says: "Exhaust smoke, the launch cloud and any ground cloud are modelled from the launch type, not taken from footage." |
| Fragments | None documented in the archive, so none are drawn; the canister cover and its illustrative dust (F14, next phase) remain the only debris, with their existing disclosure. |

## Evidence

- `reports/smoke-s5/akash-hot-launch-live-vs-new.jpg`: Akash at T+0.4, 1 and 2 s; top row live, bottom row this branch. At T+0.4 s the new ground cloud billows round the launcher.
- `reports/smoke-s5/s400-cold-launch-live-vs-new.jpg`: S-400 at the same times; ejection puff at the canister mouth, no ground cloud (the motor lights about 40 m up).

## Determinism

Every particle position is a pure function of simulation time. Re-seeking to the same time gives the same frame visually but not byte for byte: mean pixel difference 0.4 of 255 (Akash) and 0.15 (S-400), 0.3 % and 0.04 % of pixels changing by more than 30. The live site shows the same: the director camera eases towards its target, so its position depends on the path taken to that time.

## Performance

Uncapped, 1440×900, Akash at T+0.6 s (densest smoke), RTX 3060 Laptop: Cinematic 687 fps (live 758), Standard 1,447 fps (live 1,432). Real phone not measured.

## Verification

Vitest 221/221 (3 new in `tests/unit/launch-smoke.test.ts`); Playwright 114 passed, 20 skipped by design, 0 failed (new `tests/e2e/s5-launch-smoke.spec.ts`); lint and typecheck clean.

## Still open

- Puffs are unsorted soft sprites; dense overlaps can show ordering artefacts. True volumetric smoke (ray-marched or WebGPU) is not attempted.
- The director camera's easing makes re-seeks differ slightly (see Determinism).
- The ground cloud's spread is representative, not calibrated to any footage.
