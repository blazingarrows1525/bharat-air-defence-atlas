import React from "react";
import { getAtlasService } from "@/application/atlas-service";
import { SourcesClient } from "@/components/SourcesClient";

export const dynamic = "force-dynamic";

export default function SourcesPage() {
  const atlas = getAtlasService();
  const sources = atlas.listSources({}).sources;
  const dossier = atlas.getSystemDossier("akash");

  return (
    <div className="mx-auto max-w-[1400px] space-y-8 px-4 py-10 sm:px-6">
      <div className="max-w-3xl space-y-3">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#F3AE5C]">
          Research Library &amp; Source Explorer
        </p>
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#F1F5F9] sm:text-4xl">
          Verified Primary &amp; Secondary Bibliography ({sources.length})
        </h1>
        <p className="text-sm leading-relaxed text-[#B0BEC5]">
          Inspect bibliographic details, rights disclosures, retrieval dates, and reverse-click any
          claim ID to read the exact verbatim excerpt linked to each source.
        </p>
      </div>

      <SourcesClient sources={sources} claims={dossier?.claims ?? []} />
    </div>
  );
}
