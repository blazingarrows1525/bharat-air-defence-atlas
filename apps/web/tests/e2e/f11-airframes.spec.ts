import { expect, test } from "@playwright/test";

/**
 * Slice F11: researched exteriors. Each missile type has its own exhibit built from its airframe
 * spec, a text list of what is shown and how it is known, a to-scale 2D profile, and the same
 * airframe in the launch simulator. Desktop project only.
 */
test.beforeEach(({}, testInfo) => {
  test.skip(testInfo.project.name !== "desktop-chrome", "3D exhibit checks run once");
});

test.describe("Slice F11: per-type exterior exhibits", () => {
  test("the 3D exhibit switches between missile types and lists each feature with its basis", async ({ page }) => {
    await page.goto("/systems/strela-igla-manpads");
    await page.getByRole("button", { name: /Launch 3D View/i }).click();
    const viewer = page.locator('section[aria-label$="exterior visualiser"]');
    await expect(viewer.locator("canvas")).toBeVisible({ timeout: 15_000 });
    const types = viewer.getByRole("group", { name: "Missile type" });
    await types.getByRole("button", { name: "9M39 (Igla)", exact: true }).click();
    await expect(types.getByRole("button", { name: "9M39 (Igla)", exact: true })).toHaveAttribute("aria-pressed", "true");
    const features = viewer.getByRole("list", { name: "Exterior features" });
    await expect(features).toContainText("Slender aerodynamic spike ahead of the nose");
    await expect(features).toContainText("a small eject motor pushes it clear before the flight motor lights");
    await expect(features.getByText("cited").first()).toBeVisible();
    await expect(viewer.getByText(/Procedural exterior of the 9M39 \(Igla\): 1\.64 m long \(cited\), 72 mm in diameter \(cited\)/)).toBeVisible();
    await expect(viewer.getByRole("link", { name: /educational manual/i })).toHaveAttribute("href", /portal\.tpu\.ru/);
  });

  test("an unresearched round says its shape is class-typical", async ({ page }) => {
    await page.goto("/systems/hq-9");
    await page.getByRole("button", { name: /Launch 3D View/i }).click();
    const viewer = page.locator('section[aria-label$="exterior visualiser"]');
    // Slice S2: the reason replaces the generic line (every HQ-9 photograph shows sealed canisters).
    await expect(viewer.getByText(/Its shape is class-typical, not this round's: Every openly licensed HQ-9 photograph found shows sealed canisters/)).toBeVisible();
    await expect(viewer.getByText("class-typical", { exact: true }).first()).toBeVisible();
  });

  test("the 2D profile draws the selected round to scale", async ({ page }) => {
    await page.goto("/systems/akash");
    const viewer = page.locator('section[aria-label$="exterior visualiser"]');
    await expect(viewer.getByRole("img", { name: /Illustrative 2D exterior profile of the Akash Mk-1, drawn to scale/ })).toBeVisible();
    // S11: the drawn length names the claim it rests on.
    await expect(viewer.getByText("5.87 m · clm_akash_011")).toBeVisible();
    await expect(viewer.getByText("4 air intakes along the body")).toBeVisible();
  });

  test("the launch simulator flies the round's own airframe without errors", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/systems/sampt-aster-30");
    const sim = page.locator('section[aria-labelledby="launch-simulation"]');
    await sim.getByRole("button", { name: "Open 3D launch stage" }).click();
    await expect(sim.locator("canvas[data-engine]").first()).toBeVisible({ timeout: 15_000 });
    await sim.getByRole("button", { name: "Launch", exact: true }).click();
    await expect(sim.getByText(/^T\+\d/).first()).toBeVisible();
    await page.waitForTimeout(2500);
    expect(errors).toEqual([]);
  });
});
