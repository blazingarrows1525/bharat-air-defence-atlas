import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAtlasService } from "@/application/atlas-service";
import { JsonLdScript } from "@/components/JsonLdScript";
import { SystemDossierClient } from "@/components/SystemDossierClient";
import {
  breadcrumbListJsonLd,
  buildMetadata,
  canonicalUrl,
  systemDossierJsonLd,
} from "@/services/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const dossier = getAtlasService().getSystemDossier(slug);
  if (!dossier) {
    return buildMetadata({
      path: `/systems/${slug}`,
      title: "System Dossier Not Found",
      description: "The requested missile family is not yet verified in the published atlas.",
      indexable: false,
    });
  }
  const { system } = dossier;
  return buildMetadata({
    path: `/systems/${system.slug}`,
    title: system.name,
    description: system.summary,
    ogType: "article",
    keywords: [system.name, ...system.aliases, system.taxonomy_category],
  });
}

export default async function SystemDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ variant?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const dossier = getAtlasService().getSystemDossier(slug);

  if (!dossier) {
    notFound();
  }

  const pageUrl = canonicalUrl(`/systems/${dossier.system.slug}`);

  return (
    <div data-theme="twilight" className="bg-canvas text-ink">
      <JsonLdScript
        data={[
          systemDossierJsonLd({ system: dossier.system, url: pageUrl }),
          breadcrumbListJsonLd([
            { name: "Home", url: canonicalUrl("/") },
            { name: "System Catalogue", url: canonicalUrl("/catalogue") },
            { name: dossier.system.name, url: pageUrl },
          ]),
        ]}
      />
      <SystemDossierClient dossier={dossier} initialVariantId={sp.variant} />
    </div>
  );
}
