import type { Metadata } from "next";
import {
  OG_IMAGE_HEIGHT,
  OG_IMAGE_PATH,
  OG_IMAGE_WIDTH,
  SITE_LOCALE,
  SITE_NAME,
  SITE_URL,
} from "@/constants/seo";
import type { DatasetReleaseRecord } from "@/domain/types";
import type {
  RobotsConfig,
  RouteDescriptor,
  RssItem,
  SitemapEntry,
} from "@/types/seo";

export * from "./structured-data";

/**
 * Turns any route path into an absolute, trailing-slash-normalized canonical URL.
 */
export function canonicalUrl(routePath: string): string {
  const trimmed = routePath.trim();
  if (!trimmed || trimmed === "/") return SITE_URL;
  const withLead = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  const withoutTrailing = withLead.endsWith("/") ? withLead.slice(0, -1) : withLead;
  return `${SITE_URL}${withoutTrailing}`;
}

/**
 * Resolves Next.js Metadata for static and dynamic routes using shared site identity.
 */
export function buildMetadata(route: RouteDescriptor): Metadata {
  const canonical = canonicalUrl(route.path);
  const resolvedImage =
    route.ogImage && /^https?:\/\//i.test(route.ogImage)
      ? route.ogImage
      : canonicalUrl(route.ogImage ?? OG_IMAGE_PATH);
  const titleValue = route.absoluteTitle ? { absolute: route.title } : route.title;

  return {
    title: titleValue,
    description: route.description,
    keywords: route.keywords,
    alternates: { canonical },
    openGraph: {
      type: route.ogType ?? "website",
      locale: SITE_LOCALE,
      url: canonical,
      siteName: SITE_NAME,
      title: route.title,
      description: route.description,
      images: [
        {
          url: resolvedImage,
          width: OG_IMAGE_WIDTH,
          height: OG_IMAGE_HEIGHT,
          alt: `${route.title} — ${SITE_NAME}`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: route.title,
      description: route.description,
      images: [resolvedImage],
    },
    ...(route.indexable === false
      ? {
          robots: {
            index: false,
            follow: route.followLinks ?? true,
          },
        }
      : {}),
  };
}

export const STATIC_INDEXABLE_PATHS = [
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

export function buildSitemapEntries(options: {
  systems: Array<{ slug: string; atlas_scope?: string; last_reviewed_at?: string }>;
  conflictIds: string[];
  glossaryTermIds: string[];
  countrySlugs: string[];
  organisationSlugs: string[];
  sourceIds: string[];
  releaseIds: string[];
}): SitemapEntry[] {
  const seen = new Set<string>();
  const entries: SitemapEntry[] = [];
  const today = new Date().toISOString().split("T")[0];

  const add = (entry: SitemapEntry) => {
    if (!seen.has(entry.url)) {
      seen.add(entry.url);
      entries.push(entry);
    }
  };

  for (const p of STATIC_INDEXABLE_PATHS) {
    add({
      url: canonicalUrl(p),
      lastModified: today,
      changeFrequency: p === "/" || p === "/catalogue" ? "weekly" : "monthly",
      priority: p === "/" ? 1.0 : p === "/catalogue" || p === "/compare" ? 0.9 : 0.7,
    });
  }

  for (const sys of options.systems) {
    add({
      url: canonicalUrl(`/systems/${sys.slug}`),
      lastModified: sys.last_reviewed_at || today,
      changeFrequency: "weekly",
      priority: sys.atlas_scope === "global_comparator" ? 0.6 : 0.85,
    });
  }

  for (const conflictId of options.conflictIds) {
    add({
      url: canonicalUrl(`/conflicts/${conflictId}`),
      lastModified: today,
      changeFrequency: "monthly",
      priority: 0.65,
    });
  }

  for (const termId of options.glossaryTermIds) {
    add({
      url: canonicalUrl(`/glossary/${termId}`),
      lastModified: today,
      changeFrequency: "monthly",
      priority: 0.6,
    });
  }

  for (const slug of options.countrySlugs) {
    add({
      url: canonicalUrl(`/countries/${slug}`),
      lastModified: today,
      changeFrequency: "monthly",
      priority: 0.65,
    });
  }

  for (const slug of options.organisationSlugs) {
    add({
      url: canonicalUrl(`/organisations/${slug}`),
      lastModified: today,
      changeFrequency: "monthly",
      priority: 0.6,
    });
  }

  for (const sourceId of options.sourceIds) {
    add({
      url: canonicalUrl(`/sources/${sourceId}`),
      lastModified: today,
      changeFrequency: "monthly",
      priority: 0.55,
    });
  }

  for (const releaseId of options.releaseIds) {
    add({
      url: canonicalUrl(`/datasets/${releaseId}`),
      lastModified: today,
      changeFrequency: "monthly",
      priority: 0.65,
    });
  }

  return entries;
}

export function buildRobotsConfig(): RobotsConfig {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/"],
        disallow: [
          "/editorial",
          "/api/",
          "/_next/",
          "/api/v1/editorial/",
          "/api/v1/contributions",
          "/api/v1/corrections",
        ],
      },
    ],
    sitemap: canonicalUrl("/sitemap.xml"),
    host: SITE_URL,
  };
}

export function buildRssItems(releases: DatasetReleaseRecord[]): RssItem[] {
  return [...releases]
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((rel) => {
      const link = canonicalUrl(`/datasets/${rel.release_id}`);
      const parsedDate = Date.parse(rel.created_at);
      return {
        title: `${SITE_NAME} ${rel.version} (${rel.release_id})`,
        link,
        description: rel.summary,
        pubDate: Number.isNaN(parsedDate)
          ? new Date().toUTCString()
          : new Date(parsedDate).toUTCString(),
        guid: link,
      };
    });
}
