import React from "react";
import { getAtlasService } from "@/application/atlas-service";
import { CompareWorkspaceClient } from "@/components/CompareWorkspaceClient";

export const dynamic = "force-dynamic";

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
