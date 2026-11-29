"use client";

import React, { useState } from "react";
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

  const loadWorkspaceData = async () => {
    const [corrRes, quarRes, contribRes] = await Promise.all([
      fetch("/api/v1/editorial/corrections"),
      fetch("/api/v1/editorial/quarantine"),
      fetch("/api/v1/editorial/contributions"),
    ]);
    if (corrRes.ok) {
      const cj = (await corrRes.json()) as { corrections?: typeof corrections };
      setCorrections(cj.corrections ?? []);
    }
    if (quarRes.ok) {
      const qj = (await quarRes.json()) as { uploads?: typeof uploads };
      setUploads(qj.uploads ?? []);
    }
    if (contribRes.ok) {
      const cbj = (await contribRes.json()) as { contributions?: typeof contributions };
      setContributions(cbj.contributions ?? []);
    }
  };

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
      <div className="grid grid-cols-1 gap-4 rounded-[4px] border border-[#263244] bg-[#121923] p-5 md:grid-cols-3">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#F3AE5C]">
            RBAC Boundary Status
          </p>
          <p className="mt-1 font-mono text-xs text-[#F1F5F9]">
            {initialConfigured ? "Credentials Provisioned" : "Fail-Closed Disabled (No Env Creds)"}
          </p>
        </div>
        <div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#F3AE5C]">
            Storage Backend Mode
          </p>
          <p className="mt-1 font-mono text-xs text-[#F1F5F9]">{storageMode}</p>
        </div>
        <div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#F3AE5C]">
            Quarantine Worker Policy
          </p>
          <p className="mt-1 font-mono text-xs text-[#B0BEC5]">
            Isolated Python pypdf · 5 MB / 40 pages max · Magic-byte screening
          </p>
        </div>
      </div>

      {!user ? (
        <section
          aria-labelledby="editorial-login-heading"
          className="max-w-lg space-y-4 rounded-[4px] border border-[#263244] bg-[#121923] p-6"
        >
          <div className="flex items-center gap-2 text-[#F3AE5C]">
            <LockKey size={20} weight="bold" aria-hidden="true" />
            <h2 id="editorial-login-heading" className="font-display text-xl font-bold text-[#F1F5F9]">
              Authenticated Editorial Sign-In
            </h2>
          </div>

          <p className="text-xs leading-relaxed text-[#B0BEC5]">
            Public readers cannot view quarantined uploads, approve glossary translations, or publish
            corrections (`THR-04`). Provision <code className="text-[#F3AE5C]">ATLAS_SESSION_SECRET</code>{" "}
            and <code className="text-[#F3AE5C]">ATLAS_ADMIN_CREDENTIALS</code> in server environment
            variables to enable reviewer/editor sign-in.
          </p>

          <form onSubmit={handleLogin} className="space-y-3">
            <div>
              <label htmlFor="ed-username" className="block font-mono text-xs text-[#B0BEC5]">
                Username
              </label>
              <input
                id="ed-username"
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="mt-1 w-full rounded-[4px] border border-[#3B4C66] bg-[#0B1016] px-3 py-2 text-sm text-[#F1F5F9]"
              />
            </div>
            <div>
              <label htmlFor="ed-password" className="block font-mono text-xs text-[#B0BEC5]">
                Password
              </label>
              <input
                id="ed-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full rounded-[4px] border border-[#3B4C66] bg-[#0B1016] px-3 py-2 text-sm text-[#F1F5F9]"
              />
            </div>
            {errorMsg && (
              <p role="alert" className="font-mono text-xs text-red-300">
                {errorMsg}
              </p>
            )}
            {statusMsg && (
              <p role="status" className="font-mono text-xs text-emerald-300">
                {statusMsg}
              </p>
            )}
            <button
              type="submit"
              className="rounded-[4px] bg-[#E08E36] px-4 py-2 font-mono text-xs font-semibold text-[#0B1016] hover:bg-[#F3AE5C]"
            >
              Sign In to Editorial Console
            </button>
          </form>
        </section>
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[4px] border border-emerald-500/40 bg-emerald-950/30 p-4">
            <div className="flex items-center gap-2 font-mono text-xs text-emerald-200">
              <ShieldCheck size={18} weight="bold" aria-hidden="true" />
              <span>
                Authenticated as {user.display_name} · Role: <strong>{user.role}</strong>
              </span>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={loadWorkspaceData}
                className="rounded-[4px] border border-[#3B4C66] bg-[#121923] px-3 py-1.5 font-mono text-xs text-[#F1F5F9]"
              >
                Refresh Queues
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-[4px] border border-red-400/50 bg-[#121923] px-3 py-1.5 font-mono text-xs text-red-200"
              >
                Sign Out
              </button>
            </div>
          </div>

          {errorMsg && (
            <p role="alert" className="font-mono text-xs text-red-300">
              {errorMsg}
            </p>
          )}
          {statusMsg && (
            <p role="status" className="font-mono text-xs text-emerald-300">
              {statusMsg}
            </p>
          )}

          {/* Quarantined Upload Form */}
          <section className="space-y-3 rounded-[4px] border border-[#263244] bg-[#121923] p-5">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#F1F5F9]">
              <UploadSimple size={18} weight="bold" className="text-[#F3AE5C]" aria-hidden="true" />
              <span>Isolated Source Upload Quarantine (Python pypdf)</span>
            </h2>
            <form onSubmit={handleUpload} className="flex flex-wrap items-center gap-3">
              <input
                type="file"
                name="file"
                accept=".pdf,.txt,.md"
                required
                aria-label="Select PDF or UTF-8 text file for quarantine inspection"
                className="text-xs text-[#B0BEC5]"
              />
              <button
                type="submit"
                className="rounded-[4px] bg-[#E08E36] px-4 py-2 font-mono text-xs font-semibold text-[#0B1016]"
              >
                Scan &amp; Hold in Quarantine
              </button>
            </form>
            {uploads.length > 0 && (
              <ul className="space-y-2 pt-2 text-xs">
                {uploads.map((u) => (
                  <li
                    key={u.upload_id}
                    className="rounded-[4px] border border-[#263244] bg-[#0B1016] p-3"
                  >
                    <p className="font-mono text-[#F3AE5C]">
                      {u.upload_id} · {u.original_filename} · {u.scan_status}
                    </p>
                    <p className="mt-1 text-[#B0BEC5]">{u.safety_notes}</p>
                    {u.extracted_text_preview && (
                      <p className="mt-1 font-mono text-[11px] text-[#8FA1B3]">
                        Preview: {u.extracted_text_preview.slice(0, 180)}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Quarantined Oral-History & Archive Contributions */}
          <section className="space-y-3 rounded-[4px] border border-[#263244] bg-[#121923] p-5">
            <h2 className="font-display text-lg font-bold text-[#F1F5F9]">
              Consent-Gated Archive Contributions Queue ({contributions.length})
            </h2>
            {contributions.length === 0 ? (
              <p className="text-xs text-[#8FA1B3]">
                No oral-history or community archive contributions queued in this workspace.
              </p>
            ) : (
              <ul className="space-y-2 text-xs">
                {contributions.map((c) => (
                  <li
                    key={c.contribution_id}
                    className="space-y-2 rounded-[4px] border border-[#263244] bg-[#0B1016] p-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[#F3AE5C]">
                      <span>
                        {c.contribution_id} · {c.contribution_type} · [{c.status}]
                      </span>
                      <span className="text-[#8FA1B3]">Donor: {c.contributor_name}</span>
                    </div>
                    <p className="text-[#B0BEC5]">{c.narrative_summary}</p>
                    <p className="font-mono text-[11px] text-[#8FA1B3]">
                      Rights: {c.rights_declaration}
                    </p>
                    {c.status === "quarantined_pending" && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            handleContributionDecision(c.contribution_id, "approved_for_research")
                          }
                          className="rounded-[4px] border border-emerald-500/40 bg-emerald-950/50 px-3 py-1 font-mono text-[11px] text-emerald-200"
                        >
                          Approve for Research Queue
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleContributionDecision(c.contribution_id, "declined")
                          }
                          className="rounded-[4px] border border-red-400/40 bg-red-950/40 px-3 py-1 font-mono text-[11px] text-red-200"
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
            <section className="space-y-3 rounded-[4px] border border-[#263244] bg-[#121923] p-5">
              <h2 className="font-display text-lg font-bold text-[#F1F5F9]">
                Queued Public Corrections ({corrections.length})
              </h2>
              <ul className="space-y-2 text-xs">
                {corrections.map((c) => (
                  <li
                    key={c.correction_id}
                    className="rounded-[4px] border border-[#263244] bg-[#0B1016] p-3"
                  >
                    <span className="font-mono text-[#F3AE5C]">
                      {c.correction_id} · {c.target_id} · [{c.status}]
                    </span>
                    <p className="mt-1 text-[#B0BEC5]">{c.description}</p>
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
