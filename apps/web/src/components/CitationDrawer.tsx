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
        className="flex h-full w-full max-w-xl flex-col overflow-y-auto border-l border-line bg-canvas p-6 text-ink shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line pb-4">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-accent-ink">
              Claim Provenance · {claim.claim_id}
            </p>
            <h2
              id="citation-drawer-title"
              className="mt-1 font-display text-lg font-semibold text-ink"
            >
              {claim.predicate.replace(/_/g, " ")}
            </h2>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close evidence drawer"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] border border-line bg-surface text-ink transition hover:border-accent-line"
          >
            <X size={18} weight="bold" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 space-y-5">
          <div className="rounded-[4px] border border-line bg-surface p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <EvidenceBadge status={claim.evidence_status} />
              <span className="font-mono text-xs text-ink-3">
                Review: {claim.review_status} · Precision: {claim.date_precision}
              </span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-ink">
              {claim.object_value}
            </p>
            <p className="mt-2 text-sm leading-relaxed text-ink-2">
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
                    className="rounded-[4px] border border-accent-line/40 bg-accent-tint/60 p-4"
                  >
                    <div className="flex items-center gap-2 font-mono text-xs font-semibold text-accent-ink">
                      <WarningCircle size={16} weight="bold" aria-hidden="true" />
                      <span>Recorded Source Discrepancy · {cnf.conflictId}</span>
                    </div>
                    <h3 className="mt-1.5 text-sm font-semibold text-ink">
                      {cnf.title}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-ink-2">
                      {cnf.summary}
                    </p>
                    <p className="mt-2 text-sm leading-relaxed text-ink">
                      Reconciliation: {cnf.resolution}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          <div>
            <h3 className="font-mono text-xs uppercase tracking-widest text-ink-3">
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
                    className="rounded-[4px] border border-line bg-surface p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-xs text-accent-ink">
                        {ev.source_id} · Tier {ev.tier ?? "?"}
                      </span>
                      <span className="font-mono text-xs text-ink-3">
                        Accessed {ev.accessed_date ?? "2026-11-28"}
                      </span>
                    </div>
                    <h4 className="mt-1 text-sm font-semibold text-ink">
                      {ev.source_title ?? ev.source_id}
                    </h4>
                    <p className="text-xs text-ink-2">{ev.source_publisher}</p>
                    <p className="mt-2 font-mono text-xs text-ink-3">
                      Locator: {ev.locator}
                    </p>
                    <blockquote className="mt-2 border-l-2 border-accent-edge pl-3 text-sm italic leading-relaxed text-ink">
                      &ldquo;{ev.excerpt}&rdquo;
                    </blockquote>
                    {safeHref && (
                      <a
                        href={safeHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-3 inline-flex items-center gap-1 font-mono text-xs text-accent-ink underline-offset-4 hover:underline"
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
              <h3 className="font-mono text-xs uppercase tracking-widest text-ink-3">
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
                      className="rounded-[4px] border border-line bg-surface p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
                        <span className="inline-flex items-center gap-1 text-accent-ink">
                          <FilmSlate size={13} weight="bold" aria-hidden="true" />
                          <span>{formatMediaRoleLabel(med.evidence_role)}</span>
                        </span>
                        <span className="rounded-[4px] border border-line-strong bg-canvas px-2 py-0.5 text-ink-2">
                          {formatMediaRelationLabel(med.relation_type)}
                          {hasWindow ? ` · ${fmt(med.start_seconds ?? 0)}–${med.end_seconds !== null ? fmt(med.end_seconds) : "end"}` : ""}
                        </span>
                      </div>
                      <h4 className="mt-1.5 text-sm font-semibold text-ink">{med.title}</h4>
                      <p className="mt-1 text-sm leading-relaxed text-ink-2">{med.rationale}</p>
                      <p className="mt-1.5 font-mono text-[11px] text-ink-3">{med.attribution}</p>
                      {safeMediaUrl && (
                        <a
                          href={safeMediaUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-2 inline-flex items-center gap-1 font-mono text-xs text-accent-ink underline-offset-4 hover:underline"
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
