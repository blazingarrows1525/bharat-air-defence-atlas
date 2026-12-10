# P2-17 report: launch-cloud puffs drawn back to front

- **Date:** 10 December 2026
- **Branch:** `feat/p2-17-smoke-sort`
- **Audit row:** R-06, the "unsorted sprites" part

## What was wrong

The 1,100–1,600 launch-cloud puffs are blended over one another (normal alpha blending, no depth writes). They were drawn in buffer order, so a far puff could paint over a near one, and the lit and shaded sides of the cloud layered wrongly. Dead puffs were also sent to the GPU every frame, at size zero.

## What changed

- `src/domain/smoke-sort.ts` repeats the cloud vertex shader's motion on the CPU: drag-decayed velocity, buoyant lift, and wind scaled by spawn height.
- Each frame the live puffs are sorted farthest first into an index buffer, and the draw range covers only the live ones.
- A unit test checks the motion against the shader's formula and the order from two viewpoints.

## Result

The change is real but subtle. The scenes are Akash and Barak-8 on Cinematic at 0.25× speed. The mean absolute pixel difference between before and after frames is:

| Scene | Ignition | 6 s | 10 s |
|---|---|---|---|
| Barak-8 | 2.6 | 0.4 | 0.0 |
| Akash | 0.7 | 0.4 | 0.3 |

At ignition, Barak-8's plume shows its lit and shaded layers stacked in depth order. Once the camera follows the missile and the cloud is distant, the difference is small.

Cost: one sort of at most about 1,600 keys per frame.

Evidence: `reports/p2-17/cloud-at-ignition-before-left-after-right.jpg`.

**Still open in R-06:** the smoke is still sprite-based, not volumetric. The trail particles are still unsorted; they lie along a line, so the effect there is smaller.

## Checks

| Check | Result |
|---|---|
| Unit tests | 354 of 354 passed (with P2-18) |
| Browser suite | 193 of 193 passed |
