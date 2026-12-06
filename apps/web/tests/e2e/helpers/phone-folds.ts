import type { Page } from "@playwright/test";

/**
 * Slice S9: on phones the exhibit, missile types, simulator, industry graph and correction form
 * are folded behind "Open …" cards. Opens every fold on the page; does nothing on desktop,
 * where the cards are hidden and every section already shows.
 */
export async function openPhoneFolds(page: Page) {
  const cards = page.locator('[data-phone-fold-state="folded"] > div:not([data-phone-fold-body]) button');
  for (let guard = 0; guard < 10; guard++) {
    const first = cards.first();
    if (!(await first.isVisible().catch(() => false))) return;
    await first.click();
  }
}
