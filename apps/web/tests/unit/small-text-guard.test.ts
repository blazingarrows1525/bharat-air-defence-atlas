import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Next phase after F14: visible UI text is at least 12 px. Arbitrary Tailwind sizes below that
 * (`text-[9px]`, `text-[10px]`, `text-[11px]`, `text-[11.5px]` …) are not allowed in components.
 * The logo lock-up is the one documented exception: its letter-spaced subtitle is part of the mark.
 */
const EXCEPTIONS = new Set(["components/BrandMark.tsx"]);
const SMALL = /text-\[(?:[0-9]|1[01])(?:\.\d+)?px\]/g;

const srcDir = path.resolve(__dirname, "../../src");
function walk(dir: string, acc: string[] = []): string[] {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, acc);
    else if (p.endsWith(".tsx")) acc.push(p);
  }
  return acc;
}

describe("small-text guard", () => {
  it("no component sets visible text below 12 px", () => {
    const offenders: string[] = [];
    for (const file of walk(srcDir)) {
      const rel = path.relative(srcDir, file).replace(/\\/g, "/");
      if (EXCEPTIONS.has(rel)) continue;
      const hits = fs.readFileSync(file, "utf8").match(SMALL);
      if (hits) offenders.push(`${rel}: ${[...new Set(hits)].join(", ")}`);
    }
    expect(offenders).toEqual([]);
  });
});
