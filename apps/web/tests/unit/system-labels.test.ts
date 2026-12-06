import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { formatProgrammeStatus, formatTaxonomyLabel } from "../../src/domain/system-labels";

const systems = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, "../../../../data/seed/systems.json"), "utf8")
).systems as Array<{ taxonomy_category: string; programme_status: string }>;

describe("reader-facing system labels", () => {
  it("has a written label for every taxonomy and status code in the seed", () => {
    for (const s of systems) {
      expect(formatTaxonomyLabel(s.taxonomy_category), s.taxonomy_category).not.toContain("_");
      expect(formatTaxonomyLabel(s.taxonomy_category)).not.toBe(s.taxonomy_category.replace(/_/g, " "));
      expect(formatProgrammeStatus(s.programme_status)).not.toBe(s.programme_status.replace(/_/g, " "));
    }
  });

  it("falls back to the code without underscores for an unknown value", () => {
    expect(formatTaxonomyLabel("new_class")).toBe("new class");
    expect(formatProgrammeStatus("new_status")).toBe("new status");
  });
});
