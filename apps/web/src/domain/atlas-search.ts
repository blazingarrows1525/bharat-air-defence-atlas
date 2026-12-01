/**
 * Slice F9: one search across the atlas (systems, missile types, claims, sources, media, timeline
 * events, glossary terms). Pure and deterministic: the service builds the documents, this module
 * ranks them. Every query word must appear in a result (AND), matched at the start of a word, so
 * "aka" finds Akash but "kas" does not; hyphenated designations match with or without the hyphen
 * ("s400" finds S-400).
 */

export type SearchKind = "system" | "missile" | "claim" | "source" | "media" | "timeline" | "glossary";

export const SEARCH_KIND_LABELS: Record<SearchKind, string> = {
  system: "Systems",
  missile: "Missile types",
  claim: "Claims",
  source: "Sources",
  media: "Photos and video",
  timeline: "Timeline events",
  glossary: "Glossary",
};

/** Display order of result groups. */
export const SEARCH_KIND_ORDER: SearchKind[] = ["system", "missile", "glossary", "media", "timeline", "claim", "source"];

export interface SearchDoc {
  kind: SearchKind;
  id: string;
  title: string;
  /** Short context line, for example the system a claim belongs to. */
  context: string;
  /** Searchable body text (also used for the snippet). */
  body: string;
  href: string;
  date?: string | null;
}

export interface SearchHit extends SearchDoc {
  score: number;
  snippet: string;
}

export interface SearchGroup {
  kind: SearchKind;
  label: string;
  total: number;
  hits: SearchHit[];
}

export interface SearchResult {
  query: string;
  terms: string[];
  total: number;
  groups: SearchGroup[];
}

const KIND_WEIGHT: Record<SearchKind, number> = {
  system: 3,
  missile: 2.5,
  glossary: 2,
  media: 1.4,
  timeline: 1.2,
  claim: 1,
  source: 1,
};

/** Lower-cases, strips accents and turns punctuation into spaces. Devanagari is kept. */
export function normaliseText(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9ऀ-ॿ]+/g, " ")
    .trim();
}

/** Query words: at most 8, single letters dropped unless the query is one character long. */
export function searchTerms(query: string): string[] {
  const words = normaliseText(query).split(" ").filter(Boolean);
  const kept = words.length > 1 ? words.filter((w) => w.length > 1 || /\d/.test(w)) : words;
  return [...new Set(kept)].slice(0, 8);
}

interface Prepared {
  words: string[];
  compact: string;
}

function prepare(text: string): Prepared {
  const norm = normaliseText(text);
  return { words: norm.split(" ").filter(Boolean), compact: norm.replace(/ /g, "") };
}

/** 2 = a word starts with the term, 1 = found inside a joined designation (s400 in "s 400"), 0 = absent. */
function matchStrength(p: Prepared, term: string): number {
  if (p.words.some((w) => w.startsWith(term))) return 2;
  if (term.length >= 3 && /\d/.test(term) && p.compact.includes(term)) return 1;
  return 0;
}

function snippetFor(body: string, terms: string[], width = 180): string {
  const text = body.replace(/\s+/g, " ").trim();
  if (text.length <= width) return text;
  const lower = text.toLowerCase();
  let at = -1;
  for (const t of terms) {
    const i = lower.indexOf(t);
    if (i >= 0 && (at < 0 || i < at)) at = i;
  }
  if (at < 0) return `${text.slice(0, width).trimEnd()}…`;
  const start = Math.max(0, at - Math.floor(width / 3));
  const end = Math.min(text.length, start + width);
  return `${start > 0 ? "…" : ""}${text.slice(start, end).trim()}${end < text.length ? "…" : ""}`;
}

/**
 * Ranks documents for a query. Title matches outweigh body matches; systems and missile types
 * outrank passing mentions. Each group keeps its total and at most `perKind` hits.
 */
export function searchDocs(
  docs: readonly SearchDoc[],
  query: string,
  options: { perKind?: number; kind?: SearchKind | null } = {},
): SearchResult {
  const terms = searchTerms(query);
  const perKind = options.perKind ?? 8;
  if (terms.length === 0) return { query, terms, total: 0, groups: [] };

  const hits: SearchHit[] = [];
  for (const doc of docs) {
    if (options.kind && doc.kind !== options.kind) continue;
    const title = prepare(doc.title);
    const all = prepare(`${doc.title} ${doc.context} ${doc.body}`);
    let score = 0;
    let matchedAll = true;
    for (const term of terms) {
      const inAll = matchStrength(all, term);
      if (inAll === 0) {
        matchedAll = false;
        break;
      }
      const inTitle = matchStrength(title, term);
      score += inTitle === 2 ? 6 : inTitle === 1 ? 4 : inAll === 2 ? 2 : 1;
    }
    if (!matchedAll) continue;
    if (normaliseText(doc.title) === terms.join(" ")) score += 10;
    hits.push({ ...doc, score: score * KIND_WEIGHT[doc.kind], snippet: snippetFor(doc.body, terms) });
  }

  hits.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title) || a.id.localeCompare(b.id));
  const groups: SearchGroup[] = [];
  for (const kind of SEARCH_KIND_ORDER) {
    const ofKind = hits.filter((h) => h.kind === kind);
    if (ofKind.length === 0) continue;
    groups.push({ kind, label: SEARCH_KIND_LABELS[kind], total: ofKind.length, hits: ofKind.slice(0, perKind) });
  }
  return { query, terms, total: hits.length, groups };
}

/** Splits text into plain and matched parts for highlighting (word-start matches only). */
export function highlightParts(text: string, terms: readonly string[]): Array<{ text: string; match: boolean }> {
  if (terms.length === 0) return [{ text, match: false }];
  const escaped = [...terms].sort((a, b) => b.length - a.length).map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const re = new RegExp(`(?<![\\p{L}\\p{N}])(${escaped.join("|")})`, "giu");
  const parts: Array<{ text: string; match: boolean }> = [];
  let last = 0;
  for (const m of text.matchAll(re)) {
    const i = m.index ?? 0;
    if (i > last) parts.push({ text: text.slice(last, i), match: false });
    parts.push({ text: m[0], match: true });
    last = i + m[0].length;
  }
  if (last < text.length) parts.push({ text: text.slice(last), match: false });
  return parts;
}

/** "program_initiation_igm_dp" → "Program initiation igm dp". */
export function humanisePredicate(predicate: string): string {
  const words = predicate.replace(/_/g, " ").trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}
