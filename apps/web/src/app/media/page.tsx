import React from "react";
import { getAtlasService } from "@/application/atlas-service";
import { MediaArchiveClient } from "@/components/MediaArchiveClient";

export const dynamic = "force-dynamic";

export default function MediaArchivePage() {
  const service = getAtlasService();
  const { media, datasetVersion } = service.listMedia({});
  const { systems } = service.listSystemsCatalog({ page: 1, pageSize: 50 });

  return <MediaArchiveClient datasetVersion={datasetVersion} media={media} systems={systems} />;
}
