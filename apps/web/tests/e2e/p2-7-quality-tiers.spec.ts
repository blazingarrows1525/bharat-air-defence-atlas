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
  test("Ultra only where the device qualifies, and the step-down goes one tier at a time", async ({ page }, info) => {
    const sim = await openStage(page);
    const group = sim.getByRole("group", { name: "Graphics quality" });
    // The same rule the page uses: a fine pointer, more than four cores, a window 1024 px or wider.
    const qualifies = await page.evaluate(() => !window.matchMedia("(pointer: coarse)").matches && (navigator.hardwareConcurrency ?? 8) > 4 && window.innerWidth >= 1024);
    const ultra = group.getByRole("button", { name: "Ultra", exact: true });
    if (info.project.name.includes("mobile")) expect(qualifies).toBe(false);
    if (!qualifies) {
      // Phones and low-core machines (such as CI runners) are not offered Ultra.
      await expect(ultra).toHaveCount(0);
      await group.getByRole("button", { name: "Cinematic", exact: true }).click();
    } else {
      await ultra.click();
      await expect(ultra).toHaveAttribute("aria-pressed", "true");
      await page.evaluate(() => window.dispatchEvent(new Event("atlas:sim-performance-decline")));
      await expect(group.getByRole("button", { name: "Cinematic", exact: true })).toHaveAttribute("aria-pressed", "true");
      await expect(sim.getByText("Switched to Cinematic to keep the frame rate up")).toBeVisible();
    }
    await expect(sim.locator("canvas[data-engine]").first()).toBeVisible();

    await page.evaluate(() => window.dispatchEvent(new Event("atlas:sim-performance-decline")));
    await expect(group.getByRole("button", { name: "Standard", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(sim.getByText("Switched to Standard to keep the frame rate up")).toBeVisible();

    // Already at the bottom: nothing changes.
    await page.evaluate(() => window.dispatchEvent(new Event("atlas:sim-performance-decline")));
    await expect(group.getByRole("button", { name: "Standard", exact: true })).toHaveAttribute("aria-pressed", "true");
  });
});
