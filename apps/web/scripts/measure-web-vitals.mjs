/**
 * `pnpm perf:vitals [baseUrl] [outFile]` — Slice F9 performance measurement.
 *
 * Loads key pages in Chromium (Playwright, already a dev dependency; no Lighthouse install) at a
 * phone and a desktop viewport and records, per page:
 *   - Largest Contentful Paint and Cumulative Layout Shift (PerformanceObserver, buffered);
 *   - bytes transferred and image bytes on load, and image bytes after scrolling the whole page;
 *   - every third-party host requested before any click.
 * Network is not throttled: compare runs against each other, not against field data.
 */
import fs from "node:fs";
import { chromium } from "@playwright/test";

const baseUrl = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");
const outFile = process.argv[3] ?? null;
const ROUTES = ["/", "/catalogue", "/search?q=akash", "/systems/akash", "/systems/s400-triumf", "/systems/vshorads", "/media"];
const VIEWPORTS = {
  phone: { viewport: { width: 375, height: 812 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
};

const OBSERVE = () => {
  window.__vitals = { lcp: 0, cls: 0 };
  new PerformanceObserver((list) => {
    for (const e of list.getEntries()) window.__vitals.lcp = Math.max(window.__vitals.lcp, e.startTime);
  }).observe({ type: "largest-contentful-paint", buffered: true });
  new PerformanceObserver((list) => {
    for (const e of list.getEntries()) if (!e.hadRecentInput) window.__vitals.cls += e.value;
  }).observe({ type: "layout-shift", buffered: true });
};

async function measure(browser, route, profile) {
  const context = await browser.newContext(VIEWPORTS[profile]);
  const page = await context.newPage();
  await page.addInitScript(OBSERVE);
  const origin = new URL(baseUrl).host;
  const records = [];
  page.on("requestfinished", async (req) => {
    try {
      const sizes = await req.sizes();
      records.push({
        host: new URL(req.url()).host,
        type: req.resourceType(),
        bytes: sizes.responseBodySize + sizes.responseHeadersSize,
      });
    } catch {
      /* request from a closed page */
    }
  });
  await page.goto(`${baseUrl}${route}`, { waitUntil: "networkidle", timeout: 60_000 });
  await page.waitForTimeout(1500);
  const vitals = await page.evaluate(() => window.__vitals);
  const loadRecords = records.slice();

  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 500) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 60));
    }
  });
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(800);
  await context.close();

  const sum = (rs, f) => rs.filter(f).reduce((n, r) => n + r.bytes, 0);
  const thirdParty = [...new Set(records.filter((r) => r.host !== origin).map((r) => r.host))].sort();
  return {
    route,
    profile,
    lcp_ms: Math.round(vitals.lcp),
    cls: Number(vitals.cls.toFixed(3)),
    load_kb: Math.round(sum(loadRecords, () => true) / 1024),
    load_image_kb: Math.round(sum(loadRecords, (r) => r.type === "image") / 1024),
    all_image_kb_after_scroll: Math.round(sum(records, (r) => r.type === "image") / 1024),
    image_requests_after_scroll: records.filter((r) => r.type === "image").length,
    third_party_hosts: thirdParty,
  };
}

// Same browser as the e2e suite: the installed Google Chrome on Windows when present.
const windowsChrome = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const browser = await chromium.launch(fs.existsSync(windowsChrome) ? { executablePath: windowsChrome } : {});
const results = [];
for (const profile of Object.keys(VIEWPORTS)) {
  for (const route of ROUTES) {
    results.push(await measure(browser, route, profile));
  }
}
await browser.close();

console.log(`Web vitals for ${baseUrl}\n`);
console.log("| Page | Viewport | LCP (ms) | CLS | Load (KB) | Images on load (KB) | Images after scroll (KB) | Third-party hosts |");
console.log("| --- | --- | --- | --- | --- | --- | --- | --- |");
for (const r of results) {
  console.log(
    `| ${r.route} | ${r.profile} | ${r.lcp_ms} | ${r.cls} | ${r.load_kb} | ${r.load_image_kb} | ${r.all_image_kb_after_scroll} | ${r.third_party_hosts.join(", ") || "none"} |`,
  );
}
if (outFile) {
  fs.writeFileSync(outFile, `${JSON.stringify({ base_url: baseUrl, measured_at: new Date().toISOString(), results }, null, 2)}\n`);
  console.log(`\nWrote ${outFile}`);
}
