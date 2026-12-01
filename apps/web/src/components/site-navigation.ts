/**
 * Single source of truth for site navigation (header menus, mobile drawer, footer sitemap and
 * the navigation e2e test). Every public page route must appear exactly once here.
 */
export interface NavItem {
  href: string;
  label: string;
  description: string;
}

export interface NavGroup {
  id: string;
  label: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    id: "explore",
    label: "Explore",
    items: [
      { href: "/search", label: "Search", description: "Every system, claim, source, photo and term" },
      { href: "/catalogue", label: "Catalogue", description: "Verified India systems and global comparators" },
      { href: "/media", label: "Documentary Archive", description: "Rights-annotated photographs and official clips" },
      { href: "/compare", label: "Compare Systems", description: "Side-by-side variant envelopes" },
      { href: "/countries", label: "Countries", description: "Coverage universe and safe map" },
      { href: "/museum", label: "Museum", description: "Guided trails and classroom exercises" },
    ],
  },
  {
    id: "history",
    label: "History",
    items: [
      { href: "/timeline", label: "Chronology", description: "Dated, evidence-graded events" },
      { href: "/operational-history", label: "Operational History", description: "Source-linked chapters" },
      { href: "/lineage", label: "Lineage", description: "Families, derivations and successors" },
      { href: "/procurement", label: "Procurement", description: "Development to service swimlanes" },
      { href: "/industry", label: "Industry", description: "Organisations and relationships" },
      { href: "/technology", label: "Technology", description: "Conceptual guidance, sensors and C2" },
    ],
  },
  {
    id: "evidence",
    label: "Evidence & Data",
    items: [
      { href: "/sources", label: "Source Library", description: "Every cited primary and secondary record" },
      { href: "/conflicts", label: "Source Conflicts", description: "Disagreements preserved, not averaged" },
      { href: "/evidence/coverage", label: "Evidence Coverage", description: "Completeness rubric per system" },
      { href: "/research-gaps", label: "Research Gaps", description: "What is not yet publicly known" },
      { href: "/glossary", label: "Glossary (EN/HI)", description: "Reviewed bilingual terminology" },
      { href: "/datasets", label: "Datasets", description: "Versioned, checksummed releases" },
    ],
  },
  {
    id: "tools",
    label: "Research Tools",
    items: [
      { href: "/assistant", label: "Research Assistant", description: "Answers only from approved sources" },
      { href: "/research-lab", label: "ML Research Lab", description: "Model card and reproducible results" },
      { href: "/contribute", label: "Contribute a Lead", description: "Consent-gated archive submissions" },
      { href: "/editorial", label: "Editorial (RBAC)", description: "Reviewer workspace" },
      { href: "/methodology", label: "Methodology", description: "Evidence protocol and safety boundary" },
    ],
  },
];

export function isActiveHref(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}
