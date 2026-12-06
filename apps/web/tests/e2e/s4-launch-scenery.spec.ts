import { expect, test } from "@playwright/test";
import { openPhoneFolds } from "./helpers/phone-folds";

/** Realism slice S4 (R-13): ships launch at sea or off the coast, land launchers never from a deck. */
const scenery = (page: import("@playwright/test").Page) =>
  page.locator('section[aria-labelledby="launch-simulation"]').getByRole("group", { name: "Representative launch scenery" });

test.describe("Realism slice S4: launch scenery choices", () => {
  test("a ship launch offers only the naval deck and the coast, and starts at sea", async ({ page }) => {
    await page.goto("/systems/barak-8");
    await openPhoneFolds(page);
    const buttons = scenery(page).getByRole("button");
    await expect(buttons).toHaveText(["Coastal range", "Naval deck"]);
    await expect(scenery(page).getByRole("button", { name: "Naval deck" })).toHaveAttribute("aria-pressed", "true");
  });

  test("a land launch never offers the naval deck", async ({ page }) => {
    await page.goto("/systems/akash");
    await openPhoneFolds(page);
    await expect(scenery(page).getByRole("button", { name: "Proving ground" })).toBeAttached();
    await expect(scenery(page).getByRole("button", { name: "Naval deck" })).toHaveCount(0);
  });
});
