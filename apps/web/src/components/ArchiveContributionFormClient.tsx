"use client";

import React, { useState } from "react";
import { CheckCircle, LockKey, ShieldCheck } from "@phosphor-icons/react";
import type { ArchiveContributionType, SamSystemRecord } from "@/domain/types";

export function ArchiveContributionFormClient({ systems }: { systems: SamSystemRecord[] }) {
  const [contributorName, setContributorName] = useState("");
  const [affiliationNote, setAffiliationNote] = useState("");
  const [contributionType, setContributionType] = useState<ArchiveContributionType>("oral_history");
  const [systemId, setSystemId] = useState("");
  const [narrativeSummary, setNarrativeSummary] = useState("");
  const [sourceReferenceUrl, setSourceReferenceUrl] = useState("");
  const [rightsDeclaration, setRightsDeclaration] = useState("");
  const [attributionPreference, setAttributionPreference] = useState<"named_credit" | "anonymous_archival">("named_credit");
  const [consentConfirmed, setConsentConfirmed] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<{
    contributionId: string;
    status: string;
    message: string;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setReceipt(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/v1/contributions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contributorName,
          affiliationNote,
          contributionType,
          systemId,
          narrativeSummary,
          sourceReferenceUrl,
          rightsDeclaration,
          attributionPreference,
          consentConfirmed,
          consentVersion: "consent_v1_2026_11",
        }),
      });
      const json = (await res.json()) as {
        contribution?: { contributionId: string; status: string };
        message?: string;
        error?: { message?: string };
      };
      if (!res.ok || !json.contribution) {
        setErrorMsg(json.error?.message ?? "Submission failed validation.");
        return;
      }
      setReceipt({
        contributionId: json.contribution.contributionId,
        status: json.contribution.status,
        message: json.message ?? "Queued inside archival quarantine.",
      });
      setNarrativeSummary("");
      setSourceReferenceUrl("");
      setConsentConfirmed(false);
    } catch {
      setErrorMsg("Network error submitting contribution.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      <section aria-labelledby="contribute-form-heading" className="rounded-[4px] border border-line bg-surface p-6 lg:col-span-8">
        <h2 id="contribute-form-heading" className="font-display text-xl font-bold text-ink">
          Submit Oral-History Interview Lead or Archival Photograph/Document Reference
        </h2>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5 text-xs font-medium text-ink">
              <span>Contributor Name or Archival Pseudonym *</span>
              <input
                type="text"
                required
                minLength={2}
                maxLength={120}
                value={contributorName}
                onChange={(e) => setContributorName(e.target.value)}
                placeholder="e.g., Sqn Ldr R. Nair (Retd.) or Archival Donor"
                className="min-h-[44px] rounded-[4px] border border-line-strong bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-3"
              />
            </label>

            <label className="flex flex-col gap-1.5 text-xs font-medium text-ink">
              <span>Background / Collection Context (Optional)</span>
              <input
                type="text"
                maxLength={160}
                value={affiliationNote}
                onChange={(e) => setAffiliationNote(e.target.value)}
                placeholder="e.g., Family photograph archive, 1978-1985"
                className="min-h-[44px] rounded-[4px] border border-line-strong bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-3"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5 text-xs font-medium text-ink">
              <span>Contribution Category *</span>
              <select
                value={contributionType}
                onChange={(e) => setContributionType(e.target.value as ArchiveContributionType)}
                className="min-h-[44px] rounded-[4px] border border-line-strong bg-canvas px-3 py-2 text-sm text-ink"
              >
                <option value="oral_history">Oral History / Veteran Recollection</option>
                <option value="archival_document_lead">Archival Document / Gazette Reference</option>
                <option value="museum_photograph_offer">Open-Licensed Museum Photo Offer</option>
                <option value="veteran_memoir_citation">Published Memoir / Unit History Citation</option>
              </select>
            </label>

            <label className="flex flex-col gap-1.5 text-xs font-medium text-ink">
              <span>Related SAM System (Optional)</span>
              <select
                value={systemId}
                onChange={(e) => setSystemId(e.target.value)}
                className="min-h-[44px] rounded-[4px] border border-line-strong bg-canvas px-3 py-2 text-sm text-ink"
              >
                <option value="">General / Unassigned</option>
                {systems.map((s) => (
                  <option key={s.system_id} value={s.system_id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="flex flex-col gap-1.5 text-xs font-medium text-ink">
            <span>Historical Description or Document Lead (Public / Non-Sensitive Scope Only) *</span>
            <textarea
              required
              minLength={20}
              maxLength={3000}
              rows={4}
              value={narrativeSummary}
              onChange={(e) => setNarrativeSummary(e.target.value)}
              placeholder="Describe the public historical context, decade, event, or archival bibliographic locator without sensitive base details..."
              className="rounded-[4px] border border-line-strong bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-3"
            />
          </label>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5 text-xs font-medium text-ink">
              <span>Public Reference URL (Optional, HTTP/HTTPS)</span>
              <input
                type="url"
                value={sourceReferenceUrl}
                onChange={(e) => setSourceReferenceUrl(e.target.value)}
                placeholder="https://commons.wikimedia.org/..."
                className="min-h-[44px] rounded-[4px] border border-line-strong bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-3"
              />
            </label>

            <label className="flex flex-col gap-1.5 text-xs font-medium text-ink">
              <span>Attribution Preference *</span>
              <select
                value={attributionPreference}
                onChange={(e) =>
                  setAttributionPreference(e.target.value as "named_credit" | "anonymous_archival")
                }
                className="min-h-[44px] rounded-[4px] border border-line-strong bg-canvas px-3 py-2 text-sm text-ink"
              >
                <option value="named_credit">Named Credit (upon editorial approval)</option>
                <option value="anonymous_archival">Anonymous Archival Attribution Only</option>
              </select>
            </label>
          </div>

          <label className="flex flex-col gap-1.5 text-xs font-medium text-ink">
            <span>Copyright &amp; Licensing Declaration *</span>
            <input
              type="text"
              required
              minLength={10}
              maxLength={400}
              value={rightsDeclaration}
              onChange={(e) => setRightsDeclaration(e.target.value)}
              placeholder="e.g., Original creator releasing photograph under CC BY 4.0, or public library book citation"
              className="min-h-[44px] rounded-[4px] border border-line-strong bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-3"
            />
          </label>

          <label className="flex items-start gap-3 rounded-[4px] border border-line-strong bg-canvas p-3.5 text-xs text-ink">
            <input
              type="checkbox"
              checked={consentConfirmed}
              onChange={(e) => setConsentConfirmed(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-accent-edge"
            />
            <span className="leading-relaxed">
              <strong className="text-accent-ink">Informed Archival Consent (consent_v1_2026_11): </strong>
              I confirm that this submission contains zero active military operational coordinates or
              restricted technical data, holds clean publication/citation rights, and will stay in
              private editorial quarantine prior to independent primary-source corroboration.
            </span>
          </label>

          {errorMsg && (
            <p role="alert" className="font-mono text-xs text-red-300">
              {errorMsg}
            </p>
          )}

          {receipt && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-[4px] border border-emerald-500/40 bg-emerald-950/40 p-4 text-xs text-emerald-100"
            >
              <CheckCircle size={18} weight="bold" className="mt-0.5 shrink-0 text-emerald-300" aria-hidden="true" />
              <div className="space-y-1">
                <p className="font-mono font-semibold text-emerald-200">
                  Quarantined ID: {receipt.contributionId} · Status: {receipt.status}
                </p>
                <p>{receipt.message}</p>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="min-h-[44px] rounded-[4px] bg-accent px-5 py-2.5 text-sm font-semibold text-on-accent transition hover:bg-accent-hover disabled:opacity-60"
          >
            {submitting ? "Submitting to Quarantine..." : "Submit to Protected Quarantine"}
          </button>
        </form>
      </section>

      <aside className="space-y-4 lg:col-span-4">
        <div className="space-y-2.5 rounded-[4px] border border-line bg-surface p-5 text-xs">
          <p className="flex items-center gap-1.5 font-mono text-[11px] uppercase text-accent-ink">
            <LockKey size={15} weight="bold" aria-hidden="true" />
            <span>Strict Quarantine Isolation Policy</span>
          </p>
          <p className="leading-relaxed text-ink-2">
            No oral-history contribution or donor photograph lead enters public search, dataset
            exports, or AI assistant grounding until an editor independently verifies documentary
            facts and confirms copyright clearance inside <code className="text-accent-ink">/editorial</code>.
          </p>
        </div>

        <div className="space-y-2.5 rounded-[4px] border border-line bg-surface p-5 text-xs">
          <p className="flex items-center gap-1.5 font-mono text-[11px] uppercase text-accent-ink">
            <ShieldCheck size={15} weight="bold" aria-hidden="true" />
            <span>PII-Safe Public Reporting</span>
          </p>
          <p className="leading-relaxed text-ink-2">
            Only aggregate anonymized queue counts appear on <code className="text-accent-ink">/research-lab</code>.
            Contributor names, free-text narratives, and external URLs are withheld from unauthenticated endpoints.
          </p>
        </div>
      </aside>
    </div>
  );
}
