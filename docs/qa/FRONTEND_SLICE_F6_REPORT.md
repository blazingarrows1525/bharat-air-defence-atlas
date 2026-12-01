# Frontend Slice F6: launch simulator, launcher and command-post photographs

Date: 1 December 2026. Branch: `feat/frontend-slice-f6-launch-simulator`.

## Request

The request asked for a more 3D frontend, every button doing something real, a realistic user-operated launch simulation for every missile system, and valid photographs of each system's launch vehicle and the command centre it is operated from. It also asked for the industrial-brutalist UI skill to be applied.

## What shipped

### 1. Launch simulator on every dossier and the homepage

- **Model:** `domain/launch-simulation.ts` is a point-mass physics model (thrust, mass loss, drag in an exponential atmosphere, gravity), calibrated to each variant's documented maximum range and/or altitude.
  - 9 variants calibrate to both figures, 7 to one figure, and 23 are shown in relative units because neither figure is publicly verified.
  - The launcher stage comes from the canonical `launcher_type`.
- **3D stage:** `components/LaunchSimulatorScene.tsx` is built with React Three Fiber.
  - Sky and Lightformer lighting, shadows and ACES tone mapping.
  - A 1,600-particle shader exhaust with flame, light and a lift-off ground burst.
  - Procedural trucks, ships, VLS decks, shoulder and test-rig stages.
  - Five camera rigs, a dashed path trace and sprite labels.
- **Shell:** `components/LaunchSimulator.tsx` provides the variant select, launch, pause, resume, reset, speed, camera, the path/smoke/labels/dusk toggles, fullscreen, a scrubber, seekable model events and keyboard shortcuts.
  - An accessible SVG side profile is always present and is the full fallback without WebGL.
- **Boundary:** see `docs/design/LAUNCH_SIMULATOR.md`. No target, guidance, intercept or envelope is modelled, and the copy says so.

### 2. Photographs: launchers, command posts, fire-control radars

There are 28 new media records with 28 matching source records. Each licence was read from the Commons file's own metadata (`extmetadata`) and every image URL returned HTTP 200 on 1 December 2026.

| Subject | Systems |
| --- | --- |
| Launcher vehicles and ship launchers | Akash (Republic Day 2017, GODL), S-75, S-125, Sea Cat, 9K33 Osa, SPYDER, Shtil (INS Tabar, GODL), Tunguska, Igla-S, Kub, Patriot, SAMP/T, HQ-9, Osa-M (two), Barak MX family |
| Command posts (publicly displayed vehicles only) | BTR-60 PU-12M (Indian Army Air Defence, per the photographer's record), Ranzhir-M1 on a TATA chassis (MAKS 2013), Patriot AN/MSQ-104 ECS |
| Fire-control radars | Rajendra (Akash, GODL), SNR-75M3, SNR-125, 1S91 SURN, 92N6A |
| Launch events | VL-SRSAM first shipborne test, QRSAM (13 Nov 2020), Army MRSAM (30 Mar 2022), VSHORADS (1 Feb 2025), all GODL-India |

- Foreign, museum and trade-show examples state in `what_it_does_not_prove` that they do not show the Indian configuration, units or sites.
- Candidates were rejected when the subject was wrong (Trishul ship photos, a sculpture), the record lacked author or date (an SA-N-1 launcher photo), they duplicated an existing hero (Kusha), or the identity was unclear.
- Systems still without a launcher or command-post photograph: Trishul, M-1 Volna, Barak-1, SAMAR (it has a static-display photo, but its subject was not tagged) and Kusha (launch photos only).
- No usable public photograph of an Indian command post for a specific system was found. That gap is recorded rather than filled with a guess.

### 3. Data model

- Optional `media.depicts` (`launcher`, `command_post`, `fire_control_radar`, `launch_event`) is supported in:
  - the seed validator (enum check);
  - SQLite (`ALTER TABLE` migration for existing local databases);
  - the Postgres schema and seeder;
  - `MEDIA_REGISTER.csv`, `MediaAssetRecord` and the gallery card tag.
- Hero selection ranks command-post and radar stills below launchers, so the Osa dossier still leads with the vehicle and not the PU-12M.
- `docs/media/MEDIA_RIGHTS_AND_ASSET_AUDIT.csv` gained 28 rows.

### 4. Interaction states (industrial-brutalist skill, Swiss Industrial Print mode)

- These rules live in `@layer base` in `globals.css`, so Tailwind utilities still win:
  - a pointer cursor on every enabled control, and `not-allowed` on disabled ones;
  - a hard 3-pixel offset shadow on hover for solid primary actions;
  - a 1-pixel mechanical press while held;
  - a heavier underline on hovered text links.
- The simulator uses square, ruled compartments, mono uppercase telemetry and bracketed markers.
- Rejected from the skill, as before: the Tactical Telemetry HUD and crosshair look, and red as the accent. The saffron brand accent is kept.
- Control audit: a scan of every `<button>` in `components/` and `app/` found none without a handler, and found no `href="#"` links.

## Verification

| Check | Result |
| --- | --- |
| `node scripts/validate_seed_and_export.mjs` | Pass: 135 sources, 57 media |
| `npm run lint` | Pass, 0 problems |
| `npm run typecheck` | Pass |
| `npm test` (Vitest) | 136 / 136 pass |
| `npm run build` | Pass |
| `npx playwright test` (desktop and mobile, WCAG 2.2 AA axe sweep) | See below |
| Browser check | Tunguska dossier: hero is the 2S6M vehicle; the Ranzhir-M1 card shows a "Command post" tag; images load. Simulator verified earlier for Akash (inclined land, calibrated), VL-SRSAM (vertical naval, relative) and Igla (shoulder, relative), with a clean console |

Three existing assertions were updated because of the new data: two VL-SRSAM media counts (3 → 4, now also asserting the new record's `depicts`). The `CC0` rights label was too short for the golden fixture's minimum length, so it was normalised to "CC0 1.0 Public Domain Dedication", which matches the existing record.

## Not done / limits

- The photos are hotlinked from `upload.wikimedia.org` (1280-pixel thumbnails), the same pattern as the existing Commons media. No local derivatives were made.
- The simulator does not model real motor data, so intermediate speeds and times are model outputs. The interface labels them that way.
- No new skills or dependencies were needed.
