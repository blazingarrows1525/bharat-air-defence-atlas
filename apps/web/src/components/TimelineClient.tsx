"use client";

import React, { useState } from "react";
import { BookOpenText } from "@phosphor-icons/react";
import { formatDatePrecisionLabel } from "@/domain/invariants";
import type { AtomicClaimRecord, TimelineEventRecord } from "@/domain/types";
import { CitationDrawer } from "./CitationDrawer";
import { EvidenceBadge } from "./EvidenceBadge";
import { PhoneFirstSet } from "./PhoneFirstSet";
import { phoneExtra } from "./phone-first-set";

/** Events shown per decade on phones before "Show all" (NP-13). */
const PHONE_FIRST_SET = 4;

const SERVICES: Array<{ value: string; label: string }> = [
  { value: "all", label: "All services and cross-programme events" },
  { value: "svc_iaf", label: "Indian Air Force" },
  { value: "svc_army", label: "Indian Army" },
  { value: "svc_navy", label: "Indian Navy" },
];

function sentence(token: string): string {
  const s = token.replace(/_/g, " ");
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Decade label for an ISO-ish date ("1965-09-08", "1968", "2014-02"). */
function decadeOf(date: string): string {
  const year = Number(date.slice(0, 4));
  return Number.isFinite(year) ? `${Math.floor(year / 10) * 10}s` : "Undated";
}

/**
 * Slice F10: the chronology as a reading list grouped by decade (date column, event, source),
 * replacing a stack of boxed cards. Anchors (#event_id) and the highlight parameter are kept.
 */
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

  const decades: Array<{ decade: string; events: TimelineEventRecord[] }> = [];
  for (const ev of visibleEvents) {
    const d = decadeOf(ev.event_date);
    const last = decades[decades.length - 1];
    if (last && last.decade === d) last.events.push(ev);
    else decades.push({ decade: d, events: [ev] });
  }

  return (
    <div className="space-y-10">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:max-w-4xl">
        <div className="flex flex-col gap-2">
          <label htmlFor="tl-service" className="text-sm font-medium text-ink">
            Service
          </label>
          <select
            id="tl-service"
            value={serviceFilter}
            onChange={(e) => setServiceFilter(e.target.value)}
            className="rounded-[4px] border border-line-strong bg-canvas px-3 py-2 text-[15px] text-ink"
          >
            {SERVICES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="tl-type" className="text-sm font-medium text-ink">
            Event type
          </label>
          <select
            id="tl-type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded-[4px] border border-line-strong bg-canvas px-3 py-2 text-[15px] text-ink"
          >
            <option value="all">All event types</option>
            {eventTypes.map((et) => (
              <option key={et} value={et}>
                {sentence(et)}
              </option>
            ))}
          </select>
        </div>
      </div>

      <p role="status" className="text-sm text-ink-3">
        {visibleEvents.length === events.length
          ? `${events.length} events`
          : `${visibleEvents.length} of ${events.length} events match the filters`}
      </p>

      {decades.length > 1 && (
        <nav aria-label="Jump to decade" className="flex flex-wrap gap-2">
          {decades.map(({ decade, events: list }) => (
            <a
              key={decade}
              href={`#era-${decade}`}
              className="rounded-[4px] border border-line bg-surface px-2.5 py-1 font-mono text-xs text-ink-2 transition hover:border-accent-line hover:text-accent-ink"
            >
              {decade} ({list.length})
            </a>
          ))}
        </nav>
      )}

      {visibleEvents.length === 0 ? (
        <p className="max-w-[65ch] text-[15px] leading-relaxed text-ink-2">
          No event matches both filters. Choose &ldquo;All services&rdquo; or &ldquo;All event types&rdquo; to see the
          full chronology.
        </p>
      ) : (
        <div className="space-y-9">
          {decades.map(({ decade, events: list }) => (
            <section key={decade} aria-labelledby={`era-${decade}`}>
              <h2
                id={`era-${decade}`}
                className="flex scroll-mt-28 items-baseline gap-3 border-b-2 border-ink pb-2 font-display text-2xl font-bold text-ink"
              >
                {decade}
                <span className="font-sans text-sm font-normal text-ink-3">
                  {list.length} {list.length === 1 ? "event" : "events"}
                </span>
              </h2>
              <PhoneFirstSet
                as="ol"
                className="divide-y divide-line"
                total={list.length}
                firstSet={PHONE_FIRST_SET}
                noun={`events from the ${decade}`}
                forceOpen={Boolean(highlightEventId) && list.some((e) => e.event_id === highlightEventId)}
              >
                {list.map((ev, index) => {
                  const firstClaim = ev.claim_ids.map((id) => claimMap.get(id)).find(Boolean) ?? null;
                  const highlighted = ev.event_id === highlightEventId;
                  return (
                    <li
                      key={ev.event_id}
                      id={ev.event_id}
                      {...phoneExtra(index, PHONE_FIRST_SET)}
                      className={`atlas-hover-row grid scroll-mt-28 grid-cols-1 gap-x-8 gap-y-2 py-4 sm:grid-cols-[10rem_minmax(0,1fr)] ${
                        highlighted ? "bg-accent-tint px-4" : ""
                      }`}
                    >
                      <div className="space-y-1">
                        <p className="font-mono text-[15px] font-semibold text-accent-ink">{ev.event_date}</p>
                        <p className="text-[13px] text-ink-3">{formatDatePrecisionLabel(ev.date_precision)}</p>
                      </div>
                      <div className="max-w-[72ch] space-y-2">
                        <h3 className="font-display text-lg font-semibold leading-snug text-ink">{ev.title}</h3>
                        <p className="text-[15px] leading-relaxed text-ink-2">{ev.summary}</p>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 text-[13px] text-ink-3">
                          <span>{sentence(ev.event_type)}</span>
                          <EvidenceBadge status={ev.evidence_status} />
                          {firstClaim && (
                            <button
                              type="button"
                              onClick={() => setActiveClaim(firstClaim)}
                              className="inline-flex items-center gap-1.5 text-accent-ink underline underline-offset-4 hover:decoration-2"
                            >
                              <BookOpenText size={14} weight="bold" aria-hidden="true" />
                              <span>
                                Read the cited claim{ev.claim_ids.length > 1 ? ` (${ev.claim_ids.length})` : ""}
                              </span>
                            </button>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </PhoneFirstSet>
            </section>
          ))}
        </div>
      )}

      <CitationDrawer claim={activeClaim} onClose={() => setActiveClaim(null)} />
    </div>
  );
}
