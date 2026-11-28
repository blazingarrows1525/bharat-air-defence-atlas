import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowSquareOut, Scales, WarningCircle } from "@phosphor-icons/react/dist/ssr";
import { getAtlasService } from "@/application/atlas-service";
import { EvidenceBadge } from "@/components/EvidenceBadge";
import {
  formatConflictStatusLabel,
  formatConflictTypeLabel,
  formatEvidenceStatusLabel,
} from "@/domain/invariants";
import type { EvidenceStatus, SourceConflictStatus } from "@/domain/types";

export const dynamic = "force-dynamic";

function getStatusClasses(status: SourceConflictStatus): string {
  switch (status) {
    case "editorially_resolved":
      return "border-emerald-500/40 bg-emerald-950/60 text-emerald-300";
    case "partially_resolved":
      return "border-sky-400/40 bg-sky-950/60 text-sky-300";
    case "open":
      return "border-[#F3AE5C]/50 bg-[#2A1F12] text-[#F3AE5C]";
    case "unresolved":
      return "border-rose-400/50 bg-rose-950/60 text-rose-300";
    case "superseded":
    default:
      return "border-slate-500/40 bg-slate-900 text-slate-300";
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

  return (
    <div className="mx-auto max-w-[1400px] space-y-10 px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/conflicts"
          className="inline-flex items-center gap-1.5 font-mono text-xs text-[#F3AE5C] hover:underline"
        >
          <ArrowLeft size={14} weight="bold" aria-hidden="true" />
          <span>Back to All Source Conflicts</span>
        </Link>
        <a
          href={`/api/v1/conflicts/${conflict.conflict_id}`}
          className="rounded-[4px] border border-[#3B4C66] bg-[#121923] px-3 py-1.5 font-mono text-xs text-[#F1F5F9] hover:border-[#F3AE5C]"
        >
          Conflict JSON
        </a>
      </div>

      {/* Conflict Header */}
      <header className="space-y-4 border-b border-[#263244] pb-6">
        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
          <span className="rounded-[4px] border border-[#F3AE5C]/40 bg-[#2A1F12] px-2.5 py-0.5 font-semibold text-[#F3AE5C]">
            {conflict.conflict_id}
          </span>
          <span
            className={`rounded-[4px] border px-2.5 py-0.5 font-semibold ${getStatusClasses(conflict.status)}`}
          >
            {formatConflictStatusLabel(conflict.status)}
          </span>
          <span className="rounded-[4px] border border-[#263244] bg-[#121923] px-2.5 py-0.5 text-[#B0BEC5]">
            {formatConflictTypeLabel(conflict.conflict_type)}
          </span>
          <span className="rounded-[4px] border border-[#263244] bg-[#121923] px-2.5 py-0.5 text-[#8FA1B3]">
            Difference Class: {conflict.nature_of_difference.replace(/_/g, " ")}
          </span>
          {conflict.subject_slug && (
            <Link
              href={`/systems/${conflict.subject_slug}`}
              className="rounded-[4px] border border-[#3B4C66] bg-[#121923] px-2.5 py-0.5 text-[#F1F5F9] hover:border-[#F3AE5C] hover:text-[#F3AE5C]"
            >
              System: {conflict.subject_name ?? conflict.subject_id}
            </Link>
          )}
        </div>

        <h1 className="font-display text-2xl font-bold tracking-tight text-[#F1F5F9] sm:text-4xl">
          {conflict.topic}
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-[#B0BEC5]">{conflict.summary}</p>
      </header>

      {/* Competing Sides & Editorial Disposition */}
      <section aria-labelledby="sides-heading" className="space-y-5">
        <h2 id="sides-heading" className="font-display text-xl font-bold text-[#F1F5F9]">
          Competing Assertions (Preserved Without Averaging)
        </h2>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-2 rounded-[4px] border border-[#263244] bg-[#121923] p-5">
            <p className="flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-[#F3AE5C]">
              <Scales size={14} weight="bold" aria-hidden="true" />
              <span>Side A · {conflict.competing_claims_side_a.label}</span>
            </p>
            <p className="text-sm leading-relaxed text-[#F1F5F9]">
              {conflict.competing_claims_side_a.statement}
            </p>
            <p className="font-mono text-xs text-[#8FA1B3]">
              Cited sources: {conflict.competing_claims_side_a.source_ids.join(", ")}
            </p>
          </div>

          <div className="space-y-2 rounded-[4px] border border-[#263244] bg-[#121923] p-5">
            <p className="flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-[#F3AE5C]">
              <WarningCircle size={14} weight="bold" aria-hidden="true" />
              <span>Side B · {conflict.competing_claims_side_b.label}</span>
            </p>
            <p className="text-sm leading-relaxed text-[#F1F5F9]">
              {conflict.competing_claims_side_b.statement}
            </p>
            <p className="font-mono text-xs text-[#8FA1B3]">
              Cited sources: {conflict.competing_claims_side_b.source_ids.join(", ")}
            </p>
          </div>
        </div>

        <div className="space-y-2 rounded-[4px] border border-[#F3AE5C]/40 bg-[#17120B] p-5">
          <p className="font-mono text-xs uppercase tracking-wider text-[#F3AE5C]">
            Current Editorial Disposition
          </p>
          <p className="text-sm leading-relaxed text-[#F1F5F9]">{conflict.editorial_disposition}</p>
          <p className="font-mono text-xs text-[#8FA1B3]">
            Last reviewed {conflict.reviewed_at} by {conflict.reviewer_id} · Resolution evidence
            IDs: {conflict.resolution_evidence_ids.join(", ") || "Pending"}
          </p>
        </div>
      </section>

      {/* Disposition Audit Trail */}
      <section aria-labelledby="history-heading" className="space-y-4">
        <h2 id="history-heading" className="font-display text-xl font-bold text-[#F1F5F9]">
          Disposition History &amp; Workflow Audit Log
        </h2>
        <p className="text-xs text-[#8FA1B3]">
          Supports auditable status progression across open, partially_resolved,
          editorially_resolved, unresolved, and superseded states—including reopen reviews without
          erasing prior dispositions.
        </p>
        <ol className="space-y-3">
          {conflict.disposition_history.map((entry, idx) => (
            <li
              key={`${entry.date}-${entry.status}-${idx}`}
              className="rounded-[4px] border border-[#263244] bg-[#121923] p-4"
            >
              <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                <span className="font-semibold text-[#F3AE5C]">{entry.date}</span>
                <span
                  className={`rounded-[4px] border px-2 py-0.5 font-semibold ${getStatusClasses(entry.status)}`}
                >
                  {formatConflictStatusLabel(entry.status)}
                </span>
                <span className="text-[#8FA1B3]">Actor: {entry.actor}</span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#F1F5F9]">{entry.note}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Linked Approved Atomic Claims */}
      <section aria-labelledby="claims-heading" className="space-y-4">
        <h2 id="claims-heading" className="font-display text-xl font-bold text-[#F1F5F9]">
          Linked Atomic Claims ({competingClaims.length})
        </h2>
        <div className="space-y-3">
          {competingClaims.map((claim) => (
            <article
              key={claim.claim_id}
              className="rounded-[4px] border border-[#263244] bg-[#121923] p-4"
            >
              <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                <span className="font-semibold text-[#F3AE5C]">{claim.claim_id}</span>
                <span className="rounded-[4px] border border-[#263244] bg-[#0B1016] px-2 py-0.5 text-[#8FA1B3]">
                  {claim.category}
                </span>
                <EvidenceBadge status={claim.evidence_status as EvidenceStatus} />
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[#F1F5F9]">{claim.object_value}</p>
              <p className="mt-1 text-xs text-[#8FA1B3]">{claim.confidence_rationale}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Linked Sources & Timeline Events */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-3">
          <h2 className="font-display text-xl font-bold text-[#F1F5F9]">
            Primary &amp; Secondary Sources ({sources.length})
          </h2>
          <div className="space-y-3">
            {sources.map((src) => (
              <article
                key={src.source_id}
                className="rounded-[4px] border border-[#263244] bg-[#121923] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                  <span className="text-[#F3AE5C]">
                    {src.source_id} · Tier {src.tier}
                  </span>
                  <span className="text-[#8FA1B3]">
                    {src.publication_date ?? "Undated"} · {src.publisher}
                  </span>
                </div>
                <p className="mt-1.5 text-sm font-semibold text-[#F1F5F9]">{src.title}</p>
                <a
                  href={src.canonical_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center gap-1 font-mono text-xs text-[#F3AE5C] hover:underline"
                >
                  <span>Open Canonical Source</span>
                  <ArrowSquareOut size={13} weight="bold" aria-hidden="true" />
                </a>
              </article>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="font-display text-xl font-bold text-[#F1F5F9]">
            Related Chronology Milestones ({relatedEvents.length})
          </h2>
          {relatedEvents.length === 0 ? (
            <p className="rounded-[4px] border border-[#263244] bg-[#121923] p-4 text-xs text-[#8FA1B3]">
              This discrepancy affects variant specification or classification metadata rather than a
              single dated timeline milestone.
            </p>
          ) : (
            <div className="space-y-3">
              {relatedEvents.map((ev) => (
                <article
                  key={ev.event_id}
                  className="rounded-[4px] border border-[#263244] bg-[#121923] p-4"
                >
                  <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                    <span className="font-semibold text-[#F3AE5C]">
                      {ev.event_date ?? "Undated"}
                    </span>
                    <span className="text-[#8FA1B3]">
                      {formatEvidenceStatusLabel(ev.evidence_status as EvidenceStatus)}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-[#F1F5F9]">{ev.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-[#B0BEC5]">{ev.summary}</p>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
