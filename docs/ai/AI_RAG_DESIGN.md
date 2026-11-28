# AI Research Assistant & RAG Pipeline Design (`AI_RAG_DESIGN.md`)

- **Owner:** AI / RAG Engineer
- **Version:** 1.0.0
- **Status:** Accepted Baseline (Step 6 Complete)
- **Last Updated:** 2026-11-28
- **Dependencies:** [MODEL_EVALUATION.md](./MODEL_EVALUATION.md), [ADR-004](../adr/ADR-004-fail-closed-provider-independent-rag.md), [THREAT_MODEL.md](../security/THREAT_MODEL.md)

---

## 1. Core Design Philosophy: Retrieval-First, Fail-Closed Librarian

The Research Assistant is a **source-bounded historical librarian**, never an unconstrained chatbot or military operations adviser.

## 2. Implemented Pipeline Stages (Release 1 Vertical Slice + Release 3 Extensions)

1. **Approved-Corpus Indexing (SQLite FTS5 -> PostgreSQL `pgvector`):** Indexes only `approved` claims, verified source titles/locators/excerpts, variant specs, and glossary definitions. Unverified candidates (`unverified_candidate`) and pending corrections are excluded from retrieval.
2. **Pre-Retrieval Policy & Safety Guardrail:** Detects prohibited requests (live unit/battery coordinates, radar blind spots, tactical jamming/evasion, classified specifications, combat operational advice) and returns `status: "refused_policy"` cleanly with scope guidance.
3. **Hybrid Lexical Retrieval & Deduplication:** Tokenizes query cleanly (normalizing aliases like `AWS`, `Akash-1S`, `Akash Prime`, `Akash-NG`, `CAG`), queries FTS5 / scored claim matching, deduplicates identical source groups, and ranks Tier 1 official sources ahead of Tier 3 secondary sources.
4. **Abstention Gate:** When retrieval finds zero relevant evidence (or asks about an unverified system like `S-400` or `Barak-8` before its dossier is approved, or asks for missing parameters like `Akash-NG` warhead mass), the assistant returns `status: "abstained"` with an explicit statement of what is missing and which primary source type would resolve it.
5. **Generation & Post-Generation Citation Validation (`ModelProviderPort`):**
   - Release 1 default: `ExtractiveCitationAdapter` synthesizes answers directly from verified claim assertions, explicit conflict notes (`CNF-AKASH-*`), and verbatim source locators.
   - Staging/Production optional cloud adapters (`GeminiProviderAdapter`, `AnthropicProviderAdapter`): constrained to retrieved chunks and verified by `validateCitations(response, retrievedIds)` before returning; any unverified citation triggers deterministic fallback to extractive output or abstention.
6. **Feedback & Error Reporting:** Every answer displays a `"Report Citation / Evidence Issue"` link routed directly to the moderated `POST /api/v1/corrections` queue.
