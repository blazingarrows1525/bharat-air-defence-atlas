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
      classes: "border-emerald-500/40 bg-emerald-950/50 text-emerald-300",
      icon: <ShieldCheck size={14} weight="bold" aria-hidden="true" />,
    },
    corroborated: {
      classes: "border-sky-400/40 bg-sky-950/50 text-sky-300",
      icon: <GitMerge size={14} weight="bold" aria-hidden="true" />,
    },
    reported: {
      classes: "border-accent-line/40 bg-accent-tint text-accent-ink",
      icon: <Newspaper size={14} weight="bold" aria-hidden="true" />,
    },
    claimed_disputed: {
      classes: "border-rose-400/40 bg-rose-950/50 text-rose-300",
      icon: <WarningCircle size={14} weight="bold" aria-hidden="true" />,
    },
    inferred: {
      classes: "border-slate-400/40 bg-slate-900 text-slate-200",
      icon: <Question size={14} weight="bold" aria-hidden="true" />,
    },
    superseded: {
      classes: "border-slate-500/40 bg-slate-900 text-slate-300",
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
