# Long phone pages report (follow-up to S9)

- **Date:** 7 December 2026
- **Branch:** `feat/long-phone-pages` (from `main` `579d36b`)
- **Why:** a fresh route audit (37 routes × 3 viewports, local production build) found no errors: every route returns 200 with one h1, and there is no horizontal overflow, broken image, unnamed button or console error. It did find five non-dossier pages longer than the 12,000 px budget S9 set for dossiers on a 375 px phone.

## Outcome (height at 375 px)

| Route | Before | After | Change on phones (below 1024 px) |
|---|---|---|---|
| `/conflicts` | 18,584 | 6,660 | first 4 conflicts, then "Show all N conflicts"; each card has its conflict id as an anchor |
| `/media` | 16,169 | 7,260 | first 3 videos and 3 photographs (desktop keeps 9 of each); the same "Show all" buttons |
| `/` (home) | 15,477 | 11,485 | the exhibit viewer folds behind "Open the exhibit"; first 2 era exhibits; first 2 film-room clips |
| `/datasets` | 15,423 | 5,896 | first 3 releases (each anchored by its release id) and first 4 release comparisons |
| `/industry` | 13,377 | 5,327 | first 6 relationships |

- **Desktop is unchanged.** The extra items are hidden by CSS below the `lg` breakpoint, using the same `PhoneFirstSet` and `PhoneFold` components as NP-13 and S9.
- **Nothing is removed from the page:** every item stays in the HTML.

**Still over 12,000 px:** `/methodology` at 12,803. It is continuous prose that a reader reads in order, so it is left as it is.

The full before and after audits are in `reports/long-phone-pages/`.

## Verification

- **New test:** `tests/e2e/long-phone-pages.spec.ts`, on desktop and phone. It checks four things:
  - each of the five pages is at most 12,000 px at 375 px;
  - the first sets and their "Show all" buttons work on phones;
  - desktop shows everything with no buttons;
  - the home exhibit opens from its card.
- **Full suite:** see the PR.
