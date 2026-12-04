import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { DownloadSimple } from "@phosphor-icons/react/dist/ssr";
import { getAtlasService } from "@/application/atlas-service";
import { ResearchGapsClient } from "@/components/ResearchGapsClient";
import { ResearchPageHeader, HeaderDownload } from "@/components/ResearchPageHeader";
import { STATIC_ROUTE_METADATA } from "@/constants/seo";
import { buildMetadata } from "@/services/seo";

export const dynamic = "force-dynamic";
export const metadata: Metadata = buildMetadata(STATIC_ROUTE_METADATA.researchGaps);

export default function ResearchGapsPage() {
  const service = getAtlasService();
  const { coverageUniverse, gaps, countryByDecade, categoryByDecade } = service.listResearchGaps({});
  const { countries } = service.listCountries({});

  return (
    <div className="mx-auto max-w-[1400px] space-y-8 px-4 py-10 sm:px-6">
      <ResearchPageHeader
        title="Research gaps"
        lede="What is not yet publicly documented for each system and country, measured against a fixed list of what the archive aims to cover."
        related={<>Related: <Link href="/countries" className="text-accent-ink underline underline-offset-4">countries</Link> and <Link href="/evidence/coverage" className="text-accent-ink underline underline-offset-4">per-system coverage</Link>.</>}
        actions={<><HeaderDownload href="/api/v1/exports/research_gaps?format=csv"><DownloadSimple size={15} weight="bold" aria-hidden="true" /><span>Download CSV</span></HeaderDownload><HeaderDownload href="/api/v1/exports/research_gaps?format=jsonl"><DownloadSimple size={15} weight="bold" aria-hidden="true" /><span>JSONL</span></HeaderDownload></>}
      />

      <ResearchGapsClient
        coverageUniverse={coverageUniverse}
        countries={countries}
        gaps={gaps}
        countryByDecade={countryByDecade}
        categoryByDecade={categoryByDecade}
      />
    </div>
  );
}
