import type {
  AtomicClaimRecord,
  ConflictDetail,
  DatePrecision,
  EvidenceStatus,
  MediaClaimRelationType,
  MediaEvidenceRole,
  VariantSpecValue,
} from "./types";

export const NOT_PUBLICLY_VERIFIED = "Not publicly verified";
export const ALLOWLISTED_EMBED_PREFIX = "https://www.youtube-nocookie.com/embed/";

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
  "CNF-S75-01": {
    conflictId: "CNF-S75-01",
    title: "1965 Delhi C-130 Wreckage Claim & 1992 Partial Wing Disbandment",
    summary:
      "Press claims on 8 Sep 1965 attributed wreckage west of Delhi to a downed PAF C-130, whereas photo analysis indicates self-destructed SA-2 missile debris; IAFHistory also records 24 and 31 Wings disbanding in 1992 rather than simultaneous retirement of all units.",
    resolution:
      "The 1965-09-08 firing is held as claimed_disputed rather than a confirmed kill, and 1992 is recorded as partial SAM wing disbandment.",
  },
  "CNF-PECHORA-01": {
    conflictId: "CNF-PECHORA-01",
    title: "ADTL Digitisation Contract Rounding & Variant Separation",
    summary:
      "Secondary defence outlets cite INR 591 crore (ET), INR 591.3 crore (TOI), and INR 591.34 crore (Raksha-Anirveda) for the Sep 2020 16-system ADTL Pechora upgrade contract; official PIB PRID=1685437 omits the contract figure.",
    resolution:
      "Tracked as rounding variance around ~INR 591.34 crore while keeping legacy 5V24/5V27 parameters separate from the ADTL digitised configuration.",
  },
  "CNF-SEACAT-01": {
    conflictId: "CNF-SEACAT-01",
    title: "Sea Cat Imperial Conversion Print Anomaly",
    summary:
      "NavWeaps prints '48.3 x 378.5 in (19 x 149 cm)', multiplying centimetres by 2.54 instead of dividing when printing the imperial conversion.",
    resolution:
      "Verified metric length (1,490 mm / 149 cm) is retained on var_seacat_gws22 while the corrupted inch string is excluded.",
  },
  "CNF-VOLNA-01": {
    conflictId: "CNF-VOLNA-01",
    title: "Rajput-Class Aft M-1 Volna Replacement During Destroyer Refits",
    summary:
      "The first three Rajput-class destroyers carried two M-1 Volna launchers (48 missiles), whereas the later vessels had the aft M-1 Volna launcher replaced by BrahMos VLS and Barak-1 point defence.",
    resolution:
      "Original dual-launcher Project 61ME armament is distinguished from mid-life BrahMos/Barak-1 VLS modernisations.",
  },
};

/**
 * Verifies an embed URL is strictly under our allowlisted privacy-enhanced embed origin.
 */
export function isAllowlistedEmbedUrl(rawUrl: string | null | undefined): boolean {
  if (!rawUrl) return false;
  return rawUrl.startsWith(ALLOWLISTED_EMBED_PREFIX);
}

/**
 * Section 17.2A invariant: flight-test or launch-test clips alone cannot directly prove
 * combat outcomes or quantitative engineering specifications (range, length, mass).
 */
export function validateMediaClaimAntiInflation(
  mediaRole: MediaEvidenceRole,
  relationType: MediaClaimRelationType,
  claimCategory: string,
  claimValueType: string
): void {
  if (
    (mediaRole === "launch_test" || mediaRole === "flight_test") &&
    relationType === "direct_support" &&
    (claimCategory === "loss_engagement" ||
      claimValueType === "range_km" ||
      claimValueType === "dimension_mm" ||
      claimValueType === "mass_kg")
  ) {
    throw new Error(
      `Domain invariant violated: ${mediaRole} media cannot carry direct_support for ${claimCategory}/${claimValueType} claims`
    );
  }
}

export function formatMediaRoleLabel(role: MediaEvidenceRole): string {
  switch (role) {
    case "launch_test":
      return "Launch Test";
    case "flight_test":
      return "Flight Trial";
    case "exercise":
      return "Service Exercise";
    case "induction":
      return "Induction Ceremony";
    case "static_display":
      return "Static Display";
    case "historical":
      return "Archival Record";
    case "combat_claim":
      return "Reported Combat Event";
    case "illustration":
      return "Illustrative Aid";
    case "other":
    default:
      return "Documentary Asset";
  }
}

export function formatMediaRelationLabel(relation: MediaClaimRelationType): string {
  switch (relation) {
    case "direct_support":
      return "Direct Visual Support";
    case "shows_event_occurrence":
      return "Shows Event Occurrence";
    case "contextual_illustration":
      return "Contextual Illustration";
    case "contradicts":
      return "Contradicts Claim";
    case "does_not_establish":
    default:
      return "Does Not Establish";
  }
}

export function formatMediaDuration(seconds: number | null | undefined): string | null {
  if (seconds === null || seconds === undefined || seconds < 0) return null;
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return mins > 0 ? `${mins}m ${String(secs).padStart(2, "0")}s` : `${secs}s`;
}
