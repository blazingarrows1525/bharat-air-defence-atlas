import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { DownloadSimple } from "@phosphor-icons/react/dist/ssr";
import { getAtlasService } from "@/application/atlas-service";
import { EvidenceCoverageClient } from "@/components/EvidenceCoverageClient";
import { STATIC_ROUTE_METADATA } from "@/constants/seo";
import { buildMetadata } from "@/services/seo";

export const dynamic = "force-dynamic";
export const metadata: Metadata = buildMetadata(STATIC_ROUTE_METADATA.evidenceCoverage);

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
      <header className="space-y-3 border-b border-line pb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-accent-ink">
            Evidence &amp; Data · Versioned coverage rubric
          </p>
          <div className="flex flex-wrap gap-2">
            <a
              href="/api/v1/exports/coverage?format=csv"
              download
              className="inline-flex items-center gap-1.5 rounded-[4px] border border-line-strong bg-surface px-3 py-1.5 font-mono text-xs text-ink hover:border-accent-line"
            >
              <DownloadSimple size={14} weight="bold" aria-hidden="true" />
              <span>Export Coverage (CSV)</span>
            </a>
            <a
              href="/api/v1/exports/coverage?format=json"
              download
              className="inline-flex items-center gap-1.5 rounded-[4px] border border-line-strong bg-surface px-3 py-1.5 font-mono text-xs text-ink hover:border-accent-line"
            >
              <DownloadSimple size={14} weight="bold" aria-hidden="true" />
              <span>JSON</span>
            </a>
          </div>
        </div>

        <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          Evidence Coverage &amp; Completeness Dashboard
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-ink-2">
          Inspect completeness across 14 evidence dimensions separately from evidence confidence,
          Tier-1 source share, freshness, and explicit hard-stop warnings.{" "}
          <Link href="/conflicts" className="text-accent-ink hover:underline">
            Explore Source Conflicts
          </Link>{" "}
          or{" "}
          <Link href="/catalogue" className="text-accent-ink hover:underline">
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
