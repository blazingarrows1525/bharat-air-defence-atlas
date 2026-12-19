import { expect, test } from "@playwright/test";
import { openPhoneFolds } from "./helpers/phone-folds";

/**
 * P2-5: the model sound's label says what shapes this round's sound (its motor record or the
 * class default, machinery, site echoes) and names any sibling round it cannot be told apart from.
 */
async function modelSound(page: import("@playwright/test").Page, slug: string) {
  await page.goto(`/systems/${slug}`);
  await openPhoneFolds(page);
  const sim = page.locator('section[aria-labelledby="launch-simulation"]');
  await sim.getByRole("group", { name: "Sound" }).getByRole("button", { name: "Model sound" }).click();
  return sim;
}

test.describe("P2-5: a sound for each round", () => {
  test("Akash Mk-1's sound follows its ramjet record", async ({ page }) => {
    const sim = await modelSound(page, "akash");
    // P3: the launch-signature note cites the same record, so match the sound sentence itself.
    await expect(sim.getByText(/with integral rocket-ramjet, per its airframe record/)).toBeVisible();
    await expect(sim.getByText(/the echoes follow the .+ setting; both are illustrative/)).toBeVisible();
  });

  test("the roar is built from the openly licensed recordings once they load", async ({ page }) => {
    const wavs: number[] = [];
    page.on("response", (r) => {
      if (r.url().includes("/simulator/sound/") && r.url().endsWith(".wav")) wavs.push(r.status());
    });
    const sim = await modelSound(page, "akash");
    await sim.getByRole("button", { name: "Launch", exact: true }).click();
    await expect(sim.getByText(/KSR-III launch heard from the ground \(KARI, CC BY 3\.0\).*NASA Goddard, public domain/)).toBeVisible({ timeout: 20_000 });
    expect(wavs).toEqual([200, 200]);
    await expect(sim.getByText(/It is not a recording of this missile\./)).toBeVisible();
  });

  test("rounds with no documented difference say only an illustrative character sets them apart", async ({ page }) => {
    // P3: every round now has a sound of its own; where the records match (9M33M2 and 9M33M3),
    // the page says the difference is an illustrative character, not evidence.
    const sim = await modelSound(page, "9k33-osa");
    await expect(sim.getByText(/records document no difference between this round and 9M33M/)).toBeVisible();
  });
});
