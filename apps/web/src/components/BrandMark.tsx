import React from "react";

export type BrandVariant = "horizontal" | "stacked" | "symbol";
export type BrandTone = "stage" | "museum" | "mono";

/**
 * Record Trace mark (P3): a trajectory rising from the horizon, drawn as a trail of points that
 * grow from horizon violet to plume amber and end in a spark: the atlas's "drawn from the record",
 * each point a cited fact. Independent and non-governmental: it never reproduces Indian state
 * emblems, flags or service crests.
 */
const TRACE_POINTS: Array<[number, number, number]> = [
  [17, 41.5, 1.8],
  [21.8, 33.8, 2.2],
  [27.8, 27, 2.6],
  [34.8, 21.6, 3],
  [42.4, 17.6, 3.3],
];
const TONES: Record<BrandTone, { horizon: string; points: string[]; spark: string }> = {
  stage: { horizon: "#e7eaee", points: ["#7fa6c2", "#A8A0E4", "#C7A6BE", "#E8AE86", "#e3a83e"], spark: "#efbd62" },
  museum: { horizon: "#12283B", points: ["#1D5F8A", "#3D5C7E", "#6A5466", "#8A5232", "#9A4D0B"], spark: "#9A4D0B" },
  mono: { horizon: "currentColor", points: Array(5).fill("currentColor"), spark: "currentColor" },
};

export function BrandMark({
  className = "h-8 w-8",
  tone = "stage",
  decorative = true,
}: {
  className?: string;
  tone?: BrandTone;
  decorative?: boolean;
}) {
  const t = TONES[tone];
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden={decorative ? "true" : undefined}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : "Bharat Air Defence Atlas Record Trace emblem"}
      className={className}
    >
      <path d="M6 50 H58" stroke={t.horizon} strokeWidth="3.5" strokeLinecap="round" />
      <path d="M13 50 V45.5" stroke={t.horizon} strokeWidth="3" strokeLinecap="round" />
      {TRACE_POINTS.map(([x, y, r], i) => (
        <circle key={i} cx={x} cy={y} r={r} fill={t.points[i]} />
      ))}
      <path d="M51.5 4.5 L53.7 10.8 L60 13 L53.7 15.2 L51.5 21.5 L49.3 15.2 L43 13 L49.3 10.8 Z" fill={t.spark} />
    </svg>
  );
}

/**
 * Complete Record Trace lockup supporting horizontal (header/footer), stacked (brand sheet/cards),
 * and symbol-only variants across dark stage, museum light paper, and monochrome contexts.
 */
export function BrandLockup({
  variant = "horizontal",
  tone = "stage",
  compact = false,
}: {
  variant?: BrandVariant;
  tone?: BrandTone;
  compact?: boolean;
}) {
  const titleColor = tone === "museum" ? "text-ink" : tone === "mono" ? "text-current" : "text-ink";
  const subtitleColor =
    tone === "museum" ? "text-ink-3" : tone === "mono" ? "text-current opacity-80" : "text-ink-3";

  if (variant === "symbol") {
    return (
      <span className="inline-flex items-center">
        <BrandMark className={compact ? "h-7 w-7" : "h-10 w-10"} tone={tone} decorative={false} />
      </span>
    );
  }

  if (variant === "stacked") {
    return (
      <span className="inline-flex flex-col items-center gap-2.5 text-center">
        <BrandMark className={compact ? "h-10 w-10" : "h-12 w-12"} tone={tone} />
        <span className="flex flex-col leading-tight">
          <span className={`font-display text-base font-bold tracking-tight ${titleColor}`}>
            Bharat Air Defence Atlas
          </span>
          <span className={`mt-1 font-mono text-[11px] uppercase tracking-[0.2em] ${subtitleColor}`}>
            Independent Archive
          </span>
        </span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-3">
      <BrandMark className={compact ? "h-7 w-7" : "h-8 w-8"} tone={tone} />
      <span className="flex flex-col leading-none">
        <span className={`font-display text-sm font-bold tracking-tight sm:text-base ${titleColor}`}>
          Bharat Air Defence Atlas
        </span>
        <span className={`mt-0.5 font-mono text-[10px] uppercase tracking-[0.2em] ${subtitleColor}`}>
          Independent Archive
        </span>
      </span>
    </span>
  );
}
