"use client";

import React from "react";
import {
  GitMerge,
  Newspaper,
  Question,
  ShieldCheck,
  WarningCircle,
} from "@phosphor-icons/react";
import { formatEvidenceStatusLabel } from "@/domain/invariants";
import type { EvidenceStatus } from "@/domain/types";

export function EvidenceBadge({ status }: { status: EvidenceStatus }) {
  const label = formatEvidenceStatusLabel(status);

  const config: Record<
    EvidenceStatus,
    { classes: string; icon: React.ReactNode }
  > = {
    officially_documented: {
      classes: "border-ok-line/60 bg-ok-tint text-ok-ink",
      icon: <ShieldCheck size={14} weight="bold" aria-hidden="true" />,
    },
    corroborated: {
      classes: "border-info-line/60 bg-info-tint text-info-ink",
      icon: <GitMerge size={14} weight="bold" aria-hidden="true" />,
    },
    reported: {
      classes: "border-accent-line/50 bg-accent-tint text-accent-ink",
      icon: <Newspaper size={14} weight="bold" aria-hidden="true" />,
    },
    claimed_disputed: {
      classes: "border-danger-line/60 bg-danger-tint text-danger-ink",
      icon: <WarningCircle size={14} weight="bold" aria-hidden="true" />,
    },
    inferred: {
      classes: "border-line-strong bg-surface-2 text-ink-2",
      icon: <Question size={14} weight="bold" aria-hidden="true" />,
    },
    superseded: {
      classes: "border-line-strong bg-surface-4 text-ink-3",
      icon: <WarningCircle size={14} weight="bold" aria-hidden="true" />,
    },
    unknown: {
      classes: "border-line-strong bg-surface-2 text-ink-2",
      icon: <Question size={14} weight="bold" aria-hidden="true" />,
    },
  };

  const entry = config[status] ?? config.unknown;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-[4px] border px-2 py-0.5 font-mono text-[13px] font-medium tracking-tight ${entry.classes}`}
    >
      {entry.icon}
      <span>{label}</span>
    </span>
  );
}
