import React from "react";
import type { Metadata } from "next";
import { getAtlasService } from "@/application/atlas-service";
import { MediaArchiveClient } from "@/components/MediaArchiveClient";
import { STATIC_ROUTE_METADATA } from "@/constants/seo";
import { buildMetadata } from "@/services/seo";

export const dynamic = "force-dynamic";
export const metadata: Metadata = buildMetadata(STATIC_ROUTE_METADATA.media);

export default function MediaArchivePage() {
  const service = getAtlasService();
  const { media, datasetVersion } = service.listMedia({});
  const { systems } = service.listSystemsCatalog({ page: 1, pageSize: 50 });

  return <MediaArchiveClient datasetVersion={datasetVersion} media={media} systems={systems} />;
}
