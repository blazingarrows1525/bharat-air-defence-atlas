import React from "react";
import { getAtlasService } from "@/application/atlas-service";
import { TimelineClient } from "@/components/TimelineClient";

export const dynamic = "force-dynamic";

export default async function TimelinePage({
  searchParams,
}: {
  searchParams: Promise<{ highlight?: string }>;
}) {
  const sp = await searchParams;
  const atlas = getAtlasService();
  const dossier = atlas.getSystemDossier("akash");
  const events = atlas.listTimeline({}).events;

  return (
    <div className="mx-auto max-w-[1400px] space-y-8 px-4 py-10 sm:px-6">
      <div className="max-w-3xl space-y-3">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#F3AE5C]">
          Verified Chronology (1983 to 2025)
        </p>
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#F1F5F9] sm:text-4xl">
          Historical Milestones &amp; Audit Events
        </h1>
        <p className="text-sm leading-relaxed text-[#B0BEC5]">
          Dates retain their exact verified precision (year, month, or day) without inventing false
          granularity or collapsing contract, commissioning, and formal induction ceremonies.
        </p>
      </div>

      <TimelineClient
        events={events}
        claims={dossier?.claims ?? []}
        highlightEventId={sp.highlight}
      />
    </div>
  );
}
