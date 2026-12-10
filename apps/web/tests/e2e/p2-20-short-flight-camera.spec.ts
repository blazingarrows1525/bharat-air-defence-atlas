import { expect, test } from "@playwright/test";
import { openPhoneFolds } from "./helpers/phone-folds";

// P2-20 (audit P2-14): a short flight stays on the chase camera until the closing side view, and
// never cuts to the wide trail shot (its thin trail was invisible there; the frame showed open sea).

type Shot = { t: number; mode: string };

async function shotsFor(page: import("@playwright/test").Page, slug: string, until: (s: Shot[]) => boolean) {
  await page.addInitScript(() => {
    (window as unknown as { __simAudit: object }).__simAudit = { frames: 0, labelFrames: 0, overlapFrames: 0, overlaps: [], shakes: [], lensMm: [] };
  });
  await page.goto(`/systems/${slug}`);
  await openPhoneFolds(page);
  const sim = page.locator('section[aria-labelledby="launch-simulation"]');
  await sim.getByRole("button", { name: "Open 3D launch stage" }).click();
  const canvas = sim.locator("canvas[data-engine]").first();
  await expect(canvas).toBeVisible({ timeout: 20_000 });
  await canvas.scrollIntoViewIfNeeded();
  await sim.getByRole("group", { name: "Playback speed" }).getByRole("button", { name: "4×" }).click();
  await sim.getByRole("button", { name: "Launch", exact: true }).click();
  const read = () => page.evaluate(() => (window as unknown as { __simAudit: { shots?: Shot[] } }).__simAudit.shots ?? []);
  await expect.poll(async () => until(await read()), { timeout: 120_000 }).toBe(true);
  return read();
}

test.describe("P2-20: short flights stay on the missile", () => {
  test("VSHORADS: launcher, chase, then the side view, with no wide trail shot", async ({ page }) => {
    test.setTimeout(180_000);
    const shots = await shotsFor(page, "vshorads", (s) => s.some((x) => x.mode === "side"));
    const modes = shots.map((s) => s.mode);
    expect(modes).toEqual(["launcher", "chase", "side"]);
  });

  test("Akash (a long flight) still cuts to the wide trail shot", async ({ page }) => {
    test.setTimeout(180_000);
    const shots = await shotsFor(page, "akash", (s) => s.some((x) => x.mode === "trail_wide"));
    expect(shots.map((s) => s.mode).slice(0, 4)).toEqual(["launcher", "chase", "tracking", "trail_wide"]);
  });
});
