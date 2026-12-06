"use client";

import React, { useCallback, useEffect, useState } from "react";
import { LockKey, ShieldCheck, UploadSimple } from "@phosphor-icons/react";
import type { EditorialSessionUser } from "@/domain/types";

export function EditorialConsoleClient({
  initialConfigured,
  initialUser,
  storageMode,
}: {
  initialConfigured: boolean;
  initialUser: EditorialSessionUser | null;
  storageMode: string;
}) {
  const [user, setUser] = useState<EditorialSessionUser | null>(initialUser);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [uploads, setUploads] = useState<
    Array<{
      upload_id: string;
      original_filename: string;
      scan_status: string;
      sha256: string;
      safety_notes: string;
      extracted_text_preview: string;
    }>
  >([]);
  const [corrections, setCorrections] = useState<
    Array<{
      correction_id: string;
      target_id: string;
      description: string;
      status: string;
    }>
  >([]);
  const [contributions, setContributions] = useState<
    Array<{
      contribution_id: string;
      contributor_name: string;
      contribution_type: string;
      narrative_summary: string;
      rights_declaration: string;
      status: string;
    }>
  >([]);

  const fetchQueues = useCallback(async () => {
    const [corrRes, quarRes, contribRes] = await Promise.all([
      fetch("/api/v1/editorial/corrections"),
      fetch("/api/v1/editorial/quarantine"),
      fetch("/api/v1/editorial/contributions"),
    ]);
    return {
      corrections: corrRes.ok ? ((await corrRes.json()) as { corrections?: typeof corrections }).corrections ?? [] : null,
      uploads: quarRes.ok ? ((await quarRes.json()) as { uploads?: typeof uploads }).uploads ?? [] : null,
      contributions: contribRes.ok
        ? ((await contribRes.json()) as { contributions?: typeof contributions }).contributions ?? []
        : null,
    };
  }, []);

  const loadWorkspaceData = useCallback(async () => {
    const next = await fetchQueues();
    if (next.corrections) setCorrections(next.corrections);
    if (next.uploads) setUploads(next.uploads);
    if (next.contributions) setContributions(next.contributions);
  }, [fetchQueues]);

  useEffect(() => {
    if (!initialUser) return;
    let active = true;
    void fetchQueues().then((next) => {
      if (!active) return;
      if (next.corrections) setCorrections(next.corrections);
      if (next.uploads) setUploads(next.uploads);
      if (next.contributions) setContributions(next.contributions);
    });
    return () => {
      active = false;
    };
  }, [initialUser, fetchQueues]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    const res = await fetch("/api/v1/editorial/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    const data = (await res.json()) as {
      authenticated?: boolean;
      user?: EditorialSessionUser;
      error?: { message?: string };
    };
    if (!res.ok || !data.user) {
      setErrorMsg(data.error?.message ?? "Authentication failed.");
      return;
    }
    setUser(data.user);
    setStatusMsg(`Signed in as ${data.user.display_name} [${data.user.role}]`);
    await loadWorkspaceData();
  };

  const handleLogout = async () => {
    await fetch("/api/v1/editorial/login", { method: "DELETE" });
    setUser(null);
    setUploads([]);
    setCorrections([]);
    setContributions([]);
    setStatusMsg("Signed out safely.");
  };

  const handleContributionDecision = async (
    contributionId: string,
    decision: "approved_for_research" | "declined"
  ) => {
    setErrorMsg(null);
    const res = await fetch(`/api/v1/editorial/contributions/${contributionId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: decision,
        reviewerNote: `Reviewed inside editorial console (${decision}).`,
      }),
    });
    if (!res.ok) {
      setErrorMsg("Unable to record contribution decision (check role permissions).");
      return;
    }
    setStatusMsg(`Updated contribution ${contributionId} -> ${decision}`);
    await loadWorkspaceData();
  };

  const handleCorrectionDecision = async (
    correctionId: string,
    decision: "approved_noted" | "rejected"
  ) => {
    setErrorMsg(null);
    const res = await fetch(`/api/v1/editorial/corrections/${correctionId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        decision,
        reviewerNote: `Reviewed inside editorial console (${decision}).`,
      }),
    });
    if (!res.ok) {
      setErrorMsg("Unable to record correction decision (check role permissions).");
      return;
    }
    setStatusMsg(`Updated correction ${correctionId} -> ${decision}`);
    await loadWorkspaceData();
  };

  const handlePromoteUpload = async (uploadId: string) => {
    setErrorMsg(null);
    const res = await fetch(`/api/v1/editorial/quarantine/${uploadId}/promote`, {
      method: "POST",
    });
    if (!res.ok) {
      setErrorMsg("Unable to promote quarantined upload (admin permission required).");
      return;
    }
    setStatusMsg(`Promoted quarantined upload ${uploadId} for archival citation review.`);
    await loadWorkspaceData();
  };

  const handleUpload = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    const form = new FormData(e.currentTarget);
    const res = await fetch("/api/v1/editorial/quarantine", {
      method: "POST",
      body: form,
    });
    const data = (await res.json()) as {
      upload?: (typeof uploads)[number];
      error?: { message?: string };
    };
    if (!res.ok) {
      setErrorMsg(data.error?.message ?? "Quarantine inspection rejected the file.");
      await loadWorkspaceData();
      return;
    }
    if (data.upload) {
      setUploads((prev) => [data.upload!, ...prev]);
      setStatusMsg(
        `Quarantined cleanly as ${data.upload.upload_id} (${data.upload.scan_status}). Public corpus unaffected.`
      );
    }
  };

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 gap-4 rounded-[4px] border border-line bg-surface p-5 md:grid-cols-3">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-accent-ink">
            RBAC Boundary Status
          </p>
          <p className="mt-1 font-mono text-xs text-ink">
            {initialConfigured ? "Credentials Provisioned" : "Fail-Closed Disabled (No Env Creds)"}
          </p>
        </div>
        <div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-accent-ink">
            Storage Backend Mode
          </p>
          <p className="mt-1 font-mono text-xs text-ink">{storageMode}</p>
        </div>
        <div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-accent-ink">
            Quarantine Worker Policy
          </p>
          <p className="mt-1 font-mono text-xs text-ink-2">
            Isolated Python pypdf · 5 MB / 40 pages max · Magic-byte screening
          </p>
        </div>
      </div>

      {!user ? (
        <section
          aria-labelledby="editorial-login-heading"
          className="max-w-lg space-y-4 rounded-[4px] border border-line bg-surface p-6"
        >
          <div className="flex items-center gap-2 text-accent-ink">
            <LockKey size={20} weight="bold" aria-hidden="true" />
            <h2 id="editorial-login-heading" className="font-display text-xl font-bold text-ink">
              Authenticated Editorial Sign-In
            </h2>
          </div>

          <p className="text-xs leading-relaxed text-ink-2">
            Public readers cannot view quarantined uploads, approve glossary translations, or publish
            corrections (<code className="text-accent-ink">THR-04</code>). Provision{" "}
            <code className="text-accent-ink">ATLAS_SESSION_SECRET</code>{" "}
            and <code className="text-accent-ink">ATLAS_ADMIN_CREDENTIALS</code> in server environment
            variables to enable reviewer/editor sign-in.
          </p>

          <form onSubmit={handleLogin} className="space-y-3">
            <div>
              <label htmlFor="ed-username" className="block font-mono text-xs text-ink-2">
                Username
              </label>
              <input
                id="ed-username"
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="mt-1 w-full rounded-[4px] border border-line-strong bg-canvas px-3 py-2 text-sm text-ink"
              />
            </div>
            <div>
              <label htmlFor="ed-password" className="block font-mono text-xs text-ink-2">
                Password
              </label>
              <input
                id="ed-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full rounded-[4px] border border-line-strong bg-canvas px-3 py-2 text-sm text-ink"
              />
            </div>
            {errorMsg && (
              <p role="alert" className="font-mono text-xs text-danger-ink">
                {errorMsg}
              </p>
            )}
            {statusMsg && (
              <p role="status" className="font-mono text-xs text-ok-ink">
                {statusMsg}
              </p>
            )}
            <button
              type="submit"
              className="rounded-[4px] bg-accent px-4 py-2 font-mono text-xs font-semibold text-on-accent hover:bg-accent-hover"
            >
              Sign In to Editorial Console
            </button>
          </form>
        </section>
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[4px] border border-ok-line/50 bg-ok-tint p-4">
            <div className="flex items-center gap-2 font-mono text-xs text-ok-ink">
              <ShieldCheck size={18} weight="bold" aria-hidden="true" />
              <span>
                Authenticated as {user.display_name} · Role: <strong>{user.role}</strong>
              </span>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={loadWorkspaceData}
                className="rounded-[4px] border border-line-strong bg-surface px-3 py-1.5 font-mono text-xs text-ink"
              >
                Refresh Queues
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-[4px] border border-danger-line/50 bg-danger-tint px-3 py-1.5 font-mono text-xs text-danger-ink"
              >
                Sign Out
              </button>
            </div>
          </div>

          {errorMsg && (
            <p role="alert" className="font-mono text-xs text-danger-ink">
              {errorMsg}
            </p>
          )}
          {statusMsg && (
            <p role="status" className="font-mono text-xs text-ok-ink">
              {statusMsg}
            </p>
          )}

          {/* Quarantined Upload Form */}
          <section className="space-y-3 rounded-[4px] border border-line bg-surface p-5">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
              <UploadSimple size={18} weight="bold" className="text-accent-ink" aria-hidden="true" />
              <span>Isolated Source Upload Quarantine (Python pypdf)</span>
            </h2>
            <form onSubmit={handleUpload} className="flex flex-wrap items-center gap-3">
              <input
                type="file"
                name="file"
                accept=".pdf,.txt,.md"
                required
                aria-label="Select PDF or UTF-8 text file for quarantine inspection"
                className="text-xs text-ink-2"
              />
              <button
                type="submit"
                className="rounded-[4px] bg-accent px-4 py-2 font-mono text-xs font-semibold text-on-accent"
              >
                Scan &amp; Hold in Quarantine
              </button>
            </form>
            {uploads.length > 0 && (
              <ul className="space-y-2 pt-2 text-xs">
                {uploads.map((u) => (
                  <li
                    key={u.upload_id}
                    className="space-y-2 rounded-[4px] border border-line bg-canvas p-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-mono text-accent-ink">
                        {u.upload_id} · {u.original_filename} · {u.scan_status}
                      </p>
                      {u.scan_status === "quarantined_extracted" && user.role === "admin" && (
                        <button
                          type="button"
                          onClick={() => void handlePromoteUpload(u.upload_id)}
                          className="rounded-[4px] border border-ok-line/50 bg-ok-tint px-3 py-1 font-mono text-xs text-ok-ink"
                        >
                          Promote Scan Record
                        </button>
                      )}
                    </div>
                    <p className="text-ink-2">{u.safety_notes}</p>
                    {u.extracted_text_preview && (
                      <p className="font-mono text-xs text-ink-3">
                        Preview: {u.extracted_text_preview.slice(0, 180)}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Quarantined Oral-History & Archive Contributions */}
          <section className="space-y-3 rounded-[4px] border border-line bg-surface p-5">
            <h2 className="font-display text-lg font-bold text-ink">
              Consent-Gated Archive Contributions Queue ({contributions.length})
            </h2>
            {contributions.length === 0 ? (
              <p className="text-xs text-ink-3">
                No oral-history or community archive contributions queued in this workspace.
              </p>
            ) : (
              <ul className="space-y-2 text-xs">
                {contributions.map((c) => (
                  <li
                    key={c.contribution_id}
                    className="space-y-2 rounded-[4px] border border-line bg-canvas p-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-accent-ink">
                      <span>
                        {c.contribution_id} · {c.contribution_type} · [{c.status}]
                      </span>
                      <span className="text-ink-3">Donor: {c.contributor_name}</span>
                    </div>
                    <p className="text-ink-2">{c.narrative_summary}</p>
                    <p className="font-mono text-[11px] text-ink-3">
                      Rights: {c.rights_declaration}
                    </p>
                    {c.status === "quarantined_pending" && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            handleContributionDecision(c.contribution_id, "approved_for_research")
                          }
                          className="rounded-[4px] border border-ok-line/50 bg-ok-tint px-3 py-1 font-mono text-xs text-ok-ink"
                        >
                          Approve for Research Queue
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleContributionDecision(c.contribution_id, "declined")
                          }
                          className="rounded-[4px] border border-danger-line/50 bg-danger-tint px-3 py-1 font-mono text-xs text-danger-ink"
                        >
                          Decline
                        </button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Corrections Queue Summary */}
          {corrections.length > 0 && (
            <section className="space-y-3 rounded-[4px] border border-line bg-surface p-5">
              <h2 className="font-display text-lg font-bold text-ink">
                Queued Public Corrections ({corrections.length})
              </h2>
              <ul className="space-y-2 text-xs">
                {corrections.map((c) => (
                  <li
                    key={c.correction_id}
                    className="space-y-2 rounded-[4px] border border-line bg-canvas p-3"
                  >
                    <span className="font-mono text-accent-ink">
                      {c.correction_id} · {c.target_id} · [{c.status}]
                    </span>
                    <p className="text-ink-2">{c.description}</p>
                    {c.status === "pending" && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => void handleCorrectionDecision(c.correction_id, "approved_noted")}
                          className="rounded-[4px] border border-ok-line/50 bg-ok-tint px-3 py-1 font-mono text-xs text-ok-ink"
                        >
                          Note &amp; Approve Correction
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleCorrectionDecision(c.correction_id, "rejected")}
                          className="rounded-[4px] border border-danger-line/50 bg-danger-tint px-3 py-1 font-mono text-xs text-danger-ink"
                        >
                          Reject Correction
                        </button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
