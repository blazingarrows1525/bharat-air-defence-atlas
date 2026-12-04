export type SchemaType =
  | "Organization"
  | "WebSite"
  | "TechArticle"
  | "Dataset"
  | "DefinedTerm"
  | "CreativeWork"
  | "BreadcrumbList";

export interface RouteDescriptor {
  /** Path starting with "/" (empty or "/" maps to site root). */
  path: string;
  /** Route-specific title (filled into layout title.template unless absoluteTitle=true). */
  title: string;
  description: string;
  /** Optional relative path or absolute HTTPS URL to an OG image; defaults to OG_IMAGE_PATH. */
  ogImage?: string;
  ogType?: "website" | "article";
  keywords?: string[];
  /** Defaults to true; set false for restricted/admin or filtered result views. */
  indexable?: boolean;
  /** Only applies when indexable=false (default true so link equity flows). */
  followLinks?: boolean;
  /** Use exact full title instead of applying "%s | Bharat Air Defence Atlas" template. */
  absoluteTitle?: boolean;
}

export interface SitemapEntry {
  url: string;
  lastModified?: string;
  changeFrequency?:
    | "always"
    | "hourly"
    | "daily"
    | "weekly"
    | "monthly"
    | "yearly"
    | "never";
  priority?: number;
}

export interface RobotsConfig {
  rules: Array<{ userAgent: string; allow?: string[]; disallow?: string[] }>;
  sitemap: string;
  host: string;
}

export interface RssItem {
  title: string;
  link: string;
  description: string;
  pubDate: string;
  guid: string;
}

export interface JsonLd {
  "@context": "https://schema.org";
  "@type": SchemaType;
  [key: string]: unknown;
}
