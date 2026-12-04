import { describe, expect, it } from "vitest";
import {
  OG_IMAGE_HEIGHT,
  OG_IMAGE_PATH,
  OG_IMAGE_WIDTH,
  SITE_NAME,
  SITE_TITLE_DEFAULT,
  SITE_URL,
  STATIC_ROUTE_METADATA,
} from "../../src/constants/seo";
import {
  breadcrumbListJsonLd,
  buildMetadata,
  buildRobotsConfig,
  buildRssItems,
  buildSitemapEntries,
  canonicalUrl,
  creativeWorkJsonLd,
  datasetReleaseJsonLd,
  glossaryTermJsonLd,
  publisherJsonLd,
  systemDossierJsonLd,
  websiteJsonLd,
} from "../../src/services/seo";
import type {
  DatasetReleaseRecord,
  GlossaryTermRecord,
  SamSystemRecord,
} from "../../src/domain/types";

describe("Modular SEO Infrastructure (Slice F13)", () => {
  it("normalizes canonicalUrl cleanly for root, relative, leading, and trailing slashes", () => {
    expect(canonicalUrl("")).toBe(SITE_URL);
    expect(canonicalUrl("/")).toBe(SITE_URL);
    expect(canonicalUrl("catalogue")).toBe(`${SITE_URL}/catalogue`);
    expect(canonicalUrl("/systems/akash/")).toBe(`${SITE_URL}/systems/akash`);
  });

  it("buildMetadata applies canonical, OpenGraph, Twitter, and noindex flags accurately", () => {
    const homeMeta = buildMetadata(STATIC_ROUTE_METADATA.home);
    expect(homeMeta.title).toEqual({ absolute: SITE_TITLE_DEFAULT });
    expect(homeMeta.alternates?.canonical).toBe(SITE_URL);
    expect(homeMeta.robots).toBeUndefined();

    const customMeta = buildMetadata({
      path: "/search",
      title: "Search Results",
      description: "Filtered search results.",
      ogImage: "/catalogue",
      ogType: "article",
      indexable: false,
      followLinks: true,
      keywords: ["Akash", "SAM"],
    });
    expect(customMeta.title).toBe("Search Results");
    expect(customMeta.alternates?.canonical).toBe(`${SITE_URL}/search`);
    expect(customMeta.keywords).toEqual(["Akash", "SAM"]);
    expect(customMeta.robots).toEqual({ index: false, follow: true });
    expect(customMeta.openGraph?.images).toEqual([
      {
        url: `${SITE_URL}/catalogue`,
        width: OG_IMAGE_WIDTH,
        height: OG_IMAGE_HEIGHT,
        alt: `Search Results — ${SITE_NAME}`,
      },
    ]);
    expect(customMeta.twitter).toMatchObject({
      card: "summary_large_image",
      title: "Search Results",
    });

    const defaultMeta = buildMetadata(STATIC_ROUTE_METADATA.catalogue);
    expect(defaultMeta.openGraph?.images).toMatchObject([
      { url: `${SITE_URL}${OG_IMAGE_PATH}` },
    ]);
  });

  it("buildSitemapEntries includes all static indexable routes and deduplicated dynamic routes", () => {
    const entries = buildSitemapEntries({
      systems: [
        { slug: "akash", atlas_scope: "india_focus", last_reviewed_at: "2026-11-29" },
        { slug: "mim-104-patriot", atlas_scope: "global_comparator", last_reviewed_at: "2026-11-29" },
        { slug: "akash", atlas_scope: "india_focus", last_reviewed_at: "2026-11-29" },
      ],
      conflictIds: ["CNF-OSAM-01"],
      glossaryTermIds: ["gls_sam"],
      countrySlugs: ["india"],
      organisationSlugs: ["drdo"],
      sourceIds: ["src_ddp_akash", "src_ddp_akash"],
      releaseIds: ["rel_2026_12_v13_f12"],
    });

    const urls = entries.map((e) => e.url);
    expect(urls.filter((u) => u.endsWith("/systems/akash"))).toHaveLength(1);
    expect(urls.filter((u) => u.endsWith("/sources/src_ddp_akash"))).toHaveLength(1);
    expect(urls.some((u) => u.endsWith("/systems/mim-104-patriot"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/conflicts/CNF-OSAM-01"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/glossary/gls_sam"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/countries/india"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/organisations/drdo"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/datasets/rel_2026_12_v13_f12"))).toBe(true);
    expect(urls.some((u) => u.includes("/editorial"))).toBe(false);

    const akash = entries.find((e) => e.url.endsWith("/systems/akash"));
    const patriot = entries.find((e) => e.url.endsWith("/systems/mim-104-patriot"));
    expect(akash?.priority).toBe(0.85);
    expect(patriot?.priority).toBe(0.6);
  });

  it("buildRobotsConfig protects editorial and private write API routes", () => {
    const robots = buildRobotsConfig();
    expect(robots.sitemap).toBe(`${SITE_URL}/sitemap.xml`);
    expect(robots.host).toBe(SITE_URL);
    expect(robots.rules[0]?.disallow).toEqual(
      expect.arrayContaining(["/editorial", "/api/", "/_next/"])
    );
  });

  it("buildRssItems sorts dataset releases newest-first and preserves canonical links", () => {
    const oldRel: DatasetReleaseRecord = {
      release_id: "rel_old",
      version: "1.0.0",
      schema_version: "1.8.0",
      created_at: "2026-11-29T13:35:00Z",
      data_cutoff: "2026-11-29",
      summary: "Older release",
      record_counts: {},
      excluded_record_counts: {},
      included_record_ids_sample: [],
      licence_statement: "CC BY 4.0",
      third_party_rights_caveat: "Public sources",
      citation_text: "Citation",
      changelog_url: "/datasets",
      approval_status: "approved",
    };
    const newRel: DatasetReleaseRecord = {
      ...oldRel,
      release_id: "rel_new",
      version: "1.5.0",
      created_at: "2026-12-03T12:00:00Z",
      summary: "Latest release",
    };

    const rss = buildRssItems([oldRel, newRel]);
    expect(rss).toHaveLength(2);
    expect(rss[0]?.link).toBe(`${SITE_URL}/datasets/rel_new`);
    expect(rss[0]?.title).toContain("1.5.0");
    expect(rss[1]?.guid).toBe(`${SITE_URL}/datasets/rel_old`);
  });

  it("constructs valid schema.org JSON-LD blocks across entities", () => {
    const pub = publisherJsonLd();
    const web = websiteJsonLd();
    const crumbs = breadcrumbListJsonLd([
      { name: "Home", url: SITE_URL },
      { name: "Akash", url: `${SITE_URL}/systems/akash` },
    ]);
    expect(pub["@type"]).toBe("Organization");
    expect(web["@type"]).toBe("WebSite");
    expect(crumbs["@type"]).toBe("BreadcrumbList");

    const system = {
      system_id: "sys_akash",
      slug: "akash",
      name: "Akash",
      aliases: ["Akash Mk-1"],
      taxonomy_category: "medium_range_sam",
      summary: "Indigenous medium-range SAM system.",
      last_reviewed_at: "2026-11-29",
    } as unknown as SamSystemRecord;
    const tech = systemDossierJsonLd({
      system,
      url: `${SITE_URL}/systems/akash`,
      imageUrl: "https://upload.wikimedia.org/example.jpg",
    });
    expect(tech["@type"]).toBe("TechArticle");
    expect(tech.headline).toContain("Akash");
    expect((tech.image as { url: string }).url).toBe("https://upload.wikimedia.org/example.jpg");

    const release: DatasetReleaseRecord = {
      release_id: "rel_2026_12_v13_f12",
      version: "1.5.0",
      schema_version: "1.12.0",
      created_at: "2026-12-03T12:00:00Z",
      data_cutoff: "2026-12-03",
      summary: "Frozen v1.5.0 release",
      record_counts: {},
      excluded_record_counts: {},
      included_record_ids_sample: [],
      licence_statement: "CC BY 4.0",
      third_party_rights_caveat: "Caveat",
      citation_text: "Cite",
      changelog_url: "/datasets",
      approval_status: "approved",
      files: [
        {
          dataset: "systems",
          format: "json",
          record_count: 25,
          sha256: "abc",
          download_path: "/api/v1/exports/systems?format=json",
        },
      ],
    };
    const ds = datasetReleaseJsonLd(release, `${SITE_URL}/datasets/rel_2026_12_v13_f12`);
    expect(ds["@type"]).toBe("Dataset");
    expect(ds.version).toBe("1.5.0");

    const term = {
      term_id: "gls_sam",
      canonical_term: "Surface-to-Air Missile",
      definition: "Guided ground- or naval-launched interceptor.",
    } as GlossaryTermRecord;
    expect(glossaryTermJsonLd(term, `${SITE_URL}/glossary/gls_sam`)["@type"]).toBe("DefinedTerm");
    expect(
      creativeWorkJsonLd({
        url: `${SITE_URL}/sources/src_ddp_akash`,
        name: "DDP Record",
        description: "Primary reference",
      })["@type"]
    ).toBe("CreativeWork");
  });
});
