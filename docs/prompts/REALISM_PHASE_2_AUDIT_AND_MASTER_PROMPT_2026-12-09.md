# Bharat Air Defence Atlas: realism phase 2 audit and master prompt

- **Date:** 9 December 2026
- **Repository:** `indian SAMs` (Next.js 16, React 19, three 0.187, React Three Fiber 9, Drei 10)
- **Live site:** https://bharat-air-defence-atlas.vercel.app (production on `main` `004c1f4`, PR #29)
- **Inputs:**
  - the owner's request of 9 December 2026: "animations are still basic; make every missile's launch site, launch simulation and launch sound unique and as close to real life as possible; scale it up; download more data if needed; add 3D animation to the landing pages";
  - the owner's document *10 Interactive Website Effects* (glass shatter, silk page, flashlight mode, pour scroll, pond ripple, photo trail, sunset scroll, follow text, book flip, liquid glass);
  - the 18 prompting frameworks in the owner's image.

**How to use this file:** Part A is the audit. Part B is the master prompt; hand Part B back to Claude to start. Part C lists the skills and MCP servers to use. Part D is the framework map.

---

# Part A: the audit (evidence first)

## A1. What was checked and how

| Area | Method | Evidence |
|---|---|---|
| Every route | Route crawl: 37 routes × 3 viewports, 0 errors, 1 h1 each, no overflow, no broken images (`apps/web/scripts/audit-routes.mjs`) | `reports/audit-2026-12-09/route-audit.csv` |
| Simulator, four launch types | Frames at pad, 0.4, 1, 2.5, 5 and 10 s after "Launch" on the production build: Akash (inclined rail, land), Barak-8 (naval vertical launch), VSHORADS (shoulder tube), S-400 (cold-launched canister) | `reports/audit-2026-12-09/launch-*.jpg` |
| Times of day and biomes | Akash pad at dawn, day, dusk and night; scrubland, highland and proving ground; ignition and climb | `reports/audit-2026-12-09/akash-times-and-biomes.jpg` |
| Frame rate | Opt-in probe: Pixel 5 emulation with 4× CPU throttle (`PERF=1`, `tests/e2e/perf-sim-fps.spec.ts`) | `reports/sim-realism-v3/fps-after.txt` |
| Data coverage | Counts read from `data/seed/*` | Section A2 |
| Sound model | Read `launch-audio-engine.ts` (373 lines) and `domain/launch-acoustics.ts` (563 lines) | Section A3 |

## A2. Hard numbers

| Measure | Now | Gap |
|---|---|---|
| Systems / missile types | 25 / 39 | — |
| Researched airframes | 35 of 39 (14 documented, 21 read from photos); 4 recorded as not published (Trishul, 40N6, HQ-9, HQ-9B) | 4 shapes stay class-typical |
| Land-launcher records | 14 of 25 systems | 11 have none: Barak-1, Igla family, Kusha, M-1 Volna, Osa-M, SAMAR, Sea Cat, Shtil, Trishul, VL-SRSAM and VSHORADS. Most are naval or shoulder-fired, so they need ship-class or operator archetypes, not trucks |
| Service finishes from photos | 4 systems | 21 neutral, by evidence rule |
| Launch recordings | 13: 10 natural, 1 music, 2 unverified | **Only 6 of 25 systems have a natural recording; only 4 recordings are round-specific; no Indian system has openly licensed launch audio** |
| Launch methods in data | Canister 15, rail 9, tube 5, twin arm 3, VLS cell 2, vertical 1 | Each needs its own choreography (A3) |
| Ignition in data | Hot 18, unstated 11, cold 3, eject 3 | Unstated cases currently fall back to a generic hot launch |
| Photographic environment | 4 CC0 skies, 4 CC0 ground scans (+1 spare) at 2K/4K in the site; 8K skies local | One sky per time of day; no overcast, haze, monsoon or high-altitude sky |
| Repository | `.git` 287 MB; `public/simulator` 307 MB | Scaling further needs an asset-hosting decision (B8, slice P2-0) |
| Phone frame rate (emulated, CPU 4×) | Launch: Standard 136 fps, Cinematic 78 fps | Headroom exists for heavier effects; real devices are unmeasured |

## A3. Defects ranked (what still looks basic)

| ID | Sev | Defect | Seen in |
|---|---|---|---|
| P2-01 | P1 | **Cold-launch puffs show five-pointed "snowflake" shapes.** The launch-cloud fragment shader's edge term `0.05 * sin(atan(c.y, c.x) * 5.0)` makes a pentagon star at large sizes | `launch-s400-triumf.jpg`, T+1.0 and T+1.8 s |
| P2-02 | P1 | **The S-400 canister cover is a flat black disc floating in the air**, with no tumble, no shading and no ground impact | `launch-s400-triumf.jpg`, T+0.6 s |
| P2-03 | P1 | **Platforms are box-built:** Akash and S-400 TELs from boxes and cylinders; ships are a grey block with a tiny hatch; the VSHORADS operator is a capsule with a stick | all four sheets |
| P2-04 | P1 | **Shoulder launch has no backblast and the puff is one round "cartoon" cloud.** A real MANPADS ejects a small motor charge, throws a backblast cone behind the tube, then the sustainer lights metres away | `launch-vshorads.jpg`, T+0.4 s |
| P2-05 | P1 | **Every launch method shares one choreography:** no TEL erection, no ship VLS hatch opening, no twin-arm launcher training and elevating, no rail recoil, no exhaust efflux from the ship's uptake | all sheets |
| P2-06 | P1 | **Model sounds share one noise texture** (fixed seeds 1, 3, 5, 7). Missiles differ only by spectral peak, level and crackle (Strouhal scaling, thrust). There is no motor-type character (solid boost–sustain vs integral rocket-ramjet Akash vs liquid-sustainer S-75), no launcher machinery (hydraulics, canister hiss), no site acoustics per biome, and no boost-to-sustain transition | code read |
| P2-07 | P2 | **Smoke is lit puffs, not volume:** no self-shadowing, no soft intersection with ground and ship (hard cut lines where puffs meet the deck), no depth fade, no altitude wind shear, no colour by propellant | `launch-barak-8.jpg` T+0.4 s; `launch-vshorads.jpg` |
| P2-08 | P2 | **Launch site reads empty:** cone trees, box shelters, flat terrain, one ground scan; no scorch or dust after launch, no heat haze over the pad, no crew, support vehicles or radar (generic, never a real site) | `akash-times-and-biomes.jpg` |
| P2-09 | P2 | **Ships are static on flat water:** no pitch, roll or heave, no wake, no spray, no foam where the plume meets the sea; the water normals tile visibly | `launch-barak-8.jpg` |
| P2-10 | P2 | **The camera is basic:** no focal-length look, no depth of field, no motion blur on the missile, no camera shake timed to the sound's arrival; the "Launch point" and range labels overlap the action | all sheets |
| P2-11 | P2 | **Night ground stays black**; the launcher reads, the terrain does not (centre luminance 17 of 255) | `akash-times-and-biomes.jpg` |
| P2-12 | P3 | **One sky per time of day** and four ground scans for five biomes; the spare scan `sandy_gravel_02` is unused; the exhibition apron and naval deck use procedural surfaces | asset register |
| P2-13 | P3 | **Landing pages have no 3D or scroll-driven motion.** The home page embeds the exhibit viewer (folded on phones); the hero is static | site crawl |
| P2-14 | P3 | **After a MANPADS launch at a coastal default, the end shot looks at open sea**; the director camera does not adapt to short flights | `launch-vshorads.jpg`, T+9.2 s |

## A4. What must not change (truth rules that bound "realistic")

- **"Real" means cited.** A launch sound is called an original recording only if a licensed recording of that system was measured as `natural`. Everything else is labelled "Model sound".
  - A model may be built from generic CC0 rocket-motor recordings, but it says so.
- **Launch sites are representative,** never a real base, range or coordinates. Biome choice may follow the documented service environment (for example "high-altitude terrain"), never a named location.
- **No invented camouflage, dimensions, launcher layouts or performance.**
  - Every number on screen has a claim or source id, or is labelled an estimate or class-typical.
  - Procedural or third-party models are labelled as such; never "scan", "CAD" or "official".
- **No AI-generated images of real missiles.**
- **No targeting, guidance, intercept or engagement content.**
- **No rehosting without a licence.** Every downloaded file goes in a register with source, licence, size and checksum.
- **Downloads need the owner's approval** with file name, source and size listed first. Merges and deploys only on the owner's word.

## A5. The owner's ten website effects, judged for this atlas

The atlas is a sober, evidence-first archive about weapons. Effects must serve reading and evidence, never decoration for its own sake.

| Effect | Verdict | Where, and why |
|---|---|---|
| 7. Sunset scroll | **Adopt** | Home hero: scroll drives the same dawn → day → dusk → night sky the simulator uses (same HDRIs, same sun maths), so the landing page previews the simulator honestly |
| 6. Photo trail | **Adopt, constrained** | Home "From the archive" band: only approved, rights-cleared photographs from `media.jsonl`, each with its credit on hover or focus; never random or external images |
| 10. Liquid glass | **Adopt** | Main navigation over the stage sections (refraction via SVG filter with `backdrop-filter` fallback); keeps contrast at AA |
| 8. Follow text | **Adopt, restrained** | Only the home h1 and section titles on pointer devices; never body text or data |
| 9. Book flip | **Adopt, scoped** | Timeline decades or museum trails as a "ledger" with page turns; full keyboard and back/forward support; plain vertical list on phones and with reduced motion |
| 3. Flashlight mode | **Optional** | A "Night archive" toggle on `/museum` only, off by default; never hides evidence |
| 2. Silk page | **Optional** | Hero backdrop as camouflage-net cloth, only if it beats the sunset hero in a two-option test |
| 1. Glass shatter | **Reject** | Theatrical; reads as violence and delays navigation on a defence site |
| 4. Pour scroll | **Reject** | No subject meaning; competes with the evidence |
| 5. Pond ripple | **Reject, except** | A water ripple only on the simulator's naval sea surface, where it is physics, not decoration |

All adopted effects need four things:

- `prefers-reduced-motion` and the site's own reduced-motion switch turn them off;
- touch fallbacks;
- no layout shift;
- under 2 ms of main-thread time per frame.

---

# Part B: the master prompt (hand this part back to start)

> Paste everything from **B1** to **B12** as one message. It is written so that every framework in the owner's image is used; Part D shows where.

## B1. Role, context and capacity (RACE "Role" · RTF "Role" · CRISPE "Capacity")

You are acting as the lead real-time graphics engineer, technical sound designer, cinematographer and evidence editor of the **Bharat Air Defence Atlas**. The atlas is an independent, non-government archive of Indian surface-to-air missile history, live at https://bharat-air-defence-atlas.vercel.app.

**Context (RACE "Context" · CLEAR "Context"):**

- **Stack:** Next.js 16 App Router, React 19, TypeScript, Tailwind 4, three 0.187, React Three Fiber 9, Drei 10, Zod, Vitest and Playwright.
- **Data and validation:** all data lives in `data/seed/*` and is validated by `scripts/validate_seed_and_export.mjs`; frozen releases carry checksums.
- **Simulator code:** `apps/web/src/components/LaunchSimulatorScene.tsx` (scene), `LaunchSimulator.tsx` (controls), `launch-audio-engine.ts` (Web Audio) and `domain/launch-acoustics.ts` (physics of sound).
- **Realism passes 1–3** (PRs #28, #29) added:
  - real-time ignition;
  - billowing lit smoke trails;
  - photographed CC0 skies and scanned ground.
- **The audit in Part A** lists defects P2-01 to P2-14.

## B2. Task and goal (TAG · RTF "Task" · APE "Action, Purpose, Expectation")

**Task:** Make every one of the 39 missile types launch in a way that looks and sounds as close to the real event as the evidence allows: its own launcher or platform, its own launch method choreography, its own smoke and its own sound character. Do it on representative launch sites, and bring scroll-driven 3D to the landing pages.

**Purpose:** a visitor should recognise an Akash ripple from a rail, an S-400 cold pop from a canister, a Barak-8 leaving a destroyer's vertical cell and a VSHORADS leaving a shoulder tube, by sight and by ear. They should also always see what is evidence and what is model.

**Expectation:** the slices in B4, each shipped as its own PR with before/after evidence, tests and a report. Nothing ships that breaks a truth rule in A4.

## B3. Non-negotiable rules (CLEAR "Restriction" · RISEN "Requirement")

1. **Every rule in Part A4 holds.**
2. **Before any download,** list every file: name, source URL, licence, size. Wait for the owner's approval.
   - Then download into its own folder and verify checksums.
   - Record each file in `docs/research/SIM_ENVIRONMENT_ASSETS.csv` (or a sibling register).
3. **Licence order of preference:** CC0, then public domain, then CC BY, then CC BY-SA. Never NC or ND for assets shipped in the site.
4. **Sound wording:** a sound built from generic recordings is labelled "Model sound (built from generic CC0 rocket-motor recordings)". "Original recording" is only for measured `natural` recordings of that system.
5. **Phones:** keep at least 30 fps on Standard under Pixel 5 emulation with 4× CPU throttling. Keep the automatic Cinematic → Standard downgrade.
6. **One slice per PR,** in this order:
   - branch `feat/p2-*`;
   - type-check, lint, build;
   - full Playwright run in the foreground;
   - Vitest;
   - report `docs/qa/P2_*_REPORT.md`;
   - update CHANGELOG, PROJECT_STATUS and DEFECT_REGISTER_NEXT;
   - commit with the attribution line.
   - Merge and deploy only when the owner says so; when they do, use "Merge PR #N: …".

## B4. Objectives as SMART slices (SMART · STAR "Situation, Task, Action, Result")

Each row gives the situation (S), the task (T) and the measured result (R) that closes it. The action (A) follows B5.

| Slice | Situation | Task | Specific, measurable acceptance (SMART: time-bound to one PR each) |
|---|---|---|---|
| **P2-0 Asset hosting** | `.git` 287 MB, site assets 307 MB; the owner wants far more | Decide where large assets live | A written decision with numbers: keep in git (≤ 1 GB, `.gitattributes` binary), move to Git LFS, or move to Vercel Blob or another bucket (needs the owner's account). The deployed site's per-visit download stays ≤ 25 MB on Standard. Measured |
| **P2-1 Smoke v3** | P2-01, P2-07 | Remove the 5-lobe artefact. Add soft particles (depth fade against ground, deck and water) and approximate self-shadowing (light attenuation through the trail). Add wind shear by altitude and colour by documented propellant (reduced-smoke where cited) | Zero star shapes in a 60-frame S-400 capture (automated check). No hard intersection lines at the deck in the Barak-8 capture. Trail darker on the shaded side by ≥ 15% luminance. Phone ≥ 30 fps |
| **P2-2 Launch choreography per method** | P2-02, P2-04, P2-05, P2-14 | One sequence per `launch.method` and `ignition`, driven by `airframes.json`. For each, cite the source or label it illustrative where the document is silent, and add a Playwright check on each method's key event (P2-02's cover must tumble and land, not float as a black disc). The methods: **canister** (cover blow-off with tumbling cover; cold pop then ignition after the documented or class-typical delay); **rail** (launcher recoil, dust ring); **tube** (ejection charge, backblast cone behind the tube, sustainer ignition at a safe distance); **VLS cell** (hatch opens, efflux from the ship's uptake); **twin arm** (launcher trains and elevates before firing); **vertical** (TEL erects canisters if the chassis record says so). Also fix the end shot of short flights | Each of the 6 methods has a frame sheet showing its distinct sequence |
| **P2-3 Platforms and launchers** | P2-03, 11 systems without a launcher record | Replace box vehicles with detailed procedural vehicles from the chassis records: cab shape, wheel count, outriggers, canister packs. Use PBR materials from CC0 textures (painted metal, rubber, canvas). Add generic ship-class archetypes for naval systems (destroyer, frigate, corvette hull forms, labelled generic) and a generic posable operator figure for MANPADS. Optionally add third-party CC BY models where a licensed one exists, labelled "third-party model, not authoritative", with attribution on screen | Triangle budget ≤ 150k per platform on Standard. Every platform has a label stating its basis. The 11 missing systems get a platform record with its basis |
| **P2-4 Launch sites** | P2-08, P2-09, P2-11, P2-12 | Make sites richer but generic: CC0 3D vegetation and rocks (instanced), a scorch decal and dust after launch, heat haze over the pad while the motor burns, generic support vehicles and crew at safe distance. Add a biome default from the documented service environment, never a named place. Add more CC0 skies (overcast, haze, high-altitude clear, monsoon) after approval. Ships get pitch, roll and heave, a wake and plume spray. Night gets ground readability via moonlight-plus-sky fill | Night ground centre luminance ≥ 30 of 255 with the scene still reading as night (≥ 55% of pixels < 20). Each biome has ≥ 3 distinct vegetation and rock models. No repeated texture tile visible at 50 m (reviewer check plus a frequency test) |
| **P2-5 Sound per missile** | P2-06; 19 systems without a natural recording | **Three tiers:** (1) the original recording where measured `natural`; (2) a **reconstructed model** for all 39, granular synthesis from approved CC0/CC BY generic rocket-motor recordings, shaped by each missile's physics (thrust curve, exhaust velocity, nozzle size, motor type: solid boost–sustain, integral rocket-ramjet, liquid sustainer, cold-ejection gas generator) plus launcher machinery and per-biome reflections; (3) the current physics model as fallback. Continue the sourcing register search (Commons, ministry and DRDO channels with open licences) | Each of the 39 missiles has a sound fingerprint (spectral centroid, roughness, boost/sustain envelope) that differs from every other by a set threshold (unit test over all 39). Where a natural recording exists, the model's spectral distance to it is reported and improves on the current model's. Labels per A4 |
| **P2-6 Cinematography** | P2-10 | Per method, a director with lens choice (35–600 mm equivalent), depth of field on close shots, motion blur on the missile, camera shake timed to the sound's arrival at the camera, and labels that avoid the action (screen-space collision) | No label overlaps the missile or plume in any captured frame (automated bounding-box check). Shake arrives at distance ÷ speed of sound ± 50 ms |
| **P2-7 Quality tiers** | Headroom exists | Add an "Ultra" desktop tier: 4K skies and ground, denser particles, soft shadows. Keep Standard for phones | Ultra ≥ 60 fps on the desktop build; Standard ≥ 30 fps under phone emulation; auto-downgrade still works |
| **P2-8 Landing 3D** | P2-13; the owner's ten effects (A5) | Build the adopted effects: sunset-scroll hero with the simulator's skies; photo trail from approved media with credits; liquid-glass navigation; restrained follow text; timeline or museum book flip. Optionally flashlight mode on `/museum` | LCP on `/` ≤ 2.5 s on desktop (lab). CLS ≤ 0.05. Every effect off under reduced motion (Playwright). No new axe violations |
| **P2-9 Evidence expansion** | Data gaps in A2 | Research and add, with licences: launch recordings, photographs and launcher records for the systems still missing them; airframes for the 4 unpublished rounds only if a licensed photograph appears | Registers updated; the validator passes; a new frozen data release (v1.7.0) once data changes |

## B5. Method per slice (GUIDE · TRACE · PAR · CARE)

For every slice:

1. **Goal (GUIDE):** restate the slice row and the defects it closes. **Problem (PAR):** quote the audit line.
2. **Understanding:** read the code involved. Capture the "before" frame sheet with the frame-capture spec pattern used in this audit (pad, 0.4, 1, 2.5, 5, 10 s), and audio fingerprints where sound is involved.
3. **Information (GUIDE) · Request and Context (TRACE):**
   - Research primary sources first: PIB, DRDO, BDL, BEL, the Ministry of Defence, then Wikimedia Commons with a licence check.
   - Use Context7 for three, R3F, Drei and Next.js APIs.
   - For assets, use Poly Haven and ambientCG (CC0), Freesound (CC0 and CC BY only) and Sketchfab (CC BY, per-model check).
   - Write the download list and stop for approval.
4. **Direction · Action (PAR):** write the failing test first (Vitest for maths and data, Playwright for behaviour), then implement in small commits.
5. **Evaluation · Result (PAR · CARE):**
   - Re-capture the frames.
   - Measure fps and luminance.
   - Run every test.
   - Write the report with numbers, not adjectives; CARE "Example": "P2-1: star artefact gone (0 of 60 frames, was 18); deck intersection lines removed; phone 128 fps".
6. **Example of a finished sound label (TRACE "Example"):** "Model sound: built from generic CC0 rocket-motor recordings (Freesound #…, licence CC0), shaped by this round's thrust and nozzle; not a recording of this missile."

## B6. Scope and focus (QUEST · FOCUS · CLEAR "Logic")

- **Question (QUEST):** what is the smallest set of changes that makes each launch method and each missile recognisably itself by sight and sound, without crossing a truth rule?
- **Understanding:** the evidence varies by missile. Where it is thin, use class-typical behaviour and label it.
- **Expectation:** recognisability over spectacle.
- **Scope (QUEST "Scope" · FOCUS "Criteria"):**
  - In: the 9 slices.
  - Out: new systems, backend changes beyond the seed schema, authentication, and any operational, guidance, engagement or real-site content.
- **Time:** one slice per PR. If a slice exceeds twice its estimate, stop and report.
- **FOCUS:**
  - **Function:** truthful realism.
  - **Outcome:** recognisable, measurable launches.
  - **Criteria:** the B4 acceptance columns.
  - **Underlying assumptions to test, not trust:**
    - that a generic-recording sound model can approach natural recordings (measure the spectral distance);
    - that phones can afford soft particles (measure);
    - that third-party models exist under usable licences (check each).
  - **Strategy:** evidence first, then procedure, then assets.
- **Logic (CLEAR):** physics drives the visuals and sound (thrust curve, exhaust velocity, nozzle size, launch mode, ambient pressure); data decides; art fills only what the data leaves open, and says so.

## B7. Hypotheses and experiments (RHODES · CREATE · IDEA · CRISPE "Experiment")

**Hypotheses (RHODES "Hypothesis"):**

- **H1.** Granular synthesis from generic rocket-motor recordings, shaped per missile, gets closer to the six systems' natural recordings than the current noise model.
  - Metric: mean spectral distance (log-mel) on the launch window.
  - Accept if it improves by ≥ 20%.
- **H2.** Soft particles plus self-shadowing improve perceived realism without dropping phones below 30 fps.
  - Metrics: fps, plus a five-person A/B preference on frame sheets.
- **H3.** Method-specific choreography makes launch methods identifiable.
  - Metric: five viewers match six unlabeled clips to methods.
  - Accept if they get ≥ 80% right.
- **H4.** A sunset-scroll hero raises simulator opens from the home page without hurting LCP.
  - Metric: count opens of the 3D stage in local analytics events; LCP ≤ 2.5 s.

**Experiments (RHODES "Research, Objectives, Development, Execution, Synthesis" · CREATE "Conceptualise, Research, Experiment, Analyse, Transform, Evaluate"):**

- Build each change behind the quality flag.
- Compare before and after on the same capture points.
- Keep only what wins, and record losers and the reason in the report.

**Iteration (IDEA "Intent, Details, Examples, Adjustments"):** after each slice, adjust the next slice's plan from what was measured; the details and examples are in the slice reports.

## B8. Data and asset plan (STAR "Action" · RISEN "Strategy")

**Do not download until the owner approves each list.**

| Class | Candidate sources (licence) | Purpose | Rough size |
|---|---|---|---|
| More skies | Poly Haven pure-sky HDRIs: overcast, haze, high-altitude clear, coastal (CC0) | Weather variety per biome | 2K 4–6 MB, 4K 17–21 MB, 8K 65–81 MB each |
| Ground, rock, vegetation models | Poly Haven models and ambientCG textures (CC0) | Richer launch sites (P2-4) | 5–60 MB per asset |
| Vehicle materials | Poly Haven / ambientCG painted metal, rubber, canvas, deck steel (CC0) | PBR platforms (P2-3) | 10–50 MB per set |
| Rocket-motor recordings | Freesound (CC0 or CC BY only), NASA (public domain) test-stand audio | Granular sound model (P2-5) | 1–30 MB each |
| Launch recordings | Wikimedia Commons (licence-checked), PIB/DRDO with open licence | Natural recordings (P2-5, P2-9) | 5–100 MB each, streamed or measured |
| Third-party models | Sketchfab CC BY (per-model check; never NC/ND) | Optional platform detail (P2-3) | 5–200 MB each |

**Hosting (P2-0):** per-visit downloads stay small, because only the chosen time of day, biome and quality load. Repository growth is decided in P2-0 before the bulk downloads.

## B9. Output format (RACE "Expectation" · APE "Expectation" · CARE "Result")

For each slice deliver:

1. A PR whose body has a table: objective, measured before, measured after, evidence path.
2. The report `docs/qa/P2_<slice>_REPORT.md`, with a "Still illustrative" list naming every place where evidence stops.
3. Before/after frame sheets in `reports/p2-<slice>/` and, for sound, fingerprints as JSON and short spectrogram images.
4. Updated registers, CHANGELOG, PROJECT_STATUS and DEFECT_REGISTER_NEXT (close or update P2-xx rows).
5. Tests: a Vitest for every new rule and a Playwright for every new behaviour. The full suite stays green.

## B10. Personality and tone (CRISPE "Personality" · CRISPE "Insight")

- Plain British English, sentence case, no marketing words.
- On-screen labels name the thing: "Original recording", "Model sound (built from generic recordings)", "Representative site", "Third-party model", "Class-typical shape".
- **Insight to keep in mind:** realism here comes from correct behaviour (timing, physics, method), more than from polygon counts.

## B11. Evaluation and stop rules (GUIDE "Evaluation" · RISEN "Evaluation, Negotiation" · CLEAR "Expectations")

**Evaluate** each slice against its B4 row, and every adopted landing effect against A5's four requirements.

**Stop and ask the owner before:**

- any download (list it first);
- adding any dependency (for example a post-processing or physics library);
- any asset whose licence is unclear or NC/ND;
- any third-party model of a real system;
- changing the public data schema in a way that breaks API consumers;
- moving assets to an external host;
- merging or deploying.

## B12. Start instruction (RTF "Finish")

1. Begin with **P2-0** (hosting decision), then **P2-1** (smoke v3), because it fixes visible artefacts.
2. Before any download, post the list from B8 filtered to that slice.
3. Load the skills in Part C before acting.
4. Report after each slice with the numbers from B4.

---

# Part C: skills and MCP servers to use without being told

| When | Use |
|---|---|
| Start of each slice | `superpowers:brainstorming`, `planning-and-task-breakdown`, `superpowers:writing-plans` |
| Implementing | `incremental-implementation`, `superpowers:test-driven-development`, `source-driven-development`, `superpowers:executing-plans` |
| 3D, shaders, performance | `performance-optimization`, `vercel-react-best-practices`, `vercel:react-best-practices`; Context7 MCP for three 0.187, R3F 9, Drei 10, Next.js 16 |
| Landing effects and UI | `frontend-ui-engineering`, `frontend-design:frontend-design`, `design-taste-frontend`, `high-end-visual-design`, `impeccable`, `web-design-guidelines`, `accessibility-engineering`, `design:accessibility-review` (the project's `docs/design/ART_DIRECTION.md` overrides skill defaults) |
| Research for recordings, photos, models | `anthropic-skills:deep-research`, `firecrawl-deep-research`, the built-in browser for Commons and licence pages |
| Browser verification | `browser-testing-with-devtools`, `playwright-cli`, the built-in browser pane |
| Debugging | `superpowers:systematic-debugging`, `debugging-and-error-recovery` |
| Before saying "done" | `superpowers:verification-before-completion`, `doubt-driven-development`, `code-review-and-quality` |
| Deploy checks | Vercel MCP: `list_deployments`, `get_runtime_errors`, `search_vercel_documentation` (limits) |
| Docs and release | `documentation-and-adrs`, `git-workflow-and-versioning`, `shipping-and-launch` |
| Security | `security-and-hardening`; `hawkscan:hawkscan` only with a `HAWK_API_KEY` |

---

# Part D: framework map (where each of the 18 is used)

| Framework | Letters | Where in this prompt |
|---|---|---|
| RACE | Role, Action, Context, Expectation | B1 (role, context), B2 (action), B9 (expectation) |
| TAG | Task, Action, Goal | B2 |
| TRACE | Task, Request, Action, Context, Example | B2 (task), B5 step 3 (request, context), B5 step 6 (example) |
| CARE | Context, Action, Result, Example | B5 step 5, B9 |
| PAR | Problem, Action, Result | B5 steps 1, 4, 5 |
| CRISPE | Capacity, Insight, Statement, Personality, Experiment | B1 (capacity), B10 (insight, personality), B2 (statement), B7 (experiment) |
| STAR | Situation, Task, Action, Result | B4 (situation, task, result), B8 (action) |
| APE | Action, Purpose, Expectation | B2, B9 |
| RTF | Role, Task, Finish | B1, B2, B12 |
| CLEAR | Context, Logic, Expectations, Action, Restriction | B1 (context), B6 (logic), B11 (expectations), B5 (action), B3 (restriction) |
| SMART | Specific, Measurable, Achievable, Relevant, Time-bound | B4 acceptance column |
| QUEST | Question, Understanding, Expectation, Scope, Time | B6 |
| GUIDE | Goal, Understanding, Information, Direction, Evaluation | B5 steps 1–5, B11 |
| FOCUS | Function, Outcome, Criteria, Underlying assumptions, Strategy | B6 |
| IDEA | Intent, Details, Examples, Adjustments | B7 (iteration) |
| RISEN | Requirement, Information, Strategy, Evaluation, Negotiation | B3 (requirement), B5 (information), B8 (strategy), B11 (evaluation, negotiation) |
| RHODES | Research, Hypothesis, Objectives, Development, Execution, Synthesis | B7 |
| CREATE | Conceptualise, Research, Experiment, Analyse, Transform, Evaluate | B7 |
