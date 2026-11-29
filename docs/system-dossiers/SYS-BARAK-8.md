# System Dossier: `Barak-8 (LR-SAM & MR-SAM)` (`sys_barak_8`)

- **Slug:** `/systems/barak-8`
- **Scope:** `india_focus` (India / Israel)
- **Verification Status:** `verified_published`
- **Programme Status:** `co_developed`
- **Role Taxonomy:** `naval_area_sam` / `mr_area_sam`
- **Lead Services:** `svc_navy`, `svc_iaf`, `svc_army`
- **Last Reviewed:** 2026-11-28 (Source-Verification Editor (Batch 05 / Slice 4))

---

## 1. Historical & Programme Summary

Jointly developed by DRDO (India) and Israel Aerospace Industries (IAI); explicitly partitioned in Lok Sabha PRID=1481713 (03 Feb 2017) into ship-launched LR-SAM naval air defence and land-launched MR-SAM (70 km intercept range, >100 km detection).

### Key Verified Highlights
- Rajya Sabha relid=35689 (27 Feb 2008) confirms joint LR-SAM co-development between DRDO and M/s IAI, Israel.
- Lok Sabha PRID=1481713 (03 Feb 2017) establishes MR-SAM (>100 km target detection, up to 70 km destruction range) vs naval ship-launched LR-SAM.
- Distinguished strictly from earlier Barak-1 naval point-defence system (CNF-BARAK8-01).

### Explicit Evidence Gaps & Negative Boundaries
- Exact shipborne LR-SAM upper km bound, missile length/weight, and Indian Armed Forces batch production totals remain outside inspected Tier 1 PIB releases (Not publicly verified).

## 2. Isolated Variant Configurations

| Variant ID | Name | Guidance Type | Launcher | Status |
|---|---|---|---|---|
| `var_barak8_lrsam` | LR-SAM (Shipborne Barak-8 Naval Variant) | Co-Developed DRDO / IAI Shipborne Active Seeker | Shipborne Naval Vertical Launch System (VLS) | `co_developed` |
| `var_barak8_mrsam` | MR-SAM (Land-Launched Barak-8 Variant) | Co-Developed DRDO / IAI Active Seeker with >100 km Early Detection | Mobile Vertical Canisterised Land Launcher | `co_developed` |

## 3. Approved Claim Anchors (3)

- **`clm_barak8_001`** (`officially_documented`, 2017-02-03): LR-SAM (ship-launched naval) and MR-SAM (land-launched) comprise the Barak-8 missile family jointly developed by DRDO (India) and M/s Israel Aerospace Industries (IAI), evolved from the earlier Barak family.
- **`clm_barak8_002`** (`officially_documented`, 2017-02-03): Lok Sabha reply PRID=1481713 specifies land-launched MR-SAM detects incoming hostile aircraft from well over 100 km and destroys them up to 70 km range.
- **`clm_barak8_003`** (`officially_documented`, 2017-02-03): Ship-launched LR-SAM intercepts subsonic and supersonic missiles, fighter aircraft, maritime patrolling aircraft, helicopters, and sea-skimming missiles (exact numeric upper range undisclosed in PRID=1481713).

## 4. Documented Source Conflicts

- **`CNF-BARAK8-01`** (`partially_resolved`): Barak-8 Umbrella vs Shipborne LR-SAM, Land MR-SAM & Legacy Barak-1 Separation — Original Barak-1 stays isolated (`sys_barak_1`, later verified via Nov 2026 contract PRID=2338016 in Batch 06), shipborne LR-SAM (`var_barak8_lrsam`) keeps numeric upper range null pending Tier-1 confirmation, and land MR-SAM (`var_barak8_mrsam`) carries the verified 70 km Parliamentary range figure.
