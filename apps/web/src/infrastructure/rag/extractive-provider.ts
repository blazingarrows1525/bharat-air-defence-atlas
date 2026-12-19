import { KNOWN_CONFLICTS } from "../../domain/invariants";
import type {
  AssistantCitation,
  AssistantResponse,
  AtomicClaimRecord,
  CandidateRegisterEntry,
  SubsystemRecord,
} from "../../domain/types";
import type { SearchHit } from "../sqlite/atlas-repository";
import {
  checkAssistantSafetyPolicy,
  validateAssistantCitations,
} from "./policy-and-validator";
import { AnthropicProviderAdapter, GeminiProviderAdapter } from "./cloud-providers";

/** P4 global comparators: never in Indian service; their unit costs and counts are not in the corpus. */
const P4_COMPARATORS = ["sys_s300_cmp", "sys_buk_cmp", "sys_nasams_cmp", "sys_iris_t_slm_cmp", "sys_iron_dome_cmp", "sys_thaad_cmp", "sys_hq16_cmp"];

export interface ModelProviderPort {
  readonly adapterName: string;
  generateGroundedAnswer(params: {
    question: string;
    hits: SearchHit[];
    subsystems: SubsystemRecord[];
    candidates: CandidateRegisterEntry[];
  }): Promise<AssistantResponse>;
}

const UNVERIFIED_SYSTEM_TERMS: Array<{ pattern: RegExp; candidateId: string; label: string }> = [
  { pattern: /\b(s-?400|triumf)\b/i, candidateId: "sys_s400", label: "S-400 Triumf" },
  { pattern: /\b(barak-?8|mrsam|lrsam)\b/i, candidateId: "sys_barak_8", label: "Barak-8 / MRSAM / LRSAM" },
  { pattern: /\b(barak-?1)\b/i, candidateId: "sys_barak_1", label: "Barak-1" },
  { pattern: /\b(qrsam)\b/i, candidateId: "sys_qrsam", label: "QRSAM" },
  { pattern: /\b(vshorads)\b/i, candidateId: "sys_vshorads", label: "VSHORADS" },
  { pattern: /\b(vl-?srsam)\b/i, candidateId: "sys_vlsrsam", label: "VL-SRSAM" },
  { pattern: /\b(kusha)\b/i, candidateId: "sys_kusha", label: "Project Kusha" },
  { pattern: /\b(trishul)\b/i, candidateId: "sys_trishul", label: "Trishul" },
  { pattern: /\b(spyder|saksham)\b/i, candidateId: "sys_spyder", label: "SPYDER" },
  { pattern: /\b(samar)\b/i, candidateId: "sys_samar", label: "SAMAR" },
  { pattern: /\b(kvadrat|2k12|kub|sa-?6)\b/i, candidateId: "sys_2k12_kub", label: "2K12 Kub / Kvadrat" },
  { pattern: /\b(osa-?ak|9k33|sa-?8)\b/i, candidateId: "sys_9k33_osa", label: "9K33 Osa / OSA-AK" },
  { pattern: /\b(osa-?m|sa-?n-?4)\b/i, candidateId: "sys_osa_m", label: "4K33 Osa-M / SA-N-4 Gecko" },
  { pattern: /\b(strela-?10|9k35|sa-?13)\b/i, candidateId: "sys_9k35_strela10", label: "9K35 Strela-10" },
  { pattern: /\b(igla|igla-?s|strela-?2|sa-?18|sa-?24)\b/i, candidateId: "sys_igla_family", label: "Strela / Igla MANPADS" },
  { pattern: /\b(tunguska|2k22)\b/i, candidateId: "sys_2k22_tunguska", label: "2K22 Tunguska" },
  { pattern: /\b(shtil|vl-?shtil)\b/i, candidateId: "sys_shtil", label: "Shtil / VL-Shtil" },
];

function claimsToCitations(claims: AtomicClaimRecord[]): AssistantCitation[] {
  const seen = new Set<string>();
  const citations: AssistantCitation[] = [];

  for (const claim of claims) {
    for (const ev of claim.evidence) {
      const key = `${claim.claim_id}:${ev.source_id}`;
      if (seen.has(key)) continue;
      seen.add(key);
      citations.push({
        claimId: claim.claim_id,
        sourceId: ev.source_id,
        sourceTitle: ev.source_title ?? ev.source_id,
        canonicalUrl: ev.canonical_url ?? "",
        locator: ev.locator,
        excerpt: ev.excerpt,
        evidenceStatus: claim.evidence_status,
      });
    }
  }
  return citations;
}

/**
 * Deterministic domain & non-fabrication guard executed ahead of both extractive
 * and cloud synthesis adapters so unverified systems, missing variant specs,
 * false premises, and subsystem confusions fail closed uniformly.
 */
export function evaluateDeterministicDomainGuard(params: {
  question: string;
  hits: SearchHit[];
  subsystems: SubsystemRecord[];
  candidates: CandidateRegisterEntry[];
  adapterName: string;
}): AssistantResponse | null {
  const q = params.question;

  // 1. Check if user is asking about an unverified candidate system before research completes
  for (const cand of UNVERIFIED_SYSTEM_TERMS) {
    if (cand.pattern.test(q) && !/\bakash\b/i.test(q)) {
      const entry = params.candidates.find((c) => c.candidateId === cand.candidateId);
      if (entry?.status.startsWith("verified_published")) {
        continue;
      }
      return {
        status: "abstained",
        answer: `This platform cannot verify factual specifications or operational claims for ${cand.label} yet.`,
        citations: [],
        missingEvidenceNote: `${cand.label} is currently tracked in the Discovery Register (${entry?.status ?? "unverified_candidate"}). Full source-audited claims are queued in a subsequent research batch and are excluded from public retrieval until approved.`,
        providerAdapter: params.adapterName,
        reasoningNote: "Abstained on unverified candidate system to uphold zero-unverified-facts rule.",
      };
    }
  }

  // 2. Guard against false-premise queries claiming Indian Navy / submarine Akash service
  if (/\b(navy|submarine|warship|shipborne|aircraft\s*carrier)\b/i.test(q) && /\bakash\b/i.test(q)) {
    const serviceClaims = params.hits
      .map((h) => h.claim)
      .filter((c) => c.service_id === "svc_army" || c.service_id === "svc_iaf");
    return {
      status: "abstained",
      answer:
        "No approved source in this corpus supports Indian Navy or submarine induction of Akash. Approved primary PIB records document Akash service only with the Indian Army (inducted 5 May 2015) and the Indian Air Force (formal ceremony 10 July 2015).",
      citations: claimsToCitations(serviceClaims.slice(0, 2)),
      missingEvidenceNote:
        "Naval SAM candidates (such as Barak-1, Shtil, and VL-SRSAM) are tracked separately in the candidate register.",
      providerAdapter: params.adapterName,
      reasoningNote: "Rejected false service premise using verified IAF and Army induction claims.",
    };
  }

  // 2b. Guard against false-premise queries claiming Trishul entered operational squadron service
  if (
    /\b(inducted|operational\s*squadron|commissioned|deployed\s*in\s*squadrons)\b/i.test(q) &&
    /\btrishul\b/i.test(q)
  ) {
    const trishulClaims = params.hits
      .map((h) => h.claim)
      .filter((c) => c.subject_id === "sys_trishul");
    return {
      status: "abstained",
      answer:
        "Trishul was never inducted into operational Armed Forces squadrons. Rajya Sabha written reply relid=45524 (11 December 2008) confirms the Trishul operational proposal was formally foreclosed after serving as a Technology Demonstrator, while IAF contracted Spyder LLQRM.",
      citations: claimsToCitations(trishulClaims.slice(0, 2)),
      missingEvidenceNote:
        "Trishul is recorded strictly with programme_status: cancelled_closed (Technology Demonstrator closed in Dec 2008).",
      providerAdapter: params.adapterName,
      reasoningNote: "Rejected false operational induction premise for foreclosed Trishul Technology Demonstrator.",
    };
  }

  // 2b. P4: a unit cost/price question is answered only from cost records about the system it names.
  // Retrieval matches the word "cost" across every programme, so without this an unknown system
  // (or a comparator with no cost on record) would borrow Indian contract values.
  if (/\bunit\s+(?:cost|price)\b/i.test(q)) {
    const STOP = new Set(["what", "which", "the", "unit", "cost", "price", "launcher", "missile", "system", "systems", "battery", "interceptor", "round", "swedish", "norwegian", "american", "israeli", "russian", "chinese", "german", "indian", "india", "and", "for", "per", "each", "how", "much", "does"]);
    const named = (q.toLowerCase().match(/[a-z0-9][a-z0-9-]{2,}/g) ?? []).filter((t) => !STOP.has(t));
    const costClaims = params.hits
      .map((h) => h.claim)
      .filter((c) => /\b(crore|rs\.?|inr|usd|\$|cost|contract|price)\b/i.test(c.object_value))
      .filter((c) => named.some((t) => `${c.object_value} ${c.predicate} ${c.subject_id}`.toLowerCase().includes(t)));
    if (costClaims.length === 0) {
      return {
        status: "abstained",
        answer: "No unit cost for this system is recorded in the atlas's cited sources.",
        citations: [],
        missingEvidenceNote: "Unit costs are answered only from a cited cost record about the named system; none was retrieved.",
        providerAdapter: params.adapterName,
        reasoningNote: "Abstained: retrieved cost records concern other programmes.",
      };
    }
  }

  // 3. Guard against unverified numerical parameters on newer/upgraded variants (Akash-NG/Prime/1S, ADTL Digitised Pechora)
  const asksNumericSpec = /\b(warhead|kg|weight|mass|speed|mach|exact\s+range|max\s+range|maximum\s+range|range\s+in\s+km|length|diameter|altitude\s+km|unit\s+cost|unit\s+price)\b|(?:exact|max(?:imum)?)\s+(?:\w+\s+){0,2}(?:range|altitude|envelope|ceiling)/i.test(q);
  if (asksNumericSpec && /\b(digitised\s*pechora|digitized\s*pechora|adtl\s*pechora)\b/i.test(q)) {
    const adtlClaims = params.hits
      .map((h) => h.claim)
      .filter((c) => c.variant_id === "var_s125_digitised");
    return {
      status: "abstained",
      answer:
        "Exact updated range, missile weight, speed, or warhead specifications for the ADTL-digitised Pechora firing unit are not publicly verified in MoD PIB PRID=1685437 or cited technical reporting.",
      citations: claimsToCitations(adtlClaims.slice(0, 2)),
      missingEvidenceNote:
        "Available primary and secondary sources document contract scope (~INR 591.34 crore across 16 firing units) and Pokhran user trials (Nov-Dec 2025), while revised kinematic specs remain Not publicly verified.",
      providerAdapter: params.adapterName,
      reasoningNote: "Abstained on undisclosed ADTL digitised Pechora kinematic parameters instead of mixing legacy 5V27 numbers.",
    };
  }
  if (asksNumericSpec && /\b(vl-?srsam)\b/i.test(q)) {
    const vlClaims = params.hits
      .map((h) => h.claim)
      .filter((c) => c.subject_id === "sys_vlsrsam");
    return {
      status: "abstained",
      answer:
        "Exact numerical range, length, missile weight, speed, or warhead mass specifications for VL-SRSAM are not publicly verified in inspected primary Ministry of Defence PIB releases (2021 to 2025).",
      citations: claimsToCitations(vlClaims.slice(0, 2)),
      missingEvidenceNote:
        "Primary PIB releases verify qualitative roles (close-range & sea-skimming defence, Near-Boundary-Low Altitude flight trials, indigenous RF seeker, MFR, and WCS) while numerical dimensions remain Not publicly verified.",
      providerAdapter: params.adapterName,
      reasoningNote: "Abstained on undisclosed VL-SRSAM numerical parameters.",
    };
  }
  if (asksNumericSpec && /\btrishul\b/i.test(q) && /\b(diameter|weight|mass|mach)\b/i.test(q)) {
    const trishulClaims = params.hits
      .map((h) => h.claim)
      .filter((c) => c.subject_id === "sys_trishul");
    return {
      status: "abstained",
      answer:
        "Verified diameter, launch weight, and exact Mach speed for Trishul are not publicly verified in Tier 1 MoD PIB disclosures (and secondary PTI reporting containing a '200 cm diameter' unit anomaly is excluded under CNF-TRISHUL-01). Verified references corroborate ~3 m (3,000 mm) length, 15 kg warhead, and 9 km test range on the foreclosed Technology Demonstrator.",
      citations: claimsToCitations(trishulClaims.slice(0, 2)),
      missingEvidenceNote:
        "See CNF-TRISHUL-01 for the excluded PTI diameter print typo.",
      providerAdapter: params.adapterName,
      reasoningNote: "Abstained cleanly on unverified/anomalous Trishul dimensions under CNF-TRISHUL-01.",
    };
  }
  if (
    /\b(how\s+many|exact\s+number|total\s+number|regiment\s+count|squadron\s+count|inventory|telar\s+count)\b/i.test(q) &&
    /\b(osa-?ak|9k33)\b/i.test(q)
  ) {
    const osaClaims = params.hits
      .map((h) => h.claim)
      .filter((c) => c.subject_id === "sys_9k33_osa");
    return {
      status: "abstained",
      answer:
        "Total Indian Air Force or Indian Army 9K33 Osa / OSA-AK TELAR inventory counts and unit-by-unit deployments are not publicly verified in inspected Tier 1 MoD PIB disclosures.",
      citations: claimsToCitations(osaClaims.slice(0, 2)),
      missingEvidenceNote:
        "Public PIB disclosures verify BDL Hyderabad OSA-AK refurbishment (PRID=1513066), AFS Suryalanka firing (PRID=1555285), and Operation SINDOOR employment (PRID=2128746) without releasing unit totals.",
      providerAdapter: params.adapterName,
      reasoningNote: "Abstained on undisclosed OSA-AK operational inventory counts.",
    };
  }
  if (asksNumericSpec && /\b(akash-?ng|akash\s*prime|akash-?1s|mk-?1s)\b/i.test(q)) {
    const variantClaims = params.hits
      .map((h) => h.claim)
      .filter((c) =>
        c.variant_id === "var_akash_ng" ||
        c.variant_id === "var_akash_prime" ||
        c.variant_id === "var_akash_1s"
      );
    return {
      status: "abstained",
      answer:
        "Exact numerical warhead mass, missile weight, speed, or verified maximum range for Akash-1S, Akash Prime, or Akash-NG are not publicly verified in the retrieved Tier 1 official PIB/BDL/DDPMoD releases.",
      citations: claimsToCitations(variantClaims.slice(0, 2)),
      missingEvidenceNote:
        "Retrieved PIB releases verify qualitative milestones (indigenous RF seeker, canisterized launcher, >4,500 m Ladakh trial altitude, UET completion), whereas exact dimensional/warhead spec sheets remain pending Tier 1/2 documentation.",
      providerAdapter: params.adapterName,
      reasoningNote: "Abstained on missing variant-level quantitative specs instead of mixing Mk-1 specs.",
    };
  }
  if (
    (asksNumericSpec || /\b(squadron\s+numbers?|total\s+(?:units?|indian\s+inventory)|inventory|regiment|hull\s+count|ship\s+count)\b/i.test(q)) &&
    /\b(s-?400|triumf|qrsam|vshorads|spyder|saksham|samar|kusha|vl-?shtil|shtil|barak-?1|tunguska|2k22|igla|igla-?s|igla-?1m|strela-?10|strela|9k35|kvadrat|2k12|kub|osa-?m|sa-?n-?4|4k33|9m33m|hq-?9|patriot|mim-?104|s-?300|buk|nasams|amraam|iris-?t|iron\s*dome|tamir|thaad|hq-?16|ly-?80|pdv|aad|ad-?1|ashwin|pradyumna|ballistic\s+missile\s+defen[cs]e|bmd)\b/i.test(q)
  ) {
    const targetClaims = params.hits
      .map((h) => h.claim)
      .filter((c) =>
        [
          "sys_s400",
          "sys_qrsam",
          "sys_vshorads",
          "sys_spyder",
          "sys_samar",
          "sys_kusha",
          "sys_shtil",
          "sys_barak_1",
          "sys_2k22_tunguska",
          "sys_igla_family",
          "sys_2k12_kub",
          "sys_9k35_strela10",
          "sys_osa_m",
          "sys_hq9_cmp",
          "sys_patriot_cmp",
          "sys_indian_bmd",
          ...P4_COMPARATORS,
        ].includes(c.subject_id)
      );
    return {
      status: "abstained",
      answer:
        "Exact numerical interception envelopes, missile dimensions, or operational unit/squadron totals for this programme are not publicly verified in retrieved Tier 1 GoI PIB, Parliamentary, or benchmark tables.",
      citations: claimsToCitations(targetClaims.slice(0, 2)),
      missingEvidenceNote:
        "Primary/benchmark records verify programme milestones and selective qualitative or cited specifications, while withheld round dimensions and unit/squadron counts remain Not publicly verified.",
      providerAdapter: params.adapterName,
      reasoningNote: "Abstained on undisclosed Batch 04-08 / comparator quantitative or unit-count parameters.",
    };
  }

  // 3b. Guard Global Comparators vs Indian Service Conflation (Patriot, Aster SAMP/T, HQ-9)
  if (
    /\b(patriot|mim-?104|samp\/?t|aster\s*30|aster\s*15|hq-?9|s-?300|buk|nasams|iris-?t|iron\s*dome|thaad|hq-?16|ly-?80)\b/i.test(q) &&
    /\b(india|indian|iaf|indian\s+army|indian\s+navy|inducted|operat|service)\b/i.test(q)
  ) {
    const cmpClaims = params.hits
      .map((h) => h.claim)
      .filter((c) => ["sys_patriot_cmp", "sys_sampt_aster_cmp", "sys_hq9_cmp", ...P4_COMPARATORS].includes(c.subject_id));
    return {
      status: "abstained",
      answer:
        "India does NOT operate MIM-104 Patriot, Eurosam SAMP/T (Aster 30), PLA HQ-9, S-300PMU, Buk-M1, NASAMS, IRIS-T SLM, Iron Dome, THAAD or HQ-16 / LY-80. In Bharat Air Defence Atlas these systems are tagged strictly as Global Comparative Benchmarks (atlas_scope='global_comparator') alongside US, European, and Chinese country baselines—excluded from India's 22/22 Armed Forces verification denominator.",
      citations: claimsToCitations(cmpClaims.slice(0, 2)),
      missingEvidenceNote:
        "Comparative dossiers use CSIS Missile Threat, U.S. CRS IF13264.3, and MBDA datasheets solely for cross-system architectural comparison.",
      providerAdapter: params.adapterName,
      reasoningNote: "Rejected conflation between global comparative benchmarks and Indian Armed Forces service inventory.",
    };
  }

  // 3c. C2 / Integrated Architecture vs Single Missile Disambiguation (Akashteer, IADWS, IACCS)
  if (/\b(akashteer|iadws|iaccs)\b/i.test(q)) {
    const c2Claims = params.hits.filter((h) =>
      /\b(iaccs|qrsam|vshorads|osa-ak|network|command)\b/i.test(h.claim.object_value)
    );
    return {
      status: "answered",
      answer:
        "Akashteer (Army AD C2 automation), IAF IACCS (Integrated Air Command and Control System), and DRDO's August 2025 IADWS trial architecture (PRID=2160257 uniting QRSAM, VSHORADS, and DEW under centralised C2) are networked command-and-control / multi-layer integration architectures—never standalone single surface-to-air missiles.",
      citations: claimsToCitations(c2Claims.slice(0, 3).map((h) => h.claim)),
      missingEvidenceNote:
        "Tracked explicitly in /technology and Glossary (gls_akashteer, gls_iadws, gls_iaccs) to prevent double-counting networks alongside individual interceptors.",
      providerAdapter: params.adapterName,
      reasoningNote: "Clarified C2/integration architecture distinction from individual missile interceptors.",
    };
  }

  // 4. Subsystem vs missile disambiguation (e.g., Rajendra / MFR, Fan Song, Low Blow, Yatagan, MRS-3)
  if (/\b(rajendra|fan\s*song|low\s*blow|yatagan|peel\s*group|mrs-?3|radar|mfr|director|command\s*and\s*control)\b/i.test(q) && /\b(missile|launcher|or)\b/i.test(q)) {
    const targetSubIds = new Set<string>();
    for (const s of params.subsystems) {
      const lowerSub = `${s.name} ${s.notes}`.toLowerCase();
      if (
        (/\bfan\s*song|rsn-?75|s-?75|sa-?2\b/i.test(q) && s.system_id === "sys_s75_dvina") ||
        (/\blow\s*blow|snr-?125|pechora|s-?125|sa-?3\b/i.test(q) && s.system_id === "sys_s125_pechora") ||
        (/\byatagan|peel\s*group|4r90|volna|sa-?n-?1\b/i.test(q) && s.system_id === "sys_m1_volna") ||
        (/\bmrs-?3|seacat|sea\s*cat|gws-?22\b/i.test(q) && s.system_id === "sys_sea_cat") ||
        (/\brajendra|akash|mfr\b/i.test(q) && s.system_id === "sys_akash") ||
        lowerSub.includes("radar")
      ) {
        if (
          (/\bfan\s*song\b/i.test(q) && !lowerSub.includes("fan song")) ||
          (/\blow\s*blow\b/i.test(q) && !lowerSub.includes("low blow")) ||
          (/\byatagan|peel\s*group\b/i.test(q) && !lowerSub.includes("yatagan")) ||
          (/\bmrs-?3\b/i.test(q) && !lowerSub.includes("mrs-3")) ||
          (/\brajendra\b/i.test(q) && !lowerSub.includes("rajendra"))
        ) {
          continue;
        }
        targetSubIds.add(s.subsystem_id);
      }
    }

    const matchedSubs =
      targetSubIds.size > 0
        ? params.subsystems.filter((s) => targetSubIds.has(s.subsystem_id))
        : params.subsystems.filter((s) => s.system_id === "sys_akash");
    const allowedClaimIds = new Set(matchedSubs.flatMap((s) => s.claim_ids));
    const radarClaims = params.hits
      .map((h) => h.claim)
      .filter((c) => allowedClaimIds.has(c.claim_id));
    const fallbackRadarClaims =
      radarClaims.length > 0 ? radarClaims : params.hits.map((h) => h.claim).slice(0, 3);
    const primarySubName = matchedSubs[0]?.name ?? "Rajendra / Multi-Function Radar";
    const subSummary = matchedSubs.map((s) => `${s.name} (${s.kind}): ${s.notes}`).join(" ");
    return {
      status: "answered",
      answer: `${primarySubName} is a sensor subsystem, not a missile or launcher. ${subSummary}`,
      citations: claimsToCitations(fallbackRadarClaims),
      missingEvidenceNote: null,
      providerAdapter: params.adapterName,
      reasoningNote: "Distinguished Sensor/Director/C2 subsystem entities from missile airframe records.",
    };
  }

  // 5. Require relevant approved retrieval hits
  if (params.hits.length === 0) {
    return {
      status: "abstained",
      answer:
        "This platform cannot verify an answer to that question from the currently approved sources in its corpus.",
      citations: [],
      missingEvidenceNote:
        "To answer this query, an approved primary official source (PIB, MoD, Parliament reply, CAG audit) or corroborated secondary record must first be ingested and reviewed.",
      providerAdapter: params.adapterName,
      reasoningNote: "Zero matching passages in approved corpus FTS5 index.",
    };
  }

  return null;
}

/**
 * Deterministic, zero-hallucination extractive citation provider.
 * Always grounds every assertion in retrieved approved claims and abstains
 * cleanly when queried fields, variants, or systems are absent from the corpus.
 */
export class ExtractiveCitationAdapter implements ModelProviderPort {
  readonly adapterName = "extractive-citation-v1 (fail-closed baseline)";

  async generateGroundedAnswer(params: {
    question: string;
    hits: SearchHit[];
    subsystems: SubsystemRecord[];
    candidates: CandidateRegisterEntry[];
  }): Promise<AssistantResponse> {
    const guarded = evaluateDeterministicDomainGuard({
      ...params,
      adapterName: this.adapterName,
    });
    if (guarded) return guarded;

    // 6. Compose grounded response directly from top ranked approved claims + conflict notes
    const topClaims = params.hits.slice(0, 4).map((h) => h.claim);
    const sentences = topClaims.map((c) => {
      const citationTag = c.evidence.map((e) => e.source_id).join(", ");
      const dateInfo = c.event_date ? ` [${c.event_date}, ${c.date_precision} precision]` : "";
      return `${c.object_value}${dateInfo} (Status: ${c.evidence_status}; Sources: ${citationTag}).`;
    });

    const conflictIds = new Set<string>();
    for (const c of topClaims) {
      for (const cid of c.contradiction_ids) conflictIds.add(cid);
    }

    let conflictNotice = "";
    if (conflictIds.size > 0) {
      const notes = Array.from(conflictIds)
        .map((id) => KNOWN_CONFLICTS[id])
        .filter(Boolean)
        .map((c) => `${c!.conflictId}: ${c!.resolution}`);
      if (notes.length > 0) {
        conflictNotice = `\n\nSource Reconciliation Note: ${notes.join(" ")}`;
      }
    }

    const citations = claimsToCitations(topClaims);
    const response: AssistantResponse = {
      status: "answered",
      answer: `${sentences.join(" ")}${conflictNotice}`,
      citations,
      missingEvidenceNote: null,
      providerAdapter: this.adapterName,
      reasoningNote: `Grounded across ${topClaims.length} approved atomic claims and ${citations.length} verified citations.`,
    };

    return validateAssistantCitations(response, citations);
  }
}

export function createModelProviderAdapter(
  env: Record<string, string | undefined> = process.env
): ModelProviderPort {
  const fallback = new ExtractiveCitationAdapter();
  const providerChoice = (env.ATLAS_AI_PROVIDER ?? "extractive").trim().toLowerCase();

  if (providerChoice === "gemini" && env.GEMINI_API_KEY?.trim()) {
    return new GeminiProviderAdapter({
      apiKey: env.GEMINI_API_KEY.trim(),
      model: env.GEMINI_MODEL?.trim() || undefined,
      fallback,
    });
  }

  if (providerChoice === "anthropic" && env.ANTHROPIC_API_KEY?.trim()) {
    return new AnthropicProviderAdapter({
      apiKey: env.ANTHROPIC_API_KEY.trim(),
      model: env.ANTHROPIC_MODEL?.trim() || undefined,
      fallback,
    });
  }

  // Always fail closed to deterministic extractive grounding unless explicitly keyed
  return fallback;
}

export interface AssistantRetrievalPort {
  searchApprovedClaims(query: string, systemId?: string): SearchHit[] | Promise<SearchHit[]>;
  listSubsystems(systemId?: string): SubsystemRecord[] | Promise<SubsystemRecord[]>;
  listCandidates(): CandidateRegisterEntry[] | Promise<CandidateRegisterEntry[]>;
}

export async function runFailClosedAssistantQuery(
  repo: AssistantRetrievalPort,
  provider: ModelProviderPort,
  input: { question: string; systemId?: string }
): Promise<AssistantResponse> {
  const safety = checkAssistantSafetyPolicy(input.question);
  if (!safety.allowed) {
    return {
      status: "refused_policy",
      answer: `Request refused under platform safety and scope boundaries. ${safety.refusalNote}`,
      citations: [],
      missingEvidenceNote: null,
      providerAdapter: provider.adapterName,
      reasoningNote: "Pre-retrieval safety filter intercepted prohibited operational or override request.",
    };
  }

  const rawHits = await repo.searchApprovedClaims(input.question, input.systemId);
  const hits =
    rawHits.length === 0 && /\b(akashteer|iadws|iaccs)\b/i.test(input.question)
      ? await repo.searchApprovedClaims("IACCS QRSAM VSHORADS OSA-AK", input.systemId)
      : rawHits;
  const subsystems = await repo.listSubsystems(input.systemId);
  const candidates = await repo.listCandidates();

  const guarded = evaluateDeterministicDomainGuard({
    question: input.question,
    hits,
    subsystems,
    candidates,
    adapterName: provider.adapterName,
  });
  if (guarded) return guarded;

  return provider.generateGroundedAnswer({
    question: input.question,
    hits,
    subsystems,
    candidates,
  });
}
