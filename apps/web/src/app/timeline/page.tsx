import React from "react";
import type { Metadata } from "next";
import { getAtlasService } from "@/application/atlas-service";
import { TimelineClient } from "@/components/TimelineClient";
import { ResearchPageHeader } from "@/components/ResearchPageHeader";
import { STATIC_ROUTE_METADATA } from "@/constants/seo";
import { buildMetadata } from "@/services/seo";

export const dynamic = "force-dynamic";
export const metadata: Metadata = buildMetadata(STATIC_ROUTE_METADATA.timeline);

export default async function TimelinePage({
  searchParams,
}: {
  searchParams: Promise<{ highlight?: string }>;
}) {
  const sp = await searchParams;
  const atlas = getAtlasService();
  const approvedClaims = atlas.listAllApprovedClaims();
  const events = atlas.listTimeline({}).events;

  return (
    <div className="mx-auto max-w-[1400px] space-y-8 px-4 py-10 sm:px-6">
      <ResearchPageHeader
        title="Chronology"
        lede={`Every dated event in the archive, from the first SA-2 deliveries in 1964 to the present. Each date keeps the precision its source gives: a year, a month or a day.`}
      />

      <TimelineClient
        events={events}
        claims={approvedClaims}
        highlightEventId={sp.highlight}
      />
    </div>
  );
}
