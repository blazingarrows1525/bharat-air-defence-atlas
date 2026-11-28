"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight,
  Camera,
  FilmSlate,
  LinkBreak,
  PlayCircle,
  ShieldCheck,
  WarningCircle,
} from "@phosphor-icons/react";
import {
  formatMediaDuration,
  formatMediaRelationLabel,
  formatMediaRoleLabel,
  isAllowlistedEmbedUrl,
  sanitizeExternalUrl,
} from "@/domain/invariants";
import type { AtomicClaimRecord, MediaAssetWithLinks } from "@/domain/types";

function formatTimeRange(start: number | null, end: number | null): string | null {
  if (start === null && end === null) return null;
  const fmt = (n: number) => `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, "0")}`;
  return `${fmt(start ?? 0)}–${end !== null ? fmt(end) : "end"}`;
}

export interface MediaItemCardProps {
  item: MediaAssetWithLinks;
  systemLink?: { name: string; slug: string } | null;
  claimMap?: Map<string, AtomicClaimRecord>;
  onInspectClaim?: (claim: AtomicClaimRecord) => void;
  showFullProvenance?: boolean;
}

export function MediaItemCard({
  item,
  systemLink,
  claimMap,
  onInspectClaim,
  showFullProvenance = false,
}: MediaItemCardProps) {
  const [isEmbedLoaded, setIsEmbedLoaded] = useState(false);
  const [imgBroken, setImgBroken] = useState(false);
  const [embedBlocked, setEmbedBlocked] = useState(false);

  const safeWatchUrl = sanitizeExternalUrl(item.canonical_url);
  const isVideo = item.media_type === "video";
  const canEmbed =
    isVideo &&
    item.availability_status === "available" &&
    isAllowlistedEmbedUrl(item.embed_url) &&
    !embedBlocked;
  const isLoaded = isEmbedLoaded && canEmbed;
  const durationLabel = formatMediaDuration(item.video_duration_seconds);
  const showInlineImage =
    !isVideo &&
    item.availability_status === "available" &&
    Boolean(item.thumbnail_url) &&
    !imgBroken;

  return (
    <article className="flex flex-col justify-between rounded-[4px] border border-[#263244] bg-[#121923] p-4 sm:p-5">
      <div className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#F3AE5C]/40 bg-[#2A1F12] px-2 py-0.5 text-[#F3AE5C]">
              {isVideo ? (
                <FilmSlate size={13} weight="bold" aria-hidden="true" />
              ) : (
                <Camera size={13} weight="bold" aria-hidden="true" />
              )}
              <span>{formatMediaRoleLabel(item.evidence_role)}</span>
            </span>
            {systemLink && (
              <Link
                href={`/systems/${systemLink.slug}`}
                className="rounded-[4px] border border-[#263244] bg-[#0B1016] px-2 py-0.5 text-[#B0BEC5] transition hover:border-[#F3AE5C] hover:text-[#F3AE5C]"
              >
                {systemLink.name}
              </Link>
            )}
          </div>
          <div className="flex items-center gap-2 text-[#8FA1B3]">
            {(item.event_date || item.publication_date) && (
              <span>{item.event_date ?? item.publication_date}</span>
            )}
            {isVideo && durationLabel && <span>· {durationLabel}</span>}
          </div>
        </div>

        {/* Video Click-to-Load Player OR Archival Still Viewer */}
        {isVideo ? (
          <div className="relative aspect-video w-full overflow-hidden rounded-[4px] border border-[#263244] bg-[#0B1016]">
            {isLoaded && item.embed_url ? (
              <iframe
                src={`${item.embed_url}?rel=0&modestbranding=1`}
                title={item.title}
                className="h-full w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              />
            ) : item.availability_status === "available" &&
              item.thumbnail_url &&
              !imgBroken &&
              !embedBlocked ? (
              <div className="relative h-full w-full">
                <Image
                  src={item.thumbnail_url}
                  alt={`Thumbnail frame for ${item.title}`}
                  fill
                  unoptimized
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover opacity-85"
                  onError={() => setImgBroken(true)}
                />
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/45 p-4 text-center">
                  {canEmbed && (
                    <button
                      type="button"
                      onClick={() => setIsEmbedLoaded(true)}
                      className="inline-flex items-center gap-2 rounded-[4px] bg-[#E08E36] px-4 py-2 font-mono text-xs font-semibold text-[#0B1016] shadow-lg transition hover:bg-[#F3AE5C]"
                    >
                      <PlayCircle size={18} weight="bold" aria-hidden="true" />
                      <span>Load Official Clip (Click to Play)</span>
                    </button>
                  )}
                  <p className="mt-2 font-mono text-[11px] text-[#F1F5F9]">
                    Privacy-enhanced YouTube embed loads only after click
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex h-full flex-col items-center justify-center p-5 text-center">
                <LinkBreak size={24} weight="bold" className="text-[#F3AE5C]" aria-hidden="true" />
                <p className="mt-2 font-mono text-xs font-semibold text-[#F1F5F9]">
                  {canEmbed
                    ? "Click to load privacy-enhanced video clip"
                    : "Direct video playback unavailable; external record preserved"}
                </p>
                {canEmbed && (
                  <button
                    type="button"
                    onClick={() => setIsEmbedLoaded(true)}
                    className="mt-3 inline-flex items-center gap-2 rounded-[4px] bg-[#E08E36] px-3.5 py-1.5 font-mono text-xs font-semibold text-[#0B1016] hover:bg-[#F3AE5C]"
                  >
                    <PlayCircle size={16} weight="bold" aria-hidden="true" />
                    <span>Load Official Clip</span>
                  </button>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[4px] border border-[#263244] bg-[#0B1016]">
            {showInlineImage && item.thumbnail_url ? (
              <Image
                src={item.thumbnail_url}
                alt={item.title}
                fill
                unoptimized
                sizes="(max-width: 768px) 100vw, 33vw"
                className="object-cover"
                onError={() => setImgBroken(true)}
              />
            ) : (
              <div className="flex h-full flex-col items-center justify-center p-4 text-center">
                <WarningCircle size={22} weight="bold" className="text-[#F3AE5C]" aria-hidden="true" />
                <p className="mt-2 font-mono text-[11px] text-[#B0BEC5]">
                  {item.availability_status === "link_only"
                    ? "Full archival image linked externally to preserve mobile bandwidth"
                    : "Image preview unavailable; use verified publisher link below"}
                </p>
              </div>
            )}
          </div>
        )}

        {isLoaded && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setIsEmbedLoaded(false)}
              className="rounded-[4px] border border-[#3B4C66] bg-[#0B1016] px-2.5 py-1 font-mono text-[11px] text-[#B0BEC5] hover:border-[#F3AE5C]"
            >
              Unload Embed
            </button>
            <button
              type="button"
              onClick={() => setEmbedBlocked(true)}
              className="rounded-[4px] border border-[#3B4C66] bg-[#0B1016] px-2.5 py-1 font-mono text-[11px] text-[#B0BEC5] hover:border-[#F3AE5C]"
            >
              Report Embed Blocked
            </button>
          </div>
        )}

        <div className="space-y-1">
          <h3 className="font-display text-base font-semibold text-[#F1F5F9] sm:text-lg">
            {item.title}
          </h3>
          <p className="font-mono text-[11px] text-[#8FA1B3]">Publisher: {item.publisher}</p>
          <p className="text-xs leading-relaxed text-[#B0BEC5]">{item.caption}</p>
        </div>

        {/* Evidentiary Boundary Box */}
        <div className="space-y-1.5 rounded-[4px] border border-[#263244] bg-[#0B1016] p-3 text-xs">
          <p className="leading-relaxed text-[#F1F5F9]">
            <span className="font-mono font-semibold text-emerald-300">What this shows:</span>{" "}
            {item.what_it_shows}
          </p>
          <p className="leading-relaxed text-[#B0BEC5]">
            <span className="font-mono font-semibold text-[#F3AE5C]">What it does not prove:</span>{" "}
            {item.what_it_does_not_prove}
          </p>
        </div>

        {/* Section 23.12 #8 Photographic & Video Provenance Metadata */}
        {showFullProvenance && (
          <dl className="grid grid-cols-1 gap-1.5 rounded-[4px] border border-[#263244] bg-[#0B1016]/70 p-3 font-mono text-[11px] text-[#8FA1B3]">
            <div className="flex flex-wrap justify-between gap-2">
              <dt className="text-[#B0BEC5]">Attribution:</dt>
              <dd className="text-right text-[#F1F5F9]">{item.attribution}</dd>
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              <dt className="text-[#B0BEC5]">Availability / Bandwidth:</dt>
              <dd className="text-right text-[#F3AE5C]">{item.availability_status}</dd>
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              <dt className="text-[#B0BEC5]">Source Record:</dt>
              <dd className="text-right text-[#F1F5F9]">{item.source_id}</dd>
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              <dt className="text-[#B0BEC5]">Last Checked:</dt>
              <dd className="text-right text-[#F1F5F9]">{item.last_checked_at}</dd>
            </div>
          </dl>
        )}

        {/* Reviewed MediaClaimLink References */}
        {item.claim_links.length > 0 && (
          <div className="space-y-1.5">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#8FA1B3]">
              Reviewed Claim Links ({item.claim_links.length})
            </p>
            <div className="flex flex-wrap gap-1.5">
              {item.claim_links.map((link) => {
                const targetClaim = claimMap?.get(link.claim_id);
                const timeRange = formatTimeRange(link.start_seconds, link.end_seconds);
                const label = `${link.claim_id} (${formatMediaRelationLabel(link.relation_type)}${timeRange ? ` · ${timeRange}` : ""})`;
                if (targetClaim && onInspectClaim) {
                  return (
                    <button
                      key={link.link_id}
                      type="button"
                      onClick={() => onInspectClaim(targetClaim)}
                      className="rounded-[4px] border border-[#3B4C66] bg-[#0B1016] px-2.5 py-1 font-mono text-[11px] text-[#F3AE5C] transition hover:border-[#F3AE5C]"
                    >
                      {label}
                    </button>
                  );
                }
                return systemLink ? (
                  <Link
                    key={link.link_id}
                    href={`/systems/${systemLink.slug}#claims`}
                    className="rounded-[4px] border border-[#3B4C66] bg-[#0B1016] px-2.5 py-1 font-mono text-[11px] text-[#F3AE5C] transition hover:border-[#F3AE5C]"
                  >
                    {label}
                  </Link>
                ) : (
                  <span
                    key={link.link_id}
                    className="rounded-[4px] border border-[#263244] bg-[#0B1016] px-2.5 py-1 font-mono text-[11px] text-[#B0BEC5]"
                  >
                    {label}
                  </span>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#263244] pt-3 font-mono text-[11px] text-[#8FA1B3]">
        <span className="inline-flex items-center gap-1 text-emerald-300">
          <ShieldCheck size={13} weight="bold" aria-hidden="true" />
          <span>{item.rights_status}</span>
        </span>
        {safeWatchUrl && (
          <a
            href={safeWatchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[#F3AE5C] underline-offset-4 hover:underline"
          >
            <span>{isVideo ? "Watch on Publisher Page" : "Original Record"}</span>
            <ArrowUpRight size={13} weight="bold" aria-hidden="true" />
          </a>
        )}
      </div>
    </article>
  );
}
