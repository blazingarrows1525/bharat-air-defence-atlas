import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Prevents new arbitrary colour literals in UI components. Colours must come from the semantic
 * tokens in globals.css. Illustration/stage artwork listed below is a documented exception: those
 * files draw SVG/canvas exhibits that always render inside a `data-theme="stage"` panel.
 */
const ILLUSTRATION_EXCEPTIONS = new Set([
  "components/LineageExplorerClient.tsx",
  "components/ResearchLabClient.tsx",
  "components/SafeAtlasMap.tsx",
  "components/System2DSchematic.tsx",
  "components/System3DScene.tsx",
  "components/TechnologyExplainerClient.tsx",
  "components/BrandMark.tsx",
  "components/LaunchSimulatorScene.tsx",
  "components/airframe-model.tsx",
  // P2-3 / P2-10: launch platforms and the target drone are 3D stage artwork (scene materials).
  "components/launch-platform-models.tsx",
  "components/AirframeProfile.tsx",
  // P3: the home page's exhibit hero is a 3D stage (lights, plinth, scan ring, floor).
  "components/landing/ExhibitHeroScene.tsx",
  // P3: live crew, viewing stand, camouflage net and tracking camera around a launch (3D stage).
  "components/launch-crew.tsx",
  // P3: the scroll-driven launch story's world and the flight-force arrows (3D stage artwork).
  "components/landing/LaunchStoryScene.tsx",
  "components/flight-forces.tsx",
  "app/opengraph-image.tsx",
  "app/apple-icon.tsx",
]);

const srcDir = path.resolve(__dirname, "../../src");
function walk(dir: string, acc: string[] = []): string[] {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, acc);
    else if (p.endsWith(".tsx")) acc.push(p);
  }
  return acc;
}
const files = walk(srcDir).map((f) => ({ rel: path.relative(srcDir, f).replace(/\\/g, "/"), text: fs.readFileSync(f, "utf8") }));

describe("colour literal guard", () => {
  it("uses no arbitrary hex colour utilities (bg-[#..], text-[#..], border-[#..]) anywhere", () => {
    const offenders = files
      .filter((f) => /\b[a-z-]+-\[#[0-9a-fA-F]{3,8}\]/.test(f.text))
      .map((f) => f.rel);
    expect(offenders).toEqual([]);
  });

  it("keeps raw hex literals confined to documented illustration files", () => {
    const offenders = files
      .filter((f) => !ILLUSTRATION_EXCEPTIONS.has(f.rel) && /#[0-9a-fA-F]{6}\b/.test(f.text))
      .map((f) => f.rel);
    expect(offenders).toEqual([]);
  });
});
