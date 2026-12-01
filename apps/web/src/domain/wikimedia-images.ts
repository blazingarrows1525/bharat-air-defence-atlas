/**
 * Slice F9 (B-06): responsive images from Wikimedia Commons' own thumbnail service.
 *
 * Commons serves pre-scaled copies of every file, but only at standard widths; any other width is
 * refused (HTTP 400), as is a thumbnail wider than the original. Pointing srcset at those standard
 * widths lets a phone fetch a 500 px copy instead of the 1280 px one, with no image proxy and no
 * rehosting: the file still comes from the archive that publishes it.
 */

/** Standard Commons thumbnail widths (verified against upload.wikimedia.org). */
export const WIKIMEDIA_THUMB_STEPS = [330, 500, 960, 1280, 1920] as const;

const THUMB_RE =
  /^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/thumb\/([0-9a-f]\/[0-9a-f]{2})\/([^/?#]+)\/(\d+)px-([^/?#]+)$/;
const ORIGINAL_RE = /^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/([0-9a-f]\/[0-9a-f]{2})\/([^/?#]+)$/;
const RASTER_RE = /\.(jpe?g|png|webp|gif)$/i;

export interface ResponsiveImage {
  /** Fallback source: the record's own URL, unchanged. */
  src: string;
  /** srcset with width descriptors, or null when the file cannot be served responsively. */
  srcSet: string | null;
  /** Widths offered in srcSet, ascending. */
  widths: number[];
}

/**
 * Builds a srcset for a Commons image. `originalWidth` is the file's own pixel width
 * (media.image_width); without it only widths up to an existing thumbnail's are offered.
 */
export function wikimediaResponsive(url: string, originalWidth?: number | null): ResponsiveImage {
  const none: ResponsiveImage = { src: url, srcSet: null, widths: [] };
  const original = typeof originalWidth === "number" && originalWidth > 0 ? originalWidth : null;

  const thumb = THUMB_RE.exec(url);
  if (thumb) {
    const [, hash, file, px, suffix] = thumb;
    const existing = Number(px);
    // Widths up to the existing thumbnail are always safe; larger ones only below the original's width.
    const widths = WIKIMEDIA_THUMB_STEPS.filter((w) => w <= existing || (original !== null && w < original));
    if (widths.length === 0) return none;
    const base = `https://upload.wikimedia.org/wikipedia/commons/thumb/${hash}/${file}`;
    return {
      src: url,
      srcSet: widths.map((w) => `${base}/${w}px-${suffix} ${w}w`).join(", "),
      widths: [...widths],
    };
  }

  const orig = ORIGINAL_RE.exec(url);
  if (orig && original !== null && RASTER_RE.test(orig[2] ?? "")) {
    const [, hash, file] = orig;
    const widths = WIKIMEDIA_THUMB_STEPS.filter((w) => w < original);
    const base = `https://upload.wikimedia.org/wikipedia/commons/thumb/${hash}/${file}`;
    const entries = widths.map((w) => `${base}/${w}px-${file} ${w}w`);
    entries.push(`${url} ${original}w`);
    return { src: url, srcSet: entries.join(", "), widths: [...widths, original] };
  }

  return none;
}
