import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { DownloadSimple } from "@phosphor-icons/react/dist/ssr";
import { getAtlasService } from "@/application/atlas-service";
import { SafeAtlasMap } from "@/components/SafeAtlasMap";
import { ResearchPageHeader, HeaderDownload } from "@/components/ResearchPageHeader";
import { STATIC_ROUTE_METADATA } from "@/constants/seo";
import { buildMetadata } from "@/services/seo";

export const dynamic = "force-dynamic";
export const metadata: Metadata = buildMetadata(STATIC_ROUTE_METADATA.countries);

export default function CountriesPage() {
  const service = getAtlasService();
  const { coverageUniverse, countries } = service.listCountries({});

  return (
    <div className="mx-auto max-w-[1400px] space-y-8 px-4 py-10 sm:px-6">
      <ResearchPageHeader
        title="Countries"
        lede="India's own systems, the countries that supplied or co-developed others, the export customer for Akash, and comparator nations. The list is not a complete global catalogue, and the map is coarse by design."
        related={<>Related: <Link href="/research-gaps" className="text-accent-ink underline underline-offset-4">research gaps</Link> and <Link href="/datasets" className="text-accent-ink underline underline-offset-4">dataset releases</Link>.</>}
        actions={<><HeaderDownload href="/api/v1/exports/countries?format=csv"><DownloadSimple size={15} weight="bold" aria-hidden="true" /><span>Download CSV</span></HeaderDownload><HeaderDownload href="/api/v1/exports/countries?format=json"><DownloadSimple size={15} weight="bold" aria-hidden="true" /><span>JSON</span></HeaderDownload></>}
      />

      <SafeAtlasMap countries={countries} universe={coverageUniverse} />
    </div>
  );
}
