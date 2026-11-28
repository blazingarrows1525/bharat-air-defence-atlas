import React from "react";
import Link from "next/link";
import { DownloadSimple } from "@phosphor-icons/react/dist/ssr";
import { getAtlasService } from "@/application/atlas-service";
import { EvidenceCoverageClient } from "@/components/EvidenceCoverageClient";

export const dynamic = "force-dynamic";

export default async function EvidenceCoveragePage({
  searchParams,
}: {
  searchParams: Promise<{ system?: string; band?: string }>;
}) {
  const sp = await searchParams;
  const service = getAtlasService();
  const { rubric, snapshots } = service.listEvidenceCoverage({});

  return (
    <div className="mx-auto max-w-[1400px] space-y-8 px-4 py-10 sm:px-6">
      <header className="space-y-3 border-b border-[#263244] pb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#F3AE5C]">
            Section 23.4 · Versioned Evidence Coverage Rubric
          </p>
          <div className="flex flex-wrap gap-2">
            <a
              href="/api/v1/exports/coverage?format=csv"
              download
              className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#3B4C66] bg-[#121923] px-3 py-1.5 font-mono text-xs text-[#F1F5F9] hover:border-[#F3AE5C]"
            >
              <DownloadSimple size={14} weight="bold" aria-hidden="true" />
              <span>Export Coverage (CSV)</span>
            </a>
            <a
              href="/api/v1/exports/coverage?format=json"
              download
              className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#3B4C66] bg-[#121923] px-3 py-1.5 font-mono text-xs text-[#F1F5F9] hover:border-[#F3AE5C]"
            >
              <DownloadSimple size={14} weight="bold" aria-hidden="true" />
              <span>JSON</span>
            </a>
          </div>
        </div>

        <h1 className="font-display text-3xl font-bold tracking-tight text-[#F1F5F9] sm:text-4xl">
          Evidence Coverage &amp; Completeness Dashboard
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-[#B0BEC5]">
          Inspect completeness across 14 evidence dimensions separately from evidence confidence,
          Tier-1 source share, freshness, and explicit hard-stop warnings.{" "}
          <Link href="/conflicts" className="text-[#F3AE5C] hover:underline">
            Explore Source Conflicts
          </Link>{" "}
          or{" "}
          <Link href="/catalogue" className="text-[#F3AE5C] hover:underline">
            Return to Verified Catalogue
          </Link>
          .
        </p>
      </header>

      <EvidenceCoverageClient
        rubric={rubric}
        snapshots={snapshots}
        initialSystemId={sp.system ?? ""}
        initialBand={sp.band ?? ""}
      />
    </div>
  );
}
