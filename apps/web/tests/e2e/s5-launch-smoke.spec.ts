import { expect, test } from "@playwright/test";

/** Slice S5: the scenery note says the smoke and launch clouds are modelled, not footage. */
test("the simulator discloses that smoke and launch clouds are modelled", async ({ page }) => {
  await page.goto("/systems/akash");
  const note = page.locator('section[aria-labelledby="launch-simulation"]').getByText(/^Representative/);
  await expect(note).toContainText("Exhaust smoke, the launch cloud and any ground cloud are modelled from the launch type, not taken from footage.");
});
