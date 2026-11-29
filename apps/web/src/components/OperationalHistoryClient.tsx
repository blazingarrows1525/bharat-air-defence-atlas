"use client";

import React, { useState } from "react";
import Link from "next/link";
import { BookOpen, ClockCounterClockwise, Quotes, ShieldWarning } from "@phosphor-icons/react";
import type { AtomicClaimRecord, SourceConflictRecord, TimelineEventRecord } from "@/domain/types";
import { EvidenceBadge } from "./EvidenceBadge";

interface StoryChapter {
  id: string;
  era: string;
  title: string;
  subtitle: string;
  narrativeLead: string;
  pullQuote: {
    text: string;
    attribution: string;
  };
  sideNote: {
    title: string;
    body: string;
    conflictId?: string;
  };
  eventIds: string[];
  claimIds: string[];
}

const STORY_CHAPTERS: StoryChapter[] = [
  {
    id: "cold-war-entry",
    era: "Chapter 01 · 1964–1972",
    title: "Entering the Guided Air-Defence Era",
    subtitle: "Fixed-site S-75 Dvina air-defence wings & UK-licensed naval Sea Cat frigates",
    narrativeLead:
      "Post-1962 procurement introduced India's first high-altitude radio-command surface-to-air battalions with the Soviet S-75 Dvina alongside shipborne Short Brothers Sea Cat GWS-22 turrets aboard Mazagon Dock's Nilgiri-class frigates.",
    pullQuote: {
      text: "On 10 October 1965, an S-75 V-750 salvo damaged a Pakistani RB-57F reconnaissance aircraft — whereas an earlier 8 September 1965 Delhi C-130 shootdown claim was explicitly rejected against self-destruct debris records.",
      attribution: "Verified IAF History Air Defence Monograph & CNF-S75-01 Reconciliation",
    },
    sideNote: {
      title: "Preserved Combat-Claim Restraint (CNF-S75-01)",
      body: "Archival historiography rejects inflated wartime shootdown claims when self-destruct debris trajectories contradict unit reports, preserving the exact evidence gap openly.",
      conflictId: "CNF-S75-01",
    },
    eventIds: ["evt_s75_1965_10_rb57f", "evt_seacat_1972_nilgiri"],
    claimIds: ["clm_s75_003", "clm_s75_004", "clm_seacat_001"],
  },
  {
    id: "igmdp-legacy-modernisation",
    era: "Chapter 02 · 1983–2020",
    title: "IGMDP Endurance, Foreclosure & Legacy Digitisation",
    subtitle: "Akash induction, Trishul Technology Demonstrator closure, Kvadrat obsolescence & ADTL Pechora",
    narrativeLead:
      "Launching indigenous guided-missile development in 1983 eventually produced inducted Akash IAF and Army regiments alongside an honest 2008 Cabinet-level closure of the Trishul Technology Demonstrator — while legacy Soviet fleets like S-125 Pechora, OSA-AK, Strela-10M, and 2K12E Kvadrat diverged sharply in upgrade vs replacement paths.",
    pullQuote: {
      text: "The Government closed Trishul formally as a Technology Demonstrator in December 2008 after learning core MMW and control lessons, while simultaneously digitising Pechora and scaling Akash (>96% indigenous content).",
      attribution: "PIB relid=45524 (Dec 2008), PRID=1685437 (Dec 2020) & CAG Report 24/2017",
    },
    sideNote: {
      title: "Separate Lineages, Zero False Inheritance",
      body: "Indian Express (2012) records 8 QRSAM regiments planned to replace obsolete Kvadrat batteries, while ADTL upgrades refurbished Pechora without mixing 5V27 numbers into the unverified ADTL numeric table.",
      conflictId: "CNF-LINEAGE-01",
    },
    eventIds: ["evt_trishul_2008_td_closed", "evt_kub_2012_06_qrsam_req", "evt_pechora_2020_09_adtl"],
    claimIds: ["clm_trishul_001", "clm_kub_001", "clm_pechora_004"],
  },
  {
    id: "networked-operations-2018-2026",
    era: "Chapter 03 · 2018–2026",
    title: "Multi-Layer Exercises, Operation SINDOOR & Tri-Service Synergy",
    subtitle: "AFS Suryalanka firings, Operation SINDOOR (May 2025), IADWS architecture trial & Pokhran drills",
    narrativeLead:
      "Across combined guided-weapon firings at AFS Suryalanka (Dec 2018, PRID=1555285), Vayushakti-24 (PRID=2001820), May 2025 Operation SINDOOR counter-UAS/missile interceptions (PRID=2128746 & 2129453), and August 2025 IADWS integration (PRID=2160257), legacy Pechora, OSA-AK, and Igla layers operated alongside indigenous Akash, SAMAR, SPYDER, and Barak-8 under IACCS and Akashteer C2 coordination.",
    pullQuote: {
      text: "As part of Operation SINDOOR, battle-proven AD systems like the Pechora, OSA-AK and LLAD guns operated with indigenous Akash under IAF IACCS net-centric integration.",
      attribution: "Ministry of Information & Broadcasting / MoD PIB PRID=2128746 (14 May 2025)",
    },
    sideNote: {
      title: "Exercise Press Caveat (CNF-STRELA10-01)",
      body: "While Feb 2026 Times of India reporting confirms Konark Corps' live Strela-10 Pokhran drill, its 'BMP-based' carrier description differs from classic MT-LB documentation and remains flagged cleanly.",
      conflictId: "CNF-STRELA10-01",
    },
    eventIds: ["evt_sindoor_2025_05_op", "evt_iadws_2025_08_trial", "evt_strela10_2026_02_pokhran"],
    claimIds: ["clm_osa_004", "clm_strela10_002", "clm_akash_009"],
  },
];

export function OperationalHistoryClient({
  eventsById,
  claimsById,
  conflictsById,
}: {
  eventsById: Record<string, TimelineEventRecord>;
  claimsById: Record<string, AtomicClaimRecord>;
  conflictsById: Record<string, SourceConflictRecord>;
}) {
  const [selectedChapterId, setSelectedChapterId] = useState<string>("all");

  const visibleChapters =
    selectedChapterId === "all"
      ? STORY_CHAPTERS
      : STORY_CHAPTERS.filter((ch) => ch.id === selectedChapterId);

  return (
    <div className="space-y-8">
      {/* Chapter Filter Rail */}
      <div
        role="tablist"
        aria-label="Operational history narrative chapters"
        className="flex flex-wrap gap-2 border-b border-[#263244] pb-3"
      >
        <button
          type="button"
          role="tab"
          aria-selected={selectedChapterId === "all"}
          onClick={() => setSelectedChapterId("all")}
          className={`min-h-[44px] rounded-[4px] border px-3.5 py-2 font-mono text-xs ${
            selectedChapterId === "all"
              ? "border-[#E08E36] bg-[#E08E36] font-semibold text-[#0B1016]"
              : "border-[#263244] bg-[#121923] text-[#B0BEC5] hover:border-[#3B4C66]"
          }`}
        >
          All Chapters ({STORY_CHAPTERS.length})
        </button>
        {STORY_CHAPTERS.map((ch) => {
          const active = selectedChapterId === ch.id;
          return (
            <button
              key={ch.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedChapterId(ch.id)}
              className={`min-h-[44px] rounded-[4px] border px-3.5 py-2 font-mono text-xs ${
                active
                  ? "border-[#E08E36] bg-[#E08E36] font-semibold text-[#0B1016]"
                  : "border-[#263244] bg-[#121923] text-[#B0BEC5] hover:border-[#3B4C66]"
              }`}
            >
              {ch.era}
            </button>
          );
        })}
      </div>

      <div className="space-y-10">
        {visibleChapters.map((ch) => {
          const chapterEvents = ch.eventIds
            .map((id) => eventsById[id])
            .filter((e): e is TimelineEventRecord => Boolean(e));
          const chapterClaims = ch.claimIds
            .map((id) => claimsById[id])
            .filter((c): c is AtomicClaimRecord => Boolean(c));
          const linkedConflict = ch.sideNote.conflictId
            ? conflictsById[ch.sideNote.conflictId]
            : undefined;

          return (
            <article
              key={ch.id}
              className="grid grid-cols-1 gap-6 rounded-[4px] border border-[#263244] bg-[#121923] p-6 lg:grid-cols-12"
            >
              {/* Main Narrative Column */}
              <div className="space-y-5 lg:col-span-8">
                <header className="space-y-1.5 border-b border-[#263244] pb-4">
                  <p className="font-mono text-xs uppercase tracking-wider text-[#F3AE5C]">
                    {ch.era}
                  </p>
                  <h2 className="font-display text-2xl font-bold text-[#F1F5F9]">
                    {ch.title}
                  </h2>
                  <p className="text-xs text-[#8FA1B3]">{ch.subtitle}</p>
                </header>

                <p className="text-sm leading-relaxed text-[#F1F5F9]">{ch.narrativeLead}</p>

                {/* Editorial Pull-Quote */}
                <blockquote className="rounded-[4px] border-l-4 border-[#E08E36] bg-[#0B1016] p-4">
                  <div className="flex items-start gap-2.5">
                    <Quotes size={18} weight="bold" className="mt-0.5 shrink-0 text-[#F3AE5C]" aria-hidden="true" />
                    <div className="space-y-1.5">
                      <p className="text-xs italic leading-relaxed text-[#F1F5F9]">
                        “{ch.pullQuote.text}”
                      </p>
                      <footer className="font-mono text-[11px] text-[#8FA1B3]">
                        — {ch.pullQuote.attribution}
                      </footer>
                    </div>
                  </div>
                </blockquote>

                {/* Grounded Milestones */}
                {chapterEvents.length > 0 && (
                  <div className="space-y-2.5">
                    <h3 className="flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-[#F3AE5C]">
                      <ClockCounterClockwise size={14} weight="bold" aria-hidden="true" />
                      <span>Anchored Timeline Milestones</span>
                    </h3>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {chapterEvents.map((ev) => (
                        <div
                          key={ev.event_id}
                          className="rounded-[4px] border border-[#263244] bg-[#0B1016] p-3.5 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                            <span className="text-[#F3AE5C]">{ev.event_date}</span>
                            <EvidenceBadge status={ev.evidence_status} />
                          </div>
                          <p className="mt-1.5 font-semibold text-[#F1F5F9]">{ev.title}</p>
                          <p className="mt-1 leading-relaxed text-[#B0BEC5]">{ev.summary}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Margin Side-Note & Inline Claim Badges */}
              <aside className="space-y-4 lg:col-span-4">
                <div className="space-y-2 rounded-[4px] border border-amber-500/40 bg-amber-950/25 p-4 text-xs">
                  <p className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase text-amber-200">
                    <ShieldWarning size={14} weight="bold" aria-hidden="true" />
                    <span>{ch.sideNote.title}</span>
                  </p>
                  <p className="leading-relaxed text-amber-100/90">{ch.sideNote.body}</p>
                  {linkedConflict && (
                    <Link
                      href={`/conflicts/${linkedConflict.conflict_id}`}
                      className="inline-block font-mono text-[11px] text-[#F3AE5C] hover:underline"
                    >
                      Inspect {linkedConflict.conflict_id} Reconciliation →
                    </Link>
                  )}
                </div>

                <div className="space-y-2.5 rounded-[4px] border border-[#263244] bg-[#0B1016] p-4">
                  <p className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[#F3AE5C]">
                    <BookOpen size={14} weight="bold" aria-hidden="true" />
                    <span>Inline Evidence Citations ({chapterClaims.length})</span>
                  </p>
                  <ul className="space-y-2 text-xs">
                    {chapterClaims.map((clm) => (
                      <li
                        key={clm.claim_id}
                        className="space-y-1 rounded-[4px] border border-[#263244] bg-[#121923] p-2.5"
                      >
                        <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                          <span className="text-[#F3AE5C]">{clm.claim_id}</span>
                          <EvidenceBadge status={clm.evidence_status} />
                        </div>
                        <p className="leading-relaxed text-[#B0BEC5]">{clm.object_value}</p>
                        {clm.evidence[0] && (
                          <a
                            href={clm.evidence[0].canonical_url || "#"}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-block font-mono text-[10px] text-[#8FA1B3] hover:text-[#F3AE5C]"
                          >
                            {clm.evidence[0].source_publisher ?? clm.evidence[0].source_id} →
                          </a>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              </aside>
            </article>
          );
        })}
      </div>
    </div>
  );
}
