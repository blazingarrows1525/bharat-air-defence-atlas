import React from "react";
import type { Metadata } from "next";
import { getAtlasService } from "@/application/atlas-service";
import { CompareWorkspaceClient } from "@/components/CompareWorkspaceClient";
import { ScaleLineup } from "@/components/ScaleLineup";
import { buildLineup, type LineupEntry } from "@/domain/exhibit-lineup";
import { STATIC_ROUTE_METADATA } from "@/constants/seo";
import { buildMetadata } from "@/services/seo";

export const dynamic = "force-dynamic";
export const metadata: Metadata = buildMetadata(STATIC_ROUTE_METADATA.compare);

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ systems?: string }>;
}) {
  const params = await searchParams;
  const requested = (params.systems ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const service = getAtlasService();
  const payload = service.getCompareWorkspace(requested);
  // P3: the compared systems' measured rounds standing side by side at true scale.
  const entries: LineupEntry[] = payload.selectedSlugs.flatMap((slug) => {
    const d = service.getSystemDossier(slug);
    return d ? [{ system: d.system, missiles: d.missiles ?? [], variants: d.variants }] : [];
  });
  const lineup = buildLineup(entries, { includeComparators: true });
  return (
    <>
      <CompareWorkspaceClient payload={payload} />
      {lineup.rounds.length + lineup.unmeasured.length > 0 && (
        <section aria-labelledby="compare-scale-heading" className="mx-auto max-w-[1400px] space-y-6 px-4 pb-16 sm:px-6">
          <div className="border-b border-line pb-5">
            <h2 id="compare-scale-heading" className="font-display text-3xl font-bold leading-tight text-ink">
              The compared rounds at true scale
            </h2>
            <p className="mt-2 max-w-[68ch] text-base leading-relaxed text-ink-2">
              Every round of the selected systems whose length is on the record, drawn at one scale beside a 1.8 m figure.
              Change the selection above and the line-up follows.
            </p>
          </div>
          <ScaleLineup lineup={lineup} headingId="compare-scale-heading" />
        </section>
      )}
    </>
  );
}
