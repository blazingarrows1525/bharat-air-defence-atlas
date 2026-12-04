import React from "react";
import type { Metadata } from "next";
import { getAtlasService } from "@/application/atlas-service";
import { CompareWorkspaceClient } from "@/components/CompareWorkspaceClient";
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

  const payload = getAtlasService().getCompareWorkspace(requested);
  return <CompareWorkspaceClient payload={payload} />;
}
