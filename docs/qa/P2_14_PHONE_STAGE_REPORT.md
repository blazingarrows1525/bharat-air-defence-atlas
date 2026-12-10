# P2-14 report: the phone stage

- **Date:** 10 December 2026
- **Branch:** `feat/p2-14-phone-stage`

## What was wrong

On a phone-sized canvas (mobile-chrome, opening shot of Akash, Barak-8, QRSAM, S-400 and VSHORADS):

- **The readout panel covered the top third of the stage.** The panel holds seven readouts. On a phone they sat two across in four rows over the full width, so the launchers were pushed into the bottom of the frame:
  - Akash's missiles were cut off at the panel's edge.
  - Barak-8's mast was hidden.
  - VSHORADS' "Launch point" label was drawn behind the panel.
- **Labels could be placed under the panel.** The label placer kept clear of the missile, the launch cloud and other labels, but did not know about the HTML panel over the canvas.

## What changed

- Below the `sm` breakpoint the panel shows only Time, Phase, Altitude and Speed: two rows instead of four, with tighter padding.
- Ground distance, Dynamic pressure and Lens are still updated, and show from `sm` up.
- The panel's rectangle is now a label blocker. It is measured with a ResizeObserver when the canvas or the panel changes size, never inside the frame loop, so there is no per-frame layout read.

## Result

Evidence: `reports/p2-14/phone-stage-before-top-after-bottom.jpg`. On every stage the launcher and its load are now fully in view:

- Akash's three missiles are whole.
- Barak-8's mast and the launch point are visible.
- VSHORADS' label sits clear below the panel.

The P2-6 cinematography test now accepts the lens readout as hidden on a phone. It still requires the readout to be updating, and to be visible from 640 px up.

## Checks

| Check | Result |
|---|---|
| Unit tests | 348 of 348 passed |
| Browser suite | 193 of 193 passed |
