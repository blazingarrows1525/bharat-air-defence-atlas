import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

/**
 * P2-8: the home page's landing effects. Each serves reading (the simulator's sky, the archive's
 * own credited photographs, a ledger of the decades) and every one is off under reduced motion,
 * whether from the system setting or the site's own switch. No layout shift, LCP within budget,
 * no axe violations.
 */
const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

test.describe("P2-8: landing effects", () => {
  test("scrolling runs the hero sky from dawn to night", async ({ page }) => {
    await page.goto("/");
    const sky = page.locator("[data-sunset-sky]");
    await expect(sky).toHaveAttribute("data-sunset-sky", "scroll");
    await expect(sky).toHaveAttribute("data-sky-time", "dawn");
    const hero = await sky.evaluate((el) => (el.parentElement as HTMLElement).offsetHeight);
    await page.evaluate((y) => window.scrollTo(0, y), hero);
    await expect(sky).toHaveAttribute("data-sky-time", "night");
  });

  test("without a graphics card the home page stays on its still sky, and every chapter still reads", async ({ page }) => {
    // Report a processor-drawn renderer. The opening scene once ran at 2 frames a second on one.
    await page.addInitScript(() => {
      for (const proto of [WebGLRenderingContext.prototype, WebGL2RenderingContext.prototype]) {
        const original = proto.getParameter;
        proto.getParameter = function (this: WebGLRenderingContext, name: number) {
          return name === 0x9246 || name === this.RENDERER ? "Google SwiftShader" : original.call(this, name);
        } as typeof original;
      }
    });
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const story = page.locator("[data-launch-story]");
    const height = await story.evaluate((el) => (el as HTMLElement).offsetHeight);
    for (const at of [0.2, 0.4, 0.6, 0.8]) {
      await page.evaluate((y) => window.scrollTo(0, y), height * at);
      await expect(story.locator("article:visible h2").first()).toBeVisible();
    }
    await expect(page.locator("[data-sunset-sky]")).toBeVisible();
    await expect(page.locator("main canvas")).toHaveCount(0);
  });

  test("the launch picker shows each missile at true scale and loads no 3D until asked", async ({ page }) => {
    await page.goto("/");
    const open = page.getByRole("button", { name: /Open the live launches/ });
    if (await open.isVisible()) await open.click();
    const choices = page.getByRole("group", { name: "Choose a launch" }).getByRole("button");
    const panel = page.locator("[data-launch-hero]");
    await panel.scrollIntoViewIfNeeded();
    await expect(choices).toHaveCount(6);
    const seen = new Set<string>();
    for (let i = 0; i < 6; i++) {
      await choices.nth(i).click();
      await expect(choices.nth(i)).toHaveAttribute("aria-pressed", "true");
      const drawing = panel.getByRole("img", { name: /beside a 1\.8 metre person/ });
      await expect(drawing).toBeVisible();
      seen.add((await drawing.getAttribute("aria-label"))!);
      // The drawing stays inside its panel: it once ran off the bottom and lost the missile's fins.
      const [d, box] = [(await drawing.boundingBox())!, (await panel.boundingBox())!];
      expect(d.y + d.height).toBeLessThanOrEqual(box.y + box.height);
    }
    expect(seen.size).toBe(6);
    await expect(panel).toHaveAttribute("data-launch-hero", "poster");
    await expect(panel.locator("canvas")).toHaveCount(0);
  });

  test("the decades ledger turns pages from the keyboard and the browser's back button", async ({ page }, info) => {
    test.skip(info.project.name.includes("mobile"), "phones get the plain list");
    await page.goto("/");
    const ledger = page.getByRole("group", { name: "Decades ledger" });
    await expect(ledger).toBeVisible();
    await expect(page.locator(".p28-ledger-list")).toBeHidden();
    const first = await ledger.locator("p.font-display").textContent();
    await ledger.focus();
    await page.keyboard.press("ArrowRight");
    await expect(page).toHaveURL(/#decade-\d{4}$/);
    await expect(ledger.locator("p.font-display")).not.toHaveText(first ?? "");
    await page.goBack();
    await expect(ledger.locator("p.font-display")).toHaveText(first ?? "");
  });

  test("the photo trail lays the archive's own photographs, each listed with its credit", async ({ page }, info) => {
    await page.goto("/");
    const list = page.getByRole("list", { name: "Photographs from the archive" });
    await expect(list.getByRole("link").first()).toBeVisible();
    const n = await list.getByRole("link").count();
    for (let i = 0; i < Math.min(n, 6); i++) {
      const src = await list.getByRole("img").nth(i).getAttribute("src");
      // The archive's own media records only: Commons files and Government of India press releases.
      expect(src).toMatch(/^https:\/\/(upload\.wikimedia\.org|static\.pib\.gov\.in)\//);
      await expect(list.getByRole("link").nth(i)).toContainText(/CC|Public domain|GODL|PIB|Government|licence|BY/i);
    }
    if (info.project.name.includes("mobile")) {
      await expect(page.locator("[data-photo-trail]")).toBeHidden();
      return;
    }
    const band = page.locator("[data-photo-trail]");
    await band.scrollIntoViewIfNeeded();
    const box = (await band.boundingBox())!;
    for (let x = 40; x < box.width - 40; x += 70) await page.mouse.move(box.x + x, box.y + box.height / 2);
    await expect(band.locator("img").first()).toBeVisible();
    expect(await band.locator("img").count()).toBeGreaterThan(1);
  });

  test("every effect is off under reduced motion", async ({ browser }, info) => {
    const ctx = await browser.newContext({ ...info.project.use, reducedMotion: "reduce" });
    const page = await ctx.newPage();
    await page.goto("/");
    const sky = page.locator("[data-sunset-sky]");
    await expect(sky).toHaveAttribute("data-sunset-sky", "static");
    await page.evaluate(() => window.scrollTo(0, 2000));
    await expect(sky).toHaveAttribute("data-sky-time", "day");
    await expect(page.locator("[data-photo-trail]")).toHaveCount(0);
    await expect(page.locator(".p28-ledger")).toBeHidden();
    await expect(page.locator(".p28-ledger-list")).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.mouse.move(200, 200);
    await page.mouse.move(260, 240);
    const moved = await page.locator("[data-follow-text] [data-w]").evaluateAll((ws) => ws.some((w) => (w as HTMLElement).style.transform !== ""));
    expect(moved).toBe(false);
    await ctx.close();
  });

  test("the site's own reduced-motion switch turns them off too", async ({ page }, info) => {
    test.skip(info.project.name.includes("mobile"), "the switch sits in the phone menu; the system setting is tested above");
    await page.goto("/");
    await page.getByRole("button", { name: /Interactive 3D|Static Mode/ }).first().click();
    await expect(page.locator("html")).toHaveAttribute("data-reduced-motion", "true");
    await expect(page.locator("[data-sunset-sky]")).toHaveAttribute("data-sunset-sky", "static");
    await expect(page.locator("[data-photo-trail]")).toHaveCount(0);
    await expect(page.locator(".p28-ledger")).toBeHidden();
  });

  test("no layout shift, LCP within budget, no axe violations", async ({ page }, info) => {
    await page.addInitScript(() => {
      const w = window as unknown as { __cls: number; __lcp: number };
      w.__cls = 0;
      w.__lcp = 0;
      new PerformanceObserver((l) => {
        for (const e of l.getEntries() as Array<PerformanceEntry & { value: number; hadRecentInput: boolean }>) if (!e.hadRecentInput) w.__cls += e.value;
      }).observe({ type: "layout-shift", buffered: true });
      new PerformanceObserver((l) => {
        const last = l.getEntries().at(-1);
        if (last) w.__lcp = last.startTime;
      }).observe({ type: "largest-contentful-paint", buffered: true });
    });
    await page.goto("/");
    await page.waitForLoadState("load");
    // Scroll the whole page so the sky, ledger and trail all run.
    const h = await page.evaluate(() => document.body.scrollHeight);
    for (let y = 0; y < h; y += 600) await page.evaluate((v) => window.scrollTo(0, v), y);
    await page.waitForTimeout(500);
    const { cls, lcp } = await page.evaluate(() => {
      const w = window as unknown as { __cls: number; __lcp: number };
      return { cls: w.__cls, lcp: w.__lcp };
    });
    test.info().annotations.push({ type: "web-vitals", description: `CLS ${cls.toFixed(4)}, LCP ${Math.round(lcp)} ms` });
    console.log(`P2-8 ${info.project.name}: CLS ${cls.toFixed(4)}, LCP ${Math.round(lcp)} ms`);
    expect(cls).toBeLessThanOrEqual(0.05);
    if (!info.project.name.includes("mobile")) expect(lcp).toBeLessThanOrEqual(2500);
    // Check contrast over every sky: dawn (top) and night (hero scrolled through).
    for (const at of [0, 1]) {
      await page.evaluate((k) => {
        const el = document.querySelector("[data-sunset-sky]")!.parentElement as HTMLElement;
        window.scrollTo(0, k * el.offsetHeight);
      }, at);
      await page.waitForTimeout(200);
      const axe = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
      expect(axe.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
    }
  });
});
