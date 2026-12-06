"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight, FilmSlate } from "@phosphor-icons/react";
import type { AtomicClaimRecord, LaunchAudioKind, MediaAssetWithLinks } from "@/domain/types";
import { MediaItemCard } from "./MediaItemCard";
import { PhoneFirstSet } from "./PhoneFirstSet";
import { phoneExtra } from "./phone-first-set";

interface DocumentaryMediaGalleryProps {
  systemName: string;
  media: MediaAssetWithLinks[];
  claims: AtomicClaimRecord[];
  onInspectClaim: (claim: AtomicClaimRecord) => void;
  /** Media shown as the dossier hero; its card keeps provenance but does not repeat the image. */
  heroMediaId?: string | null;
  /** Measured soundtrack verdicts for launch clips, by media id. */
  audioByMedia?: Map<string, { audio: LaunchAudioKind; launch_at_s: number | null; system_level?: boolean }>;
}

/** Clips shown on phones before "Show all" (NP-13); photographs already open with three. */
const PHONE_FIRST_CLIPS = 2;
/** Photographs shown on phones before "Show all" (S9). */
const PHONE_FIRST_STILLS = 2;

export function DocumentaryMediaGallery({
  systemName,
  media,
  claims,
  onInspectClaim,
  heroMediaId = null,
  audioByMedia,
}: DocumentaryMediaGalleryProps) {
  const [showAllStills, setShowAllStills] = React.useState(false);
  const claimMap = new Map(claims.map((c) => [c.claim_id, c]));
  const videos = media.filter((m) => m.media_type === "video");
  const stills = media.filter((m) => m.media_type !== "video");
  const visibleStills = showAllStills || stills.length <= 3 ? stills : stills.slice(0, 3);
  // Phones show the first two photographs (S9); the same button opens the rest.
  const phoneStillsCollapsed = !showAllStills && stills.length > PHONE_FIRST_STILLS;

  if (media.length === 0) {
    return (
      <section aria-labelledby="media-archive-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="media-archive-heading" className="font-display text-2xl font-bold text-ink">
              Launch, Test &amp; Documentary Media Archive
            </h2>
            <p className="mt-1 text-sm text-ink-2">
              Official launch clips and rights-verified archival photographs are stored with explicit
              evidentiary limits. Generic stock footage or unverified illustrations are never substituted.
            </p>
          </div>
          <Link
            href="/media"
            className="inline-flex items-center gap-1.5 rounded-[4px] border border-line-strong bg-surface px-3 py-1.5 font-mono text-xs text-accent-ink hover:border-accent-line"
          >
            <span>Open Global Media Archive</span>
            <ArrowUpRight size={14} weight="bold" aria-hidden="true" />
          </Link>
        </div>

        <div className="rounded-[4px] border border-line bg-surface p-6">
          <div className="flex items-start gap-3">
            <FilmSlate size={20} weight="bold" className="mt-0.5 shrink-0 text-accent-ink" aria-hidden="true" />
            <div className="space-y-1.5">
              <p className="font-mono text-sm font-semibold text-ink">
                No verified public launch footage located
              </p>
              <p className="text-xs leading-relaxed text-ink-2">
                No primary official launch clip or copyright-cleared historical photograph for{" "}
                {systemName} has passed rights and source provenance verification in this release.
                Refer to the 2D schematic above and verified source records below.
              </p>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section aria-labelledby="media-archive-heading" className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="media-archive-heading" className="font-display text-2xl font-bold text-ink">
            Launch, Test &amp; Documentary Media Archive ({media.length})
          </h2>
          <p className="mt-1 text-sm text-ink-2">
            Clips use privacy-enhanced click-to-load embeds with zero automatic third-party frames
            on page load. Every record discloses rights, attribution, and what it does not prove.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/media"
            className="inline-flex items-center gap-1.5 rounded-[4px] border border-line-strong bg-surface px-3 py-1.5 font-mono text-xs text-accent-ink hover:border-accent-line"
          >
            <span>Global Media Archive</span>
            <ArrowUpRight size={14} weight="bold" aria-hidden="true" />
          </Link>
          <a
            href="/api/v1/exports/media?format=json"
            download
            className="inline-flex items-center gap-1.5 rounded-[4px] border border-line-strong bg-surface px-3 py-1.5 font-mono text-xs text-ink hover:border-accent-line"
          >
            <span>Media Metadata JSON</span>
            <ArrowUpRight size={14} weight="bold" aria-hidden="true" />
          </a>
        </div>
      </div>

      {videos.length === 0 && (
        <p className="flex items-start gap-2 border-l-2 border-line-strong pl-3 text-sm text-ink-2">
          <FilmSlate size={18} weight="bold" className="mt-0.5 shrink-0 text-ink-3" aria-hidden="true" />
          <span>
            <span className="font-semibold text-ink">No verified public launch footage located.</span>{" "}
            The {stills.length === 1 ? "record" : `${stills.length} records`} below{" "}
            {stills.length === 1 ? "is a still photograph" : "are still photographs"} of {systemName}.
          </span>
        </p>
      )}

      {videos.length > 0 && (
        <PhoneFirstSet
          className="grid grid-cols-1 gap-6 lg:grid-cols-2"
          total={videos.length}
          firstSet={PHONE_FIRST_CLIPS}
          noun="clips"
        >
          {videos.map((item, index) => (
            <div key={item.media_id} className="min-w-0" {...phoneExtra(index, PHONE_FIRST_CLIPS)}>
              <MediaItemCard
                item={item}
                claimMap={claimMap}
                onInspectClaim={onInspectClaim}
                showFullProvenance
                suppressPreview={item.media_id === heroMediaId}
                audio={audioByMedia?.get(item.media_id) ?? null}
              />
            </div>
          ))}
        </PhoneFirstSet>
      )}

      {stills.length > 0 && (
        <div className="space-y-4">
          <div
            className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
            data-phone-collapsed={phoneStillsCollapsed ? "true" : undefined}
          >
            {visibleStills.map((item, index) => (
              <div
                key={item.media_id}
                className="flex min-w-0 flex-col [&>article]:flex-1"
                {...(phoneStillsCollapsed ? phoneExtra(index, PHONE_FIRST_STILLS) : {})}
              >
              <MediaItemCard
                item={item}
                claimMap={claimMap}
                onInspectClaim={onInspectClaim}
                showFullProvenance={item.media_id === heroMediaId}
                suppressPreview={item.media_id === heroMediaId}
                audio={audioByMedia?.get(item.media_id) ?? null}
              />
              </div>
            ))}
          </div>
          {stills.length > PHONE_FIRST_STILLS && (
            <div className={stills.length > 3 ? undefined : "lg:hidden"}>
              <button
                type="button"
                onClick={() => setShowAllStills((prev) => !prev)}
                className="rounded-[4px] border border-line-strong bg-surface px-4 py-2 font-mono text-xs font-medium text-accent-ink transition hover:border-accent-line"
              >
                {showAllStills
                  ? "Show fewer archival photographs"
                  : `Show all ${stills.length} archival photographs`}
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
