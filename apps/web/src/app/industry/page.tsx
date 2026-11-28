import React from "react";
import Link from "next/link";
import { getAtlasService } from "@/application/atlas-service";
import { IndustryGraphClient } from "@/components/IndustryGraphClient";

export const dynamic = "force-dynamic";

export default async function IndustryPage({
  searchParams,
}: {
  searchParams: Promise<{ system?: string }>;
}) {
  const sp = await searchParams;
  const service = getAtlasService();
  const { organisations, relationships } = service.listIndustry({});
  const { systems } = service.listSystemsCatalog({ page: 1, pageSize: 50 });

  return (
    <div className="mx-auto max-w-[1400px] space-y-8 px-4 py-10 sm:px-6">
      <header className="space-y-3 border-b border-[#263244] pb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#F3AE5C]">
            Section 23.2 · Industrial Participation &amp; Supply Chain
          </p>
          <a
            href="/api/v1/exports/industry?format=json"
            download
            className="rounded-[4px] border border-[#3B4C66] bg-[#121923] px-3 py-1.5 font-mono text-xs text-[#F1F5F9] hover:border-[#F3AE5C]"
          >
            Export Industry Graph (JSON)
          </a>
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#F1F5F9] sm:text-4xl">
          Defence R&amp;D, DPSU Production &amp; Industry Graph
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-[#B0BEC5]">
          Maps government authorities, DRDO research laboratories, Defence PSUs, private Indian
          upgrade contractors, and foreign OEMs across verified contracts and historical builds,
          keeping exploratory talks and component suppliers strictly distinct from prime production.{" "}
          <Link href="/procurement" className="text-[#F3AE5C] hover:underline">
            View Procurement Swimlanes
          </Link>{" "}
          or{" "}
          <Link href="/lineage" className="text-[#F3AE5C] hover:underline">
            Lineage Explorer
          </Link>
          .
        </p>
      </header>

      <IndustryGraphClient
        organisations={organisations}
        relationships={relationships}
        systems={systems}
        initialSystemId={sp.system ?? ""}
      />
    </div>
  );
}
