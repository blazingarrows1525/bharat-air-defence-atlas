# Security Threat Model (`THREAT_MODEL.md`)

- **Owner:** Cybersecurity & Privacy Reviewer
- **Version:** 1.0.0
- **Status:** Accepted Baseline (Step 6 Complete)
- **Last Updated:** 2026-11-28
- **Dependencies:** [ARCHITECTURE.md](../architecture/ARCHITECTURE.md), [PRIVACY_AND_RETENTION.md](./PRIVACY_AND_RETENTION.md)

---

## 1. Scope & Safety Red Lines (Section 12.1)

This platform strictly covers **public, non-sensitive historical and industrial research**. It MUST NOT ingest, store, calculate, or expose:
- Live battery, radar, launcher, or unit deployment coordinates or readiness statuses.
- Detailed radar coverage maps, blind spots, tactical employment rules, or targeting workflows.
- Countermeasure / jamming / evasion / spoofing instructions or classified specifications.

## 2. STRIDE & Section 12.2 Threat Analysis

| Threat ID | Category | Attack Vector / Scenario | Trust Boundary | Control / Mitigation | Verification Test |
|---|---|---|---|---|---|
| `THR-01` | Prompt Injection (LLM01) | Malicious directives embedded in user question, ingested webpage, or PDF metadata attempting to hijack assistant output or leak system prompt. | Untrusted input -> RAG prompt context | Treat retrieved documents strictly as untrusted data; run pre-retrieval operational filter; validate every citation ID against approved DB rows; deterministic extractive baseline requires zero open-ended instruction execution. | `tests/rag/eval_rag.test.ts` injection test cases |
| `THR-02` | Retrieval Poisoning (LLM08) | Unreviewed user upload or public correction injected into public search/assistant corpus. | Upload / Correction -> Public Corpus | Public corrections write only to `correction_submissions` (`status='pending'`). User uploads remain in isolated `quarantined_uploads` until human `editor`/`admin` promotion (`POST /api/v1/editorial/quarantine/[uploadId]/promote`); never indexed by FTS5 or exports. | `EVAL-24` + `api-routes.test.ts` verifying unapproved/quarantined records never surface in RAG or exports |
| `THR-03` | Operational / Sensitive Content Leakage | User asks assistant for live S-400/Akash deployment locations, radar blind spots, or engagement playbooks. | Public Assistant API | Pre-retrieval policy classifier intercepts tactical/deployment/bypass keywords and returns deterministic refusal (`status='refused_policy'`). | Automated policy-refusal tests |
| `THR-04` | Broken Access Control / Public Write (A01) | Unauthenticated caller tries to publish/modify claims or read quarantined uploads. | Public Web -> Admin API | Public site exposes read-only endpoints + queued `/corrections` POST only; `/api/v1/editorial/*` enforces fail-closed `HttpOnly` HMAC-SHA256 cookie auth (`503` when credentials unconfigured, `401` unauthenticated, `403` insufficient RBAC role or cross-origin CSRF). | `slice5-fixtures.test.ts` & `api-routes.test.ts` negative RBAC/CSRF suite |
| `THR-05` | SQL Injection & XSS (A03) | Malicious payloads in search query `q`, correction description, or external source titles/URLs. | Query params / JSON body -> SQLite / React DOM | 100% parameterized `node:sqlite` prepared statements; strict Zod schemas at API boundaries; React auto-escaping (no `dangerouslySetInnerHTML`); `http:`/`https:` URL scheme allowlist on canonical URLs; strict CSP headers in `next.config.ts`. | Unit & API boundary fuzz tests |
| `THR-06` | SSRF (A10) | Server fetches attacker-supplied `suggestedSourceUrl` inside correction submissions or URL ingestion. | Correction form / Connector -> Outbound HTTP | Public site never fetches `suggestedSourceUrl` server-side automatically; URL audit CLI enforces outbound safety bounds and `http:`/`https:` scheme rules. | Unit test on URL validator |
| `THR-07` | File Upload Abuse / Malware | Malicious MIME spoofing, decompression bombs, or active script/executable headers inside uploaded files. | Upload endpoint -> Quarantine | `quarantine-worker.ts` + isolated `scripts/quarantine_extract.py` (`shell: false`, `pypdf`) enforce size caps, magic-byte checks (rejecting MZ/ELF/ZIP/HTML/`<script>` payloads), page/char bounds, and isolated temp staging before quarantine persistence. | `slice5-fixtures.test.ts` Fixture 3 + `api-routes.test.ts` spoofed upload tests |
| `THR-08` | API Abuse / Unbounded LLM Spend | Bot floods `/api/v1/assistant/query` causing denial of service or uncontrolled API cost. | Public Client -> API | In-memory / shared sliding-window rate limiter on `/assistant/query` & `/corrections`, max question length `500` chars, deterministic local extractive fallback when budget/keys absent. | Rate-limit contract test |
| `THR-09` | Secret Leakage | API keys or private tokens exposed in client JS bundles, logs, or Git commits. | Build / Repo / Logs | `.gitignore` blocks `.env*` and `*.key`; server-only env reads; pre-commit secret grep before every Git push. | Pre-commit diff check & CI secret scan |
| `THR-10` | Supply-Chain & 3D Asset Risk | Malicious npm dependency, typosquatting, or tainted third-party `.glb` shader/script embeds. | Package Registry / 3D Assets | Pinned versions, lockfile discipline, `npm audit`, and procedural Three.js geometry with zero unvetted third-party `.glb` files in Release 1. | `npm audit` pre-release gate |
| `THR-11` | Copyright / Unauthorised Redistribution | Bulk scraping or full-text mirroring of paywalled news articles or copyrighted media. | Corpus Storage -> Public Export | Store short factual excerpts + metadata + canonical outbound URLs only; full article text never redistributed. | Source register rights audit |
