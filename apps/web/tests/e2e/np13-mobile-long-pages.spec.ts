import { expect, test, type Page } from "@playwright/test";

/**
 * NP-13: long lists on phones show a first set with a "Show all" button; nothing is removed,
 * links to a hidden item open the set, and desktop shows every item with no button.
 */

const isPhone = (page: Page) => (page.viewportSize()?.width ?? 1440) < 1024;

const firstDecadeItems = (page: Page) =>
  page.locator('section[aria-labelledby^="era-"]').first().locator("ol > li");

test.describe("NP-13: long pages on phones", () => {
  test("timeline decades open on request and keep every event in the page", async ({ page }) => {
    await page.goto("/timeline");
    const items = firstDecadeItems(page);
    const total = await items.count();
    test.skip(total <= 4, "first decade needs more than four events");
    const showAll = page.getByRole("button", { name: /^Show all \d+ events from the/ }).first();

    if (!isPhone(page)) {
      await expect(showAll).toBeHidden();
      await expect(items.nth(total - 1)).toBeVisible();
      return;
    }

    await expect(items.nth(3)).toBeVisible();
    await expect(items.nth(4)).toBeHidden();
    await expect(showAll).toHaveAttribute("aria-expanded", "false");
    await showAll.click();
    await expect(items.nth(total - 1)).toBeVisible();
    const showFewer = page.getByRole("button", { name: "Show only the first 4" }).first();
    await expect(showFewer).toHaveAttribute("aria-expanded", "true");
    await showFewer.click();
    await expect(items.nth(4)).toBeHidden();
  });

  test("a link or highlight to an event hidden on phones still shows it", async ({ page }) => {
    await page.goto("/timeline");
    const items = firstDecadeItems(page);
    test.skip((await items.count()) <= 4, "first decade needs more than four events");
    const hiddenId = await items.nth(4).getAttribute("id");
    expect(hiddenId).toBeTruthy();

    await page.goto(`/timeline#${hiddenId}`);
    await expect(page.locator(`[id="${hiddenId}"]`)).toBeVisible();

    await page.goto(`/timeline?highlight=${hiddenId}`);
    await expect(page.locator(`[id="${hiddenId}"]`)).toBeVisible();
  });

  test("procurement lists its swimlanes and opens a long one on request", async ({ page }) => {
    await page.goto("/procurement");
    const jump = page.getByRole("navigation", { name: "Jump to swimlane" });
    await expect(jump.getByRole("link").first()).toBeVisible();

    const lanes = page.locator('section[aria-labelledby^="lane-"]');
    const laneCount = await lanes.count();
    for (let i = 0; i < laneCount; i++) {
      const cards = lanes.nth(i).locator("article");
      const total = await cards.count();
      if (total <= 3) continue;
      const button = lanes.nth(i).getByRole("button", { name: /^Show all \d+ .+ milestones$/ });
      if (!isPhone(page)) {
        await expect(button).toBeHidden();
        await expect(cards.nth(total - 1)).toBeVisible();
        return;
      }
      await expect(cards.nth(3)).toBeHidden();
      await button.click();
      await expect(cards.nth(total - 1)).toBeVisible();
      return;
    }
    test.skip(true, "no swimlane has more than three milestones");
  });

  test("sources, coverage and catalogue show a first set on phones only", async ({ page }) => {
    for (const [route, name] of [
      ["/sources", /^Show all \d+ tier 1 sources$/],
      ["/evidence/coverage", /^Show all \d+ systems$/],
      ["/catalogue", /^Show all \d+ verified dossiers$/],
    ] as const) {
      await page.goto(route);
      const button = page.getByRole("button", { name }).first();
      if (isPhone(page)) {
        await expect(button, route).toBeVisible();
        await expect(button, route).toHaveAttribute("aria-expanded", "false");
        await button.click();
        await expect(page.getByRole("button", { name: /^Show only the first \d+$/ }).first(), route).toHaveAttribute(
          "aria-expanded",
          "true"
        );
      } else {
        await expect(button, route).toBeHidden();
      }
    }
  });
});
