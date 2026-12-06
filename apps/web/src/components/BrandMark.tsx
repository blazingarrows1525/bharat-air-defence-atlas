import React from "react";

export type BrandVariant = "horizontal" | "stacked" | "symbol";
export type BrandTone = "stage" | "museum" | "mono";

/**
 * Open Folio mark — opened archival dossier spine paired with a clean trajectory arc.
 * Independent non-governmental visual mark (never reproduces Indian state emblems, flags, or service crests).
 */
export function BrandMark({
  className = "h-8 w-8",
  tone = "stage",
  decorative = true,
}: {
  className?: string;
  tone?: BrandTone;
  decorative?: boolean;
}) {
  const isMono = tone === "mono";
  const pageFill = isMono ? "currentColor" : tone === "museum" ? "#12283B" : "#FFFFFF";
  const pageStroke = pageFill;
  const arcStroke = isMono ? "currentColor" : tone === "museum" ? "#9A4D0B" : "#F28C28";

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden={decorative ? "true" : undefined}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : "Bharat Air Defence Atlas Open Folio emblem"}
      className={className}
    >
      <path d="M6 20 L30 24 L30 56 L6 52 Z" fill={pageFill} />
      <path
        d="M34 24 L58 20 L58 52 L34 56 Z"
        stroke={pageStroke}
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path
        d="M32 50 C36 36 44 22 58 8"
        stroke={arcStroke}
        strokeWidth="4"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Complete Open Folio lockup supporting horizontal (header/footer), stacked (brand sheet/cards),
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
