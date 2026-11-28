import type {
  CorrectionSubmissionRecord,
  GlossaryTermRecord,
  GlossaryTranslationRecord,
  MuseumTrailRecord,
  MuseumTrailReviewHealth,
} from "./types";

/**
 * Resolves a translation for the requested language without ever presenting
 * machine_draft or rejected entries as approved authoritative copy (Section 23.9).
 */
export function getAuthoritativeTranslation(
  term: GlossaryTermRecord,
  languageTag: string
): {
  translation: GlossaryTranslationRecord | null;
  usedCanonicalFallback: boolean;
  hasUnreviewedDraftForLang: boolean;
} {
  const normalized = languageTag.trim().toLowerCase();
  if (!normalized || normalized === term.language_tag.toLowerCase()) {
    return {
      translation: null,
      usedCanonicalFallback: false,
      hasUnreviewedDraftForLang: false,
    };
  }

  const candidates = term.translations.filter(
    (t) => t.language_tag.toLowerCase() === normalized
  );
  const authoritative =
    candidates.find((t) => t.status === "approved" || t.status === "human_reviewed") ??
    null;

  const hasUnreviewedDraft = candidates.some((t) => t.status === "machine_draft");

  return {
    translation: authoritative,
    usedCanonicalFallback: authoritative === null,
    hasUnreviewedDraftForLang: authoritative === null && hasUnreviewedDraft,
  };
}

/**
 * Matches glossary terms across canonical English terms, acronyms, native script
 * translations (approved/human_reviewed only unless includeDraftSearch is explicitly set),
 * Latin transliterations, and informal aliases without creating duplicate concept entities.
 */
export function searchGlossaryTerms(
  terms: GlossaryTermRecord[],
  options?: {
    query?: string;
    languageTag?: string;
    includeMachineDraftSearch?: boolean;
  }
): GlossaryTermRecord[] {
  const q = (options?.query ?? "").trim().toLowerCase();
  const lang = (options?.languageTag ?? "").trim().toLowerCase();
  const includeDrafts = Boolean(options?.includeMachineDraftSearch);

  return terms.filter((t) => {
    if (lang && lang !== "en") {
      const { translation } = getAuthoritativeTranslation(t, lang);
      if (!translation && !includeDrafts) {
        // Still allow matching if query targets canonical fallback, unless strict translation-only filter
        if (!q) return true;
      }
    }

    if (!q) return true;

    const searchableTranslations = t.translations
      .filter((tr) => includeDrafts || tr.status === "approved" || tr.status === "human_reviewed")
      .flatMap((tr) => [tr.term, tr.transliteration, tr.definition]);

    const haystack = [
      t.term_id,
      t.canonical_term,
      t.term,
      t.source_language_term ?? "",
      t.acronym ?? "",
      t.definition,
      t.context_note ?? "",
      ...t.aliases,
      ...t.transliterations,
      ...searchableTranslations,
    ]
      .join(" ")
      .toLowerCase();

    return haystack.includes(q);
  });
}

/**
 * Computes live referential integrity for curated museum trails against
 * approved canonical IDs and pending public corrections (Section 23.7 / 23.11 #7).
 * Never substitutes or mutates trail content silently.
 */
export function evaluateMuseumTrailIntegrity(
  trail: MuseumTrailRecord,
  approvedIds: {
    systems: Set<string>;
    claims: Set<string>;
    events: Set<string>;
    media: Set<string>;
    conflicts: Set<string>;
    terms: Set<string>;
  },
  pendingCorrections: CorrectionSubmissionRecord[]
): {
  review_health: MuseumTrailReviewHealth;
  flagged_correction_ids: string[];
  missing_reference_ids: string[];
} {
  const missingRefs = new Set<string>();
  const referencedTargets = new Set<string>();

  for (const step of trail.steps) {
    referencedTargets.add(step.system_id);
    if (!approvedIds.systems.has(step.system_id)) {
      missingRefs.add(step.system_id);
    }

    for (const cid of step.claim_ids) {
      referencedTargets.add(cid);
      if (!approvedIds.claims.has(cid)) {
        missingRefs.add(cid);
      }
    }

    if (step.event_id) {
      referencedTargets.add(step.event_id);
      if (!approvedIds.events.has(step.event_id)) {
        missingRefs.add(step.event_id);
      }
    }

    if (step.media_id) {
      referencedTargets.add(step.media_id);
      if (!approvedIds.media.has(step.media_id)) {
        missingRefs.add(step.media_id);
      }
    }

    if (step.conflict_id) {
      referencedTargets.add(step.conflict_id);
      if (!approvedIds.conflicts.has(step.conflict_id)) {
        missingRefs.add(step.conflict_id);
      }
    }

    for (const tid of step.glossary_term_ids) {
      if (!approvedIds.terms.has(tid)) {
        missingRefs.add(tid);
      }
    }
  }

  const flaggedCorrections = pendingCorrections
    .filter((c) => c.status === "pending" && referencedTargets.has(c.target_id))
    .map((c) => c.correction_id);

  let reviewHealth: MuseumTrailReviewHealth = "verified_clean";
  if (missingRefs.size > 0) {
    reviewHealth = "needs_review_missing_reference";
  } else if (flaggedCorrections.length > 0) {
    reviewHealth = "needs_review_pending_correction";
  }

  return {
    review_health: reviewHealth,
    flagged_correction_ids: flaggedCorrections,
    missing_reference_ids: Array.from(missingRefs),
  };
}
