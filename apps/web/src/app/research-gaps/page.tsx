import React from "react";
import Link from "next/link";
import { DownloadSimple } from "@phosphor-icons/react/dist/ssr";
import { getAtlasService } from "@/application/atlas-service";
import { ResearchGapsClient } from "@/components/ResearchGapsClient";

export const dynamic = "force-dynamic";

export default function ResearchGapsPage() {
  const service = getAtlasService();
  const { coverageUniverse, gaps, countryByDecade, categoryByDecade } = service.listResearchGaps({});
  const { countries } = service.listCountries({});

  return (
    <div className="mx-auto max-w-[1400px] space-y-8 px-4 py-10 sm:px-6">
      <header className="space-y-3 border-b border-[#263244] pb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#F3AE5C]">
            Section 23.6 · Versioned CoverageUniverse &amp; Research Gap Intelligence
          </p>
          <div className="flex flex-wrap gap-2">
            <a
              href="/api/v1/exports/research_gaps?format=csv"
              download
              className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#3B4C66] bg-[#121923] px-3 py-1.5 font-mono text-xs text-[#F1F5F9] hover:border-[#F3AE5C]"
            >
              <DownloadSimple size={14} weight="bold" aria-hidden="true" />
              <span>Export Gaps (CSV)</span>
            </a>
            <a
              href="/api/v1/exports/research_gaps?format=jsonl"
              download
              className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#3B4C66] bg-[#121923] px-3 py-1.5 font-mono text-xs text-[#F1F5F9] hover:border-[#F3AE5C]"
            >
              <DownloadSimple size={14} weight="bold" aria-hidden="true" />
              <span>JSONL</span>
            </a>
          </div>
        </div>

        <h1 className="font-display text-3xl font-bold tracking-tight text-[#F1F5F9] sm:text-4xl">
          Research Gap Heatmap &amp; Batch Planning Register
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-[#B0BEC5]">
          Exposes documented gaps, unverified backlog items, and missing public media or
          primary-source disclosures against a locked CoverageUniverse denominator.{" "}
          <Link href="/countries" className="text-[#F3AE5C] hover:underline">
            Explore Global Country Profiles
          </Link>{" "}
          or{" "}
          <Link href="/evidence/coverage" className="text-[#F3AE5C] hover:underline">
            Inspect Per-System Coverage Rubric
          </Link>
          .
        </p>
      </header>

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
