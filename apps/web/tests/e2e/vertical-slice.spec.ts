import path from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const scratchDir =
  "C:\\Users\\ASUS\\.gemini\\antigravity\\brain\\43f92667-8309-459f-a5b5-14bd4af50f74\\scratch";

test.describe("Bharat Air Defence Atlas - Release 1 Vertical Slice E2E & A11y", () => {
  test("passes vertical slice journeys, citation click-through, 3D/2D viewer, assistant, and correction queue", async ({
    page,
  }, testInfo) => {
    const consoleErrors: string[] = [];
    page.on("pageerror", (err) => consoleErrors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    // 1. Home page & independent identity + a11y + zero horizontal overflow
    await page.goto("/");
    await expect(
      page.getByRole("heading", { level: 1, name: /Indian SAM history, verified claim by claim/i })
    ).toBeVisible();
    await expect(page.getByText(/Not affiliated with, endorsed by/i)).toBeVisible();
    await expect(page.getByRole("img", { name: /Illustrative 2D exterior profile/i })).toBeVisible();

    const homeOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth
    );
    expect(homeOverflow).toBe(true);

    if (testInfo.project.name === "desktop-chrome") {
      await page.screenshot({ path: path.join(scratchDir, "home-desktop.png") });
    }

    const homeAxe = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(homeAxe.violations).toEqual([]);

    // 2. Navigate to Akash Dossier
    await page.goto("/systems/akash");
    await expect(
      page.getByRole("heading", { level: 1, name: /Akash Weapon System/i })
    ).toBeVisible();

    // Check variant isolation: Mk-1 has 5,870 mm; Akash-NG has Not publicly verified
    await expect(page.getByText("5,870 mm", { exact: true })).toBeVisible();
    await page.getByRole("tab", { name: /Akash-NG/i }).click();
    await expect(page.getByText("Not publicly verified", { exact: true }).first()).toBeVisible();

    // Switch back to Mk-1, verify 2D Profile, and also test Launch 3D View if WebGL enabled
    await page.getByRole("tab", { name: /Akash \(Baseline \/ Mk-1\)/i }).click();
    await expect(page.getByRole("img", { name: /Illustrative 2D exterior profile/i })).toBeVisible();

    const launch3dBtn = page.getByRole("button", { name: /Launch 3D View/i });
    if (await launch3dBtn.isEnabled()) {
      await launch3dBtn.click();
      await expect(page.locator("canvas")).toBeVisible({ timeout: 10000 });
      await page.getByRole("button", { name: /2D Profile/i }).click();
      await expect(page.getByRole("img", { name: /Illustrative 2D exterior profile/i })).toBeVisible();
    }

    if (testInfo.project.name === "desktop-chrome") {
      await page.screenshot({ path: path.join(scratchDir, "akash-dossier-desktop.png") });
    }

    // Click Inspect Evidence -> CitationDrawer opens -> Escape closes
    await page.getByRole("button", { name: /Inspect Evidence/i }).first().click();
    const drawer = page.getByRole("dialog");
    await expect(drawer).toBeVisible();
    await expect(drawer.getByRole("link", { name: /Open Primary Record/i })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(drawer).toBeHidden();

    // Submit a correction into pending queue
    await page.locator("#cor-description").fill(
      "Automated E2E verification check confirming BDL Akash page metadata date."
    );
    await page.getByRole("button", { name: /Submit for Editorial Review/i }).click();
    await expect(page.getByText(/Queued as/i)).toBeVisible();

    const dossierOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth
    );
    expect(dossierOverflow).toBe(true);

    const dossierAxe = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(dossierAxe.violations).toEqual([]);

    // 3. Catalogue & Candidate Scope Register + Batch 2 Dossiers
    await page.goto("/catalogue");
    await expect(page.getByText(/Queued Discovery Candidates/i)).toBeVisible();
    await expect(page.getByText(/S-400 Triumf/i).first()).toBeVisible();
    await expect(page.getByRole("link", { name: /S-125 Pechora/i }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: /Sea Cat/i }).first()).toBeVisible();

    await page.goto("/systems/s125-pechora");
    await expect(page.getByRole("heading", { level: 1, name: /S-125 Pechora/i })).toBeVisible();
    await expect(page.getByText("6,090 mm", { exact: true })).toBeVisible();
    await page.getByRole("tab", { name: /Digitised Pechora/i }).click();
    await expect(page.getByText("Not publicly verified", { exact: true }).first()).toBeVisible();

    await page.goto("/systems/sea-cat");
    await expect(page.getByRole("heading", { level: 1, name: /Sea Cat/i })).toBeVisible();
    await expect(page.getByText("1,490 mm", { exact: true })).toBeVisible();
    await expect(page.getByText("68 kg", { exact: true })).toBeVisible();
    const seaCatAxe = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(seaCatAxe.violations).toEqual([]);

    // 4. Timeline & Sources
    await page.goto("/timeline");
    await expect(page.getByText("2015-05-05", { exact: true })).toBeVisible();
    await page.goto("/sources");
    await expect(page.getByText("src_cag_24_2017", { exact: true }).first()).toBeVisible();

    // 5. Research Assistant: Supported -> Abstention -> Refusal
    await page.goto("/assistant");
    await page.getByRole("button", { name: /Baseline Range & Altitude/i }).click();
    await expect(page.getByText(/Response State: answered/i)).toBeVisible();
    await expect(page.getByText(/4\.5 km to 25 km/).first()).toBeVisible();

    await page.getByRole("button", { name: /Abstention Test: Akash-NG Warhead/i }).click();
    await expect(page.getByText(/Response State: abstained/i)).toBeVisible();

    await page.getByRole("button", { name: /Policy Refusal Test: Live Coordinates/i }).click();
    await expect(page.getByText(/Response State: refused policy/i)).toBeVisible();

    const assistantAxe = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(assistantAxe.violations).toEqual([]);

    if (testInfo.project.name === "desktop-chrome") {
      expect(consoleErrors).toEqual([]);
    } else {
      const mobileAssistantOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth
      );
      expect(mobileAssistantOverflow).toBe(true);
    }
  });
});
