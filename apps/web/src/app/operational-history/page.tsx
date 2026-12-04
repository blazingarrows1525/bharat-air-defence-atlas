import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { getAtlasService } from "@/application/atlas-service";
import { OperationalHistoryClient } from "@/components/OperationalHistoryClient";
import { STATIC_ROUTE_METADATA } from "@/constants/seo";
import { buildMetadata } from "@/services/seo";

export const dynamic = "force-dynamic";
export const metadata: Metadata = buildMetadata(STATIC_ROUTE_METADATA.operationalHistory);

export default function OperationalHistoryPage() {
  const atlas = getAtlasService();
  const events = atlas.listTimeline({}).events;
  const claims = atlas.listAllApprovedClaims();
  const conflicts = atlas.listConflicts({}).conflicts;

  const eventsById = Object.fromEntries(events.map((e) => [e.event_id, e]));
  const claimsById = Object.fromEntries(claims.map((c) => [c.claim_id, c]));
  const conflictsById = Object.fromEntries(conflicts.map((c) => [c.conflict_id, c]));

  return (
    <div className="mx-auto max-w-[1400px] space-y-8 px-4 py-10 sm:px-6">
      <header className="space-y-3 border-b border-line pb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-accent-ink">
            History · Source-linked narrative
          </p>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/timeline"
              className="rounded-[4px] border border-line-strong bg-surface px-3 py-1.5 font-mono text-xs text-accent-ink hover:border-accent-line"
            >
              Full Chronology ({events.length} Events)
            </Link>
            <Link
              href="/conflicts"
              className="rounded-[4px] border border-line-strong bg-surface px-3 py-1.5 font-mono text-xs text-ink hover:border-accent-line"
            >
              Source Conflicts ({conflicts.length})
            </Link>
          </div>
        </div>

        <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          Six Decades of Exercises, Crises &amp; Disputed Claims
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-ink-2">
          Editorial narrative tracing India&apos;s surface-to-air operational milestones from 1965 S-75
          engagements to May 2025 Operation SINDOOR and February 2026 field firings, pairing every
          pull-quote with its underlying claim status and preserved conflict caveats.
        </p>
      </header>

      <OperationalHistoryClient
        eventsById={eventsById}
        claimsById={claimsById}
        conflictsById={conflictsById}
      />
    </div>
  );
}
