import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { NAV_GROUPS } from "../../src/components/site-navigation";

const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

test.describe("Slice F2: grouped navigation, source deep links and internal link integrity", () => {
  test("desktop menus open, list every destination, and close with Escape returning focus", async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop-chrome", "desktop menus only");
    await page.goto("/");
    const primary = page.getByRole("navigation", { name: "Primary navigation" });
    for (const group of NAV_GROUPS) {
      const trigger = primary.getByRole("button", { name: group.label, exact: true });
      await trigger.click();
      await expect(trigger).toHaveAttribute("aria-expanded", "true");
      for (const item of group.items) {
        const escaped = item.label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        await expect(primary.getByRole("link", { name: new RegExp(`^${escaped}`) })).toBeVisible();
      }
      await page.keyboard.press("Escape");
      await expect(trigger).toHaveAttribute("aria-expanded", "false");
      await expect(trigger).toBeFocused();
    }
    // A menu link navigates to its real route
    await primary.getByRole("button", { name: "Evidence & Data", exact: true }).click();
    await primary.getByRole("link", { name: /^Source Library/ }).click();
    await expect(page).toHaveURL(/\/sources$/);
  });

  test("mobile drawer exposes every destination and closes with Escape", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "mobile-chrome", "mobile drawer only");
    await page.goto("/");
    const toggle = page.getByRole("button", { name: "Open navigation menu" });
    await toggle.click();
    const drawer = page.getByRole("navigation", { name: "Mobile navigation" });
    const total = NAV_GROUPS.reduce((n, g) => n + g.items.length, 0);
    await expect(drawer.getByRole("link")).toHaveCount(total + 1); // + Home
    await page.keyboard.press("Escape");
    await expect(drawer).toBeHidden();
    await expect(page.getByRole("button", { name: "Open navigation menu" })).toBeFocused();
  });

  test("source deep links resolve and the source record page passes axe", async ({ page }) => {
    await page.goto("/sources/src_pib_2288526");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/Kusha/i);
    await expect(page.getByRole("heading", { name: /Approved claims citing this source/i })).toBeVisible();
    const axe = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
    expect(axe.violations).toEqual([]);

    const missing = await page.goto("/sources/src_does_not_exist");
    expect(missing?.status()).toBe(404);
  });

  test("every internal link rendered on key pages returns a non-error status", async ({ page, request }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop-chrome", "crawl once");
    test.setTimeout(240_000);
    const pages = ["/", "/catalogue", "/systems/akash", "/lineage", "/industry", "/organisations/drdo", "/sources"];
    const checked = new Map<string, number>();
    for (const p of pages) {
      await page.goto(p);
      const hrefs = await page.$$eval("a[href^='/']", (as) => as.map((a) => a.getAttribute("href") ?? ""));
      for (const raw of hrefs) {
        const href = raw.split("#")[0];
        if (!href || checked.has(href)) continue;
        const res = await request.get(href, { maxRedirects: 0 });
        checked.set(href, res.status());
      }
    }
    const broken = [...checked.entries()].filter(([, s]) => s >= 400);
    expect(broken, `broken internal links: ${JSON.stringify(broken)}`).toEqual([]);
    expect(checked.size).toBeGreaterThan(50);
  });

  test("every public route family passes WCAG 2.2 AA axe with no horizontal overflow", async ({ page }) => {
    test.setTimeout(300_000);
    const routes = [
      "/", "/catalogue", "/systems/akash", "/systems/s400-triumf", "/systems/sea-cat", "/media", "/countries",
      "/countries/india", "/compare", "/timeline", "/operational-history", "/technology", "/lineage", "/industry",
      "/organisations/drdo", "/procurement", "/conflicts", "/conflicts/CNF-AKASH-01", "/evidence/coverage",
      "/research-gaps", "/museum", "/museum/trails", "/glossary", "/glossary/gls_hypergolic", "/datasets",
      "/sources", "/sources/src_pib_2288526", "/assistant", "/research-lab", "/contribute", "/editorial", "/methodology",
    ];
    const failures: string[] = [];
    for (const route of routes) {
      await page.goto(route);
      await expect(page.locator("html")).toHaveAttribute("data-theme", "twilight");
      const axe = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
      for (const v of axe.violations) failures.push(`${route}: ${v.id} (${v.nodes.length})`);
      const noOverflow = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
      if (!noOverflow) failures.push(`${route}: horizontal overflow`);
    }
    expect(failures).toEqual([]);
  });

  test("dossier exposes breadcrumb, chapter navigator and a keyboard-operable variant tablist", async ({ page }) => {
    await page.goto("/systems/akash");
    const crumbs = page.getByRole("navigation", { name: "Breadcrumb" });
    await expect(crumbs.getByRole("link", { name: "Catalogue" })).toHaveAttribute("href", "/catalogue");
    await expect(crumbs.getByText("Akash Weapon System")).toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("navigation", { name: "Dossier chapters" }).getByRole("link", { name: "Variants" })).toHaveAttribute("href", "#variants-heading");

    const tabs = page.getByRole("tablist", { name: /Variants/ }).getByRole("tab");
    const first = tabs.first();
    await first.focus();
    await page.keyboard.press("ArrowRight");
    await expect(tabs.nth(1)).toBeFocused();
    await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("tabpanel")).toHaveAttribute("aria-labelledby", (await tabs.nth(1).getAttribute("id")) ?? "");
    await page.keyboard.press("Home");
    await expect(first).toHaveAttribute("aria-selected", "true");
  });

  test("a chosen variant is in the URL and Back/Forward restore it", async ({ page }) => {
    await page.goto("/systems/akash");
    const tabs = page.getByRole("tablist", { name: /Variants/ }).getByRole("tab");
    const firstId = (await tabs.first().getAttribute("id"))?.replace("variant-tab-", "") ?? "";
    const second = tabs.nth(1);
    const secondId = (await second.getAttribute("id"))?.replace("variant-tab-", "") ?? "";
    await second.click();
    await expect(page).toHaveURL(new RegExp(`variant=${secondId}`));
    await page.goBack();
    await expect(tabs.first()).toHaveAttribute("aria-selected", "true");
    await expect(page).not.toHaveURL(new RegExp(`variant=${secondId}`));
    await page.goForward();
    await expect(second).toHaveAttribute("aria-selected", "true");
    // A shared link opens on the same variant.
    await page.goto(`/systems/akash?variant=${secondId}`);
    await expect(second).toHaveAttribute("aria-selected", "true");
    expect(firstId).not.toBe(secondId);
  });

  test("Museum Light home and dossier pass axe at WCAG 2.2 AA", async ({ page }) => {
    for (const route of ["/", "/systems/akash", "/systems/sea-cat"]) {
      await page.goto(route);
      const axe = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
      expect(axe.violations, `${route}: ${axe.violations.map((v) => v.id).join(", ")}`).toEqual([]);
      const noOverflow = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
      expect(noOverflow).toBe(true);
    }
  });
});
