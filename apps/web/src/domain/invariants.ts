import type {
  AgreementStatus,
  AtomicClaimRecord,
  ConflictDetail,
  DatePrecision,
  EvidenceStatus,
  LineageRelationType,
  LineageRelationshipRecord,
  MediaClaimRelationType,
  MediaEvidenceRole,
  MediaSubject,
  OrganisationRoleType,
  ProcurementCost,
  ProcurementMilestoneStatus,
  ProcurementQuantity,
  ProcurementSwimlane,
  SourceConflictStatus,
  SourceConflictType,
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
  "CNF-TRISHUL-01": {
    conflictId: "CNF-TRISHUL-01",
    title: "Trishul Secondary Diameter Unit Print Anomaly (200 cm vs ~3 m length)",
    summary:
      "PTI/Business Standard (23 Jul 2006) prints 'about three metres in length and 200 cm in diameter' for a short-range SAM airframe.",
    resolution:
      "Recognised as an apparent millimetre-to-centimetre print typo; verified length (~3,000 mm) and 15 kg warhead are preserved while diameter stays excluded (Not publicly verified).",
  },
  "CNF-OSA-01": {
    conflictId: "CNF-OSA-01",
    title: "9K33 Osa-AK vs Osa-AKM / 9M33M3 Specification Table Divergence",
    summary:
      "AusAirPower comparative tables list 1.5-10 km range and 128 kg missile / 15 kg warhead for Osa-AK and Osa-AKM, whereas GlobalSecurity lists 9M33M3 separately at 15 km range, 3,158 mm length, 170 kg mass, and 16 kg warhead.",
    resolution:
      "Parameters are isolated strictly per variant without silently overwriting Osa-AK figures or mixing land TELARs with naval 4K33 Osa-M.",
  },
  "CNF-LINEAGE-01": {
    conflictId: "CNF-LINEAGE-01",
    title: "Akash vs Soviet 2K12 Kub (SA-6) Lineage Claimed Discrepancy",
    summary:
      "Third-party commentary occasionally compares Akash's integrated ramjet layout to Soviet 2K12 Kub (SA-6), whereas Tier-1 GoI/DRDO records document indigenous 1983 IGMDP origination without verified Kub technical derivation.",
    resolution:
      "Held explicitly as a disputed / under-review non-approved comparison hidden in Verified-Only lineage mode unless explicitly toggled.",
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
 * Slice F9 (B-09): the only hosts whose images may load with a page, before any click. They serve
 * the archive's own documentary photographs. YouTube and Google hosts (i.ytimg.com) are excluded,
 * so nothing is requested from them until a visitor chooses to play a clip.
 */
export const PRE_CLICK_IMAGE_HOSTS: readonly string[] = ["upload.wikimedia.org", "static.pib.gov.in"];

export function isPreClickImageUrl(rawUrl: string | null | undefined): boolean {
  if (!rawUrl) return false;
  try {
    const u = new URL(rawUrl);
    return u.protocol === "https:" && PRE_CLICK_IMAGE_HOSTS.includes(u.hostname);
  } catch {
    return false;
  }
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

/** Plain label for what a media item depicts; null when the subject is not tagged. */
export function formatMediaSubjectLabel(subject: MediaSubject | null | undefined): string | null {
  switch (subject) {
    case "launcher":
      return "Launcher";
    case "command_post":
      return "Command post";
    case "fire_control_radar":
      return "Fire-control radar";
    case "launch_event":
      return "Launch";
    case "missile":
      return "Missile";
    default:
      return null;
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

/**
 * Section 17.2A invariant: verified-only lineage views omit claimed_disputed,
 * inferred, and non-approved edges, never fabricating transitive chains.
 */
export function isVerifiedLineageEdge(
  edge: Pick<LineageRelationshipRecord, "review_status" | "evidence_status">
): boolean {
  return (
    edge.review_status === "approved" &&
    edge.evidence_status !== "claimed_disputed" &&
    edge.evidence_status !== "inferred" &&
    edge.evidence_status !== "unknown"
  );
}

/**
 * Enforces explicit citation grounding for every approved lineage relationship edge
 * and prevents ungrounded algorithmic transitive edge inference.
 */
export function assertNoTransitiveLineageInference(edges: LineageRelationshipRecord[]): void {
  for (const edge of edges) {
    if (!edge.claim_ids || edge.claim_ids.length === 0) {
      throw new Error(
        `Domain invariant violated: lineage edge ${edge.relationship_id} lacks explicit claim_ids`
      );
    }
    if (edge.review_status === "approved" && edge.evidence_status === "inferred") {
      throw new Error(
        `Domain invariant violated: inferred lineage edge ${edge.relationship_id} cannot carry approved status`
      );
    }
  }
}

export function isEarlyStagePartnershipStatus(status: AgreementStatus): boolean {
  return status === "mou_proposed_only" || status === "proposed" || status === "announced";
}

export function formatLineageRelationLabel(relation: LineageRelationType): string {
  switch (relation) {
    case "variant_of":
      return "Variant Of";
    case "derived_from":
      return "Derived From";
    case "evolved_from":
      return "Evolved From";
    case "successor_to":
      return "Successor To (Procurement/Role)";
    case "predecessor_to":
      return "Predecessor To (Historical Role)";
    case "naval_adaptation_of":
      return "Naval Adaptation Of";
    case "licensed_derivative_of":
      return "Licensed Derivative Of";
    case "technology_transfer_from":
      return "Expertise / Tech Transfer";
    case "shared_programme":
      return "Shared Programme Umbrella";
    case "related_but_distinct":
    default:
      return "Related But Distinct";
  }
}

export function formatAgreementStatusLabel(status: AgreementStatus): string {
  switch (status) {
    case "mou_proposed_only":
      return "Exploratory Talks / MoU Only (Not ToT)";
    case "proposed":
      return "Proposed";
    case "announced":
      return "Announced (Uncontracted)";
    case "contracted":
      return "Contract Signed";
    case "active":
      return "Active Contract / Role";
    case "completed":
      return "Completed / Historical";
    case "cancelled":
      return "Cancelled";
    case "disputed":
      return "Disputed";
    case "unknown":
    default:
      return NOT_PUBLICLY_VERIFIED;
  }
}

export function formatOrgRoleLabel(role: OrganisationRoleType | string): string {
  return role.replace(/_/g, " ").replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function formatSwimlaneLabel(swimlane: ProcurementSwimlane): string {
  switch (swimlane) {
    case "development":
      return "Development & R&D";
    case "testing":
      return "Trials & Qualification";
    case "procurement":
      return "Approvals, Contracts & Refits";
    case "production_delivery":
      return "Production, Delivery & Export";
    case "service_lifecycle":
    default:
      return "Induction, Operations & Retirement";
  }
}

export function formatProcurementStatusLabel(status: ProcurementMilestoneStatus): string {
  switch (status) {
    case "planned":
      return "Planned / Exploratory";
    case "announced":
      return "Announced";
    case "approved":
      return "Approved (DAC / Cabinet)";
    case "contracted":
      return "Contracted";
    case "occurred":
      return "Occurred / Executed";
    case "delayed":
      return "Delayed";
    case "cancelled":
      return "Cancelled / Foreclosed";
    case "disputed":
      return "Disputed / Discrepancy";
    case "unknown":
    default:
      return NOT_PUBLICLY_VERIFIED;
  }
}

export function formatProcurementQuantityLabel(
  quantity: ProcurementQuantity | null | undefined
): string {
  if (!quantity || quantity.value === null || quantity.value === undefined) {
    return quantity?.qualifier || NOT_PUBLICLY_VERIFIED;
  }
  return `${quantity.value.toLocaleString("en-IN")} ${quantity.unit.replace(/_/g, " ")} (${quantity.qualifier})`;
}

export function formatProcurementCostLabel(cost: ProcurementCost | null | undefined): string {
  if (!cost || cost.value === null || cost.value === undefined) {
    return cost?.scope_note || NOT_PUBLICLY_VERIFIED;
  }
  const unitLabel = cost.currency === "INR_CRORE" ? "INR Crore" : cost.currency;
  const yearNote = cost.price_year ? ` · ${cost.price_year}` : ` · ${cost.nominal_or_real}`;
  return `${unitLabel} ${cost.value.toLocaleString("en-IN")}${yearNote}`;
}

export const PROCUREMENT_STAGE_DEFINITIONS: Array<{
  term: string;
  meaning: string;
}> = [
  {
    term: "Approval / AoN / Cabinet Clearance",
    meaning:
      "Policy or Defence Acquisition Council / Union Cabinet sanction enabling contract negotiation or export eligibility; does NOT represent an executed order, delivery, or funding payout.",
  },
  {
    term: "Exploratory Bilateral Talks / MoU",
    meaning:
      "Preliminary technical or diplomatic discussions (such as Oct 2009 BDL-Tetraedr OSA-AK talks); NEVER conflated with completed Transfer of Technology (ToT) or serial production.",
  },
  {
    term: "Contract",
    meaning:
      "Signed supply, production, or digitisation agreement specifying an order scope (e.g., Dec 2008 / Dec 2010 IAF Akash squadrons or Sep 2020 ADTL Pechora upgrade).",
  },
  {
    term: "Delivery / Commissioning",
    meaning:
      "Physical handover or initial operational squadron commissioning (such as Oct 2014 / Mar 2015 IAF Akash batteries), distinct from later formal induction ceremonies or total ordered squadrons.",
  },
  {
    term: "Induction / Service Employment",
    meaning:
      "Formal Armed Forces service acceptance milestone or verified operational/exercise deployment.",
  },
  {
    term: "Cancellation / Foreclosure",
    meaning:
      "Formal closure of an operational acquisition proposal (such as Dec 2008 Trishul foreclosure after Technology Demonstrator completion).",
  },
  {
    term: "Why Quantities & Costs Are Never Summed",
    meaning:
      "Ordered squadrons, delivered squadrons, single batteries, firing units, and individual missiles measure non-comparable stages across different years; similarly nominal rupee figures (e.g., 2008 R&D Rs 282.68 Cr vs 2010 BEL Rs 3,619.25 Cr vs 2020 ADTL Rs 591.34 Cr) are never inflation-converted or summed into a single total.",
  },
];

export function formatConflictTypeLabel(type: SourceConflictType): string {
  switch (type) {
    case "date_definition":
      return "Date / Milestone Definition";
    case "variant_identity":
      return "Variant / Refit Identity";
    case "specification":
      return "Technical Specification";
    case "operator_status":
      return "Operator Allocation";
    case "procurement_status":
      return "Procurement Status";
    case "quantity_or_cost":
      return "Quantity / Cost Figure";
    case "combat_claim":
      return "Combat Outcome Dispute";
    case "translation":
      return "Terminology / Translation";
    case "other":
    default:
      return "Audit / Naming Discrepancy";
  }
}

export function formatConflictStatusLabel(status: SourceConflictStatus): string {
  switch (status) {
    case "open":
      return "Open";
    case "partially_resolved":
      return "Partially Resolved";
    case "editorially_resolved":
      return "Editorially Resolved";
    case "unresolved":
      return "Unresolved (Disputed)";
    case "superseded":
    default:
      return "Superseded";
  }
}

export function formatCompletenessBandLabel(
  band: "substantial" | "moderate" | "limited" | "insufficient"
): string {
  switch (band) {
    case "substantial":
      return "Substantial Coverage";
    case "moderate":
      return "Moderate Coverage";
    case "limited":
      return "Limited Coverage";
    case "insufficient":
    default:
      return "Insufficient Coverage";
  }
}

/**
 * Validates auditable SourceConflict editorial workflow state transitions
 * including reopen (editorially_resolved -> open) and supersede flows (Section 23.10).
 */
export function canTransitionConflictStatus(
  fromStatus: SourceConflictStatus,
  toStatus: SourceConflictStatus
): boolean {
  if (fromStatus === toStatus) return false;
  if (fromStatus === "superseded") return false;
  return true;
}

export function formatResearchGapTypeLabel(gapType: string): string {
  switch (gapType) {
    case "not_yet_researched":
      return "Not Yet Researched";
    case "no_accessible_primary_source":
      return "No Accessible Primary Source";
    case "source_conflict":
      return "Active Source Conflict";
    case "media_unavailable":
      return "Public Media Unavailable";
    case "identity_uncertain":
      return "Variant / Identity Uncertain";
    case "translation_needed":
      return "Translation Required";
    case "rights_blocked":
      return "Rights / Embed Restricted";
    case "public_information_limited":
      return "Public Disclosure Limited";
    default:
      return "Other Research Gap";
  }
}

export function formatHeatmapCellStateLabel(state: string): string {
  switch (state) {
    case "verified":
      return "Verified Systems Published";
    case "candidate_only":
      return "Candidate Queued (Unverified)";
    case "gap_documented":
      return "Documented Gap";
    case "no_known_candidate":
    default:
      return "No Known Record (Not Proof of Absence)";
  }
}
