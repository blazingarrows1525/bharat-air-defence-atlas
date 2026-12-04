import {
  AUTHOR_NAME,
  OG_IMAGE_HEIGHT,
  OG_IMAGE_PATH,
  OG_IMAGE_WIDTH,
  REPOSITORY_URL,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_URL,
} from "@/constants/seo";
import type {
  CountryProfileRecord,
  DatasetReleaseRecord,
  GlossaryTermRecord,
  OrganisationRecord,
  SamSystemRecord,
  SourceConflictRecord,
  SourceRecord,
} from "@/domain/types";
import type { JsonLd, SchemaType } from "@/types/seo";

export function structuredData(
  type: SchemaType,
  data: Record<string, unknown>
): JsonLd {
  return { "@context": "https://schema.org", "@type": type, ...data };
}

export function publisherJsonLd(): JsonLd {
  return structuredData("Organization", {
    "@id": `${SITE_URL}/#publisher`,
    name: SITE_NAME,
    url: SITE_URL,
    description: SITE_DESCRIPTION,
    founder: {
      "@type": "Person",
      name: AUTHOR_NAME,
    },
    sameAs: [REPOSITORY_URL],
  });
}

export function websiteJsonLd(): JsonLd {
  return structuredData("WebSite", {
    "@id": `${SITE_URL}/#website`,
    url: SITE_URL,
    name: SITE_NAME,
    description: SITE_DESCRIPTION,
    publisher: { "@id": `${SITE_URL}/#publisher` },
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${SITE_URL}/search?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  });
}

export function breadcrumbListJsonLd(
  items: Array<{ name: string; url: string }>
): JsonLd {
  return structuredData("BreadcrumbList", {
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: item.url,
    })),
  });
}

export function systemDossierJsonLd(params: {
  system: SamSystemRecord;
  url: string;
  imageUrl?: string | null;
}): JsonLd {
  const { system, url, imageUrl } = params;
  return structuredData("TechArticle", {
    "@id": url,
    headline: `${system.name} (${system.taxonomy_category})`,
    alternativeHeadline: system.aliases.length > 0 ? system.aliases.join(", ") : undefined,
    description: system.summary,
    dateModified: system.last_reviewed_at,
    inLanguage: "en",
    isAccessibleForFree: true,
    publisher: { "@id": `${SITE_URL}/#publisher` },
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    url,
    image: {
      "@type": "ImageObject",
      url: imageUrl || `${SITE_URL}${OG_IMAGE_PATH}`,
      width: OG_IMAGE_WIDTH,
      height: OG_IMAGE_HEIGHT,
    },
    keywords: [system.name, ...system.aliases, system.taxonomy_category].join(", "),
  });
}

export function datasetReleaseJsonLd(release: DatasetReleaseRecord, url: string): JsonLd {
  return structuredData("Dataset", {
    "@id": url,
    name: `${SITE_NAME} Dataset Release ${release.version}`,
    version: release.version,
    description: release.summary,
    url,
    license: "https://creativecommons.org/licenses/by/4.0/",
    datePublished: release.created_at,
    creator: { "@id": `${SITE_URL}/#publisher` },
    isAccessibleForFree: true,
    distribution: (release.files ?? []).slice(0, 12).map((file) => ({
      "@type": "DataDownload",
      encodingFormat:
        file.format === "json"
          ? "application/json"
          : file.format === "csv"
            ? "text/csv"
            : "application/x-ndjson",
      contentUrl: `${SITE_URL}${file.download_path}`,
    })),
  });
}

export function glossaryTermJsonLd(term: GlossaryTermRecord, url: string): JsonLd {
  return structuredData("DefinedTerm", {
    "@id": url,
    name: term.canonical_term,
    termCode: term.term_id,
    description: term.definition,
    url,
    inDefinedTermSet: `${SITE_URL}/glossary`,
  });
}

export function creativeWorkJsonLd(params: {
  url: string;
  name: string;
  description: string;
  dateModified?: string | null;
}): JsonLd {
  return structuredData("CreativeWork", {
    "@id": params.url,
    name: params.name,
    description: params.description,
    url: params.url,
    dateModified: params.dateModified ?? undefined,
    publisher: { "@id": `${SITE_URL}/#publisher` },
    isAccessibleForFree: true,
  });
}

export function conflictSummaryForSeo(conflict: SourceConflictRecord): string {
  return `${conflict.topic} (${conflict.conflict_type.replace(/_/g, " ")}; status: ${conflict.status.replace(/_/g, " ")}).`;
}

export function sourceSummaryForSeo(source: SourceRecord): string {
  return `${source.publisher} · Tier ${source.tier}${source.publication_date ? ` (${source.publication_date})` : ""} — audited reference record.`;
}

export function countrySummaryForSeo(country: CountryProfileRecord): string {
  return country.relationship_summary;
}

export function organisationSummaryForSeo(org: OrganisationRecord): string {
  return org.summary || `${org.name} (${org.org_type.replace(/_/g, " ")}, ${org.country}) verified ecosystem profile.`;
}
