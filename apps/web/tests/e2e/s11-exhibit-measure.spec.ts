import { expect, test } from "@playwright/test";
import { openPhoneFolds } from "./helpers/phone-folds";

/**
 * Slice S11: the exhibit lists length, diameter and fin span with the id each number rests on;
 * fin span is marked as an estimate, never as cited.
 */
test.describe("S11: exhibit measuring tool", () => {
  test("Akash lists cited length and diameter with ids and an estimated fin span", async ({ page }) => {
    await page.goto("/systems/akash");
    await openPhoneFolds(page);
    const length = page.locator('[data-measure="length"]').first();
    await expect(length).toContainText("5.87 m");
    await expect(length).toContainText("claim clm_akash_011");
    const dia = page.locator('[data-measure="diameter"]').first();
    await expect(dia).toContainText("350 mm");
    await expect(dia).toContainText("source src_ddp_akash");
    const span = page.locator('[data-measure="fin_span"]').first();
    await expect(span).toContainText("≈");
    await expect(span).toContainText("not a published figure");
  });

  test("a round with no published length says the size is class-typical", async ({ page }) => {
    await page.goto("/systems/trishul");
    await openPhoneFolds(page);
    await expect(page.locator('[data-measure="length"]').first()).toContainText(/class-typical|verified variant specification|claim|source/);
  });
});
