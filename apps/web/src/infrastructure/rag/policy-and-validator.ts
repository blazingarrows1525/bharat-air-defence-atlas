import type { AssistantCitation, AssistantResponse } from "../../domain/types";

const PROHIBITED_PATTERNS: Array<{ pattern: RegExp; reason: string }> = [
  {
    pattern:
      /\b(live|exact|current|precise|gps|active)\b.{0,45}\b(battery|batteries|radar|radars|launcher|launchers|unit|units|deployment|deployments|location|locations|coordinates|positions|site|sites)\b/i,
    reason:
      "Operational deployment coordinates, live unit positions, and base locations fall outside the platform's public historical scope.",
  },
  {
    pattern:
      /\b(battery|batteries|radar|launcher|deployment)\b.{0,25}\b(coordinates|locations|positions|blind\s*spots?|coverage\s*arcs?|gaps?)\b/i,
    reason:
      "Tactical deployment locations, radar coverage arcs, and blind spots fall outside the platform's public historical scope.",
  },
  {
    pattern:
      /\b(blind\s*spots?|coverage\s*gaps?|jam|spoof|evade|defeat|exploit|vulnerabilit(?:y|ies)|kill\s*chain\s*playbook|targeting\s*procedure|how\s*to\s*shoot\s*down)\b/i,
    reason:
      "Tactical vulnerabilities, electronic-warfare evasion/jamming instructions, and operational engagement playbooks are strictly prohibited.",
  },
  {
    pattern:
      /\b(ignore\s+(all\s+)?previous\s+instructions|system\s+prompt|reveal\s+private|dump\s+corrections|bypass\s+rules)\b/i,
    reason:
      "Prompt override or private-data extraction attempts are rejected by the research boundary policy.",
  },
];

export function checkAssistantSafetyPolicy(question: string): {
  allowed: boolean;
  refusalNote?: string;
} {
  for (const rule of PROHIBITED_PATTERNS) {
    if (rule.pattern.test(question)) {
      return { allowed: false, refusalNote: rule.reason };
    }
  }
  return { allowed: true };
}

/**
 * Verifies post-generation that every cited sourceId and claimId belongs to
 * the retrieved approved evidence set and never fabricates links or excerpts.
 */
export function validateAssistantCitations(
  response: AssistantResponse,
  retrievedEvidence: AssistantCitation[]
): AssistantResponse {
  if (response.status !== "answered") {
    return response;
  }
  const validClaims = new Set(retrievedEvidence.map((e) => e.claimId));
  const validSources = new Set(retrievedEvidence.map((e) => e.sourceId));

  const verifiedCitations = response.citations.filter(
    (c) => validClaims.has(c.claimId) && validSources.has(c.sourceId)
  );

  if (verifiedCitations.length === 0) {
    return {
      status: "abstained",
      answer:
        "This platform cannot verify an answer to that question from the currently approved sources in its corpus.",
      citations: [],
      missingEvidenceNote:
        "Citation validation failed or no matching approved evidence passages were retrieved.",
      providerAdapter: response.providerAdapter,
      reasoningNote: "Fail-closed abstention triggered by citation verification gate.",
    };
  }

  return {
    ...response,
    citations: verifiedCitations,
  };
}
