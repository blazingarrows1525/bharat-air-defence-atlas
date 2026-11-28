# ADR-004: Fail-Closed, Provider-Independent RAG Assistant with Deterministic Extractive Baseline

- **Status:** Accepted
- **Date:** 2026-11-28
- **Owner:** AI / RAG Engineer

## Context

`REPO_AUDIT.md` verified that no LLM API keys (`GEMINI_API_KEY`, `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`) exist in the baseline environment and local Ollama failed daemon initialization. Section 8 requires an assistant that never invents citations, abstains when evidence is absent, and abstracts provider SDKs.

## Decision

Implement `GroundedAssistantService` against a narrow `ModelProviderPort`:
1. **Pre-retrieval Safety Gate:** Intercepts queries requesting live deployment coordinates, tactical evasion/jamming, classified vulnerabilities, or operational guidance, returning a deterministic refusal.
2. **FTS5 Hybrid Retrieval:** Searches only `approved` / `published` claims and source excerpts (never `quarantined` uploads or `draft` items).
3. **Abstention Threshold:** If zero or low-relevance passages match, immediately returns an explicit abstention (`status: "abstained"`) without invoking an LLM.
4. **Deterministic Extractive Baseline (`ExtractiveCitationAdapter`):** Active by default when no external LLM key is present; synthesizes structured responses strictly from verified claim/excerpt tuples with guaranteed valid `source_id` + locator citations.
5. **Post-Generation Citation Validator:** Any future external LLM adapter (`GeminiProviderAdapter`, `AnthropicProviderAdapter`, `OllamaProviderAdapter`) must pass strict ID/URL/excerpt verification or automatically fall back to extractive/abstention output.

## Consequences

- Release 1 vertical slice includes a live, fully testable, zero-hallucination research assistant (`0%` fabricated citations) even offline/without API keys.
- Adding Gemini/Anthropic in staging requires only an adapter configuration and DPA verification without touching UI or safety logic.
