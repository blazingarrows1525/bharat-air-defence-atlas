# P2-3 report: platforms and launchers

- **Date:** 9 December 2026
- **Branch:** `feat/p2-3-platforms`
- **Closes:** P2-03 (platforms are box-built), and the 11 systems that had no launcher record.

## What changed

**Platform records.** The 11 systems without a photographed land-launcher record now have one in `data/seed/platforms.json`. The seed validator checks every record: its basis must be an approved claim of the same system or one of its own variant launcher texts, and a ship class needs a claim.

| System | Drawn on | Basis |
|---|---|---|
| Sea Cat | generic frigate hull | clm_seacat_004, clm_seacat_001 (Leander-class / Nilgiri frigates) |
| M-1 Volna | generic destroyer hull | clm_volna_001, clm_volna_004 (Project 61ME Rajput class) |
| Barak-1 | generic destroyer hull | clm_barak1_001 (aft retrofit on Rajput class, among other ships) |
| Osa-M | generic frigate hull | clm_osam_003 (Type 16 Godavari class) |
| Shtil, VL-SRSAM, Trishul (naval trials) | generic warship, "class not stated in the archive" | variant launcher text, and clm_shtil_002 / clm_vlsrsam_002 |
| Kusha | generic test launcher rig | variant launcher text |
| SAMAR | generic ground launcher, "chassis not recorded" | variant launcher text |
| VSHORADS, Igla | generic operator figure | variant launcher text |

Barak-8's naval variant has no record naming a ship class, so it is drawn on the generic warship and says so.

**Models.** New in `apps/web/src/components/launch-platform-models.tsx`. Static parts are merged into one geometry per material, so each vehicle costs about ten draw calls.

- **Wheeled launcher:**
  - ladder frame and forward-control cab: sloped two-pane windscreen, side windows, doors, grille, lamps, bumper, mirrors, roof hatch, whip aerial;
  - deck with edge rails and an equipment cabinet (kept low on vertical launchers, so the lowered canister pack clears it);
  - side lockers and fuel tank, tyres with a tread normal map, hubs, wheel arches, mudflaps;
  - four stabiliser jacks with foot pads, rear ladder and lamps.
- **Tracked launcher:** glacis hull; track loops with sprocket, idler, road wheels, return rollers, grousers and skirts; hatch, periscope, lamps, tow hooks.
- **Semi-trailer:** bed with gooseneck and kingpin.
  - Hitched: a tractor with cab, fuel tanks, fifth wheel and exhaust.
  - Unhitched: braced outriggers and landing legs.
- **Fixed pedestal:** cross beams with base plates and bolts, a flanged pedestal and a cable run to a junction box.
- **Canister packs (vertical launchers):** stiffening bands on every canister, erector beams, and two hydraulic rams that extend as the pack rises (they read the pack's angle each frame).
- **Ships:** destroyer, frigate and corvette hulls of representative size, plus the generic warship.
  - Hull: lofted, with a flared bow, sheer, transom, boot-topping and a dark underwater body.
  - Fittings: stepped bridge with windows and bridge wings; scuttles, watertight doors and deck-edge lips; a mast with platform, yard and a turning radar; funnels; a midships house with scuttles; boats; a hangar door; a close-in mount; a foredeck gun; anchor recesses; guard rails along the deck edge; a row of hull scuttles.
- **Operator:** a figure standing and firing from the right shoulder, built around the tube. Arms and legs are placed by two-bone reach, so the hands hold the gripstock and fore-end. The kit includes helmet, vest pouches and boots; the tube has end rings, flared rear, sight, gripstock and battery unit.
- **Test rig:** pad, sloped blast deflector, braced umbilical tower with a boom, instrumentation shelter, elevating rail with supports.
- **Battery site (land launches):** replaces the earlier plain boxes.
  - a command-post shelter on a three-axle truck: ribs, door, ladder, window, air conditioner, antennas, cable reels;
  - a fire-control radar vehicle whose planar array turns;
  - a generator trailer, a guyed antenna mast and a sandbag berm.
  - The note says it is generic site furniture, not this system's equipment.
- **Materials:** generated normal maps for fine surface variation on painted metal, concrete and uniforms, and tread blocks on tyres. No textures were downloaded for this slice; CC0 PBR texture sets remain a possible follow-up, after approval.

**Labels.** Every platform states its shape and basis on the page.
- **Land launchers** keep their photo-based description.
- **Ships, operators and rigs:** a new line, for example "Platform: generic frigate hull (Sea Cat served on Leander-class (Nilgiri) frigates (claims clm_seacat_004, clm_seacat_001); procedural shape, not a model of a named ship)."

## Triangle budget

The budget is ≤ 150,000 per platform on Standard. Counts are measured, and checked by `tests/unit/p2-3-platforms.test.ts`.

| Model | Triangles |
|---|---|
| Wheeled launcher, 3 axles | 4,456 |
| Wheeled launcher, 4 axles (vertical) | 5,420 |
| Tracked launcher | 7,884 |
| Semi-trailer with tractor | 5,456 |
| Pedestal | 744 |
| Operator | 3,040 |
| Destroyer / frigate / corvette | 13,796 / 11,668 / 7,816 |
| Battery site | 21,008 |

## Performance

Measured on the P2-3 build:

| Profile | Standard launch | Cinematic launch |
|---|---|---|
| Desktop | 296.9 fps | 292.8 fps |
| Phone | 291.1 fps | 285.3 fps |
| Phone, CPU 4× | 76.7 fps | 52.4 fps |

All are above the 30 fps target.

## Evidence

In `reports/p2-3/`:
- `platforms-pad.jpg`: pad views of Akash, S-400, Kub, S-75, SAMAR, M-1 Volna, Sea Cat, Barak-8, VSHORADS and Kusha;
- `platforms-launch.jpg`: the same systems 1.6 s after Launch;
- `destroyer-detail.png`.

## Tests

- **Unit:** `tests/unit/p2-3-platforms.test.ts` checks the triangle budget for every model, the hull rules (deck at the launch height at the launcher, sheer forward, classes differ in size), that the platform records cover exactly the 11 systems, that a ship class needs a claim, and the label text.
- **Full run on the P2-3 build:** type-check and lint clean. Vitest had one failure, the colour-literal guard, because the new models file draws stage artwork; it is now listed as a documented exception. Playwright: 159 passed, 33 skipped, 0 failed.

## Still open

- **Textures:** no photographed CC0 PBR textures yet (painted metal, rubber, deck steel); they need approval to download.
- **Fidelity:** vehicles are representative of their layout (axles, tracks, trailer), not of a named vehicle; cab shapes do not vary by maker.
