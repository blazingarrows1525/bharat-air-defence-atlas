import { getSiteUrl } from "@/domain/site-url";
import type { RouteDescriptor } from "@/types/seo";

/** Single source of truth for Bharat Air Defence Atlas SEO identity. */
export const SITE_URL = getSiteUrl();
export const SITE_NAME = "Bharat Air Defence Atlas";
export const SITE_SHORT_NAME = "Air Defence Atlas";
export const SITE_LOCALE = "en_IN";

export const SITE_TITLE_DEFAULT =
  "Bharat Air Defence Atlas | Independent Indian SAM Heritage Archive";
export const SITE_TITLE_TEMPLATE = "%s | Bharat Air Defence Atlas";

export const SITE_DESCRIPTION =
  "Independent, source-audited digital reference archive documenting India's surface-to-air missile history, industrial ecosystem, documentary media, and primary official records.";

export const SITE_KEYWORDS = [
  "Indian Air Defence",
  "Surface-to-Air Missile",
  "Akash SAM",
  "S-400 Triumf India",
  "Barak-8 MRSAM",
  "QRSAM",
  "VSHORADS",
  "VL-SRSAM",
  "Pechora S-125",
  "IGMDP",
  "Military Aviation Heritage",
];

export const AUTHOR_NAME = "Harsh Trivedi";
export const REPOSITORY_URL =
  "https://github.com/blazingarrows1525/bharat-air-defence-atlas";

export const OG_IMAGE_PATH = "/opengraph-image";
export const OG_IMAGE_WIDTH = 1200;
export const OG_IMAGE_HEIGHT = 630;
export const THEME_COLOR = "#071a2b";
export const BACKGROUND_COLOR = "#f3f0e7";

export const STATIC_ROUTE_METADATA = {
  home: {
    path: "/",
    title: SITE_TITLE_DEFAULT,
    description: SITE_DESCRIPTION,
    absoluteTitle: true,
    ogType: "website",
  },
  catalogue: {
    path: "/catalogue",
    title: "System Catalogue & Candidate Scope Register",
    description:
      "Browse all 25 verified surface-to-air missile dossiers (22 Indian families and 3 isolated global comparative benchmarks) alongside documented scope transparency.",
  },
  search: {
    path: "/search",
    title: "Search the Atlas",
    description:
      "Search verified SAM dossiers, missile airframe configurations, atomic claims, official sources, photographs, timeline milestones, and EN/HI glossary terms.",
  },
  compare: {
    path: "/compare",
    title: "Qualified System Comparison Workspace",
    description:
      "Compare up to four verified surface-to-air missile families side by side with isolated variant configurations, completeness scores, and conflict caveats.",
  },
  technology: {
    path: "/technology",
    title: "Conceptual Air-Defence Technology Guide",
    description:
      "Educational overview of sensor-to-shooter air-defence command architecture (IACCS, Akashteer), guidance categories, launcher platforms, and non-operational scope limits.",
  },
  operationalHistory: {
    path: "/operational-history",
    title: "Operational History Narrative & Disputed Claims",
    description:
      "Source-linked chronology of Indian air-defence readiness across 1965, 1971, Cold War inductions, modernisation eras, and verified public crisis records.",
  },
  timeline: {
    path: "/timeline",
    title: "Chronological Milestone Archive",
    description:
      "Inspect dated SAM programme milestones across testing, procurement, induction, and decommissioning linked directly to primary sources and evidence tiers.",
  },
  procurement: {
    path: "/procurement",
    title: "Procurement & Industrial Milestone Swimlanes",
    description:
      "Track documented Acceptance of Necessity (AoN), contract awards, trials, deliveries, and service induction milestones with strict date definitions.",
  },
  lineage: {
    path: "/lineage",
    title: "Technical Lineage & Evolution Graph",
    description:
      "Interactive lineage explorer tracing documented IGMDP, naval adaptation, and licensed-derivative relationships without inferred genealogy.",
  },
  industry: {
    path: "/industry",
    title: "Defence Industry & Research Ecosystem Graph",
    description:
      "Verified design, production, transfer-of-technology, shipyard, and co-development relationships across DRDO labs, DPSUs, private partners, and foreign OEMs.",
  },
  countries: {
    path: "/countries",
    title: "Origin Countries & Global Coverage Universe",
    description:
      "Explore documented defence technology origin anchors, safe public test ranges, and comparative coverage boundaries across eight countries.",
  },
  conflicts: {
    path: "/conflicts",
    title: "Source Conflict & Discrepancy Register",
    description:
      "Transparent side-by-side register of competing official and historical assertions across dates, variants, specifications, and combat claims without averaging.",
  },
  evidenceCoverage: {
    path: "/evidence/coverage",
    title: "Evidence Completeness Rubric & Telemetry",
    description:
      "Multi-dimensional audit of verified primary-source share, tier mix, missing fields, and hard-stop gaps per SAM system under Rubric 2026.11.v1.",
  },
  researchGaps: {
    path: "/research-gaps",
    title: "Research Gap Matrices & Undisclosed Records",
    description:
      "Interactive country-by-decade and category-by-decade research gap heatmaps ensuring undisclosed official records remain marked Not publicly verified.",
  },
  media: {
    path: "/media",
    title: "Rights-Cleared Documentary Media Archive",
    description:
      "Browse audited photographs and click-to-load launch recordings with attribution, publication vs event dates, and strict claim-link scope boundaries.",
  },
  sources: {
    path: "/sources",
    title: "Audited Primary & Secondary Source Library",
    description:
      "Filter all verified Press Information Bureau releases, parliamentary disclosures, CAG audit findings, and technical monographs backing atlas claims.",
  },
  glossary: {
    path: "/glossary",
    title: "Bilingual English & Hindi Technical Glossary",
    description:
      "Human-reviewed English and Hindi (Devanagari & transliterated) air-defence terminology lexicon with unreviewed machine drafts withheld.",
  },
  museum: {
    path: "/museum",
    title: "Curated Exhibition Mode & Classroom Exercises",
    description:
      "Kiosk-safe guided museum walkthroughs paired with interactive source-interpretation and conflict-verification classroom exercises.",
  },
  museumTrails: {
    path: "/museum/trails",
    title: "Curated Guided Exhibition Trails",
    description:
      "Self-paced exhibition journeys across Cold War legacy shields, indigenous IGMDP milestones, and Indian Navy air-defence modernisation.",
  },
  datasets: {
    path: "/datasets",
    title: "Open Research Datasets & Frozen SHA-256 Releases",
    description:
      "Download versioned JSON, CSV, and JSONL open-data snapshots with frozen SHA-256 verification manifests and explicit licensing metadata.",
  },
  researchLab: {
    path: "/research-lab",
    title: "Offline ML Research Lab, Link Audit & Changelog",
    description:
      "Reproducible silhouette classification metrics, timeline anomaly checks, link-health audit status, release diffs, and PII-free correction counts.",
  },
  contribute: {
    path: "/contribute",
    title: "Contribute Archival Leads & Oral History",
    description:
      "Consent-gated quarantine intake for documented archival bibliographic pointers, museum photo offers, and veteran historical recollections.",
  },
  assistant: {
    path: "/assistant",
    title: "Fail-Closed Citation Research Assistant",
    description:
      "Ask factual historical questions grounded exclusively in verified claims and primary sources, refusing speculation or operational queries.",
  },
  methodology: {
    path: "/methodology",
    title: "Research Methodology, Rubric & Privacy Policy",
    description:
      "Evidence tier rules, non-fabrication standards, variant isolation, third-party media policies, and operational security boundaries.",
  },
  editorial: {
    path: "/editorial",
    title: "Editorial Governance & Quarantine Console",
    description: "Authenticated RBAC moderation workspace for human review and quarantine promotion.",
    indexable: false,
    followLinks: false,
  },
} as const satisfies Record<string, RouteDescriptor>;
