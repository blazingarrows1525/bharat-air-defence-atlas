"use client";

import React from "react";
import type { LaunchAudioKind, MediaAssetWithLinks, SamSystemRecord } from "@/domain/types";
import { MediaItemCard } from "./MediaItemCard";
import { PhoneFirstSet } from "./PhoneFirstSet";
import { phoneExtra } from "./phone-first-set";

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
    // Phones show the first two clips (long phone pages); "Show all" opens the rest.
    <PhoneFirstSet className="grid grid-cols-1 gap-6 lg:grid-cols-2" total={clips.length} firstSet={2} noun="clips">
      {clips.map(({ item, system, audio }, index) => (
        <div key={item.media_id} className="flex min-w-0 flex-col [&>article]:flex-1" {...phoneExtra(index, 2)}>
          <MediaItemCard item={item} systemLink={system} audio={audio} showFullProvenance={false} />
        </div>
      ))}
    </PhoneFirstSet>
  );
}
