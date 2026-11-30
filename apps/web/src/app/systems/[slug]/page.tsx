import React from "react";
import { notFound } from "next/navigation";
import { getAtlasService } from "@/application/atlas-service";
import { SystemDossierClient } from "@/components/SystemDossierClient";

export const dynamic = "force-dynamic";

export default async function SystemDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const dossier = getAtlasService().getSystemDossier(slug);

  if (!dossier) {
    notFound();
  }

  return (
    <div data-theme="museum" className="bg-canvas text-ink">
      <SystemDossierClient dossier={dossier} />
    </div>
  );
}
