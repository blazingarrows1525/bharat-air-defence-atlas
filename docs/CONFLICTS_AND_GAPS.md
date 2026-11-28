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
