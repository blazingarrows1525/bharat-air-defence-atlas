# Changelog

All notable changes to **Bharat Air Defence Atlas** are documented in this file following semantic versioning and human-impact grouping.

## [Unreleased] - P7: landing page, system pages and catalogue (2026-12-22)

- **Changed (home):** the six launches are now named buttons. Each shows its missile at true scale beside a person, and the 3D launch loads only when played. Two overlapping system lists became one index, "How India came by each system", with a photograph that follows the pointer or keyboard focus. The opening copy sits on a stronger scrim so it is readable before the 3D sky loads.
- **Changed (system pages):** each opens with six key figures (length, diameter, launch weight, top speed, published range and altitude), every one linked to its source or marked "Not published". "At a glance" draws the system's measured missiles to scale beside a person. Section names are plainer, and each page links to the previous and next system.
- **Changed (catalogue):** a compact register with a photograph, a short summary and cited figures from one named missile per system. India's systems come first; comparators sit under "For comparison, not in Indian service".
- **Fixed (performance):** on computers with no graphics card the home page drew its 3D opening on the processor at about 2 frames a second and held up every click. Those visitors now get the photographed sky with the same chapters. This had also failed the automated checks on `main` since P6.
- **Fixed (home):** Trishul, a cancelled Indian design, was filed under systems bought from other countries.
- **Removed:** the unused era picker, and the launch panel's unused full-page layout and autoplay switch.
- **Changed (tests):** `E2E_PORT` moves the browser tests off port 3005 when another program holds it.

## [Unreleased] - P6: eight more systems and launch realism (2026-12-21)

- **Added (data, release v1.10.0):** eight global comparators (41 systems, 57 rounds), each pinned to one Wikipedia revision and placed beside its Indian peer or regional context: Tor-M1 (9M330, peer to QRSAM), Pantsir-S1 (57E6, successor in role to Tunguska), Crotale (R440; Pakistan Air Force operator), HQ-7 / FM-90, Spada 2000 / Aspide 2000 (Pakistan's 2007 order), CAMM / Sky Sabre (cold soft-vertical-launch peer to VL-SRSAM), Arrow 2 and David's Sling / Stunner (BMD peers to PDV, AAD and AD-1). Source caveats are kept: the Pantsir round's diameter is left out (uncited in the source) and David's Sling figures are marked as estimates. Twenty rights-cleared Commons photographs come with them (five systems meet three; Spada and David's Sling have two, Crotale one).
- **Added (simulator):** heat shimmer: the image bends along the exhaust behind a burning motor, strongest at the nozzle and scaled by live thrust; with a lens vignette and faint sensor grain, as the final pass of the simulator's own effects pipeline.
- **Fixed (performance):** P4 had added a second post-processing composer on top of the simulator's existing one (bloom, depth of field, motion blur), rendering the scene twice on the effects tiers; it is removed and its lens work folded into the existing pipeline.
- **Fixed (images):** forty Commons thumbnail URLs added in P5 and P6 carried a tracking query string that stopped responsive `srcset` images on small originals; they are clean Commons paths again.

## [Unreleased] - P5: photographs for the new systems (2026-12-21)

- **Added (data, release v1.9.0):** twenty rights-cleared Wikimedia Commons photographs (GODL-India, public domain, CC BY, CC BY-SA; each licence read from the file's metadata and each picture checked before captioning). The Indian BMD interceptors, S-300PMU, Buk-M1, NASAMS, Iron Dome and THAAD now meet three photographs each; HQ-16 / LY-80 has two and IRIS-T SLM none located (recorded in the photo register).
- **Added (3D):** the 9M38M1 (Buk-M1) exterior, read from a side-on museum photograph with its cited 860 mm wingspan, replaces the class-typical shape.

## [Unreleased] - P4: Range Instrumentation identity, eight more systems, lens grade, faster home (2026-12-19)

- **Added (data, release v1.8.0):** eight systems, 33 in all. India's ballistic missile defence interceptors (PDV, AAD and the Phase-II AD-1) from four Ministry of Defence PIB releases; seven global comparators pinned to single Wikipedia revisions: S-300PMU (5V55R), Buk-M1 (9M38M1), NASAMS (AIM-120), IRIS-T SLM, Iron Dome (Tamir), THAAD and HQ-16 / LY-80. Ten new round fact sheets (49 rounds); rounds without a published size are listed unmeasured and drawn class-typical. New category "Ballistic missile defence interceptor".
- **Changed (identity):** "Range Instrumentation" replaces Twilight Range: gunmetal graphite surfaces, steel hairlines, amber as the single live signal, near-square machined corners, corner-bracket instrument panels and a faint survey grid. Brand mark, favicon, app icons and social card recoloured. Every token pair still passes WCAG 2.2 AA.
- **Added (3D):** a lens grade for the launch story and the simulator's effects tiers: plume bloom above the HDR sky, ACES filmic roll-off, vignette and faint sensor grain (`components/scene-grade.tsx`, `@react-three/postprocessing`).
- **Fixed (performance):** the home page no longer downloads ~50 MB on load. The six-launch showcase waits for a press and unmounts when scrolled away (it was autoplaying with 2K and 4K skies and ground textures); the turntable exhibit mounts only near the viewport; the story scene's shadow map and pixel ratio are capped below laptops. Three WebGL contexts at once become one.
- **Fixed (assistant):** a unit-cost question is answered only from a cost record about the system it names; before, an unknown or comparator system could borrow Indian contract values. Comparator guards cover the seven new comparators.

## [Unreleased] - P3: Twilight Range redesign, live-launch landing, launch signatures and distinct sound (2026-12-19)

- **Changed (identity):** a new site-wide "Twilight Range" theme (night indigo, contrail ink, plume amber, horizon violet) replaces Museum Light as the default; Rajdhani and Hind (Indian Type Foundry, with Devanagari) replace Space Grotesk and IBM Plex Sans; the "Record Trace" mark replaces Open Folio in the header, favicon, app icons and social card. Every token pair still passes WCAG 2.2 AA (tested per theme); amber controls change colour instantly so no frame drops below 4.5:1.
- **Added (home, round 2):** the page opens on a scroll-driven 3D launch story: one persistent dusk range whose camera and simulation clock follow the scroll through six chapters (range, record, ignition, boost, sustain, altitude), with live model readouts, force arrows and the Mach cone. 3D now shows by default on tablets and laptops (folds only below 640 px).
- **Added (simulator):** a "Forces" toggle draws live thrust, drag and weight arrows and the shock cone above Mach 1.
- **Added (home):** the page also plays the launch simulator itself, a silent loop of real simulator launches of different launch signatures at dusk and night (autoplay on large screens only; tap to play on phones and with reduced motion; pause control; paused off screen). A true-scale line-up stands every round with a cited length beside a 1.8 m figure, naming rounds with no verified length instead of guessing; a turntable exhibit draws a researched round from linework into metal.
- **Added (simulator):** each round's launch signature (integral rocket-ramjet, separating booster, dual pulse, cold start, eject and shoulder launch, reduced smoke, class default) from its own records sets the flame's colour, size, shock diamonds and flicker, its smoke tint and density per flight phase, a light-off flare where its records call for one, and a phase-coloured flight path. Shown on the page with its basis and marked illustrative.
- **Added (sound):** every round sounds different: a timbre from its documented diameter (body ring), length (longitudinal mode), launch method (launcher resonance) and motor family (weight and brightness), plus an illustrative per-round character. Where the records match a sibling round, the page says the difference is illustrative, not evidence.
- **Added (scenery):** cover blow-out for every canister, tube and vertical-canister round on land and at sea; dust and falling grit on every land launch, including cold and eject starts; live crew who flinch at ignition and follow the round (binoculars, pointing, headsets), a viewing stand of observers, a camouflage net and a tracking camera; an illustrative truck mount for systems recorded with fixed launchers (S-75, S-125), labelled as not an Indian configuration.
- **Added (compare):** the compared systems' rounds stand at true scale, global comparators in their own group.
- **Docs:** `docs/qa/P3_PLATFORM_REDESIGN_REPORT.md`.

## [Unreleased] - P2-20: short flights stay on the missile (2026-12-10)

- **Fixed (simulator, audit P2-14):** the chase and onboard cameras ease in the missile's own frame, so a fast round no longer leaves them about 100 m behind; flights under 30 s (MANPADS, Seacat, Trishul and other short-range rounds) stay on the chase until the closing side view instead of a wide trail shot of open sea.
- **Added (tests):** the audit hook logs each director shot; `p2-20-short-flight-camera.spec.ts` checks the VSHORADS and Akash shot order.
- **Docs:** `docs/qa/P2_20_SHORT_FLIGHT_CAMERA_REPORT.md`; evidence in `reports/p2-20/`; register row P2-14 added.

## [Unreleased] - P2-19: billowed launch smoke (2026-12-10)

- **Fixed (simulator, R-06):** launch-cloud puffs no longer read as round soft discs: a firmer edge, a deeper billowed rim and (Cinematic and Ultra) finer patchy detail, windowed so no puff is cut by its sprite square.
- **Changed (simulator):** the puff sort uses a packed native sort (0.27 ms for 1,600 puffs, was 0.38 ms) and refuses more puffs than it can index.
- **Docs:** `docs/qa/P2_19_BILLOWED_SMOKE_REPORT.md`; evidence in `reports/p2-19/`.

## [Unreleased] - P2-17 and P2-18: smoke drawn back to front; stand-in ground in the scan's colour (2026-12-10)

- **Fixed (simulator, R-06):** launch-cloud puffs are sorted farthest first each frame and only live ones drawn, so near puffs no longer get painted over by far ones. Subtle, clearest at ignition.
- **Fixed (simulator):** until the ground scans download (up to 19 s on a slow line), the stand-in ground is tinted with the scan's recorded average colour. Highland reads olive at luminance 60, not pale grey at 79; the loaded photograph is 51.
- **Docs:** `docs/qa/P2_17_SMOKE_SORT_REPORT.md`, `docs/qa/P2_18_STANDIN_GROUND_REPORT.md`; R-05 and R-06 register rows updated.

## [Unreleased] - P2-16: abandoned skies stop downloading (2026-12-10)

- **Fixed (simulator):** a sky that is no longer wanted (another time of day or quality) is aborted, so it no longer holds up the one that replaced it. At 26 Mbit/s the photographed sky now shows in 2–4 s for day (was 6–9.5 s) and in under 2 s for dusk (was 2–4 s).
- **Docs:** `docs/qa/P2_16_SKY_ABORT_REPORT.md`; evidence in `reports/p2-16/`.

## [Unreleased] - P2-15: photographs load smallest first (2026-12-10)

- **Fixed (simulator):** the photographed sky and ground show at 2K first and the 4K set replaces them when it arrives, instead of a procedural stand-in for the whole 4K download (about 50 MB). Throttled to 50 Mbit/s: the stand-in ground (6–8 s after choosing Cinematic) is gone, and a dusk switch shows the dusk photograph within 1 s instead of 4 s.
- **Fixed (simulator):** scans already on screen stay until the next set has loaded.
- **Docs:** `docs/qa/P2_15_PHOTO_LOADING_REPORT.md`; evidence in `reports/p2-15/`.

## [Unreleased] - P2-14: the phone stage (2026-12-10)

- **Fixed (simulator):** on a phone the readout panel no longer covers the top third of the 3D stage; below the `sm` breakpoint it shows Time, Phase, Altitude and Speed in two rows, and Ground distance, Dynamic pressure and Lens show from `sm` up.
- **Fixed (simulator):** labels keep clear of the readout panel (its rectangle is a label blocker, measured on resize).
- **Docs:** `docs/qa/P2_14_PHONE_STAGE_REPORT.md`; evidence in `reports/p2-14/`.

## [Unreleased] - P2-13: dawn, dusk and night light (2026-12-10)

- **Fixed (simulator):** dawn and dusk ground no longer reads darker than the moonlit night (stronger sky fill when the sun is a few degrees up): night 27.9, dusk 31.8, dawn 33.6, day 50.8 ground luminance.
- **Fixed (simulator):** at night only the exhaust blooms; stars no longer swell into soft blobs and labels stay crisp (bloom threshold 1.2).
- **Docs:** `docs/qa/P2_13_LIGHT_REPORT.md`; evidence in `reports/p2-13/`.

## [Unreleased] - P2-11: realism pass (2026-12-10)

- **Added (simulator, Cinematic and Ultra):** soft smoke: a depth pre-pass lets every puff fade where it meets the ground, deck or sea instead of ending in a cut line (P2-07); no measurable frame-rate cost.
- **Changed (simulator):** the opening shot of land launchers is a closer three-quarter view through a 50 mm lens, so the detailed launchers fill the frame (NP-20); inclined ship launchers get the beam shot.
- **Changed (simulator):** the horizon is three layered ranges with irregular crests, foot-to-crest colour and per-range haze, instead of one grey band (R-05, partial).
- **Fixed (simulator, P2-12):** the far ground meets the photographed ground in the same colour; the darker strip below the horizon is gone.
- **Docs:** `docs/qa/P2_11_REALISM_PASS_REPORT.md`; evidence in `reports/p2-11/`.

## [1.7.0 data] - P2-9: evidence expansion (2026-12-10)

- **Added (data):** three GODL-India Ministry of Defence photographs from Wikimedia Commons: two of the Indian Army MRSAM flight-tests (4 Apr 2025) and a QRSAM launch from the IADWS maiden tests (23 Aug 2025), each viewed and captioned with its stated limits.
- **Recorded (data):** a fresh Commons search found no Trishul photograph (only a user drawing, not used), no further Kusha photograph and no new launch audio.
- **Release:** data release v1.7.0 (`rel_2026_12_v15_p29`), frozen with 36 file digests; it also collects P2-3's platform records.
- **Docs:** `docs/qa/P2_9_EVIDENCE_REPORT.md`.

## [Unreleased] - P2-8: landing effects (2026-12-10)

- **Added (home):** the hero's backdrop is the launch simulator's own sky (CC0 Poly Haven photographs), running dawn to night as you scroll; credited on the page.
- **Added (home):** "From the archive": a pointer trail of the archive's own approved, credited photographs, with every photograph listed as a link with its credit.
- **Added (home):** the decades chronology as a ledger with page turns, arrow keys and back/forward support; phones and reduced motion keep the plain list.
- **Changed (site):** a liquid-glass header (blur, saturation and rims, 86% opaque for AA contrast); restrained follow text on the home h1 and three section titles.
- **Accessibility:** every effect off under reduced motion (system setting or the site's switch); no layout shift (CLS 0); LCP 0.9-1.1 s desktop lab; no axe violations.
- **Docs:** `docs/qa/P2_8_LANDING_REPORT.md`; evidence in `reports/p2-8/`.

## [Unreleased] - P2-7: quality tiers (2026-12-10)

- **Added (simulator):** an Ultra graphics tier on desktop-class devices: 4K skies and ground on any canvas, 4096 px soft sun shadows, denser smoke and vegetation, 1.5-2x supersampling and 8x MSAA. Phones keep Standard and Cinematic.
- **Changed (simulator):** when the frame rate falls the stage steps down one tier at a time (Ultra, Cinematic, Standard) and names the tier it switched to.
- **Fixed (simulator):** smoke, dust and glare point sizes ignored the screen's pixel ratio, so smoke drew at half size on high-density screens.
- **Docs:** `docs/qa/P2_7_QUALITY_TIERS_REPORT.md`; evidence in `reports/p2-7/`.

## [Unreleased] - P2-6: cinematography (2026-12-10)

- **Added (simulator):** the director keeps to 35-600 mm lenses (35 mm equivalent), shown on the HUD, with an opening shot per launch method that widens to keep the launch point in frame.
- **Added (simulator):** camera shake when the sound of ignition or the burst reaches the camera (distance over the speed of sound, the sound model's rule); off with reduced motion.
- **Added (simulator, Cinematic):** thin-lens depth of field at f/2.8 on close shots, and depth-masked motion blur on the missile over a 1/48 s shutter.
- **Changed (simulator):** labels move around their anchor to keep clear of the missile, plume, launch cloud and each other, and hide when they cannot; checked on every frame by a test hook (0 overlapping frames).
- **Fixed (simulator):** the shoulder-launched round sat 2 m above the operator's tube; ignition no longer recompiles every shader (a long frame at launch).
- **Docs:** `docs/qa/P2_6_CINEMATOGRAPHY_REPORT.md`; evidence in `reports/p2-6/`.

## [Unreleased] - P2-5: a sound for each missile (2026-12-10)

- **Added (sound):** motor type from each round's own records: integral rocket-ramjet (Akash Mk-1, 3M9), dual pulse (PAC-3 MSE), separating booster, or a labelled class default. Ramjets sustain lower and smoother with a buzz and intake whistle; a dual-pulse motor's second ignition is heard.
- **Added (sound):** launcher machinery from the launch method (hydraulics, hatch, rail release, cover pop) and per-site echoes; both labelled illustrative.
- **Added (sound):** the roar's texture is cut from two openly licensed recordings of other rockets (KSR-III launch, KARI, CC BY 3.0; on-board sounding-rocket footage, NASA Goddard, public domain), credited on the page, with a per-round grain order.
- **Changed (sound):** rounds the archive cannot tell apart (9M33M2/9M33M3, Python-5/Derby, 9M39/9M313/Igla-S) say so; every other pair of the 39 rounds sounds different (unit test).
- **Docs:** `docs/qa/P2_5_SOUND_REPORT.md`.

## [Unreleased] - P2-4: launch sites (2026-12-09)

- **Added (simulator):** ten procedural vegetation and rock models; every natural biome has at least three plant models and all three rock models.
- **Added (simulator):** six generic crew at the battery site, at least 40 m from the launcher.
- **Added (simulator):** a scorch mark, ground-coloured dust and (Cinematic) heat haze where the exhaust meets the ground.
- **Added (simulator):** ships pitch, roll and heave with the wind, with the round riding the deck until launch; a wake with Kelvin arms, bow foam and spray.
- **Changed (simulator):** the default scenery follows the archive's own claims of where a system was fired, cited on the page, never a named place; target and threat wording is not counted. It says so when there is no record.
- **Fixed (simulator):** the night ground is readable (centre luminance 30-63 against 3.2 before) under a darker, starry sky. Water and ground textures no longer repeat visibly.
- **Docs:** `docs/qa/P2_4_SITES_REPORT.md`; evidence in `reports/p2-4/`.

## [Unreleased] - P2-10: illustrative intercept (2026-12-09)

- **Added (simulator):** an "Intercept a target" option.
  - A generic jet target drone, in high-visibility paint with navigation lights and a fin strobe, flies a scripted straight track to a point on the missile's own modelled fly-out.
  - The missile's flight ends there. A flash, sparks and a dense burst cloud follow; the drone breaks into five burning pieces that fall trailing smoke, with fragments.
  - The director camera cuts to an engagement shot from a ground observer.
  - The drawn path stops at the intercept point instead of showing the fall back to earth.
  - The motor sound stops at the intercept, and the burst is heard after the sound's travel time.
- **Labelled:** no seeker, guidance law, fuze, warhead, kill probability or engagement envelope is modelled. The note cites the archive's own claims of tests against aerial targets where they exist (Akash, VL-SRSAM, QRSAM), and says so where none exist.
- **Changed (rule, at the owner's request):** `docs/design/LAUNCH_SIMULATOR.md` replaces "no target or intercept is shown" with the illustrative-intercept rule.
- **Fixed (simulator):** labels keep their on-screen size under long-lens cameras.

## [Unreleased] - P2-3: platforms and launchers (2026-12-09)

- **Added (simulator):** detailed procedural platforms.
  - Wheeled, tracked and semi-trailer launchers: cab, frame, tyres with tread, wheel arches, jacks, lockers.
  - Canister packs: bands, erector beams and hydraulic rams that extend as the pack rises.
  - Ships: lofted destroyer, frigate and corvette hulls with superstructure, mast and turning radar, funnels, gun, boats, guard rails and scuttles.
  - A shoulder-fired operator holding the tube; a fuller test rig.
  - A generic battery site: command post, radar vehicle with a turning array, generator, guyed mast, sandbags.
- **Added (data):** `data/seed/platforms.json` gives the 11 systems without a launcher record a platform with its basis. A ship class is used only where an archive claim names it; otherwise the ship is labelled "class not stated". The validator checks every record.
- **Labelled:** every platform states its shape and basis on the page.
- **Measured:** emulated phone (CPU 4x) launch Standard 77 fps, Cinematic 52 fps; every model under 22k triangles (budget 150k).
- **Docs:** `docs/qa/P2_3_PLATFORMS_REPORT.md`, `docs/qa/P2_10_INTERCEPT_REPORT.md`; evidence in `reports/p2-3/`, `reports/p2-10/`.

## [Unreleased] - P2-2: launch choreography per method (2026-12-09)

- **Added (simulator):** each launch method has its own sequence. Ship cells open a hinged hatch with an uptake efflux; ship trainable launchers swing and elevate with the round on the arm; land TELs raise their canisters; rail launchers recoil; shoulder launches throw a backblast jet that spreads along the ground.
- **Added (simulator):** a pre-launch phase before the flight clock starts, with a T− countdown and the step named in the HUD; model sound and original recordings wait for it; reduced motion skips it.
- **Fixed (simulator):** the canister cover is hidden until the pack is raised, painted in the launcher's colour, and tumbles and bounces instead of floating black.
- **Labelled:** the simulator note says these timings are illustrative, not published figures.
- **Measured:** emulated phone (CPU 4x) launch Standard 138 fps, Cinematic 78 fps (target 30).
- **Docs:** `docs/qa/P2_2_LAUNCH_CHOREOGRAPHY_REPORT.md`; evidence in `reports/p2-2/`.

## [Unreleased] - P2-1: smoke v3 (2026-12-09)

- **Fixed (simulator):** five-pointed "snowflake" puffs in launch clouds (a 5-lobe edge term) replaced by seeded fractal-noise edges; smoke sprites pulled to their front surface so they no longer cut hard lines into ground and decks.
- **Added (simulator):** column self-shadowing (far side of the trail 38% darker) and wind that grows with height (1/7 power law, capped at 3.2x).
- **Measured:** emulated phone (CPU 4x) launch Standard 77 fps, Cinematic 44 fps (target 30).
- **Docs:** `docs/qa/P2_1_SMOKE_V3_REPORT.md`; evidence in `reports/p2-1/`.

## [Unreleased] - P2-0: simulator asset hosting (2026-12-09)

- **Decided:** ADR-005 keeps simulator assets in git under budgets (<= 1 GB tracked, <= 50 MB per file, <= 25 MB per visit on Standard, <= 15 MB on phones); Git LFS rejected, bucket hosting deferred to the owner.
- **Changed:** canvases narrower than 1024 px load 2K sky and ground at every quality (phone Cinematic 28.1 -> 9.7 MB).
- **Docs:** realism phase 2 audit and master prompt; `docs/qa/P2_0_ASSET_HOSTING_REPORT.md`.

## [Unreleased] - Launch simulator realism, pass 3: photographed skies and scanned ground (2026-12-09)

- **Added (simulator):** CC0 photographed skies (Poly Haven HDRIs) for dawn, day, dusk and night as background and image-based light, with the sun direction measured from each photograph and turned to the design bearing; CC0 scanned ground (colour, normal, roughness) for the proving ground, coastal range, scrubland and highland, blended into the far ground without a seam. Standard loads 2K, Cinematic 4K; 8K skies kept local.
- **Measured:** climb frame no longer washed white (mean 222 -> 143); emulated phone (CPU 4x) launch Standard 69.6 -> 135.7 fps, Cinematic 36.2 -> 77.8 fps.
- **Docs:** `docs/qa/SIM_REALISM_V3_REPORT.md`; asset register `docs/research/SIM_ENVIRONMENT_ASSETS.csv`; evidence in `reports/sim-realism-v3/`.

## [Unreleased] - Launch simulator realism, pass 2 (2026-12-09)

- **Changed (simulator):** the launch plays in real time for 5 s after ignition before easing to the default speed; the smoke trail is now thousands of lit, billowing puffs that grow, drift and linger (with a minimum on-screen size so distant trails stay visible); the ignition blast merges into one cloud; a nozzle glare keeps the burning motor visible at range; the tracking shot frames the plume and trail; after burnout the director cuts to a wide shot of the whole trail. All procedural and labelled as modelled.
- **Measured:** emulated phone (CPU 4x) launch Standard 69.6 fps, Cinematic 36.2 fps (target 30).
- **Docs:** `docs/qa/SIM_REALISM_V2_REPORT.md`; before/after frames in `reports/sim-realism-v2/`.

## [Unreleased] - Long phone pages (2026-12-07)

- **Changed (phones):** first sets with "Show all" on /conflicts (4), /media (3 videos, 3 photographs), /datasets (3 releases, 4 comparisons) and /industry (6 relationships); the home exhibit folds behind a card and shows 2 era exhibits and 2 clips first. Heights at 375 px: /conflicts 18,584 -> 6,660, /media 16,169 -> 7,260, home 15,477 -> 11,485, /datasets 15,423 -> 5,896, /industry 13,377 -> 5,327. Desktop unchanged.
- **Docs:** `docs/qa/LONG_PHONE_PAGES_REPORT.md`; route audits in `reports/long-phone-pages/`.

## [Unreleased] - Launch simulator frame rate on phones (2026-12-07)

- **Fixed (performance):** the near-field ground patch (12,321 vertices with noise and normals) was rebuilt on every render of the simulator scene because its memo depended on a fresh object; it now rebuilds only when the scenery changes. Emulated phone (Pixel 5, CPU 4x): launch at Standard 30.6 -> 160.5 fps, Cinematic 23.9 -> 113.3 fps.
- **Added (tooling):** opt-in frame-rate probe `tests/e2e/perf-sim-fps.spec.ts` (`PERF=1`).
- **Docs:** `docs/qa/PHONE_FPS_REPORT.md`; measurements and CPU profiles in `reports/phone-fps/`.

## [Unreleased] - Night lighting in the launch simulator (2026-12-07)

- **Fixed (simulator):** night launches were near-black because the only key light followed the sun 12 degrees below the horizon. Night now has a separate representative moonlight key at 32 degrees (0.45), more sky fill and exposure; the launcher and site are visible (centre luminance 5.4 to 16.1 of 255) while dawn, day and dusk are unchanged.
- **Docs:** `docs/qa/NIGHT_LIGHTING_REPORT.md`; evidence in `reports/night-lighting/`.

## [1.6.0 data] - Data release rel_2026_12_v14_s7 (2026-12-07)

- **Released (data):** v1.6.0 collects realism slices S1-S7: 9 new sources and media records (two measured launch recordings, seven photographs), 13 launch recordings, service finishes, launcher chassis and unpublished-airframe reasons. Frozen with `pnpm release:freeze` (36 files); earlier releases keep their published digests.
- **Fixed (data, R-14):** two HQ-9 photographs titled as missiles now say what they show: launcher vehicles with sealed canisters raised.
- **Docs:** `docs/qa/DATA_RELEASE_V1_6_0_REPORT.md`.

## [Unreleased] - Realism slice S10: media archive speed (2026-12-07)

- **Measured:** `/media` reaches network idle in 1.0-1.2 s on desktop (2.9 s after scrolling the whole page; 0 eager images, 585 KB of images); the 6 s target was already met by earlier lazy-loading and first-set work.
- **Added (tests):** `tests/e2e/s10-media-speed.spec.ts` guards the settle time, lazy loading and srcsets.
- **Docs:** `docs/qa/S10_MEDIA_SPEED_REPORT.md`; measurements in `reports/media-speed-s10/`.

## [Unreleased] - Realism slice S11: exhibit measuring tool (2026-12-07)

- **Added (exhibit):** a Measurements list under the 2D and 3D exhibit, and labels on the drawing, giving length and body diameter with the claim or source id each rests on, and an estimated tip-to-tip fin span (photograph proportion times diameter, never called cited). Unpublished sizes say they are class-typical.
- **Docs:** `docs/qa/S11_EXHIBIT_MEASURE_REPORT.md`; evidence in `reports/exhibit-measure-s11/`.

## [Unreleased] - Realism slice S9: phone dossier length (2026-12-07)

- **Changed (phones):** the exhibit, missile types, launch simulator, subsystems and industry, and the correction form fold behind one "Open …" card each below 1024 px; claims show 4 and photographs 2 before "Show all". Links into a fold and the "Fly" action open it; folding stops any sound inside. Desktop is unchanged.
- **Measured:** dossiers at 375 px went from 16,046-22,130 px to 8,766-11,780 px (all 25 under 12,000).
- **Docs:** `docs/qa/S9_PHONE_DOSSIER_LENGTH_REPORT.md`; measurements in `reports/dossier-length-s9/`.

## [Unreleased] - Realism slice S8: hover, press and focus states (2026-12-07)

- **Added (interface):** system cards, media cards, gallery tiles, timeline rows and procurement swimlane cards show a 120 ms hover (darker edge and hard offset shadow, or a row tint), a 1 px press and a focus-coloured edge; hover is limited to pointer devices and reduced motion makes changes instant.
- **Docs:** `docs/qa/S8_INTERACTION_STATES_REPORT.md`; evidence in `reports/interaction-s8/`.

## [Unreleased] - Realism slice S7: more photographic evidence (2026-12-07)

- **Added (data):** seven rights-cleared Wikimedia Commons photographs (VSHORADS 2, M-1 Volna 2, S-400 1, Strela-10 2) with their sources; 23 of 25 systems now have three or more photographs.
- **Added (research):** `docs/research/PHOTO_EVIDENCE_REGISTER.csv` with every system's photograph count; Trishul (0) and Project Kusha (1) are recorded as none further located.
- **Docs:** `docs/qa/S7_PHOTO_EVIDENCE_REPORT.md`.

## [Unreleased] - Realism slice S6: original launch sound sourcing (2026-12-06)

- **Added (research):** `docs/research/LAUNCH_AUDIO_SOURCING_REGISTER.csv` for all 39 missiles. No openly licensed launch audio exists on Commons for any Indian system.
- **Added (data):** two measured natural launch recordings, S-400 (Kavkaz 2020, Russian MoD, CC BY 4.0) and Patriot (Artemis Strike 2017, U.S. Army, public domain), with their sources and media records; four further candidates measured and rejected with reasons.
- **Docs:** `docs/qa/S6_LAUNCH_AUDIO_REPORT.md`. The latest frozen release reports its sources, media and coverage downloads as changed since publication.

## [Unreleased] - Realism slice S5: smoke, exhaust and blow-out (2026-12-06)

- **Added (simulator):** a ground-hugging exhaust cloud for land launches whose motor lights within 30 m of the ground (not for cold launches that light higher, ships or shoulder tubes); launch-cloud puffs shaded as lit spheres; per-particle life, lift and size. The scenery note says the smoke is modelled, not footage.
- **Unchanged by design:** no canister fragments, because none are documented.
- **Docs:** `docs/qa/S5_SMOKE_AND_BLOWOUT_REPORT.md`; evidence in `reports/smoke-s5/`.

## [Unreleased] - Realism slice S4: launch-site scenery (2026-12-06)

- **Added (simulator):** a rolling near-field ground patch around land launchers (flat at the pad, seamless with the far ground), seeded instanced bushes, trees, tufts and rocks per biome, and generic support structures (shelters, generator, lighting mast, berm).
- **Fixed:** every biome and ship hull rendered pale blue-grey because the sky environment light outweighed the sun (measured); daytime environment light 0.35 to 0.1, with dawn, dusk and night kept at their previous brightness. Ship launches now default to the naval deck and are offered only sea or coast scenery (R-13); land launches are no longer offered the naval deck.
- **Docs:** `docs/qa/S4_LAUNCH_SCENERY_REPORT.md`; evidence in `reports/scenery-s4/`.

## [Unreleased] - Realism slice S3: a launcher per system (2026-12-06)

- **Added (data):** `data/seed/launchers.json` with the land-launcher chassis of 14 systems, read from approved photographs (13) or the system's own variant launcher text (S-75, QRSAM), with validator rules and a loader.
- **Changed (simulator):** the generic truck is replaced by a procedural wheeled, tracked, semi-trailer or fixed-pedestal launcher with the recorded axles or road wheels; the note names the chassis and its photograph, says when an axle count is not documented, and calls the rest "generic vehicle".
- **Docs:** `docs/qa/S3_SYSTEM_LAUNCHERS_REPORT.md`.

## [Unreleased] - Realism slice S2: the four rounds without an airframe (2026-12-06)

- **Changed (data):** Trishul, 40N6, HQ-9 and HQ-9B are recorded as `not_published` in `airframes.json` with the reason and what was searched: no openly licensed photograph shows any of these rounds (only canisters or a user drawing). No shape was invented.
- **Changed (exhibit, simulator):** where their class-typical stand-in shape is drawn, the note now states why. The validator requires every missile type to have an airframe or a stated reason.
- **Docs:** `docs/qa/S2_MISSING_AIRFRAMES_REPORT.md`; new defect R-14 (two HQ-9 photos titled as missiles show canisters).

## [Unreleased] - Realism slice S1: service finishes from cited photographs (2026-12-06)

- **Added:** `data/seed/service_finishes.json` with 4 finishes read from approved photographs (Akash and Tigercat, Indian Army; Shtil-1 and Barak-8, Indian Navy), a loader, domain helpers and validator rules (no photograph, no finish).
- **Changed (simulator):** a "Finish" control paints the launcher (solid or seeded disruptive pattern), frame, canisters or ship hull and, for the rounds seen, the missile; the scenery note links the photograph, its licence and what it does not show. A finish only paints the platform type it was photographed on.
- **Docs:** `docs/qa/S1_SERVICE_FINISH_REPORT.md`, `docs/research/FINISH_EVIDENCE_REGISTER.csv`, and the realism-phase audit and master prompt in `docs/prompts/`.

## [Unreleased] - NP-13 part 2: shorter dossiers and media cards on phones (2026-12-06)

- **Changed (mobile):** dossiers show their first 2 clips, 3 subsystems, 3 organisations and 2 recorded conflicts on phones, each with a "Show all" button. Every media card folds "What this shows / What it does not prove", the availability, source and last-checked rows and its claim links behind "Show evidence limits and provenance" on phones; title, caption, credit and licence stay visible. Desktop is unchanged.
- **Fixed:** collapsing a list on a phone stops a clip that is playing in an item it hides.
- **Measured (375 px):** `/systems/akash` 26,337 -> 21,874 px; `/media` 20,532 -> 16,122; other dossiers 3-5% shorter (`reports/route-audit/np13-dossiers/`). The launch simulator, exhibit and missile-type sections still make dossiers 16-18k px tall on phones.
- **Tests:** new dossier, clip-stop and card-fold checks in `np13-mobile-long-pages.spec.ts`; F14 playback, launch-sound and vertical-slice tests open the phone lists or card details before using items behind them.

## [Unreleased] - NP-13: shorter long pages on phones (2026-12-06)

- **Changed (mobile):** below 1024 px, long lists show a first set and a "Show all N ..." button: timeline decades (4 events each), procurement swimlanes (3 milestones each, plus swimlane jump links), source tiers (6 each), evidence-coverage systems (5) and catalogue dossiers (6). Every item stays in the page; a `#id` link or `?highlight=` to a hidden item opens its list. Desktop layout is unchanged apart from the procurement jump links.
- **Measured (375 px route crawl):** `/procurement` 31,790 -> 9,150 px; `/evidence/coverage` 28,315 -> 8,646; `/sources` 26,769 -> 5,715; `/catalogue` 26,705 -> 8,453; `/timeline` 26,442 -> 10,052. Dossier pages are not yet shortened. Evidence: `reports/route-audit/np13/`.
- **Tests:** `tests/e2e/np13-mobile-long-pages.spec.ts` (phone and desktop); the vertical-slice journey opens the phone lists before checking items behind them.

## [Unreleased] - Next phase after F14: audit, playback edge cases, object-first mobile, readable labels (2026-12-06)

- **Fixed (playback):** a Commons clip that reaches its end releases the app-wide playback slot; a simulator original recording that fails to load releases the slot, returns Sound to Off and announces why; the simulator status line is always mounted so sound messages are announced in every mode.
- **Fixed (dossiers):** a clicked variant is a history entry (`?variant=`), so Back/Forward restore it; arrow keys inside the tablist replace the entry.
- **Changed (visual):** phones show the title, then the photograph, then the summary and actions on the homepage and every dossier; no visible text below 12 px outside the logo (guard test added); the gallery Photo/Video chip moved from the thumbnail into its caption; readable taxonomy and programme-status labels replace raw codes; homepage counts state the data cut-off; `/media` opens with 9 videos and 9 photographs, each with its own Show-all control; catalogue filters use two columns on phones.
- **Changed (3D and simulator):** the exhibit stops rendering off screen and in hidden tabs; after a lost WebGL context a "Try 3D again" button restores 3D in place; the settling canister cover raises a deterministic, illustrative dust puff, disclosed in the scenery note.
- **Docs:** corrected F14 merge/deployment status; added the next-phase audit, defect register, feature and route matrices, baseline report, direction, skill/MCP inventory; corrected two inaccuracies in the playback report. No data, release manifest or checksum changed.

## [Unreleased] - Frontend Slice F14: 7-phase brutal audit, single-player media exclusivity, visual pass, 3D/VFX & audio attribution (2026-12-06)

- **Added (single-player playback exclusivity):** enforced app-wide active media focus via `mediaPlayback` and `useExclusivePlayback` across `MediaItemCard` (YouTube + native Commons `<video>`), `MuseumShell` guided trail embeds, and `LaunchSimulator` sound/recordings (`16 / 16` checks in `f14-media-playback.spec.ts`), plus homepage Film Room and zero pre-click YouTube/Commons requests.
- **Fixed (functionality, security & parity):** cached export digests in `AtlasService` fixing `/datasets` -> `/datasets/[releaseId]` E2E timeouts; passed verified missiles into `/museum`; replaced dynamic `var_*` lineage prefix hardcoding; added Zod `CountriesQuerySchema` (`400`); hardened `quarantine-worker.ts` `JSON.parse` + cleaned `101` stale test uploads; enforced `sanitizeExternalUrl()` on remaining external links; fixed `PostgresAtlasRepository` conflict/search/Turbopack parity; and fixed shifted columns (`rows 12–21`) in `docs/3d/3D_ASSET_ACQUISITION_REGISTER.csv`.
- **Changed (visual identity & WCAG 2.2 AA):** unified Museum Light + Midnight Stage palette across all `34` routes, added PNG + Apple icons and `Brand Guidelines`, collapsed dense dossier claims/media walls with toggles, raised sub-12px prose typography, removed legacy dark CSS color overrides in `globals.css`, and migrated remaining dark palette badges on `/conflicts/[conflictId]`, `/datasets/[releaseId]`, `/glossary/[termId]`, and `/museum/trails` to contrast-verified semantic tokens.
- **Changed (3D exhibits, launch scenery & audio attribution):** added GPU geometry cache (`GEO_CACHE`), beveled airfoil fins, sculpted intakes, dome nose glazing, articulated `1.8 m` human scale mannequin, V-cradle stanchions, `ZonePins3D`, and dynamic truth badges in `System3DScene`/`airframe-model`/`System3DViewerShell`; added `6` representative `LaunchEnvironment` scenery packs, settled ballistic canister-cover physics, and finish basis disclosures in `LaunchSimulatorScene`/`LaunchSimulator`; and added `isRoundSpecificRecording()` exact-round sorting, multi-clip `Clip` picker, and `"Exact round named"` vs `"System-level clip"` attribution in `launch-acoustics.ts`/`LaunchRecordingPlayer`/`MediaItemCard`.
- **Tests & QA:** delivered Phase A–G audit reports, `docs/qa/F14_WEB_VITALS.json` (`/media` after-scroll image bytes `-82%` desktop / `-87%` phone; `/systems/akash` `-49%` / `-67%`), `docs/qa/F14_CONTACT_SHEET.jpg`, `75 / 75` route/viewport checks (`0` overflow, `0` broken images), `200 / 200` Vitest tests, `73 passed / 19 skipped / 0 failed` Playwright E2E + WCAG 2.2 AA checks, and `0` high/critical `pnpm audit` findings.

## [Unreleased] - Frontend Slice F13: modular SEO architecture, 3D GPU performance, dense research typography, status sync (2026-12-04)

- **Added (SEO & syndication):** centralized SEO identity (`apps/web/src/constants/seo.ts`, `apps/web/src/types/seo.ts`, `apps/web/src/services/seo/*`) with per-route metadata, canonical URLs, OpenGraph/Twitter tags, and schema.org JSON-LD across all 32 App Router pages (`WebSite`, `Organization`, `TechArticle`, `Dataset`, `DefinedTerm`, `CreativeWork`, `BreadcrumbList`). Added `/manifest.webmanifest`, `/feed.xml` RSS 2.0 release feed, `/sources/[sourceId]` sitemap entries, and `indexable: false` handling for `/editorial` and filtered `/search?q=` views.
- **Changed (3D GPU & fallbacks):** baked `System3DScene` `<ContactShadows frames={1}>` per missile/explode/container/scale state, capped `dpr={[1, 1.5]}`, gated dynamic shadows in `LaunchSimulatorScene` to `cinematic` quality, explicitly released WebGL probe contexts via `WEBGL_lose_context`, and added animated reduced-motion-safe 3D loading skeletons.
- **Changed (research typography):** raised dense explanatory prose, caveats, table cells, and empty-state notices from `text-xs` (`12px`) to `text-sm` (`14px`, `leading-relaxed`) across dossier, coverage rubric, glossary, citation drawer, assistant, media, research lab, technology, and museum views while keeping monospace technical badges and IDs crisp.
- **Changed (health & status sync):** added non-secret `latestApprovedRelease` (`rel_2026_12_v13_f12`, `v1.5.0`, frozen) to `GET /api/v1/health` and `docs/API_CONTRACTS/openapi.yaml`, synced `PROJECT_STATUS.md` across Slices F1–F13, and recorded explicit owner confirmation of release `v1.5.0`.
- **Tests:** added `apps/web/tests/unit/seo.test.ts` (6 tests) and extended `apps/web/tests/integration/api-routes.test.ts` for `/api/v1/health`, `/feed.xml`, `/manifest.webmanifest`, and `/sources/[sourceId]` sitemap coverage; 192 / 192 Vitest tests and 57 Playwright E2E/WCAG 2.2 AA checks pass.

## [Unreleased] - Frontend Slice F12: realistic launchers, SAMAR exteriors, register repair, WCAG 2.2, page speed (2026-12-03)

- **Changed (simulator launchers):** each launcher carries its documented number of rounds (for example three on Akash's rails, four canisters on the S-400 vehicle, six Osa containers, two on the SAMAR and Volna launchers), with static rounds beside the firing one. Inclined canister launchers draw closed canisters, the firing canister's cover flies clear at launch, and the launcher camera frames the launcher. The vertical canister cluster now fires from the canister on the flight line.
- **Changed (exhaust):** a source describing reduced-smoke propellant thins the trail and launch cloud (VL-SRSAM: BDL "smokeless propulsion").
- **Added (exteriors):** the two SAMAR rounds (R-73E and R-27) are read from the atlas's own museum photographs; the HQ-9 gains a cited length (6.8 m). 40N6, HQ-9B, Trishul and the HQ-9's shape stay class-typical.
- **Fixed (3D asset register):** ten rows of `docs/3D_ASSET_REGISTER.csv` had two extra columns from unquoted commas, so the "Model Provenance" panel showed the wrong text for those systems. Every system row is regenerated from the airframe data by `scripts/sync_3d_asset_register.py`, and the validator now rejects rows of the wrong width.
- **Changed (accessibility, B-13):** the main end-to-end axe sweeps run WCAG 2.2 AA, like the newer suites.
- **Measured (performance):** production page speed re-measured (`docs/qa/F12_WEB_VITALS.json`); bytes are at or below the F8 baseline, and the homepage's largest element (its headline) paints in 1.9–2.1 s on a phone across three runs.
- **Data:** release `rel_2026_12_v13_f12` (v1.5.0) cut and frozen; v1.4.0 reports its changed `sources` export.

## [Unreleased] - Frontend Slice F11: researched missile exteriors in 3D, accurate launch simulation airframes (2026-12-02)

- **Added (research):** the outside of every catalogued missile type researched from public sources and openly licensed photographs (notes in `research_notes/SAM missile exterior configurations/`). No museum 3D scan or Commons model of these missiles exists, and the openly licensed Sketchfab models are game assets of unchecked accuracy, so the exhibits stay procedural and cited.
- **Added (data):** `data/seed/airframes.json` with 33 exterior configurations (body profile, nose, every set of surfaces, intakes, paint, launch method, each with its basis), 45 cited length and diameter facts and 37 sources. Release `rel_2026_12_v12_f11` (v1.4.0) is cut and frozen; v1.3.0 reports its changed `sources` export.
- **Changed (3D exhibit):** one exhibit per missile type, with a type switcher, studio lighting, true proportions, dimension lines marked cited or estimated, a 1.8 m scale figure, an optional canister or launch tube, and a feature list tagged "cited", "read from photo" or "class-typical" as the text alternative.
- **Changed (2D profile):** the selected round is drawn to scale from its spec, with every surface as seen from the side, the booster joint, intakes and dimension lines, instead of a hand-drawn class silhouette.
- **Changed (simulator):** each launch flies the round's own airframe, sheds its real booster, opens folding surfaces after leaving the canister or tube, and fires from rails, canisters and tubes sized to it. A spec's documented ignition sets hot, cold or eject launch when the launcher record is silent.
- **Fixed:** a hydration mismatch in the flight chart's scale bar; pressed viewer toggles failed colour contrast (4.32:1) and now use the tinted style.

## [Unreleased] - Frontend Slice F10: research pages, missing photos, QA hardening, procedural 3D exhibits (2026-12-01)

- **Changed (research pages, BAA-UX-007):** one plain header (`ResearchPageHeader`) on the eight research pages, with no uppercase eyebrow and with plain titles: Chronology, Sources, Lineage, Procurement and service life, Where sources disagree, Research gaps, Countries, Compare systems. The chronology is grouped by decade and the sources by evidence tier, instead of a boxed card per item. Text of 10–12 px was raised to 12–13 px, so small text fell from 55–95% to 0–2% on six pages. The legacy dark `:root` token block was removed; Museum Light is the root default.
- **Fixed:** the sources tier filter now includes Tier 5; `/media` no longer jumps from `h1` to `h3`.
- **Added (photographs):** two M-1 Volna photographs (U.S. Navy public domain; CC BY-SA 3.0 museum exhibit), so 24 of 25 dossiers have one. No openly licensed photograph of the Trishul missile, and no further launch video for the remaining systems, exists on Commons. Release `rel_2026_12_v11_f10` (v1.3.0) is frozen; v1.2.0 now reports the 9 downloads that changed since it.
- **Added (QA):** an end-to-end suite for 16 routes covering sideways scrolling at 390–1920 px and at 200% and 400% zoom, one `h1` with no skipped heading levels, landmarks, the skip link, focus visibility, keyboard filters, and WebGL context loss in both 3D views.
- **Changed (simulator):** after a WebGL context loss the simulator says so, keeps flying on its charts and offers "Try 3D again" (it previously said 3D was unavailable in the browser).
- **Changed (3D exhibits):** the dossier exterior is built from the documented length, stages and diameter where cited (the simulator's rule), with a tangent-ogive nose, booster, swept fin planforms and nozzle bell, and a caption stating which figures are cited. The simulator's missiles use the same fin planforms.

## [Unreleased] - Frontend Slice F9: image-led catalogue, site search, rights and privacy hygiene, responsive images, more launch recordings (2026-12-01)

- **Added (catalogue, BAA-UX-006):** every catalogue row leads with the system's credited photograph, chosen by the same rule as the dossier hero, with title, publisher, date and licence under it, and photo and clip counts. Systems without a rights-cleared photograph say so instead of showing a substitute.
- **Added (search):** `/search` searches systems, missile types, claims, sources, photos and video, timeline events and glossary terms. Every word must match the start of a word, so "aka" finds Akash; designations match with or without their hyphen ("s400" finds S-400). Results are grouped by type with counts and filters. The header link is now "Search the atlas", and Search is in the Explore menu (so also in the mobile drawer).
- **Changed (rights, B-07):** media `rights_status` is one of seven canonical values (`godl_india`, `goi_press_release`, `public_domain`, `cc0`, `cc_by`, `cc_by_sa`, `youtube_embed`), with the exact licence in a new `licence_label` field. Ten PIB photographs previously filed as "GODL-India or GoI open" are now labelled as PIB release photographs with no separate licence stated; the three Commons copies were confirmed as GODL-India from their file metadata. The validator enforces the values, CC versions and that YouTube-only clips are never offered as files.
- **Changed (privacy, B-09):** nothing is requested from YouTube or Google before a visitor plays a clip. YouTube clips show a text poster instead of an `i.ytimg.com` thumbnail (dossier media cards and missile proof tiles), and the Content Security Policy no longer allows that host. The methodology page lists what loads from other sites.
- **Added (frozen checksums, B-08):** a release's export digests are written to `data/seed/release_manifests/<release_id>.json` at publication (`pnpm release:freeze`) and never change. The datasets pages show the published digest beside whether today's download is still identical. New release `rel_2026_12_v10_f9` (v1.2.0) is the first frozen release; earlier releases say their digests were not stored. The validator requires a manifest for releases from 2026-12-01 and rejects a hand-edited one.
- **Changed (images, B-06):** Commons photographs are served at Commons' own standard thumbnail widths (330, 500, 960, 1280 and 1920 px) through `srcset`, never wider than the original, whose pixel size is now stored on each record (`image_width`, `image_height`). No image proxy or rehosting. Images after scrolling `/media` fell from 33.3 MB to 5.9 MB on desktop and 13.4 MB on a phone.
- **Removed (B-12):** the legacy Akash viewer components; the homepage uses the general 2D/3D viewer.
- **Added (performance):** `pnpm perf:vitals` records LCP, CLS, bytes and third-party hosts per page at phone and desktop sizes with Playwright (no new dependency). Results in `docs/qa/F9_WEB_VITALS.json`.
- **Added (launch recordings):** five Commons clips measured and added: Patriot live fire in Crete (two U.S. Army public-domain clips, launch heard at 11.24 s and 4.6 s), S-400 at Ashuluk in 2020 (CC BY 4.0, cold-launch ejection at 37.7 s, then ignition at 38.7 s), Igla practice firing by the Northern Fleet (CC BY 4.0, ejection at 29.3 s, flight motor at 29.7 s) and a 2K12 Kub live firing (CC BY 3.0, soundtrack unverified: voice-over). Eleven clips are now measured; eight carry natural launch sound.
- **Tests:** unit tests for search, rights, srcset widths and frozen manifests; integration tests for the frozen release; end-to-end tests that no YouTube or Google request precedes a click, for the catalogue photographs, search, frozen checksums and the new recordings. 175 unit and integration tests and 41 end-to-end tests pass.

## [Unreleased] - Frontend Slice F8: launch sound (model and original recordings), cinematic graphics (2026-12-01)

- **Added (original launch sound):** `data/seed/launch_audio.json` records what each Commons launch clip's soundtrack carries, measured by decoding its audio and lining it up with the picture.
  - Natural launch sound, with the launch time in the clip: VSHORADS maiden test (0.98 s), QRSAM flight test (3.48 s), S-400 firing at Ashuluk (16.3 s) and 9M317M vertical launches (26.2 s).
  - Not launch sound: the Akash Government of India clip carries a rhythmic music track; the IADWS split-screen composite could not be verified.
  - The seed validator checks every record (approved Commons WebM of the same system, audio kind, launch time inside the clip) and writes `docs/LAUNCH_AUDIO_REGISTER.csv`.
- **Added (simulator sound):** a Sound control with Off (default), Model sound and Original recording, plus a volume slider.
  - **Model sound, every missile:** synthesised by the Web Audio API from the flight. Loudness follows the motor's jet power, pitch follows exhaust speed over nozzle size, sound reaches the camera after its travel time, air absorbs high frequencies with distance, the pitch shifts with Doppler, and supersonic flight towards the camera arrives as a sonic boom. Ejection, ignition and separation sound when they reach the camera, with captions and a live distance and delay readout.
  - **Original recording, where one exists:** the Commons clip plays with its own sound, lined up so the recorded launch is heard with the simulated one, following pause, scrubbing and speed.
- **Added (dossiers):** each missile's fact sheet lists its launch sound; video cards say whether their sound is natural launch sound, music or unverified.
- **Changed (graphics):**
  - a shader exhaust plume with turbulent flicker and shock diamonds, and bloom in a new Cinematic mode;
  - lighting from the current sky on metal, water and ground;
  - softer, sun-lit smoke with irregular density;
  - a textured ground, a wave-normal sea and a ring of horizon hills (generic scenery, not real sites).
  Cinematic or Standard is chosen by device and steps down automatically if the frame rate falls.
- **Fixed:** the flight profile chart's SVG coordinates are rounded, ending a server and browser hydration mismatch; end-to-end locators now tolerate masses (68 kg, 128 kg) that appear in several sections.

## [Unreleased] - Frontend Slice F7: missile types with proof media, physics-based real-time launch simulation (2026-12-01)

- **Added (missile types):** `data/seed/missiles.json` lists 39 missile types across all 25 systems, for example:
  - Akash Mk-1, Prime and NG;
  - 48N6 and 40N6;
  - Python-5 and Derby;
  - R-73E and R-27 (SAMAR);
  - 9M33M2 and 9M33M3;
  - PAC-2 GEM-T, PAC-3 CRI and MSE;
  - Aster 15 and 30;
  - HQ-9 and HQ-9B.

  Every fact cites an approved claim of the same system or a registered source with a locator, and carries an evidence status: officially documented, corroborated, reported or manufacturer stated. Facts from copyrighted pages are cited, not quoted. The seed validator checks every rule and writes `docs/MISSILE_REGISTER.csv`.
- **Added (proof media):** 39 records, 54 sources.
  - **Missile and launch photographs:** Wikimedia Commons, licence read from file metadata.
  - **Launch videos from Wikimedia Commons:** Government of India (Akash, QRSAM, VSHORADS, IADWS) and the Russian Ministry of Defence (S-400 firing, 9M317M in 3S90M cells). These play natively and only after a click: a new `video_file_url` field restricted to upload.wikimedia.org, with CSP `media-src`.
  - **Launch videos on YouTube:** official IAI (MRSAM), MBDA and Marine nationale (Aster 30) uploads, and news publishers (ThePrint, The Economic Times, Hindustan Times), with each uploader verified through oEmbed.
  - All 45 image, poster and video URLs returned HTTP 200. Combat and strike footage is excluded.
- **Changed (simulator physics):** `domain/flight-dynamics.ts` replaces the scaled profile with:
  - RK4 integration over a round Earth;
  - the US Standard Atmosphere 1976;
  - Mach-dependent drag and burning mass;
  - booster separation;
  - cold and soft launches;
  - a programmed pitch-over and glide.

  The solver anchors motor energy to the documented speed (or a class-typical speed) and shapes the flight to reach the documented apogee and arrive over the documented range. Every assumption is listed in the interface. No target, guidance or intercept is modelled.
- **Changed (simulator scene):** true-metre rendering with a logarithmic depth buffer, plus:
  - missiles built from documented length and diameter;
  - a spent booster on a drag-damped arc;
  - an altitude-expanding plume with shock diamonds;
  - an attached, wind-drifting smoke ribbon;
  - dawn, day, dusk and night;
  - seven cameras, including long-lens tracking and an automatic director.
- **Added (interface):**
  - a to-scale missile lineup with a metre rule and a person for scale;
  - cited fact sheets and proof media per missile;
  - a missile and launcher selector;
  - real-time playback from 0.25× to 16×;
  - live readouts and telemetry small multiples with hover and click-to-seek;
  - a profile chart that states its vertical exaggeration, with a true-scale toggle;
  - a CSV export;
  - a "How this flight was built" panel.

  Galleries with photos but no video now say so.
- **Tests:** `flight-dynamics.test.ts` and a rewritten `launch-simulation.test.ts`, plus depicts and video-source guards. 142 unit and integration tests pass.

## [Unreleased] - Frontend Slice F6: interactive 3D launch simulator, launcher and command-post photographs (2026-12-01)

- **Added (simulator):** every system dossier, and the homepage (Akash), has a user-operated 3D launch stage.
  - A visitor picks a variant and launches; they can pause, scrub, change speed (0.5–4×) and camera (launcher, chase, side, overview, free orbit), toggle path, smoke, labels and dusk, go fullscreen, and seek to model events. Space/K and R are keyboard shortcuts.
  - The fly-out comes from a point-mass physics model (thrust, mass loss, drag in an exponential atmosphere, gravity). It is scaled to the variant's documented maximum range and/or altitude, or shown in relative units when neither is verified (23 of 39 variants).
  - The launcher stage (vertical or inclined, land or naval, shoulder-fired, test rig) is derived from the canonical `launcher_type`.
  - Rendering uses React Three Fiber with sky and Lightformer lighting (no HDR fetch, CSP-safe), a 1,600-particle shader exhaust, flame and light, shadows and tone mapping. An accessible SVG side profile is always present and is the full fallback without WebGL.
  - No target, guidance, intercept or engagement envelope is modelled. See `docs/design/LAUNCH_SIMULATOR.md`.
- **Added (media):** 28 photographs from Wikimedia Commons, each licence-checked against the file's Commons metadata (GODL-India, CC0, public domain, CC BY / BY-SA). They cover 19 systems: launcher vehicles, publicly displayed command posts (PU-12M, Ranzhir-M1 on a TATA chassis, Patriot ECS) and fire-control radars (Rajendra, SNR-75, SNR-125, 1S91, 92N6A). Foreign and museum examples say they do not show the Indian configuration.
- **Added (data):** optional `media.depicts` (launcher, command post, fire-control radar, launch) in the seed, the validator, SQLite (with an in-place column migration), Postgres and the media register. It is shown as a tag on gallery cards. Hero selection ranks command-post and radar stills below launchers.
- **Changed (interaction):** site-wide industrial control states in `@layer base`: a pointer cursor on every enabled control, `not-allowed` on disabled ones, a hard offset shadow on hover for solid primary actions, a 1-pixel press while held, and a heavier underline on hovered text links. An audit found no `<button>` without a handler and no dead `#` links.
- **Tests:** `launch-simulation.test.ts` (15) plus media tests for depicts enums, hero subject ranking and command-post coverage.

## [Unreleased] - Frontend Slices F3–F5: site-wide Museum Light, homepage narrative, dossier exhibit (2026-11-30)

- **Changed (F3):**
  - Every public route now renders Museum Light (`<html data-theme="museum">`), with exhibits and diagrams on midnight stage panels. There are no hybrid legacy-dark pages left.
  - 30 internal "Section NN" spec references were removed from public headings.
  - Breadcrumbs now appear on every non-home route.
  - Coverage denominators come from the new `AtlasService.getCoverageSummary()`; the catalogue's hardcoded "22 / 22" and stale "Release 2" copy are gone.
  - Inline text links are underlined (WCAG 1.4.1).
  - The `/sources` filter no longer collapses at 360 px.
- **Added (F3):**
  - Round 2 brand kit: horizontal and stacked lockups, symbol, monochrome and favicon SVGs, plus `docs/brand/LOGO_ASSET_SPEC.md`.
  - A generated social preview image (`app/opengraph-image.tsx`).
  - A colour-literal guard test.
- **Changed (F4):** the homepage is rebuilt from canonical data.
  - Era-spread exhibits (`selectEraExhibits`) never repeat the hero photograph, and each shows its photo date.
  - A decade rail (`selectDecadeHighlights`) replaces the hardcoded teaser event IDs.
  - Official clips are listed as text records, so no third-party request is made before a click.
  - A live-count trust index and a tools list follow.
  - The release-jargon heading, hardcoded trail count and unlinked architecture-stage claims are removed.
- **Changed (F5):** the dossier is now an object-first exhibit.
  - It opens with a breadcrumb, the title and the photograph; the sticky chapter navigator and "At a glance" summary follow.
  - Variant tabs implement the full WAI-ARIA tabs pattern.
  - The broken `correction-heading` label is fixed.
  - Gallery cards no longer repeat the hero photograph.
  - Reference images are labelled as possibly not showing the Indian configuration.
- **Tests:** `homepage-curation.test.ts`, `colour-literal-guard.test.ts`; e2e WCAG 2.2 AA plus overflow sweep across 32 routes; dossier keyboard and navigation tests. Details are in `docs/qa/FRONTEND_SLICE_F3_F5_REPORT.md`.

## [Unreleased] - Frontend Slice F2: brand, semantic tokens, grouped navigation and source deep links (2026-11-30)

- **Fixed (P0, audit VISUAL_AND_INTERACTION_BASELINE §3):** `/sources/<sourceId>` links from `/lineage`, `/industry` and `/organisations/*` returned 404, because no page route existed. Added `app/sources/[sourceId]/page.tsx`, backed by the existing `getSourceDetail` service (the same contract as `GET /api/v1/sources/{sourceId}`). It shows bibliographic facts, the original-record link and the approved claims citing the source, with locators. Unknown IDs return 404.
- **Changed (design system):** 2,717 hardcoded hex colour utilities in 64 files were replaced with semantic tokens (`bg-surface`, `text-ink`, `border-line`, …). The tokens resolve through runtime CSS variables with three scopes: legacy dark (default; values identical to the old literals), `data-theme="museum"` (Museum Light) and `data-theme="stage"` (midnight navy). Before/after full-page screenshots of 18 routes were byte-identical, apart from two pages whose 1-pixel anti-aliasing noise also appears between two runs of the same build.
- **Added (brand):** the "Open Folio" mark (Concept C) as `components/BrandMark.tsx`, a horizontal lockup and a simplified favicon (`app/icon.svg`). This replaces the generic shield-check icon. The mark uses no state emblem, service insignia or shield.
- **Changed (navigation):** `site-navigation.ts` is now the single source for header, mobile drawer and footer. The 14 flat header links (23 on mobile) became 4 grouped disclosure menus: Explore, History, Evidence & Data and Research Tools. Escape closes them and returns focus, and outside clicks also close them. The header also has a search-catalogue entry and a complete grouped mobile drawer, and the footer has a generated sitemap. Header and footer use the stage theme.
- **Changed (theme):** the homepage and all system dossiers use Museum Light. The 2D/3D exhibit sections are midnight stage panels. Status palette colours (emerald, sky, amber, rose, red, slate) are re-mapped inside the museum scope, so evidence badges stay legible on paper.
- **Tests:**
  - `tests/unit/design-tokens.test.ts` (20 tests) parses `globals.css`. It enforces 4.5:1 for every text token on every surface and 3:1 for control borders in the museum and stage themes, and checks that navigation covers every static page route exactly once.
  - `tests/e2e/navigation-and-links.spec.ts` covers the desktop menus, the mobile drawer, the source page plus axe, an internal link crawl over key pages, and WCAG 2.2 AA axe on the museum pages.

## [Unreleased] - Frontend Slice F1: rights-aware documentary imagery foundation (2026-11-30)

- **Fixed (data integrity, audit F-01):** 10 media rows (`med_pechora_sindoor_2025`, `med_osa_vdnkh_2026`, `med_s400_launcher_ru`, `med_godavari_usn_2008`, `med_kub_transporter_cc0`, `med_strela10_vehicle`, `med_patriot_launch_pd`, `med_aster30_display`, `med_hq9_parade_pd`, `med_osam_nanuchka_pd`) used the non-canonical `availability_status: "active"`, which hid their rights-annotated stills behind "Image preview unavailable". Corrected to `available`. `scripts/validate_seed_and_export.mjs` now rejects non-canonical `media_type`, `evidence_role` and `availability_status`, and `docs/MEDIA_REGISTER.csv` was regenerated. Note: the current release's media checksums are computed live (audit F-09), so `media.*` SHA-256 values for `rel_2026_11_v9_slice9` change with this correction.
- **Added:** `domain/media-presentation.ts`, a pure, non-fabricating hero-still selector. It accepts only approved, `available` stills with rights, attribution and evidentiary boundaries, and never promotes `other` (contract-ceremony) or `combat_claim` media. It also adds `formatMediaDateLine` (event vs publication date) and `formatRightsStatusLabel`. Unit tests are in `tests/unit/media-presentation.test.ts`.
- **Added:** `components/DocumentaryFigure.tsx`, a museum-style figure with an always-visible credit line (attribution · dates · rights · source ID), the "Does not establish" boundary, a link to the original record, and a tombstone fallback instead of a substitute image.
- **Changed:** the dossier header is now a 7/5 editorial split with a larger title and the canonical hero still. 18 of 25 dossiers have one; the other 7 show an honest "No verified photograph in this release" state that points to the illustrative schematic.
- **Changed:** the homepage hero is led by a credited canonical documentary still. The 7 equal-weight CTAs are reduced to 2 primary actions plus a secondary text-link row. Hero stats are derived from the service, and the `22` India denominator now comes from the candidate register instead of a JSX literal. The Akash 2D/3D exhibit moved into its own labelled section with unchanged behaviour.
- **Docs:** `docs/audits/FRONTEND_EXPERIENCE_AUDIT_2026-11-30.md` (full frontend audit, backlog and risks) and `docs/qa/FRONTEND_SLICE_F1_REPORT.md`.

## [1.1.0-slice9] - 2026-11-29 (Release 3 v1.1.0 — Batch 09: `4K33 Osa-M / SA-N-4 Gecko` -> `22 / 22` India Coverage & CI Node 24 Upgrade)

- **Added / Verified (`100%` of Inventoried India SAM Candidate Families):**
  - **Batch 09 Naval Archival Verification (`21 / 22 -> 22 / 22` India Families):** Promoted **`4K33 Osa-M / SA-N-4 Gecko`** (`sys_osa_m`) across two isolated configurations (`var_osam_durg` for Leningrad-built Project 1234E *Durg* corvettes 1976–2004; `var_osam_godavari` for indigenous Type 16 *Godavari*-class frigates 1983–2003 pre-Barak-1 MLU), backed by *Bharat Rakshak* Indian Navy ship registers (`src_br_durg_class`, `src_br_godavari_class`), *WeaponSystems.net* (`src_ws_osam`), MoD PIB (`PRID=1829097`, *INS Gomati* decommissioning), and PTI/*New Indian Express* (`src_nie_godavari_2015`, *INS Godavari* decommissioning).
  - **Logged Naval Source Conflict (`CNF-OSAM-01`) & Strict Null Discipline:** Preserved Bharat Rakshak (`SAR homing`, `15 km`, `20` rounds) vs WeaponSystems.net (`RF command guidance`, `10 km`, `40` Soviet magazine rounds) without averaging, while keeping undisclosed Indian `9M33M` length/mass strictly `null -> Not publicly verified`.
  - **Media, Lineage, Industry, 3D Register & Release `v1.1.0`:** Added US DoD public-domain *Nanuchka*-class photo (`med_osam_nanuchka_pd`, `29` assets), `lin_osa_to_osam` (`naval_adaptation_of`) and `lin_osam_to_barak1_godavari` (`predecessor_to`), `orel_ussr_mod_osam` & `orel_mdl_navy_godavari_osam`, `ast_osam_3d_01` (`27` 3D register rows / `26` procedural 3D meshes), updated `SYS-OSA-M.md` (`25` verified dossiers total = `22` India + `3` isolated Global Comparators), updated `catalogue`/`home`/`footer`/assistant guards (`22/22`), and published dataset release `rel_2026_11_v9_slice9` (`version 1.1.0`, `schema_version 1.9.0`).
  - **CI Infrastructure, Full PostgreSQL Parity & Production SEO/Health:** Upgraded `.github/workflows/ci.yml` actions to native Node 24 releases (`actions/checkout@v7`, `actions/setup-node@v7`, `actions/setup-python@v7`, `pnpm/action-setup@v6`), patched `pnpm audit` overrides (`0` high/critical vulnerabilities), completed runtime PostgreSQL parity across contributions, corrections, upload quarantine, research-lab, hybrid RAG search (`createAssistantRetrievalPort` -> `searchApprovedClaimsHybrid`), and glossary translation reviews (`/api/v1/editorial/glossary/[termId]` & `/api/v1/glossary*`), added `sitemap.xml`, `robots.txt`, `metadataBase`/OpenGraph, non-secret `GET /api/v1/health`, and annotated git release tag `v1.1.0`.

## [1.0.0-slice8] - 2026-11-29 (Release 3 v1.0.0 — Batch 08, Global Comparators, `/technology`, `/operational-history`, Classroom Exercises & `/contribute` Quarantine)

- **Added:**
  - **Batch 08A (`21 / 22` India Families Verified):** Promoted `2K12 Kub / Kvadrat` (`sys_2k12_kub`, 3 independent Tier-3 reports, undisclosed Indian metric fields left null) and `9K35 Strela-10` (`sys_9k35_strela10`, IMR + Feb 2026 Pokhran drill reporting + logged chassis conflict `CNF-STRELA10-01`), corroborated `9K33 Osa` Operation SINDOOR deployment (`PRID=2129453`, Carnegie), and transparently held `4K33 Osa-M / SA-N-4` as the sole remaining `unverified_candidate` (`1 / 22`).
  - **Batch 08B (`3` Strictly Isolated Global Comparators):** Activated `MIM-104 Patriot` (`sys_patriot_cmp`), `SAMP/T & Aster 30` (`sys_sampt_aster_cmp`), and `HQ-9` (`sys_hq9_cmp`) with `atlas_scope: "global_comparator"`, `lead_services: []`, and explicit non-Indian-service warning banners across `/catalogue`, `/systems/[slug]`, `/countries`, `/compare`, and `/assistant`.
  - **Conceptual Technology Guide (`/technology`):** Interactive 4-phase sensor → C2 → launcher → interceptor educational schematic (`Section 12.4`), guidance/launcher taxonomy, explicit C2 architecture disambiguation (`Akashteer`, `IACCS`, `IADWS` — never double-counted as single missiles), and `Section 3.1` excluded-category boundary table.
  - **Operational History Narrative (`/operational-history`):** Three source-linked chapters (`1964–1972`, `1983–2020`, `2018–2026`) pairing curated pull-quotes, atomic claim verification pills, and preserved conflict caveats (`CNF-S75-01`, `CNF-LINEAGE-01`, `CNF-STRELA10-01`).
  - **Classroom Exercises (`/museum`) & Consent-Gated Archive Quarantine (`/contribute`):** Interactive source-interpretation & conflict-verification quiz (`ClassroomExercisesPanel`) in non-kiosk `/museum`, consent-enforced (`consentConfirmed: true`) submission endpoint (`POST /api/v1/contributions`), PII-free queue counts in `/research-lab`, and RBAC-protected `/editorial` moderation routes (`/api/v1/editorial/contributions*`).
  - **Media Expansion (`19 -> 28` Assets) & Governance Docs:** Added open-licensed Pechora (Suratgarh 2025), Kub loader, Osa-AKM, Strela-10, S-400, Aster 30, Patriot, HQ-9, and *INS Godavari* imagery (`docs/operations/BACKUP_AND_RECOVERY.md`, OpenAPI `1.8.0`, AI Eval `EVAL-01..32`, and dataset release `rel_2026_11_v8_slice8`).

## [0.9.0-slice7] - 2026-11-29 (Master Upgrade Slice 7 — Batch 07, Media Archive Expansion & Compare Workspace)

### Added
- **Batch 07 Verified Research (`18 / 22 -> 19 / 22`) & Bounded Holdouts (`3 / 22`):** Verified and published `Strela / Igla MANPADS` (`sys_igla_family`, slug `strela-igla-manpads`) across Army, IAF, and Navy using `7` Tier-1 GoI PIB releases (`relid=92361`, `138170`, `145547`, `151778`, `PRID=1555285`, `1677819`, `1700423`) plus strictly separated Tier-2 reporting on May 2024 `Igla-S` tranches (`The Hindu`, `reported`), dedicated `manpads_tube` 2D/3D procedural silhouettes (`ast_igla_3d_01`, `20` entries in `docs/3D_ASSET_REGISTER.csv`), `79` sources, `90` claims, `72` events, `29` isolated variants, `19` lineage edges, and `21` industry links. Completed 2-pass GoI archival audit holding `2K12 Kub`, `9K35 Strela-10`, and `Osa-M` cleanly as `unverified_candidate` in `research_gaps.jsonl`.
- **Documentary Media Archive Expansion (`7 -> 19` Curated Records) & Dedicated `/media` Route (`Section 10.6`, `23.5`, `23.12 #8`):** Refactored shared `MediaItemCard.tsx`, added `@DefenceMinIndia` official trial videos for `Project Kusha` (`TXdEW4iTucc`) and `VSHORADS` (`C0iI_aq97Vs`), official PIB photos (`Kusha`, `VSHORADS`, `QRSAM`, `SAMAR`, `VL-Shtil`, `Tunguska`, `link_only` `Akash-NG`), `GODL-India` Wikimedia photography (`QRSAM`, `Barak-8`), and a `public_domain` US Navy tube reference chart with `does_not_establish` claim linking; launched filterable `/media` displaying click-to-load `youtube-nocookie.com` embeds (`0` auto-loaded frames) and photographic provenance tables.
- **Side-by-Side Qualified Compare Workspace (`/compare`, `/api/v1/compare`, Section `10.2 #9`, `OpenAPI 1.7.0`):** Built URL-synced `1–4` system comparison UI and API preserving isolated variant selectors, `Not publicly verified` bounds, completeness bands, conflict notices, and an explicit non-ranking educational notice.
- **Tooling & Release Manifest (`ISS-008` Closed, `rel_2026_11_v7_slice7`):** Migrated `vitest.config.ts` -> `vitest.config.mts` eliminating the Node 25 Vite CJS warning, re-generated `data/seed/ml_lab_report.json` (`19` systems), and published immutable release `0.9.0-slice7`.

## [0.8.0-slice6] - 2026-11-29 (Master Upgrade Slice 6 & Public Beta Hardening)

### Added
- **Batch 06 Verified India SAMs (`15 / 22 -> 18 / 22`):** Verified and published `VL-Shtil / Shtil` (`sys_shtil`, MoD `PRID=2234987` 03 Mar 2026 Rs 2,182 crore Rosoboronexport contract), `Barak-1` (`sys_barak_1`, Aug 2025 AoN `PRID=2152742`, Nov 2026 Rs 1,976.40 crore IAI upgrade contract `PRID=2338016`, and Project 61ME refit provenance), and `2K22 Tunguska` (`sys_2k22_tunguska`, 27 Mar 2026 Rs 445 crore Indian Army Rosoboronexport contract `PRID=2246008`), growing verified corpus to `67` sources, `84` approved claims, `67` timeline events, `27` isolated variants (`null` undisclosed numerics preserved), `18` lineage edges, `20` industry links, and `19` 3D procedural assets (`docs/3D_ASSET_REGISTER.csv`), while keeping `4 / 22` candidates honestly in `unverified_candidate`.
- **Section 12 Reproducible CUDA/CPU ML Research Lab (`scripts/ml_research_lab.py`, `/research-lab`, `/api/v1/research-lab`, `MODEL_CARD_SLICE6.md`):** Built offline deterministic PyTorch CUDA / MPS / CPU + NumPy fallback research pipeline (`seed=42`, zero copyrighted training photos) for 5-class procedural documentary silhouette classification (5x5 confusion matrix) and 64-bit perceptual `dHash` media deduplication (`data/seed/ml_lab_report.json`), paired with interactive `/research-lab` tabs enforcing Section 12.4 non-operational educational schematic boundaries.
- **Section 23.12 Differentiators & Public Beta Privacy/Rights Hardening (Release 7):** Added deterministic `auditTimelineAnomalies`, conservative `LINK_HEALTH_REPORT.json` status visibility, **What Changed Between Releases?** cumulative release diffs (`buildReleaseChangelogDiffs`) on `/datasets` and `/research-lab`, PII-sanitized public correction log (`sanitizePublicCorrectionLog` stripping `contact_note`/URLs/emails), `EVAL-25..26` Batch 06 assistant verification/abstention gates, `tests/golden/slice6-fixtures.test.ts` (`68 / 68` Vitest), Playwright E2E/Axe checks (`6 / 6`), and immutable `rel_2026_11_v6_slice6` snapshot (`0.8.0-slice6`).

## [0.7.0-slice5] - 2026-11-29 (Master Upgrade Slice 5)

### Added
- **Section 23.9 Multilingual Glossary (`/glossary`, `/glossary/[termId]`, `/api/v1/glossary`, `/api/v1/glossary/[termId]`, `/api/v1/exports/glossary`):** Upgraded `data/seed/glossary.json` (`14` canonical terms exported to `docs/GLOSSARY_REGISTER.csv`) with English canonical designations paired with human-reviewed Hindi translations, Devanagari & Latin transliteration search, strict exclusion of `machine_draft` / `rejected` translations (`gls_hypergolic` fallback & `gls_eccm` draft isolation), and sanitized `glossary` dataset export (`rel_2026_11_v5_slice5`, `12` datasets × `3` formats = `36` SHA-256 artifacts), closing `ISS-010` (`9 / 9`).
- **Section 23.7 Kiosk-Safe Museum & Classroom Mode (`/museum`, `/museum/trails`, `/api/v1/museum/trails`, `/api/v1/museum/trails/[trailId]`):** Authored `3` curated guided exhibition trails (`data/seed/museum_trails.json`, exported to `docs/MUSEUM_TRAILS.csv`) referencing strictly approved `systems`, `claims`, `events`, `media`, `conflicts`, and `glossary` IDs, computing live `review_health` (`verified_clean` | `needs_review_pending_correction` | `needs_review_missing_reference`), supporting `ArrowLeft`/`ArrowRight`/`Escape`, Pause, Session Reset (local UI state only), EN/HI glossary toggle, `Low-Bandwidth / No-WebGL` fallback (`System2DSchematic`), zero autoplay media, and strict kiosk modal isolation.
- **Section 13.3 Authenticated RBAC Editorial Workspace & Isolated Python `pypdf` Quarantine (`/editorial`, `/api/v1/editorial/*`, `scripts/quarantine_extract.py`, `quarantine-worker.ts`):** Delivered role-based access control (`researcher`, `reviewer`, `editor`, `admin`) over HMAC-SHA256 `HttpOnly` cookies (`503` fail-closed when `ATLAS_SESSION_SECRET` / `ATLAS_ADMIN_CREDENTIALS` unset, `401` unauthenticated, `403` insufficient role or cross-origin CSRF), isolated `shell: false` Python `pypdf` upload quarantine rejecting spoofed `MZ`/`ELF`/`ZIP`/`<script>` payloads (`THR-02`, `THR-07`), and human editorial promotion / correction / translation audit logs (`audit_logs`).
- **Section 11 / `ISS-011` Live Async `PostgresAtlasRepository` Driver Parity:** Installed `pg` (`8.23.1`), expanded `001_initial_pgvector_schema.sql` (`glossary`, `museum_trails`, `quarantined_uploads`), implemented full async `PostgresAtlasRepository` with `pgvector` hybrid search + `scripts/postgres_migrate_and_seed.mjs`, updated `.github/workflows/ci.yml` with Python `pypdf`, and added `tests/golden/slice5-fixtures.test.ts`, `EVAL-23..24`, Slice 5 API tests, and Playwright E2E + Axe sweeps (`62 / 62` Vitest, `6 / 6` Playwright).

## [0.6.0-slice4] - 2026-11-28 (Master Upgrade Slice 4)

### Added
- **India `BATCH-04` & `BATCH-05` (`15 / 22` Verified SAMs):** Promoted `QRSAM`, `VSHORADS`, `SPYDER / SAKSHAM`, `SAMAR`, `Barak-8 (LR-SAM & MR-SAM)`, `S-400 Triumf`, and `Project Kusha` backed strictly by verified `pib.gov.in` official disclosures while holding `7` legacy/naval/MANPADS candidates (`2K12 Kub`, `9K35 Strela-10`, `Strela/Igla`, `2K22 Tunguska`, `Osa-M`, `Shtil/VL-Shtil`, `Barak-1`) as `unverified_candidate`, adding `CNF-SAMAR-01` & `CNF-BARAK8-01` (`13` conflicts), `16` verified lineage edges (`17` total), `17` industry links across `15` organisations, `64` sources, `78` claims, `63` events, and `16` 3D exterior register entries (`docs/3D_ASSET_REGISTER.csv`) across all `15` published systems.
- **Section 23.6 `CoverageUniverse` & `ResearchGap` Heatmap (`data/seed/research_gaps.jsonl`, `/research-gaps`, `/api/v1/research-gaps`):** Locked `universe_global_2026_11` (`v2026.11.v1`), `16` documented gaps with typed reason codes (`not_yet_researched`, `no_accessible_primary_source`, `source_conflict`, `media_unavailable`, `identity_uncertain`, `translation_needed`, `public_information_limited`), interactive `Country × Decade` & `Category × Decade` heatmaps preserving `unknown !== 0`, and filterable gap register cards.
- **Section 8 Global Origin Countries & Safe Geography (`/countries`, `/countries/[slug]`, `/api/v1/countries`, `/api/v1/countries/[slug]`):** Added `data/seed/countries.json` (`8` country anchors: `India`, `Russia / USSR`, `Israel`, `United Kingdom`, `Armenia` export clearance link, plus queued comparator anchors `United States`, `France`, `China` showing `0` verified dossiers paired with `ResearchGap` records), stylised non-operational transfer map (`SafeAtlasMap`), and public test/industrial site references strictly omitting operational battery coordinates.
- **Section 23.8 Immutable `DatasetRelease` Manifests & JSONL Exports (`/datasets`, `/datasets/[releaseId]`, `/api/v1/datasets`, `/api/v1/datasets/[releaseId]`, `/api/v1/exports/[dataset]`):** Added `data/seed/releases.jsonl` (`4` releases), deterministic `json | csv | jsonl` exports across `11` datasets (`33` downloadable artifacts on `rel_2026_11_v4_slice4`) paired with live SHA-256 verification checksums and explicit CC BY 4.0 vs underlying publisher rights caveats.
- **Conservative Source Link-Health Monitor (`scripts/check_source_links.mjs`, `RSK-15` / `ISS-012`):** Implemented rate-limited link auditing separating `ok`, `redirected`, `rate_limited_or_blocked`, timeouts, and `404/410` editorial tombstone review queues without deleting historical provenance (`LINK_HEALTH_REPORT.json`).
- **Verification & Accessibility Remediation:** Added `tests/golden/slice4-fixtures.test.ts`, expanded `EVAL-01..22`, integration/API route tests (`8` suites, `54/54`), fixed WCAG 2.1 `label-content-name-mismatch` on heatmap cells, fixed `.sr-only` containing-block mobile layout overflow and sticky header scroll clearance (`globals.css`), and synced documentation (`RELEASE_3_SLICE_4_REPORT.md`, `openapi.yaml` `1.4.0`).

## [0.5.0-slice3] - 2026-11-28 (Master Upgrade Slice 3)

### Added
- **Section 23.10 Canonical Source Conflict Explorer (`data/seed/conflicts.jsonl`, `/conflicts`, `/conflicts/[conflictId]`, `/api/v1/conflicts`, `/api/v1/conflicts/[conflictId]`, `/api/v1/exports/conflicts`):** Promoted `KNOWN_CONFLICTS` into `11` first-class SQLite & Postgres-ready `SourceConflict` records preserving Side A vs Side B assertions without averaging, complete `disposition_history` logs, and auditable workflow state transitions (`open`, `partially_resolved`, `editorially_resolved`, `unresolved`, `superseded`).
- **Section 23.4 Versioned Evidence Coverage Rubric (`coverage-rubric.ts`, `/evidence/coverage`, `/api/v1/evidence/coverage`, `/api/v1/exports/coverage`):** Implemented `RUBRIC_VERSION = "2026.11.v1"` evaluating deduplicated approved claims/sources across `14` weighted dimensions, excluding `not_applicable` dimensions on closed programmes, surfacing completeness bands, Tier-1 source share, freshness, and explicit hard-stop warnings separately without single-number reductionism, plus compact dossier coverage strips.
- **Section 6 Generalized 8-System Exterior 3D Viewer & Provenance (`System3DViewerShell`, `System3DScene`, `asset-register-parser.ts`, `docs/3D_ASSET_REGISTER.csv`):** Expanded `3D_ASSET_REGISTER.csv` across all `8 / 8` verified SAMs (`9` CC BY 4.0 records), enabled interactive WebGL 3D across every verified dossier with safe `2D Profile` defaults, non-operational exterior-only `"Explode Exterior"` longitudinal separation, GPU disposal, and `"Model Provenance"` disclosures, closing `ISS-003`.
- **Golden Fixture & Verification Tests:** Added isolated synthetic Section 17.2B fixtures (`tests/golden/slice3-fixtures.test.ts`), expanded integration/API contract checks, and Playwright + Axe WCAG 2.1 AA sweeps across all Slice 3 routes and multi-system 3D toggles.

## [0.4.0-slice2] - 2026-11-28 (Master Upgrade Slice 2)

### Added
- **Section 23.1 Lineage Explorer (`/lineage`, `/api/v1/lineage`, `/api/v1/exports/lineage`):** Added `LineageRelationship` seed (`data/seed/lineage.jsonl`, `13` directed edges) and interactive SVG + chronology + accessible table explorer enforcing Section 17.2A non-inference checks (`assertNoTransitiveLineageInference`) and separating verified edges (`12`) from disputed comparisons (`lin_kub_akash_disputed_layout`) behind an explicit toggle.
- **Section 23.2 Defence Industry Graph (`/industry`, `/organisations/[slug]`, `/api/v1/industry`, `/api/v1/organisations/[slug]`, `/api/v1/exports/industry`):** Added `OrganisationRelationship` schema (`data/seed/organisation_relationships.jsonl`, `12` links across `13` organisations), separating exploratory MoUs (`mou_proposed_only`: Oct 2009 BDL-Tetraedr talks) and Tier-2/3 subsystem suppliers from prime integrators.
- **Section 23.3 Procurement Swimlanes (`/procurement`, `/api/v1/procurement`):** Projected canonical `timeline_events.jsonl` across 5 lifecycle swimlanes with explicit status tags (`planned`, `approved`, `contracted`, `occurred`, `delayed`, `cancelled`, `disputed`), qualified quantities, nominal rupee scope caveats, conflict notices, and interactive `Event Definitions` drawer without summing stages.
- **`BATCH-03` Verified Systems (`8 / 22` Total):** Verified and published `Trishul` (`sys_trishul`, `cancelled_closed` IGMDP Technology Demonstrator backed by PIB `relid=28044`, `35689`, `45524` and `CNF-TRISHUL-01`) and `9K33 Osa / OSA-AK / OSA-AK-M` (`sys_9k33_osa` backed by PIB `relid=53377`, `PRID=1513066`, `1555285`, `2128746` and `CNF-OSA-01`), plus `CNF-LINEAGE-01`, `EVAL-19..20`, and isolated Section 17.2B golden fixtures (`tests/golden/slice2-fixtures.test.ts`).

### Fixed
- **`ISS-007` Complete JSX Data Extraction:** Migrated all per-system `System2DSchematic.tsx` profile zone descriptions and dimensions into canonical `data/seed/systems.json` (`schematic_profile`) with validator enforcement.
- **FTS5 Multi-System Query Ranking & Contrast Stability:** Removed legacy `"akash"`/`"baseline"` stopwords in `SqliteAtlasRepository.searchApprovedClaims`, added system-name match weighting, and removed tab-button CSS color transitions that caused transient mid-fade Axe contrast errors.

## [0.3.0-slice1] - 2026-11-28 (Master Upgrade Slice 1)

### Added
- **Documentary Launch Video & Rights-Aware Media Gallery (`Section 5` & `Section 23.5`):** Added canonical `MediaAsset` and `MediaClaimLink` schemas (`media.jsonl`, `media_claim_links.jsonl`), SQLite & Postgres staging tables, `validate_seed_and_export.mjs` anti-inflation & timecode validation (`MEDIA_REGISTER.csv`), `GET /api/v1/media`, `/api/v1/exports/media`, `DocumentaryMediaGallery` (zero pre-click external iframes, privacy-enhanced `youtube-nocookie.com` click-to-load embeds, `"what it shows"` / `"what it does not prove"` boundaries, fallback link-only/tombstone cards, honest empty-footage state), and bidirectional `Related Documentary Media` citations inside `CitationDrawer`.
- **Independently Verified `VL-SRSAM` Naval Dossier (`sys_vlsrsam`):** Verified and published `VL-SRSAM` (`6 / 22` systems) backed by `5` primary Tier-1 GoI PIB releases (`PRID=1700039`, `1836721`, `2054307`, `2054488`, `2115509`), official Ministry of Defence (`@DefenceMinIndia`) launch video (`qLJ9uD3umWk`), official PIB trial photographs, `vertical_launch_naval` 2D schematic, strict `Not publicly verified` numerical bounds, and `EVAL-17..18` assistant tests.

### Fixed
- **`ISS-001` Mobile `/catalogue` Accessibility:** Added focusable region container (`tabIndex={0}`, `role="region"`) eliminating `scrollable-region-focusable` on mobile and expanded Playwright `AxeBuilder` checks across all public routes.
- **`ISS-002` Sea Cat Schematic Pin Alignment:** Parameterized per-silhouette SVG pin coordinates in `System2DSchematic.tsx` placing Pin `(4)` cleanly inside Sea Cat's rear fin (`cx <= 650`).
- **`ISS-003`, `ISS-004`, `ISS-006`, `ISS-008` UX, Error Boundary & Doc Sync:** Added `ViewerErrorBoundary` + `webglcontextlost` 2D recovery + structured wireframe skeleton to `AkashViewerShell.tsx`; updated `SiteHeader`, `SiteFooter`, and `HomePage` away from Akash-only links; shortened mobile `/catalogue` placeholder; added bespoke `/systems/[slug]/not-found.tsx`; synced `openapi.yaml`, `README.md`, `TEST_STRATEGY.md`, `DEPLOYMENT_RUNBOOK.md`, `AI_EVALUATION.md`; replaced hardcoded Windows Playwright screenshot path with `testInfo.outputPath(...)`.
- **`ISS-007` (Partial):** Extracted known/unknown system highlights and evidence gaps out of JSX conditionals (`SystemDossierClient.tsx`) into canonical `systems.json` seed records.

### Audited
- **Phase 0 Baseline Reconnaissance & Gate 0 Artefacts (`03fccad`):** Completed full unmodified baseline gates, `13` desktop / `11` mobile route inspections, and published `docs/audits/BASELINE_AUDIT.md`, `docs/audits/ROUTE_AND_COMPONENT_INVENTORY.csv`, `docs/audits/KNOWN_ISSUES.md`, and `docs/operations/UPGRADE_PLAN.md`.

## [0.2.0] - 2026-11-28

### Added
- **Vercel Public Production Deployment (`bharat-air-defence-atlas`):** Enabled public anonymous production access while preserving preview deployment authentication (`ssoProtection.deploymentType = "preview"`).
- **Release 2 (`BATCH-02`) Early Cold War SAMs:** Verified and published dossiers, variants, subsystems, organisations, atomic claims, and timeline events for `S-75 Dvina / SA-2 Guideline`, `S-125 Pechora / SA-3 Goa`, `Sea Cat (GWS-22)`, and `M-1 Volna / SA-N-1 Goa` (growing corpus to `5 / 22` systems, `10` variants, `35` canonical sources, `46` approved claims, and `34` timeline events).
- **Conflict Register Expansion:** Logged `CNF-S75-01`, `CNF-PECHORA-01`, `CNF-SEACAT-01`, and `CNF-VOLNA-01` across domain invariants, markdown conflict logs, and UI dossier views.
- **Per-System 2D Visualization & Multi-System UI:** Added parametric `System2DSchematic` component, generalised `SystemDossierClient`, expanded Timeline/Sources/Catalogue service filtering (`Indian Navy`), and added `EVAL-13..16` Batch 2 RAG checks.
- **Release 3 Staging Integrations:** Implemented fail-closed `GeminiProviderAdapter` and `AnthropicProviderAdapter` (`cloud-providers.ts`) behind `ModelProviderPort`, plus PostgreSQL 16 + `pgvector` staging schema (`001_initial_pgvector_schema.sql`) and connection descriptor (`postgres-repository.ts`) verified by mocked-fetch unit tests.

## [0.1.0-alpha] - 2026-11-28

### Added
- Initialized Git repository and remote GitHub mirror (`blazingarrows1525/bharat-air-defence-atlas`).
- Completed Phase 0 workspace and environment audit (`REPO_AUDIT.md`) and live registry compatibility check (`TOOLING_EVALUATION.md`, pinning TypeScript `5.9.3` over `7.0.2` for ESLint compatibility).
- Authored project charter, multi-axis SAM taxonomy, six-tier evidence methodology, 22-candidate discovery register (`SYSTEM_CANDIDATES.md`), taxonomic exclusions (`EXCLUSIONS.md`), and source conflict register (`CONFLICTS_AND_GAPS.md`).
- Verified and published initial anchor dossier (`SYS-AKASH.md`) backed by 16 resolved canonical sources, 20 atomic claims, and 16 timeline events (`data/seed/` + generated CSV registers).
- Audited 15 live web references (`DESIGN_RESEARCH.md`), locked the **Graphite Aerospace Atlas** visual system (`DESIGN_SYSTEM.md`), and registered procedural CC BY 4.0 3D/2D educational assets (`3D_ASSET_REGISTER.csv`).
- Completed architecture options, 4 ADRs, 26-entity data dictionary, OpenAPI 3.1 contract, STRIDE threat model, privacy/copyright policies, RAG design/eval specs, QA strategy, risk register, and deployment/rollback runbooks.
- Implemented and verified the Release 1 end-to-end vertical slice in `apps/web/` (Next.js 16 + React 19 + Tailwind v4 + `node:sqlite` + FTS5 + Zod OpenAPI validation): Home showcase, Candidate Catalogue, `Akash` dossier with strict variant isolation, interactive `CitationDrawer`, procedural CC BY 4.0 2D SVG exterior profile + on-demand React Three Fiber 3D viewer, interactive timeline, primary source ledger, fail-closed `ExtractiveCitationAdapter` research assistant, public correction intake queue, and `/api/v1/*` JSON/CSV export routes.
- Added automated Vitest unit, integration, API, and 12-case RAG evaluation tests (`25 / 25` passing), Playwright Desktop/Mobile E2E + `@axe-core/playwright` WCAG 2.1 AA checks (`2 / 2` passing, 0 violations), GitHub Actions CI workflow (`.github/workflows/ci.yml`), and `docs/qa/RELEASE_1_SLICE_REPORT.md`.
