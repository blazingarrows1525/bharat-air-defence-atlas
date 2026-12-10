# P2-9 report: evidence expansion and data release v1.7.0

- **Date:** 10 December 2026 (release frozen 2026-12-09 UTC)
- **Branch:** `feat/p2-9-evidence`
- **Plan target:** registers updated; the validator passes; a new frozen data release (v1.7.0) once data changes.

## What was searched

Wikimedia Commons (API, file namespace and categories) was searched on 2026-12-10 for the gaps in plan A2.

| Gap | Search | Result |
|---|---|---|
| Trishul photograph | "Trishul missile", "Trishul surface-to-air", Category:Trishul (missile) | Only the frigate INS Trishul, plus `TRISHUL SAM.svg`: a CC0 drawing by a Commons user with no stated basis. A drawing is not evidence, so it was not used. Trishul stays at no photograph and a class-typical shape. |
| Kusha photographs | "Project Kusha", "LRSAM Kusha", Category:Project Kusha | `Kusha M1.jpg` (GODL-India, PIB photo 213659) is the same photograph the archive already holds from the PIB release (compared side by side); the rest are amateur concept drawings. Kusha stays at one photograph. |
| Launch recordings with sound | Video searches for DRDO, Akash, MRSAM, Barak, VL-SRSAM, Shtil, Osa-M, SPYDER and comparator systems | Only files already in the archive (Akash SAM, QRSAM test, VSHORADS, IADWS 2025, 9M317M). No new openly licensed launch audio; 6 of 25 systems keep a natural recording. |
| More photographs | MRSAM, QRSAM, VSHORADS, VL-SRSAM | Three new GODL-India Ministry of Defence photographs not yet held (below). The VSHORADS February 2026 upload duplicates the PIB photograph already held. |

## What was added

| Record | System | What it shows | Licence |
|---|---|---|---|
| `med_mrsam_army_apr2025_launch` | Barak-8 (Army MRSAM) | An Army MRSAM launching vertically from a wheeled canister launcher, 4 April 2025 | GODL-India (PIB photo 181295) |
| `med_mrsam_army_apr2025_climb` | Barak-8 (Army MRSAM) | The MRSAM in powered vertical climb | GODL-India (PIB photo 181296) |
| `med_qrsam_iadws_aug2025_photo` | QRSAM | A QRSAM just after an inclined launch, IADWS maiden flight-tests, 23 August 2025 | GODL-India (PIB photo 189471) |

- Each record has a matching tier-1 source and states what it does not establish (range, interception performance, deployment).
- Each photograph was viewed before its caption was written.
- Photo register: Barak-8 now has 7 photographs and QRSAM 4. The Trishul and Kusha notes record the recheck.

**Launcher records.** All 25 systems now have one: 14 land-launcher chassis (`launchers.json`, v1.6.0) and 11 platform records (`platforms.json`, P2-3).

## Data release v1.7.0 (`rel_2026_12_v15_p29`)

- Collects P2-3's `platforms.json` (schema 1.14.0) and P2-9's 3 sources and 3 media records.
- Frozen with `pnpm release:freeze`: 36 files.
- v1.6.0 keeps its published digests and now reports media, sources and coverage as changed.
- Earlier releases are unchanged.
- The release-pinned tests (integration, `/datasets` pages, route audit) point at v1.7.0.

## Checks

| Check | Result |
|---|---|
| Seed validator | passes: 248 sources, 115 media, 15 releases (6 frozen) |
| Unit and integration tests | 348 of 348 passed |
| Browser suite | 193 of 193 passed |

Register repair on the way: the defect register had two NP-15 rows (the original and its P2-4 fix) and two NP-16 IDs (P2-7 reused one); the original NP-15 row is merged into its fixed entry and the P2-7 smoke-size defect is renumbered NP-21. The P2-03 row had an unquoted comma that shifted its columns.
