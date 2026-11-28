# System Dossier: Akash Weapon System (`sys_akash`)

- **Owner:** Indian Defence-History Research Lead & Fact-Check Editor
- **Version:** 1.0.0
- **Status:** Approved & Published (Release 1 Vertical Slice Anchor)
- **Last Updated:** 2026-11-28
- **Dependencies:** [SOURCE_REGISTER.csv](../SOURCE_REGISTER.csv), [CLAIM_REGISTER.csv](../CLAIM_REGISTER.csv), [TIMELINE_EVENTS.csv](../TIMELINE_EVENTS.csv), [CONFLICTS_AND_GAPS.md](../CONFLICTS_AND_GAPS.md)

---

## 1. Plain-Language Summary

The **Akash** is India's first indigenously designed, developed, and produced surface-to-air missile (SAM) air-defence weapon system (`src_pib_123140`, `src_pib_104204`). Initiated in 1983 under the Integrated Guided Missile Development Programme (IGMDP) (`src_pib_124003`), the baseline system entered Indian Air Force (IAF) and Indian Army Air Defence service in 2014–2015 to protect vulnerable points and areas against aircraft, helicopters, and unmanned aerial vehicles (`src_ddp_akash`, `src_bdl_akash`, `src_pib_121193`, `src_pib_123140`). Over more than a decade of evolution, DRDO, Bharat Dynamics Limited (BDL), Bharat Electronics Limited (BEL), and Indian industry partners developed distinct variants: command-guided **Akash Mk-1**, terminal-seeker **Akash-1S**, high-altitude **Akash Prime**, and the canisterized **Akash-NG** (New Generation) (`src_pib_1572701`, `src_pib_2145517`, `src_pib_1692258`, `src_pib_2207971`).

## 2. Naming, Aliases, and Variant Lineage

- **Primary System Name:** Akash Weapon System (`AWS`) / Akash Surface-to-Air Missile System (`src_ddp_akash`, `src_bdl_akash`)
- **Verified Variants (kept distinct; specs never merged):**
  1. `var_akash_mk1` — **Akash (Baseline / Mk-1):** Command-guided (`CLOS` / command guidance) SAM on mobile platforms (`src_ddp_akash`, `src_bdl_akash`, `src_pib_121193`).
  2. `var_akash_1s` — **Akash-1S (`Akash-Mk-1S`):** Upgrade combining command guidance with an indigenous active terminal Radio Frequency (`RF`) seeker; successfully flight-tested on 25 and 27 May 2019 (`src_pib_1572701`).
  3. `var_akash_prime` — **Akash Prime:** Army-oriented upgraded variant customized for high-altitude operations above `4,500 m` with an indigenous RF seeker; validated in First-of-Production-Model firing trials in Ladakh on 16 July 2025 (`src_pib_2145517`).
  4. `var_akash_ng` — **Akash-NG (New Generation):** Next-generation IAF-oriented SAM featuring a canisterized launcher, reduced ground footprint, solid rocket motor, Multi-Function Radar (`MFR`), and indigenous RF seeker; maiden test 25 January 2021 (`src_pib_1692258`), User Evaluation Trials completed December 2025 (`src_pib_2207971`).

## 3. Classification and Role

- **Editorial Taxonomy:** `sr_point_sam` / `mr_area_sam` (official DDPMoD/BDL product sheets classify baseline Akash as a *"Short Range Surface to Air Missile System"* with `4.5 km to 25 km` range, while PIB `PRID=2207971` and secondary coverage describe later generations as medium-range; see `CNF-AKASH-05`).
- **Engagement Modes:** Group mode and autonomous mode; multi-target, multi-directional engagement with Electronic Counter-Counter Measures (`ECCM`) (`src_ddp_akash`, `src_pib_123140`).

## 4. Operator / Service and Platform Context

- **Indian Air Force (`svc_iaf`):** Lead production integrator **BEL** for IAF orders; orders placed for `02 squadrons` (Dec 2008, `₹4,969 crore` cumulative IAF production order figure cited in July 2015 Lok Sabha reply alongside `06 squadrons` ordered in 2010) (`src_pib_124003`, `src_pib_123140`). First two squadrons commissioned Oct 2014 and Mar 2015 per CAG (`src_cag_24_2017`); formal IAF induction ceremony at AFS Gwalior on **10 July 2015** (`src_pib_123140`). `Akash-NG` UET completed with IAF reps by Dec 2025 (`src_pib_2207971`).
- **Indian Army (`svc_army`):** Lead integrator **BDL** (`MBDL`) for Army version on high-mobility vehicles designed to integrate with secure air-defence C2 networks (`src_pib_104204`, `src_pib_121193`). Production orders worth `₹14,180 crore` recorded by July 2015 (`src_pib_124003`); formal induction ceremony into the Corps of Army Air Defence at Manekshaw Centre, Delhi on **5 May 2015** (`src_pib_121193`). `Akash Prime` validated for high-altitude Army Air Defence (`src_pib_2145517`).
- **Foreign Export (`reported`):** Union Cabinet approved export of an export-configured Akash version on **30 December 2020** (`src_pib_1684667`). Secondary press reported shipment of the first battery to **Armenia** in November 2024 (`src_nie_armenia_2024`, `src_aft_armenia_2024`; contract value disputed due to press conversion discrepancy — see `CNF-AKASH-03`).

## 5. Development, Procurement, and Upgrade Chronology

| Date | Precision | Milestone Type | Verified Event | Source(s) |
|---|---|---|---|---|
| `1983` | `year` | `development` | Akash development initiated under IGMDP; total development expenditure reported as `₹604 crore` by July 2015. | `src_pib_124003` |
| `2007-12` | `month` | `user_trial` | IAF/Service user trials for baseline Akash completed in December 2007. | `src_pib_124003` |
| `2008-12` | `month` | `contract` | IAF placed initial production order for `02 squadrons` (CCS approval Dec 2008). | `src_pib_124003`, `src_cag_24_2017` |
| `2010-11` / `2010-12` | `month` | `contract` | Follow-on order for `06 squadrons` (Nov 2010 CCS approval, Dec 2010 MoD–BEL contract; `₹3,619.25 crore` excl. taxes per CAG Para 2.1). | `src_pib_124003`, `src_cag_24_2017`, `src_scroll_845376` |
| `2014-02-21` / `2014-02-24` | `day` | `user_trial` | Army First Production Model firing trials at ITR Chandipur against approaching and receding targets. | `src_pib_104204` |
| `2014-04` to `2014-11` | `month` | `audit_finding` | Out of 80 missiles received by Nov 2014, 20 were test-fired; 6 (`30%`) failed (velocity shortfall, Servo Control Unit/connector faults, 2 booster nozzle failures). | `src_cag_24_2017`, `src_scroll_845376` |
| `2014-10` / `2015-03` | `month` | `induction` | First two IAF squadrons (2008 order) commissioned in Oct 2014 (`'A'` Command) and Mar 2015 (`'B'` Command). | `src_cag_24_2017` |
| `2015-05-05` | `day` | `induction` | Formal induction ceremony of Army Akash Weapon System into Corps of Army Air Defence at Manekshaw Centre, New Delhi. | `src_pib_121193` |
| `2015-07-10` | `day` | `induction` | Formal induction ceremony of Akash into IAF at Air Force Station Gwalior (`Akash Pioneers`). | `src_pib_123140` |
| `2017-07` | `month` | `audit_finding` | CAG Report No. 24 of 2017 tabled in Parliament documenting 0/6 `'S'` Sector sites commissioned by March 2017 and moisture ingress in 71 missiles. | `src_cag_24_2017`, `src_scroll_845376` |
| `2019-05-25` & `2019-05-27` | `day` | `user_trial` | `Akash-Mk-1S` successfully test-fired from ITR Chandipur validating indigenous active terminal seeker. | `src_pib_1572701` |
| `2020-12-30` | `day` | `export` | Union Cabinet approves export of Akash (distinct export version) and creates high-level export committee. | `src_pib_1684667` |
| `2021-01-25` | `day` | `first_flight` | Maiden launch of canisterized `Akash-NG` from ITR Chandipur. | `src_pib_1692258` |
| `2024-01-12` | `day` | `user_trial` | `Akash-NG` flight-test against very-low-altitude high-speed unmanned target validating RF seeker, MFR, launcher, and C3. | `src_pib_1995445` |
| `2024-11` | `month` | `export` | Secondary press reports shipment of first export Akash battery to Armenia (`reported`). | `src_nie_armenia_2024`, `src_aft_armenia_2024` |
| `2025-07-16` | `day` | `user_trial` | `Akash Prime` First-of-Production-Model trials destroy two high-speed unmanned targets above `4,500 m` in Ladakh. | `src_pib_2145517` |
| `2025-12-23` | `day` | `user_trial` | DRDO announces completion of `Akash-NG` User Evaluation Trials (UET) with IAF, paving the way for induction. | `src_pib_2207971` |

## 6. Publicly Verifiable Capabilities (Baseline `var_akash_mk1` Only)

| Parameter | Verified Value | Unit | Variant | Source & Locator |
|---|---|---|---|---|
| Operational Range | `4.5 to 25` | `km` | `var_akash_mk1` | `src_ddp_akash` (Specs table), `src_bdl_akash` (Product specs), `src_pib_121193` (Para 3) |
| Operational Altitude | `100 m up to 20 km` | `m / km` | `var_akash_mk1` | `src_ddp_akash` (Specs table), `src_bdl_akash` (Product specs), `src_pib_121193` (Para 3) |
| Missile Length | `5870` | `mm` | `var_akash_mk1` | `src_bdl_akash` (Product specs) |
| Missile Weight | `710` | `kg` | `var_akash_mk1` | `src_bdl_akash` (Product specs) |
| Guidance System | `Command Guidance` | — | `var_akash_mk1` | `src_ddp_akash`, `src_bdl_akash`, `src_pib_121193` |
| Target Classes | `Helicopters, Fighter aircrafts, UAVs` | — | `var_akash_mk1` | `src_ddp_akash`, `src_bdl_akash`, `src_pib_121193` |
| Indigenous Content | `> 96%` (programme-level official statement) | `%` | `var_akash_mk1` | `src_pib_121193` (`96%`), `src_pib_1684667` (`over 96 percent`) |
| `Akash-1S` / `Akash Prime` / `Akash-NG` exact range, weight & warhead | `Not publicly verified` in retrieved primary GoI sources | — | `var_akash_1s`, `var_akash_prime`, `var_akash_ng` | Explicitly held null until verified primary spec sheet retrieved |

## 7. Indigenous R&D and Industrial Ecosystem

- **Design Lead:** DRDO (`DRDL` nodal lab + `13` other DRDO labs) (`src_pib_123140`).
- **Lead Production Agencies:** **BDL** (Army variant lead integrator & missile manufacturer) (`src_pib_104204`, `src_pib_121193`) and **BEL** (IAF variant integrator, radars, C4I) (`src_pib_123140`, `src_cag_24_2017`).
- **Named Industrial & Academic Ecosystem:** `ECIL`, `HAL`, `TATA Power SED`, `L&T` (`src_pib_121193`), alongside `19` PSUs, `5` Ordnance Factories, `3` National Laboratories, `6` academic institutions, and `> 265` private industries generating business exceeding `₹20,000 crore` as of July 2015 (`src_pib_123140`).

## 8. What Is Known vs. What Is Not Publicly Established

- **Verified Known:** IGMDP origins (`1983`), dev cost (`₹604 cr`), 2008/2010 IAF & Army orders, Oct 2014–Jul 2015 commissioning/induction timeline, baseline `var_akash_mk1` envelope (`4.5–25 km`, `100 m–20 km`, `5870 mm`, `710 kg`), CAG Report No. 24 of 2017 quality & civil-works audit findings (`30%` test failure in Apr–Nov 2014 batch, `71` missiles with moisture ingress), `Akash-1S` (`2019`), Cabinet export approval (`2020`), `Akash Prime` Ladakh trials (`2025`), and `Akash-NG` UET completion (`2025`).
- **Not Publicly Established:** Exact missile inventory counts, unit/battery deployment locations, post-2017 `'S'` Sector infrastructure remediation completion dates, exact numerical specifications of `Akash Prime` and `Akash-NG` in Tier 1 documents, and official audited export contract financial value for Armenia (`CNF-AKASH-03`).
- **Operational Note:** PIB `PRID=2145517` (`17 Jul 2025`) notes *"exceptional performance of India's indigenously developed air defence systems during Operation Sindoor"*, without attributing specific unit kill counts or engagement figures to Akash. Per project rules, no unverified engagement or kill figures are asserted.
