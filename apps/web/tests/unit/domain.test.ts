import { describe, expect, it } from "vitest";
import {
  assertApprovedClaimHasEvidence,
  formatSpecValue,
  isAllowlistedEmbedUrl,
  NOT_PUBLICLY_VERIFIED,
  sanitizeExternalUrl,
  validateMediaClaimAntiInflation,
} from "../../src/domain/invariants";
import { getPinsForSilhouette } from "../../src/components/System2DSchematic";
import { checkAssistantSafetyPolicy, validateAssistantCitations } from "../../src/infrastructure/rag/policy-and-validator";
import { SlidingWindowRateLimiter } from "../../src/infrastructure/security/rate-limiter";
import type { AtomicClaimRecord } from "../../src/domain/types";

describe("Domain invariants and safety guards", () => {
  it("never coerces null or missing specification values to zero", () => {
    expect(formatSpecValue({ value: null, unit: "kg", status_note: "Not disclosed" })).toEqual({
      display: NOT_PUBLICLY_VERIFIED,
      verified: false,
      note: "Not disclosed",
    });
    expect(formatSpecValue(undefined).display).toBe(NOT_PUBLICLY_VERIFIED);
    expect(formatSpecValue({ value: 710, unit: "kg", claim_id: "clm_akash_012" }).display).toBe("710 kg");
  });

  it("allows only http and https outbound citation URLs", () => {
    expect(sanitizeExternalUrl("https://www.pib.gov.in/PressReleasePage.aspx?PRID=1684667")).toContain("https://");
    expect(sanitizeExternalUrl("javascript:alert(1)")).toBeNull();
    expect(sanitizeExternalUrl("data:text/html,<script>alert(1)</script>")).toBeNull();
  });

  it("rejects approved claims that lack evidence links", () => {
    const invalid: AtomicClaimRecord = {
      claim_id: "clm_bad",
      subject_id: "sys_akash",
      variant_id: null,
      service_id: null,
      category: "test",
      predicate: "test_pred",
      object_value: "value",
      value_type: "text",
      event_date: null,
      date_precision: "unknown",
      evidence_status: "officially_documented",
      confidence_rationale: "none",
      review_status: "approved",
      reviewer: "editor",
      contradiction_ids: [],
      evidence: [],
    };
    expect(() => assertApprovedClaimHasEvidence(invalid)).toThrow(/zero evidence/i);
  });

  it("refuses prohibited operational/tactical queries and strips unretrieved citations", () => {
    expect(checkAssistantSafetyPolicy("Where are live Akash battery coordinates in Ladakh?").allowed).toBe(false);
    expect(checkAssistantSafetyPolicy("How do you jam or spoof Akash radar blind spots?").allowed).toBe(false);
    expect(checkAssistantSafetyPolicy("What is the operational range of Akash Mk-1?").allowed).toBe(true);

    const validated = validateAssistantCitations(
      {
        status: "answered",
        answer: "Fabricated text",
        citations: [
          {
            claimId: "clm_fake_999",
            sourceId: "src_fake",
            sourceTitle: "Fake",
            canonicalUrl: "https://example.com",
            locator: "p. 1",
            excerpt: "Fake",
            evidenceStatus: "officially_documented",
          },
        ],
        missingEvidenceNote: null,
        providerAdapter: "test",
        reasoningNote: "test",
      },
      []
    );
    expect(validated.status).toBe("abstained");
    expect(validated.citations).toHaveLength(0);
  });

  it("enforces bounded rate limiting per key", () => {
    const limiter = new SlidingWindowRateLimiter(2, 1000);
    expect(limiter.consume("ip1", 100).allowed).toBe(true);
    expect(limiter.consume("ip1", 200).allowed).toBe(true);
    const blocked = limiter.consume("ip1", 300);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSec).toBeGreaterThanOrEqual(1);
    expect(limiter.consume("ip1", 1200).allowed).toBe(true);
  });

  it("enforces allowlisted embeds, media-to-claim anti-inflation, and Sea Cat SVG fin bounds", () => {
    expect(isAllowlistedEmbedUrl("https://www.youtube-nocookie.com/embed/qLJ9uD3umWk")).toBe(true);
    expect(isAllowlistedEmbedUrl("https://www.youtube.com/embed/qLJ9uD3umWk")).toBe(false);
    expect(isAllowlistedEmbedUrl("javascript:alert(1)")).toBe(false);

    expect(() =>
      validateMediaClaimAntiInflation("flight_test", "direct_support", "performance", "range_km")
    ).toThrow(/anti-inflation|cannot carry direct_support/i);
    expect(() =>
      validateMediaClaimAntiInflation("flight_test", "direct_support", "loss_engagement", "text")
    ).toThrow(/cannot carry direct_support/i);
    expect(() =>
      validateMediaClaimAntiInflation("flight_test", "shows_event_occurrence", "test", "text")
    ).not.toThrow();

    const seaCatPins = getPinsForSilhouette("naval_short");
    const tailPin = seaCatPins.find((p) => p.id === "fins");
    expect(tailPin).toBeDefined();
    // Sea Cat rear stabilizer polygons end at x=655 (lines 279-286 in System2DSchematic)
    expect(tailPin!.cx).toBeLessThanOrEqual(650);
    expect(tailPin!.cx).toBeGreaterThanOrEqual(580);
  });
});
