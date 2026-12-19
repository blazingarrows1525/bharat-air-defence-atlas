# P3: Twilight Range redesign, live-launch landing, launch signatures and distinct sound

- **Branch:** `feat/p3-ops-platform` (from `main` at `86d2b14`)
- **Date:** 2026-12-19
- **Scope:** site identity, home page, launch simulator (visual signatures, scenery, crew, launcher mounts), model sound, compare page.
- **Not in scope:** a command-and-control interface with launch controls and radar target-tracking or identification screens were requested and deliberately not built. The atlas stays an educational, non-operational public-history reference (see `docs/RESEARCH_METHODOLOGY.md`, safety boundary).

## 1. What changed

### Identity
- New default theme `twilight` in `apps/web/src/app/globals.css`: night indigo `#0d1024`, slate `#161b37`, contrail ink `#f3f1f8`, plume amber `#ffb547`, horizon violet `#b6c3ff`. The `stage` theme was deepened to match; `museum` (light) is kept.
- Contrast is enforced per theme by `tests/unit/design-tokens.test.ts` (now including `twilight`): minimum text contrast 6.90:1 (twilight), 8.01:1 (stage); control borders at least 4.65:1 on the canvas.
- Amber controls change colour instantly (`.bg-accent` transitions only lift and shadow). An axe sweep caught a tab mid-fade at 3.55:1 on the dark theme; the fix makes every frame accessible.
- Type: Rajdhani (display) and Hind (body), both Indian Type Foundry faces with Devanagari for the EN/HI glossary; IBM Plex Mono kept for record identifiers only.
- Mark: "Record Trace" (`BrandMark.tsx`): a trajectory of points rising from the horizon to a spark. Favicon, PNG manifest icons (rasterised with sharp), Apple icon and social card updated. It reproduces no state emblem, flag or crest.

### Home page (`apps/web/src/app/page.tsx`)
- **Scroll-driven 3D launch story** (`components/landing/LaunchStory.tsx`, `LaunchStoryScene.tsx`, `domain/launch-story.ts`): the page opens on one persistent 3D world, a dusk range with a procedural sky (stars appear as the camera climbs), terrain with distant hills and scrub, fog that thins with altitude, Akash Mk-1 on a three-round wheeled launcher, the battery site and live crew. Native scroll is the only conductor: six chapters (range, record, ignition, boost, sustain, altitude) set the camera and the simulation clock, and the copy explains each step (thrust beating weight, drag growing with speed and air density, the integral rocket-ramjet taking over, the Mach cone, the thinning sky). Readouts and force arrows come from the atlas's flight model at the scrolled moment. Nothing is downloaded for the first frame; reduced motion snaps to whole chapters; a chapter rail jumps between them; the photographed sky stands in without WebGL.
- **3D visible by default on tablets and laptops:** the live launches autoplay from 640 px (was 1024 px) and the exhibit, live launches and film room fold only on true phones (`PhoneFold below="sm"`).
- **Live launches** (moved below the line-up as "Six launches, six signatures") (`components/landing/LaunchHero.tsx`): the launch simulator itself plays a silent loop of six showcases, each a different launch signature (Akash ramjet, 48N6 cold start, V-750 separating booster, Igla shoulder launch, VL-SRSAM reduced smoke, Barak-8 canister), alternating dusk and night. Autoplay only on large screens without reduced motion; phones and reduced-motion readers start it with a button placed in the first screen. Pause control (WCAG 2.2.2); paused when scrolled away; falls back to the photographed sky without WebGL or on a software renderer. Only each showcase's own round and variants are sent to the browser.
- **True-scale line-up** (`components/ScaleLineup.tsx`, `domain/exhibit-lineup.ts`): every round with a cited length stands nose-up beside a 1.8 m figure, filterable by status, each linked to the claim or source its length rests on. Rounds with no verified length (Akash-NG, Akash Prime, Kusha, 9M311, 40N6) are named, not drawn.
- **Turntable exhibit** (`components/landing/ExhibitHero.tsx`, `ExhibitHeroScene.tsx`): a researched round on a plinth at true scale beside a 1.8 m figure; a scan plane turns linework into lit metal; drag or arrow keys turn it; lit to follow the sky. Folded on phones.

### Launch signatures (`domain/launch-signature.ts`)
- Seven families from the round's own records (the same evidence the motor sound uses): integral rocket-ramjet, separating booster, dual pulse, cold or soft start, eject and shoulder launch, reduced smoke, class default.
- Each sets, per flight phase: flame colours, length, width, shock diamonds and brightness; smoke tint and density (ribbon, trail, launch cloud); a light-off flare (ramjet, second pulse, cold-start ignition); a per-round flicker; and the flight-path trace colour per phase.
- Blends and flares are functions of simulation time, so pausing and scrubbing hold them.
- The simulator panel names the signature, its basis and that the look is illustrative.

### Distinct sound (`domain/motor-voice.ts`, `components/launch-audio-engine.ts`)
- A timbre per round: body ring from the documented diameter, longitudinal mode from the documented length, launcher resonance from the launch method, low and high shelves from size and motor family, a transient pitch from size; an illustrative character (pitch, flutter) on top.
- Every pair of the 39 rounds now differs by at least the fingerprint threshold. On documented evidence alone, only rounds with matching records still collide (9M33M2/9M33M3, the Igla family, and Akash-NG/PAC-3 CRI, which both lack a published size). The page says so when only the illustrative character separates a round from a sibling.

### Scenery and people (`components/launch-crew.tsx`, `LaunchSimulatorScene.tsx`)
- Cover blow-out for every canister, tube and vertical-canister round on any platform (a deck cell's hatch opens instead); covers blown overboard at sea throw a white splash.
- Dust on every land launch, born at ignition for hot starts and at the ejection for cold and eject starts; a quarter of the particles are grit thrown up and falling back; dust is lighter than the soil it comes from.
- Live crew at 40 m or more: they breathe and shift their weight, flinch at ignition and turn to follow the round (observers raise binoculars, spotters point, operators keep a hand on a headset). A viewing stand of observers, a camouflage net over the command post and a tripod tracking camera that follows the flight. Five crew at Standard quality, fifteen at Cinematic and Ultra.
- **Illustrative truck mount** for systems recorded with fixed launchers (S-75, S-125): a "Launcher mount" choice draws a four-axle truck, labelled as the kind used by later mobile modernisations of the family and not a record of an Indian configuration. The launcher records themselves are unchanged.

### Simulator: forces mode
- A "Forces" toggle draws live thrust (amber), drag (violet) and weight (white) arrows on the flying round, scaled by the square root of each force over the weight, and its shock cone above Mach 1 at the Mach angle (`components/flight-forces.tsx`, shared with the story).

### Compare (`apps/web/src/app/compare/page.tsx`)
- The compared systems' measured rounds stand at true scale, global comparators in their own group.

## 2. Evidence

| Check | Result |
|---|---|
| `tsc --noEmit` | clean |
| `eslint .` | clean |
| `vitest run` | 393 / 393 (57 files), including new `p3-exhibit-lineup`, `p3-launch-signature`, `p3-distinct-sound`, `p3-launch-story` |
| `next build` | passes |
| Playwright, theme-sensitive suites (navigation and 32-route WCAG 2.2 AA sweep, P2-8 landing, S8 states, vertical slice) | 33 passed, 7 skipped before the colour-transition fix; the two vertical-slice failures (old headline, mid-fade contrast) were fixed |
| Playwright, full suite | see section 4 |
| Home page height at 375 px | 11,550 px (limit 12,000) |

Browser checks (dev server): the hero's live loop runs on desktop and starts on tap on a phone; the exhibit reveal plays; the line-up highlights and cites; Akash shows a heavy boost column then a faint ramjet trail, S-75 keeps a substantial upper-stage trail; launches run without console errors.

## 3. Known limits
- Flame colours, smoke densities, crew behaviour and the truck mount are illustrative renderings of documented differences, not measurements; each is labelled where it appears.
- The live hero downloads the simulator's photographed sky and ground (about 4–5 MB per sky, two skies in the loop); phones never download them unless the reader presses play.
- Crew detail is small at the director's distances; it reads best in the launcher and free-orbit views.
- Akash-NG, Akash Prime, Kusha, 9M311 and 40N6 still have no published length, so they cannot stand in the line-up; adding them needs sourced figures.

## 4. End-to-end runs
- Full suite on the first P3 build: 192 passed, 35 skipped, 5 failed. All five were tests pinned to replaced UI (the old home 2D profile and "Launch 3D View" button, and a sound sentence whose phrase the new signature note repeats); they were updated to the new equivalents.
- Affected suites on the final build: see the release notes for the pull request.
