import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { openPhoneFolds } from "./helpers/phone-folds";

const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

test.describe("Slice F8: launch sound, original recordings and graphics controls", () => {
  test("VSHORADS offers model sound and its verified original recording, synced to the launch", async ({ page }) => {
    await page.goto("/systems/vshorads");
    await openPhoneFolds(page);
    const sim = page.locator('section[aria-labelledby="launch-simulation"]');
    const sound = sim.getByRole("group", { name: "Sound" });
    await expect(sound.getByRole("button", { name: "Off" })).toHaveAttribute("aria-pressed", "true");
    await expect(sound.getByRole("button", { name: "Model sound" })).toBeEnabled();
    await expect(sound.getByRole("button", { name: "Original recording" })).toBeEnabled();

    // The fact sheet and the video card state the measured soundtrack verdict.
    await expect(page.getByRole("heading", { name: "Launch sound" })).toBeVisible();
    await expect(page.getByText(/Natural sound, launch heard at 0\.98 s/)).toBeVisible();
    await expect(page.getByText("Sound: natural sound of the launch, heard at 0:01.0")).toBeVisible();

    await sound.getByRole("button", { name: "Original recording" }).click();
    const player = sim.locator("figure").filter({ hasText: "Original recording, natural sound" });
    await expect(player).toBeVisible();
    await expect(player.locator("video")).toHaveAttribute("src", /^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/.+\.webm$/);

    const axe = await new AxeBuilder({ page }).include('section[aria-labelledby="launch-simulation"]').withTags(AXE_TAGS).analyze();
    expect(axe.violations).toEqual([]);
  });

  test("model sound runs for a missile without a recording and reports distance and delay", async ({ page }) => {
    await page.goto("/systems/barak-8");
    await openPhoneFolds(page);
    const sim = page.locator('section[aria-labelledby="launch-simulation"]');
    const sound = sim.getByRole("group", { name: "Sound" });
    await expect(sound.getByRole("button", { name: "Original recording" })).toBeDisabled();
    await expect(sim.getByText(/No openly licensed recording with this missile's own launch sound was located/)).toBeVisible();

    await sound.getByRole("button", { name: "Model sound" }).click();
    await expect(sound.getByRole("button", { name: "Model sound" })).toHaveAttribute("aria-pressed", "true");
    await expect(sim.getByLabel("Volume")).toBeVisible();
    await sim.getByRole("button", { name: "Launch", exact: true }).click();
    await expect(sim.getByText(/away, heard \d+\.\d s late|Riding with the missile/)).toBeVisible({ timeout: 15_000 });

    await expect(sim.getByRole("group", { name: "Graphics quality" }).getByRole("button", { name: /Cinematic|Standard/ }).first()).toBeVisible();
    const axe = await new AxeBuilder({ page }).include('section[aria-labelledby="launch-simulation"]').withTags(AXE_TAGS).analyze();
    expect(axe.violations).toEqual([]);
  });

  test("the Akash clip is labelled as music and never offered as launch sound", async ({ page }) => {
    await page.goto("/systems/akash");
    await openPhoneFolds(page);
    // NP-13: on phones the clip list opens with "Show all".
    const showAllClips = page.getByRole("button", { name: /^Show all \d+ clips$/ });
    if (await showAllClips.isVisible()) await showAllClips.click();
    await expect(page.getByText("Sound: music soundtrack, not the launch sound")).toBeVisible();
    const sim = page.locator('section[aria-labelledby="launch-simulation"]');
    await expect(sim.getByRole("group", { name: "Sound" }).getByRole("button", { name: "Original recording" })).toBeDisabled();
  });
});
