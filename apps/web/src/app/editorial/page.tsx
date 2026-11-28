import React from "react";
import { cookies } from "next/headers";
import { EditorialConsoleClient } from "@/components/EditorialConsoleClient";
import { getStorageBackendStatus } from "@/infrastructure/postgres/postgres-repository";
import {
  EDITORIAL_SESSION_COOKIE,
  isEditorialAuthConfigured,
  verifyEditorialSessionToken,
} from "@/infrastructure/security/rbac";

export const dynamic = "force-dynamic";

export default async function EditorialPage() {
  const configured = isEditorialAuthConfigured();
  const cookieStore = await cookies();
  const token = cookieStore.get(EDITORIAL_SESSION_COOKIE)?.value;
  const user = configured ? verifyEditorialSessionToken(token) : null;
  const storage = getStorageBackendStatus();

  return (
    <div className="mx-auto max-w-[1400px] space-y-8 px-4 py-10 sm:px-6">
      <header className="space-y-3 border-b border-[#263244] pb-6">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#F3AE5C]">
          Section 13.3 &amp; THREAT_MODEL THR-04 · Authenticated RBAC &amp; Upload Quarantine
        </p>
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#F1F5F9] sm:text-4xl">
          Editorial Governance &amp; Quarantine Workspace
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-[#B0BEC5]">
          Protected workspace for <code className="text-[#F3AE5C]">researcher</code>,{" "}
          <code className="text-[#F3AE5C]">reviewer</code>,{" "}
          <code className="text-[#F3AE5C]">editor</code>, and{" "}
          <code className="text-[#F3AE5C]">admin</code> workflows. Zero unreviewed uploads or pending
          drafts are rendered publicly prior to authentication.
        </p>
      </header>

      <EditorialConsoleClient
        initialConfigured={configured}
        initialUser={user}
        storageMode={storage.mode}
      />
    </div>
  );
}
