import { expect, test, type Locator, type Page } from "@playwright/test";

/**
 * Slice S8: cards, gallery tiles, timeline rows and swimlane cards give functional feedback.
 * Hover (pointer devices only) shifts the edge within 150 ms; pressing a link inside settles
 * the card 1px; keyboard focus inside marks the edge; reduced motion makes changes instant.
 */

const isPhone = (page: Page) => (page.viewportSize()?.width ?? 1440) < 1024;

const style = (loc: Locator, prop: string) =>
  loc.evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), prop);

const ms = (v: string) => Math.max(...v.split(",").map((s) => parseFloat(s) * (s.trim().endsWith("ms") ? 1 : 1000)));

test.describe("S8: interaction states", () => {
  test("each card type carries the interaction class", async ({ page }) => {
    await page.goto("/catalogue");
    await expect(page.locator("article.atlas-hover-card").first()).toBeAttached();
    await page.goto("/timeline");
    await expect(page.locator("li.atlas-hover-row").first()).toBeAttached();
    await page.goto("/procurement");
    await expect(page.locator("article.atlas-hover-card").first()).toBeAttached();
    await page.goto("/media");
    await expect(page.locator("article.atlas-hover-card").first()).toBeAttached();
    await page.goto("/systems/akash");
    await expect(page.locator("figure.atlas-hover-tile .atlas-tile-frame").first()).toBeAttached();
  });

  test("a catalogue card lifts on hover within 150 ms and settles on press", async ({ page }) => {
    test.skip(isPhone(page), "hover applies to pointer devices only");
    await page.goto("/catalogue");
    const card = page.locator("article.atlas-hover-card").first();
    await card.scrollIntoViewIfNeeded();
    expect(ms(await style(card, "transition-duration"))).toBeLessThanOrEqual(150);
    expect(await style(card, "box-shadow")).toBe("none");

    await card.hover();
    await expect.poll(() => style(card, "box-shadow")).not.toBe("none");
    await expect.poll(() => style(card, "translate")).toBe("-1px -1px");

    const link = card.locator("a").first();
    const box = (await link.boundingBox())!;
    await page.mouse.move(box.x + 4, box.y + 4);
    await page.mouse.down();
    await expect.poll(() => style(card, "translate")).toBe("0px 1px");
    await page.mouse.up();
  });

  test("phones keep no stuck hover state after a tap", async ({ page }) => {
    test.skip(!isPhone(page), "phone-only check");
    await page.goto("/catalogue");
    const card = page.locator("article.atlas-hover-card").first();
    await card.locator("p").first().tap().catch(() => card.click({ position: { x: 8, y: 8 } }));
    expect(await style(card, "box-shadow")).toBe("none");
  });

  test("keyboard focus inside a card marks its edge", async ({ page }) => {
    await page.goto("/catalogue");
    const card = page.locator("article.atlas-hover-card").first();
    const link = card.locator("a").first();
    await link.focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    const focusColour = await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue("--t-focus").trim(),
    );
    expect(focusColour).not.toBe("");
    const rgb = await page.evaluate((c) => {
      const d = document.createElement("div");
      d.style.color = c;
      document.body.appendChild(d);
      const v = getComputedStyle(d).color;
      d.remove();
      return v;
    }, focusColour);
    await expect.poll(() => style(card, "border-top-color")).toBe(rgb);
  });

  test("reduced motion makes the card change instant", async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: "reduce" });
    const page = await context.newPage();
    await page.goto("/catalogue");
    const card = page.locator("article.atlas-hover-card").first();
    expect(ms(await style(card, "transition-duration"))).toBeLessThan(1);
    await context.close();
  });
});
