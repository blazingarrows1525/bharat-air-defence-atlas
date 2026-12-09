# P2-10 report: illustrative intercept

- **Date:** 9 December 2026
- **Branch:** `feat/p2-3-platforms`, built together with P2-3
- **Requested by the owner on 9 December 2026:** "add an option for intercepting a target live, and it should blast when it hits the target in the sky … with fragments … make the target look more viable and more visible".

## Rule change

Until now `docs/design/LAUNCH_SIMULATOR.md` and the phase-2 master prompt said no target or intercept is shown. This slice replaces that rule, at the owner's request, with an illustrative intercept that stays inside the project charter:

- no real site;
- no engagement envelope;
- no seeker, guidance law, fuze, warhead or kill probability;
- no tactical guidance.

The design doc records the change.

## What the reader sees

A new **Intercept a target** button sits beside Launch and Reset. With it on:

1. **Target.** A generic jet target drone, about 5.5 m long with a 3.4 m span. It has a straight wing, a ventral engine, a fin and a tailplane. It wears high-visibility orange and white paint, with red and green wingtip lights, a white fin strobe and an engine glow. Its glow never shrinks below 7 px, so it stays visible at range.
   - **Track:** straight, level and scripted, at a representative 220 m/s, inbound and crossing the missile's plane at 28°.
   - **Before launch:** it is already inbound; the HUD phase reads "Target inbound", and it keeps flying through the pre-launch countdown.
2. **Meeting point.** A point on the missile's own modelled fly-out, at about 70% of the climb to apogee (never earlier than 2.5 s after ignition).
   - The missile flies exactly the flight the simulator already computes, and stops there.
   - The drawn path stops at the meeting point instead of showing the fall back to earth.
   - The target's track is drawn as an orange dashed line.
   - The labels read "Target drone (illustrative)" and "Intercept point (illustrative)".
3. **Burst** (deterministic in simulation time, so pause, scrub and replay are exact):
   - **Flash:** a bright flash and a point light that lights the debris.
   - **Sparks:** 240 that cool from white to orange within a second.
   - **Smoke:** a dense dark cloud of overlapping puffs, which glow orange for the first half-second, push out in six lobes and drift with the wind.
4. **Debris.**
   - **Large pieces:** the drone breaks into its five pieces (nose, aft fuselage with engine, both wings, tail). They tumble and fall on drag-damped arcs, trailing smoke whose newest puffs glow like fire.
   - **Fragments:** 90 small ones, in metal and paint colours, fall faster and spin.
5. **Camera.** The director cuts to a ground observer 7 s before the meeting point. It holds the target in a tight frame, widens to take in the missile as it closes, then widens again as the smoke grows and the debris falls. It holds for 12 s.
6. **Sound (model).** The motor falls silent at the meeting point, and the burst (crack, thud and rolling rumble) is heard after the sound's travel time to the camera, like ignition.
7. **Note.** The page states that a generic target is scripted onto the fly-out, and that no seeker, guidance law, fuze, warhead, kill probability or engagement envelope is modelled. It then cites the archive's own claims of tests against aerial targets, or says there are none:
   - Akash: clm_akash_018;
   - VL-SRSAM: clm_vlsrsam_002, clm_vlsrsam_003, clm_vlsrsam_004;
   - QRSAM: clm_qrsam_002.

Also fixed on the way: labels used to fill the frame under long-lens cameras. They now keep their on-screen size (defect P2-15).

## Evidence

The frame sheets in `reports/p2-10/` each show the pad, the last frames before the meeting point, then 0, 0.3, 0.9, 2 and 4.5 s after it:

| Sheet | System | Meeting point |
|---|---|---|
| `akash.jpg` | Akash | about 18 km altitude |
| `s400-triumf.jpg` | S-400 | |
| `vlsrsam.jpg` | VL-SRSAM | from a ship |
| `vshorads.jpg` | VSHORADS | shoulder-fired |

## Performance

Measured on the final build of this branch (P2-3 and P2-10 together):

| Profile | Standard launch | Cinematic launch |
|---|---|---|
| Desktop | 295.7 fps | 253.3 fps |
| Phone | 289.4 fps | 289.7 fps |
| Phone, CPU 4× | 55.3 fps | 41.8 fps |

All are above the 30 fps target. In the phone CPU 4× Cinematic run the stage stepped itself down to Standard, as designed for slow devices. The intercept effects add about 3,700 particles and one instanced mesh, active only when the option is on.

## Tests

- **`tests/unit/p2-10-intercept.test.ts`** checks seven things:
  - the meeting point lies on the modelled fly-out for Akash, S-400, Barak-8, VSHORADS and QRSAM;
  - the target flies straight at constant speed and reaches that point at the hit time;
  - debris starts at the meeting point and comes to rest on the ground;
  - the flash fires once;
  - the motor goes silent and the burst event is added;
  - the drone stays under budget;
  - only claims that record a test against an aerial target are cited.
- **`tests/e2e/p2-10-intercept.spec.ts`** (desktop and phone) checks four things:
  - the toggle;
  - the note's wording and citation;
  - the timeline ends at the intercept hold;
  - the HUD reads "Intercept (illustrative)", and switching off restores the plain fly-out.

Full run: type-check and lint clean, Vitest 310 of 310, Playwright 163 passed, 33 skipped, 0 failed.

## Still open

- The meeting point is one fixed choice (70% of the climb). Readers cannot move it, and should not read it as a performance figure.
- The target is one generic class. The archive does not record which target types were used in its cited tests beyond "unmanned aerial target" and "high-speed aerial target", so no specific drone is drawn.
- The burst is the same visual for every missile, scaled only by diameter. Warheads and fuzes are not modelled, by design.
