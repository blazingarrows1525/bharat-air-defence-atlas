import { expect, test } from "@playwright/test";

/**
 * Slice S10: /media settles quickly. The archive renders a first set of clips and stills, every
 * image is lazy with a responsive srcset, and nothing below the fold loads eagerly. Thresholds
 * are generous for CI machines; the measured local values are in docs/qa/S10_MEDIA_SPEED_REPORT.md.
 */
test.describe("S10: media archive speed", () => {
  test("/media reaches network idle within 6 s", async ({ page }) => {
    const t0 = Date.now();
    await page.goto("/media", { waitUntil: "networkidle" });
    expect(Date.now() - t0).toBeLessThan(6_000);
  });

  test("no image on /media loads eagerly and Commons images offer a srcset", async ({ page }) => {
    await page.goto("/media");
    const imgs = await page.$$eval("main img", (els) =>
      els.map((e) => ({
        loading: e.getAttribute("loading"),
        commons: (e as HTMLImageElement).src.includes("upload.wikimedia.org"),
        srcset: Boolean(e.getAttribute("srcset")),
      })),
    );
    expect(imgs.length).toBeGreaterThan(0);
    expect(imgs.length).toBeLessThanOrEqual(16);
    expect(imgs.filter((i) => i.loading !== "lazy")).toEqual([]);
    expect(imgs.filter((i) => i.commons && !i.srcset)).toEqual([]);
  });
});
