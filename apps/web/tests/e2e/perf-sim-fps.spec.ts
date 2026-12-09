import { test } from "@playwright/test";
import fs from "node:fs";
import { openPhoneFolds } from "./helpers/phone-folds";

async function fps(page: import("@playwright/test").Page, ms: number) {
  return page.evaluate(async (dur) => {
    let n = 0; const t0 = performance.now(); let worst = 0; let last = t0;
    await new Promise<void>((res) => { const f = (t: number) => { n++; worst = Math.max(worst, t - last); last = t; if (t - t0 < dur) requestAnimationFrame(f); else res(); }; requestAnimationFrame(f); });
    return { fps: Math.round((n / (performance.now() - t0)) * 10000) / 10, worstMs: Math.round(worst) };
  }, ms);
}

/**
 * Opt-in frame-rate probe for the launch simulator (phone frame-rate report, 2026-12-07).
 * Hardware-dependent, so it never runs in CI: `PERF=1 OUT=fps.txt npx playwright test perf-sim-fps`.
 * Phone rows add 4x CPU throttling (Chrome DevTools Protocol) to approximate a mid-range phone CPU;
 * the GPU stays the host's, so GPU cost is not represented.
 */
test("simulator frame rate", async ({ page }, info) => {
  test.skip(!process.env.PERF, "set PERF=1 to run the frame-rate probe");
  test.setTimeout(240000);
  const phone = info.project.name.includes("mobile");
  const rows: string[] = [];
  for (const throttle of phone ? [1, 4] : [1]) {
    // P2-7: Ultra is a desktop tier; phones do not offer it.
    for (const q of phone ? ["Standard", "Cinematic"] : ["Standard", "Cinematic", "Ultra"]) {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: throttle });
      await page.goto("/systems/akash");
      await openPhoneFolds(page);
      const sim = page.locator('section[aria-labelledby="launch-simulation"]');
      await sim.getByRole("button", { name: "Open 3D launch stage" }).click();
      const canvas = sim.locator("canvas[data-engine]").first();
      await canvas.waitFor({ timeout: 30000 });
      await canvas.scrollIntoViewIfNeeded();
      await sim.getByRole("group", { name: "Graphics quality" }).getByRole("button", { name: q, exact: true }).click();
      await page.waitForTimeout(3000);
      const renderer = await page.evaluate(() => {
        const c = document.querySelector("canvas[data-engine]") as HTMLCanvasElement; const gl = c.getContext("webgl2") as WebGL2RenderingContext | null;
        const ext = gl?.getExtension("WEBGL_debug_renderer_info"); return ext && gl ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : "unknown";
      });
      const idle = await fps(page, 8000);
      await sim.getByRole("button", { name: "Launch", exact: true }).click();
      const launch = await fps(page, 8000);
      const pressed = await sim.getByRole("group", { name: "Graphics quality" }).getByRole("button", { pressed: true }).textContent();
      rows.push(`${info.project.name} cpu/${throttle} ${q}: idle ${idle.fps} fps (worst ${idle.worstMs} ms), launch ${launch.fps} fps (worst ${launch.worstMs} ms), quality after run: ${pressed} | ${renderer}`);
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
    }
  }
  fs.appendFileSync(process.env.OUT ?? "fps.txt", rows.join("\n") + "\n");
});
