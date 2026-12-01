# Frontend Slice F8: launch sound and cinematic graphics

Date: 1 December 2026. Branch: `feat/frontend-slice-f6-launch-simulator`. F6, F7 and F8 are uncommitted together.

## Request

Add the original sound of test launches wherever it exists, add simulated and original sound to the launch simulation of every missile, and improve the graphics. Skills applied: frontend-ui-engineering, frontend-design, design-taste-frontend (both versions), qt-ui-design, industrial-brutalist-ui, anthropic-skills:deep-research, high-end-visual-design, imagegen-frontend-web, imagegen-frontend-mobile, performance-optimization, gpt-taste and 21st-ui.

## What shipped

### Original launch sound

The six launch videos already in the archive were measured in Chrome. Each audio track was decoded and checked three ways:

1. a sound onset lined up with the launch in the picture (frame contact sheets);
2. the rhythmic beat structure of a music track (autocorrelation of the onset envelope);
3. sustained tonal partials.

| Clip | Verdict | Launch heard at |
| --- | --- | --- |
| VSHORADS maiden test (GODL-India) | Natural sound: +24 dB onset over a quiet background, then roar decaying as the missile climbs | 0.98 s |
| QRSAM flight test (CC BY-SA 4.0) | Natural sound with wind: onset 0.28 s after the ignition flash, consistent with sound travelling about 95 m | 3.48 s |
| S-400 firing at Ashuluk (CC BY 4.0) | Natural sound in a multi-shot edit; onset with the cold-launch ejection | 16.3 s |
| 9M317M vertical launches (CC BY 4.0) | Natural sound; onsets match two launches on the foredeck | 26.2 s |
| Akash (GODL-India) | Music: strong beat at about 191 BPM | Not offered |
| IADWS composite (GODL-India) | Unverified: split screen, no onset matching the launches | Not offered |

These are recorded in `data/seed/launch_audio.json`, validated by the seed validator, and exported to `docs/LAUNCH_AUDIO_REGISTER.csv`. Working notes are in `research_notes/Missile launch audio sources and synthesis/verified_commons_audio.md`.

### Sound in the simulator

- **Off, Model sound, Original recording:** off by default; volume slider; the recording option is disabled, with a reason, when no natural-sound clip exists for the missile.
- **Model sound for every missile:** a physical model (jet power, Strouhal-scaled pitch, aft directivity, travel time, ISO 9613 air absorption, Doppler, Mach-wave booms, ejection, ignition and separation transients) rendered with the Web Audio API. A live readout gives distance, delay and pitch shift; captions name each heard event.
- **Original recording:** the Commons clip plays with its own sound in a picture-in-picture panel, lined up with the simulated launch and following pause, scrubbing and speed.
- **Dossiers:** each missile's fact sheet has a launch-sound row; video cards state their soundtrack verdict; "How the sound is made" lists every clip with its evidence.

### Graphics

- Shader exhaust plume with flicker and shock diamonds, bloom in Cinematic mode, and sky-based environment lighting.
- Softer, sun-lit smoke with irregular density.
- Textured ground, a wave-normal sea and horizon hills (generic scenery).
- Cinematic or Standard chosen by device, with an automatic step-down if the frame rate falls.

## Verification

| Check | Result |
| --- | --- |
| `node scripts/validate_seed_and_export.mjs` | Pass: 39 missile types, 6 launch recordings |
| `npm run lint` / `npm run typecheck` | Pass |
| `npx vitest run` | 154 / 154 pass (12 new sound-model tests) |
| `npx playwright test` (desktop and mobile Chrome, axe WCAG 2.2 AA) | All pass after two locator fixes (23 tests, 3 project-specific skips), including the new `launch-sound.spec.ts`: recording offered and synced for VSHORADS, model sound readout on Barak-8, Akash clip labelled as music, no axe violations in the simulator |
| `npm run build` | Pass |
| Browser, model sound | AudioContext running at 48 kHz; ignition caption; readout "345 m away, heard 1.0 s late" (VSHORADS); "6.71 km away, heard 20.2 s late" (40N6, tracking camera) |
| Browser, original recording | VSHORADS clip playing with sound, at 3.78 s when 2.8 s of flight had elapsed (launch offset 0.98 s) |
| Browser, graphics | Dusk, night and day views; day bloom over-exposure found and fixed by raising thresholds above the sky; sea reflections and hull brightness toned down after review |

### Performance (S-400 40N6 flight, 900 × 506 canvas, this desktop)

| Mode | Frames per second | 95th-percentile frame |
| --- | --- | --- |
| Cinematic, sound off | 230 | 6.7 ms |
| Cinematic, model sound on | 225 | 6.7 ms |
| Standard, model sound on | 234 | 6.7 ms |

The differences are within run-to-run noise on this machine, which caps at its display rate. Lower-end devices start in Standard and step down automatically.

Bundle (production build): the 3D chunk with the scene, shaders and bloom passes is 27.0 KB gzipped and loads only when the 3D stage opens. The simulator chunk, including the sound model, engine and recording player, is 22.6 KB gzipped. No dependency was added; bloom and the sky environment use modules that ship with three.js.

Phone width (375 px): no horizontal overflow; the sound controls wrap onto their own rows.

## Limits

- The deep-research pass that was to search for further openly licensed recordings (for example public-domain DVIDS Patriot footage) stopped when the web-search quota ran out. Only the six clips already in the archive were measured.
- Audio verdicts come from signal analysis, not listening. They should be confirmed against each file's Commons description.
- The sound model's acoustic efficiency, Strouhal number, directivity and sonic-boom amplitudes are published-order model values, not measurements of these missiles.
- No AI-generated images were made: generated pictures of real missiles would be fabricated media, and no design comps were needed for this change.
- The 21st.dev component catalogue was not connected in this session, so no catalogue components were installed.
