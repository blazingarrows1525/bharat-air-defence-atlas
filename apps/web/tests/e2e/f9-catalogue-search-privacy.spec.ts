import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { openPhoneFolds } from "./helpers/phone-folds";

const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const GOOGLE_HOSTS = /(^|\.)(ytimg\.com|youtube\.com|youtube-nocookie\.com|googlevideo\.com|google\.com|gstatic\.com|doubleclick\.net)$/;

/** Records every request to a YouTube or Google host made by the page. */
function watchGoogle(page: Page): string[] {
  const hits: string[] = [];
  page.on("request", (req) => {
    try {
      if (GOOGLE_HOSTS.test(new URL(req.url()).hostname)) hits.push(req.url());
    } catch {
      /* ignore non-URL requests */
    }
  });
  return hits;
}

test.describe("Slice F9: privacy before click (B-09)", () => {
  for (const route of ["/systems/barak-8", "/media"]) {
    test(`${route} requests nothing from YouTube or Google until a clip is played`, async ({ page }) => {
      const hits = watchGoogle(page);
      await page.goto(route);
      await page.waitForLoadState("networkidle");
      // Scroll the whole page so every lazy image has had its chance to load.
      await page.evaluate(async () => {
        for (let y = 0; y < document.body.scrollHeight; y += 600) {
          window.scrollTo(0, y);
          await new Promise((r) => setTimeout(r, 40));
        }
      });
      await page.waitForLoadState("networkidle");
      expect(hits, `pre-click requests: ${hits.join(", ")}`).toEqual([]);

      const play = page.getByRole("button", { name: /Play on YouTube/i }).first();
      await expect(play).toBeVisible();
      await expect(page.getByText(/Nothing loads from YouTube or Google until you click/i).first()).toBeVisible();
      await play.click();
      await expect(page.locator('iframe[src*="youtube-nocookie.com/embed/"]')).toHaveCount(1);
    });
  }

  test("the CSP no longer allows YouTube image hosts", async ({ request }) => {
    const res = await request.get("/");
    const csp = res.headers()["content-security-policy"] ?? "";
    expect(csp).toContain("img-src 'self' data: blob: https://static.pib.gov.in https://upload.wikimedia.org");
    expect(csp).not.toContain("ytimg");
  });

  test("the methodology page says what loads from other sites", async ({ page }) => {
    await page.goto("/methodology");
    await expect(page.getByRole("heading", { name: "What loads from other sites" })).toBeVisible();
    const axe = await new AxeBuilder({ page }).include('section[aria-labelledby="third-party-requests"]').withTags(AXE_TAGS).analyze();
    expect(axe.violations).toEqual([]);
  });
});

test.describe("Slice F9: image-led catalogue and site search", () => {
  test("every catalogue row leads with a credited photograph or says why it has none", async ({ page }) => {
    await page.goto("/catalogue");
    const rows = page.locator('section[aria-labelledby="verified-heading"] article');
    const count = await rows.count();
    expect(count).toBeGreaterThanOrEqual(20);
    for (let i = 0; i < count; i++) {
      const row = rows.nth(i);
      const photo = row.locator("figure img");
      if ((await photo.count()) > 0) {
        await expect(row.locator("figcaption")).toContainText(/CC|GODL|Public domain|PIB|CC0/);
      } else {
        await expect(row).toContainText("No rights-cleared photograph of this system is in the archive yet");
      }
    }
    // Commons photographs come with the archive's own pre-scaled widths.
    await expect(rows.first().locator("figure img")).toHaveAttribute("srcset", /330px-.* 330w/);
    const axe = await new AxeBuilder({ page }).include('section[aria-labelledby="verified-heading"]').withTags(AXE_TAGS).analyze();
    expect(axe.violations).toEqual([]);
  });

  test("the header search finds a designation written without its hyphen", async ({ page }, testInfo) => {
    await page.goto("/");
    if (testInfo.project.name === "desktop-chrome") {
      await page.getByRole("link", { name: "Search the atlas" }).click();
    } else {
      await page.goto("/search");
    }
    await expect(page).toHaveURL(/\/search$/);
    await page.getByLabel("Search terms").fill("s400");
    await page.getByRole("button", { name: "Search", exact: true }).click();
    await expect(page.getByRole("status")).toContainText(/results? for “s400”/);
    const systems = page.locator('section[aria-labelledby="results-system"]');
    await expect(systems.getByRole("link").first()).toHaveAttribute("href", "/systems/s400-triumf");
    await page.getByRole("navigation", { name: "Filter results by type" }).getByRole("link", { name: /Sources/ }).click();
    await expect(page).toHaveURL(/kind=source/);
    const axe = await new AxeBuilder({ page }).include("main").withTags(AXE_TAGS).analyze();
    expect(axe.violations).toEqual([]);
  });

  test("a search with no match explains how to widen it", async ({ page }) => {
    await page.goto("/search?q=zzqxv");
    await expect(page.getByRole("status")).toHaveText("No results for “zzqxv”.");
    await expect(page.getByText(/use fewer words, or a single designation/)).toBeVisible();
  });
});

test.describe("Slice F9: frozen release checksums (B-08) and new launch recordings", () => {
  test("the newest release shows digests frozen at publication; older ones say none were stored", async ({ page }) => {
    await page.goto("/datasets/rel_2026_12_v15_p29");
    await expect(page.getByText(/frozen on 2026-12-09, when the release was published/)).toBeVisible();
    await expect(page.getByRole("columnheader", { name: "Published SHA-256" })).toBeVisible();
    await expect(page.getByText("Identical to the release").first()).toBeVisible();
    await page.goto("/datasets/rel_2026_11_v9_slice9");
    await expect(page.getByText(/Checksums were not stored when this release was published/)).toBeVisible();
  });

  test("Patriot offers its measured U.S. Army recording; the Kub clip is listed as unverified", async ({ page }) => {
    await page.goto("/systems/mim-104-patriot");
    await openPhoneFolds(page);
    const sim = page.locator('section[aria-labelledby="launch-simulation"]');
    await expect(sim.getByRole("group", { name: "Sound" }).getByRole("button", { name: "Original recording" })).toBeEnabled();
    await expect(page.getByText(/Sound: natural sound of the launch, heard at 0:11\.2/)).toBeVisible();
    await page.goto("/systems/2k12-kub-kvadrat");
    await openPhoneFolds(page);
    await expect(page.getByText("Sound: not verified as launch sound")).toBeVisible();
  });
});
