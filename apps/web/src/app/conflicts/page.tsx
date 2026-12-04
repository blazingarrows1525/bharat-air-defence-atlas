import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { DownloadSimple } from "@phosphor-icons/react/dist/ssr";
import { getAtlasService } from "@/application/atlas-service";
import { ConflictsExplorerClient } from "@/components/ConflictsExplorerClient";
import { ResearchPageHeader, HeaderDownload } from "@/components/ResearchPageHeader";
import { STATIC_ROUTE_METADATA } from "@/constants/seo";
import { buildMetadata } from "@/services/seo";

export const dynamic = "force-dynamic";
export const metadata: Metadata = buildMetadata(STATIC_ROUTE_METADATA.conflicts);

export default async function ConflictsPage({
  searchParams,
}: {
  searchParams: Promise<{ subject?: string; status?: string; type?: string }>;
}) {
  const sp = await searchParams;
  const service = getAtlasService();
  const { conflicts } = service.listConflicts({});
  const { systems } = service.listSystemsCatalog({ page: 1, pageSize: 50 });

  return (
    <div className="mx-auto max-w-[1400px] space-y-8 px-4 py-10 sm:px-6">
      <ResearchPageHeader
        title="Where sources disagree"
        lede="Claims on which credible sources give different values, kept side by side with each source. Nothing is averaged, and each conflict says how it was handled."
        related={<>Related: <Link href="/evidence/coverage" className="text-accent-ink underline underline-offset-4">evidence coverage</Link> and <Link href="/methodology" className="text-accent-ink underline underline-offset-4">the six-tier source method</Link>.</>}
        actions={<><HeaderDownload href="/api/v1/exports/conflicts?format=csv"><DownloadSimple size={15} weight="bold" aria-hidden="true" /><span>Download CSV</span></HeaderDownload><HeaderDownload href="/api/v1/exports/conflicts?format=json"><DownloadSimple size={15} weight="bold" aria-hidden="true" /><span>JSON</span></HeaderDownload></>}
      />

      <ConflictsExplorerClient
        conflicts={conflicts}
        systems={systems}
        initialSubjectId={sp.subject ?? ""}
        initialStatus={sp.status ?? ""}
        initialType={sp.type ?? ""}
      />
    </div>
  );
}
