"use client";

import React, { useEffect, useRef } from "react";
import { ArrowUpRight, FilmSlate, WarningCircle, X } from "@phosphor-icons/react";
import {
  formatMediaRelationLabel,
  formatMediaRoleLabel,
  KNOWN_CONFLICTS,
  sanitizeExternalUrl,
} from "@/domain/invariants";
import type { AtomicClaimRecord } from "@/domain/types";
import { EvidenceBadge } from "./EvidenceBadge";

interface CitationDrawerProps {
  claim: AtomicClaimRecord | null;
  onClose: () => void;
}

export function CitationDrawer({ claim, onClose }: CitationDrawerProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!claim) return;
    closeButtonRef.current?.focus();
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [claim, onClose]);

  if (!claim) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="citation-drawer-title"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-xl flex-col overflow-y-auto border-l border-[#263244] bg-[#0B1016] p-6 text-[#F1F5F9] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#263244] pb-4">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-[#F3AE5C]">
              Claim Provenance · {claim.claim_id}
            </p>
            <h2
              id="citation-drawer-title"
              className="mt-1 font-display text-lg font-semibold text-[#F1F5F9]"
            >
              {claim.predicate.replace(/_/g, " ")}
            </h2>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close evidence drawer"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] border border-[#263244] bg-[#121923] text-[#F1F5F9] transition hover:border-[#F3AE5C]"
          >
            <X size={18} weight="bold" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 space-y-5">
          <div className="rounded-[4px] border border-[#263244] bg-[#121923] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <EvidenceBadge status={claim.evidence_status} />
              <span className="font-mono text-xs text-[#8FA1B3]">
                Review: {claim.review_status} · Precision: {claim.date_precision}
              </span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-[#F1F5F9]">
              {claim.object_value}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#B0BEC5]">
              Rationale: {claim.confidence_rationale}
            </p>
          </div>

          {claim.contradiction_ids.length > 0 && (
            <div className="space-y-3">
              {claim.contradiction_ids.map((cid) => {
                const cnf = KNOWN_CONFLICTS[cid];
                if (!cnf) return null;
                return (
                  <div
                    key={cid}
                    className="rounded-[4px] border border-[#F3AE5C]/40 bg-[#2A1F12]/60 p-4"
                  >
                    <div className="flex items-center gap-2 font-mono text-xs font-semibold text-[#F3AE5C]">
                      <WarningCircle size={16} weight="bold" aria-hidden="true" />
                      <span>Recorded Source Discrepancy · {cnf.conflictId}</span>
                    </div>
                    <h3 className="mt-1.5 text-sm font-semibold text-[#F1F5F9]">
                      {cnf.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#B0BEC5]">
                      {cnf.summary}
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-[#F1F5F9]">
                      Reconciliation: {cnf.resolution}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          <div>
            <h3 className="font-mono text-xs uppercase tracking-widest text-[#8FA1B3]">
              Supporting Source Records ({claim.evidence.length})
            </h3>
            <div className="mt-3 space-y-3">
              {claim.evidence.map((ev) => {
                const safeHref = ev.canonical_url
                  ? sanitizeExternalUrl(ev.canonical_url)
                  : null;
                return (
                  <article
                    key={ev.evidence_id}
                    className="rounded-[4px] border border-[#263244] bg-[#121923] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-xs text-[#F3AE5C]">
                        {ev.source_id} · Tier {ev.tier ?? "?"}
                      </span>
                      <span className="font-mono text-xs text-[#8FA1B3]">
                        Accessed {ev.accessed_date ?? "2026-11-28"}
                      </span>
                    </div>
                    <h4 className="mt-1 text-sm font-semibold text-[#F1F5F9]">
                      {ev.source_title ?? ev.source_id}
                    </h4>
                    <p className="text-xs text-[#B0BEC5]">{ev.source_publisher}</p>
                    <p className="mt-2 font-mono text-xs text-[#8FA1B3]">
                      Locator: {ev.locator}
                    </p>
                    <blockquote className="mt-2 border-l-2 border-[#E08E36] pl-3 text-xs italic leading-relaxed text-[#F1F5F9]">
                      &ldquo;{ev.excerpt}&rdquo;
                    </blockquote>
                    {safeHref && (
                      <a
                        href={safeHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-3 inline-flex items-center gap-1 font-mono text-xs text-[#F3AE5C] underline-offset-4 hover:underline"
                      >
                        <span>Open Primary Record</span>
                        <ArrowUpRight size={14} weight="bold" aria-hidden="true" />
                      </a>
                    )}
                  </article>
                );
              })}
            </div>
          </div>

          {claim.linked_media && claim.linked_media.length > 0 && (
            <div>
              <h3 className="font-mono text-xs uppercase tracking-widest text-[#8FA1B3]">
                Related Documentary Media ({claim.linked_media.length})
              </h3>
              <div className="mt-3 space-y-3">
                {claim.linked_media.map((med) => {
                  const safeMediaUrl = sanitizeExternalUrl(med.canonical_url);
                  const hasWindow = med.start_seconds !== null || med.end_seconds !== null;
                  const fmt = (sec: number) =>
                    `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;
                  return (
                    <article
                      key={med.link_id}
                      className="rounded-[4px] border border-[#263244] bg-[#121923] p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
                        <span className="inline-flex items-center gap-1 text-[#F3AE5C]">
                          <FilmSlate size={13} weight="bold" aria-hidden="true" />
                          <span>{formatMediaRoleLabel(med.evidence_role)}</span>
                        </span>
                        <span className="rounded-[4px] border border-[#3B4C66] bg-[#0B1016] px-2 py-0.5 text-[#B0BEC5]">
                          {formatMediaRelationLabel(med.relation_type)}
                          {hasWindow ? ` · ${fmt(med.start_seconds ?? 0)}–${med.end_seconds !== null ? fmt(med.end_seconds) : "end"}` : ""}
                        </span>
                      </div>
                      <h4 className="mt-1.5 text-sm font-semibold text-[#F1F5F9]">{med.title}</h4>
                      <p className="mt-1 text-xs leading-relaxed text-[#B0BEC5]">{med.rationale}</p>
                      <p className="mt-1.5 font-mono text-[11px] text-[#8FA1B3]">{med.attribution}</p>
                      {safeMediaUrl && (
                        <a
                          href={safeMediaUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-2 inline-flex items-center gap-1 font-mono text-xs text-[#F3AE5C] underline-offset-4 hover:underline"
                        >
                          <span>Open Source Media Record</span>
                          <ArrowUpRight size={14} weight="bold" aria-hidden="true" />
                        </a>
                      )}
                    </article>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
