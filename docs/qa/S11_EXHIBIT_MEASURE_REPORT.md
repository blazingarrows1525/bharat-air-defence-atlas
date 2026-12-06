# Slice S11 report: exhibit measuring tool

- **Date:** 7 December 2026
- **Branch:** `feat/s11-exhibit-measure` (from `main` `2c2bd66`)
- **Objective (B3 S11):** the 3D exhibit can show length, diameter and fin span from cited dimensions, with the source id shown next to each number.

## Outcome

Every number the exhibit draws now carries the id it rests on, in three places:

- the 3D exhibit's dimension labels;
- the 2D profile's dimension labels;
- a new **Measurements** list under both views, which is also the text alternative to the 3D view.

| Measurement | Basis shown | Example (Akash Mk-1) |
|---|---|---|
| Length | the cited fact's claim id or source id; otherwise "verified variant specification (variant id)"; otherwise "class-typical size: length not published" | `5.87 m · clm_akash_011` |
| Body diameter | the cited fact's claim id or source id; otherwise "estimated … diameter not published" | `350 mm · src_ddp_akash` |
| Fin span, tip to tip (new) | always **estimated**: the surface proportion read from the photograph named in the airframe's `surfaces` basis, times the cited (or estimated) diameter; "not a published figure" | `≈ 1106 mm · estimated` (photograph `src_wm_akash_aero2011`) |

**Fin span is never shown as cited.** None of the 39 rounds has a published fin span in the data: the airframe records give each surface's span as a proportion read from a photograph.

The tool shows the largest tip-to-tip span across opposed surfaces (sets with an even count), computed as 2 × (body radius at the surface + exposed span). In 3D it is drawn as a dashed line at that surface's mid-chord station.

The logic is a pure module (`apps/web/src/domain/exhibit-measure.ts`), so the 3D labels, the 2D labels and the list cannot disagree.

## Evidence

`reports/exhibit-measure-s11/`:

- `akash-3d-dimensions-1440.png`: 3D, with the length, diameter and fin-span labels;
- `akash-measurements-2d-1440.png` and `akash-measurements-2d-375.png`: the 2D profile with the list, on desktop and phone.

## Verification

- **Unit:** `tests/unit/s11-exhibit-measure.test.ts`. It checks four things:
  - the Akash ids and values;
  - the fin-span geometry;
  - for every catalogued round, no measurement is cited without a `clm_` or `src_` id and fin span is never cited;
  - a round with no published length is class-typical.
- **End-to-end:** `tests/e2e/s11-exhibit-measure.spec.ts`, on desktop and phone.
- **Full suite:** see the PR.

## Still illustrative

- **Fin span:** an estimate from photographs for every round.
- **Shapes:** every airframe stays procedural, read from photographs; not a scan or CAD drawing.
- **Class-typical sizes:** rounds with no published length or diameter (for example Trishul) still use them, and the list says so.
