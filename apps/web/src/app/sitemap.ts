import type { MetadataRoute } from "next";
import { getAtlasService } from "@/application/atlas-service";
import { getSiteUrl } from "@/domain/site-url";

const STATIC_PUBLIC_PATHS = [
  "/",
  "/catalogue",
  "/search",
  "/compare",
  "/technology",
  "/operational-history",
  "/timeline",
  "/procurement",
  "/lineage",
  "/industry",
  "/countries",
  "/conflicts",
  "/evidence/coverage",
  "/research-gaps",
  "/media",
  "/sources",
  "/glossary",
  "/museum",
  "/museum/trails",
  "/datasets",
  "/research-lab",
  "/contribute",
  "/assistant",
  "/methodology",
] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getSiteUrl();
  const service = getAtlasService();
  const now = new Date();

  const entries: MetadataRoute.Sitemap = STATIC_PUBLIC_PATHS.map((p) => ({
    url: `${siteUrl}${p === "/" ? "" : p}`,
    lastModified: now,
    changeFrequency: p === "/" || p === "/catalogue" ? "weekly" : "monthly",
    priority: p === "/" ? 1.0 : p === "/catalogue" || p === "/compare" ? 0.9 : 0.7,
  }));

  const systems = service.listSystemsCatalog({ page: 1, pageSize: 100 }).systems;
  for (const sys of systems) {
    entries.push({
      url: `${siteUrl}/systems/${sys.slug}`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: sys.atlas_scope === "global_comparator" ? 0.6 : 0.85,
    });
  }

  for (const cnf of service.listConflicts().conflicts) {
    entries.push({
      url: `${siteUrl}/conflicts/${cnf.conflict_id}`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.65,
    });
  }

  for (const term of service.listGlossary()) {
    entries.push({
      url: `${siteUrl}/glossary/${term.term_id}`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.6,
    });
  }

  for (const country of service.listCountries().countries) {
    entries.push({
      url: `${siteUrl}/countries/${country.slug}`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.65,
    });
  }

  for (const org of service.listIndustry().organisations) {
    entries.push({
      url: `${siteUrl}/organisations/${org.slug}`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.6,
    });
  }

  for (const rel of service.listDatasetReleases()) {
    entries.push({
      url: `${siteUrl}/datasets/${rel.release_id}`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.65,
    });
  }

  return entries;
}
