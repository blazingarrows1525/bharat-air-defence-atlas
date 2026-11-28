import type {
  AtomicClaimRecord,
  ConflictDetail,
  DatePrecision,
  EvidenceStatus,
  VariantSpecValue,
} from "./types";

export const NOT_PUBLICLY_VERIFIED = "Not publicly verified";

/**
 * Formats a nullable variant specification without ever coercing missing
 * public data to zero.
 */
export function formatSpecValue(spec: VariantSpecValue | undefined): {
  display: string;
  verified: boolean;
  claimId?: string;
  note?: string;
} {
  if (!spec || spec.value === null || spec.value === undefined) {
    return {
      display: NOT_PUBLICLY_VERIFIED,
      verified: false,
      note: spec?.status_note,
    };
  }
  return {
    display: `${spec.value.toLocaleString("en-IN")} ${spec.unit}`,
    verified: true,
    claimId: spec.claim_id,
    note: spec.status_note,
  };
}

/**
 * Validates that an external reference URL uses safe HTTP/HTTPS schemes only.
 */
export function sanitizeExternalUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Enforces the domain invariant that every approved claim carries at least
 * one non-empty evidence record with locator and excerpt.
 */
export function assertApprovedClaimHasEvidence(claim: AtomicClaimRecord): void {
  if (claim.review_status !== "approved") return;
  if (!claim.evidence || claim.evidence.length === 0) {
    throw new Error(`Domain invariant violated: approved claim ${claim.claim_id} has zero evidence`);
  }
  for (const ev of claim.evidence) {
    if (!ev.source_id || !ev.locator.trim() || !ev.excerpt.trim()) {
      throw new Error(`Domain invariant violated: evidence ${ev.evidence_id} incomplete`);
    }
  }
}

export function formatEvidenceStatusLabel(status: EvidenceStatus): string {
  switch (status) {
    case "officially_documented":
      return "Officially Documented";
    case "corroborated":
      return "Corroborated";
    case "reported":
      return "Reported (Secondary)";
    case "claimed_disputed":
      return "Claimed / Disputed";
    case "inferred":
      return "Analysis (Inferred)";
    case "superseded":
      return "Superseded";
    case "unknown":
    default:
      return NOT_PUBLICLY_VERIFIED;
  }
}

export function formatDatePrecisionLabel(precision: DatePrecision): string {
  switch (precision) {
    case "day":
      return "Exact Day";
    case "month":
      return "Month Precision";
    case "year":
      return "Year Precision";
    case "decade":
      return "Decade Approx.";
    case "approximate":
      return "Approximate";
    case "unknown":
    default:
      return "Date Unknown";
  }
}

export const KNOWN_CONFLICTS: Record<string, ConflictDetail> = {
  "CNF-AKASH-01": {
    conflictId: "CNF-AKASH-01",
    title: "IAF Induction Timing: 2014 Commissioning vs 10 July 2015 Ceremony",
    summary:
      "PIB PRID=1684667 (Dec 2020) states Akash was inducted in 2014 in IAF, whereas PIB relid=123140 records the formal handover ceremony at AFS Gwalior on 10 July 2015.",
    resolution:
      "CAG Report No. 24 of 2017 (Para 2.1) resolves the timeline: the first two IAF squadrons were commissioned in October 2014 and March 2015, preceding the formal July 2015 handover ceremony.",
  },
  "CNF-AKASH-02": {
    conflictId: "CNF-AKASH-02",
    title: "CAG Report No. 24 of 2017 Redacted System Name",
    summary:
      "CAG Report No. 24 of 2017 (Para 2.1) refers to a 'Strategic missile system' in 'S' Sector ordered in Dec 2010 from BEL (6 squadrons) without printing 'Akash'.",
    resolution:
      "Corroborated as Akash via matching IAF 2-squadron (Dec 2008) and 6-squadron (2010) orders in Lok Sabha reply relid=124003 and independent reporting (Scroll.in, 2017-07-29).",
  },
  "CNF-AKASH-03": {
    conflictId: "CNF-AKASH-03",
    title: "Armenia Export Contract Monetary Figure Discrepancy",
    summary:
      "Airforce Technology (Nov 2024) printed 'Rs600bn ($7.11bn)' for the 15-system Armenia export deal, conflicting with ~INR 6,000 crore (~$720M) figures reported elsewhere in Indian press.",
    resolution:
      "Treated as a probable decimal/conversion typo in secondary press. Cabinet export clearance (2020-12-30) is Officially Documented; battery shipment is Reported; contract value remains unverified in Tier 1 disclosures.",
  },
  "CNF-AKASH-05": {
    conflictId: "CNF-AKASH-05",
    title: "Role Taxonomy: Short-Range vs Medium-Range Labelling",
    summary:
      "DDPMoD, BDL, and May 2015 Army PIB label baseline Akash (4.5-25 km) a Short-Range SAM, while Akash-NG PIB releases and press often classify the family as medium-range.",
    resolution:
      "Variant range bounds are shown per verified variant rather than forcing one blanket range label across Mk-1 and Akash-NG.",
  },
};
