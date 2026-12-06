import { expect, test } from "@playwright/test";
import { openPhoneFolds } from "./helpers/phone-folds";

/** Slice S2: a round without a researched exterior says why wherever its class-typical shape is drawn. */
test.describe("Slice S2: unpublished airframes are explained", () => {
  test("Trishul's exhibit and simulator state the reason, not a bare class-typical shape", async ({ page }) => {
    await page.goto("/systems/trishul");
    await openPhoneFolds(page);
    await expect(page.getByText(/Its shape is class-typical, not this round's: No openly licensed photograph of the Trishul round/).first()).toBeAttached();
    const sim = page.locator('section[aria-labelledby="launch-simulation"]');
    await expect(sim.getByText(/The flying shape is class-typical, not the Trishul's/)).toBeVisible();
  });
});
