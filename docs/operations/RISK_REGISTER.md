# Living Risk Register (`RISK_REGISTER.md`)

- **Owner:** Product Director / Project Manager
- **Version:** 1.0.0
- **Status:** Active Monitoring (Step 6 Complete)
- **Last Updated:** 2026-11-28
- **Dependencies:** [PROJECT_CHARTER.md](../PROJECT_CHARTER.md), [THREAT_MODEL.md](../security/THREAT_MODEL.md)

---

| Risk ID | Risk Description (Section 20 Coverage) | Prob. | Impact | Owner | Mitigation & Trigger | Residual Risk |
|---|---|---|---|---|---|---|
| `RSK-01` | Incomplete or inconsistent public historical records | High | High | Research Lead | Mandatory `Not publicly verified` states; `CONFLICTS_AND_GAPS.md`; zero forced filling. | Low |
| `RSK-02` | Confusion among missile, launcher, radar, variant, and service | High | High | Data Architect | Normalized `System` / `Variant` / `Subsystem` / `Service` schema; separate variant tabs in UI. | Low |
| `RSK-03` | Unsupported inventory or performance figures | Medium | High | Fact-Check Editor | Automated check blocking approved claims lacking source + locator; null-vs-zero enforcement. | Low |
| `RSK-04` | Conflicting dates and duplicated syndicated reporting | High | Medium | Fact-Check Editor | `syndication_group` clustering; separate milestone event types; conflict drawer UI. | Low-Med |
| `RSK-05` | Operational claims amplified beyond source evidence | Medium | High | Domain Lead | Strict distinction between `deployment`, `firing`, `intercept`, `confirmed destruction`; no scoreboard UI. | Low |
| `RSK-06` | Copyright/licensing problems for photos, documents, models | Medium | High | Legal / Editor | Outbound URLs + brief excerpts only; procedural CC BY 4.0 3D assets; `COPYRIGHT_AND_ATTRIBUTION.md`. | Low |
| `RSK-07` | Sensitive or restricted user uploads | Medium | Critical | Security Reviewer | Isolated private quarantine workflow; zero auto-indexing pre-human-review. | Low |
| `RSK-08` | Prompt injection and retrieval poisoning | Medium | High | AI / Security Lead | Public corrections isolated from corpus; pre-retrieval safety gate + citation validator. | Low |
| `RSK-09` | RAG hallucination or false citations | Medium | Critical | AI / RAG Engineer | Deterministic extractive default + post-generation ID/excerpt validation + `EVAL-01..12` gate. | Low |
| `RSK-10` | 3D model inaccuracy presented as exact engineering data | Medium | Medium | 3D Tech Lead | Explicit `"Illustrative Exterior Reconstruction"` badge + provenance drawer + `3D_ASSET_REGISTER.csv`. | Low |
| `RSK-11` | Heavy WebGL damaging performance or accessibility | Medium | High | Frontend Lead | Lazy `dynamic({ ssr: false })`, `<4k` triangles, explicit 2D SVG fallback & `prefers-reduced-motion`. | Low |
| `RSK-12` | Scope creep and unfinished high-cost features | High | Medium | Product Director | Strict SDLC thin vertical slice first; unverified candidates clearly gated; zero fake controls. | Low |
| `RSK-13` | Model/API provider changes, cost spikes, and rate limits | Medium | Medium | AI Engineer | `ModelProviderPort` abstraction + local extractive fallback + endpoint rate limiting. | Low |
| `RSK-14` | Dependence on single model or vendor | Medium | Medium | AI Engineer | Multi-adapter architecture (Extractive, Gemini, Anthropic, Ollama). | Low |
| `RSK-15` | Unmaintained external sources and link rot | High | Medium | Ops / Editor | Store retrieval dates, official PRIDs/relids, and periodic link-check cron in Release 2+. | Medium |
| `RSK-16` | Admin console compromise or unreviewed publication | Low | Critical | Security Reviewer | Separate authenticated editorial surface (deferred to Release 3); zero public write endpoints to claims. | Low |
| `RSK-17` | Poor mobile experience and cross-browser problems | Medium | Medium | Frontend / QA Lead | Explicit mobile collapse rules verified via Playwright at `360px` & `1440px`. | Low |
