"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Camera, FilmSlate, ShieldCheck } from "@phosphor-icons/react";
import { formatMediaRoleLabel } from "@/domain/invariants";
import type { LaunchAudioKind, MediaAssetWithLinks, SamSystemRecord } from "@/domain/types";
import { MediaItemCard } from "./MediaItemCard";

/** Items of each kind shown before the reader asks for the rest (three rows on desktop). */
const FIRST_SET = 9;
/** Videos and photographs shown first on phones (long phone pages). */
const PHONE_FIRST_SET = 3;

interface MediaArchiveClientProps {
  datasetVersion: string;
  media: MediaAssetWithLinks[];
  systems: SamSystemRecord[];
  audioByMedia?: Record<string, { audio: LaunchAudioKind; launch_at_s: number | null; system_level?: boolean }>;
}

export function MediaArchiveClient({
  datasetVersion,
  media,
  systems,
  audioByMedia = {},
}: MediaArchiveClientProps) {
  const [selectedSystem, setSelectedSystem] = useState<string>("all");
  const [selectedType, setSelectedType] = useState<string>("all");
  const [selectedRole, setSelectedRole] = useState<string>("all");
  // Unfiltered, the archive opens with a first set of clips and of photographs; each set has its
  // own "Show all" control, so the page stays short until the reader asks for more.
  const [showAllVideos, setShowAllVideos] = useState<boolean>(false);
  const [showAllStills, setShowAllStills] = useState<boolean>(false);

  const systemMap = useMemo(
    () => new Map(systems.map((s) => [s.system_id, { name: s.name, slug: s.slug }])),
    [systems]
  );

  const roles = useMemo(
    () => Array.from(new Set(media.map((m) => m.evidence_role))).sort(),
    [media]
  );

  const filtered = useMemo(() => {
    return media.filter((item) => {
      if (selectedSystem !== "all" && item.system_id !== selectedSystem) return false;
      if (selectedType !== "all" && item.media_type !== selectedType) return false;
      if (selectedRole !== "all" && item.evidence_role !== selectedRole) return false;
      return true;
    });
  }, [media, selectedSystem, selectedType, selectedRole]);

  const videoCount = media.filter((m) => m.media_type === "video").length;
  const imageCount = media.filter((m) => m.media_type === "image").length;
  const linkOnlyCount = media.filter((m) => m.availability_status === "link_only").length;

  return (
    <div className="mx-auto max-w-[1400px] space-y-10 px-4 py-10 sm:px-6">
      <header className="max-w-3xl space-y-3 border-b border-line pb-6">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-accent-ink">
          Documentary Media Archive &amp; Photographic Provenance
        </p>
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          Official Launch Videos, Trial Stills &amp; Rights Registry
        </h1>
        <p className="text-sm leading-relaxed text-ink-2">
          Verified official MoD/DRDO launch videos, GODL-India government release photographs, and
          public-domain hardware reference plates across dataset{" "}
          <span className="font-mono text-ink">{datasetVersion}</span>. Third-party embeds load
          only after explicit user click; high-bandwidth multi-megabyte files stay external link-only.
        </p>
      </header>

      {/* Coverage Strip */}
      <section aria-label="Media rights summary" className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-[4px] border border-line bg-surface p-4">
          <p className="flex items-center gap-1.5 font-mono text-xs text-accent-ink">
            <FilmSlate size={15} weight="bold" aria-hidden="true" />
            <span>Official &amp; Broadcast Videos</span>
          </p>
          <p className="mt-1 font-display text-2xl font-bold text-ink">{videoCount}</p>
          <p className="mt-1 text-sm text-ink-2">
            Privacy-enhanced youtube-nocookie embeds (0 frames auto-loaded)
          </p>
        </div>
        <div className="rounded-[4px] border border-line bg-surface p-4">
          <p className="flex items-center gap-1.5 font-mono text-xs text-accent-ink">
            <Camera size={15} weight="bold" aria-hidden="true" />
            <span>Reviewed Still Photographs</span>
          </p>
          <p className="mt-1 font-display text-2xl font-bold text-ink">{imageCount}</p>
          <p className="mt-1 text-sm text-ink-2">
            {linkOnlyCount} heavy original(s) flagged link-only for mobile bandwidth efficiency
          </p>
        </div>
        <div className="rounded-[4px] border border-line bg-surface p-4">
          <p className="flex items-center gap-1.5 font-mono text-xs text-ok-ink">
            <ShieldCheck size={15} weight="bold" aria-hidden="true" />
            <span>Photographic Rights Policy</span>
          </p>
          <p className="mt-1 font-display text-lg font-bold text-ink">
            Attribution &amp; Non-Inflation
          </p>
          <p className="mt-1 text-sm text-ink-2">
            No cropped attribution marks, stock photos, or unreviewed web scrapes
          </p>
        </div>
      </section>

      {/* Filter Controls */}
      <section aria-label="Filter media assets" className="grid grid-cols-1 gap-4 rounded-[4px] border border-line bg-surface p-4 sm:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="media-system-filter" className="font-mono text-xs text-ink-2">
            Filter by System
          </label>
          <select
            id="media-system-filter"
            value={selectedSystem}
            onChange={(e) => setSelectedSystem(e.target.value)}
            className="rounded-[4px] border border-line-strong bg-canvas px-3 py-2 text-sm text-ink"
          >
            <option value="all">All Systems ({media.length} items)</option>
            {systems
              .filter((sys) => media.some((m) => m.system_id === sys.system_id))
              .map((sys) => (
                <option key={sys.system_id} value={sys.system_id}>
                  {sys.name}
                </option>
              ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="media-type-filter" className="font-mono text-xs text-ink-2">
            Media Format
          </label>
          <select
            id="media-type-filter"
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="rounded-[4px] border border-line-strong bg-canvas px-3 py-2 text-sm text-ink"
          >
            <option value="all">All Formats</option>
            <option value="video">Launch &amp; Trial Video ({videoCount})</option>
            <option value="image">Documentary Images ({imageCount})</option>
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="media-role-filter" className="font-mono text-xs text-ink-2">
            Evidence Role
          </label>
          <select
            id="media-role-filter"
            value={selectedRole}
            onChange={(e) => setSelectedRole(e.target.value)}
            className="rounded-[4px] border border-line-strong bg-canvas px-3 py-2 text-sm text-ink"
          >
            <option value="all">All Evidence Roles</option>
            {roles.map((r) => (
              <option key={r} value={r}>
                {formatMediaRoleLabel(r)}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* Media Cards Grid (Slice F10: an h2 so the outline does not jump from h1 to the cards' h3) */}
      <h2 className="font-display text-2xl font-bold text-ink">
        Records <span className="font-sans text-sm font-normal text-ink-3">({filtered.length})</span>
      </h2>
      {filtered.length === 0 ? (
        <div className="rounded-[4px] border border-line bg-surface p-6 text-sm text-ink-2">
          No curated media records match the active filter combination.{" "}
          <button
            type="button"
            onClick={() => {
              setSelectedSystem("all");
              setSelectedType("all");
              setSelectedRole("all");
            }}
            className="font-mono text-xs text-accent-ink underline"
          >
            Reset Filters
          </button>
        </div>
      ) : (() => {
        const isFiltered =
          selectedSystem !== "all" || selectedType !== "all" || selectedRole !== "all";
        const videos = filtered.filter((m) => m.media_type === "video");
        const stills = filtered.filter((m) => m.media_type !== "video");
        const videoCount = isFiltered || showAllVideos ? videos.length : Math.min(videos.length, FIRST_SET);
        const stillCount = isFiltered || showAllStills ? stills.length : Math.min(stills.length, FIRST_SET);
        // Phones show a shorter first set of each type (long phone pages); the same buttons open the rest.
        const visibleItems = [
          ...videos.slice(0, videoCount).map((item, i) => ({ item, extra: !isFiltered && !showAllVideos && i >= PHONE_FIRST_SET })),
          ...stills.slice(0, stillCount).map((item, i) => ({ item, extra: !isFiltered && !showAllStills && i >= PHONE_FIRST_SET })),
        ];
        const moreButton = (shown: number, total: number, open: boolean, toggle: () => void, noun: string) =>
          total > PHONE_FIRST_SET && (
            <button
              type="button"
              aria-expanded={open}
              onClick={toggle}
              className={`rounded-[4px] border border-line-strong bg-surface px-4 py-2 text-sm font-medium text-accent-ink transition hover:border-accent-line ${total > FIRST_SET ? "" : "lg:hidden"}`}
            >
              {open ? `Show fewer ${noun}` : `Show all ${total} ${noun}`}
            </button>
          );
        return (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3" data-phone-collapsed="true">
              {visibleItems.map(({ item, extra }) => (
                <div key={item.media_id} className="flex min-w-0 flex-col [&>article]:flex-1" {...(extra ? { "data-phone-extra": "" } : {})}>
                  <MediaItemCard
                    item={item}
                    audio={audioByMedia[item.media_id] ?? null}
                    systemLink={systemMap.get(item.system_id) ?? null}
                    showFullProvenance
                  />
                </div>
              ))}
            </div>
            {!isFiltered && (videos.length > PHONE_FIRST_SET || stills.length > PHONE_FIRST_SET) && (
              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-4">
                <p className="text-sm text-ink-3">
                  The archive holds {videos.length} videos and {stills.length} photographs; the first of each are shown. Filters above search the whole archive.
                </p>
                <div className="flex flex-wrap gap-2">
                  {moreButton(videoCount, videos.length, showAllVideos, () => setShowAllVideos((v) => !v), "videos")}
                  {moreButton(stillCount, stills.length, showAllStills, () => setShowAllStills((v) => !v), "photographs")}
                </div>
              </div>
            )}
          </div>
        );
      })()}

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6 text-xs text-ink-3">
        <span>
          Systems without verified open-licensed media display explicit non-substitution tombstones on their dossiers.
        </span>
        <Link href="/catalogue" className="font-mono text-accent-ink hover:underline">
          Return to Verified Catalogue &rarr;
        </Link>
      </div>
    </div>
  );
}
