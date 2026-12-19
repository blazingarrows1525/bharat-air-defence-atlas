import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { openPhoneFolds } from "./helpers/phone-folds";

// Slice F12 (B-13): the same WCAG 2.2 AA sweep as the newer suites.
const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

/** NP-13: on phones a media card folds its evidence limits and provenance behind one button. */
async function openFirstCardDetails(page: Page) {
  const fold = page.getByRole("button", { name: "Show evidence limits and provenance" }).first();
  if (await fold.isVisible()) await fold.click();
}

/** NP-13: on phones long lists show a first set; open every "Show all" so the full content is checked. */
async function openPhoneLists(page: Page) {
  const showAll = page.getByRole("button", { name: /^Show all \d+ / });
  while ((await showAll.count()) > 0) await showAll.first().click();
}

test.describe("Bharat Air Defence Atlas - Release 3 Slice 1 E2E, Media & Full A11y", () => {
  test("passes critical journeys, documentary media click-to-load, mobile catalogue focusable scroll, and full WCAG 2.2 AA sweeps", async ({
    page,
  }, testInfo) => {
    test.setTimeout(150_000);
    const consoleErrors: string[] = [];
    page.on("pageerror", (err) => consoleErrors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    const assertRouteClean = async () => {
      const noOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth
      );
      expect(noOverflow).toBe(true);
      const axe = await new AxeBuilder({ page })
        .withTags(AXE_TAGS)
        .analyze();
      expect(axe.violations).toEqual([]);
    };

    // 1. Home page & independent non-government identity
    await page.goto("/");
    await expect(
      page.getByRole("heading", { level: 1, name: /Indian air defence, drawn from the record/i })
    ).toBeVisible();
    await expect(page.getByText(/Not affiliated with, endorsed by/i)).toBeVisible();
    // On phones the home exhibit is folded behind "Open the exhibit" (long phone pages).
    await openPhoneFolds(page);
    // P3: the home exhibit is a researched round on a plinth beside a 1.8 m figure.
    await expect(page.getByRole("group", { name: /on a plinth beside a 1\.8 metre figure/i })).toBeVisible();
    await assertRouteClean();

    if (testInfo.project.name === "desktop-chrome") {
      await page.screenshot({ path: testInfo.outputPath("slice1-home-desktop.png") });
    }

    // 2. Akash Dossier: variant isolation + 2D/3D toggle + click-to-load documentary media + CitationDrawer reverse media link
    await page.goto("/systems/akash");
    await openPhoneFolds(page);
    await expect(
      page.getByRole("heading", { level: 1, name: /Akash Weapon System/i })
    ).toBeVisible();
    await expect(page.getByText("5,870 mm", { exact: true })).toBeVisible();
    await page.getByRole("tab", { name: /Akash-NG/i }).click();
    await expect(page.getByText("Not publicly verified", { exact: true }).first()).toBeVisible();
    await page.getByRole("tab", { name: /Akash \(Baseline \/ Mk-1\)/i }).click();

    const launch3dBtn = page.getByRole("button", { name: /Launch 3D View/i });
    if (await launch3dBtn.isEnabled()) {
      await launch3dBtn.click();
      await expect(page.locator("canvas")).toBeVisible({ timeout: 10000 });
      await page.getByRole("button", { name: /2D Profile/i }).click();
      await expect(page.getByRole("img", { name: /Illustrative 2D exterior profile/i })).toBeVisible();
    }

    // Zero third-party iframes loaded pre-click; clicking Load Official Clip mounts youtube-nocookie iframe
    await expect(page.locator("iframe")).toHaveCount(0);
    await openFirstCardDetails(page);
    await expect(page.getByText(/What it does not prove:/i).first()).toBeVisible();
    await page.getByRole("button", { name: /Play on YouTube|Load Official Clip/i }).first().click();
    await expect(page.locator('iframe[src*="youtube-nocookie.com/embed/"]')).toHaveCount(1);

    if (testInfo.project.name === "desktop-chrome") {
      await page.screenshot({ path: testInfo.outputPath("slice1-akash-media-desktop.png"), fullPage: true });
    }

    // Unload embed cleanly before checking CitationDrawer & clean exit
    await page.getByRole("button", { name: /Unload Embed/i }).click();
    await expect(page.locator("iframe")).toHaveCount(0);

    // Open claim via media card button and verify reverse documentary media section in CitationDrawer
    // NP-13: on phones claim links sit inside the media card's folded details.
    const claimButton = page.getByRole("button", { name: /clm_akash_018/i }).first();
    if (!(await claimButton.isVisible())) {
      await openPhoneLists(page);
      const card = page.locator("article[data-playback-state]").filter({ hasText: /clm_akash_018/i }).first();
      await card.getByRole("button", { name: "Show evidence limits and provenance" }).click();
    }
    await claimButton.click();
    const drawer = page.getByRole("dialog");
    await expect(drawer).toBeVisible();
    await expect(drawer.getByRole("link", { name: /Open Primary Record/i }).first()).toBeVisible();
    await expect(drawer.getByText(/Related Documentary Media/i)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(drawer).toBeHidden();

    // Submit a correction into pending queue
    await page.locator("#cor-description").fill(
      "Automated E2E verification check confirming Slice 1 media provenance metadata."
    );
    await page.getByRole("button", { name: /Submit for Editorial Review/i }).click();
    await expect(page.getByText(/Queued as/i)).toBeVisible();
    await assertRouteClean();

    // 3. Independently Verified VL-SRSAM Dossier + Official MoD Clip + Null Spec Isolation
    await page.goto("/systems/vlsrsam");
    await openPhoneFolds(page);
    await expect(
      page.getByRole("heading", { level: 1, name: /VL-SRSAM/i })
    ).toBeVisible();
    await expect(page.getByText("Not publicly verified", { exact: true }).first()).toBeVisible();
    await expect(page.getByText(/Ministry of Defence, Government of India/i).first()).toBeVisible();
    await expect(page.locator("iframe")).toHaveCount(0);
    // VL-SRSAM Multi-System 3D Exterior & Provenance Panel Check
    await page.getByRole("button", { name: /Model Provenance/i }).click();
    await expect(page.getByText("ast_vlsrsam_3d_01")).toBeVisible();
    const vlsrsam3dBtn = page.getByRole("button", { name: /Launch 3D View/i });
    if (await vlsrsam3dBtn.isEnabled()) {
      await vlsrsam3dBtn.click();
      await expect(page.locator("canvas")).toBeVisible({ timeout: 10000 });
      await page.getByRole("button", { name: /Explode Exterior/i }).click();
      await expect(page.getByRole("button", { name: /Collapse Exterior/i })).toBeVisible();
      if (testInfo.project.name === "desktop-chrome") {
        await page.screenshot({ path: testInfo.outputPath("slice3-vlsrsam-3d-desktop.png") });
      }
      await page.getByRole("button", { name: /2D Profile/i }).click();
    }
    await assertRouteClean();
    if (testInfo.project.name === "desktop-chrome") {
      await page.screenshot({ path: testInfo.outputPath("slice1-vlsrsam-desktop.png"), fullPage: true });
    }

    // 4. Catalogue (ISS-001 scrollable-region-focusable regression check on BOTH desktop & mobile!)
    await page.goto("/catalogue");
    await expect(page.getByText(/Queued Discovery Candidates/i)).toBeVisible();
    await openPhoneLists(page);
    await expect(page.getByText(/S-400 Triumf/i).first()).toBeVisible();
    await expect(page.getByRole("link", { name: /VL-SRSAM/i }).first()).toBeVisible();
    await expect(page.getByRole("region", { name: /Queued discovery candidate SAM families table/i })).toBeVisible();
    await assertRouteClean();

    // 5. Batch 2 Dossiers: S-125 Pechora (Operation Sindoor archival photo) & Sea Cat (aligned pin + empty footage disclosure)
    await page.goto("/systems/s125-pechora");
    await openPhoneFolds(page);
    await expect(page.getByRole("heading", { level: 1, name: /S-125 Pechora/i })).toBeVisible();
    await expect(page.getByText("6,090 mm", { exact: true })).toBeVisible();
    // Slice F6 added the S-125 launcher (Vinnytsia) and SNR-125 fire-control radar stills.
    await expect(page.getByText(/Launch, Test & Documentary Media Archive \(3\)/i)).toBeVisible();
    await assertRouteClean();

    await page.goto("/systems/sea-cat");
    await openPhoneFolds(page);
    await expect(page.getByRole("heading", { level: 1, name: /Sea Cat/i })).toBeVisible();
    await expect(page.getByText("1,490 mm", { exact: true })).toBeVisible();
    await expect(page.getByText("68 kg", { exact: true }).first()).toBeVisible();
    await expect(page.getByText(/No verified public launch footage located/i)).toBeVisible();
    await assertRouteClean();

    // 6. Custom bespoke 404 for unknown/unverified dossier slugs (ISS-004)
    const notFoundResp = await page.goto("/systems/unknown-missile");
    expect(notFoundResp?.status()).toBe(404);
    await expect(
      page.getByRole("heading", { level: 1, name: /does not have a published dossier yet/i })
    ).toBeVisible();

    // 7. Timeline, Sources, Methodology (all swept with AxeBuilder!)
    await page.goto("/timeline");
    await openPhoneLists(page);
    await expect(page.getByText("2015-05-05", { exact: true })).toBeVisible();
    await expect(page.getByText("2025-03-26", { exact: true })).toBeVisible();
    await assertRouteClean();

    await page.goto("/sources");
    await openPhoneLists(page);
    await expect(page.getByText("src_cag_24_2017", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("src_pib_2115509", { exact: true }).first()).toBeVisible();
    await assertRouteClean();

    await page.goto("/methodology");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await assertRouteClean();

    // 8. Slice 2 Views: Lineage Explorer, Defence Industry Graph, Organisation Dossier, Procurement Swimlanes, & Batch 03 Dossiers
    await page.goto("/lineage");
    await expect(
      page.getByRole("heading", { level: 1, name: /^Lineage$/ })
    ).toBeVisible();
    await expect(page.getByText(/2K12 Kub \/ SA-6 \(Reported Layout\)/i)).toHaveCount(0);
    await page.getByLabel(/Include disputed \/ under-review edges/i).check();
    await expect(page.locator("svg text", { hasText: /2K12 Kub \/ SA-6 \(Reported/i })).toBeVisible();
    await page.getByRole("tab", { name: /Accessible Table/i }).click();
    await expect(
      page.getByRole("region", { name: /Verified missile lineage provenance table/i })
    ).toBeVisible();
    await assertRouteClean();
    if (testInfo.project.name === "desktop-chrome") {
      await page.screenshot({ path: testInfo.outputPath("slice2-lineage-desktop.png"), fullPage: true });
    } else {
      await page.screenshot({ path: testInfo.outputPath("slice2-lineage-mobile.png"), fullPage: true });
    }

    await page.goto("/industry");
    await expect(
      page.getByRole("heading", { level: 1, name: /Defence R&D, DPSU Production & Industry Graph/i })
    ).toBeVisible();
    await expect(page.getByText(/Exploratory Talks \/ MoU Only/i).first()).toBeVisible();
    await assertRouteClean();
    if (testInfo.project.name === "desktop-chrome") {
      await page.screenshot({ path: testInfo.outputPath("slice2-industry-desktop.png"), fullPage: true });
    }

    await page.getByRole("tab", { name: /Organisation Directory/i }).click();
    await page.getByRole("link", { name: /Bharat Dynamics Limited \(BDL\)/i }).click();
    await expect(
      page.getByRole("heading", { level: 1, name: /Bharat Dynamics Limited \(BDL\)/i })
    ).toBeVisible();
    await expect(page.getByText(/9K33 Osa/i).first()).toBeVisible();
    await assertRouteClean();

    await page.goto("/procurement");
    await expect(
      page.getByRole("heading", { level: 1, name: /^Procurement and service life$/ })
    ).toBeVisible();
    await page.getByRole("button", { name: /Event Definitions/i }).click();
    await expect(
      page.getByRole("region", { name: /Procurement Stage Definitions/i })
    ).toBeVisible();
    await openPhoneLists(page);
    await expect(page.locator("article").getByText(/Cancelled \/ Foreclosed/i).first()).toBeVisible();
    await assertRouteClean();
    if (testInfo.project.name === "desktop-chrome") {
      await page.screenshot({ path: testInfo.outputPath("slice2-procurement-desktop.png"), fullPage: true });
    }

    await page.goto("/systems/trishul");
    await openPhoneFolds(page);
    await expect(
      page.getByRole("heading", { level: 1, name: /Trishul/i })
    ).toBeVisible();
    await expect(page.getByText("Cancelled or closed", { exact: false })).toBeVisible();
    await expect(page.getByText("3,000 mm", { exact: true })).toBeVisible();
    await assertRouteClean();
    if (testInfo.project.name === "desktop-chrome") {
      await page.screenshot({ path: testInfo.outputPath("slice2-trishul-desktop.png"), fullPage: true });
    }

    await page.goto("/systems/9k33-osa");
    await openPhoneFolds(page);
    await expect(
      page.getByRole("heading", { level: 1, name: /9K33 Osa/i })
    ).toBeVisible();
    await expect(page.getByText("128 kg", { exact: true }).first()).toBeVisible();
    await assertRouteClean();

    // 8B. Slice 3 Views: Source Conflicts Explorer, Conflict Detail Audit Trail, & Evidence Coverage Dashboard
    await page.goto("/conflicts");
    await expect(
      page.getByRole("heading", { level: 1, name: /^Where sources disagree$/ })
    ).toBeVisible();
    await page.locator("#conflict-search").fill("Armenia");
    await expect(page.getByText("CNF-AKASH-03", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: /Reset Filters/i }).click();
    await assertRouteClean();
    if (testInfo.project.name === "desktop-chrome") {
      await page.screenshot({ path: testInfo.outputPath("slice3-conflicts-desktop.png"), fullPage: true });
    }

    await page.goto("/conflicts/CNF-AKASH-01");
    await expect(page.getByText("Side A · 2014 Retrospective Commissioning Date")).toBeVisible();
    await expect(page.getByText("Side B · 10 July 2015 Formal Induction Ceremony")).toBeVisible();
    await expect(page.getByText("Disposition History & Workflow Audit Log")).toBeVisible();
    await assertRouteClean();
    if (testInfo.project.name === "desktop-chrome") {
      await page.screenshot({ path: testInfo.outputPath("slice3-conflict-detail-desktop.png"), fullPage: true });
    }

    await page.goto("/evidence/coverage");
    await expect(
      page.getByRole("heading", { level: 1, name: /Evidence Coverage & Completeness Dashboard/i })
    ).toBeVisible();
    await expect(page.getByText("2026.11.v1").first()).toBeVisible();
    await expect(page.getByText("1 · Completeness Band").first()).toBeVisible();
    await expect(page.getByText("2 · Evidence Confidence").first()).toBeVisible();
    await expect(page.getByText("3 · Source Quality").first()).toBeVisible();
    await expect(page.getByText("4 · Audit Freshness").first()).toBeVisible();
    await page.locator("#coverage-system").selectOption("sys_trishul");
    await expect(
      page.getByRole("region", { name: /Trishul.*14-dimension coverage matrix/i })
    ).toBeVisible();
    await assertRouteClean();
    if (testInfo.project.name === "desktop-chrome") {
      await page.screenshot({ path: testInfo.outputPath("slice3-coverage-desktop.png"), fullPage: true });
    } else {
      await page.screenshot({ path: testInfo.outputPath("slice3-coverage-mobile.png"), fullPage: true });
    }

    if (testInfo.project.name === "desktop-chrome") {
      // Ignore the expected 404 console resource warning triggered specifically when testing /systems/unknown-missile
      const unexpectedErrors = consoleErrors.filter(
        (e) => !e.includes("status of 404")
      );
      expect(unexpectedErrors).toEqual([]);
    }
  });

  test("covers Slice 4 countries, safe map, research-gaps heatmaps, dataset SHA-256 checksums, Batch 04-05 dossiers & assistant with full WCAG 2.2 AA sweeps", async ({
    page,
  }, testInfo) => {
    test.setTimeout(150_000);
    const consoleErrors: string[] = [];
    page.on("pageerror", (err) => consoleErrors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    const assertRouteClean = async () => {
      const noOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth
      );
      expect(noOverflow).toBe(true);
      const axe = await new AxeBuilder({ page })
        .withTags(AXE_TAGS)
        .analyze();
      expect(axe.violations).toEqual([]);
    };

    // 8C. Slice 4 Views: Global Country Profiles & Safe Map, ResearchGap Heatmap, Dataset Checksums & Batch 04-05 Dossiers
    await page.goto("/countries");
    await expect(
      page.getByRole("heading", { level: 1, name: /^Countries$/ })
    ).toBeVisible();
    await page.getByRole("button", { name: /United States \(1\)/i }).click();
    await expect(page.getByRole("heading", { level: 3, name: "United States" })).toBeVisible();
    await assertRouteClean();
    if (testInfo.project.name === "desktop-chrome") {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: testInfo.outputPath("slice4-countries-desktop.png"), fullPage: true });
    }

    await page.getByRole("link", { name: /Open Country Dossier & Gaps/i }).click();
    await expect(page.getByRole("heading", { level: 1, name: "United States" })).toBeVisible();
    await expect(page.getByText(/MIM-104 Patriot \(US Comparative Benchmark\)/i)).toBeVisible();
    await assertRouteClean();

    await page.goto("/countries/india");
    await expect(page.getByRole("heading", { level: 1, name: "India" })).toBeVisible();
    await expect(page.getByText(/APJ Abdul Kalam Island/i).first()).toBeVisible();
    await assertRouteClean();

    await page.goto("/research-gaps");
    await expect(
      page.getByRole("heading", { level: 1, name: /^Research gaps$/ })
    ).toBeVisible();
    await page.getByRole("tab", { name: /Category × Decade Heatmap/i }).click();
    await expect(
      page.getByRole("region", { name: /Category by decade research coverage matrix/i })
    ).toBeVisible();
    await page.getByLabel("Filter gaps by reason code").selectOption("public_information_limited");
    await expect(page.getByText("GAP-IND-SPECS-01")).toBeVisible();
    await assertRouteClean();
    if (testInfo.project.name === "desktop-chrome") {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: testInfo.outputPath("slice4-gaps-desktop.png"), fullPage: true });
    } else {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: testInfo.outputPath("slice4-gaps-mobile.png"), fullPage: true });
    }

    await page.goto("/datasets");
    await expect(
      page.getByRole("heading", { level: 1, name: /Versioned Public Dataset Releases & Manifests/i })
    ).toBeVisible();
    await page.getByRole("link", { name: /Inspect Manifest & SHA-256/i }).first().click();
    await expect(
      page.getByRole("heading", { level: 1, name: /Release Manifest/i })
    ).toBeVisible();
    await expect(
      page.getByRole("region", { name: /Dataset release file checksums and downloads/i })
    ).toBeVisible();
    await expect(page.getByText("research_gaps").first()).toBeVisible();
    await assertRouteClean();
    if (testInfo.project.name === "desktop-chrome") {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: testInfo.outputPath("slice4-datasets-desktop.png"), fullPage: true });
    }

    await page.goto("/systems/barak-8");
    await openPhoneFolds(page);
    await expect(page.getByRole("heading", { level: 1, name: /Barak-8/i })).toBeVisible();
    await page.getByRole("tab", { name: /MR-SAM/i }).click();
    await expect(page.getByText("70 km", { exact: true }).first()).toBeVisible();
    await assertRouteClean();

    await page.goto("/systems/project-kusha");
    await openPhoneFolds(page);
    await expect(page.getByRole("heading", { level: 1, name: /Project Kusha/i })).toBeVisible();
    await expect(page.getByText("Not publicly verified", { exact: true }).first()).toBeVisible();
    await assertRouteClean();

    // 9. Research Assistant: Supported -> Abstention -> Refusal + VL-SRSAM
    await page.goto("/assistant");
    await page.getByRole("button", { name: /Baseline Range & Altitude/i }).click();
    await expect(page.getByText(/Response State: answered/i)).toBeVisible();
    await expect(page.getByText(/4\.5 km to 25 km/).first()).toBeVisible();

    await page.getByRole("button", { name: /VL-SRSAM 2025 Naval Trial/i }).click();
    await expect(page.getByText(/Near-Boundary-Low Altitude/).first()).toBeVisible();
    await expect(page.getByText(/Response State: answered/i)).toBeVisible();

    await page.getByRole("button", { name: /Abstention Test: Akash-NG Warhead/i }).click();
    await expect(page.getByText(/Response State: abstained/i)).toBeVisible();

    await page.getByRole("button", { name: /Policy Refusal Test: Live Coordinates/i }).click();
    await expect(page.getByText(/Response State: refused policy/i)).toBeVisible();
    await assertRouteClean();

    if (testInfo.project.name === "desktop-chrome") {
      expect(consoleErrors).toEqual([]);
    }
  });

  test("covers Slice 5 multilingual EN/HI glossary, kiosk-safe museum trails, and RBAC editorial shell with full WCAG 2.2 AA sweeps", async ({
    page,
  }, testInfo) => {
    test.setTimeout(150_000);
    const consoleErrors: string[] = [];
    page.on("pageerror", (err) => consoleErrors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    const assertRouteClean = async () => {
      const noOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth
      );
      expect(noOverflow).toBe(true);
      const axe = await new AxeBuilder({ page })
        .withTags(AXE_TAGS)
        .analyze();
      expect(axe.violations).toEqual([]);
    };

    // 10. Multilingual EN/HI Glossary: transliteration search & machine_draft fallback separation
    await page.goto("/glossary");
    await expect(
      page.getByRole("heading", { level: 1, name: /Multilingual Air-Defence Glossary/i })
    ).toBeVisible();
    await page.locator("#glossary-search").fill("satah se hawa");
    await expect(page.getByText("Surface-to-Air Missile (SAM)")).toBeVisible();
    await page.locator("#glossary-search").fill("");
    await page.getByRole("tab", { name: /Hindi/i }).click();
    await expect(page.getByText(/Canonical EN Fallback \(HI Review Pending\)/i).first()).toBeVisible();
    await assertRouteClean();
    if (testInfo.project.name === "desktop-chrome") {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: testInfo.outputPath("slice5-glossary-desktop.png"), fullPage: true });
    }

    await page.goto("/glossary/gls_hypergolic");
    await expect(
      page.getByRole("heading", { level: 1, name: /Hypergolic Liquid Propellant/i })
    ).toBeVisible();
    await expect(page.getByText(/No approved secondary-language translation published yet/i)).toBeVisible();
    await assertRouteClean();

    // 11. Curated Museum Trails Directory + Kiosk Mode (Zero Autoplay, No-WebGL & Isolation)
    await page.goto("/museum/trails");
    await expect(
      page.getByRole("heading", { level: 1, name: /Curated Museum Trails Directory/i })
    ).toBeVisible();
    await assertRouteClean();

    await page.goto("/museum");
    await expect(
      page.getByRole("heading", { level: 1, name: /Interactive Museum & Classroom Mode/i })
    ).toBeVisible();
    await expect(page.locator("iframe")).toHaveCount(0);
    await page.getByRole("button", { name: /No-WebGL Mode/i }).click();
    await expect(page.getByRole("button", { name: /Low-Bandwidth \/ No-WebGL ON/i })).toBeVisible();
    await page.getByRole("button", { name: /Next Step/i }).click();
    await expect(page.getByText(/Step 2 of/i)).toBeVisible();
    await page.getByRole("button", { name: /Kiosk Display/i }).click();
    const kioskDialog = page.getByRole("dialog");
    await expect(kioskDialog).toBeVisible();
    await expect(kioskDialog.locator('a[href^="/editorial"]')).toHaveCount(0);
    await page.getByRole("button", { name: /Reset Session/i }).click();
    await expect(page.getByText(/Exhibit session reset to Step 1/i)).toBeVisible();
    await page.getByRole("button", { name: /Exit Kiosk/i }).click();
    await assertRouteClean();
    if (testInfo.project.name === "desktop-chrome") {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: testInfo.outputPath("slice5-museum-desktop.png"), fullPage: true });
    } else {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: testInfo.outputPath("slice5-museum-mobile.png"), fullPage: true });
    }

    // 12. Protected Editorial RBAC Workspace renders clean gate with zero leaked private queues
    await page.goto("/editorial");
    await expect(
      page.getByRole("heading", { level: 1, name: /Editorial Governance & Quarantine Workspace/i })
    ).toBeVisible();
    await assertRouteClean();

    // 13. Slice 6 ML Research Lab, Section 12.4 Disclaimer, Release Changelog Diffs & Batch 06 Dossiers
    await page.goto("/research-lab");
    await expect(
      page.getByRole("heading", { level: 1, name: /ML Research Lab, Model Cards & Release Diffs/i })
    ).toBeVisible();
    await expect(
      page.getByText(/Educational schematic only\. Not a physical, aerodynamic, guidance, targeting or operational simulation\./i)
    ).toBeVisible();
    await expect(page.getByText(/atlas-procedural-silhouette-mlp-v1/i)).toBeVisible();
    await assertRouteClean();
    if (testInfo.project.name === "desktop-chrome") {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: testInfo.outputPath("slice6-research-lab-desktop.png"), fullPage: true });
    } else {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: testInfo.outputPath("slice6-research-lab-mobile.png"), fullPage: true });
    }

    await page.getByRole("tab", { name: /Dedupe & Air-Defence Tiers/i }).click();
    await expect(
      page.getByRole("heading", { name: /Conceptual Non-Operational Air-Defence Taxonomy Diagram/i })
    ).toBeVisible();
    await assertRouteClean();

    await page.getByRole("tab", { name: /Link Health & Correction Log/i }).click();
    await expect(
      page.getByRole("heading", { name: /PII-Sanitized Public Correction Log/i })
    ).toBeVisible();
    await assertRouteClean();

    await page.goto("/datasets");
    await expect(
      page.getByRole("heading", { name: /What Changed Between Releases\?/i })
    ).toBeVisible();
    await assertRouteClean();

    for (const slug of ["vl-shtil", "barak-1", "2k22-tunguska", "strela-igla-manpads"]) {
      await page.goto(`/systems/${slug}`);
      await openPhoneFolds(page);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await assertRouteClean();
    }

    // 14. Slice 7 Documentary Media Archive (/media) & Side-by-Side Compare (/compare)
    await page.goto("/media");
    await expect(
      page.getByRole("heading", { level: 1, name: /Official Launch Videos, Trial Stills & Rights Registry/i })
    ).toBeVisible();
    await expect(page.locator("iframe")).toHaveCount(0);
    await openFirstCardDetails(page);
    await expect(page.getByText(/Last Checked:/i).first()).toBeVisible();
    await page.getByRole("button", { name: /Play on YouTube|Load Official Clip/i }).first().click();
    await expect(page.locator('iframe[src*="youtube-nocookie.com/embed/"]')).toHaveCount(1);
    await page.getByRole("button", { name: /Unload Embed/i }).click();
    await expect(page.locator("iframe")).toHaveCount(0);
    await assertRouteClean();
    if (testInfo.project.name === "desktop-chrome") {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: testInfo.outputPath("slice7-media-desktop.png"), fullPage: true });
    } else {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: testInfo.outputPath("slice7-media-mobile.png"), fullPage: true });
    }

    await page.goto("/compare");
    await expect(
      page.getByRole("heading", { level: 1, name: /^Compare systems$/ })
    ).toBeVisible();
    await expect(page.getByRole("note")).toContainText("Not publicly verified");
    await expect(page.getByText("5,870 mm", { exact: true }).first()).toBeVisible();
    await page.locator("#cmp-var-sys_barak_8").selectOption("var_barak8_mrsam");
    await expect(page.getByText("70 km", { exact: true }).first()).toBeVisible();
    await assertRouteClean();
    if (testInfo.project.name === "desktop-chrome") {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: testInfo.outputPath("slice7-compare-desktop.png"), fullPage: true });
    } else {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: testInfo.outputPath("slice7-compare-mobile.png"), fullPage: true });
    }

    // 15. Slice 8 Complete Master Features: /technology, /operational-history, Classroom Exercises, /contribute & Batch 08 / Comparators
    await page.goto("/technology");
    await expect(
      page.getByRole("heading", { level: 1, name: /How SAM Guidance, Sensors, Launchers/i })
    ).toBeVisible();
    await expect(
      page.getByText(/Educational schematic only\. Not a physical, aerodynamic, guidance, targeting or operational simulation\./i)
    ).toBeVisible();
    await page.getByRole("tab", { name: /Phase 03 · Launch Posture/i }).click();
    await expect(page.getByText(/Vertical VLS, Canister Rail, TELAR, or Portable Tube/i).first()).toBeVisible();
    await expect(page.getByRole("region", { name: /Adjacent and excluded air defence categories table/i })).toBeVisible();
    await assertRouteClean();
    if (testInfo.project.name === "desktop-chrome") {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: testInfo.outputPath("slice8-technology-desktop.png"), fullPage: true });
    } else {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: testInfo.outputPath("slice8-technology-mobile.png"), fullPage: true });
    }

    await page.goto("/operational-history");
    await expect(
      page.getByRole("heading", { level: 1, name: /Six Decades of Exercises, Crises/i })
    ).toBeVisible();
    await expect(page.getByText(/Operation SINDOOR/i).first()).toBeVisible();
    await expect(page.getByText(/CNF-S75-01/i).first()).toBeVisible();
    await assertRouteClean();
    if (testInfo.project.name === "desktop-chrome") {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: testInfo.outputPath("slice8-op-history-desktop.png"), fullPage: true });
    }

    await page.goto("/museum");
    await expect(
      page.getByRole("heading", { name: /Primary Source Interpretation & Conflict Verification Exercises/i })
    ).toBeVisible();
    await page.getByRole("button", { name: /Record the Dec 2020 clearance/i }).click();
    await expect(page.getByText(/Score: 1 \/ 4/i)).toBeVisible();
    await assertRouteClean();

    await page.goto("/contribute");
    await expect(
      page.getByRole("heading", { level: 1, name: /Contribute Oral Histories or Archival Leads/i })
    ).toBeVisible();
    await assertRouteClean();
    if (testInfo.project.name === "desktop-chrome") {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: testInfo.outputPath("slice8-contribute-desktop.png"), fullPage: true });
    } else {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: testInfo.outputPath("slice8-contribute-mobile.png"), fullPage: true });
    }

    for (const slug of [
      "2k12-kub-kvadrat",
      "9k35-strela-10",
      "osa-m",
      "mim-104-patriot",
      "sampt-aster-30",
      "hq-9",
    ]) {
      await page.goto(`/systems/${slug}`);
      await openPhoneFolds(page);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await assertRouteClean();
    }

    await page.goto("/systems/mim-104-patriot");
    await openPhoneFolds(page);
    await expect(page.getByText(/Global Comparative Benchmark Only \(NOT in Indian Service\)/i)).toBeVisible();

    if (testInfo.project.name === "desktop-chrome") {
      expect(consoleErrors).toEqual([]);
    }
  });
});
