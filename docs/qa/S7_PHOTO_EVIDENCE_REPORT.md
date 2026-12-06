# Slice S7 report: more photographic evidence

- **Date:** 7 December 2026
- **Branch:** `feat/s7-photo-evidence` (from `main` `a6e2782`)
- **Closes:** R-11, except for Trishul and Project Kusha, where no further photographs exist under an open licence (see "Still open")

## Outcome

`docs/research/PHOTO_EVIDENCE_REGISTER.csv` lists all 25 systems with their count of approved, rights-cleared photographs and a status. Target: at least 3 photographs per system, or an explicit "none located" entry.

| Status | Systems |
|---|---|
| Meets three (3 to 7 photographs) | 23 |
| Below three, none further located | 1 (Project Kusha, 1 photograph) |
| None located | 1 (Trishul, 0 photographs) |

Before this slice, six systems were below three: Trishul 0, Kusha 1, M-1 Volna 2, VSHORADS 2, S-400 2 and Strela-10 2. Seven new photographs bring four of them to three or more.

## Photographs added (each licence read from the Commons file page on 7 December 2026)

| Media record | System | Shows | Licence |
|---|---|---|---|
| `med_vshorads_maiden_2022_photo` | VSHORADS | The maiden launch from a tripod launcher, 27 Sep 2022 | GODL-India (Ministry of Defence) |
| `med_vshorads_exhibit_2025` | VSHORADS | The launch tube, sight and tripod on display, National Science Day, Hyderabad, 28 Feb 2025 | GODL-India (Government of India) |
| `med_m1volna_sevastopol_side` | M-1 Volna | The missile at the Black Sea Fleet Museum, Sevastopol, side view | CC BY-SA 3.0 (Sas1975kr) |
| `med_m1volna_strogiy_usn_1986` | M-1 Volna | The twin-arm launcher on the Kashin-class destroyer Strogiy, 15 Jul 1986 | Public domain (U.S. Navy, DVIC DN-SN-86-11463) |
| `med_s400_51p6_army2022` | S-400 | The 51P6 launcher on an MZKT-7930 chassis with canisters raised, Army-2022 | CC BY-SA 4.0 (Mike1979 Russia) |
| `med_strela10_spb_museum` | Strela-10 | A 9A35 combat vehicle, Artillery Museum, Saint Petersburg | Public domain (Alf van Beem) |
| `med_strela10_serbia_2011` | Strela-10 | A Serbian Army 9K35 after exercise Ušće 2011 | CC BY-SA 4.0 (Srđan Popović) |

Every record has a source record, attribution, a caption, what it shows and what it does not prove. Photographs of foreign vehicles say so: none of them shows Indian service equipment, Indian sites or performance. Images are linked from Wikimedia Commons, not rehosted.

## Checked and not added

- **Kusha:** the Commons file "Kusha M1.jpg" is the same picture as the PIB photograph already held.
- **VSHORADS:** a February 2026 Commons upload is the same picture as the PIB 2026 photograph already held.
- **S-400:** a Moscow 2012 rehearsal photograph is too distant to show the system; a Darłowo photograph has an unclear licence.
- **Trishul:** Commons searches for the missile return only the ship INS Trishul. PIB and DRDO galleries hold no openly licensed photograph of the round or its launcher (as S2 found for the airframe).

## Data changes

- `sources.jsonl` +7 and `media.jsonl` +7 (approved, rights fields complete); new rows in `docs/SOURCE_REGISTER.csv` and `docs/MEDIA_REGISTER.csv`.
- No frozen release was changed. The latest frozen release (v1.5.0) already reported its `sources`, `media` and `coverage` downloads as changed after S6, so the integration test needed no update.

## Verification

- **Data:** the seed validator passes (245 sources, 112 media).
- **Unit tests:** Vitest 257/257. The new `tests/unit/s7-photo-evidence.test.ts` checks four things:
  - every system's register count matches the data;
  - systems below three are marked "none located";
  - the seven records are cited and licensed;
  - no photograph URL repeats.
- **End-to-end:** Playwright 114 passed, 20 skipped by design, 0 failed.
- **Static checks:** lint, typecheck and production build are clean.
- **In the browser:** on `/systems/vshorads` (local dev server), the gallery reads "Show all 4 archival photographs (+1 more)", and the maiden-launch photograph loads from Commons once the gallery is opened.
- **Thumbnails:** every new thumbnail returned HTTP 200 from upload.wikimedia.org. Some repeated checks got 429 or 503 because Wikimedia rate-limits fast requests and generates thumbnails on demand.

## Still open

- **Trishul** (0) and **Project Kusha** (1) cannot reach three photographs until the Ministry of Defence or DRDO releases more photographs under GODL-India, or a publisher gives permission.
- A new data release (v1.6.0) should be frozen to cover the sources and media added in S6 and S7.
