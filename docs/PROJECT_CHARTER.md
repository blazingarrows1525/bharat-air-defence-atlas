# Project Charter (`PROJECT_CHARTER.md`)

- **Owner:** Product Director / Project Manager
- **Version:** 1.0.0
- **Status:** Accepted Baseline (Phase 1)
- **Last Updated:** 2026-11-28
- **Dependencies:** [REPO_AUDIT.md](../REPO_AUDIT.md), [SCOPE_AND_TAXONOMY.md](./SCOPE_AND_TAXONOMY.md), [RESEARCH_METHODOLOGY.md](./RESEARCH_METHODOLOGY.md)

---

## 1. Identity and Public Disclaimer

- **Working Name:** **Bharat Air Defence Atlas** *(Placeholder working title. Alternatives evaluated: `Indian Air-Defence Archive`, `Vayu-Kavach Historical Atlas`, `SAM Heritage India`. Any final name must avoid implying Ministry of Defence, DRDO, Indian Armed Forces, or DPSU ownership or endorsement.)*
- **Research Baseline Cut-Off:** **28 November 2026**
- **Mandate:** An independent, public-history, and source-audited educational research platform documenting the six-to-seven-decade evolution of India's surface-to-air missile (SAM) programmes and broader air-defence architecture.
- **Explicit Non-Impersonation Rule:** This project is not affiliated with, endorsed by, or speaking on behalf of the Government of India, Ministry of Defence (MoD), Defence Research and Development Organisation (DRDO), Indian Army, Indian Air Force (IAF), Indian Navy, BDL, or BEL.

## 2. Target Audience and Reading Modes

1. **General Readers:** Plain-language historical summaries, coarse non-sensitive context, accessible glossary popovers, and curated visual/3D explainers with 2D fallbacks.
2. **Students & Educators:** Chronological progression across eras (1960s imported umbrella -> IGMDP indigenous R&D -> joint/networked modernization -> modern layered systems), downloadable open-data snapshots, and conceptual diagrams.
3. **Researchers, Journalists & Policy Analysts:** Atomic claims linked to exact canonical sources and page/paragraph locators, explicit conflict registers, variant/service separation, and versioned BibTeX/RIS/CSV/JSON exports.
4. **Aerospace & Industrial Analysts:** Verified development, manufacturing, ToT, subsystem, and export relationships across DRDO labs, DPSUs, private tier suppliers, and foreign OEMs.

## 3. Measurable Release Criteria (Baseline Targets)

| Metric ID | Metric Definition | Release 1 (MVP) Target | Public Beta (Release 3) Target | Measurement Method |
|---|---|---|---|---|
| `M1` | Published factual claims with >= 1 resolvable source & locator | `100%` (hard CI gate) | `100%` (hard CI gate) | Automated schema + referential integrity check |
| `M2` | High-impact claims (induction, contract, export, combat, cancellation) corroborated by primary or >=2 independent credible sources | `100%` | `100%` | Automated claim audit script |
| `M3` | Unresolved source conflicts explicitly flagged rather than averaged/hidden | `100%` of detected conflicts | `100%` | Conflict register cross-check |
| `M4` | Candidate register coverage tracked transparently against documented scope | Scope register 100% inventoried; verified subset clearly labelled | Priority inducted/historical core completed | Candidate status report |
| `M5` | RAG citation precision & abstention quality (Release 3) | Baseline adapter evaluated on 12+ test cases (`100%` abstention on unsupported) | `>=95%` citation precision, `0%` fabricated citations, `100%` refusal on operational/prohibited queries | Automated `AI_EVALUATION` benchmark |
| `M6` | Accessibility compliance | `0` critical/serious `axe-core` violations; full keyboard & reduced-motion support | Same + screen-reader & mobile audit | Playwright + `@axe-core/playwright` |
| `M7` | Security & safety boundary | `0` public admin/write leaks; `0` sensitive deployment coordinates | Same + upload quarantine & prompt-injection red-team pass | Automated security & schema checks |
| `M8` | Critical user journeys passing automated E2E tests | 100% of implemented Release 1 slice journeys | 100% of Section 17.3 journeys (1–12) | Playwright E2E suite |

## 4. Non-Negotiable Governance Principles

1. **No knowingly unsupported factual assertion:** Missing data renders as `Not publicly verified` or omitted, never as `0` or estimated guesses.
2. **Variant & service isolation:** Army, Air Force, and Navy configurations and distinct variants (`Akash` vs `Akash-1S` vs `Akash Prime` vs `Akash-NG`) are never silently collapsed.
3. **Fail-closed AI & editorial publication:** Draft and uploaded material remain quarantined until human verification; AI assistants abstain when retrieved corpus passages do not establish the answer.
4. **Operational security boundary:** No live battery locations, precise coordinates, radar coverage arcs, engagement vulnerabilities, or tactical employment guidance.
