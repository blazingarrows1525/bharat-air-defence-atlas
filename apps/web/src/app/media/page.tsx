import React from "react";
import type { Metadata } from "next";
import { getAtlasService, getSharedAtlasRepository } from "@/application/atlas-service";
import { MediaArchiveClient } from "@/components/MediaArchiveClient";
import { STATIC_ROUTE_METADATA } from "@/constants/seo";
import { loadLaunchRecordings } from "@/infrastructure/seed/launch-audio-catalogue";
import { buildMetadata } from "@/services/seo";

export const dynamic = "force-dynamic";
export const metadata: Metadata = buildMetadata(STATIC_ROUTE_METADATA.media);

export default function MediaArchivePage() {
  const service = getAtlasService();
  const repo = getSharedAtlasRepository();
  const { media, datasetVersion } = service.listMedia({});
  const { systems } = service.listSystemsCatalog({ page: 1, pageSize: 50 });
  const recordingsBySystem = loadLaunchRecordings(repo.getRepoRoot());
  const audioByMedia = Object.fromEntries(
    Array.from(recordingsBySystem.values())
      .flat()
      .map((r) => [
        r.media_id,
        { audio: r.audio, launch_at_s: r.launch_at_s, system_level: r.missile_ids.length === 0 },
      ])
  );

  return (
    <MediaArchiveClient
      datasetVersion={datasetVersion}
      media={media}
      systems={systems}
      audioByMedia={audioByMedia}
    />
  );
}
