import fs from "node:fs";
import path from "node:path";
import type { CandidateRegisterEntry } from "../../domain/types";

/**
 * Parses candidate discovery entries from docs/SYSTEM_CANDIDATES.md so the
 * catalogue truthfully discloses unverified candidates without seeding fake specs.
 */
export function loadCandidateRegisterEntries(repoRoot: string): CandidateRegisterEntry[] {
  const mdPath = path.join(repoRoot, "docs", "SYSTEM_CANDIDATES.md");
  if (!fs.existsSync(mdPath)) return [];

  const lines = fs.readFileSync(mdPath, "utf8").split(/\r?\n/);
  const entries: CandidateRegisterEntry[] = [];

  for (const line of lines) {
    if (!line.startsWith("| `")) continue;
    const cols = line
      .split("|")
      .slice(1, -1)
      .map((c) => c.trim().replace(/`/g, "").replace(/\*\*/g, ""));
    if (cols.length < 7) continue;
    const [candidateId, name, taxonomy, services, hypothesis, initialLead, status] = cols;
    if (!candidateId || candidateId === "Candidate ID") continue;
    entries.push({
      candidateId,
      name: name ?? "",
      taxonomy: taxonomy ?? "",
      services: services ?? "",
      hypothesis: hypothesis ?? "",
      initialLead: initialLead ?? "",
      status: status ?? "unverified_candidate",
    });
  }

  return entries;
}
