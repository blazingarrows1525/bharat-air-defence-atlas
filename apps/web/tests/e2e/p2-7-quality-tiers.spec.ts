import { expect, test } from "@playwright/test";
import { openPhoneFolds } from "./helpers/phone-folds";

/**
 * P2-7: desktops are offered an Ultra tier, phones are not; when the frame rate falls the stage
 * steps down one tier at a time and says so.
 */
async function openStage(page: import("@playwright/test").Page) {
  await page.goto("/systems/akash");
  await openPhoneFolds(page);
  const sim = page.locator('section[aria-labelledby="launch-simulation"]');
  await sim.getByRole("button", { name: "Open 3D launch stage" }).click();
  await expect(sim.locator("canvas[data-engine]").first()).toBeVisible({ timeout: 20_000 });
  return sim;
}

test.describe("P2-7: quality tiers", () => {
  test("Ultra on desktop only, and the step-down goes one tier at a time", async ({ page }, info) => {
    const sim = await openStage(page);
    const group = sim.getByRole("group", { name: "Graphics quality" });
    if (info.project.name.includes("mobile")) {
      await expect(group.getByRole("button", { name: "Ultra", exact: true })).toHaveCount(0);
      return;
    }
    await group.getByRole("button", { name: "Ultra", exact: true }).click();
    await expect(group.getByRole("button", { name: "Ultra", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(sim.locator("canvas[data-engine]").first()).toBeVisible();

    await page.evaluate(() => window.dispatchEvent(new Event("atlas:sim-performance-decline")));
    await expect(group.getByRole("button", { name: "Cinematic", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(sim.getByText("Switched to Cinematic to keep the frame rate up")).toBeVisible();

    await page.evaluate(() => window.dispatchEvent(new Event("atlas:sim-performance-decline")));
    await expect(group.getByRole("button", { name: "Standard", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(sim.getByText("Switched to Standard to keep the frame rate up")).toBeVisible();

    // Already at the bottom: nothing changes.
    await page.evaluate(() => window.dispatchEvent(new Event("atlas:sim-performance-decline")));
    await expect(group.getByRole("button", { name: "Standard", exact: true })).toHaveAttribute("aria-pressed", "true");
  });
});
