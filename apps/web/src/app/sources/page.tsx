import React from "react";
import { getAtlasService } from "@/application/atlas-service";
import { SourcesClient } from "@/components/SourcesClient";
import { ResearchPageHeader } from "@/components/ResearchPageHeader";

export const dynamic = "force-dynamic";

export default function SourcesPage() {
  const atlas = getAtlasService();
  const sources = atlas.listSources({}).sources;
  const approvedClaims = atlas.listAllApprovedClaims();

  return (
    <div className="mx-auto max-w-[1400px] space-y-8 px-4 py-10 sm:px-6">
      <ResearchPageHeader
        title="Sources"
        lede="The documents behind every claim in the archive, grouped by evidence tier. Open a source to read the claims that cite it."
      />

      <SourcesClient sources={sources} claims={approvedClaims} />
    </div>
  );
}
