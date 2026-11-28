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
      <header className="space-y-3 border-b border-[#263244] pb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#F3AE5C]">
            Section 23.3 · Approvals, Contracts, Trials &amp; Deliveries
          </p>
          <a
            href="/api/v1/exports/timeline?format=csv"
            download
            className="rounded-[4px] border border-[#3B4C66] bg-[#121923] px-3 py-1.5 font-mono text-xs text-[#F1F5F9] hover:border-[#F3AE5C]"
          >
            Export Canonical Milestones (CSV)
          </a>
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#F1F5F9] sm:text-4xl">
          SAM Procurement &amp; Lifecycle Swimlane Tracker
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-[#B0BEC5]">
          Separates Cabinet/DAC approvals, exploratory talks, signed contracts, deliveries, CAG
          audit findings, and formal foreclosures over canonical timeline events without conflating
          ordered vs delivered counts or converting nominal costs across decades.{" "}
          <Link href="/lineage" className="text-[#F3AE5C] hover:underline">
            Explore Lineage
          </Link>{" "}
          or{" "}
          <Link href="/industry" className="text-[#F3AE5C] hover:underline">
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
