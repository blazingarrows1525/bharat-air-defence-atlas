/**
 * P2-7: graphics quality tiers for the launch stage, as data so they can be tested.
 *
 * - Standard: phones and low-power devices.
 * - Cinematic: the desktop default (bloom, depth of field, motion blur, heat haze).
 * - Ultra: an opt-in desktop tier with 4K skies and ground on any canvas, denser smoke and
 *   vegetation, larger and softer shadows, supersampling and 8x MSAA.
 *
 * When the frame rate falls the stage steps down one tier at a time.
 */
export type GraphicsQuality = "ultra" | "cinematic" | "standard";

/** Highest first. */
export const QUALITY_ORDER: readonly GraphicsQuality[] = ["ultra", "cinematic", "standard"];

export interface TierSpec {
  /** Post effects (bloom, depth of field, motion blur), heat haze and shadow-casting vegetation. */
  effects: boolean;
  /** Sun shadow map size, px, and the soft filter radius in shadow-map texels (PCF, Vogel disc). */
  shadowMapPx: number;
  shadowRadius: number;
  /** Device-pixel-ratio range for the canvas. */
  dpr: [number, number];
  /** MSAA samples on the post-processing target (effects tiers only). */
  msaa: number;
  /** Vegetation counts as a share of the biome's Cinematic counts. */
  floraFactor: number;
  /** Smoke trail puffs: per second near the pad, spacing in body diameters, minimum spacing, cap. */
  trail: { perS: number; spacingD: number; minSpacingM: number; max: number };
  /** Photographed sky and ground resolution: always 4K, 4K on a large canvas, or 2K. */
  photo: "4k" | "4k-large" | "2k";
}

export const TIERS: Record<GraphicsQuality, TierSpec> = {
  ultra: {
    effects: true,
    shadowMapPx: 4096,
    shadowRadius: 4,
    dpr: [1.5, 2],
    msaa: 8,
    floraFactor: 1.6,
    trail: { perS: 220, spacingD: 1.5, minSpacingM: 0.6, max: 24000 },
    photo: "4k",
  },
  cinematic: {
    effects: true,
    shadowMapPx: 2048,
    shadowRadius: 1,
    dpr: [1, 2],
    msaa: 4,
    floraFactor: 1,
    trail: { perS: 140, spacingD: 2.2, minSpacingM: 0.9, max: 14000 },
    photo: "4k-large",
  },
  standard: {
    effects: false,
    shadowMapPx: 1024,
    shadowRadius: 1,
    dpr: [1, 1.25],
    msaa: 4,
    floraFactor: 0.4,
    trail: { perS: 60, spacingD: 3.5, minSpacingM: 1.4, max: 6000 },
    photo: "2k",
  },
};

/** The next tier down, or null at the bottom. */
export function lowerQuality(q: GraphicsQuality): GraphicsQuality | null {
  const i = QUALITY_ORDER.indexOf(q);
  return i >= 0 && i < QUALITY_ORDER.length - 1 ? QUALITY_ORDER[i + 1]! : null;
}

/** Ultra is offered only on desktop-class devices: a fine pointer, more than four cores and a wide window. */
export function ultraAvailable(d: { coarsePointer: boolean; cores: number; viewportCssWidth: number }): boolean {
  return !d.coarsePointer && d.cores > 4 && d.viewportCssWidth >= 1024;
}
