import { expect, test, type Page } from "@playwright/test";

/**
 * Long phone pages (follow-up to S9): the home page, /conflicts, /media, /datasets and /industry
 * show a first set on phones and open the rest on request; nothing is removed, and desktop
 * shows everything as before. Each page is at most 12,000 px tall at 375 px.
 */
const isPhone = (page: Page) => (page.viewportSize()?.width ?? 1440) < 1024;

test.describe("Long phone pages", () => {
  for (const route of ["/", "/conflicts", "/media", "/datasets", "/industry"]) {
    test(`${route} is at most 12,000 px tall on a 375 px phone`, async ({ page }) => {
      test.skip(!isPhone(page), "phone-only measurement");
      await page.setViewportSize({ width: 375, height: 812 });
      await page.goto(route);
      expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(12_000);
    });
  }

  test("conflicts show four first on phones and all on request", async ({ page }) => {
    await page.goto("/conflicts");
    const cards = page.locator("article[id^='CNF-']");
    const total = await cards.count();
    expect(total).toBeGreaterThan(4);
    const showAll = page.getByRole("button", { name: `Show all ${total} conflicts` });
    if (!isPhone(page)) {
      await expect(showAll).toBeHidden();
      await expect(cards.nth(total - 1)).toBeVisible();
      return;
    }
    await expect(cards.nth(3)).toBeVisible();
    await expect(cards.nth(4)).toBeHidden();
    await showAll.click();
    await expect(cards.nth(total - 1)).toBeVisible();
  });

  test("releases show three first on phones", async ({ page }) => {
    await page.goto("/datasets");
    const releases = page.locator("article[id^='rel_']");
    const total = await releases.count();
    expect(total).toBeGreaterThan(3);
    if (!isPhone(page)) {
      await expect(releases.nth(total - 1)).toBeVisible();
      return;
    }
    await expect(releases.nth(2)).toBeVisible();
    await expect(releases.nth(3)).toBeHidden();
    await page.getByRole("button", { name: `Show all ${total} releases` }).click();
    await expect(releases.nth(total - 1)).toBeVisible();
  });

  test("the media archive shows three videos and three photographs first on phones", async ({ page }) => {
    await page.goto("/media");
    const grid = page.locator('[data-phone-collapsed="true"]').filter({ has: page.locator("article") }).first();
    const visible = grid.locator(":scope > div:visible");
    if (!isPhone(page)) {
      await expect(grid.locator(":scope > [data-phone-extra]").first()).toBeVisible();
      return;
    }
    await expect(visible).toHaveCount(6);
    await page.getByRole("button", { name: /^Show all \d+ photographs$/ }).click();
    expect(await visible.count()).toBeGreaterThan(6);
  });

  test("the home exhibit folds behind a card on phones", async ({ page }) => {
    await page.goto("/");
    const open = page.getByRole("button", { name: "Open the exhibit" });
    if (!isPhone(page)) {
      await expect(open).toBeHidden();
      return;
    }
    await expect(open).toBeVisible();
    await open.click();
    await expect(page.getByRole("button", { name: "Launch 3D View" })).toBeVisible();
  });
});
