import { z } from "zod";
import type {
  AssistantCitation,
  AssistantResponse,
  CandidateRegisterEntry,
  SubsystemRecord,
} from "../../domain/types";
import type { SearchHit } from "../sqlite/atlas-repository";
import { validateAssistantCitations } from "./policy-and-validator";

const CloudModelJsonSchema = z.object({
  status: z.enum(["answered", "abstained"]),
  answer: z.string().min(1).max(3000),
  citedClaimIds: z.array(z.string()).default([]),
  missingEvidenceNote: z.string().nullable().optional().default(null),
});

export interface CloudAdapterFallbackPort {
  generateGroundedAnswer(params: {
    question: string;
    hits: SearchHit[];
    subsystems: SubsystemRecord[];
    candidates: CandidateRegisterEntry[];
  }): Promise<AssistantResponse>;
}

function buildGroundedPromptPayload(params: {
  question: string;
  hits: SearchHit[];
  subsystems: SubsystemRecord[];
}) {
  const claimEvidence = params.hits.slice(0, 6).map((h) => ({
    claimId: h.claim.claim_id,
    subjectId: h.claim.subject_id,
    variantId: h.claim.variant_id,
    serviceId: h.claim.service_id,
    eventDate: h.claim.event_date,
    datePrecision: h.claim.date_precision,
    evidenceStatus: h.claim.evidence_status,
    contradictionIds: h.claim.contradiction_ids,
    statement: h.claim.object_value,
    sources: h.claim.evidence.map((e) => ({
      sourceId: e.source_id,
      title: e.source_title ?? e.source_id,
      locator: e.locator,
      excerpt: e.excerpt,
      url: e.canonical_url ?? "",
    })),
  }));

  const relevantSubsystems = params.subsystems
    .filter((s) =>
      claimEvidence.some((c) => c.subjectId === s.system_id || s.claim_ids.includes(c.claimId))
    )
    .map((s) => ({ subsystemId: s.subsystem_id, name: s.name, kind: s.kind, notes: s.notes }));

  return {
    instructions: [
      "You are the Bharat Air Defence Atlas citation-grounded historian.",
      "Use ONLY facts explicitly present in approvedClaims below.",
      "Do NOT invent specs, coordinates, radar blind spots, or tactical advice.",
      "If evidence is absent or ambiguous for the exact variant asked, return status='abstained'.",
      'Respond strictly as JSON: {"status":"answered"|"abstained","answer":"...","citedClaimIds":["clm_..."],"missingEvidenceNote":null|"..."}',
    ].join(" "),
    question: params.question,
    approvedClaims: claimEvidence,
    subsystems: relevantSubsystems,
  };
}

function mapClaimIdsToRetrievedCitations(
  claimIds: string[],
  hits: SearchHit[]
): { cited: AssistantCitation[]; allRetrieved: AssistantCitation[] } {
  const allRetrieved: AssistantCitation[] = [];
  const cited: AssistantCitation[] = [];
  const requestedSet = new Set(claimIds);
  const seenAll = new Set<string>();
  const seenCited = new Set<string>();

  for (const hit of hits) {
    const c = hit.claim;
    for (const ev of c.evidence) {
      const key = `${c.claim_id}:${ev.source_id}`;
      const citation: AssistantCitation = {
        claimId: c.claim_id,
        sourceId: ev.source_id,
        sourceTitle: ev.source_title ?? ev.source_id,
        canonicalUrl: ev.canonical_url ?? "",
        locator: ev.locator,
        excerpt: ev.excerpt,
        evidenceStatus: c.evidence_status,
      };
      if (!seenAll.has(key)) {
        seenAll.add(key);
        allRetrieved.push(citation);
      }
      if (requestedSet.has(c.claim_id) && !seenCited.has(key)) {
        seenCited.add(key);
        cited.push(citation);
      }
    }
  }

  return { cited, allRetrieved };
}

function finalizeCloudJsonResponse(
  rawText: string,
  hits: SearchHit[],
  adapterName: string
): AssistantResponse | null {
  const cleaned = rawText
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```$/i, "")
    .trim();

  let jsonObj: unknown;
  try {
    jsonObj = JSON.parse(cleaned);
  } catch {
    return null;
  }

  const parsed = CloudModelJsonSchema.safeParse(jsonObj);
  if (!parsed.success) return null;

  const { cited, allRetrieved } = mapClaimIdsToRetrievedCitations(parsed.data.citedClaimIds, hits);

  const candidateResponse: AssistantResponse = {
    status: parsed.data.status,
    answer: parsed.data.answer,
    citations: cited,
    missingEvidenceNote: parsed.data.missingEvidenceNote ?? null,
    providerAdapter: adapterName,
    reasoningNote: `Synthesized from retrieved approved claims via ${adapterName} with strict post-generation citation check.`,
  };

  return validateAssistantCitations(candidateResponse, allRetrieved);
}

/**
 * Gemini Generative Language API adapter with strict JSON schema extraction
 * and automatic fail-closed fallback to the deterministic extractive baseline.
 */
export class GeminiProviderAdapter {
  readonly adapterName: string;
  private readonly apiKey: string;
  private readonly model: string;
  private readonly fetchImpl: typeof fetch;
  private readonly fallback: CloudAdapterFallbackPort;

  constructor(options: {
    apiKey: string;
    model?: string;
    fetchImpl?: typeof fetch;
    fallback: CloudAdapterFallbackPort;
  }) {
    this.apiKey = options.apiKey;
    this.model = options.model ?? process.env.GEMINI_MODEL ?? "gemini-2.5-flash";
    this.adapterName = `gemini (${this.model}, fail-closed)`;
    this.fetchImpl = options.fetchImpl ?? fetch;
    this.fallback = options.fallback;
  }

  async generateGroundedAnswer(params: {
    question: string;
    hits: SearchHit[];
    subsystems: SubsystemRecord[];
    candidates: CandidateRegisterEntry[];
  }): Promise<AssistantResponse> {
    if (params.hits.length === 0) {
      return this.fallback.generateGroundedAnswer(params);
    }

    const payload = buildGroundedPromptPayload(params);
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      this.model
    )}:generateContent`;

    try {
      const res = await this.fetchImpl(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": this.apiKey,
        },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: JSON.stringify(payload) }] }],
          generationConfig: {
            temperature: 0.1,
            responseMimeType: "application/json",
          },
        }),
        signal: AbortSignal.timeout(12_000),
      });

      if (!res.ok) {
        return this.fallback.generateGroundedAnswer(params);
      }

      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
      const verified = finalizeCloudJsonResponse(rawText, params.hits, this.adapterName);
      if (!verified) {
        return this.fallback.generateGroundedAnswer(params);
      }
      return verified;
    } catch {
      return this.fallback.generateGroundedAnswer(params);
    }
  }
}

/**
 * Anthropic Messages API adapter with strict JSON extraction and automatic
 * fail-closed fallback to the deterministic extractive baseline.
 */
export class AnthropicProviderAdapter {
  readonly adapterName: string;
  private readonly apiKey: string;
  private readonly model: string;
  private readonly fetchImpl: typeof fetch;
  private readonly fallback: CloudAdapterFallbackPort;

  constructor(options: {
    apiKey: string;
    model?: string;
    fetchImpl?: typeof fetch;
    fallback: CloudAdapterFallbackPort;
  }) {
    this.apiKey = options.apiKey;
    this.model = options.model ?? process.env.ANTHROPIC_MODEL ?? "claude-3-5-sonnet-latest";
    this.adapterName = `anthropic (${this.model}, fail-closed)`;
    this.fetchImpl = options.fetchImpl ?? fetch;
    this.fallback = options.fallback;
  }

  async generateGroundedAnswer(params: {
    question: string;
    hits: SearchHit[];
    subsystems: SubsystemRecord[];
    candidates: CandidateRegisterEntry[];
  }): Promise<AssistantResponse> {
    if (params.hits.length === 0) {
      return this.fallback.generateGroundedAnswer(params);
    }

    const payload = buildGroundedPromptPayload(params);

    try {
      const res = await this.fetchImpl("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": this.apiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: this.model,
          max_tokens: 900,
          temperature: 0.1,
          system: payload.instructions,
          messages: [
            {
              role: "user",
              content: JSON.stringify({
                question: payload.question,
                approvedClaims: payload.approvedClaims,
                subsystems: payload.subsystems,
              }),
            },
          ],
        }),
        signal: AbortSignal.timeout(12_000),
      });

      if (!res.ok) {
        return this.fallback.generateGroundedAnswer(params);
      }

      const data = (await res.json()) as {
        content?: Array<{ type?: string; text?: string }>;
      };
      const rawText = data.content?.find((b) => b.type === "text")?.text ?? "";
      const verified = finalizeCloudJsonResponse(rawText, params.hits, this.adapterName);
      if (!verified) {
        return this.fallback.generateGroundedAnswer(params);
      }
      return verified;
    } catch {
      return this.fallback.generateGroundedAnswer(params);
    }
  }
}
