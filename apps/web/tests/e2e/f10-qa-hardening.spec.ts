import { expect, test, type Page } from "@playwright/test";

/**
 * Slice F10 QA hardening: layout at common viewport widths and at 200% and 400% zoom (WCAG 1.4.10
 * reflow), heading structure, keyboard focus, and WebGL context loss in both 3D views.
 * Runs in the desktop project only; it sets its own viewport sizes.
 */
const ROUTES = [
  "/",
  "/catalogue",
  "/search?q=akash",
  "/systems/akash",
  "/systems/s400-triumf",
  "/timeline",
  "/sources",
  "/lineage",
  "/procurement",
  "/conflicts",
  "/research-gaps",
  "/countries",
  "/compare",
  "/media",
  "/datasets/rel_2026_12_v10_f9",
  "/datasets/rel_2026_12_v11_f10",
  "/datasets/rel_2026_12_v12_f11",
  "/datasets/rel_2026_12_v15_p29",
];

test.beforeEach(({}, testInfo) => {
  test.skip(testInfo.project.name !== "desktop-chrome", "sets its own viewports; one project is enough");
});

async function horizontalOverflow(page: Page): Promise<number> {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}

test.describe("Slice F10: viewports and zoom", () => {
  for (const width of [390, 768, 1024, 1366, 1920]) {
    test(`no page scrolls sideways at ${width} px`, async ({ page }) => {
      test.setTimeout(180_000);
      await page.setViewportSize({ width, height: 900 });
      const failures: string[] = [];
      for (const route of ROUTES) {
        await page.goto(route);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        const over = await horizontalOverflow(page);
        if (over > 1) failures.push(`${route} overflows by ${over}px`);
      }
      expect(failures).toEqual([]);
    });
  }

  // 1280 px windows at 200% and 400% zoom lay out at 640 and 320 CSS pixels.
  for (const [label, width, scale] of [
    ["200%", 640, 2],
    ["400%", 320, 4],
  ] as const) {
    test(`content reflows without sideways scrolling at ${label} zoom`, async ({ browser }) => {
      test.setTimeout(180_000);
      const context = await browser.newContext({ viewport: { width, height: 1024 / scale * 2 }, deviceScaleFactor: scale });
      const page = await context.newPage();
      const failures: string[] = [];
      for (const route of ROUTES) {
        await page.goto(route);
        const over = await horizontalOverflow(page);
        if (over > 1) failures.push(`${route} overflows by ${over}px`);
      }
      await context.close();
      expect(failures).toEqual([]);
    });
  }
});

test.describe("Slice F10: structure for assistive technology", () => {
  test("every page has one h1, no skipped heading levels and the main landmarks", async ({ page }) => {
    test.setTimeout(120_000);
    const problems: string[] = [];
    for (const route of ROUTES) {
      await page.goto(route);
      const outline = await page.evaluate(() => {
        const levels = [...document.querySelectorAll("main h1, main h2, main h3, main h4, main h5, main h6")]
          .filter((h) => (h as HTMLElement).offsetParent !== null || getComputedStyle(h).position === "fixed")
          .map((h) => Number(h.tagName[1]));
        return {
          h1: document.querySelectorAll("h1").length,
          levels,
          landmarks: ["header", "nav", "main", "footer"].filter((sel) => document.querySelector(sel) !== null).length,
        };
      });
      if (outline.h1 !== 1) problems.push(`${route}: ${outline.h1} h1 elements`);
      if (outline.landmarks !== 4) problems.push(`${route}: ${outline.landmarks}/4 landmarks`);
      for (let i = 1; i < outline.levels.length; i++) {
        if (outline.levels[i]! - outline.levels[i - 1]! > 1) {
          problems.push(`${route}: h${outline.levels[i - 1]} followed by h${outline.levels[i]}`);
          break;
        }
      }
    }
    expect(problems).toEqual([]);
  });

  test("the first Tab reaches the skip link, which moves focus to the main content with a visible ring", async ({ page }) => {
    await page.goto("/timeline");
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Skip to main content" });
    await expect(skip).toBeFocused();
    const outline = await skip.evaluate((el) => getComputedStyle(el).outlineStyle);
    expect(outline).not.toBe("none");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#main-content$/);
    // The next Tab lands inside the main content, not back in the header.
    await page.keyboard.press("Tab");
    const inMain = await page.evaluate(() => Boolean(document.activeElement?.closest("main")));
    expect(inMain).toBe(true);
  });

  test("timeline filters work from the keyboard and announce the result count", async ({ page }) => {
    await page.goto("/timeline");
    await page.getByLabel("Event type").focus();
    await page.getByLabel("Event type").selectOption({ index: 1 });
    await expect(page.getByRole("status").filter({ hasText: /of \d+ events match the filters/ })).toBeVisible();
  });
});

test.describe("Slice F10: WebGL context loss", () => {
  test("the dossier 3D exhibit falls back to the 2D profile when the context is lost", async ({ page }) => {
    await page.goto("/systems/akash");
    await page.getByRole("button", { name: /Launch 3D View/i }).click();
    const canvas = page.locator('section[aria-label$="exterior visualiser"] canvas');
    await expect(canvas).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText(/Procedural exterior of the Akash Mk-1/)).toBeVisible();
    await canvas.evaluate((c: HTMLCanvasElement) => {
      const gl = (c.getContext("webgl2") ?? c.getContext("webgl")) as WebGLRenderingContext | null;
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    });
    await expect(page.getByText(/The 3D view stopped \(the browser lost its WebGL context\), so the 2D schematic is shown/)).toBeVisible();
    await expect(page.getByRole("img", { name: /Illustrative 2D exterior profile/i })).toBeVisible();
    // Next phase: recovery in place, without reloading the page.
    await page.getByRole("button", { name: "Try 3D again" }).click();
    await expect(canvas).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole("button", { name: "Try 3D again" })).toHaveCount(0);
  });

  test("the launch simulator keeps flying on its charts and offers to retry 3D", async ({ page }) => {
    await page.goto("/systems/akash");
    const sim = page.locator('section[aria-labelledby="launch-simulation"]');
    await sim.getByRole("button", { name: "Open 3D launch stage" }).click();
    const canvas = sim.locator("canvas[data-engine]").first();
    await expect(canvas).toBeVisible({ timeout: 15_000 });
    // Let the scene finish its first frames (it registers its context-loss handler on creation).
    await expect(sim.getByText(/^T\+\d/).first()).toBeVisible();
    await page.waitForTimeout(1500);
    await canvas.evaluate((c: HTMLCanvasElement) => {
      const gl = (c.getContext("webgl2") ?? c.getContext("webgl")) as WebGLRenderingContext | null;
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    });
    await expect(sim.getByText("The browser took back the 3D graphics context, so the flight continues on the charts below.")).toBeVisible();
    await sim.getByRole("button", { name: "Try 3D again" }).click();
    await expect(sim.locator("canvas").first()).toBeVisible({ timeout: 15_000 });
  });
});
