# Frontend Slice F7: missile types, proof media, physics-based launch simulation

Date: 1 December 2026. Branch: `feat/frontend-slice-f6-launch-simulator`. F6 and F7 are uncommitted together.

## Request

Add the different missile types of each SAM, with proof (photographs, launch videos), and replace the basic simulation with a detailed, realistic one. Apply the installed UI skills: frontend-design, frontend-ui-engineering, cartography-geoviz, design-taste-frontend (both versions), redesign-existing-projects and qt-ui-design. The dataviz skill was also loaded before the charts were built.

## What shipped

### Missile types (39 across 25 systems)

`data/seed/missiles.json` adds the missile-type records.

- **Facts:** each fact cites one of the following:
  - an approved claim of the same system (61 of the 98 facts reuse existing claims);
  - a registered source with a locator. The sources are:
    - CSIS Missile Threat: S-400, Patriot and SAMP/T;
    - Wikipedia revisions pinned by oldid, labelled as reported;
    - Missilery.info reference tables;
    - a Business Today report on the Kusha family;
    - existing ausairpower and PIB sources.
- **Accessibility of sources:** manufacturer sites for Rafael and Rosoboronexport blocked automated access. Their missiles are cited to the references above, labelled as reported. Facts from copyrighted pages are cited with a locator, not quoted.
- **Status:** every type carries an honest status, for example "Fired by this system family; Indian loadout not confirmed" for 48N6 and 40N6, "Planned" for SAMAR-2, and "Contracted for India" for VL-Shtil and Tunguska.

### Proof media (39 records)

| Kind | Items |
| --- | --- |
| Native Commons video (plays after a click) | Akash launch, QRSAM test, VSHORADS maiden test, IADWS maiden tests (GODL-India); S-400 firing at Ashuluk, 9M317M in 3S90M vertical cells (Russian MoD, CC BY 4.0) |
| YouTube, official uploaders | IAI MRSAM test; MBDA Aster 30 double firing; Marine nationale Aster 30 firings (×2) |
| YouTube, news publishers | ThePrint (QRSAM), The Economic Times (Akash-NG), Hindustan Times (Army MRSAM) |
| Missile and launch photographs | Akash (Bengaluru memorial), Akash-NG maiden launch, V-750, Sea Cat launch (1972) and the Indian Army Tigercat (2022), an Indian Osa-AKM firing, Python-5 (Rafael's own upload), I-Derby, R-73, R-27, INS Kochi MRSAM firing, Barak-8 (Paris 2009), INS Satpura Shtil-1 launcher, Barak-1 launch and missile, 9M39 on a Gibka mount, Igla-S, 3M9 on a 2P25 and a 3M9 cutaway, 9M37, PAC-3 MSE, an Aster 30 launch from Forbin, HQ-9, HQ-9B, 9M33 |

A one-pass check found every image, poster and video URL returned HTTP 200 (45 of 45). Footage of combat or strikes was deliberately excluded, for example a crawled video of a destroyed S-400 launcher.

### Simulation

- **Physics:** documented in `docs/design/LAUNCH_SIMULATOR.md`:
  - a round Earth with RK4 integration;
  - the US Standard Atmosphere 1976;
  - Mach-dependent drag and burning mass;
  - booster separation;
  - cold and soft launch;
  - pitch-over, gravity turn and programmed glide;
  - calibration to documented figures with energy anchored to documented or class-typical speed.
- **Scene:**
  - true metres with a logarithmic depth buffer;
  - missiles built from cited dimensions;
  - a spent booster arc;
  - a pressure-dependent plume with shock diamonds;
  - an attached, wind-drifting smoke ribbon;
  - four times of day;
  - seven cameras.
- **Interface:**
  - the to-scale missile lineup and cited fact sheets;
  - a missile and launcher selector;
  - real-time playback;
  - telemetry small multiples, each with one axis, a hover crosshair and click-to-seek;
  - a profile chart that states its vertical exaggeration, with a scale bar;
  - a CSV export;
  - a "How this flight was built" table.

### How the skills were applied

- **frontend-design:** the lineup is the one memorable element, a museum wall-chart drawn to scale. The rest stays quiet. Copy uses sentence case in the new sections.
- **cartography-geoviz:**
  - the profile chart is honest about its vertical exaggeration and offers true scale;
  - it carries a scale bar and labelled units;
  - the 3D ground carries 1 km and 10 km grid lines as scale reference;
  - ground distance is measured along the Earth's surface.
- **dataviz:** one measure per chart (no dual axes), with the single series in the ink token. The accent is reserved for the current-time marker. Every chart has a hover layer, and the CSV export serves as the table view.
- **qt-ui-design (web-applicable rules):**
  - progressive disclosure and Hick's law: primary controls are separated from playback, camera and scene groups;
  - keyboard operation;
  - colour is never the only cue (labels on every state).
- **frontend-ui-engineering, design-taste and redesign:**
  - the existing tokens and stack are reused, with no new dependencies;
  - loading, empty and no-WebGL states are covered;
  - phone-width layouts collapse to one column;
  - reduced motion is respected.

## Verification

| Check | Result |
| --- | --- |
| `node scripts/validate_seed_and_export.mjs` | Pass: 189 sources, 96 media, 39 missile types |
| `npm run lint` / `npm run typecheck` | Pass |
| `npx vitest run` | 142 / 142 pass |
| `npm run build` | Pass |
| Browser check | S-400 48N6 cold launch (ejection cloud, ignition above the canister); Akash inclined launch at dusk; Barak-8 from a ship at night; Aster 30 boost with the booster attached, then the sustainer after separation; telemetry charts; lineup alignment fixed after review |
| `npx playwright test` | See CHANGELOG / final report |

## Limits

- Many rounds have no publicly verified length, range or speed. Those flights use labelled class defaults or relative units, and the lineup draws them dashed.
- Rafael and Rosoboronexport pages could not be fetched automatically. Their missiles cite reference sources marked as reported.
- Photos and Commons videos are hotlinked from upload.wikimedia.org (the existing pattern). No local derivatives were made.
