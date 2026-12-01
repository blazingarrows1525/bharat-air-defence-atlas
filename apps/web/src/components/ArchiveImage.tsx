import React from "react";
import { wikimediaResponsive } from "@/domain/wikimedia-images";

export interface ArchiveImageProps {
  src: string;
  alt: string;
  /** CSS sizes for the srcset, e.g. "(max-width: 768px) 100vw, 33vw". */
  sizes: string;
  /** The file's own pixel size (media.image_width / image_height), when known. */
  width?: number | null;
  height?: number | null;
  className?: string;
  /** Use "eager" only for the single above-the-fold image of a page. */
  loading?: "lazy" | "eager";
  fetchPriority?: "high" | "low" | "auto";
  onError?: () => void;
}

/**
 * A documentary photograph served straight from its archive. Commons files get a srcset of the
 * archive's own standard thumbnail widths (Slice F9, B-06); other hosts get the single file.
 * Rendered as a plain <img>: images are never proxied or re-encoded by this site.
 */
export function ArchiveImage({
  src,
  alt,
  sizes,
  width = null,
  height = null,
  className = "",
  loading = "lazy",
  fetchPriority,
  onError,
}: ArchiveImageProps) {
  const responsive = wikimediaResponsive(src, width);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={responsive.src}
      srcSet={responsive.srcSet ?? undefined}
      sizes={responsive.srcSet ? sizes : undefined}
      alt={alt}
      width={width ?? undefined}
      height={height ?? undefined}
      loading={loading}
      decoding="async"
      fetchPriority={fetchPriority}
      className={className}
      onError={onError}
    />
  );
}
