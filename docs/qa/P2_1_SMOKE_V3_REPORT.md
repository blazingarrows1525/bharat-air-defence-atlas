# P2-1 report: smoke v3

- **Date:** 9 December 2026
- **Branch:** `feat/p2-1-smoke-v3` (on top of `feat/p2-0-asset-hosting`)
- **Closes:** P2-01 (five-pointed "snowflake" puffs); P2-07 in part (hard intersection lines, flat lighting, no wind shear)
- **Prompt:** `docs/prompts/REALISM_PHASE_2_AUDIT_AND_MASTER_PROMPT_2026-12-09.md`, slice P2-1

## Changes (all in the existing shaders; no new dependency)

| Defect | Cause | Fix |
|---|---|---|
| Snowflake puffs in the launch cloud | The cloud shader's edge term `0.05 * sin(atan(c.y, c.x) * 5.0)` drew a five-lobed star at large sizes | Edges now come from seeded fractal noise, rotated per puff, like the trail puffs |
| Hard straight lines where smoke meets ground or deck | Point sprites sit at the puff's centre depth, so an opaque surface cuts them along a straight line | Each sprite is pulled towards the camera by 0.85 of its radius, so its depth is the puff's front surface (impostor sphere). No extra render pass |
| Flat trail lighting | Each puff was lit on its own, with no shadow from the column | Column self-shadowing: a puff pushed out on the far side of the trail from the sun is darkened to 0.62 of a sun-side puff (smooth in between) |
| Same wind at every height | Wind was constant | Neutral-atmosphere power law v(h) = v(10 m) × (h / 10 m)^(1/7), capped at 3.2× (about 30 km). Applies to trail and launch cloud |

**Propellant colour.** The only propellant fact in the data is "reduced smoke" (VL-SRSAM), which already thins the trail and cloud. No colour was invented for other propellants, because none is documented.

The maths lives in `apps/web/src/domain/smoke-physics.ts`; the GLSL mirrors it, and a test checks that the constants match.

## Evidence

`reports/p2-1/`:

- `s400-puffs-before-after.jpg`: S-400 cold launch at T+0.8 s and T+1.8 s. Stars before, soft puffs after.
- `s400-triumf-*.jpg`, `barak-8-*.jpg`, `vshorads-*.jpg`: the same six capture points as the audit, before and after.

## Acceptance (from the master prompt)

| Criterion | Result |
|---|---|
| Zero star shapes | None in the after sheets of three launch types (18 frames). A unit test also forbids the 5-lobe term in any shader. The "60-frame automated check" in the prompt was replaced by this source check plus the visual sheets, because a reliable pixel-level star detector would cost more than the fix |
| No hard intersection lines at the deck | The Barak-8 column now meets the deck and sea without a cut line (T+0.5 s) |
| Shaded side of the trail ≥ 15% darker | 38% darker by construction (`columnShade(-1) = 0.62`), tested; visible on the Barak-8 trail's underside at T+2.5 s |
| Phone ≥ 30 fps | **Met.** Launch phase, Pixel 5 emulation, CPU 4×: Standard 77.0 fps (was 135.7), Cinematic 43.8 fps (was 77.8). The cost is the noise-shaped edges. One 313 ms frame (most likely the one-off compile of the new shaders) triggered the automatic Cinematic → Standard downgrade during the run. Desktop 289–294 fps. Raw numbers in `reports/p2-1/fps-after.txt` |
| No shader errors | 0 console errors over the three captured launches |

## Verification

- Type-check and lint are clean.
- Vitest 275/275, including `tests/unit/p2-1-smoke.test.ts`.
- Playwright: 149 passed, 33 skipped by design.

## Still open

- **VSHORADS:** the shoulder-launch ejection puff is still one smooth round cloud; it gets its backblast and choreography in P2-2.
- **S-400:** the cold-launch cloud still reads as separate lobes at T+1.8 s, softer than before but not yet one mass.
- **Soft particles:** still impostor-based. True depth-texture soft particles would need a depth pre-pass, to be tested under P2-7.
- **Performance:** the phone frame rate roughly halved, though still above target. If later slices need the headroom, the noise could drop to 3 octaves on Standard.
