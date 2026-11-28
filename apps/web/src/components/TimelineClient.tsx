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
      <div className="grid grid-cols-1 gap-4 rounded-[4px] border border-[#263244] bg-[#121923] p-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <label htmlFor="tl-service" className="text-xs font-medium text-[#F1F5F9]">
            Filter by Armed Service
          </label>
          <select
            id="tl-service"
            value={serviceFilter}
            onChange={(e) => setServiceFilter(e.target.value)}
            className="rounded-[4px] border border-[#3B4C66] bg-[#0B1016] px-3 py-2 text-sm text-[#F1F5F9]"
          >
            <option value="all">All Services &amp; Cross-Programme Events</option>
            <option value="svc_iaf">Indian Air Force (IAF)</option>
            <option value="svc_army">Indian Army</option>
            <option value="svc_navy">Indian Navy</option>
          </select>
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="tl-type" className="text-xs font-medium text-[#F1F5F9]">
            Filter by Milestone Type
          </label>
          <select
            id="tl-type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded-[4px] border border-[#3B4C66] bg-[#0B1016] px-3 py-2 text-sm text-[#F1F5F9]"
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
          className="rounded-[4px] border border-[#263244] bg-[#121923] p-8 text-center text-sm text-[#B0BEC5]"
        >
          No chronology events match the active filters. Reset filters to view all {events.length}{" "}
          milestones.
        </div>
      ) : (
        <ol className="relative space-y-4 border-l-2 border-[#263244] pl-6">
          {visibleEvents.map((ev) => {
            const firstClaim = ev.claim_ids.map((id) => claimMap.get(id)).find(Boolean) ?? null;
            const highlighted = ev.event_id === highlightEventId;
            return (
              <li
                key={ev.event_id}
                id={ev.event_id}
                className={`relative rounded-[4px] border p-5 transition ${
                  highlighted
                    ? "border-[#F3AE5C] bg-[#172130]"
                    : "border-[#263244] bg-[#121923]"
                }`}
              >
                <span
                  aria-hidden="true"
                  className="absolute -left-[31px] top-6 h-3 w-3 rounded-full border-2 border-[#0B1016] bg-[#E08E36]"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-semibold text-[#F3AE5C]">
                      {ev.event_date}
                    </span>
                    <span className="rounded-[4px] border border-[#3B4C66] bg-[#0B1016] px-2 py-0.5 font-mono text-[11px] text-[#B0BEC5]">
                      {formatDatePrecisionLabel(ev.date_precision)}
                    </span>
                    <span className="rounded-[4px] border border-[#263244] bg-[#0B1016] px-2 py-0.5 font-mono text-[11px] uppercase text-[#8FA1B3]">
                      {ev.event_type.replace(/_/g, " ")}
                    </span>
                    <EvidenceBadge status={ev.evidence_status} />
                  </div>

                  {firstClaim && (
                    <button
                      type="button"
                      onClick={() => setActiveClaim(firstClaim)}
                      className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#F3AE5C]/50 bg-[#0B1016] px-3 py-1 font-mono text-xs text-[#F3AE5C] hover:bg-[#E08E36] hover:text-[#0B1016]"
                    >
                      <BookOpenText size={13} weight="bold" aria-hidden="true" />
                      <span>View Citation ({ev.claim_ids.join(", ")})</span>
                    </button>
                  )}
                </div>

                <h2 className="mt-3 font-display text-lg font-semibold text-[#F1F5F9]">
                  {ev.title}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-[#B0BEC5]">{ev.summary}</p>
              </li>
            );
          })}
        </ol>
      )}

      <CitationDrawer claim={activeClaim} onClose={() => setActiveClaim(null)} />
    </div>
  );
}
