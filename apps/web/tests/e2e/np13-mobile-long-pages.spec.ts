import { expect, test, type Page } from "@playwright/test";
import { openPhoneFolds } from "./helpers/phone-folds";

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

  test("dossier clips and conflicts open on request on phones", async ({ page }) => {
    await page.goto("/systems/akash");
    await openPhoneFolds(page);
    for (const name of [/^Show all \d+ clips$/, /^Show all \d+ recorded conflicts$/]) {
      const button = page.getByRole("button", { name });
      if (isPhone(page)) {
        await expect(button, String(name)).toBeVisible();
        await expect(button).toHaveAttribute("aria-expanded", "false");
      } else {
        await expect(button, String(name)).toBeHidden();
      }
    }
  });

  test("collapsing the clip list stops a clip that would be hidden", async ({ page }) => {
    test.skip(!isPhone(page), "the clip list only collapses on phones");
    await page.route(/^https:\/\/www\.youtube-nocookie\.com\//, (route) =>
      route.fulfill({ status: 200, contentType: "text/html", body: "<!doctype html><title>stub</title>" })
    );
    await page.route(/^https:\/\/upload\.wikimedia\.org\/.+\.(webm|ogv|mp4)$/, () => undefined);
    await page.goto("/systems/akash");
    await openPhoneFolds(page);
    await page.getByRole("button", { name: /^Show all \d+ clips$/ }).click();
    // Photographs share the first-set wrapper (S9); only clips have a play control.
    const clips = page
      .locator("[data-phone-extra] article[data-playback-state]")
      .filter({ has: page.getByRole("button", { name: /Play on YouTube|Play launch footage/i }) });
    // Pin the card by id: once playing, its play button is gone and the filter would move on.
    const lastId = await clips.last().getAttribute("id");
    const last = page.locator(`[id="${lastId}"]`);
    await last.getByRole("button", { name: /Play on YouTube|Play launch footage/i }).click();
    await expect(last).toHaveAttribute("data-playback-state", "active");
    await page.getByRole("button", { name: "Show only the first 2" }).click();
    await expect(page.locator('article[data-playback-state="active"]')).toHaveCount(0);
  });

  test("a media card keeps its credit in view and folds evidence limits on phones", async ({ page }) => {
    await page.goto("/media");
    const card = page.locator("article[data-playback-state]").first();
    const caveat = card.getByText(/What it does not prove:/);
    const fold = card.getByRole("button", { name: "Show evidence limits and provenance" });
    if (!isPhone(page)) {
      await expect(fold).toBeHidden();
      await expect(caveat).toBeVisible();
      return;
    }
    await expect(caveat).toBeHidden();
    await fold.click();
    await expect(caveat).toBeVisible();
    await expect(card.getByRole("button", { name: "Hide evidence limits and provenance" })).toHaveAttribute("aria-expanded", "true");
  });
});
