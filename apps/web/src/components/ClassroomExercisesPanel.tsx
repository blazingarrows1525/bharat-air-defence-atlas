"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle, GraduationCap, ShieldWarning } from "@phosphor-icons/react";

interface ExerciseItem {
  id: string;
  level: string;
  sourceSnippet: string;
  question: string;
  options: Array<{ id: string; text: string; correct: boolean; feedback: string }>;
  recordRef: { label: string; href: string };
}

const EXERCISES: ExerciseItem[] = [
  {
    id: "ex_akash_export",
    level: "Exercise 01 · Conflict Reconciliation (CNF-AKASH-03)",
    sourceSnippet:
      "PIB PRID=1684667 (30 Dec 2020) records Union Cabinet approval for Akash export. Secondary news outlets report 2024 Armenia deliveries with export contract figures diverging roughly 10x across INR 6,000 crore vs USD 720 million / USD 60+ million interpretations.",
    question:
      "How should a careful researcher record the Armenia Akash export value in a public reference database?",
    options: [
      {
        id: "opt_a",
        text: "Average the competing secondary numbers into one estimated Rupee figure.",
        correct: false,
        feedback: "Incorrect: Averaging conflicting secondary figures fabricates precision that no Tier-1 disclosure confirms.",
      },
      {
        id: "opt_b",
        text: "Record the Dec 2020 clearance and Nov 2024 reporting, flag CNF-AKASH-03 open, and keep exact value Not publicly verified.",
        correct: true,
        feedback: "Correct! Verified dates/events stay cited, while divergent contract numbers remain transparently unresolved under CNF-AKASH-03.",
      },
      {
        id: "opt_c",
        text: "Omit the Armenia Akash export completely until an invoice leaks.",
        correct: false,
        feedback: "Incorrect: Both the Cabinet clearance (PRID=1684667) and shipment milestone have verified documentary status.",
      },
    ],
    recordRef: { label: "Inspect CNF-AKASH-03", href: "/conflicts/CNF-AKASH-03" },
  },
  {
    id: "ex_trishul_typo",
    level: "Exercise 02 · Unit Anomaly Detection (CNF-TRISHUL-01)",
    sourceSnippet:
      "A 2006 PTI secondary summary of Trishul cites 'about three metres long' alongside a print anomaly reading '200 cm in diameter' — while MoD PIB relid=45524 confirms formal Technology Demonstrator foreclosure in Dec 2008.",
    question:
      "Why must the '200 cm diameter' string be excluded from structured variant specification tables?",
    options: [
      {
        id: "opt_a",
        text: "200 cm (2 metres) diameter for a 3-metre tactical short-range SAM is an obvious decimal/unit print typo (likely 200 mm) unverified by DRDO.",
        correct: true,
        feedback: "Correct! Under CNF-TRISHUL-01, Atlas auditors isolate unit anomalies into the Conflict Log rather than silently 'guessing' 200 mm or publishing 200 cm.",
      },
      {
        id: "opt_b",
        text: "Multiply it by 10 to auto-convert into millimetres inside the table.",
        correct: false,
        feedback: "Incorrect: Guessing unverified numeric corrections without a Tier-1/2 source violates strict non-fabrication discipline.",
      },
    ],
    recordRef: { label: "Inspect CNF-TRISHUL-01", href: "/conflicts/CNF-TRISHUL-01" },
  },
  {
    id: "ex_igla_diagram",
    level: "Exercise 03 · Media Evidentiary Scope (med_igla_pd_diagram)",
    sourceSnippet:
      "Public-domain US Navy EOD chart compares external hardware of SA-16 (Igla-1) and SA-18 (Igla) launch tubes. Meanwhile Indian PIB PRID=1700423 documents ARHMD night-sight procurement for Army Igla units.",
    question:
      "What does linking that public-domain EOD hardware diagram to India's Igla dossier establish — and what does it NOT establish?",
    options: [
      {
        id: "opt_a",
        text: "It illustrates external tube/gripstock morphology only; it does NOT establish Indian unit totals or 2024 Igla-S tranche numbers.",
        correct: true,
        feedback: "Correct! Media relation types separate 'contextual_illustration' from direct proof of Indian unit strength or kinematics.",
      },
      {
        id: "opt_b",
        text: "It proves every Indian Army MANPADS battalion exclusively fields US-built launchers.",
        correct: false,
        feedback: "Incorrect: Provenance strictly separates the archival U.S. reference diagram's publisher/scope from Russian-origin Indian inventories.",
      },
    ],
    recordRef: { label: "Explore Media Archive", href: "/media" },
  },
  {
    id: "ex_akash_ng_uet",
    level: "Exercise 04 · Primary Trial Milestones (PIB PRID=2207971)",
    sourceSnippet:
      "MoD PIB PRID=2207971 documents successful completion of Akash-NG User Evaluation Trials (UET) against high-speed targets, confirming indigenous RF seeker and canisterized launch readiness without publishing warhead mass or Mach ceilings.",
    question:
      "Can an editor copy Akash Mk-1's 5,870 mm length and 720 kg mass into Akash-NG's table cell when Akash-NG metrics are withheld?",
    options: [
      {
        id: "opt_a",
        text: "Yes, variant names share the Akash family label so copying Mk-1 dimensions avoids empty table rows.",
        correct: false,
        feedback: "Incorrect: Akash-NG is a distinct canisterized two-pulse active-RF airframe; borrowing Mk-1 specs creates false precision.",
      },
      {
        id: "opt_b",
        text: "No! Each variant isolates its own evidence; undisclosed Akash-NG numbers remain 'Not publicly verified'.",
        correct: true,
        feedback: "Correct! Cross-variant coercion is blocked at both data validation and display layers.",
      },
    ],
    recordRef: { label: "Compare Akash Variants", href: "/compare?systems=akash" },
  },
];

export function ClassroomExercisesPanel() {
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});

  const answeredCount = Object.keys(selectedAnswers).length;
  const correctCount = EXERCISES.filter((ex) => {
    const picked = selectedAnswers[ex.id];
    return ex.options.some((o) => o.id === picked && o.correct);
  }).length;

  return (
    <section
      aria-labelledby="classroom-exercises-heading"
      className="space-y-5 rounded-[4px] border border-[#263244] bg-[#121923] p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#263244] pb-4">
        <div className="space-y-1">
          <p className="flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-[#F3AE5C]">
            <GraduationCap size={16} weight="bold" aria-hidden="true" />
            <span>Section 23.12 #4 · Teacher &amp; Student Classroom Lab (Zero WebGL Required)</span>
          </p>
          <h2 id="classroom-exercises-heading" className="font-display text-xl font-bold text-[#F1F5F9]">
            Primary Source Interpretation &amp; Conflict Verification Exercises
          </h2>
        </div>
        <div className="rounded-[4px] border border-[#3B4C66] bg-[#0B1016] px-3 py-1.5 font-mono text-xs text-[#F3AE5C]">
          Score: {correctCount} / {EXERCISES.length} ({answeredCount} attempted)
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {EXERCISES.map((ex) => {
          const pickedId = selectedAnswers[ex.id];
          const pickedOption = ex.options.find((o) => o.id === pickedId);

          return (
            <article
              key={ex.id}
              className="flex flex-col justify-between space-y-3 rounded-[4px] border border-[#263244] bg-[#0B1016] p-4"
            >
              <div className="space-y-2.5">
                <p className="font-mono text-[11px] font-semibold text-[#F3AE5C]">{ex.level}</p>
                <p className="rounded-[4px] border border-[#263244] bg-[#121923] p-3 text-xs leading-relaxed text-[#B0BEC5]">
                  {ex.sourceSnippet}
                </p>
                <h3 className="font-display text-sm font-semibold text-[#F1F5F9]">
                  {ex.question}
                </h3>

                <div className="space-y-2">
                  {ex.options.map((opt) => {
                    const isPicked = pickedId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={isPicked}
                        onClick={() =>
                          setSelectedAnswers((prev) => ({ ...prev, [ex.id]: opt.id }))
                        }
                        className={`w-full min-h-[44px] rounded-[4px] border px-3 py-2 text-left text-xs transition ${
                          isPicked
                            ? opt.correct
                              ? "border-emerald-500/60 bg-emerald-950/50 text-emerald-100"
                              : "border-red-400/60 bg-red-950/40 text-red-100"
                            : "border-[#263244] bg-[#121923] text-[#B0BEC5] hover:border-[#3B4C66] hover:text-[#F1F5F9]"
                        }`}
                      >
                        {opt.text}
                      </button>
                    );
                  })}
                </div>
              </div>

              {pickedOption ? (
                <div
                  role="status"
                  className={`flex items-start justify-between gap-2 rounded-[4px] border p-3 text-xs ${
                    pickedOption.correct
                      ? "border-emerald-500/40 bg-emerald-950/30 text-emerald-200"
                      : "border-amber-400/40 bg-amber-950/30 text-amber-100"
                  }`}
                >
                  <div className="flex items-start gap-2">
                    {pickedOption.correct ? (
                      <CheckCircle size={15} weight="bold" className="mt-0.5 shrink-0 text-emerald-300" aria-hidden="true" />
                    ) : (
                      <ShieldWarning size={15} weight="bold" className="mt-0.5 shrink-0 text-[#F3AE5C]" aria-hidden="true" />
                    )}
                    <span>{pickedOption.feedback}</span>
                  </div>
                  <Link
                    href={ex.recordRef.href}
                    className="shrink-0 font-mono text-[11px] text-[#F3AE5C] hover:underline"
                  >
                    {ex.recordRef.label} →
                  </Link>
                </div>
              ) : (
                <div className="flex justify-end">
                  <Link
                    href={ex.recordRef.href}
                    className="font-mono text-[11px] text-[#8FA1B3] hover:text-[#F3AE5C]"
                  >
                    Reference record: {ex.recordRef.label} →
                  </Link>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
