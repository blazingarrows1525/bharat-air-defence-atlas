"use client";

import React from "react";
import type { LaunchAudioKind, MediaAssetWithLinks, SamSystemRecord } from "@/domain/types";
import { MediaItemCard } from "./MediaItemCard";

export interface HomeFilmClip {
  item: MediaAssetWithLinks;
  system: Pick<SamSystemRecord, "name" | "slug">;
  audio: { audio: LaunchAudioKind; launch_at_s: number | null } | null;
}

/**
 * Documentary Film Room on the homepage: click-to-load curated launch footage sharing the global
 * single-active-player coordinator across the entire app (no pre-click third-party requests).
 */
export function HomeFilmRoomClient({ clips }: { clips: HomeFilmClip[] }) {
  if (clips.length === 0) return null;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {clips.map(({ item, system, audio }) => (
        <MediaItemCard
          key={item.media_id}
          item={item}
          systemLink={system}
          audio={audio}
          showFullProvenance={false}
        />
      ))}
    </div>
  );
}
