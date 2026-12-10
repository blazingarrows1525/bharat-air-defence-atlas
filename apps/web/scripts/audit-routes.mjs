#!/usr/bin/env node
/**
 * Route and viewport audit for the production build (next-phase audit after F14).
 *
 * Usage (after `pnpm build`, with `pnpm start -p 3010` running):
 *   node scripts/audit-routes.mjs --base http://127.0.0.1:3010 --out ../../reports/route-audit
 *
 * For every route x viewport it records: HTTP status, H1 count, page height, horizontal overflow,
 * broken images, console/page errors, third-party requests, visible text under 12 px, evidence
 * badges drawn over photographs, unnamed buttons and `href="#"` links. It saves a first-viewport
 * JPEG per route at 1440 and 375 wide. Output: `route-audit.json` + `route-audit.csv` + shots.
 */
import fs from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : fallback;
};
const BASE = arg("base", "http://127.0.0.1:3010");
const OUT = path.resolve(arg("out", "../../reports/route-audit"));
const SHOTS = path.join(OUT, "shots");
const ONLY = arg("only", "");
fs.mkdirSync(SHOTS, { recursive: true });

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";

export const ROUTES = [
  "/", "/catalogue", "/search?q=akash", "/systems/akash", "/systems/s400-triumf", "/systems/vshorads",
  "/systems/samar", "/systems/trishul", "/systems/mim-104-patriot", "/media", "/museum", "/museum/trails",
  "/timeline", "/operational-history", "/technology", "/lineage", "/industry", "/organisations/drdo",
  "/procurement", "/countries", "/countries/india", "/compare", "/sources", "/sources/src_ddp_akash",
  "/conflicts", "/conflicts/CNF-AKASH-01", "/evidence/coverage", "/research-gaps", "/datasets",
  "/datasets/rel_2026_12_v15_p29", "/glossary", "/glossary/gls_sam", "/assistant", "/research-lab",
  "/methodology", "/contribute", "/editorial",
];
const VIEWPORTS = [
  { name: "mobile", width: 375, height: 812 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "desktop", width: 1440, height: 900 },
];
const SHOT_VIEWPORTS = new Set(["mobile", "desktop"]);
const BADGE_TEXT = /flight trial|static display|illustrative|parade|ceremony|launch footage|official photo|archival/i;

const slug = (route) => (route === "/" ? "home" : route.replace(/^\//, "").replace(/[/?=&]/g, "_"));

async function measure(page) {
  return page.evaluate((badgeSource) => {
    const badge = new RegExp(badgeSource, "i");
    const visible = (el) => {
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      return r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && cs.display !== "none" && Number(cs.opacity) > 0.05;
    };
    const small = new Map();
    let smallCount = 0;
    let textCount = 0;
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const seen = new Set();
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const text = n.textContent?.trim();
      const el = n.parentElement;
      if (!text || !el || seen.has(el) || el.closest(".sr-only, script, style, svg, noscript")) continue;
      seen.add(el);
      if (!visible(el)) continue;
      textCount += 1;
      const size = parseFloat(getComputedStyle(el).fontSize);
      if (size < 12) {
        smallCount += 1;
        const key = `${size}px`;
        const list = small.get(key) ?? [];
        if (list.length < 4) list.push(text.slice(0, 40));
        small.set(key, list);
      }
    }
    // Evidence badges laid over a photograph.
    const imgs = [...document.querySelectorAll("img")].filter(visible);
    const overlays = [];
    for (const el of document.querySelectorAll("span, div, p, strong")) {
      const cs = getComputedStyle(el);
      if (cs.position !== "absolute" || !visible(el)) continue;
      const t = el.textContent?.trim() ?? "";
      if (!t || t.length > 60 || !badge.test(t)) continue;
      const r = el.getBoundingClientRect();
      const over = imgs.some((img) => {
        const i = img.getBoundingClientRect();
        return r.left < i.right && r.right > i.left && r.top < i.bottom && r.bottom > i.top;
      });
      if (over) overlays.push(t.slice(0, 40));
    }
    const broken = [...document.querySelectorAll("img")].filter((i) => i.complete && i.naturalWidth === 0 && i.getAttribute("src")).length;
    const unnamedButtons = [...document.querySelectorAll("button")].filter(
      (b) => visible(b) && !(b.getAttribute("aria-label") || b.textContent?.trim() || b.getAttribute("title") || b.getAttribute("aria-labelledby"))
    ).length;
    const hashLinks = document.querySelectorAll('a[href="#"]').length;
    const h1 = [...document.querySelectorAll("h1")].filter(visible).map((h) => h.textContent?.trim().slice(0, 60));
    const se = document.scrollingElement;
    return {
      h1,
      height: Math.round(se.scrollHeight),
      overflowX: se.scrollWidth > se.clientWidth + 1,
      broken,
      textCount,
      smallCount,
      smallSamples: Object.fromEntries(small),
      overlays: [...new Set(overlays)],
      unnamedButtons,
      hashLinks,
      articles: document.querySelectorAll("article").length,
      images: imgs.length,
    };
  }, BADGE_TEXT.source);
}

const browser = await chromium.launch({ executablePath: fs.existsSync(CHROME) ? CHROME : undefined });
const rows = [];
const routes = ONLY ? ROUTES.filter((r) => r.includes(ONLY)) : ROUTES;
for (const vp of VIEWPORTS) {
  const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, reducedMotion: "reduce" });
  for (const route of routes) {
    const page = await context.newPage();
    const errors = [];
    const thirdParty = new Set();
    page.on("console", (m) => m.type() === "error" && errors.push(m.text().slice(0, 160)));
    page.on("pageerror", (e) => errors.push(`pageerror: ${e.message.slice(0, 160)}`));
    page.on("request", (req) => {
      const host = new URL(req.url()).host;
      if (!BASE.includes(host) && !req.url().startsWith("data:")) thirdParty.add(host);
    });
    const started = Date.now();
    let status = 0;
    try {
      const res = await page.goto(BASE + route, { waitUntil: "networkidle", timeout: 45000 });
      status = res?.status() ?? 0;
    } catch (e) {
      errors.push(`goto: ${e.message.slice(0, 120)}`);
    }
    const ms = Date.now() - started;
    const m = await measure(page).catch((e) => ({ error: e.message }));
    if (SHOT_VIEWPORTS.has(vp.name)) {
      await page.screenshot({ path: path.join(SHOTS, `${slug(route)}__${vp.name}.jpg`), type: "jpeg", quality: 62 }).catch(() => {});
    }
    rows.push({ route, viewport: vp.name, width: vp.width, status, ms, errors, thirdParty: [...thirdParty], ...m });
    process.stdout.write(`${vp.name} ${route} ${status} h=${m.height} small=${m.smallCount} overlays=${m.overlays?.length ?? "?"}\n`);
    await page.close();
  }
  await context.close();
}
await browser.close();

fs.writeFileSync(path.join(OUT, "route-audit.json"), JSON.stringify({ base: BASE, at: new Date().toISOString(), rows }, null, 2));
const head = ["route", "viewport", "status", "ms", "h1_count", "height_px", "overflow_x", "broken_img", "text_nodes", "small_text_nodes", "photo_overlay_badges", "unnamed_buttons", "hash_links", "errors", "third_party"];
const csv = [head.join(",")].concat(
  rows.map((r) =>
    [r.route, r.viewport, r.status, r.ms, r.h1?.length ?? "", r.height ?? "", r.overflowX ?? "", r.broken ?? "", r.textCount ?? "", r.smallCount ?? "", (r.overlays ?? []).length, r.unnamedButtons ?? "", r.hashLinks ?? "", r.errors.length, r.thirdParty.join(" ")]
      .map((v) => `"${String(v).replace(/"/g, '""')}"`)
      .join(",")
  )
);
fs.writeFileSync(path.join(OUT, "route-audit.csv"), csv.join("\n") + "\n");
console.log(`wrote ${rows.length} rows to ${OUT}`);
