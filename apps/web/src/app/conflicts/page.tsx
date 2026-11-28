import React from "react";
import Link from "next/link";
import { DownloadSimple } from "@phosphor-icons/react/dist/ssr";
import { getAtlasService } from "@/application/atlas-service";
import { ConflictsExplorerClient } from "@/components/ConflictsExplorerClient";

export const dynamic = "force-dynamic";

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
      <header className="space-y-3 border-b border-[#263244] pb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#F3AE5C]">
            Section 23.10 · Source Conflicts &amp; Non-Averaging Reconciliations
          </p>
          <div className="flex flex-wrap gap-2">
            <a
              href="/api/v1/exports/conflicts?format=csv"
              download
              className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#3B4C66] bg-[#121923] px-3 py-1.5 font-mono text-xs text-[#F1F5F9] hover:border-[#F3AE5C]"
            >
              <DownloadSimple size={14} weight="bold" aria-hidden="true" />
              <span>Export Conflicts (CSV)</span>
            </a>
            <a
              href="/api/v1/exports/conflicts?format=json"
              download
              className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#3B4C66] bg-[#121923] px-3 py-1.5 font-mono text-xs text-[#F1F5F9] hover:border-[#F3AE5C]"
            >
              <DownloadSimple size={14} weight="bold" aria-hidden="true" />
              <span>JSON</span>
            </a>
          </div>
        </div>

        <h1 className="font-display text-3xl font-bold tracking-tight text-[#F1F5F9] sm:text-4xl">
          Source Discrepancy &amp; Conflict Explorer
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-[#B0BEC5]">
          First-class register tracking competing claims across Tier 1 government reports,
          commissioning ceremonies, unit-conversion typos, hull refit changes, and disputed combat
          or export figures. Competing values are preserved explicitly side-by-side and never
          blended into synthetic averages.{" "}
          <Link href="/evidence/coverage" className="text-[#F3AE5C] hover:underline">
            View Evidence Coverage Dashboard
          </Link>{" "}
          or{" "}
          <Link href="/methodology" className="text-[#F3AE5C] hover:underline">
            Six-Tier Source Protocol
          </Link>
          .
        </p>
      </header>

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
