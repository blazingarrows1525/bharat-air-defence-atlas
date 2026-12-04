import type { MetadataRoute } from "next";
import { getAtlasService } from "@/application/atlas-service";
import { buildSitemapEntries } from "@/services/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const service = getAtlasService();
  const entries = buildSitemapEntries({
    systems: service.listSystemsCatalog({ page: 1, pageSize: 100 }).systems,
    conflictIds: service.listConflicts().conflicts.map((c) => c.conflict_id),
    glossaryTermIds: service.listGlossary().map((t) => t.term_id),
    countrySlugs: service.listCountries().countries.map((c) => c.slug),
    organisationSlugs: service.listIndustry().organisations.map((o) => o.slug),
    sourceIds: service.listSources({}).sources.map((s) => s.source_id),
    releaseIds: service.listDatasetReleases().map((r) => r.release_id),
  });

  return entries.map((entry) => ({
    url: entry.url,
    lastModified: entry.lastModified ? new Date(entry.lastModified) : new Date(),
    changeFrequency: entry.changeFrequency,
    priority: entry.priority,
  }));
}
