import { expect, test } from "@playwright/test";
import { openPhoneFolds } from "./helpers/phone-folds";

/**
 * P2-4: the default scenery follows the archive's record of where a system was fired, cites the
 * claims and says the scene is generic; with no record it says so; ships keep their own setting.
 */
async function openStage(page: import("@playwright/test").Page, slug: string) {
  await page.goto(`/systems/${slug}`);
  await openPhoneFolds(page);
  const sim = page.locator('section[aria-labelledby="launch-simulation"]');
  await sim.getByRole("button", { name: "Open 3D launch stage" }).click();
  await expect(sim.locator("canvas[data-engine]").first()).toBeVisible({ timeout: 20_000 });
  return sim;
}

test.describe("P2-4: launch sites", () => {
  test("Akash defaults to the highland scenery and cites the claim", async ({ page }) => {
    const sim = await openStage(page, "akash");
    const note = sim.locator("[data-biome-basis]");
    await expect(note).toContainText("clm_akash_018");
    await expect(note).toContainText("the scene is generic, not that place");
    await expect(sim.getByRole("button", { name: "Highland" })).toHaveAttribute("aria-pressed", "true");
    await expect(sim.getByText(/crew are generic site furniture/)).toBeVisible();
  });

  test("a system with no firing record says so", async ({ page }) => {
    const sim = await openStage(page, "s400-triumf");
    await expect(sim.locator("[data-biome-basis]")).toContainText("no record in the archive of where it was fired");
  });

  test("a ship launch keeps its sea setting without a biome note", async ({ page }) => {
    const sim = await openStage(page, "vlsrsam");
    await expect(sim.locator("[data-biome-basis]")).toHaveCount(0);
  });
});
