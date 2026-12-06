"use client";

import React, { useState } from "react";
import { ArchiveImage } from "@/components/ArchiveImage";
import { useExclusivePlayback } from "@/components/useExclusivePlayback";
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
  formatMediaSubjectLabel,
  isAllowlistedEmbedUrl,
  isPreClickImageUrl,
  sanitizeExternalUrl,
} from "@/domain/invariants";
import type { AtomicClaimRecord, LaunchAudioKind, MediaAssetWithLinks } from "@/domain/types";

function formatTimeRange(start: number | null, end: number | null): string | null {
  if (start === null && end === null) return null;
  const fmt = (n: number) => `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, "0")}`;
  return `${fmt(start ?? 0)}–${end !== null ? fmt(end) : "end"}`;
}

export interface MediaItemCardProps {
  item: MediaAssetWithLinks;
  /** Measured soundtrack verdict for a launch clip (data/seed/launch_audio.json). */
  audio?: { audio: LaunchAudioKind; launch_at_s: number | null; system_level?: boolean } | null;
  systemLink?: { name: string; slug: string } | null;
  claimMap?: Map<string, AtomicClaimRecord>;
  onInspectClaim?: (claim: AtomicClaimRecord) => void;
  showFullProvenance?: boolean;
  /** Still already displayed elsewhere on the page (dossier hero): show a pointer instead of repeating it. */
  suppressPreview?: boolean;
}

/** m:ss.s for a time inside a clip. */
function formatClock(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, "0")}`;
}

export function MediaItemCard({
  item,
  systemLink,
  claimMap,
  onInspectClaim,
  showFullProvenance = false,
  suppressPreview = false,
  audio = null,
}: MediaItemCardProps) {
  const [imgBroken, setImgBroken] = useState(false);
  const [embedBlocked, setEmbedBlocked] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  // NP-13: on phones the evidence limits, provenance rows and claim links fold behind one button.
  const [detailsOpen, setDetailsOpen] = useState(false);
  const detailsId = `media-${item.media_id}-details`;

  const safeWatchUrl = sanitizeExternalUrl(item.canonical_url);
  const isVideo = item.media_type === "video";
  const canEmbed =
    isVideo &&
    item.availability_status === "available" &&
    isAllowlistedEmbedUrl(item.embed_url) &&
    !embedBlocked;
  // Rights-cleared Commons footage plays natively (media-src allows upload.wikimedia.org only).
  const nativeFile =
    isVideo &&
    item.availability_status === "available" &&
    typeof item.video_file_url === "string" &&
    item.video_file_url.startsWith("https://upload.wikimedia.org/")
      ? item.video_file_url
      : null;
  const canPlay = canEmbed || Boolean(nativeFile);
  // App-wide single-player rule: this card shows a live player only while it holds the playback
  // slot. Starting any other clip (or simulator sound) takes the slot and unmounts this player.
  const playback = useExclusivePlayback(nativeFile ? "native-video" : "youtube-iframe");
  const isLoaded = playback.isActive && canPlay;
  const startPlayback = () => {
    setLoadFailed(false);
    playback.request();
  };
  const durationLabel = formatMediaDuration(item.video_duration_seconds);
  const subjectLabel = formatMediaSubjectLabel(item.depicts);
  // Only archive photo hosts load with the page; a YouTube thumbnail (i.ytimg.com) never does.
  const previewUrl = isPreClickImageUrl(item.thumbnail_url) ? item.thumbnail_url : null;
  const showInlineImage =
    !isVideo &&
    item.availability_status === "available" &&
    Boolean(previewUrl) &&
    !imgBroken;

  return (
    <article
      id={`media-${item.media_id}`}
      data-playback-state={isLoaded ? "active" : "idle"}
      data-phone-folded={detailsOpen ? undefined : "true"}
      className="atlas-hover-card flex scroll-mt-32 flex-col justify-between rounded-[4px] border border-line bg-surface p-4 sm:p-5">
      <div className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-[4px] border border-accent-line/40 bg-accent-tint px-2 py-0.5 text-accent-ink">
              {isVideo ? (
                <FilmSlate size={13} weight="bold" aria-hidden="true" />
              ) : (
                <Camera size={13} weight="bold" aria-hidden="true" />
              )}
              <span>{formatMediaRoleLabel(item.evidence_role)}</span>
            </span>
            {subjectLabel && (
              <span className="rounded-[4px] border border-line-strong bg-canvas px-2 py-0.5 uppercase tracking-[0.08em] text-ink">
                <span className="sr-only">Depicts: </span>
                {subjectLabel}
              </span>
            )}
            {systemLink && (
              <Link
                href={`/systems/${systemLink.slug}`}
                className="rounded-[4px] border border-line bg-canvas px-2 py-0.5 text-ink-2 transition hover:border-accent-line hover:text-accent-ink"
              >
                {systemLink.name}
              </Link>
            )}
          </div>
          <div className="flex items-center gap-2 text-ink-3">
            {(item.event_date || item.publication_date) && (
              <span>{item.event_date ?? item.publication_date}</span>
            )}
            {isVideo && durationLabel && <span>· {durationLabel}</span>}
          </div>
        </div>

        {/* Video Click-to-Load Player OR Archival Still Viewer */}
        {isVideo ? (
          <>
          <div className="relative aspect-video w-full overflow-hidden rounded-[4px] border border-line bg-canvas">
            {isLoaded && nativeFile ? (
              <video
                src={nativeFile}
                poster={previewUrl ?? undefined}
                controls
                autoPlay
                playsInline
                preload="metadata"
                className="h-full w-full bg-canvas object-contain"
                aria-label={item.title}
                onError={() => {
                  setLoadFailed(true);
                  playback.release();
                }}
                onEnded={playback.release}
              />
            ) : isLoaded && item.embed_url ? (
              <iframe
                src={`${item.embed_url}?rel=0&modestbranding=1`}
                title={item.title}
                className="h-full w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              />
            ) : item.availability_status === "available" &&
              previewUrl &&
              !imgBroken &&
              !embedBlocked ? (
              <div className="relative h-full w-full">
                <ArchiveImage
                  src={previewUrl}
                  alt={`Thumbnail frame for ${item.title}`}
                  width={item.image_width}
                  height={item.image_height}
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="absolute inset-0 h-full w-full object-cover opacity-85"
                  onError={() => setImgBroken(true)}
                />
                <div
                  data-theme="stage"
                  className="absolute inset-0 flex flex-col items-center justify-center bg-black/45 p-4 text-center"
                >
                  {canPlay && (
                    <button
                      type="button"
                      onClick={startPlayback}
                      className="inline-flex items-center gap-2 rounded-[4px] bg-accent px-4 py-2 font-mono text-xs font-semibold text-on-accent shadow-lg transition hover:bg-accent-hover"
                    >
                      <PlayCircle size={18} weight="bold" aria-hidden="true" />
                      <span>{nativeFile ? "Play launch footage" : "Load Official Clip (Click to Play)"}</span>
                    </button>
                  )}
                  <p className="mt-2 font-mono text-xs text-ink">
                    {nativeFile
                      ? "Plays from Wikimedia Commons only after you click"
                      : "Privacy-enhanced YouTube embed loads only after click"}
                  </p>
                </div>
              </div>
            ) : canEmbed ? (
              <div
                data-theme="stage"
                className="flex h-full flex-col items-center justify-center gap-2 bg-canvas p-5 text-center"
              >
                <FilmSlate size={26} weight="bold" className="text-accent-ink" aria-hidden="true" />
                <p className="max-w-[36ch] font-display text-sm font-semibold text-ink">{item.title}</p>
                <p className="font-mono text-xs text-ink-2">
                  {item.publisher}
                  {durationLabel ? ` · ${durationLabel}` : ""}
                </p>
                <button
                  type="button"
                  onClick={startPlayback}
                  className="mt-1 inline-flex items-center gap-2 rounded-[4px] bg-accent px-4 py-2 font-mono text-xs font-semibold text-on-accent shadow-lg transition hover:bg-accent-hover"
                >
                  <PlayCircle size={18} weight="bold" aria-hidden="true" />
                  <span>Play on YouTube</span>
                </button>
                <p className="font-mono text-xs text-ink-3">
                  Nothing loads from YouTube or Google until you click
                </p>
              </div>
            ) : (
              <div className="flex h-full flex-col items-center justify-center p-5 text-center">
                <LinkBreak size={24} weight="bold" className="text-accent-ink" aria-hidden="true" />
                <p className="mt-2 font-mono text-xs font-semibold text-ink">
                  {canPlay
                    ? "Click to load the video clip"
                    : "Direct video playback unavailable; external record preserved"}
                </p>
                {canPlay && (
                  <button
                    type="button"
                    onClick={startPlayback}
                    className="mt-3 inline-flex items-center gap-2 rounded-[4px] bg-accent px-3.5 py-1.5 font-mono text-xs font-semibold text-on-accent hover:bg-accent-hover"
                  >
                    <PlayCircle size={16} weight="bold" aria-hidden="true" />
                    <span>Load Official Clip</span>
                  </button>
                )}
              </div>
            )}
          </div>
          {loadFailed && !isLoaded && (
            <p role="status" className="font-mono text-xs leading-relaxed text-accent-ink">
              The clip could not be loaded. Press play to try again, or open the publisher page below.
            </p>
          )}
          {audio && (
            <p className="font-mono text-xs leading-relaxed text-ink-2">
              <span className="text-ink-3">Sound: </span>
              {audio.audio === "natural"
                ? `natural sound of the launch${audio.launch_at_s !== null ? `, heard at ${formatClock(audio.launch_at_s)}` : ""}${audio.system_level ? " (system-level clip; exact round not named in source)" : ""}`
                : audio.audio === "music"
                  ? "music soundtrack, not the launch sound"
                  : "not verified as launch sound"}
            </p>
          )}
          </>
        ) : (
          <div
            className={`relative w-full overflow-hidden rounded-[4px] border border-line bg-canvas ${
              suppressPreview ? "py-6" : "aspect-[16/10]"
            }`}
          >
            {suppressPreview ? (
              <a
                href="#dossier-hero"
                className="flex h-full flex-col items-center justify-center gap-1 p-4 text-center font-mono text-xs text-accent-ink underline-offset-4 hover:underline"
              >
                <span>Photograph shown at the top of this dossier</span>
                <span className="text-ink-3">Full provenance and claim links below</span>
              </a>
            ) : showInlineImage && previewUrl ? (
              <ArchiveImage
                src={previewUrl}
                alt={item.title}
                width={item.image_width}
                height={item.image_height}
                sizes="(max-width: 768px) 100vw, 33vw"
                className="absolute inset-0 h-full w-full object-cover"
                onError={() => setImgBroken(true)}
              />
            ) : (
              <div className="flex h-full flex-col items-center justify-center p-4 text-center">
                <WarningCircle size={22} weight="bold" className="text-accent-ink" aria-hidden="true" />
                <p className="mt-2 font-mono text-xs text-ink-2">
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
              onClick={playback.release}
              className="rounded-[4px] border border-line-strong bg-canvas px-2.5 py-1 font-mono text-xs text-ink-2 hover:border-accent-line"
            >
              Unload Embed
            </button>
            <button
              type="button"
              onClick={() => {
                setEmbedBlocked(true);
                playback.release();
              }}
              className="rounded-[4px] border border-line-strong bg-canvas px-2.5 py-1 font-mono text-xs text-ink-2 hover:border-accent-line"
            >
              Report Embed Blocked
            </button>
          </div>
        )}

        <div className="space-y-1">
          <h3 className="font-display text-base font-semibold text-ink sm:text-lg">
            {item.title}
          </h3>
          <p className="font-mono text-xs text-ink-3">Publisher: {item.publisher}</p>
          <p className="text-sm leading-relaxed text-ink-2">{item.caption}</p>
        </div>

        <button
          type="button"
          aria-expanded={detailsOpen}
          aria-controls={detailsId}
          onClick={() => setDetailsOpen((prev) => !prev)}
          className="w-full rounded-[4px] border border-line-strong bg-canvas px-3 py-2 text-left text-sm font-medium text-accent-ink hover:border-accent-line lg:hidden"
        >
          {detailsOpen ? "Hide evidence limits and provenance" : "Show evidence limits and provenance"}
        </button>

        {/* Evidentiary Boundary Box */}
        <div id={detailsId} data-phone-fold="" className="space-y-1.5 rounded-[4px] border border-line bg-canvas p-3 text-sm">
          <p className="leading-relaxed text-ink">
            <span className="font-mono font-semibold text-ok-ink">What this shows:</span>{" "}
            {item.what_it_shows}
          </p>
          <p className="leading-relaxed text-ink-2">
            <span className="font-mono font-semibold text-accent-ink">What it does not prove:</span>{" "}
            {item.what_it_does_not_prove}
          </p>
        </div>

        {/* Section 23.12 #8 Photographic & Video Provenance Metadata */}
        {showFullProvenance && (
          <dl className="grid grid-cols-1 gap-x-4 gap-y-1 rounded-[4px] border border-line bg-canvas/70 px-3 py-2 font-mono text-xs text-ink-3 sm:grid-cols-2">
            <div className="min-w-0 sm:col-span-2 flex flex-wrap justify-between gap-2">
              <dt className="text-ink-2">Attribution:</dt>
              <dd className="text-right text-ink">{item.attribution}</dd>
            </div>
            <div data-phone-fold="" className="flex flex-wrap justify-between gap-2">
              <dt className="text-ink-2">Availability:</dt>
              <dd className="text-right text-accent-ink">{item.availability_status}</dd>
            </div>
            <div data-phone-fold="" className="flex flex-wrap justify-between gap-2">
              <dt className="text-ink-2">Source:</dt>
              <dd className="text-right text-ink">{item.source_id}</dd>
            </div>
            <div data-phone-fold="" className="sm:col-span-2 flex flex-wrap justify-between gap-2">
              <dt className="text-ink-2">Last Checked:</dt>
              <dd className="text-right text-ink">{item.last_checked_at}</dd>
            </div>
          </dl>
        )}

        {/* Reviewed MediaClaimLink References */}
        {item.claim_links.length > 0 && (
          <div data-phone-fold="" className="space-y-1.5">
            <p className="font-mono text-xs uppercase tracking-wider text-ink-3">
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
                      className="rounded-[4px] border border-line-strong bg-canvas px-2.5 py-1 font-mono text-xs text-accent-ink transition hover:border-accent-line"
                    >
                      {label}
                    </button>
                  );
                }
                return systemLink ? (
                  <Link
                    key={link.link_id}
                    href={`/systems/${systemLink.slug}#claims`}
                    className="rounded-[4px] border border-line-strong bg-canvas px-2.5 py-1 font-mono text-xs text-accent-ink transition hover:border-accent-line"
                  >
                    {label}
                  </Link>
                ) : (
                  <span
                    key={link.link_id}
                    className="rounded-[4px] border border-line bg-canvas px-2.5 py-1 font-mono text-xs text-ink-2"
                  >
                    {label}
                  </span>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 font-mono text-xs text-ink-3">
        <span className="inline-flex items-center gap-1 text-ok-ink">
          <ShieldCheck size={13} weight="bold" aria-hidden="true" />
          <span>{item.licence_label}</span>
        </span>
        {safeWatchUrl && (
          <a
            href={safeWatchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-accent-ink underline-offset-4 hover:underline"
          >
            <span>{isVideo ? "Watch on Publisher Page" : "Original Record"}</span>
            <ArrowUpRight size={13} weight="bold" aria-hidden="true" />
          </a>
        )}
      </div>
    </article>
  );
}
