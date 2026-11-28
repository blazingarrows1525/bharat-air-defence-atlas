import React from "react";
import Link from "next/link";
import { getAtlasService } from "@/application/atlas-service";
import { LineageExplorerClient } from "@/components/LineageExplorerClient";
import type { SourceRecord } from "@/domain/types";

export const dynamic = "force-dynamic";

export default async function LineagePage({
  searchParams,
}: {
  searchParams: Promise<{ entity?: string; includeDisputed?: string }>;
}) {
  const sp = await searchParams;
  const service = getAtlasService();
  const { edges } = service.listLineage({ includeDisputed: true });
  const { systems } = service.listSystemsCatalog({ page: 1, pageSize: 50 });
  const { sources } = service.listSources({});

  const sourcesById: Record<string, SourceRecord> = {};
  for (const s of sources) sourcesById[s.source_id] = s;

  return (
    <div className="mx-auto max-w-[1400px] space-y-8 px-4 py-10 sm:px-6">
      <header className="space-y-3 border-b border-[#263244] pb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#F3AE5C]">
            Section 23.1 · Directed Programme &amp; Variant Relationships
          </p>
          <a
            href="/api/v1/exports/lineage?format=json"
            download
            className="rounded-[4px] border border-[#3B4C66] bg-[#121923] px-3 py-1.5 font-mono text-xs text-[#F1F5F9] hover:border-[#F3AE5C]"
          >
            Export Verified Lineage (JSON)
          </a>
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#F1F5F9] sm:text-4xl">
          SAM Family &amp; Technology Lineage Explorer
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-[#B0BEC5]">
          Inspect explicitly source-cited derivation, variant, naval adaptation, shared IGMDP
          programme, and procurement substitution links. Explore cleanly with interactive SVG
          mapping, chronology, or accessible tabular records without requiring 3D/WebGL.{" "}
          <Link href="/procurement" className="text-[#F3AE5C] hover:underline">
            Jump to Procurement Swimlanes
          </Link>{" "}
          or{" "}
          <Link href="/industry" className="text-[#F3AE5C] hover:underline">
            Defence Industry Graph
          </Link>
          .
        </p>
      </header>

      <LineageExplorerClient
        allEdges={edges}
        systems={systems}
        sourcesById={sourcesById}
        initialEntity={sp.entity ?? ""}
        initialIncludeDisputed={sp.includeDisputed === "true"}
      />
    </div>
  );
}
