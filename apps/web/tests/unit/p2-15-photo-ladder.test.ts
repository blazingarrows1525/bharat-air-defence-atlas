import { describe, expect, it } from "vitest";
import { groundUrls, photoLoadLadder, skyUrl } from "@/domain/photo-environment";

describe("P2-15: photographs load smallest first", () => {
  it("fetches the 2K set before the 4K set", () => {
    expect(photoLoadLadder("4k")).toEqual(["2k", "4k"]);
    expect(photoLoadLadder("2k")).toEqual(["2k"]);
  });

  it("every step of the ladder names files that ship with the site", async () => {
    const { existsSync } = await import("node:fs");
    const { join } = await import("node:path");
    for (const res of photoLoadLadder("4k")) {
      for (const tod of ["dawn", "day", "dusk", "night"] as const) {
        expect(existsSync(join(process.cwd(), "public", skyUrl(tod, res)))).toBe(true);
      }
      for (const biome of ["proving_ground", "coastal_range", "scrubland", "highland"] as const) {
        for (const u of Object.values(groundUrls(biome, res))) expect(existsSync(join(process.cwd(), "public", u))).toBe(true);
      }
    }
  });
});
