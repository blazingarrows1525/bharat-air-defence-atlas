# Research Methodology and Evidence Protocol (`RESEARCH_METHODOLOGY.md`)

- **Owner:** Source-Verification and Fact-Check Editor
- **Version:** 1.0.0
- **Status:** Accepted Baseline (Phase 1)
- **Last Updated:** 2026-11-28
- **Dependencies:** [PROJECT_CHARTER.md](./PROJECT_CHARTER.md), [SCOPE_AND_TAXONOMY.md](./SCOPE_AND_TAXONOMY.md)

---

## 1. Atomic Claims Architecture

Every published factual statement in the platform corresponds to a structured atomic claim in `CLAIM_REGISTER` with:
- Stable `claim_id` (`clm_...`), `subject_id`, `variant_id`, `service_id`, `predicate`, `object_value`, `value_type`
- Optional `event_date` and `date_precision` (`day`, `month`, `year`, `decade`, `approximate`, `unknown`)
- Linked `evidence_ids` referencing canonical `source_id` records with exact `locator` (e.g., `Paragraph 2, Page 1` or `Para 2.1.1, PDF p. 22 / Printed p. 12`) and concise supporting excerpt
- Explicit `evidence_status`, `confidence_rationale`, `review_status` (`draft`, `fact_checked`, `approved`, `superseded`, `rejected`), reviewer, and `contradiction_ids`

## 2. Six-Tier Evidence Hierarchy

1. **Tier 1 — Primary Official Evidence:** GoI PIB releases (`pib.gov.in`), MoD/DDPMoD (`ddpmod.gov.in`, `mod.gov.in`), Parliamentary replies (Lok Sabha / Rajya Sabha), CAG Audit Reports (`cag.gov.in`), DRDO official publications (`drdo.gov.in`).
2. **Tier 2 — Primary Industrial Evidence:** BDL (`bdl-india.in`), BEL (`bel-india.in`), HAL, OEM annual reports, SEBI disclosures, audited product sheets.
3. **Tier 3 — High-Quality Secondary Evidence:** Established defence journalism with named reporters and specialist outlets (e.g., *The Hindu*, *Indian Express*, *New Indian Express*, *Jane's*, *Airforce Technology*), subject to cross-check for numeric typos or wire syndication.
4. **Tier 4 — Academic & Archival Sources:** Peer-reviewed papers, vetted institutional histories (`iafhistory.in` / Service Museum records), official books.
5. **Tier 5 — Specialist Reference Databases:** SIPRI Arms Transfers Database, IISS *The Military Balance*, CSIS *Missile Threat* (methodology-checked).
6. **Tier 6 — Community / Enthusiast / OSINT Leads:** Treated strictly as discovery leads. Never accepted as sole support for any published claim.

## 3. Evidence Status Labels (Publicly Surfaced in UI)

| Label | Definition |
|---|---|
| `officially_documented` | Explicitly stated in an identified Tier 1 official record (noting that official summaries may still contain nuances or redactions). |
| `corroborated` | Supported by multiple independent credible sources, ideally anchored by a Tier 1/2 primary source. |
| `reported` | Supported by a credible Tier 3–5 secondary source without direct Tier 1 primary confirmation available in the corpus. |
| `claimed_disputed` | Claimed by a party or outlet, but challenged, contradicted, or lacking independent confirmation. |
| `inferred` | Explicit analytical synthesis derived from cited facts; always badged as `Analysis`, never presented as a raw event. |
| `unknown` | Public evidence insufficient (`Not publicly verified` rendered in UI; never substituted with `0`). |
| `superseded` | Replaced by verified newer/corrected evidence while preserving the full audit trail. |

## 4. Conflict & Uncertainty Protocol

1. Preserve each conflicting source's verbatim statement and date.
2. Separate distinct milestone types (`contract` vs `first_delivery` vs `formal_induction` vs `IOC/FOC`) before treating dates as contradictory.
3. De-duplicate wire syndication so repeated articles never count as independent corroboration.
4. Record explicit conflicts in `CONFLICTS_AND_GAPS.md` and link `contradiction_ids` inside the claim layer so the UI surfaces both sides transparently.

## 5. Hard Prohibitions

- Never convert `unknown` / blank fields into `0`.
- Never infer combat kills/intercepts from launches, unverified wreckage photos, or press rhetoric.
- Never publish live unit deployments, coordinates, radar blind spots, or tactical employment guidance.
