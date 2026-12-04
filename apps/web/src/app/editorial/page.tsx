import React from "react";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { EditorialConsoleClient } from "@/components/EditorialConsoleClient";
import { STATIC_ROUTE_METADATA } from "@/constants/seo";
import { getStorageBackendStatus } from "@/infrastructure/postgres/postgres-repository";
import {
  EDITORIAL_SESSION_COOKIE,
  isEditorialAuthConfigured,
  verifyEditorialSessionToken,
} from "@/infrastructure/security/rbac";
import { buildMetadata } from "@/services/seo";

export const metadata: Metadata = buildMetadata(STATIC_ROUTE_METADATA.editorial);

export const dynamic = "force-dynamic";

export default async function EditorialPage() {
  const configured = isEditorialAuthConfigured();
  const cookieStore = await cookies();
  const token = cookieStore.get(EDITORIAL_SESSION_COOKIE)?.value;
  const user = configured ? verifyEditorialSessionToken(token) : null;
  const storage = getStorageBackendStatus();

  return (
    <div className="mx-auto max-w-[1400px] space-y-8 px-4 py-10 sm:px-6">
      <header className="space-y-3 border-b border-line pb-6">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-accent-ink">
          Research Tools · Authenticated reviewer workspace
        </p>
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          Editorial Governance &amp; Quarantine Workspace
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-ink-2">
          Protected workspace for <code className="text-accent-ink">researcher</code>,{" "}
          <code className="text-accent-ink">reviewer</code>,{" "}
          <code className="text-accent-ink">editor</code>, and{" "}
          <code className="text-accent-ink">admin</code> workflows. Zero unreviewed uploads or pending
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
