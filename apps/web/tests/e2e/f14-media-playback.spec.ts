import { expect, test, type Page } from "@playwright/test";
import { openPhoneFolds } from "./helpers/phone-folds";

/**
 * Slice F14: at most one documentary player is live anywhere in the app. Starting clip B stops
 * clip A at once; the latest request wins; leaving the page stops playback; a failed load clears
 * the slot. Third-party hosts are stubbed so the tests are deterministic and offline-safe.
 */

const YT_IFRAME = 'iframe[src*="youtube-nocookie.com/embed/"]';
const COMMONS_VIDEO = /^https:\/\/upload\.wikimedia\.org\/.+\.(webm|ogv|mp4)$/;

/** YouTube answers with a blank page; Commons video requests stay pending (no load, no error) unless `failVideo`. */
async function stubPlayers(page: Page, { failVideo = false } = {}) {
  await page.route(/^https:\/\/www\.youtube-nocookie\.com\//, (route) =>
    route.fulfill({ status: 200, contentType: "text/html", body: "<!doctype html><title>stub</title>" })
  );
  await page.route(COMMONS_VIDEO, (route) => (failVideo ? route.abort() : undefined));
}

/** Documentary cards (the simulator's recording player is not one of them). */
const cards = (page: Page) => page.locator("article[data-playback-state]");
const activeCards = (page: Page) => page.locator('article[data-playback-state="active"]');

/** NP-13: on phones a dossier lists its first clips; open them all so any clip can be played. */
async function openClips(page: Page) {
  const showAll = page.getByRole("button", { name: /^Show all \d+ clips$/ });
  if (await showAll.isVisible()) await showAll.click();
}

test.describe("Slice F14: one documentary player at a time", () => {
  test("starting clip B stops clip A, and rapid requests leave only the latest", async ({ page }) => {
    await stubPlayers(page);
    await page.goto("/media");
    // Phones show the first three videos (long phone pages); open them all.
    const allVideos = page.getByRole("button", { name: /^Show all \d+ videos$/ });
    if (await allVideos.isVisible()) await allVideos.click();
    const playName = /Play on YouTube/i;
    const ids = await cards(page)
      .filter({ has: page.getByRole("button", { name: playName }) })
      .evaluateAll((els) => els.map((el) => el.id));
    expect(ids.length).toBeGreaterThanOrEqual(4);
    const [a, b, c, d] = ids;
    const playIn = (id: string) => page.locator(`#${id}`).getByRole("button", { name: playName });
    const iframeIn = (id: string) => page.locator(`#${id} ${YT_IFRAME}`);

    await playIn(a!).click();
    await expect(iframeIn(a!)).toHaveCount(1);

    await playIn(b!).click();
    await expect(iframeIn(b!)).toHaveCount(1);
    await expect(iframeIn(a!)).toHaveCount(0);
    await expect(page.locator(YT_IFRAME)).toHaveCount(1);

    // Two clicks in quick succession: only the last clip may remain.
    await playIn(c!).click({ noWaitAfter: true });
    await playIn(d!).click();
    await expect(iframeIn(d!)).toHaveCount(1);
    await expect(iframeIn(c!)).toHaveCount(0);
    await expect(page.locator(YT_IFRAME)).toHaveCount(1);
    await expect(activeCards(page)).toHaveCount(1);
  });

  test("a native Commons video and a YouTube clip exclude each other, by mouse and keyboard", async ({ page }) => {
    await stubPlayers(page);
    await page.goto("/systems/akash");
    await openPhoneFolds(page);
    await openClips(page);
    const native = page.getByRole("button", { name: "Play launch footage" }).first();
    await native.click();
    const video = page.locator("article[data-playback-state] video");
    await expect(video).toHaveCount(1);
    await expect(video).toHaveAttribute("src", COMMONS_VIDEO);

    // Start a YouTube clip from the keyboard: the native player is removed (its playback ends with it).
    const yt = page.getByRole("button", { name: /Play on YouTube/i }).first();
    await yt.focus();
    await page.keyboard.press("Enter");
    await expect(page.locator(YT_IFRAME)).toHaveCount(1);
    await expect(video).toHaveCount(0);
    await expect(activeCards(page)).toHaveCount(1);

    // And back again.
    await page.getByRole("button", { name: "Play launch footage" }).first().click();
    await expect(video).toHaveCount(1);
    await expect(page.locator(YT_IFRAME)).toHaveCount(0);
    expect(await video.evaluate((v: HTMLVideoElement) => v.isConnected)).toBe(true);
  });

  test("Unload frees the slot without starting anything else", async ({ page }) => {
    await stubPlayers(page);
    await page.goto("/media");
    await page.getByRole("button", { name: /Play on YouTube/i }).first().click();
    await expect(activeCards(page)).toHaveCount(1);
    await page.getByRole("button", { name: "Unload Embed" }).click();
    await expect(activeCards(page)).toHaveCount(0);
    await expect(page.locator(YT_IFRAME)).toHaveCount(0);
  });

  test("leaving the page stops playback", async ({ page }) => {
    await stubPlayers(page);
    await page.goto("/systems/akash");
    await openPhoneFolds(page);
    await openClips(page);
    await page.getByRole("button", { name: "Play launch footage" }).first().click();
    await expect(page.locator("article[data-playback-state] video")).toHaveCount(1);
    await page.goto("/sources");
    await expect(page.locator("video")).toHaveCount(0);
    await expect(page.locator(YT_IFRAME)).toHaveCount(0);
  });

  test("a clip that fails to load clears the slot and offers a retry", async ({ page }) => {
    await stubPlayers(page, { failVideo: true });
    await page.goto("/systems/akash");
    await openPhoneFolds(page);
    await openClips(page);
    await page.getByRole("button", { name: "Play launch footage" }).first().click();
    await expect(page.getByRole("status").filter({ hasText: "The clip could not be loaded" })).toBeVisible();
    await expect(activeCards(page)).toHaveCount(0);
    await expect(page.locator("article[data-playback-state] video")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Play launch footage" }).first()).toBeVisible();
  });

  test("simulator sound and documentary clips share one playback slot (model & recording)", async ({ page }) => {
    await stubPlayers(page);
    await page.goto("/systems/vshorads");
    await openPhoneFolds(page);
    const sim = page.locator('section[aria-labelledby="launch-simulation"]');
    const sound = sim.getByRole("group", { name: "Sound" });

    // 1. Original recording yields when documentary clip starts and returns when requested again.
    await sound.getByRole("button", { name: "Original recording" }).click();
    await expect(sound.getByRole("button", { name: "Original recording" })).toHaveAttribute("aria-pressed", "true");
    await expect(sim.locator("figure video")).toHaveCount(1);

    await page.getByRole("button", { name: /Play on YouTube/i }).first().click();
    await expect(page.locator(YT_IFRAME)).toHaveCount(1);
    await expect(sound.getByRole("button", { name: "Off" })).toHaveAttribute("aria-pressed", "true");
    await expect(sim.locator("figure video")).toHaveCount(0);

    await sound.getByRole("button", { name: "Original recording" }).click();
    await expect(page.locator(YT_IFRAME)).toHaveCount(0);
    await expect(activeCards(page)).toHaveCount(0);

    // 2. Synthesised Model sound also yields cleanly when documentary clip starts (syncing internal state to Off).
    await sound.getByRole("button", { name: "Model sound" }).click();
    await expect(sound.getByRole("button", { name: "Model sound" })).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: /Play on YouTube/i }).first().click();
    await expect(page.locator(YT_IFRAME)).toHaveCount(1);
    await expect(sound.getByRole("button", { name: "Off" })).toHaveAttribute("aria-pressed", "true");
  });

  test("museum guided trail clips share the global playback slot and stop on navigation", async ({ page }) => {
    await stubPlayers(page);
    await page.goto("/museum");
    // Step 3 carries the Akash-NG documentary launch video embed.
    await page.getByRole("button", { name: /3\. Akash-NG Active RF Seeker Trials/i }).click();
    const loadBtn = page.getByRole("button", { name: /Load Official Clip/i }).first();
    await loadBtn.click();
    await expect(page.locator(YT_IFRAME)).toHaveCount(1);
    await expect(page.getByRole("button", { name: /Unload Clip/i })).toBeVisible();

    // Stepping back unloads the active clip cleanly without starting anything else.
    await page.getByRole("button", { name: /Previous Step/i }).click();
    await expect(page.locator(YT_IFRAME)).toHaveCount(0);

    // Re-load clip on Step 3, then navigate away -> slot stops cleanly.
    await page.getByRole("button", { name: /3\. Akash-NG Active RF Seeker Trials/i }).click();
    await page.getByRole("button", { name: /Load Official Clip/i }).first().click();
    await expect(page.locator(YT_IFRAME)).toHaveCount(1);
    await page.goto("/media");
    await expect(page.locator(YT_IFRAME)).toHaveCount(0);
    await expect(activeCards(page)).toHaveCount(0);
  });

  test("homepage Film Room clips share the same slot, started with the Space key", async ({ page }) => {
    await stubPlayers(page);
    await page.goto("/");
    // P3: on phones the home film room folds behind a card.
    await openPhoneFolds(page);
    const film = page.locator("article[data-playback-state]");
    const count = await film.count();
    test.skip(count < 2, "Film Room needs at least two clips");
    const play = (i: number) => film.nth(i).getByRole("button", { name: /Play on YouTube|Play launch footage/i });
    await play(0).click();
    await expect(activeCards(page)).toHaveCount(1);
    await play(1).focus();
    await page.keyboard.press("Space");
    await expect(film.nth(1)).toHaveAttribute("data-playback-state", "active");
    await expect(film.nth(0)).toHaveAttribute("data-playback-state", "idle");
    await expect(activeCards(page)).toHaveCount(1);
  });

  test("a native clip that reaches its end gives the slot back", async ({ page }) => {
    await stubPlayers(page);
    await page.goto("/systems/akash");
    await openPhoneFolds(page);
    await openClips(page);
    await page.getByRole("button", { name: "Play launch footage" }).first().click();
    const video = page.locator("article[data-playback-state] video");
    await expect(video).toHaveCount(1);
    await video.evaluate((v) => v.dispatchEvent(new Event("ended")));
    await expect(activeCards(page)).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Play launch footage" }).first()).toBeVisible();
  });

  test("a simulator recording that fails to load frees the slot and returns the control to Off", async ({ page }) => {
    await stubPlayers(page, { failVideo: true });
    await page.goto("/systems/vshorads");
    await openPhoneFolds(page);
    const sim = page.locator('section[aria-labelledby="launch-simulation"]');
    const sound = sim.getByRole("group", { name: "Sound" });
    await sound.getByRole("button", { name: "Original recording" }).click();
    await expect(sound.getByRole("button", { name: "Off" })).toHaveAttribute("aria-pressed", "true");
    await expect(sim.getByRole("status").filter({ hasText: "could not be loaded" })).toBeVisible();
    await expect(sim.locator("figure video")).toHaveCount(0);
    // The slot is free: a documentary clip can start, and nothing else is active.
    await page.getByRole("button", { name: /Play on YouTube/i }).first().click();
    await expect(activeCards(page)).toHaveCount(1);
  });

  test("nothing loads from YouTube or Commons video before a click", async ({ page }) => {
    const hits: string[] = [];
    page.on("request", (req) => {
      const url = req.url();
      if (/youtube-nocookie\.com|ytimg\.com/.test(url) || COMMONS_VIDEO.test(url)) hits.push(url);
    });
    await page.goto("/systems/akash");
    await openPhoneFolds(page);
    await page.waitForLoadState("networkidle");
    expect(hits).toEqual([]);
  });
});
