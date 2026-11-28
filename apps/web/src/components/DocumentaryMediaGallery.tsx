"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight, FilmSlate } from "@phosphor-icons/react";
import type { AtomicClaimRecord, MediaAssetWithLinks } from "@/domain/types";
import { MediaItemCard } from "./MediaItemCard";

interface DocumentaryMediaGalleryProps {
  systemName: string;
  media: MediaAssetWithLinks[];
  claims: AtomicClaimRecord[];
  onInspectClaim: (claim: AtomicClaimRecord) => void;
}

export function DocumentaryMediaGallery({
  systemName,
  media,
  claims,
  onInspectClaim,
}: DocumentaryMediaGalleryProps) {
  const claimMap = new Map(claims.map((c) => [c.claim_id, c]));
  const videos = media.filter((m) => m.media_type === "video");
  const stills = media.filter((m) => m.media_type !== "video");

  if (media.length === 0) {
    return (
      <section aria-labelledby="media-archive-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="media-archive-heading" className="font-display text-2xl font-bold text-[#F1F5F9]">
              Launch, Test &amp; Documentary Media Archive
            </h2>
            <p className="mt-1 text-sm text-[#B0BEC5]">
              Official launch clips and rights-verified archival photographs are stored with explicit
              evidentiary limits. Generic stock footage or unverified illustrations are never substituted.
            </p>
          </div>
          <Link
            href="/media"
            className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#3B4C66] bg-[#121923] px-3 py-1.5 font-mono text-xs text-[#F3AE5C] hover:border-[#F3AE5C]"
          >
            <span>Open Global Media Archive</span>
            <ArrowUpRight size={14} weight="bold" aria-hidden="true" />
          </Link>
        </div>

        <div className="rounded-[4px] border border-[#263244] bg-[#121923] p-6">
          <div className="flex items-start gap-3">
            <FilmSlate size={20} weight="bold" className="mt-0.5 shrink-0 text-[#F3AE5C]" aria-hidden="true" />
            <div className="space-y-1.5">
              <p className="font-mono text-sm font-semibold text-[#F1F5F9]">
                No verified public launch footage located
              </p>
              <p className="text-xs leading-relaxed text-[#B0BEC5]">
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
          <h2 id="media-archive-heading" className="font-display text-2xl font-bold text-[#F1F5F9]">
            Launch, Test &amp; Documentary Media Archive ({media.length})
          </h2>
          <p className="mt-1 text-sm text-[#B0BEC5]">
            Clips use privacy-enhanced click-to-load embeds with zero automatic third-party frames
            on page load. Every record discloses rights, attribution, and what it does not prove.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/media"
            className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#3B4C66] bg-[#121923] px-3 py-1.5 font-mono text-xs text-[#F3AE5C] hover:border-[#F3AE5C]"
          >
            <span>Global Media Archive</span>
            <ArrowUpRight size={14} weight="bold" aria-hidden="true" />
          </Link>
          <a
            href="/api/v1/exports/media?format=json"
            download
            className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#3B4C66] bg-[#121923] px-3 py-1.5 font-mono text-xs text-[#F1F5F9] hover:border-[#F3AE5C]"
          >
            <span>Media Metadata JSON</span>
            <ArrowUpRight size={14} weight="bold" aria-hidden="true" />
          </a>
        </div>
      </div>

      {videos.length > 0 && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {videos.map((item) => (
            <MediaItemCard
              key={item.media_id}
              item={item}
              claimMap={claimMap}
              onInspectClaim={onInspectClaim}
              showFullProvenance
            />
          ))}
        </div>
      )}

      {stills.length > 0 && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {stills.map((item) => (
            <MediaItemCard
              key={item.media_id}
              item={item}
              claimMap={claimMap}
              onInspectClaim={onInspectClaim}
              showFullProvenance
            />
          ))}
        </div>
      )}
    </section>
  );
}
