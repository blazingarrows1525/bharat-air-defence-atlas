# 3D Exterior, Launch Simulator & Launch Audio Audit (`3D_AND_LAUNCH_EXHIBIT_AUDIT.md`)

- **Date:** 6 December 2026
- **Scope:** Phases D, E, and F of the Slice F14 upgrade across procedural 3D airframe exhibits, the physics-based Launch Simulator, `data/seed/airframes.json`, `data/seed/launch_audio.json`, and `docs/3d/3D_ASSET_ACQUISITION_REGISTER.csv`.

---

## 1. Open-Source 3D Model Survey & Licensing Conclusion (Phase D)

Per [`research_notes/SAM missile exterior configurations/open_3d_models.md`](../../research_notes/SAM%20missile%20exterior%20configurations/open_3d_models.md) and [`docs/3d/3D_ASSET_ACQUISITION_REGISTER.csv`](../3d/3D_ASSET_ACQUISITION_REGISTER.csv):

- **Museums / Wikimedia Commons:** Zero verified museum 3D scans (`GLB`, `glTF`, `OBJ`) exist for India's `22` verified SAM systems or `3` comparative systems.
- **Sketchfab / Community Assets:** Third-party CC BY game assets contain unverified proportions or variant mismatches (e.g., wrong block variants or unverified dimensions) and cannot be represented as historically authoritative museum scans.
- **Architectural Decision ([`ADR-003`](../adr/ADR-003-r3f-procedural-exterior-3d-with-2d-fallback.md)):** Retain deterministic procedural procedural-and-photographic reconstructions driven by validated `data/seed/airframes.json` dimensions, with explicit honesty badges and full column synchronization across all `26` system rows in `3D_ASSET_ACQUISITION_REGISTER.csv` (repaired shifted columns in rows `12–21`) and `docs/3D_ASSET_REGISTER.csv`.

---

## 2. Procedural 3D Exhibit & GPU Improvements (`System3DScene`, `airframe-model`, `System3DViewerShell`)

| Component | Before (F13 Baseline) | Slice F14 Upgrade | Truth / Fidelity Boundary |
|---|---|---|---|
| `apps/web/src/components/airframe-model.tsx` | Unbeveled extruded fins, un-chamfered raceways, plain cylinder intakes, duplicate GPU geometry allocations per render | Ref-counted `GEO_CACHE` GPU geometry cache with cleanup disposal; chamfered airfoil bevels (`bevelEnabled: true`); sculpted tapered ramjet `Intakes`; translucent `GlassDomeNose` + bezel on `"dome"` seekers; shroud ring on `Nozzle` | Proportions, staging, and surface planforms strictly derive from `AirframeSpec` and `basis[]` provenance |
| `apps/web/src/components/System3DScene.tsx` | 3-capsule snowman scale figure; flat plinth box; basic lighting | Articulated `1.8 m` human scale mannequin + stand base; sculpted V-cradle stanchions + perimeter plinth ring; 3-point studio `Lightformer` lighting rig; `64`-segment main hull; interactive 3D `ZonePins3D` (`1..4`) matching 2D `AirframeProfile`; `expandedStage` viewport option | Interactive zone pins map strictly to documented exterior zones (`nose`, `midbody`, `propulsion`, `fins`); zero internal seeker/warhead cutaway modelling |
| `apps/web/src/components/System3DViewerShell.tsx` | Static `"procedural build"` subtitle and collapsed metadata | Explicit dynamic `Truth classification` badges (`Photo-Referenced Procedural Exterior`, `Documented Exterior Reconstruction`, `Class-Typical Illustration (Procedural)`), `Expand Stage` toggle, raised `text-xs` accessible controls | Displays cited dimensions separately from class-typical estimates; links cleanly via `sanitizeExternalUrl()` |

---

## 3. Launch Simulator Scenery, Cover Settlement & VFX (`LaunchSimulatorScene`, `LaunchSimulator`)

1. **Six Representative Scenery Environments (`LaunchEnvironment`):**
   - Added `"proving_ground"`, `"coastal_range"`, `"scrubland"`, `"highland"`, `"naval_deck"`, and `"exhibition_apron"` with procedurally seeded ground textures (`makeGroundTexture(env)`), terrain ridge relief (`Hills`), and coastal horizon water plane on `"coastal_range"`.
   - `LaunchSimulator.tsx` applies smart provenance-aligned defaults (`ship` -> `naval_deck`; sea/coastal ranges such as `VL-SRSAM`, `VSHORADS`, `QRSAM`, `MRSAM`, `Barak` -> `coastal_range`; land mobile `Patriot`/`S-400`/`HQ-9` -> `scrubland`; others -> `proving_ground`) while allowing user switching and displaying the explicit disclosure: `Representative {setting} setting (illustrative — not a real site).`
2. **Canister Cover Settlement Mechanics:**
   - Replaced abrupt `2.6 s` canister cover disappearance with deterministic ballistic impact and permanent ground resting position beside the canister/launcher so pause, replay, and timeline scrubbing remain reproducible.
3. **Finish & Propellant Provenance:**
   - Finishes explicitly disclose whether `paint` provenance exists in `airframe.basis` (`Exterior finish references documented photography` vs `Neutral exhibition finish (missile paint scheme not individually cited)`).
   - Retains documented `VL-SRSAM` smokeless propulsion plume attenuation and non-operational boundary (no radar beams, seeker lock, target aircraft, or intercept logic).

---

## 4. Launch Audio Attribution (`launch-acoustics.ts`, `LaunchRecordingPlayer`, `LaunchSimulator`, `/media`)

- `data/seed/launch_audio.json` holds `11` measured Wikimedia Commons clips: `4` exact-round natural launch recordings (`rec_vshorads_2022_maiden` [`msl_vshorads`], `rec_qrsam_2020_flight_test` [`msl_qrsam`], `rec_shtil_9m317m_2022` [`msl_vl_shtil`], `rec_igla_northern_fleet_2017` [`msl_9m39`]), `4` system-level natural recordings where the source does not name the specific round (`rec_s400_ashuluk_2013`, `rec_s400_ashuluk_2020`, `rec_patriot_crete_2017`, `rec_patriot_gopro_2017`), `1` music clip (`rec_akash_goi_clip`), and `2` unverified tracks (`rec_iadws_2025_composite`, `rec_kub_balt_2017`).
- `isRoundSpecificRecording(recording, missileId)` in `launch-acoustics.ts` returns `true` only when `missile_ids` explicitly includes the active missile round, and `recordingsForMissile()` ranks exact-round clips ahead of system-level (`missile_ids: []`) clips.
- `LaunchSimulator.tsx`, `LaunchRecordingPlayer.tsx`, `MediaItemCard.tsx`, `MediaArchiveClient.tsx`, and `SystemDossierClient.tsx` distinguish `"Original recording, natural sound · Exact round named"` from `"Original recording, natural sound · System-level clip"`, expose a `Clip` selector when multiple natural recordings exist for a system, and keep synthesized Web Audio clearly separated (`Model sound`).

---

## 5. Verification Summary

- `node scripts/validate_seed_and_export.mjs`: Pass (`236` sources, `107` claims, `82` events, `25` verified systems, `39` variants, `103` media assets, `39` missile types, `11` launch recordings, `13` releases with `4` frozen).
- `vitest run` (`26` files): **`200 / 200` tests passed** (including `tests/unit/launch-acoustics.test.ts` [`13` tests], `tests/unit/launch-simulation.test.ts` [`12` tests], `tests/unit/exhibit-airframe.test.ts` [`11` tests]).
- WebGL Visual Captures (`scratch/phase_d_3d/` & `scratch/phase_ef/`): Verified `akash_3d.png`, `samar_3d.png`, `trishul_3d.png`, `akash_highland_launch.png`, `vlsrsam_coastal_launch.png`, and `s400_canister_recording.png` under SwiftShader WebGL with zero console errors, zero page errors, and zero pre-click third-party requests.

---

## 6. Next-phase review (6 December 2026, branch `feat/next-phase-audit-f15`)

Checked against the current code rather than the F14 text:

| Item | Finding | Action |
|---|---|---|
| Truth labels | `System3DViewerShell` maps `spec.confidence` to *Class-Typical Illustration (Procedural)*, *Documented Exterior Reconstruction* or *Photo-Referenced Procedural Exterior*; the notes say "a procedural model, not a scan or CAD drawing; nothing inside the airframe is shown". No asset is described as a scan, photogrammetry or manufacturer CAD. | None |
| Airframe coverage | 35 airframe records for 39 missile types. `msl_trishul`, `msl_40n6`, `msl_hq9`, `msl_hq9b` have none and render class-typical shapes, labelled as such. | Recorded as NP-17 (needs research + data release) |
| Finish evidence | 24 of 35 airframes cite a photograph for `paint`; the rest use the neutral exhibition finish and say so. There is no finish-level record (finish id, period, operator, source per finish) as the brief describes. | Recorded as NP-16; no camouflage invented |
| Render loop | The exhibit turntable rendered continuously, also when scrolled away or in a background tab. | Fixed: `frameloop` switches to `never` off screen / tab hidden (NP-09) |
| Context loss | Exhibit fell back to 2D with no way back except reload. | Fixed: "Try 3D again" remounts a fresh canvas; e2e test extended (NP-10) |
| `dpr` | Exhibit `[1, 1.5]`; simulator `[1, 1.25]` standard, `[1, 2]` cinematic. | None |
| Canister cover | F14 settles the cover deterministically. It now raises a 2.2 s dust puff at impact, computed from simulation time (same frame on pause/scrub/replay), and the scenery note says the cover and dust are a representative illustration, not a documented fragment pattern. | NP-12 |
| Simulator off-screen | Not paused: its clock drives the synchronised original recording, and pausing rendering would desynchronise the audio. | Deliberately unchanged |
| Default scenery | Chosen from substrings of the system name (`defaultEnvironmentFor`). Works, but is not data-driven. | Recorded as NP-15 |
| New third-party 3D assets | No new search this phase; the F14 negative result in `docs/3d/3D_ASSET_ACQUISITION_REGISTER.csv` stands. No GLB was downloaded or added. | None |
| Audio | Seed re-read: 4 exact-round natural (VSHORADS, QRSAM, VL-Shtil 9M317M, Igla 9M39), 4 system-level natural (S-400 ×2, Patriot ×2), 1 music (Akash), 2 unverified (IADWS, Kub) — matches the register. A recording that fails to load now frees the playback slot and returns Sound to Off. | NP-03 |

