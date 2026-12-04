import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { getAtlasService } from "@/application/atlas-service";
import { ProcurementTrackerClient } from "@/components/ProcurementTrackerClient";
import { ResearchPageHeader, HeaderDownload } from "@/components/ResearchPageHeader";
import { STATIC_ROUTE_METADATA } from "@/constants/seo";
import { buildMetadata } from "@/services/seo";

export const dynamic = "force-dynamic";
export const metadata: Metadata = buildMetadata(STATIC_ROUTE_METADATA.procurement);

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
      <ResearchPageHeader
        title="Procurement and service life"
        lede="Approvals, contracts, trials, deliveries and retirements for each system, kept as separate events. Ordered and delivered numbers are never added together, and rupee costs stay in the year they were reported."
        related={<>Related: <Link href="/lineage" className="text-accent-ink underline underline-offset-4">lineage</Link> and <Link href="/industry" className="text-accent-ink underline underline-offset-4">the defence industry graph</Link>.</>}
        actions={<HeaderDownload href="/api/v1/exports/timeline?format=csv">Download milestones (CSV)</HeaderDownload>}
      />

      <ProcurementTrackerClient
        milestones={milestones}
        systems={systems}
        initialSystemId={sp.system ?? ""}
      />
    </div>
  );
}
