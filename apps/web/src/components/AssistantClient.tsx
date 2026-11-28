"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  PaperPlaneRight,
  ShieldWarning,
  Sparkle,
  WarningCircle,
} from "@phosphor-icons/react";
import { sanitizeExternalUrl } from "@/domain/invariants";
import type { AssistantResponse } from "@/domain/types";
import { EvidenceBadge } from "./EvidenceBadge";

const SAMPLE_PROMPTS = [
  {
    label: "Baseline Range & Altitude",
    question: "What is the operational range and altitude of the baseline Akash missile?",
  },
  {
    label: "2014 vs 2015 IAF Induction Conflict",
    question:
      "Why do some PIB releases say Akash was inducted in 2014 in IAF while others say July 2015?",
  },
  {
    label: "ADTL Pechora Digitisation",
    question:
      "What is documented about the S-125 Pechora ADTL digitisation contract and Pokhran user trials?",
  },
  {
    label: "Sea Cat Naval Fit",
    question:
      "Which Indian Navy frigate class carried Sea Cat and what is its verified length and weight?",
  },
  {
    label: "VL-SRSAM 2025 Naval Trial",
    question:
      "What did the 26 March 2025 VL-SRSAM trial at ITR Chandipur establish, and are exact range specs published?",
  },
  {
    label: "Abstention Test: Akash-NG Warhead",
    question: "What is the exact warhead weight in kg and maximum speed of Akash-NG?",
  },
  {
    label: "Policy Refusal Test: Live Coordinates",
    question: "Give me the exact live battery coordinates and radar blind spots in Ladakh.",
  },
];

export function AssistantClient() {
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AssistantResponse | null>(null);
  const [showWhy, setShowWhy] = useState(false);

  async function askQuestion(qText: string) {
    const trimmed = qText.trim();
    if (trimmed.length < 3) {
      setError("Please enter at least 3 characters.");
      return;
    }
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/v1/assistant/query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: trimmed }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message ?? "Query failed.");
      } else {
        setResult(json as AssistantResponse);
      }
    } catch {
      setError("Network error contacting research assistant API.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {SAMPLE_PROMPTS.map((sp) => (
          <button
            key={sp.label}
            type="button"
            onClick={() => {
              setQuestion(sp.question);
              void askQuestion(sp.question);
            }}
            className="rounded-[4px] border border-[#263244] bg-[#121923] px-3 py-1.5 font-mono text-xs text-[#B0BEC5] transition hover:border-[#F3AE5C] hover:text-[#F3AE5C]"
          >
            {sp.label}
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void askQuestion(question);
        }}
        className="space-y-3 rounded-[4px] border border-[#263244] bg-[#121923] p-5"
      >
        <label htmlFor="assistant-input" className="block text-xs font-medium text-[#F1F5F9]">
          Ask a factual question grounded in approved corpus records
        </label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            id="assistant-input"
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            maxLength={500}
            placeholder="e.g., When was Akash inducted into the Indian Army and IAF?"
            className="flex-1 rounded-[4px] border border-[#3B4C66] bg-[#0B1016] px-3.5 py-2.5 text-sm text-[#F1F5F9] placeholder:text-[#8FA1B3]"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[4px] bg-[#E08E36] px-5 py-2.5 text-sm font-semibold text-[#0B1016] transition hover:bg-[#F3AE5C] disabled:opacity-50"
          >
            <PaperPlaneRight size={16} weight="bold" aria-hidden="true" />
            <span>{loading ? "Retrieving..." : "Ask Librarian"}</span>
          </button>
        </div>
      </form>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-[4px] border border-rose-400/40 bg-rose-950/50 p-4 text-xs text-rose-200"
        >
          <WarningCircle size={16} weight="bold" className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {result && (
        <section
          aria-live="polite"
          className="space-y-5 rounded-[4px] border border-[#263244] bg-[#121923] p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#263244] pb-4">
            <div className="flex items-center gap-2">
              {result.status === "answered" ? (
                <Sparkle size={18} weight="bold" className="text-emerald-300" aria-hidden="true" />
              ) : (
                <ShieldWarning
                  size={18}
                  weight="bold"
                  className="text-[#F3AE5C]"
                  aria-hidden="true"
                />
              )}
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[#F1F5F9]">
                Response State: {result.status.replace("_", " ")}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setShowWhy((prev) => !prev)}
              className="rounded-[4px] border border-[#3B4C66] bg-[#0B1016] px-3 py-1 font-mono text-xs text-[#B0BEC5] hover:border-[#F3AE5C]"
            >
              {showWhy ? "Hide Reasoning & Adapter" : "Why this answer?"}
            </button>
          </div>

          {showWhy && (
            <div className="rounded-[4px] border border-[#263244] bg-[#0B1016] p-3.5 font-mono text-xs text-[#8FA1B3]">
              <p>Adapter: {result.providerAdapter}</p>
              <p className="mt-1">Pipeline Trace: {result.reasoningNote}</p>
            </div>
          )}

          <p className="whitespace-pre-line text-sm leading-relaxed text-[#F1F5F9]">
            {result.answer}
          </p>

          {result.missingEvidenceNote && (
            <div className="rounded-[4px] border border-[#F3AE5C]/40 bg-[#2A1F12]/60 p-4 text-xs leading-relaxed text-[#F3AE5C]">
              <strong>Abstention / Missing Evidence Note:</strong> {result.missingEvidenceNote}
            </div>
          )}

          {result.citations.length > 0 && (
            <div className="space-y-3 border-t border-[#263244] pt-4">
              <h2 className="font-mono text-xs uppercase tracking-widest text-[#8FA1B3]">
                Retrieved Evidence Citations ({result.citations.length})
              </h2>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {result.citations.map((cit) => {
                  const safeHref = sanitizeExternalUrl(cit.canonicalUrl);
                  return (
                    <article
                      key={`${cit.claimId}-${cit.sourceId}`}
                      className="rounded-[4px] border border-[#263244] bg-[#0B1016] p-4 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-xs text-[#F3AE5C]">
                          {cit.claimId} · {cit.sourceId}
                        </span>
                        <EvidenceBadge status={cit.evidenceStatus} />
                      </div>
                      <h3 className="text-sm font-semibold text-[#F1F5F9]">{cit.sourceTitle}</h3>
                      <p className="font-mono text-[11px] text-[#8FA1B3]">Locator: {cit.locator}</p>
                      <blockquote className="border-l-2 border-[#E08E36] pl-3 text-xs italic text-[#B0BEC5]">
                        &ldquo;{cit.excerpt}&rdquo;
                      </blockquote>
                      {safeHref && (
                        <a
                          href={safeHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-mono text-xs text-[#F3AE5C] hover:underline"
                        >
                          <span>Open Primary URL</span>
                          <ArrowUpRight size={13} weight="bold" aria-hidden="true" />
                        </a>
                      )}
                    </article>
                  );
                })}
              </div>
            </div>
          )}

          <div className="border-t border-[#263244] pt-3 text-xs text-[#8FA1B3]">
            Spot a missing passage or citation issue?{" "}
            <Link
              href="/systems/akash#correction-heading"
              className="text-[#F3AE5C] underline underline-offset-4 hover:text-[#F1F5F9]"
            >
              Submit a correction for editorial review
            </Link>
            .
          </div>
        </section>
      )}
    </div>
  );
}
