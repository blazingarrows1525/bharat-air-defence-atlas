"use client";

import React, { useState } from "react";
import { CheckCircle, WarningCircle } from "@phosphor-icons/react";

interface CorrectionFormProps {
  defaultTargetType?: "system" | "claim" | "source" | "timeline_event";
  defaultTargetId?: string;
}

export function CorrectionForm({
  defaultTargetType = "system",
  defaultTargetId = "sys_akash",
}: CorrectionFormProps) {
  const [targetType, setTargetType] = useState(defaultTargetType);
  const [targetId, setTargetId] = useState(defaultTargetId);
  const [description, setDescription] = useState("");
  const [suggestedSourceUrl, setSuggestedSourceUrl] = useState("");
  const [contactNote, setContactNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successInfo, setSuccessInfo] = useState<{ id: string; message: string } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessInfo(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/v1/corrections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetType,
          targetId,
          description,
          suggestedSourceUrl,
          contactNote,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json?.error?.message ?? "Unable to submit correction.");
      } else {
        setSuccessInfo({
          id: json.correction.correctionId,
          message: json.message,
        });
        setDescription("");
        setSuggestedSourceUrl("");
        setContactNote("");
      }
    } catch {
      setErrorMsg("Network error while queueing correction.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-[4px] border border-line bg-surface p-5"
    >
      <div>
        <h3 className="font-display text-base font-semibold text-ink">
          Report a Factual Correction or Suggest a Primary Source
        </h3>
        <p className="mt-1 text-xs leading-relaxed text-ink-2">
          Public submissions enter a moderated review queue (`pending`) and never alter published
          records directly without editorial verification.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <label htmlFor="cor-target-type" className="text-xs font-medium text-ink">
            Record Category
          </label>
          <select
            id="cor-target-type"
            value={targetType}
            onChange={(e) =>
              setTargetType(e.target.value as "system" | "claim" | "source" | "timeline_event")
            }
            className="rounded-[4px] border border-line-strong bg-canvas px-3 py-2 text-sm text-ink"
          >
            <option value="system">System Record</option>
            <option value="claim">Atomic Claim</option>
            <option value="source">Source Entry</option>
            <option value="timeline_event">Timeline Event</option>
          </select>
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="cor-target-id" className="text-xs font-medium text-ink">
            Record ID
          </label>
          <input
            id="cor-target-id"
            type="text"
            required
            value={targetId}
            onChange={(e) => setTargetId(e.target.value)}
            className="rounded-[4px] border border-line-strong bg-canvas px-3 py-2 font-mono text-sm text-ink"
          />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="cor-description" className="text-xs font-medium text-ink">
          Issue Description or Suggested Evidence
        </label>
        <textarea
          id="cor-description"
          required
          minLength={10}
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Specify the claim, date, or citation locator that needs review..."
          className="rounded-[4px] border border-line-strong bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-3"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <label htmlFor="cor-url" className="text-xs font-medium text-ink">
            Suggested Source URL (Optional)
          </label>
          <input
            id="cor-url"
            type="url"
            value={suggestedSourceUrl}
            onChange={(e) => setSuggestedSourceUrl(e.target.value)}
            placeholder="https://www.pib.gov.in/..."
            className="rounded-[4px] border border-line-strong bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-3"
          />
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="cor-contact" className="text-xs font-medium text-ink">
            Optional Attribution Handle
          </label>
          <input
            id="cor-contact"
            type="text"
            maxLength={120}
            value={contactNote}
            onChange={(e) => setContactNote(e.target.value)}
            placeholder="Optional name or researcher handle"
            className="rounded-[4px] border border-line-strong bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-3"
          />
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-[4px] border border-rose-400/40 bg-rose-950/50 p-3 text-xs text-rose-200"
        >
          <WarningCircle size={16} weight="bold" className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successInfo && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-[4px] border border-emerald-500/40 bg-emerald-950/50 p-3 text-xs text-emerald-200"
        >
          <CheckCircle size={16} weight="bold" className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>
            Queued as <strong className="font-mono">{successInfo.id}</strong>: {successInfo.message}
          </span>
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex items-center justify-center rounded-[4px] bg-accent px-4 py-2 text-sm font-semibold text-on-accent transition hover:bg-accent-hover active:scale-[0.98] disabled:opacity-50"
      >
        {submitting ? "Queueing Submission..." : "Submit for Editorial Review"}
      </button>
    </form>
  );
}
