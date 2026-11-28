"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Camera, FilmSlate, ShieldCheck } from "@phosphor-icons/react";
import { formatMediaRoleLabel } from "@/domain/invariants";
import type { MediaAssetWithLinks, SamSystemRecord } from "@/domain/types";
import { MediaItemCard } from "./MediaItemCard";

interface MediaArchiveClientProps {
  datasetVersion: string;
  media: MediaAssetWithLinks[];
  systems: SamSystemRecord[];
}

export function MediaArchiveClient({
  datasetVersion,
  media,
  systems,
}: MediaArchiveClientProps) {
  const [selectedSystem, setSelectedSystem] = useState<string>("all");
  const [selectedType, setSelectedType] = useState<string>("all");
  const [selectedRole, setSelectedRole] = useState<string>("all");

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
      <header className="max-w-3xl space-y-3 border-b border-[#263244] pb-6">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#F3AE5C]">
          Documentary Media Archive &amp; Photographic Provenance (Section 23.5 / 23.12 #8)
        </p>
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#F1F5F9] sm:text-4xl">
          Official Launch Videos, Trial Stills &amp; Rights Registry
        </h1>
        <p className="text-sm leading-relaxed text-[#B0BEC5]">
          Verified official MoD/DRDO launch videos, GODL-India government release photographs, and
          public-domain hardware reference plates across dataset{" "}
          <span className="font-mono text-[#F1F5F9]">{datasetVersion}</span>. Third-party embeds load
          only after explicit user click; high-bandwidth multi-megabyte files stay external link-only.
        </p>
      </header>

      {/* Coverage Strip */}
      <section aria-label="Media rights summary" className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-[4px] border border-[#263244] bg-[#121923] p-4">
          <p className="flex items-center gap-1.5 font-mono text-xs text-[#F3AE5C]">
            <FilmSlate size={15} weight="bold" aria-hidden="true" />
            <span>Official &amp; Broadcast Videos</span>
          </p>
          <p className="mt-1 font-display text-2xl font-bold text-[#F1F5F9]">{videoCount}</p>
          <p className="mt-0.5 text-xs text-[#B0BEC5]">
            Privacy-enhanced youtube-nocookie embeds (0 frames auto-loaded)
          </p>
        </div>
        <div className="rounded-[4px] border border-[#263244] bg-[#121923] p-4">
          <p className="flex items-center gap-1.5 font-mono text-xs text-[#F3AE5C]">
            <Camera size={15} weight="bold" aria-hidden="true" />
            <span>Reviewed Still Photographs</span>
          </p>
          <p className="mt-1 font-display text-2xl font-bold text-[#F1F5F9]">{imageCount}</p>
          <p className="mt-0.5 text-xs text-[#B0BEC5]">
            {linkOnlyCount} heavy original(s) flagged link-only for mobile bandwidth efficiency
          </p>
        </div>
        <div className="rounded-[4px] border border-[#263244] bg-[#121923] p-4">
          <p className="flex items-center gap-1.5 font-mono text-xs text-emerald-300">
            <ShieldCheck size={15} weight="bold" aria-hidden="true" />
            <span>Photographic Rights Policy</span>
          </p>
          <p className="mt-1 font-display text-lg font-bold text-[#F1F5F9]">
            Attribution &amp; Non-Inflation
          </p>
          <p className="mt-0.5 text-xs text-[#B0BEC5]">
            No cropped attribution marks, stock photos, or unreviewed web scrapes
          </p>
        </div>
      </section>

      {/* Filter Controls */}
      <section aria-label="Filter media assets" className="grid grid-cols-1 gap-4 rounded-[4px] border border-[#263244] bg-[#121923] p-4 sm:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="media-system-filter" className="font-mono text-xs text-[#B0BEC5]">
            Filter by System
          </label>
          <select
            id="media-system-filter"
            value={selectedSystem}
            onChange={(e) => setSelectedSystem(e.target.value)}
            className="rounded-[4px] border border-[#3B4C66] bg-[#0B1016] px-3 py-2 text-sm text-[#F1F5F9]"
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
          <label htmlFor="media-type-filter" className="font-mono text-xs text-[#B0BEC5]">
            Media Format
          </label>
          <select
            id="media-type-filter"
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="rounded-[4px] border border-[#3B4C66] bg-[#0B1016] px-3 py-2 text-sm text-[#F1F5F9]"
          >
            <option value="all">All Formats</option>
            <option value="video">Launch &amp; Trial Video ({videoCount})</option>
            <option value="image">Documentary Images ({imageCount})</option>
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="media-role-filter" className="font-mono text-xs text-[#B0BEC5]">
            Evidence Role
          </label>
          <select
            id="media-role-filter"
            value={selectedRole}
            onChange={(e) => setSelectedRole(e.target.value)}
            className="rounded-[4px] border border-[#3B4C66] bg-[#0B1016] px-3 py-2 text-sm text-[#F1F5F9]"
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

      {/* Media Cards Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-[4px] border border-[#263244] bg-[#121923] p-6 text-sm text-[#B0BEC5]">
          No curated media records match the active filter combination.{" "}
          <button
            type="button"
            onClick={() => {
              setSelectedSystem("all");
              setSelectedType("all");
              setSelectedRole("all");
            }}
            className="font-mono text-xs text-[#F3AE5C] underline"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {filtered.map((item) => (
            <MediaItemCard
              key={item.media_id}
              item={item}
              systemLink={systemMap.get(item.system_id) ?? null}
              showFullProvenance
            />
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#263244] pt-6 text-xs text-[#8FA1B3]">
        <span>
          Systems without verified open-licensed media display explicit non-substitution tombstones on their dossiers.
        </span>
        <Link href="/catalogue" className="font-mono text-[#F3AE5C] hover:underline">
          Return to Verified Catalogue &rarr;
        </Link>
      </div>
    </div>
  );
}
