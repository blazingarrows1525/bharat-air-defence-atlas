# Slice S8 report: hover, press and focus states

- **Date:** 7 December 2026
- **Branch:** `feat/s8-interaction-states` (from `main` `c2fff7f`)
- **Closes:** R-10

## Outcome

| Element | Where | Before | After |
|---|---|---|---|
| System cards | `/catalogue` | No hover feedback | Edge darkens to `--t-line-strong`, 3 px hard offset shadow, lifts 1 px (120 ms) |
| Media cards | `/media`, dossier clip lists | No hover feedback | Same as system cards |
| Gallery tiles | Dossier photo galleries | No hover feedback | Hovering the tile lights its image frame the same way |
| Timeline rows | `/timeline` | No hover feedback | Row background shifts to `--t-surface-3` (120 ms) |
| Swimlane cards | `/procurement` | No hover feedback | Same as system cards |

- **Press:** pressing a link or button inside a card or tile drops its shadow and settles it 1 px.
- **Focus:** keyboard focus inside any of these marks the edge in the focus colour (`--t-focus`), as well as the existing 2 px outline on the control.
- **Phones:** hover rules apply only under `(hover: hover)`, so a tap on a phone leaves no stuck state.
- **Reduced motion:** with `prefers-reduced-motion` (or the site's reduced-motion switch), transitions drop to 0.01 ms. No ambient or decorative motion was added.

The rules are plain CSS in `globals.css`, outside Tailwind's cascade layers, so they win over the `border-line` and background utilities on the same element. The classes are `atlas-hover-card`, `atlas-hover-tile` / `atlas-tile-frame` and `atlas-hover-row`. No dependency was added.

## Evidence

`reports/interaction-s8/`:

- catalogue card idle, hover and keyboard focus at 1440 px;
- catalogue card at 375 px;
- timeline row hover at 1440 px.

The element screenshots crop the 3 px offset shadow; the test measures it.

## Verification

- **New test:** `tests/e2e/s8-interaction-states.spec.ts`, run on desktop and phone. It checks five things:
  - every card type carries its class;
  - the transition is 150 ms or less;
  - hover adds the shadow and a -1 px lift;
  - pressing a link inside settles the card 1 px;
  - focus colours the edge, and reduced motion makes the change instant.
- **Full suite:** Playwright 122 passed, 22 skipped by design, 0 failed. Lint and typecheck are clean.

## Still illustrative

Nothing in this slice: these are interface states, not content.
