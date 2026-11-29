# Conflicts, Discrepancies, and Public Evidence Gaps (`CONFLICTS_AND_GAPS.md`)

- **Owner:** Source-Verification and Fact-Check Editor
- **Version:** 1.0.0
- **Status:** Living Register (Phase 2)
- **Last Updated:** 2026-11-28
- **Dependencies:** [RESEARCH_METHODOLOGY.md](./RESEARCH_METHODOLOGY.md), [SYS-AKASH.md](./system-dossiers/SYS-AKASH.md)

---

## 1. Documented Source Conflicts and Discrepancies

### Conflict `CNF-AKASH-01`: Indian Air Force Induction Year (`2014` vs `10 July 2015`)
- **What sources state:**
  - **PIB `PRID=1684667` (30 Dec 2020, Union Cabinet Export Approval):** States *"The missile was inducted in 2014 in IAF and in 2015 in Indian Army."*
  - **PIB `relid=123140` (10 Jul 2015, AFS Gwalior Ceremony):** Records *"History was created at Air Force Station Gwalior on 10 Jul 15 when Hon'ble Raksha Mantri Shri Manohar Parrikar formally handed over to the Indian Air Force (IAF) the indigenously designed, developed and produced Akash Air Defence missile system."*
  - **CAG Report No. 24 of 2017 (Para 2.1, printed p. 11):** Notes that the first two CCS-approved squadrons (Dec 2008 approval) were *"commissioned in October 2014 ('A' Command) and March 2015 ('B' Command) respectively."*
- **Editorial resolution (transparent, not averaged):**
  - Preserve all three primary citations separately: initial IAF squadron commissioning began in **October 2014** (explaining the `2014` retrospective phrasing in the Dec 2020 Cabinet release), whereas the **formal IAF induction handover ceremony** occurred at AFS Gwalior on **10 July 2015**.

### Conflict `CNF-AKASH-02`: CAG Report No. 24 of 2017 Redacted Nomenclature vs Press Identification
- **What sources state:**
  - **CAG Report No. 24 of 2017 (Para 2.1, PDF pp. 21–27):** Uses the anonymized label `"Strategic missile system"` in `'S' sector` for a December 2010 BEL contract of **6 squadrons** (`₹3,619.25 crore` excl. taxes) following a December 2008 CCS approval of **2 squadrons** — never printing the word `"Akash"` in the public redacted PDF.
  - **Lok Sabha Reply PIB `relid=124003` (31 Jul 2015):** Explicitly records *"Order was placed by IAF for 02 Squadrons [of Akash] in December 2008 and 06 Squadrons in 2010."*
  - **Secondary Press (`Scroll.in`, `2017-07-29`, `845376`):** Reports explicitly that the CAG report's findings apply to the Akash missile system.
- **Editorial resolution:**
  - Cite CAG Report No. 24 of 2017 directly for the exact audit figures (30% failure rate in 20 missiles fired Apr–Nov 2014; 0 of 6 'S' sector sites commissioned by March 2017; 71 missiles with moisture ingress), while labelling the link to `Akash` as `corroborated` via matching 2008/2010 squadron counts (`relid=124003`) and secondary press reporting rather than claiming the CAG PDF prints `"Akash"` verbatim.

### Conflict `CNF-AKASH-03`: Armenia Akash Export Contract Value & Secondary Typo
- **What sources state:**
  - **New Indian Express (`2024-11-12`):** Reports shipment of the first Akash battery to Armenia.
  - **Airforce Technology (`2024-11`):** Reports BEL shipped the first Akash battery to Armenia under a deal for `15 Akash missile systems`, but prints `"approximately Rs600bn ($7.11bn)"` — an order-of-magnitude conversion/typing discrepancy relative to widely reported `~₹6,000 crore (~$720 million)` figures in Indian defence press.
  - **Primary GoI PIB releases retrieved to date (`PRID=1684667`):** Confirm Cabinet export approval on **30 December 2020** and note the export variant differs from the Indian Armed Forces configuration, but do not publish a country-by-country contract value for Armenia in the inspected PIB record set.
- **Editorial resolution:**
  - Classify the Cabinet export authorization (`2020-12-30`) as `officially_documented`.
  - Classify the Armenia battery shipment (`2024-11`) as `reported`.
  - Classify the Armenia contract sum (`₹6,000 crore` / `$720 million` vs `Rs600bn / $7.11bn` typo) as `claimed_disputed` / excluded from authoritative numeric display pending a Tier 1/2 audited BDL/BEL/MoD disclosure.

### Conflict `CNF-AKASH-04`: `SAMAR` Acronym Expansion (`with` vs `for`)
- **What sources state:**
  - **PIB `PRID=1925529` (19 May 2023):** Prints *"Surface to Air Missile with Assured Retaliation (SAMAR)"*.
  - **Multiple secondary press articles:** Print *"Surface to Air Missile for Assured Retaliation (SAMAR)"*.
- **Editorial resolution:** Retain the verbatim official PIB expansion as primary and list the `"for"` variant as an alias when `BATCH-04` audits SAMAR.

### Conflict `CNF-AKASH-05`: Role Classification (`Short Range` vs `Medium Range`)
- **What sources state:**
  - **DDPMoD & BDL product sheets & PIB `relid=121193`:** Describe baseline Akash (`4.5 km to 25 km` range) as a *"Short Range Surface to Air Missile System"*.
  - **PIB `PRID=2207971` / secondary references:** Frequently describe Akash-NG or the wider Akash family as *"medium-range"*.
- **Editorial resolution:** Do not enforce a single label across variants; display the exact cited variant range (`4.5–25 km` for baseline Akash) alongside the editorial band and quote each primary source's exact descriptor.

---

## 2. Explicit Public Evidence Gaps (Must Render `Not publicly verified`)

For the verified **Akash** anchor record (`sys_akash`), the following fields remain **unverified in retrieved primary official sources** as of `2026-11-28`:
1. Exact verified maximum engagement range, minimum/maximum altitude, length, mass, and warhead weight of **Akash-1S**, **Akash Prime**, and **Akash-NG** (primary PIB releases verify seekers, canisters, and trial envelopes qualitatively, without numerical spec sheets).
2. Exact missile speed / warhead mass in BDL/DDPMoD HTML product pages inspected (`Mach 1.8–2.5` and `60 kg` appeared in search snippets and secondary summaries, not yet extracted from a verified BDL PDF table directly; therefore left `Not publicly verified` in strict fields until BDL brochure PDF verification).
3. Exact unit quantities of total missiles delivered or current active battery deployments per sector (operational security boundary + non-disclosed totals).
4. Post-2017 remediation completion dates for each of the 6 'S' Sector sites audited in CAG Report No. 24 of 2017.

## 6. S-75 Dvina / SA-2 `1965-09-08` Self-Destruct Misattribution & `1992` Phased Disbandment (`CNF-S75-01`)

- **Field:** 1965 combat kill claim & Indian Air Force phase-out timeline
- **Claimed discrepancy:** Contemporary press reports on `8 Sep 1965` claimed an SA-2 shot down a PAF C-130 west of Delhi, whereas photographic wreckage analysis showed fragments of a self-destructed SA-2 missile (`iafhistory.in`). Additionally, casual summaries frequently flatten SA-2 retirement into a single "all retired in 1992" line, whereas `iafhistory.in` specifies `24 and 31 wings were disbanded in 1992, the rest remain` beyond that milestone.
- **Resolution protocol:** Preserved the `1965-09-08` firing claim strictly with `claimed_disputed` status rather than crediting a C-130 shootdown, and recorded `1992` explicitly as partial wing disbandment (`legacy_retired` status overall pending Tier 1 final retirement circular).

## 7. S-125 Pechora ADTL Digitisation Contract Rounding & Variant Separation (`CNF-PECHORA-01`)

- **Field:** `25 Sep 2020` MoD upgrade contract monetary figure & variant specifications
- **Claimed discrepancy:** *Economic Times* (`2020-10-01`) reports `Rs 591 crore`, *Times of India* (`2026-01-29`) prints `Rs 591.3 crore`, and *Raksha-Anirveda* (`2020-10-02`) cites `Rs 591.34 crore` for the Alpha Design Technologies Ltd (ADTL) contract covering `16` Pechora missile and radar systems (`PRID=1685437` confirms contract signature in `Sep 20` without publishing the rupee total).
- **Resolution protocol:** All three figures clearly reflect rounding precision around ~INR 591.34 crore; preserved transparently in `CNF-PECHORA-01`. Baseline Soviet `5V24`/`5V27` physical parameters are isolated on `var_s125_neva_m` while `var_s125_digitised` keeps undisclosed upgraded kinematic metrics `null` (`Not publicly verified`).

## 8. Sea Cat Imperial Conversion Print Anomaly (`CNF-SEACAT-01`)

- **Field:** Sea Cat overall missile length in secondary naval reference
- **Claimed discrepancy:** `NavWeaps` prints `48.3 x 378.5 in (19 x 149 cm)`, reversing/misconverting the metric dimensions (`149 cm` equals `58.7 in`, whereas `378.5 in` is an arithmetical error equal to `149 * 2.54`). Similarly, span prints `165 in (65 cm)`.
- **Resolution protocol:** Rejected the erroneous inch strings via cross-check (`149 cm` * 2.54 error), storing only the verified metric dimension (`1,490 mm`) on `var_seacat_gws22` while flagging `CNF-SEACAT-01`.

## 9. Rajput-Class Aft M-1 Volna Removal During Refits (`CNF-VOLNA-01`)

- **Field:** Per-hull M-1 Volna launcher count on Indian Navy *Rajput*-class destroyers
- **Claimed discrepancy:** Project 61ME *Rajput*-class destroyers originally mounted `2x M-1 Volna` (`48` missiles across fore and aft mounts), whereas the later vessels (`INS Rana` / `INS Ranvijay` refit lineage) had the aft M-1 Volna launcher replaced by an octuple BrahMos VLS cell and `Barak-1` point-defence SAMs (`24` remaining Volna rounds).
- **Resolution protocol:** Documented the initial 2-launcher 48-missile baseline separately from later half-life VLS modernization fits rather than asserting uniform armament across all 5 hulls in all decades.

## 10. Trishul Secondary Diameter Print Typo (`CNF-TRISHUL-01`)

- **Field:** Missile body diameter in secondary syndication coverage
- **Claimed discrepancy:** Business Standard / PTI (`2006-07-23`) prints `"about three metres in length and 200 cm in diameter"` (geometrically inconsistent `2.0 m` diameter on a `3.0 m` missile; probable unit typo for `200 mm`).
- **Resolution protocol:** Omitted missile diameter (`Not publicly verified`) rather than reproducing a mathematically corrupted unit string.

## 11. 9K33 Osa-AK vs Osa-AKM / 9M33M3 Specification Table Divergence (`CNF-OSA-01`)

- **Field:** Missile mass, length, warhead weight, and maximum range across Osa variants
- **Claimed discrepancy:** AusAirPower comparative tables assign `1.5-10 km` range and `128 kg / 15 kg` missile/warhead weight across both Osa-AK and Osa-AKM, whereas GlobalSecurity prints separate `9M33M3` figures (`15 km` max range, `3,158 mm` length, `170 kg` weight, `16 kg` warhead) and Missilery lists `206 mm` body diameter.
- **Resolution protocol:** Held divergent values separate across `var_osa_ak` and `var_osa_akm` without averaging or silently upgrading Osa-AK limits.

## 12. Akash vs 2K12 Kub / SA-6 Unverified Lineage Comparison (`CNF-LINEAGE-01`)

- **Field:** External claims alleging technical derivation of `Akash` from Soviet `2K12 Kub` (`SA-6`)
- **Claimed discrepancy:** Third-party commentary frequently compares Akash's integrated rocket-ramjet configuration to the Soviet `2K12 Kub`, whereas Tier-1 GoI/DRDO records (`relid=124003`, `relid=35689`) establish indigenous IGMDP origin without any documented Kub ToT or engineering derivation claim.
- **Resolution protocol:** Recorded explicitly as a `claimed_disputed` / `fact_checked` (`not approved`) edge filtered out of default verified lineage views unless toggled cleanly via `"Include disputed / under-review edges"`.

## 13. 4K33 Osa-M / SA-N-4 Guidance & Envelope Divergence (`CNF-OSAM-01`)

- **Field:** Guidance mode, range envelope, and onboard magazine capacity across naval `4K33 Osa-M`
- **Claimed discrepancy:** *Bharat Rakshak* Indian Navy ship class registers (*Durg* and *Godavari* classes) cite `SAR homing`, `15 km (8 nm)`, `Mach 2.5`, `3,048 m` ceiling, `50 kg` warhead, and `20` onboard missiles, whereas *WeaponSystems.net* (`464-M-4 Osa-M`) documents `RF command guidance` (*Pop Group* CLOS), `10 km` max range, `>3.5 km` ceiling, and `40`-missile Soviet hull magazines.
- **Resolution protocol:** Preserved both datasets openly without coercion (`status: "open"`) across `clm_osam_002` and `clm_osam_004`; exact Indian `9M33M` round dimensions and mass stay `Not publicly verified`.
