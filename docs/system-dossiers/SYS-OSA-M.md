# System Dossier: `4K33 Osa-M / SA-N-4 Gecko` (`sys_osa_m`)

- **Slug:** `/systems/osa-m`
- **Scope:** `india_focus` (Soviet Union (USSR))
- **Verification Status:** `verified_published`
- **Programme Status:** `legacy_retired`
- **Role Taxonomy:** `naval_point_sam` / `sr_point_sam`
- **Lead Services:** `svc_navy`
- **Last Reviewed:** 2026-11-29 (Source-Verification Editor (Batch 09))

---

## 1. Historical & Programme Summary

Soviet-origin naval point-defence SAM derived from the 9K33 Osa, deployed aboard Indian Navy Project 1234E Durg-class corvettes (1976–2004) and early Type 16 Godavari-class frigates (from 1983) before Barak-1 VLS mid-life replacements.

### Key Verified Highlights
- Introduced aboard Leningrad-built Durg (Nanuchka II) corvettes (INS Vijaydurg Dec 1976, INS Sindhudurg, INS Hosdurg) of the 21st Missile Vessel Squadron — described as the harbinger of India's naval SAM era.
- Initially fitted on all three indigenous Type 16 Godavari-class frigates (INS Godavari 1983, INS Ganga 1985, INS Gomati 1988) prior to Barak-1 mid-life VLS retrofits (~2002–2003).
- Uses a retractable ZIF-122 twin-rail below-deck launcher paired with MPZ-310 / Pop Group fire-control radar.

### Explicit Evidence Gaps & Negative Boundaries
- Exact 9M33M round length (mm) and launch mass (kg) in Indian naval inventory remain Not publicly verified.
- Bharat Rakshak (SAR homing, 15 km, 20 rounds) vs WeaponSystems.net (RF command guidance, 10 km, 40 Soviet hull rounds) discrepancy is preserved in CNF-OSAM-01.
- Per-hull Indian Navy internal ship-refit circulars across individual Type 16 mid-life upgrades remain outside public archives.

## 2. Isolated Variant Configurations

| Variant ID | Name | Guidance Type | Launcher | Status |
|---|---|---|---|---|
| `var_osam_durg` | 4K33 Osa-M (Project 1234E Durg-Class Fitment) | Pop Group Fire Control (RF CLOS vs SAR conflict CNF-OSAM-01) | ZIF-122 Retractable Twin-Rail Launcher (20 missiles onboard) | `legacy_retired` |
| `var_osam_godavari` | 4K33 Osa-M (Type 16 Godavari-Class Original Fitment) | MPZ-310 Pop Group Fire Control (Replaced by Barak-1 MLU) | ZIF-122 Retractable Silo -> Replaced by Barak-1 VLS (2002–2003) | `legacy_retired` |

## 3. Approved Claim Anchors (5)

- **`clm_osam_001`** (`reported`, 1976-12-25): Three Leningrad-built Project 1234E Durg (Nanuchka II) corvettes (INS Vijaydurg K71, 25 Dec 1976 – 30 Sep 2002; INS Sindhudurg K72, 29 May 1977 – 24 Sep 2004; INS Hosdurg K73, 15 Jan 1978 – 05 Jun 1999) introduced Osa-M (SA-N-4) as the harbinger of the SAM era in the Indian Navy.
- **`clm_osam_002`** (`claimed_disputed`, date undisclosed): Indian Navy Durg-class and early Godavari-class ship fitments are documented in Bharat Rakshak with one Osa-M (SA-N-4) twin launcher carrying 20 missiles onboard, Pop Group fire-control radar, 15 km (8 nm) range, Mach 2.5 speed, 3,048 m ceiling, and 50 kg warhead stated (divergent from WeaponSystems.net closures in CNF-OSAM-01).
- **`clm_osam_003`** (`corroborated`, 1983-12-10): Type 16 Godavari-class frigates INS Godavari (F20, 10 Dec 1983), INS Ganga (F22, 30 Dec 1985), and INS Gomati (F21, 16 Apr 1988) carried a single Osa-M (SA-N-4) launcher with MPZ-310 Pop Group fire control prior to Barak-1 VLS refits sighted on INS Gomati by Dec 2002.
- **`clm_osam_004`** (`claimed_disputed`, 1971-01-01): Soviet GRAU 4K33 (M-4 Osa-M / SA-N-4 Gecko) adapts the 9K33 Osa with ~70% missile/guidance commonality onto a ZIF-122 retractable below-deck twin-rail launcher (6.85 t empty, >12 t loaded) employing radio-frequency command guidance (10 km max range, >3.5 km ceiling).
- **`clm_osam_005`** (`officially_documented`, 2022-05-28): Lead frigate INS Godavari (F20) decommissioned 23 Dec 2015 after 32 years, and third frigate INS Gomati (F21) decommissioned 28 May 2022 after 34 years, retiring the Type 16 class that originally operated Osa-M prior to Barak-1 upgrades.

## 4. Documented Source Conflicts

- **`CNF-OSAM-01`** (`open`): 4K33 Osa-M Guidance Mode & Range Envelope (SAR/15 km/20 Rounds vs RF CLOS/10 km/40 Magazine) — Both assertions are preserved openly without averaging or coercing: Indian Durg/Godavari registers list 20-missile shipboard fitments while WeaponSystems.net reflects baseline RF CLOS 9M33M data and Soviet hull magazines. Exact Indian round physical dimensions remain Not publicly verified.
