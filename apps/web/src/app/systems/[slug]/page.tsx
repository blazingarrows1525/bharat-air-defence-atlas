import React from "react";
import { notFound } from "next/navigation";
import { getAtlasService } from "@/application/atlas-service";
import { AkashDossierClient } from "@/components/AkashDossierClient";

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

  return <AkashDossierClient dossier={dossier} />;
}
