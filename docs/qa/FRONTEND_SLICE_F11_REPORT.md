# Frontend Slice F11: researched missile exteriors in 3D, accurate launch-simulation airframes

Date: 2 December 2026. Branch: `feat/frontend-slice-f11-launch-sim-3d-airframes`, stacked on the F10 branch (PR #6).

## Scope

The owner asked for better graphical simulations of every missile launch, and for each system's missile types to be shown in 3D in depth and with accurate details.

## Model sourcing

Openly licensed real-world 3D models were researched first (`research_notes/SAM missile exterior configurations/open_3d_models.md`). The findings rule them out:

- **No museum scans:** no museum or public body publishes an openly licensed 3D scan of any of these missiles.
- **No Commons models:** Commons accepts only untextured STL, and holds none of these missiles.
- **Sketchfab:** about 35 CC BY models cover 15 of the 25 systems, but almost all are game assets with no stated reference, and some are rips. Nothing usable exists for the other ten.

So the exhibits stay procedural, but each is now built from that missile type's own researched configuration, with every part's basis shown. Nothing is a scan or CAD model, and the page says so.

## Research

Seven research tracks covered the 39 missile types, each recording dimensions with source URLs and exterior configuration. Notes are in `research_notes/SAM missile exterior configurations/`; the synthesis is in `reports/SAM missile exterior configurations.md`. The tracks:

- Indian missiles
- Soviet legacy missiles
- Soviet short-range missiles
- Modern Russian missiles
- Israeli and British missiles
- Benchmark missiles
- Openly licensed 3D models

Configuration means stages and diameters, nose, every surface set, intakes, launch method and paint as photographed, plus labelled "read from photo" observations naming each Commons file and its licence. Only exterior shape, dimensions and launch method were collected; seeker, guidance, warhead and engagement data were excluded.

## What shipped

### Data

- **`data/seed/airframes.json`:** 33 exterior configurations. Each has a body profile in stations, nose kind, every surface set (count, roll, position, chord, taper, span, sweep), intakes, raceways, nozzle, paint, and launch method and ignition. Each part states its basis: a registered source, or the photograph it was read from. Fin roll that no evidence shows is flagged `rollAssumed`, and ignition no source states is `unstated`.
- **`missiles.json`:** 45 cited length and diameter facts, for example:
  - Akash Mk-1 diameter from DDP MoD;
  - QRSAM from DDP MoD;
  - VL-SRSAM and Barak-8 from BDL;
  - 48N6 from Air Power Australia;
  - 9M317E and 9M317ME from missilery.info;
  - Igla from a Tomsk Polytechnic University manual;
  - Aster 15 from Eurosam.
- **`sources.jsonl`:** 37 sources: official, manufacturer and technical references, plus the Commons photographs used.
- **Release:** `rel_2026_12_v12_f11` (v1.4.0) is cut and frozen. v1.3.0 keeps its published digests and reports its changed `sources` export.
- **Validator:** checks every spec. Stations must be ordered and inside the round. A booster must be present exactly when two stages are documented. Every basis must resolve to a registered source or an approved same-system photograph or Commons image source. Confidence must match the basis.
- **Still class-typical:** six types have no usable evidence: 40N6 (missile dimensions unpublished), HQ-9 and HQ-9B (sources conflict, and no licensed photo shows the bare missile), Trishul (no openly licensed photo), and the two SAMAR rounds (surface planforms not researched).

### 3D exhibit (`System3DScene`, `airframe-model.tsx`, `System3DViewerShell`)

- **Type switcher:** one exhibit per missile type.
- **Shape:** each type's own body profile, nose, surfaces, intakes and paint, at its cited length and diameter.
- **Lighting:** studio lighting from emissive light panels, so no image files are fetched, plus contact shadows and clear-coated paint.
- **Dimension lines:** marked "(cited)", "(estimated)" or "(class-typical)".
- **Scale and container:** a 1.8 m scale figure; an optional canister or launch tube, labelled when its size is assumed.
- **Zones:** clickable zones glow softly only after a visitor picks one, so the paint reads true at first.
- **Feature list:** the text alternative to the 3D view. Each feature is tagged "cited", "read from photo" or "class-typical", with links to the configuration basis.
- **Missing dimensions:** a type with no cited length is drawn at a typical size for its class (MANPADS, short, medium or long range) and says so.

### 2D profile (`AirframeProfile`)

- **Drawing:** the selected round to scale, nose left. Surfaces are shown as seen from the side (full planform at top and bottom, foreshortened at 45°, omitted when edge-on), along with the booster joint, intakes, nozzle, dimension lines and the four zone pins.
- **Fallback:** it replaces the hand-drawn class silhouette and is also what visitors without WebGL see.

### Launch simulation (`LaunchSimulatorScene`)

- **Airframe:** each launch flies the round's own airframe.
- **Booster:** a separating round sheds its real booster, which tumbles away on a drag-damped arc.
- **Folding surfaces:** they stay stowed until the round clears its canister or tube, then open.
- **Plume:** starts at the nozzle exit.
- **Launchers:** rails, the canister pair and the shoulder tube are sized to the round instead of one fixed size.
- **Launch mode:** a spec's documented ignition sets hot, cold or eject launch when the launcher record is silent.

### Fixes

- **Flight chart:** its scale bar no longer causes a hydration mismatch. Server and browser differed in the last floating-point digits, so the values are now rounded.
- **Contrast:** pressed toggles in the exhibit viewer and 2D schematic failed WCAG colour contrast (4.32:1). They now use the tinted pressed style.
- **3D labels:** dimension labels are canvas sprites instead of DOM overlays, which removes React "synchronous unmount" errors.

## Verification

| Check | Result |
| --- | --- |
| `node scripts/validate_seed_and_export.mjs` | Pass: 233 sources, 39 missile types, 33 airframes, 12 releases (3 frozen) |
| `npx vitest run` | 185 / 185 (new: per-round dimensions, layout, side profile, feature text, every catalogued round laid out without degenerate geometry; release drift) |
| `npm run lint`, `npx tsc --noEmit`, `npm run build` | Pass |
| `npx playwright test` (desktop and mobile Chrome, axe WCAG 2.x AA) | 57 passed, 19 skipped (desktop-only suites), 0 failed. New `f11-airframes.spec.ts`: type switcher, feature list with basis tags and source links, class-typical labelling, the to-scale 2D profile, and a simulator launch with no page errors |
| Visual review | Headless-Chrome screenshots of eight exhibits (`docs/qa/F11_EXHIBITS.jpg`: Akash Mk-1, V-750, Aster 30, Igla, PAC-2 GEM-T, Python-5, Barak-8, 3M9) and of simulator frames; launcher view checked in the browser pane |

## Limits and items for the owner

- **Proportions:** planform sizes, chords and stage-joint positions that no source publishes are read from photographs, so they are approximate. The feature list and notes say which.
- **Paint:** paint often follows a museum or exhibition round, and each note says so.
- **Unconfirmed launch details:** hot or cold launch is unstated for Barak-8, Barak-1, Aster, QRSAM, VL-SRSAM, VSHORADS, Kusha, SPYDER and Akash-NG. The simulator then follows the launcher record.
- **Release approval:** release v1.4.0 is recorded as approved, as in earlier slices; please confirm it.
- **Other browsers:** Firefox and WebKit were not run.
