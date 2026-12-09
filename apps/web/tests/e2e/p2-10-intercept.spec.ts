import { expect, test } from "@playwright/test";
import { openPhoneFolds } from "./helpers/phone-folds";

/**
 * P2-10: the illustrative intercept. Switching it on adds a labelled note that cites the archive's
 * own test claims, ends the flight at the meeting point (the timeline shortens) and the HUD names
 * the burst as illustrative. Switching it off restores the plain fly-out.
 */
async function openStage(page: import("@playwright/test").Page, slug: string) {
  await page.goto(`/systems/${slug}`);
  await openPhoneFolds(page);
  const sim = page.locator('section[aria-labelledby="launch-simulation"]');
  await sim.getByRole("button", { name: "Open 3D launch stage" }).click();
  await expect(sim.locator("canvas[data-engine]").first()).toBeVisible({ timeout: 20_000 });
  return sim;
}

test.describe("P2-10: illustrative intercept", () => {
  test("labels the intercept, cites test claims and ends at the meeting point", async ({ page }) => {
    // CI draws the desktop stage with software WebGL, so give this longer flow room to run.
    test.setTimeout(90_000);
    const sim = await openStage(page, "akash");
    const slider = sim.getByRole("slider").first();
    const plainMax = Number(await slider.getAttribute("max"));
    const toggle = sim.getByRole("button", { name: "Intercept a target" });
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-pressed", "true");

    const note = sim.locator("[data-intercept-note]");
    await expect(note).toContainText("No seeker, guidance law, fuze, warhead, kill probability or engagement envelope is modelled", { timeout: 20_000 });
    await expect(note).toContainText("clm_akash_018");

    const max = Number(await slider.getAttribute("max"));
    expect(max).toBeLessThan(plainMax);
    await slider.fill(String(max - 40), { timeout: 30_000 });
    await expect(sim.getByText("Intercept (illustrative)", { exact: true }).first()).toBeVisible({ timeout: 10_000 });

    await toggle.click();
    await expect(note).toHaveCount(0);
    expect(Number(await slider.getAttribute("max"))).toBe(plainMax);
  });

  test("says when the archive holds no test against an aerial target", async ({ page }) => {
    const sim = await openStage(page, "s400-triumf");
    await sim.getByRole("button", { name: "Intercept a target" }).click();
    await expect(sim.locator("[data-intercept-note]")).toContainText("The archive holds no record of a test of this system against an aerial target.");
  });
});
