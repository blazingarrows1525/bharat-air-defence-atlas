import React from "react";
import Link from "next/link";
import { getAtlasService } from "@/application/atlas-service";
import { ProcurementTrackerClient } from "@/components/ProcurementTrackerClient";

export const dynamic = "force-dynamic";

export default async function ProcurementPage({
  searchParams,
}: {
  searchParams: Promise<{ system?: string }>;
}) {
  const sp = await searchParams;
  const service = getAtlasService();
  const { milestones } = service.listProcurement({});
  const { systems } = service.listSystemsCatalog({ page: 1, pageSize: 50 });

  return (
    <div className="mx-auto max-w-[1400px] space-y-8 px-4 py-10 sm:px-6">
      <header className="space-y-3 border-b border-line pb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-accent-ink">
            Section 23.3 · Approvals, Contracts, Trials &amp; Deliveries
          </p>
          <a
            href="/api/v1/exports/timeline?format=csv"
            download
            className="rounded-[4px] border border-line-strong bg-surface px-3 py-1.5 font-mono text-xs text-ink hover:border-accent-line"
          >
            Export Canonical Milestones (CSV)
          </a>
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          SAM Procurement &amp; Lifecycle Swimlane Tracker
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-ink-2">
          Separates Cabinet/DAC approvals, exploratory talks, signed contracts, deliveries, CAG
          audit findings, and formal foreclosures over canonical timeline events without conflating
          ordered vs delivered counts or converting nominal costs across decades.{" "}
          <Link href="/lineage" className="text-accent-ink hover:underline">
            Explore Lineage
          </Link>{" "}
          or{" "}
          <Link href="/industry" className="text-accent-ink hover:underline">
            Defence Industry Graph
          </Link>
          .
        </p>
      </header>

      <ProcurementTrackerClient
        milestones={milestones}
        systems={systems}
        initialSystemId={sp.system ?? ""}
      />
    </div>
  );
}
