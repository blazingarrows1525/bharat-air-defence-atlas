import { expect, test } from "@playwright/test";
import { openPhoneFolds } from "./helpers/phone-folds";

/**
 * P2-2: each launch method shows its own sequence. Before the flight clock starts the HUD counts
 * down (T−) and names the pre-launch step; with reduced motion there is no pre-launch phase.
 */
async function launch(page: import("@playwright/test").Page, slug: string) {
  await page.goto(`/systems/${slug}`);
  await openPhoneFolds(page);
  const sim = page.locator('section[aria-labelledby="launch-simulation"]');
  await sim.getByRole("button", { name: "Open 3D launch stage" }).click();
  await expect(sim.locator("canvas[data-engine]").first()).toBeVisible({ timeout: 20_000 });
  await sim.getByRole("button", { name: "Launch", exact: true }).click();
  return sim;
}

test.describe("P2-2: launch choreography", () => {
  for (const [slug, label] of [
    ["barak-8", "Opening cell hatch"],
    ["m1-volna", "Training launcher"],
    ["s400-triumf", "Raising canisters"],
  ] as const) {
    test(`${slug} shows "${label}" with a T− countdown, then flies`, async ({ page }) => {
      const sim = await launch(page, slug);
      await expect(sim.getByText(label, { exact: true }).first()).toBeVisible();
      await expect(sim.getByText(/^T−\d/).first()).toBeVisible();
      await expect(sim.getByText(/^T\+\d/).first()).toBeVisible({ timeout: 10_000 });
    });
  }

  test("a rail launch has no pre-launch phase", async ({ page }) => {
    const sim = await launch(page, "akash");
    await expect(sim.getByText(/^T\+\d/).first()).toBeVisible();
    await expect(sim.getByText(/^T−\d/)).toHaveCount(0);
  });

  test("reduced motion skips the pre-launch phase", async ({ browser }, info) => {
    const ctx = await browser.newContext({ ...info.project.use, reducedMotion: "reduce" });
    const page = await ctx.newPage();
    const sim = await launch(page, "barak-8");
    await expect(sim.getByText(/^T\+\d/).first()).toBeVisible();
    await expect(sim.getByText("Opening cell hatch", { exact: true })).toHaveCount(0);
    await ctx.close();
  });
});
