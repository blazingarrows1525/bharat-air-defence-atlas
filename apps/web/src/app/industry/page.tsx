import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { getAtlasService } from "@/application/atlas-service";
import { IndustryGraphClient } from "@/components/IndustryGraphClient";
import { STATIC_ROUTE_METADATA } from "@/constants/seo";
import { buildMetadata } from "@/services/seo";

export const dynamic = "force-dynamic";
export const metadata: Metadata = buildMetadata(STATIC_ROUTE_METADATA.industry);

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
      <header className="space-y-3 border-b border-line pb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-accent-ink">
            History · Industrial participation
          </p>
          <a
            href="/api/v1/exports/industry?format=json"
            download
            className="rounded-[4px] border border-line-strong bg-surface px-3 py-1.5 font-mono text-xs text-ink hover:border-accent-line"
          >
            Export Industry Graph (JSON)
          </a>
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          Defence R&amp;D, DPSU Production &amp; Industry Graph
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-ink-2">
          Maps government authorities, DRDO research laboratories, Defence PSUs, private Indian
          upgrade contractors, and foreign OEMs across verified contracts and historical builds,
          keeping exploratory talks and component suppliers strictly distinct from prime production.{" "}
          <Link href="/procurement" className="text-accent-ink hover:underline">
            View Procurement Swimlanes
          </Link>{" "}
          or{" "}
          <Link href="/lineage" className="text-accent-ink hover:underline">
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
