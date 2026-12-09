# P2-5 report: a sound for each missile

- **Date:** 10 December 2026
- **Branch:** `feat/p2-5-sound`
- **Closes:** P2-06 in part (model sounds shared one noise texture). The spectral comparison against natural recordings is still open (see the end).

## What changed

**Motor type from the round's own records** (`apps/web/src/domain/motor-voice.ts`).

| Motor type | Evidence | Rounds |
|---|---|---|
| Integral rocket-ramjet | airframe record says "integral rocket-ramjet" (a record saying "no ramjet" does not count) | Akash Mk-1, 3M9 |
| Dual-pulse | propulsion fact | PAC-3 MSE |
| Separating booster | the flight model's own staging | two-stage rounds such as V-750 |
| Class default | no propulsion record; the note says so | the rest |

**What the motor type changes** (`apps/web/src/domain/launch-acoustics.ts`).
- **Ramjet sustain:** a lower, smoother roar with less crackle, a combustion buzz and an intake whistle.
- **Dual pulse:** a second ignition crack when the second pulse lights.
- **Every round** gets its own noise seed, so no two rounds share a grain.

**Launcher machinery**, from the launch method (illustrative, captioned):
- hydraulic whine while canisters rise or a launcher trains;
- a hatch clunk, a rail release and a cover pop.

**Site echoes.** Each scenery setting has its own reverberation: highland ridges echo late, a ship's deck rings short, open desert is nearly dry.

**Recorded motor texture.** The roar and the low rumble are now built from grains (90-260 ms, overlapping, in an order set by the round's seed) of two openly licensed recordings of other rockets, then shaped by this flight's thrust, exhaust speed, nozzle size, distance, travel time, air absorption and Doppler:

| File | Source | Licence | Used |
|---|---|---|---|
| `public/simulator/sound/roar-ground-ksr3.wav` (10.5 s) | File:(KARI) KSR-III.ogv, Korea Aerospace Research Institute, Wikimedia Commons | CC BY 3.0 | 57.0-62.3 s and 64.3-69.6 s, the launch roar heard from the ground |
| `public/simulator/sound/roar-onboard-nasa.wav` (26.5 s) | File:Riding on a Sounding Rocket.webm, NASA Goddard Space Flight Center, Wikimedia Commons | Public domain | 31.5-58.0 s, on-board roar while the motor burns |

- Segments were picked by measuring each second of the four downloaded films (level, spectral flatness, tonal peaks, speech-rate modulation) and checking spectrograms; narration and music were left out.
- Narrow tonal lines (music, whistles) were suppressed; broadband noise passes. Resampled to 32 kHz mono.
- Until the files load, or if they fail, the roar falls back to the seeded synthetic noise.
- The page credits both sources whenever the recordings are in use, and still says "It is not a recording of this missile."
- Both are logged in `docs/research/LAUNCH_AUDIO_SOURCING_REGISTER.csv`. Black Brant VC and Texus 49 were downloaded too, but their soundtracks are mostly narration and music, so neither is used.

**Rounds that sound the same.** Across all 39 rounds, every pair differs by at least the fingerprint threshold except rounds whose documented figures, launch method and site are the same:
- 9M33M2 and 9M33M3;
- Python-5 and Derby;
- 9M39, 9M313 and Igla-S.

The page names the other round in these cases: the archive documents no difference the model could use.

## Checks

| Check | Result |
|---|---|
| Unit tests (`tests/unit/p2-5-sound.test.ts`, 7 tests, in the full suite) | 325 of 325 passed |
| Full browser suite (desktop and phone) | 175 of 175 passed |
| Browser tests (`tests/e2e/p2-5-sound.spec.ts` with `launch-sound.spec.ts`, desktop and phone) | 12 of 12 passed; both recordings return 200 and are used |
| Type check, lint, production build | clean |

## Not done

- **Spectral distance to natural recordings.** The plan asks for the model's spectral distance to each measured natural recording, and for it to improve on the previous model. That needs those recordings' audio downloaded and analysed, which has not been approved. Not measured.
- **Listening check.** The sound was checked by measurement and tests, not by ear.
- **Frame rate.** Not re-measured. The audio work adds no drawing; the grain textures are built once per round when the recordings arrive (about 2.5 million sample operations).
