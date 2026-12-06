import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { getAtlasService, getSharedAtlasRepository } from "@/application/atlas-service";
import { LineageExplorerClient } from "@/components/LineageExplorerClient";
import { STATIC_ROUTE_METADATA } from "@/constants/seo";
import type { SourceRecord } from "@/domain/types";
import { ResearchPageHeader, HeaderDownload } from "@/components/ResearchPageHeader";
import { buildMetadata } from "@/services/seo";

export const dynamic = "force-dynamic";
export const metadata: Metadata = buildMetadata(STATIC_ROUTE_METADATA.lineage);

export default async function LineagePage({
  searchParams,
}: {
  searchParams: Promise<{ entity?: string; includeDisputed?: string }>;
}) {
  const sp = await searchParams;
  const service = getAtlasService();
  const { edges } = service.listLineage({ includeDisputed: true });
  const { systems } = service.listSystemsCatalog({ page: 1, pageSize: 50 });
  const variants = getSharedAtlasRepository().listAllVariants();
  const { sources } = service.listSources({});

  const sourcesById: Record<string, SourceRecord> = {};
  for (const s of sources) sourcesById[s.source_id] = s;

  return (
    <div className="mx-auto max-w-[1400px] space-y-8 px-4 py-10 sm:px-6">
      <ResearchPageHeader
        title="Lineage"
        lede="How the systems descend from, adapt or replace one another. Every link cites its source, and disputed links stay hidden until you ask for them."
        related={<>Related: <Link href="/procurement" className="text-accent-ink underline underline-offset-4">procurement and service life</Link> and <Link href="/industry" className="text-accent-ink underline underline-offset-4">the defence industry graph</Link>.</>}
        actions={<HeaderDownload href="/api/v1/exports/lineage?format=json">Download lineage (JSON)</HeaderDownload>}
      />

      <LineageExplorerClient
        allEdges={edges}
        systems={systems}
        variants={variants}
        sourcesById={sourcesById}
        initialEntity={sp.entity ?? ""}
        initialIncludeDisputed={sp.includeDisputed === "true"}
      />
    </div>
  );
}
