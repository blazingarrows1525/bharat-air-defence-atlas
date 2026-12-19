# System Candidates Discovery Register (`SYSTEM_CANDIDATES.md`)

- **Owner:** Research Scout / Domain Lead
- **Version:** 1.0.0
- **Status:** Living Discovery Register (Phase 2)
- **Last Updated:** 2026-11-29
- **Dependencies:** [SCOPE_AND_TAXONOMY.md](./SCOPE_AND_TAXONOMY.md), [EXCLUSIONS.md](./EXCLUSIONS.md), [RESEARCH_PLAN.md](./RESEARCH_PLAN.md)

---

> **Governance Notice:** Only systems marked `verified_published` have completed full atomic-claim auditing and dual verification. All remaining items are explicitly held as `unverified_candidate` (with verified initial primary-source leads noted where already fetched) until their respective research batches conclude. No guessed specifications are seeded for unverified candidates.

## Candidate Register (22 Surface-to-Air Candidate Families + 1 Integrated Architecture Trial)

| Candidate ID | Name / Known Aliases | Proposed Taxonomy | Preliminary Lead Services | Acquisition / Programme Hypothesis (To Verify) | Initial Verified Lead(s) Observed (2026-11-28) | Register Status |
|---|---|---|---|---|---|---|
| `sys_akash` | **Akash** (`Akash Mk-1`, `Akash-1S`, `Akash Prime`, `Akash-NG`) | `mr_area_sam` / `sr_point_sam` (official sources vary between short-range and medium-range) | IAF, Indian Army | Indigenous (`IGMDP`), inducted IAF & Army; exported | PIB `104204`, `121193`, `123140`, `124003`, `1572701`, `1684667`, `1692258`, `1995445`, `2145517`, `2207971`; DDPMoD; BDL; CAG 24/2017 | **`verified_published`** (Release 1 Anchor) |
| `sys_s75_dvina` | S-75 Dvina / SA-2 Guideline | `lr_area_sam` / `mr_area_sam` | IAF | Imported (1960s), retired (1965 & 1971 wars; Wings 24 & 31 disbanded 1992) | `iafhistory.in` (Tier 4) / AusAirPower | **`verified_published`** (Release 2) |
| `sys_s125_pechora` | S-125 Neva / Pechora / SA-3 Goa & Digitised Pechora | `sr_point_sam` / `mr_area_sam` | IAF | Imported (1970s), domestically refurbished & digitised (ADTL 2020-2025) | MoD PIB `1513066`, `1685437` / TOI / ET / AusAirPower | **`verified_published`** (Release 2) |
| `sys_2k12_kub` | 2K12 Kub / Kvadrat / SA-6 Gainful | `mr_area_sam` (tracked mobile) | Indian Army | Imported, legacy / phasing out | *The Indian Express* (21 Jun 2012), *SP's Land Forces* (`279`), *Army Technology* (20 Jun 2012) | **`verified_published`** (Batch 08 / Slice 8) |
| `sys_9k33_osa` | 9K33 Osa / Osa-AK / Osa-AKM / SA-8 Gecko | `sr_mobile_qrsam` | Indian Army, IAF | `imported_upgraded`, refurbished at BDL Hyderabad (2017); Suryalanka 2018 & Op SINDOOR 2025 | PIB `relid=53377`, `PRID=1513066`, `1555285`, `2128746`; Carnegie Oct 2025; AusAirPower | **`verified_published`** (Batch 03 / Slice 2) |
| `sys_9k35_strela10` | 9K35 Strela-10 / SA-13 Gopher | `vehicle_vshorad` | Indian Army | Imported, tracked short-range | *Indian Military Review* (1988-89 intro) & *Times of India* Konark Corps Pokhran drill (19 Feb 2026, `CNF-STRELA10-01`) | **`verified_published`** (Batch 08 / Slice 8) |
| `sys_igla_family` | Strela-2 / Strela-3 / Igla-1M / Igla-M / Igla-S (`SA-7`, `SA-14`, `SA-16`, `SA-18`, `SA-24`) | `manpads` | Indian Army, IAF, Indian Navy | Imported tri-service MANPADS + ARHMD Make-II PSO & reported Igla-S tranches | PIB `relid=92361`, `138170`, `145547`, `151778`, `PRID=1555285`, `1677819`, `1700423`; The Hindu `2024-05-15` | **`verified_published`** (Batch 07 / Slice 7) |
| `sys_2k22_tunguska` | 2K22 Tunguska | `gun_missile_hybrid` | Indian Army | MoD ₹445 cr Rosoboronexport contract (27 Mar 2026) | MoD PIB `PRID=2246008` (27 Mar 2026) | **`verified_published`** (Batch 06 / Slice 6) |
| `sys_sea_cat` | Sea Cat (Seacat / GWS-22) | `naval_point_sam` | Indian Navy | UK-licensed Short Brothers naval SAM on MDL *Nilgiri*-class frigates (1972-2013) | Raksha-Anirveda memoir / NavWeaps / MoD PIB (`2150864`, `2196229`, `2247142`, `2342700`) | **`verified_published`** (Release 2) |
| `sys_m1_volna` | M-1 Volna / SA-N-1 Goa | `naval_area_sam` | Indian Navy | Soviet navalised S-125 SAM aboard Project 61ME *Rajput*-class destroyers (1980+) | MoD PIB `1720758`, `1571660` / WeaponSystems.net | **`verified_published`** (Release 2) |
| `sys_osa_m` | Osa-M / SA-N-4 Gecko (`4K33`) | `naval_point_sam` | Indian Navy | Imported shipborne SAM on Project 1234E *Durg* corvettes & early Type 16 *Godavari* frigates (prior to Barak-1 MLU) | Bharat Rakshak Durg/Godavari specs, WeaponSystems `464-M-4 Osa-M`, PIB `PRID=1829097`, NIE/PTI `2015-12-21` (`CNF-OSAM-01`) | **`verified_published`** (Batch 09 / v1.1.0) |
| `sys_shtil` | Shtil / Shtil-1 / Vertical Launch - Shtil | `naval_area_sam` | Indian Navy | MoD ₹2,182 cr Rosoboronexport VL-Shtil contract (03 Mar 2026) | MoD PIB `PRID=2234987` (03 Mar 2026) | **`verified_published`** (Batch 06 / Slice 6) |
| `sys_barak_1` | Barak-1 | `naval_point_sam` | Indian Navy | VLS point defence; ₹1,976.40 cr IAI upgrade contract (18 Nov 2026) | MoD PIB `PRID=2152742` (Aug 2025 AoN) & `PRID=2338016` (18 Nov 2026); `src_ws_rajput_class` | **`verified_published`** (Batch 06 / Slice 6) |
| `sys_trishul` | Trishul (IGMDP) | `sr_point_sam` / `naval_point_sam` (planned) | Tri-service (proposed; TD closed 2008) | Indigenous `cancelled_closed` / Technology Demonstrator (Dec 2008) | PIB `relid=28044`, `35689`, `45524`; PTI/BS `2006`; GlobalSecurity | **`verified_published`** (Batch 03 / Slice 2) |
| `sys_spyder` | SPYDER / SAKSHAM LLQRM | `sr_mobile_qrsam` | IAF | Imported from Rafael Israel; IACCS upgrade AoN | PIB `relid=45524` (11 Dec 2008 contract), `PRID=1555285`, `PRID=2152742` (05 Aug 2025 AoN) | **`verified_published`** (Batch 04 / Slice 4) |
| `sys_barak_8` | Barak-8 (`LRSAM` naval / `MRSAM` land) | `naval_area_sam` & `mr_area_sam` | Indian Navy, IAF, Indian Army | `co_developed` (DRDO + IAI) | PIB `relid=35689`, `PRID=1481713` (03 Feb 2017 Lok Sabha reply separating LRSAM vs 70 km MRSAM) | **`verified_published`** (Batch 05 / Slice 4) |
| `sys_s400` | S-400 Triumf | `lr_area_sam` | IAF | `imported_inducted` (Oct 2018 contract; CAMC AoN Aug 2025) | PIB `PRID=1777612` (03 Dec 2021), `PRID=2152742` (05 Aug 2025) | **`verified_published`** (Batch 05 / Slice 4) |
| `sys_qrsam` | QRSAM (Quick Reaction SAM) | `sr_mobile_qrsam` | Indian Army | `under_development_trial` / induction readiness | PIB `PRID=1597212` (23 Dec 2019), `PRID=2160257` (24 Aug 2025 IADWS) | **`verified_published`** (Batch 04 / Slice 4) |
| `sys_vshorads` | VSHORADS (DRDO 4th-gen MANPADS) | `manpads` | Tri-service (trialled) | `under_development_trial` | PIB `PRID=2233776` (27 Feb 2026 Chandipur flight-trials), `PRID=2160257` | **`verified_published`** (Batch 04 / Slice 4) |
| `sys_samar` | SAMAR (`SAMAR-1` / later variants) | `air_to_air_adapted` | IAF (7 BRD / Maintenance Command) | Surface-launched adaptation by IAF 7 BRD | PIB `PRID=1925529` (19 May 2023), `PRID=2001820` (02 Feb 2024 Vayushakti) | **`verified_published`** (Batch 04 / Slice 4) |
| `sys_vlsrsam` | VL-SRSAM (Vertically-Launched Short-Range SAM) | `naval_point_sam` | Indian Navy | `under_development_trial` (DRDO + Indian Navy) | PIB `1700039`, `1836721`, `2054307`, `2054488`, `2115509` + MoD `@DefenceMinIndia` | **`verified_published`** (Slice 1) |
| `sys_kusha` | Project Kusha (`Kusha` LR-SAM) | `lr_area_sam` | IAF | `under_development_trial` (maiden flight test July 2026) | PIB `PRID=2288526` (23 Jul 2026 APJ Abdul Kalam Island maiden flight-test) | **`verified_published`** (Batch 05 / Slice 4) |
| `ctx_iadws` | Integrated Air Defence Weapon System (`IADWS`) | Contextual multi-layered integration architecture | Tri-service / DRDO | Demonstrated QRSAM + VSHORADS + DEW centralized C2 | PIB `PRID=2160257` (24 Aug 2025) — documented explicitly in `/technology` & Glossary as C2 integration architecture (`gls_iadws`), not single missile | `architecture_context` |

### Global Comparative Benchmarks (`atlas_scope: "global_comparator"` — Strictly Isolated Outside India `N / 22` Denominator)

| Comparator ID | System & Origin | Primary Taxonomy | Status | Verified Benchmark Sources | Register Status |
|---|---|---|---|---|---|
| `sys_patriot_cmp` | `MIM-104 Patriot` (United States) | `lr_area_sam` | Global Comparator (NOT in India service) | CSIS Missile Threat (`2023-08-23`), U.S. CRS `IF13264.3` | **`verified_published`** (`global_comparator`, Batch 08B) |
| `sys_sampt_aster_cmp` | `SAMP/T & Aster 30` (France / Italy — Eurosam) | `mr_area_sam` / `lr_area_sam` | Global Comparator (NOT in India service) | CSIS Missile Threat (`2021-07-15`), MBDA Official Brochure PDF | **`verified_published`** (`global_comparator`, Batch 08B) |
| `sys_hq9_cmp` | `HQ-9 / Hong Qi-9` (China) | `lr_area_sam` | Global Comparator (NOT in India service) | CSIS AMTI (`2016-02-18`), CSIS Missile Threat (`2018-05-04`) | **`verified_published`** (`global_comparator`, Batch 08B) |
| `sys_indian_bmd` | Indian BMD interceptors (`PDV` / `AAD` / `AD-1`) | `bmd_interceptor` | DRDO (trials) | `under_development_trial` (Phase-I PDV/AAD tests 2017-2018; Phase-II AD-1 maiden flight 02 Nov 2022) | PIB `relid=158392`, `relid=158774`, `PRID=1541431`, `PRID=1873179` | **`verified_published`** (P4 / v1.8.0) |
