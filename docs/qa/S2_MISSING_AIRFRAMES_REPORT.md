# Slice S2 report: the four rounds without an airframe

- **Date:** 6 December 2026
- **Branch:** `feat/s2-missing-airframes` (from `main` `45082cf`)
- **Closes:** R-03 (by stating the reason; no shape could be researched)

## Outcome

No openly licensed photograph or cited source shows the exterior of any of the four rounds, so **no airframe was invented**. Each is now recorded in `data/seed/airframes.json` under `not_published` with the reason, what was searched and the date. The exhibit and simulator show that reason wherever the class-typical stand-in shape is drawn.

| Round | What was checked | Why no airframe |
|---|---|---|
| Trishul | Archive media (none); Commons "Trishul missile" | The only Commons file is a user-drawn diagram (`TRISHUL SAM.svg`), not evidence |
| 40N6 (S-400) | Archive media (launcher, radar, clips); Commons "40N6" | Photos show sealed canisters only; the 48N6E3 on display is another missile |
| HQ-9 | Archive photos `med_hq9_missiles_2017`, `med_hq9_parade_pd`, `med_hq9_beijing2015`; Commons "HQ-9 missile", "FD-2000", "Hongqi-9" (incl. China Aviation Museum 2011) | Every photo shows sealed canisters on the launcher vehicle |
| HQ-9B | Archive photo `med_hq9b_2025`; Commons "HQ-9B" (2019 parade, 2025 display) | Every photo shows sealed canisters |

## Changes

- `data/seed/airframes.json`: `not_published` block (4 records).
- Validator: every missile type must have an airframe or a stated reason, never both; 35 researched + 4 not published = 39.
- Loader and `MissileTypeView.airframe_unpublished`; exhibit note: "Its shape is class-typical, not this round's: <reason> (checked <date>)"; simulator note: "The flying shape is class-typical, not the <round>'s: <reason>".
- Tests: `tests/unit/airframe-coverage.test.ts`, `tests/e2e/s2-unpublished-airframes.spec.ts`; the F11 class-typical test now checks the HQ-9 reason.

## Verification

Seed validator passes (35 researched, 4 not published). Vitest 211/211. Playwright: full run 101 passed, 20 skipped, 1 failed (the F11 test expecting the old wording), then fixed and re-run: F11 spec 4 passed, 4 skipped by viewport design. Typecheck and lint clean.

## Found along the way

- **R-14:** two archive photographs are titled as missiles but show launchers with sealed canisters: `med_hq9_missiles_2017` ("HQ-9 Missiles on Display") and `med_hq9b_2025` ("HQ-9B Missile on Display"). Their titles and "what this shows" text should say "launcher with canisters". Not changed here because media records feed published releases; correct them in a new data release.
