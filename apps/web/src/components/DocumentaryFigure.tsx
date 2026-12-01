"use client";

import React, { useState } from "react";
import { ArchiveImage } from "@/components/ArchiveImage";
import Link from "next/link";
import { ArrowUpRight, Camera, ImageBroken } from "@phosphor-icons/react";
import { formatMediaRoleLabel, sanitizeExternalUrl } from "@/domain/invariants";
import { formatMediaDateLine } from "@/domain/media-presentation";
import type { MediaAssetRecord } from "@/domain/types";

export interface DocumentaryFigureProps {
  item: MediaAssetRecord;
  /** Load eagerly with high fetch priority (use only for the single above-the-fold hero). */
  priority?: boolean;
  /** Optional dossier link shown in the credit line (homepage usage). */
  systemLink?: { name: string; slug: string } | null;
  sizes?: string;
  className?: string;
}

/**
 * Museum-style documentary still: large image, always-visible credit line
 * (publisher · date · rights · source record) and the evidentiary boundary.
 * Renders a tombstone card, never a substitute image, when the remote file fails.
 */
export function DocumentaryFigure({
  item,
  priority = false,
  systemLink = null,
  sizes = "(max-width: 1024px) 100vw, 42vw",
  className = "",
}: DocumentaryFigureProps) {
  const [broken, setBroken] = useState(false);
  const imageUrl = item.thumbnail_url ? sanitizeExternalUrl(item.thumbnail_url) : null;
  const recordUrl = sanitizeExternalUrl(item.canonical_url);
  const showImage = Boolean(imageUrl) && !broken;

  return (
    <figure className={`flex flex-col ${className}`}>
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[4px] border border-line bg-surface">
        {showImage && imageUrl ? (
          <ArchiveImage
            src={imageUrl}
            alt={item.title}
            width={item.image_width}
            height={item.image_height}
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : undefined}
            sizes={sizes}
            className="absolute inset-0 h-full w-full object-cover"
            onError={() => setBroken(true)}
          />
        ) : (
          <div className="atlas-grid-bg flex h-full flex-col items-center justify-center gap-2 p-6 text-center">
            <ImageBroken size={26} weight="bold" className="text-accent-ink" aria-hidden="true" />
            <p className="font-mono text-xs font-semibold text-ink">
              Remote image unavailable right now
            </p>
            <p className="max-w-[40ch] text-xs leading-relaxed text-ink-2">
              The archival record below is preserved. No substitute image is shown.
            </p>
          </div>
        )}
        <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-[4px] border border-accent-line/50 bg-canvas/90 px-2 py-1 font-mono text-[11px] uppercase tracking-wider text-accent-ink">
          <Camera size={13} weight="bold" aria-hidden="true" />
          {formatMediaRoleLabel(item.evidence_role)}
        </span>
      </div>

      <figcaption className="mt-4 space-y-3 border-l-2 border-accent-edge pl-4">
        <p className="font-display text-base font-semibold leading-snug text-ink">
          {item.title}
        </p>
        <p className="font-mono text-xs leading-relaxed text-ink-2">
          <span>{item.attribution}</span>
          <span aria-hidden="true"> · </span>
          <span>{formatMediaDateLine(item)}</span>
          <span aria-hidden="true"> · </span>
          <span>Rights: {item.licence_label}</span>
          <span aria-hidden="true"> · </span>
          <span>Source {item.source_id}</span>
        </p>
        {item.evidence_role === "illustration" && (
          <p className="text-sm font-semibold leading-relaxed text-ink">
            Reference image: it may not show the configuration used in Indian service.
          </p>
        )}
        <p className="text-sm leading-relaxed text-ink-2">
          <span className="font-semibold text-ink">Does not establish: </span>
          {item.what_it_does_not_prove}
        </p>
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs">
          {systemLink && (
            <Link
              href={`/systems/${systemLink.slug}`}
              className="text-accent-ink underline-offset-4 hover:underline"
            >
              {systemLink.name} dossier
            </Link>
          )}
          {recordUrl && (
            <a
              href={recordUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-accent-ink underline-offset-4 hover:underline"
            >
              <span>Original record ({item.publisher})</span>
              <ArrowUpRight size={12} weight="bold" aria-hidden="true" />
            </a>
          )}
        </p>
      </figcaption>
    </figure>
  );
}
