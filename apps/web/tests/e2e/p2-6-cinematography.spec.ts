import { expect, test } from "@playwright/test";
import { openPhoneFolds } from "./helpers/phone-folds";

/**
 * P2-6: the director keeps to 35-600 mm lenses, the camera shakes when the sound of ignition
 * reaches it (distance over the speed of sound, within 50 ms or one frame), and no label is drawn
 * over the missile or its plume in any frame (bounding boxes checked by the scene's audit hook).
 */
type Audit = {
  frames: number;
  labelFrames: number;
  overlapFrames: number;
  overlaps: Array<{ t: number; label: string }>;
  shakes: Array<{ kind: string; t: number; arrival: number; emission: number; distM: number; step: number }>;
  lensMm: number[];
  blurFrames?: number;
  blurMaxPx?: number;
};

async function launchAudited(page: import("@playwright/test").Page, slug: string) {
  await page.addInitScript(() => {
    (window as unknown as { __simAudit: Audit }).__simAudit = { frames: 0, labelFrames: 0, overlapFrames: 0, overlaps: [], shakes: [], lensMm: [] };
  });
  await page.goto(`/systems/${slug}`);
  await openPhoneFolds(page);
  const sim = page.locator('section[aria-labelledby="launch-simulation"]');
  await sim.getByRole("button", { name: "Open 3D launch stage" }).click();
  const canvas = sim.locator("canvas[data-engine]").first();
  await expect(canvas).toBeVisible({ timeout: 20_000 });
  await canvas.scrollIntoViewIfNeeded();
  await sim.getByRole("button", { name: "Launch", exact: true }).click();
  return sim;
}

const audit = (page: import("@playwright/test").Page) => page.evaluate(() => (window as unknown as { __simAudit: Audit }).__simAudit);

test.describe("P2-6: cinematography", () => {
  for (const slug of ["akash", "barak-8", "vshorads"]) {
    test(`${slug}: shake on the sound's arrival, real lenses, labels clear of the action`, async ({ page }) => {
      test.setTimeout(200_000);
      const sim = await launchAudited(page, slug);
      // Run until the ignition shake has been felt and the flight is well under way.
      await expect.poll(async () => (await audit(page)).shakes.length, { timeout: 60_000 }).toBeGreaterThan(0);
      await expect(sim.getByText(/^T\+([4-9]|\d{2,})\./).first()).toBeVisible({ timeout: 60_000 });
      // Slow (software) renderers draw few frames: wait for enough of them to be checked.
      await expect.poll(async () => (await audit(page)).frames, { timeout: 60_000 }).toBeGreaterThan(30);
      // A label may stay hidden while the close opening shot leaves it no clear space; it must
      // appear once the camera follows the flight.
      await expect.poll(async () => (await audit(page)).labelFrames, { timeout: 90_000 }).toBeGreaterThan(0);
      const a = await audit(page);

      expect(a.labelFrames).toBeGreaterThan(0);
      expect(a.overlaps).toEqual([]);
      expect(a.overlapFrames).toBe(0);

      const ign = a.shakes.find((s) => s.kind === "ignition")!;
      expect(ign).toBeDefined();
      // Arrival = emission + distance / speed of sound (the speed lies between 295 and 345 m/s).
      const c = ign.distM / (ign.arrival - ign.emission);
      if (ign.distM > 1) expect(c).toBeGreaterThan(295);
      if (ign.distM > 1) expect(c).toBeLessThan(345);
      // The shake begins on the first frame at or after the arrival: within 50 ms, or one frame
      // when frames are further apart than that.
      expect(ign.t - ign.arrival).toBeGreaterThanOrEqual(-1e-9);
      expect(ign.t - ign.arrival).toBeLessThanOrEqual(Math.max(0.05, ign.step) + 1e-6);

      expect(a.lensMm.length).toBeGreaterThan(0);
      for (const mm of a.lensMm) {
        expect(mm).toBeGreaterThanOrEqual(35 - 0.5);
        expect(mm).toBeLessThanOrEqual(600 + 0.5);
      }
      // The lens readout updates on every viewport; on a phone (below the sm breakpoint) it is one
      // of the secondary readouts kept off the stage (P2-14).
      const lensReadout = sim.locator("[data-sim-hud]").getByText(/^\d+ mm$/).first();
      await expect(lensReadout).toHaveText(/^\d+ mm$/);
      if ((page.viewportSize()?.width ?? 1024) >= 640) await expect(lensReadout).toBeVisible();
      else await expect(lensReadout).toBeHidden();
      // Motion blur on the missile from the fixed opening camera (not drawn by a software renderer).
      if ((await sim.locator("[data-software-gl]").count()) === 0) {
        expect(a.blurFrames ?? 0).toBeGreaterThan(0);
        expect(a.blurMaxPx ?? 0).toBeLessThanOrEqual(120.5);
      }
    });
  }
});
