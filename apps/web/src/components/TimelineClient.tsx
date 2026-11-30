"use client";

import React, { useState } from "react";
import { BookOpenText } from "@phosphor-icons/react";
import { formatDatePrecisionLabel } from "@/domain/invariants";
import type { AtomicClaimRecord, TimelineEventRecord } from "@/domain/types";
import { CitationDrawer } from "./CitationDrawer";
import { EvidenceBadge } from "./EvidenceBadge";

export function TimelineClient({
  events,
  claims,
  highlightEventId,
}: {
  events: TimelineEventRecord[];
  claims: AtomicClaimRecord[];
  highlightEventId?: string;
}) {
  const [serviceFilter, setServiceFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [activeClaim, setActiveClaim] = useState<AtomicClaimRecord | null>(null);

  const claimMap = new Map(claims.map((c) => [c.claim_id, c]));
  const eventTypes = Array.from(new Set(events.map((e) => e.event_type))).sort();

  const visibleEvents = events.filter((ev) => {
    if (serviceFilter !== "all" && ev.service_id !== serviceFilter) return false;
    if (typeFilter !== "all" && ev.event_type !== typeFilter) return false;
    return true;
  });

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 gap-4 rounded-[4px] border border-line bg-surface p-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <label htmlFor="tl-service" className="text-xs font-medium text-ink">
            Filter by Armed Service
          </label>
          <select
            id="tl-service"
            value={serviceFilter}
            onChange={(e) => setServiceFilter(e.target.value)}
            className="rounded-[4px] border border-line-strong bg-canvas px-3 py-2 text-sm text-ink"
          >
            <option value="all">All Services &amp; Cross-Programme Events</option>
            <option value="svc_iaf">Indian Air Force (IAF)</option>
            <option value="svc_army">Indian Army</option>
            <option value="svc_navy">Indian Navy</option>
          </select>
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="tl-type" className="text-xs font-medium text-ink">
            Filter by Milestone Type
          </label>
          <select
            id="tl-type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded-[4px] border border-line-strong bg-canvas px-3 py-2 text-sm text-ink"
          >
            <option value="all">All Milestone Types</option>
            {eventTypes.map((et) => (
              <option key={et} value={et}>
                {et.replace(/_/g, " ")}
              </option>
            ))}
          </select>
        </div>
      </div>

      {visibleEvents.length === 0 ? (
        <div
          role="status"
          className="rounded-[4px] border border-line bg-surface p-8 text-center text-sm text-ink-2"
        >
          No chronology events match the active filters. Reset filters to view all {events.length}{" "}
          milestones.
        </div>
      ) : (
        <ol className="relative space-y-4 border-l-2 border-line pl-6">
          {visibleEvents.map((ev) => {
            const firstClaim = ev.claim_ids.map((id) => claimMap.get(id)).find(Boolean) ?? null;
            const highlighted = ev.event_id === highlightEventId;
            return (
              <li
                key={ev.event_id}
                id={ev.event_id}
                className={`relative rounded-[4px] border p-5 transition ${
                  highlighted
                    ? "border-accent-line bg-surface-2"
                    : "border-line bg-surface"
                }`}
              >
                <span
                  aria-hidden="true"
                  className="absolute -left-[31px] top-6 h-3 w-3 rounded-full border-2 border-canvas bg-accent"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-semibold text-accent-ink">
                      {ev.event_date}
                    </span>
                    <span className="rounded-[4px] border border-line-strong bg-canvas px-2 py-0.5 font-mono text-[11px] text-ink-2">
                      {formatDatePrecisionLabel(ev.date_precision)}
                    </span>
                    <span className="rounded-[4px] border border-line bg-canvas px-2 py-0.5 font-mono text-[11px] uppercase text-ink-3">
                      {ev.event_type.replace(/_/g, " ")}
                    </span>
                    <EvidenceBadge status={ev.evidence_status} />
                  </div>

                  {firstClaim && (
                    <button
                      type="button"
                      onClick={() => setActiveClaim(firstClaim)}
                      className="inline-flex items-center gap-1.5 rounded-[4px] border border-accent-line/50 bg-canvas px-3 py-1 font-mono text-xs text-accent-ink hover:bg-accent hover:text-on-accent"
                    >
                      <BookOpenText size={13} weight="bold" aria-hidden="true" />
                      <span>View Citation ({ev.claim_ids.join(", ")})</span>
                    </button>
                  )}
                </div>

                <h2 className="mt-3 font-display text-lg font-semibold text-ink">
                  {ev.title}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-2">{ev.summary}</p>
              </li>
            );
          })}
        </ol>
      )}

      <CitationDrawer claim={activeClaim} onClose={() => setActiveClaim(null)} />
    </div>
  );
}
