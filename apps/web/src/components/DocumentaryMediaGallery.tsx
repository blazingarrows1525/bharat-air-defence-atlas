"use client";

import React, { useState } from "react";
import Image from "next/image";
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

interface DocumentaryMediaGalleryProps {
  systemName: string;
  media: MediaAssetWithLinks[];
  claims: AtomicClaimRecord[];
  onInspectClaim: (claim: AtomicClaimRecord) => void;
}

function formatTimeRange(start: number | null, end: number | null): string | null {
  if (start === null && end === null) return null;
  const fmt = (n: number) => `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, "0")}`;
  return `${fmt(start ?? 0)}–${end !== null ? fmt(end) : "end"}`;
}

export function DocumentaryMediaGallery({
  systemName,
  media,
  claims,
  onInspectClaim,
}: DocumentaryMediaGalleryProps) {
  const [loadedEmbeds, setLoadedEmbeds] = useState<Record<string, boolean>>({});
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [embedErrors, setEmbedErrors] = useState<Record<string, boolean>>({});

  const claimMap = new Map(claims.map((c) => [c.claim_id, c]));
  const videos = media.filter((m) => m.media_type === "video");
  const stills = media.filter((m) => m.media_type !== "video");

  if (media.length === 0) {
    return (
      <section aria-labelledby="media-archive-heading" className="space-y-4">
        <div>
          <h2 id="media-archive-heading" className="font-display text-2xl font-bold text-[#F1F5F9]">
            Launch, Test &amp; Documentary Media Archive
          </h2>
          <p className="mt-1 text-sm text-[#B0BEC5]">
            Official launch clips and rights-verified archival photographs are stored with explicit
            evidentiary limits. Generic stock footage or unverified illustrations are never substituted.
          </p>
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
        <a
          href="/api/v1/exports/media?format=json"
          download
          className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#3B4C66] bg-[#121923] px-3 py-1.5 font-mono text-xs text-[#F1F5F9] hover:border-[#F3AE5C]"
        >
          <span>Media Metadata JSON</span>
          <ArrowUpRight size={14} weight="bold" aria-hidden="true" />
        </a>
      </div>

      {/* Video Archive Strip */}
      {videos.length > 0 && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {videos.map((item) => {
            const safeWatchUrl = sanitizeExternalUrl(item.canonical_url);
            const canEmbed =
              item.availability_status === "available" &&
              isAllowlistedEmbedUrl(item.embed_url) &&
              !embedErrors[item.media_id];
            const isLoaded = Boolean(loadedEmbeds[item.media_id]) && canEmbed;
            const durationLabel = formatMediaDuration(item.video_duration_seconds);
            const imgBroken = Boolean(brokenImages[item.media_id]);

            return (
              <article
                key={item.media_id}
                className="flex flex-col justify-between rounded-[4px] border border-[#263244] bg-[#121923] p-5"
              >
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                    <span className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#F3AE5C]/40 bg-[#2A1F12] px-2 py-0.5 text-[#F3AE5C]">
                      <FilmSlate size={13} weight="bold" aria-hidden="true" />
                      <span>{formatMediaRoleLabel(item.evidence_role)}</span>
                    </span>
                    <div className="flex items-center gap-2 text-[#8FA1B3]">
                      {item.event_date && <span>Event: {item.event_date}</span>}
                      {durationLabel && <span>· {durationLabel}</span>}
                    </div>
                  </div>

                  {/* Click-to-Load Privacy-Enhanced Player */}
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
                      !embedErrors[item.media_id] ? (
                      <div className="relative h-full w-full">
                        <Image
                          src={item.thumbnail_url}
                          alt={`Thumbnail frame for ${item.title}`}
                          fill
                          unoptimized
                          sizes="(max-width: 1024px) 100vw, 50vw"
                          className="object-cover opacity-85"
                          onError={() =>
                            setBrokenImages((prev) => ({ ...prev, [item.media_id]: true }))
                          }
                        />
                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/45 p-4 text-center">
                          {canEmbed && (
                            <button
                              type="button"
                              onClick={() =>
                                setLoadedEmbeds((prev) => ({ ...prev, [item.media_id]: true }))
                              }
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
                        <LinkBreak
                          size={24}
                          weight="bold"
                          className="text-[#F3AE5C]"
                          aria-hidden="true"
                        />
                        <p className="mt-2 font-mono text-xs font-semibold text-[#F1F5F9]">
                          {canEmbed
                            ? "Click to load privacy-enhanced video clip"
                            : "Direct video playback unavailable; external record preserved"}
                        </p>
                        {canEmbed && (
                          <button
                            type="button"
                            onClick={() =>
                              setLoadedEmbeds((prev) => ({ ...prev, [item.media_id]: true }))
                            }
                            className="mt-3 inline-flex items-center gap-2 rounded-[4px] bg-[#E08E36] px-3.5 py-1.5 font-mono text-xs font-semibold text-[#0B1016] hover:bg-[#F3AE5C]"
                          >
                            <PlayCircle size={16} weight="bold" aria-hidden="true" />
                            <span>Load Official Clip</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {isLoaded && (
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setLoadedEmbeds((prev) => ({ ...prev, [item.media_id]: false }))
                        }
                        className="rounded-[4px] border border-[#3B4C66] bg-[#0B1016] px-2.5 py-1 font-mono text-[11px] text-[#B0BEC5] hover:border-[#F3AE5C]"
                      >
                        Unload Embed
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setEmbedErrors((prev) => ({ ...prev, [item.media_id]: true }))
                        }
                        className="rounded-[4px] border border-[#3B4C66] bg-[#0B1016] px-2.5 py-1 font-mono text-[11px] text-[#B0BEC5] hover:border-[#F3AE5C]"
                      >
                        Report Embed Blocked
                      </button>
                    </div>
                  )}

                  <div className="space-y-1">
                    <h3 className="font-display text-lg font-semibold text-[#F1F5F9]">
                      {item.title}
                    </h3>
                    <p className="font-mono text-xs text-[#8FA1B3]">
                      Publisher: {item.publisher}
                    </p>
                    <p className="text-xs leading-relaxed text-[#B0BEC5]">{item.caption}</p>
                  </div>

                  {/* Provenance Limits Box */}
                  <div className="space-y-2 rounded-[4px] border border-[#263244] bg-[#0B1016] p-3.5 text-xs">
                    <p className="leading-relaxed text-[#F1F5F9]">
                      <span className="font-mono font-semibold text-emerald-300">
                        What this shows:
                      </span>{" "}
                      {item.what_it_shows}
                    </p>
                    <p className="leading-relaxed text-[#B0BEC5]">
                      <span className="font-mono font-semibold text-[#F3AE5C]">
                        What it does not prove:
                      </span>{" "}
                      {item.what_it_does_not_prove}
                    </p>
                  </div>

                  {/* Linked Atomic Claims */}
                  {item.claim_links.length > 0 && (
                    <div className="space-y-2">
                      <p className="font-mono text-[11px] uppercase tracking-wider text-[#8FA1B3]">
                        Reviewed Claim Links ({item.claim_links.length})
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {item.claim_links.map((link) => {
                          const targetClaim = claimMap.get(link.claim_id);
                          const timeRange = formatTimeRange(link.start_seconds, link.end_seconds);
                          return (
                            <button
                              key={link.link_id}
                              type="button"
                              disabled={!targetClaim}
                              onClick={() => targetClaim && onInspectClaim(targetClaim)}
                              className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#3B4C66] bg-[#0B1016] px-2.5 py-1 font-mono text-[11px] text-[#F3AE5C] transition hover:border-[#F3AE5C] disabled:opacity-50"
                            >
                              <span>{link.claim_id}</span>
                              <span className="text-[#8FA1B3]">
                                ({formatMediaRelationLabel(link.relation_type)}
                                {timeRange ? ` · ${timeRange}` : ""})
                              </span>
                            </button>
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
                      <span>Watch on Publisher Page</span>
                      <ArrowUpRight size={13} weight="bold" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Documentary Photo & Archival Record Gallery */}
      {stills.length > 0 && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {stills.map((item) => {
            const safeUrl = sanitizeExternalUrl(item.canonical_url);
            const imgBroken = Boolean(brokenImages[item.media_id]);
            const showInlineImage =
              item.availability_status === "available" &&
              Boolean(item.thumbnail_url) &&
              !imgBroken;

            return (
              <article
                key={item.media_id}
                className="flex flex-col justify-between rounded-[4px] border border-[#263244] bg-[#121923] p-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                    <span className="inline-flex items-center gap-1 rounded-[4px] border border-[#263244] bg-[#0B1016] px-2 py-0.5 text-[#F3AE5C]">
                      <Camera size={13} weight="bold" aria-hidden="true" />
                      <span>{formatMediaRoleLabel(item.evidence_role)}</span>
                    </span>
                    <span className="text-[#8FA1B3]">{item.event_date ?? item.publication_date}</span>
                  </div>

                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[4px] border border-[#263244] bg-[#0B1016]">
                    {showInlineImage && item.thumbnail_url ? (
                      <Image
                        src={item.thumbnail_url}
                        alt={item.title}
                        fill
                        unoptimized
                        sizes="(max-width: 768px) 100vw, 33vw"
                        className="object-cover"
                        onError={() =>
                          setBrokenImages((prev) => ({ ...prev, [item.media_id]: true }))
                        }
                      />
                    ) : (
                      <div className="flex h-full flex-col items-center justify-center p-4 text-center">
                        <WarningCircle
                          size={22}
                          weight="bold"
                          className="text-[#F3AE5C]"
                          aria-hidden="true"
                        />
                        <p className="mt-2 font-mono text-[11px] text-[#B0BEC5]">
                          {item.availability_status === "link_only"
                            ? "Full archival image linked externally to preserve mobile bandwidth"
                            : "Image preview unavailable; use verified publisher link below"}
                        </p>
                      </div>
                    )}
                  </div>

                  <div>
                    <h3 className="font-display text-base font-semibold text-[#F1F5F9]">
                      {item.title}
                    </h3>
                    <p className="mt-0.5 font-mono text-[11px] text-[#8FA1B3]">{item.attribution}</p>
                    <p className="mt-2 text-xs leading-relaxed text-[#B0BEC5]">{item.caption}</p>
                  </div>

                  <div className="rounded-[4px] border border-[#263244] bg-[#0B1016] p-3 text-[11px] leading-relaxed">
                    <p className="text-[#F1F5F9]">
                      <span className="font-mono font-semibold text-emerald-300">Shows:</span>{" "}
                      {item.what_it_shows}
                    </p>
                    <p className="mt-1 text-[#B0BEC5]">
                      <span className="font-mono font-semibold text-[#F3AE5C]">Does not prove:</span>{" "}
                      {item.what_it_does_not_prove}
                    </p>
                  </div>

                  {item.claim_links.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {item.claim_links.map((link) => {
                        const targetClaim = claimMap.get(link.claim_id);
                        return (
                          <button
                            key={link.link_id}
                            type="button"
                            disabled={!targetClaim}
                            onClick={() => targetClaim && onInspectClaim(targetClaim)}
                            className="rounded-[4px] border border-[#3B4C66] bg-[#0B1016] px-2 py-0.5 font-mono text-[11px] text-[#F3AE5C] hover:border-[#F3AE5C] disabled:opacity-50"
                          >
                            Inspect {link.claim_id}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#263244] pt-3 font-mono text-[11px] text-[#8FA1B3]">
                  <span>{item.rights_status}</span>
                  {safeUrl && (
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#F3AE5C] underline-offset-4 hover:underline"
                    >
                      <span>Original Record</span>
                      <ArrowUpRight size={13} weight="bold" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
