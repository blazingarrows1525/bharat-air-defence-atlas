import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowSquareOut, Scales, WarningCircle } from "@phosphor-icons/react/dist/ssr";
import { getAtlasService } from "@/application/atlas-service";
import { EvidenceBadge } from "@/components/EvidenceBadge";
import { JsonLdScript } from "@/components/JsonLdScript";
import {
  formatConflictStatusLabel,
  formatConflictTypeLabel,
  formatEvidenceStatusLabel,
  sanitizeExternalUrl,
} from "@/domain/invariants";
import type { EvidenceStatus, SourceConflictStatus } from "@/domain/types";
import {
  breadcrumbListJsonLd,
  buildMetadata,
  canonicalUrl,
  conflictSummaryForSeo,
  creativeWorkJsonLd,
} from "@/services/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ conflictId: string }>;
}): Promise<Metadata> {
  const { conflictId } = await params;
  const detail = getAtlasService().getConflictDetail(conflictId);
  if (!detail) {
    return buildMetadata({
      path: `/conflicts/${conflictId}`,
      title: "Conflict Record Not Found",
      description: "The requested source conflict record does not exist.",
      indexable: false,
    });
  }
  return buildMetadata({
    path: `/conflicts/${detail.conflict.conflict_id}`,
    title: `${detail.conflict.conflict_id}: ${detail.conflict.topic}`,
    description: conflictSummaryForSeo(detail.conflict),
    ogType: "article",
  });
}

function getStatusClasses(status: SourceConflictStatus): string {
  switch (status) {
    case "editorially_resolved":
      return "border-ok-line/40 bg-ok-tint text-ok-ink";
    case "partially_resolved":
      return "border-info-line/40 bg-info-tint text-info-ink";
    case "open":
      return "border-accent-line/50 bg-accent-tint text-accent-ink";
    case "unresolved":
      return "border-danger-line/50 bg-danger-tint text-danger-ink";
    case "superseded":
    default:
      return "border-line bg-surface-2 text-ink-2";
  }
}

export default async function ConflictDetailPage({
  params,
}: {
  params: Promise<{ conflictId: string }>;
}) {
  const { conflictId } = await params;
  const service = getAtlasService();
  const detail = service.getConflictDetail(conflictId);

  if (!detail) {
    notFound();
  }

  const { conflict, competingClaims, sources, relatedEvents } = detail;
  const pageUrl = canonicalUrl(`/conflicts/${conflict.conflict_id}`);

  return (
    <div className="mx-auto max-w-[1400px] space-y-10 px-4 py-10 sm:px-6">
      <JsonLdScript
        data={[
          creativeWorkJsonLd({
            url: pageUrl,
            name: `${conflict.conflict_id}: ${conflict.topic}`,
            description: conflictSummaryForSeo(conflict),
          }),
          breadcrumbListJsonLd([
            { name: "Home", url: canonicalUrl("/") },
            { name: "Source Conflicts", url: canonicalUrl("/conflicts") },
            { name: conflict.conflict_id, url: pageUrl },
          ]),
        ]}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/conflicts"
          className="inline-flex items-center gap-1.5 font-mono text-xs text-accent-ink hover:underline"
        >
          <ArrowLeft size={14} weight="bold" aria-hidden="true" />
          <span>Back to All Source Conflicts</span>
        </Link>
        <a
          href={`/api/v1/conflicts/${conflict.conflict_id}`}
          className="rounded-[4px] border border-line-strong bg-surface px-3 py-1.5 font-mono text-xs text-ink hover:border-accent-line"
        >
          Conflict JSON
        </a>
      </div>

      {/* Conflict Header */}
      <header className="space-y-4 border-b border-line pb-6">
        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
          <span className="rounded-[4px] border border-accent-line/40 bg-accent-tint px-2.5 py-0.5 font-semibold text-accent-ink">
            {conflict.conflict_id}
          </span>
          <span
            className={`rounded-[4px] border px-2.5 py-0.5 font-semibold ${getStatusClasses(conflict.status)}`}
          >
            {formatConflictStatusLabel(conflict.status)}
          </span>
          <span className="rounded-[4px] border border-line bg-surface px-2.5 py-0.5 text-ink-2">
            {formatConflictTypeLabel(conflict.conflict_type)}
          </span>
          <span className="rounded-[4px] border border-line bg-surface px-2.5 py-0.5 text-ink-3">
            Difference Class: {conflict.nature_of_difference.replace(/_/g, " ")}
          </span>
          {conflict.subject_slug && (
            <Link
              href={`/systems/${conflict.subject_slug}`}
              className="rounded-[4px] border border-line-strong bg-surface px-2.5 py-0.5 text-ink hover:border-accent-line hover:text-accent-ink"
            >
              System: {conflict.subject_name ?? conflict.subject_id}
            </Link>
          )}
        </div>

        <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-4xl">
          {conflict.topic}
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-ink-2">{conflict.summary}</p>
      </header>

      {/* Competing Sides & Editorial Disposition */}
      <section aria-labelledby="sides-heading" className="space-y-5">
        <h2 id="sides-heading" className="font-display text-xl font-bold text-ink">
          Competing Assertions (Preserved Without Averaging)
        </h2>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-2 rounded-[4px] border border-line bg-surface p-5">
            <p className="flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-accent-ink">
              <Scales size={14} weight="bold" aria-hidden="true" />
              <span>Side A · {conflict.competing_claims_side_a.label}</span>
            </p>
            <p className="text-sm leading-relaxed text-ink">
              {conflict.competing_claims_side_a.statement}
            </p>
            <p className="font-mono text-xs text-ink-3">
              Cited sources: {conflict.competing_claims_side_a.source_ids.join(", ")}
            </p>
          </div>

          <div className="space-y-2 rounded-[4px] border border-line bg-surface p-5">
            <p className="flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-accent-ink">
              <WarningCircle size={14} weight="bold" aria-hidden="true" />
              <span>Side B · {conflict.competing_claims_side_b.label}</span>
            </p>
            <p className="text-sm leading-relaxed text-ink">
              {conflict.competing_claims_side_b.statement}
            </p>
            <p className="font-mono text-xs text-ink-3">
              Cited sources: {conflict.competing_claims_side_b.source_ids.join(", ")}
            </p>
          </div>
        </div>

        <div className="space-y-2 rounded-[4px] border border-accent-line/40 bg-accent-tint-2 p-5">
          <p className="font-mono text-xs uppercase tracking-wider text-accent-ink">
            Current Editorial Disposition
          </p>
          <p className="text-sm leading-relaxed text-ink">{conflict.editorial_disposition}</p>
          <p className="font-mono text-xs text-ink-3">
            Last reviewed {conflict.reviewed_at} by {conflict.reviewer_id} · Resolution evidence
            IDs: {conflict.resolution_evidence_ids.join(", ") || "Pending"}
          </p>
        </div>
      </section>

      {/* Disposition Audit Trail */}
      <section aria-labelledby="history-heading" className="space-y-4">
        <h2 id="history-heading" className="font-display text-xl font-bold text-ink">
          Disposition History &amp; Workflow Audit Log
        </h2>
        <p className="text-xs text-ink-3">
          Supports auditable status progression across open, partially_resolved,
          editorially_resolved, unresolved, and superseded states—including reopen reviews without
          erasing prior dispositions.
        </p>
        <ol className="space-y-3">
          {conflict.disposition_history.map((entry, idx) => (
            <li
              key={`${entry.date}-${entry.status}-${idx}`}
              className="rounded-[4px] border border-line bg-surface p-4"
            >
              <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                <span className="font-semibold text-accent-ink">{entry.date}</span>
                <span
                  className={`rounded-[4px] border px-2 py-0.5 font-semibold ${getStatusClasses(entry.status)}`}
                >
                  {formatConflictStatusLabel(entry.status)}
                </span>
                <span className="text-ink-3">Actor: {entry.actor}</span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-ink">{entry.note}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Linked Approved Atomic Claims */}
      <section aria-labelledby="claims-heading" className="space-y-4">
        <h2 id="claims-heading" className="font-display text-xl font-bold text-ink">
          Linked Atomic Claims ({competingClaims.length})
        </h2>
        <div className="space-y-3">
          {competingClaims.map((claim) => (
            <article
              key={claim.claim_id}
              className="rounded-[4px] border border-line bg-surface p-4"
            >
              <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                <span className="font-semibold text-accent-ink">{claim.claim_id}</span>
                <span className="rounded-[4px] border border-line bg-canvas px-2 py-0.5 text-ink-3">
                  {claim.category}
                </span>
                <EvidenceBadge status={claim.evidence_status as EvidenceStatus} />
              </div>
              <p className="mt-2 text-sm leading-relaxed text-ink">{claim.object_value}</p>
              <p className="mt-1 text-xs text-ink-3">{claim.confidence_rationale}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Linked Sources & Timeline Events */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-3">
          <h2 className="font-display text-xl font-bold text-ink">
            Primary &amp; Secondary Sources ({sources.length})
          </h2>
          <div className="space-y-3">
            {sources.map((src) => (
              <article
                key={src.source_id}
                className="rounded-[4px] border border-line bg-surface p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                  <span className="text-accent-ink">
                    {src.source_id} · Tier {src.tier}
                  </span>
                  <span className="text-ink-3">
                    {src.publication_date ?? "Undated"} · {src.publisher}
                  </span>
                </div>
                <p className="mt-1.5 text-sm font-semibold text-ink">{src.title}</p>
                {(() => {
                  const safeUrl = sanitizeExternalUrl(src.canonical_url);
                  return safeUrl ? (
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex items-center gap-1 font-mono text-xs text-accent-ink hover:underline"
                    >
                      <span>Open Canonical Source</span>
                      <ArrowSquareOut size={13} weight="bold" aria-hidden="true" />
                    </a>
                  ) : null;
                })()}
              </article>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="font-display text-xl font-bold text-ink">
            Related Chronology Milestones ({relatedEvents.length})
          </h2>
          {relatedEvents.length === 0 ? (
            <p className="rounded-[4px] border border-line bg-surface p-4 text-xs text-ink-3">
              This discrepancy affects variant specification or classification metadata rather than a
              single dated timeline milestone.
            </p>
          ) : (
            <div className="space-y-3">
              {relatedEvents.map((ev) => (
                <article
                  key={ev.event_id}
                  className="rounded-[4px] border border-line bg-surface p-4"
                >
                  <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                    <span className="font-semibold text-accent-ink">
                      {ev.event_date ?? "Undated"}
                    </span>
                    <span className="text-ink-3">
                      {formatEvidenceStatusLabel(ev.evidence_status as EvidenceStatus)}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-ink">{ev.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-ink-2">{ev.summary}</p>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
