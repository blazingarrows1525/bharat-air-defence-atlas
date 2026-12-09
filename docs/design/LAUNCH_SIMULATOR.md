# Launch simulator: design and safety boundary

Every system dossier, and the homepage (using Akash), has a user-operated launch stage. A visitor chooses a missile type and its launcher, presses **Launch**, and watches a physics fly-out in real time: the launcher, ejection or ignition, boost, booster separation where documented, sustain, coast and glide. The visitor can pause, scrub, change speed and camera, and download the flight data.

This document records what the simulator models, what it deliberately does not model, and how it is built. It describes Slice F7, which replaced the Slice F6 model that only scaled a nondimensional profile.

## Physics (`apps/web/src/domain/flight-dynamics.ts`)

- **State and integration:** a two-dimensional point mass over a spherical Earth (radius 6,371 km, inverse-square gravity), integrated with fourth-order Runge–Kutta. Steps are 10 ms around launch, 20 ms in powered flight and 100 ms in coast, and each step lands exactly on motor phase boundaries.
- **Atmosphere:** the US Standard Atmosphere 1976 to 84.852 km geopotential altitude, isothermal above. A 50 m lookup table keeps `pow` and `exp` out of the inner loop. Tests check density against the standard table at sea level, 11, 20 and 50 km.
- **Drag:** a zero-lift coefficient for a generic slender missile, against Mach number. It is 0.30 subsonic, rises to 0.75 through the transonic band and decays supersonically. Base drag is lower while the motor burns. The reference area comes from the documented diameter where one is cited.
- **Motors:** a boost phase and a sustain phase. The model applies:
  - burning mass;
  - a vacuum thrust gain as ambient pressure falls;
  - for documented two-stage rounds, booster separation that drops the booster's inert mass and changes the reference area.
- **Launch modes:** derived from canonical data.
  - **Cold launch:** where the launcher text says "cold-launch" (S-400, HQ-9), gas ejects the missile at about 30 m/s and the motor ignites 0.55 s later.
  - **Soft launch:** shoulder tubes eject the missile and ignite the flight motor after 0.28 s.
  - **Hot launch:** every other launcher ignites on the rail.
- **Steering:** vertical launches pitch over to a climb angle, hold the attitude until the velocity has turned, then fly a gravity turn. Inclined launches leave the rail at the solved elevation. After apogee the airframe may hold a **programmed glide** angle with body lift, capped by available dynamic pressure and paying induced drag (L/D 3.5). There is no target, seeker or guidance law.

## Calibration (`solveFlight`)

Documented figures come from the missile type's cited facts first, then the variant's specs (`domain/launch-simulation.ts`, `flightInputsFor`).

1. **Motor energy** is anchored so the peak speed matches the documented speed. Where no speed is documented, a typical peak Mach for the class is used (MANPADS 2.0, short 2.5, medium 3.2, long 4.5), and the interface says so.
2. **Climb angle:**
   - **With a documented altitude:** the climb angle is solved so the apogee equals that altitude.
   - **With a documented range:** the segment ends when the flight **arrives over** the documented range, still flying, as real interceptors are at their range limit.
   - **Apogee after the range:** if the apogee would only come beyond the documented range, the climb steepens at the minimum energy that still reaches the altitude.
   - **Range short:** if the flight would fall short of the range, a shallow programmed glide carries it there, and more energy is added only if that is still not enough.
3. **One figure only:** with only a range, the climb uses the platform default (vertical launches use a typical climb angle for the class), and the apogee is reported as a model output. With only an altitude, the range comes from a typical climb ratio and is reported as a model assumption.
4. **No figures:** the flight uses the class defaults and the interface shows relative units. Speed and dynamic pressure are then hidden as "not calibrated".

Every assumption made for a given flight is listed under **How this flight was built**, beside a documented-against-model table for range, altitude, speed, length, launch mass and stages. Typical results: Akash Mk-1 reaches 25 km and 20 km at peak Mach 2.45 in 65 s. Aster 30 reaches 120 km and 20 km at peak Mach 4.1 (documented Mach 4.5). Osa-M reaches peak Mach 2.47 (documented Mach 2.5).

## What it is not (safety boundary)

- No seeker, guidance law, fuze, warhead, engagement envelope, kill probability or salvo logic is modelled or shown.
- **Illustrative intercept (P2-10, added on the owner's request on 9 December 2026).** This replaces the earlier rule that no target or intercept is shown. The reader can switch on "Intercept a target":
  - A generic jet target drone flies a straight, level, scripted track at a representative 220 m/s to a point on the missile's own modelled fly-out, about 70% of the climb to apogee.
  - The missile's flight is unchanged up to that point and ends there.
  - The flash, sparks, smoke, falling airframe pieces and fragments are visual effects, deterministic in simulation time.
  - The meeting point is a presentation choice, not intercept geometry or a performance claim.
  - The page says so, and cites the archive's own claims of tests against aerial targets where they exist (for example VL-SRSAM, Akash Prime, QRSAM). No test is reconstructed.
- Documented maximum range and altitude are engagement limits, not ballistic distances. The fly-out is a visual reference that touches them, not a performance claim.
- Motor timing, speeds, pressures and masses beyond cited figures are model outputs and are labelled that way. The CSV export carries a comment line saying so.
- Launcher, ship and vehicle geometry is procedural and labelled as such. Since Slice F10 the missiles use swept trapezoidal fin planforms, and the dossier 3D exhibit is built from the same documented length, stages and (where cited) diameter, with a caption stating which figures are cited. It is not a scan, CAD model or authentic configuration. The missile is built from documented length and diameter where cited; its outline is generic.

## Rendering (`apps/web/src/components/LaunchSimulatorScene.tsx`)

- **True metres:** a logarithmic depth buffer lets one view hold a 1.5 m round and a 400 km trajectory. Grid lines every 1 km near the launcher and every 10 km beyond give the scale.
- **Deterministic:** everything that moves is a pure function of simulation time: the missile pose, the plume, the spent booster's drag-damped arc, the smoke ribbon and the launch cloud. Pausing, scrubbing and replaying are therefore exact.
- **Exhaust:** plume cones hang from the nozzle and stretch with thrust and expand as ambient pressure falls. Shock diamonds show below about 9 km, and a point light scales with thrust (brighter at night).
- **Smoke:** a billboarded ribbon follows the powered path. It widens with age, drifts with the chosen wind, fades with altitude, and its newest end stays attached to the missile's tail with a hot tint. A deterministic point-sprite cloud covers gas ejection, ignition blast and the low smoke column.
- **Scene:**
  - Sky, fog and lighting for dawn, day, dusk and night (with stars), using ACES tone mapping.
  - Platforms in metres: wheeled launchers, a 125 m ship with vertical cells or a trainable launcher, a shoulder gunner, and a test rig. Since Slice F11 the rails, canisters and launch tube are sized to the round being fired.
- **Missile (Slice F11):** the round is drawn from its researched airframe spec (`domain/airframe-spec.ts`, `components/airframe-model.tsx`): its own body profile, nose, every set of surfaces, intakes and paint, at its cited length and diameter. A separating round sheds its real booster, which tumbles away on a drag-damped arc. Surfaces that fold in a canister or tube open after the round has cleared it. The plume starts at the nozzle exit. A spec's documented ignition (hot, cold or eject) sets the launch mode when the launcher record is silent. Rounds with no research keep a class-typical airframe, and the dossier says so.
- **Launchers (Slice F12):** a launcher carries the documented number of rounds (`launch.rounds`), with static rounds on the other rails; inclined canister launchers draw closed canisters; the firing canister's cover flies clear at launch on a deterministic arc; a documented reduced-smoke propellant thins the trail and launch cloud. Without a documented load, a launcher shows one pair.
  - Shadows near the launcher.
- **Cameras:** director (switches automatically), launcher, a long-lens ground tracking camera that narrows its field of view with distance, a three-quarter chase view, on-board looking aft, side profile, and free orbit. Launch shake is switched off under reduced motion.

### Graphics (Slice F8)

- **Exhaust:** a shader plume replaces the flat cones. It is brightest where it faces the camera, fades towards the tail, flickers with turbulence, and shows periodic shock diamonds while ambient pressure is above about 20 kPa. Its output is HDR, so bloom picks it up.
- **Cinematic mode:** an HDR render (multisampled), bloom and an output pass that applies ACES tone mapping. Bloom thresholds sit above the daytime sky (about 1.5 to 2.5 in linear HDR), so only the exhaust core and the sun glow. Standard mode skips bloom and renders at a lower resolution.
- **Sky lighting:** the current sky is rendered once into a filtered environment map that lights metal, water and ground, scaled down because the sky is bright in HDR.
- **Smoke:** soft edges across the trail, irregular density along it, and brighter smoke when the camera looks through it towards the sun.
- **Scenery:** a seamless canvas-drawn ground texture, a wave normal map on the sea, and a ring of low horizon hills. All are generic, not real sites.
- **Quality:** Cinematic by default on desktop-class devices; Standard on touch devices or four cores or fewer. A frame-rate monitor steps down to Standard if the frame rate stays low, and says so.

## Sound (Slice F8)

Sound is off by default and starts only when the visitor chooses it, as browsers require. The control offers Off, Model sound and Original recording, with a volume slider.

### Model sound (`domain/launch-acoustics.ts`, `components/launch-audio-engine.ts`, `components/useLaunchSound.ts`)

Every missile has model sound, synthesised from its flight and labelled as such. It is never presented as a recording.

- **Source:** about 0.5 % of the jet's mechanical power (half thrust times exhaust speed) becomes sound, the usual preliminary-design value for rocket motors (NASA SP-8072). The spectral peak scales with exhaust speed over nozzle diameter (Strouhal number 0.03, a model value of the right order), so small motors hiss and large ones roar. Radiation is strongest aft, about 40° to 60° off the plume axis, and weakest ahead (model directivity).
- **Travel time:** for a camera on the ground, the sound heard at time t left the missile at the emission time τ that solves τ + r(τ)/c = t, with c the standard-atmosphere speed of sound along the path. The readout shows the distance and how late the sound arrives (about 3 s per kilometre).
- **Air absorption:** octave-band attenuation from ISO 9613-2 Table 2 (20 °C, 70 % humidity) sets a low-pass cutoff for the distance, so far launches rumble.
- **Doppler and Mach waves:** the slope of τ + r(τ)/c gives the Doppler factor. Where that function has a local minimum during supersonic flight, the Mach wave reaches the camera and a sonic boom plays (an N-wave with an order-of-magnitude overpressure model). A missile flying away from the camera never produces one.
- **Riding along:** chase and on-board cameras hear the motor without travel time. Ahead of a supersonic nozzle, exhaust noise cannot reach the on-board camera, so it hears structure-borne rumble and airflow.
- **Transients:** cold-launch gas ejection, soft-launch ejection, ignition and booster separation play when their sound reaches the camera, with a caption.
- **Rendering:** looping noise layers (roar shaped around the spectral peak with turbulent flutter, low rumble, skewed crackle), a shared absorption low-pass, stereo pan from the camera's right-hand vector, synthetic outdoor reverb (ground reflections, terrain echoes), a play/pause gate, a limiter and the volume. Levels are compressed (0.6:1 below 132 dB) and limited for safe listening.

### Original recordings (`data/seed/launch_audio.json`)

Where an openly licensed Commons clip carries the launch's own sound, the simulator can play it instead, lined up so the recorded launch is heard when the simulated one happens. It follows pause, scrubbing and speed up to 4×. The clip is a different test seen from a different camera, and the interface says so.

Eleven clips are measured (Slices F8 and F9). Eight carry natural launch sound: VSHORADS, QRSAM, two S-400 firings at Ashuluk, 9M317M, two Patriot live-fire clips and an Igla practice firing. Akash carries music; the IADWS composite and a 2K12 Kub news report are unverified. Each clip's soundtrack was measured, not assumed: its audio was decoded and checked for an onset aligned with the launch in the picture, for the beat structure of a music track, and for sustained tonal partials. Only natural-sound clips are offered. Clips with music or an unverified soundtrack are listed with that verdict in "How the sound is made" and on their video cards.

## Interface (`LaunchSimulator.tsx`, `FlightTelemetry.tsx`, `MissileFamilyExhibit.tsx`)

- **Missile types:** a to-scale lineup against a metre rule and a 1.75 m person. Unpublished lengths are dashed at a class-typical size. Each type has a cited fact sheet (evidence status, source link, locator) and its proof photos and launch videos. "Fly the …" hands the selection to the simulator.
- **Controls:**
  - **Primary:** missile type, launcher, Launch/Pause/Resume, Reset and Fullscreen.
  - **Secondary:** playback at 0.25× to 16×, where 1× is real time and the default depends on flight length; camera; path, smoke and labels; time of day; wind.
  - **Keyboard:** Space or K, R, and the arrow keys.
- **Telemetry:**
  - **Readouts:** time, phase, altitude, ground distance, Mach and m/s, and dynamic pressure.
  - **Profile chart:** a side profile that states its vertical exaggeration, with a true-scale toggle and a scale bar.
  - **Small multiples:** altitude, Mach and dynamic pressure against time.
  - Every chart has a hover crosshair and click-to-seek. A seekable event list gives each event's altitude and Mach, and the flight data downloads as CSV.

## Tests

- `tests/unit/flight-dynamics.test.ts` checks:
  - atmosphere values against the standard table;
  - drag continuity;
  - calibration accuracy for single- and two-stage rounds and for cold and soft launches;
  - relative units when nothing is documented;
  - monotonic time, ordered events and decreasing mass.
- `tests/unit/launch-simulation.test.ts` checks:
  - launcher classification and launch-mode derivation;
  - missile facts taking precedence over variant specs;
  - Akash calibration through real seed data;
  - every catalogued missile solving without error.
