import { expect, test, type Page } from "@playwright/test";

/**
 * Slice S9: on phones the exhibit, missile types, launch simulator, industry graph and
 * correction form fold behind one control each, and the claim and photo lists show a first set.
 * Every dossier is at most 12,000 px tall at 375 px; desktop shows everything as before.
 */

const isPhone = (page: Page) => (page.viewportSize()?.width ?? 1440) < 1024;
const MAX_PHONE_HEIGHT = 12_000;

test.describe("S9: phone dossier length", () => {
  test("every dossier is at most 12,000 px tall on a 375 px phone", async ({ page }) => {
    test.skip(!isPhone(page), "phone-only measurement");
    test.setTimeout(240_000);
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/catalogue");
    const slugs = await page.$$eval('a[href^="/systems/"]', (as) => [
      ...new Set(as.map((a) => a.getAttribute("href")!.split(/[?#]/)[0])),
    ]);
    expect(slugs.length).toBeGreaterThanOrEqual(20);
    const tooTall: string[] = [];
    for (const slug of slugs) {
      await page.goto(slug!);
      const h = await page.evaluate(() => document.documentElement.scrollHeight);
      if (h > MAX_PHONE_HEIGHT) tooTall.push(`${slug} ${h}`);
    }
    expect(tooTall).toEqual([]);
  });

  test("the launch simulator opens on request and folds away again", async ({ page }) => {
    await page.goto("/systems/akash");
    const heading = page.locator("#launch-simulation");
    const open = page.getByRole("button", { name: "Open the launch simulator" });
    if (!isPhone(page)) {
      await expect(open).toBeHidden();
      await expect(heading).toBeVisible();
      return;
    }
    await expect(heading).toBeHidden();
    await open.click();
    await expect(heading).toBeVisible();
    await page.getByRole("button", { name: "Fold launch simulation away" }).click();
    await expect(heading).toBeHidden();
    await expect(open).toBeVisible();
  });

  test("a link into a folded section opens it", async ({ page }) => {
    test.skip(!isPhone(page), "folds exist on phones only");
    await page.goto("/systems/akash#launch-simulation");
    await expect(page.locator("#launch-simulation")).toBeVisible();
    await page.goto("/systems/akash#graph-heading");
    await expect(page.locator("#graph-heading")).toBeVisible();
  });

  test("flying a missile from the missile types opens the simulator", async ({ page }) => {
    test.skip(!isPhone(page), "folds exist on phones only");
    await page.goto("/systems/akash");
    await page.getByRole("button", { name: "Open the missile types" }).click();
    await page.getByRole("button", { name: /^Fly / }).first().click();
    await expect(page.locator("#launch-simulation")).toBeVisible();
  });

  test("phones show four claims and two photographs first; nothing is removed", async ({ page }) => {
    test.skip(!isPhone(page), "first sets apply on phones only");
    await page.goto("/systems/akash");
    const claims = page.locator('section[aria-labelledby="claims-heading"] article');
    const total = await claims.count();
    expect(total).toBeGreaterThan(4);
    await expect(claims.nth(3)).toBeVisible();
    await expect(claims.nth(4)).toBeHidden();
    await page.getByRole("button", { name: /^Show all \d+ verified claims$/ }).click();
    await expect(claims.nth(4)).toBeVisible();

    const photos = page.locator('section[aria-labelledby="media-archive-heading"] [data-phone-collapsed] > div');
    await expect(photos.nth(1)).toBeVisible();
    await expect(photos.nth(2)).toBeHidden();
    await page.getByRole("button", { name: /^Show all \d+ archival photographs$/ }).click();
    await expect(page.locator('section[aria-labelledby="media-archive-heading"] article').nth(4)).toBeVisible();
  });
});
