import React from "react";
import type { Metadata } from "next";
import { AssistantClient } from "@/components/AssistantClient";
import { STATIC_ROUTE_METADATA } from "@/constants/seo";
import { buildMetadata } from "@/services/seo";

export const metadata: Metadata = buildMetadata(STATIC_ROUTE_METADATA.assistant);

export default function AssistantPage() {
  return (
    <div className="mx-auto max-w-[1400px] space-y-8 px-4 py-10 sm:px-6">
      <div className="max-w-3xl space-y-3">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-accent-ink">
          Fail-Closed Research Librarian
        </p>
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          Citation-Grounded Research Assistant
        </h1>
        <p className="text-sm leading-relaxed text-ink-2">
          Retrieves strictly from approved claims and verified primary/secondary sources. Refuses
          operational or tactical queries and explicitly abstains when public evidence is absent.
        </p>
      </div>

      <AssistantClient />
    </div>
  );
}
