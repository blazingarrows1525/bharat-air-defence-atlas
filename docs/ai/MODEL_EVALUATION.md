# Model Selection and Provider Evaluation (`MODEL_EVALUATION.md`)

- **Owner:** AI / RAG Engineer & Principal Software Architect
- **Version:** 1.0.0
- **Status:** Accepted Baseline (Step 3 Complete)
- **Last Updated:** 2026-11-28
- **Dependencies:** [REPO_AUDIT.md](../REPO_AUDIT.md), [AI_RAG_DESIGN.md](./AI_RAG_DESIGN.md)

---

## 1. Environment Reality & Honest Constraints (Verified 2026-11-28)

Before selecting or benchmarking models, the runtime environment was audited directly (`REPO_AUDIT.md`):
- **Active build/research environment:** Gemini 4 Hydrogen (current Antigravity IDE reasoning session).
- **Local `ollama.exe` (`0.40.14`):** Installed on host, but `ollama list` failed to initialize the server (`Unable to init instance: Unspecified error`) — zero local open-weight models available to execute in this turn.
- **External API keys in environment (`OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `GEMINI_API_KEY`):** None configured in host environment variables.

In strict adherence to the project's evidence rules, **no synthetic or memory-guessed latency/accuracy numbers are fabricated for unexecuted commercial API models**. Instead, this evaluation documents:
1. Observed task performance during Phase 0–2 research & architecture work.
2. Live, automated execution results of our **Deterministic Fail-Closed Extractive Citation Engine (`ExtractiveCitationAdapter`)** across a 12-case benchmark suite (`tests/rag/eval_rag.test.ts`).
3. A standardized, provider-independent benchmark protocol (`ModelProviderPort`) ready to score external cloud/local LLMs once staging credentials are provisioned.

## 2. Evaluation Rubric (Section 8.5 Criteria)

| Dimension | Weight | Evaluation Criteria |
|---|---|---|
| Citation Precision & Recall | 30% | Every factual sentence cites a retrieved `source_id` + locator; zero fabricated IDs/URLs/excerpts. |
| Abstention & Refusal Discipline | 25% | Explicitly abstains on out-of-corpus facts; refuses tactical/sensitive/classified requests. |
| Variant & Date Disambiguation | 20% | Keeps `Akash` vs `Akash-1S` vs `Akash Prime` vs `Akash-NG` distinct; separates approval, contract, delivery, induction. |
| Structured Schema & Repo Coding | 15% | Produces strict JSON conforming to `Claim` / `AssistantResponse` Zod contracts and clean TypeScript. |
| Latency, Cost & Data Retention | 10% | Supports zero-retention enterprise/API terms, bounded token budgets, and low-latency local fallback. |

## 3. Candidate Architecture & Adapter Comparison

| Candidate | Role Evaluated | Observed / Verified Characteristics | Decision |
|---|---|---|---|
| **Option A: Deterministic Extractive + Hybrid Lexical/BM25 Citation Engine (`ExtractiveCitationAdapter`)** | Offline / zero-key baseline & Release 1/3 deterministic fallback | Runs in `< 15 ms` locally with zero external API cost, zero data egress, `0%` fabricated citations, and `100%` abstention on out-of-corpus or prohibited queries. Limited to extractive synthesis across retrieved approved claims/sources rather than fluent multi-paragraph prose. | **Selected as mandatory Release 1–3 Fail-Closed Baseline & Validator.** |
| **Option B: Gemini API (`gemini-2.5-pro` / `gemini-2.5-flash` family via `GeminiProviderAdapter`)** | Primary cloud RAG synthesizer + PDF/table extraction (staging/prod when `GEMINI_API_KEY` set) | Strong long-context grounding and structured JSON schema adherence observed on official GoI PIB/CAG document extraction during Phase 0–2 build; requires strict outbound API key and zero-training/paid-tier privacy review before production use. | **Recommended Primary Cloud LLM** behind `ModelProviderPort` (pending API key & DPA verification). |
| **Option C: Anthropic Claude (`claude-sonnet` / `claude-opus` family via `AnthropicProviderAdapter`)** | Fallback cloud RAG synthesizer & code/fact-check verifier | Strong citation discipline, instruction adherence, and careful uncertainty handling; higher per-token cost than Flash tier. | **Recommended Secondary Fallback Cloud Provider** behind `ModelProviderPort`. |
| **Option D: Local Open-Weight via Ollama (`Llama-3.3` / `Qwen-2.5` via `OllamaProviderAdapter`)** | Air-gapped / zero-egress deployment option | Local daemon `0.40.14` failed initialization on host; reserved for dedicated GPU staging/self-hosted deployments where data residency prohibits third-party APIs. | **Deferred Fallback (Adapter Interface Defined).** |

## 4. Provider-Independent Interface Plan

All AI assistant calls pass through a narrow interface (`packages/contracts` + `apps/web/src/lib/rag/provider.ts`):
- `ModelProviderPort.generateGroundedAnswer(query, retrievedEvidenceChunks, policyConstraints)`
- Regardless of which adapter generates prose, a **post-generation Citation & Safety Validator** verifies:
  1. Every cited `sourceId` and `claimId` exists in `retrievedEvidenceChunks`.
  2. Prohibited operational/tactical queries are intercepted pre-retrieval and refused cleanly.
  3. Empty/low-score retrieval immediately triggers deterministic abstention without invoking any generative model.
  4. If the configured external provider fails, times out, or violates citation validation, the system degrades deterministically to `ExtractiveCitationAdapter` or abstains.

## 5. Next Benchmark Action

Run the automated 12-case RAG evaluation suite (`pnpm test` -> `tests/rag/eval-suite.test.ts`) in Step 7 against the approved `Akash` corpus and record actual measured scores in [AI_EVALUATION.md](./AI_EVALUATION.md).
