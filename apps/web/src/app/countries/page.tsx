import React from "react";
import Link from "next/link";
import { DownloadSimple } from "@phosphor-icons/react/dist/ssr";
import { getAtlasService } from "@/application/atlas-service";
import { SafeAtlasMap } from "@/components/SafeAtlasMap";

export const dynamic = "force-dynamic";

export default function CountriesPage() {
  const service = getAtlasService();
  const { coverageUniverse, countries } = service.listCountries({});

  return (
    <div className="mx-auto max-w-[1400px] space-y-8 px-4 py-10 sm:px-6">
      <header className="space-y-3 border-b border-[#263244] pb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#F3AE5C]">
            Section 8 &amp; Section 3.2 · Global Country Index &amp; Safe Public Geography
          </p>
          <div className="flex flex-wrap gap-2">
            <a
              href="/api/v1/exports/countries?format=csv"
              download
              className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#3B4C66] bg-[#121923] px-3 py-1.5 font-mono text-xs text-[#F1F5F9] hover:border-[#F3AE5C]"
            >
              <DownloadSimple size={14} weight="bold" aria-hidden="true" />
              <span>Export Countries (CSV)</span>
            </a>
            <a
              href="/api/v1/exports/countries?format=json"
              download
              className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#3B4C66] bg-[#121923] px-3 py-1.5 font-mono text-xs text-[#F1F5F9] hover:border-[#F3AE5C]"
            >
              <DownloadSimple size={14} weight="bold" aria-hidden="true" />
              <span>JSON</span>
            </a>
          </div>
        </div>

        <h1 className="font-display text-3xl font-bold tracking-tight text-[#F1F5F9] sm:text-4xl">
          Global Origin Countries &amp; Safe Historical Context Map
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-[#B0BEC5]">
          Tracks India&apos;s indigenous SAMs, bilateral origin/co-development suppliers (Soviet
          Union/Russia, Israel, United Kingdom), documented Akash export clearance (Armenia), and
          queued comparator nations without pretending the global catalogue is complete.{" "}
          <Link href="/research-gaps" className="text-[#F3AE5C] hover:underline">
            Explore Research Gap Heatmap
          </Link>{" "}
          or{" "}
          <Link href="/datasets" className="text-[#F3AE5C] hover:underline">
            Browse Public Releases
          </Link>
          .
        </p>
      </header>

      <SafeAtlasMap countries={countries} universe={coverageUniverse} />
    </div>
  );
}
