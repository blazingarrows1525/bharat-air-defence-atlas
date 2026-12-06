import { expect, test } from "@playwright/test";
import { openPhoneFolds } from "./helpers/phone-folds";

/**
 * Slice S1: a service finish appears only where a cited photograph shows the system in that
 * service, only on the matching kind of platform, and the scenery note names the photograph.
 */
const sim = (page: import("@playwright/test").Page) => page.locator('section[aria-labelledby="launch-simulation"]');

test.describe("Slice S1: service finishes from cited photographs", () => {
  test("Akash defaults to the Army finish read from the 2017 parade photograph", async ({ page }) => {
    await page.goto("/systems/akash");
    await openPhoneFolds(page);
    const group = sim(page).getByRole("group", { name: "Service finish" });
    await expect(group.getByRole("button", { name: "Indian Army" })).toHaveAttribute("aria-pressed", "true");
    await expect(group.getByRole("button", { name: "Neutral museum finish" })).toHaveAttribute("aria-pressed", "false");
    const note = sim(page).getByText(/Indian Army finish: disruptive field green, earth brown and near-black, read from/);
    await expect(note).toBeVisible();
    await expect(note.getByRole("link", { name: /Akash Army Launcher on the Republic Day Parade/ })).toHaveAttribute("href", /commons\.wikimedia\.org|wikimedia/);
    await expect(note).toContainText("Pattern shapes are representative");
  });

  test("a ship launch never takes the land-based Army finish", async ({ page }) => {
    await page.goto("/systems/sea-cat");
    await openPhoneFolds(page);
    await expect(sim(page).getByRole("group", { name: "Service finish" })).toHaveCount(0);
  });

  test("a system with no cited service photograph says so", async ({ page }) => {
    await page.goto("/systems/s400-triumf");
    await openPhoneFolds(page);
    await expect(sim(page).getByRole("group", { name: "Service finish" })).toHaveCount(0);
    await expect(sim(page).getByText(/no cited photograph of this system in a service scheme/)).toBeVisible();
  });
});
