# Slice S1 report: service finishes from cited photographs

- **Date:** 6 December 2026
- **Branch:** `feat/s1-finish-evidence` (stacked on the uncommitted `feat/mobile-dossiers` work)
- **Closes:** R-01 in part (see "Still open")

## What changed

| Part | Change |
|---|---|
| Data | `data/seed/service_finishes.json`: 4 finishes, each read by eye from approved photographs of the same system in Indian service |
| Domain | `apps/web/src/domain/service-finish.ts`: finish types, launcher colour palette, `applyMissileFinish`, `finishFitsPlatform`, `describeFinish` |
| Loader | `apps/web/src/infrastructure/seed/service-finish-catalogue.ts` joins each finish to its photographs; the dossier payload gains `finishes` |
| Validator | `scripts/validate_seed_and_export.mjs` rejects a finish without an approved photograph of the same system, missile paint without the rounds seen, a missile of another system, non-canonical colours, or a missing "seen / not shown / read_at" |
| Simulator | A "Finish" control (the service, or "Neutral museum finish") when a cited finish fits the launcher. Land vehicles take a solid colour or a seeded disruptive pattern; the launcher frame, canisters and ship hull take the photographed colours; the missile takes the photographed paint only for the rounds seen. The scenery note names and links the photograph, its licence, and what it does not show |

## The finishes

| Finish | Photograph(s) | Launcher | Missile |
|---|---|---|---|
| Akash, Indian Army | Republic Day 2017 (MoD, GODL-India) | Disruptive field green, earth brown, near-black; bright green frame | Akash Mk-1: white body, olive nose |
| Tigercat (land Sea Cat), Indian Army | Republic Day 2022 (GoI, GODL-India) | Solid olive drab | Sea Cat: white, red nose (red stripe not modelled) |
| Shtil-1, Indian Navy | INS Satpura 2017 (CC BY-SA 4.0); INS Tabar (GODL-India) | Light naval grey | Not visible |
| Barak-8, Indian Navy | INS Kochi 2019; Kolkata-class firing (GODL-India) | Light naval grey | Too far to read |

Six more candidate photographs were checked and rejected; the reasons are in `docs/research/FINISH_EVIDENCE_REGISTER.csv`.

## Rules enforced

- No photograph, no finish. Every other system keeps the neutral museum finish and says so.
- A finish paints only the platform it was photographed on: the Army Tigercat finish never paints the naval Sea Cat ship launch (`finishFitsPlatform`).
- Missile paint applies only to the round seen (Akash-NG is not offered the 2017 Mk-1 finish).
- Disruptive blotch shapes are procedural and labelled representative; only the colours and the presence of the pattern come from the photograph.

## Verification

- Seed validator: 4 finishes validated.
- Vitest 209/209 (6 new in `tests/unit/service-finish.test.ts`).
- Playwright 100 passed, 20 skipped by design, 0 failed (3 new tests × 2 viewports in `tests/e2e/s1-service-finish.spec.ts`).
- Visual check in the browser: the Akash Army launcher renders in the disruptive scheme with a bright green frame and white rounds; the Barak-8 ship takes the naval grey.

## Still open

- No IAF finish: no approved photograph shows a system in IAF service clearly. Sourcing continues under S7.
- 16 of 20 systems have no cited service finish; their launchers stay neutral.
- **New defect R-13:** with the "coastal range" scenery the naval Barak-8 launch places the ship on the sand; the daylight lighting also washes ship greys out. Both belong to scenery slice S4.
- The 3D exhibit (`System3DScene`) still shows each round's own cited paint; finish selection there is left for S3 with the per-system launchers.
