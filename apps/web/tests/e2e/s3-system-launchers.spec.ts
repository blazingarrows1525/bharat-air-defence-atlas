import { expect, test, type Page } from "@playwright/test";
import { openPhoneFolds } from "./helpers/phone-folds";

/** Realism slice S3: each land launcher is named from its photographed chassis, or says it is generic. */
const note = (page: Page) => page.locator('section[aria-labelledby="launch-simulation"]').getByText(/^Representative/);

test.describe("Realism slice S3: launchers per system", () => {
  test("Kub names its tracked chassis and the photograph it was read from", async ({ page }) => {
    await page.goto("/systems/2k12-kub-kvadrat");
    await openPhoneFolds(page);
    await expect(note(page)).toContainText("Launcher: tracked launcher with six road wheels a side, read from");
    await expect(note(page).getByRole("link", { name: /2P25M1 Launcher of the 2K12M Kub/ })).toBeVisible();
  });

  test("QRSAM says its axle count is not documented", async ({ page }) => {
    await page.goto("/systems/qrsam");
    await openPhoneFolds(page);
    await expect(note(page)).toContainText("three-axle wheeled launcher, as named by the launcher record (axle count not documented)");
  });

  test("a land launcher with no recorded chassis says it is generic", async ({ page }) => {
    await page.goto("/systems/samar");
    await openPhoneFolds(page);
    await expect(note(page)).toContainText("Launcher: generic vehicle (no photographed chassis recorded for this system).");
  });
});
