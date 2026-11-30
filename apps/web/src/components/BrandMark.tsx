import React from "react";

/**
 * "Open Folio" brand mark (Concept C, docs/brand/LOGO_CONCEPT_EVALUATION.md).
 * An original mark: an open archival folio with an abstract ascending trajectory.
 * Not a government emblem, service crest or shield. Inks follow the current theme tokens.
 */
export function BrandMark({ size = 32, className = "" }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <path d="M6 20 L30 24 L30 56 L6 52 Z" fill="var(--t-ink)" />
      <path
        d="M34 24 L58 20 L58 52 L34 56 Z"
        fill="none"
        stroke="var(--t-ink)"
        strokeWidth="3.5"
        strokeLinejoin="miter"
      />
      <path
        d="M32 50 C36 36 44 22 58 8"
        fill="none"
        stroke="var(--t-accent-edge)"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Horizontal lockup: mark + two-line wordmark. The wordmark is real text for accessibility. */
export function BrandLockup({ compact = false }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <BrandMark size={compact ? 28 : 34} />
      <span className="flex flex-col leading-none">
        <span className="font-display text-[15px] font-bold tracking-tight text-ink sm:text-base">
          Bharat Air Defence Atlas
        </span>
        <span className="mt-1 font-mono text-[10px] uppercase tracking-[0.22em] text-ink-3">
          Independent archive
        </span>
      </span>
    </span>
  );
}
