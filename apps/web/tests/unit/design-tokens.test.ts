import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { NAV_GROUPS } from "../../src/components/site-navigation";

const css = fs.readFileSync(path.resolve(__dirname, "../../src/app/globals.css"), "utf8");

type Theme = (token: string) => string;

function themeBlock(selector: string): Theme {
  const start = css.indexOf(`${selector} {`);
  if (start < 0) throw new Error(`theme block ${selector} not found`);
  const body = css.slice(start, css.indexOf("\n}", start));
  const vars = new Map<string, string>();
  for (const m of body.matchAll(/--t-([a-z0-9-]+):\s*(#[0-9a-fA-F]{6})/g)) {
    if (m[1] && m[2]) vars.set(m[1], m[2]);
  }
  return (token) => {
    const value = vars.get(token);
    if (!value) throw new Error(`token --t-${token} missing in ${selector}`);
    return value;
  };
}

function luminance(hex: string): number {
  const channel = (i: number) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

function contrast(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

const TEXT_TOKENS = ["ink", "ink-2", "ink-3", "accent-ink", "ok-ink", "danger-ink", "info-ink"];

describe.each([
  ["twilight", '[data-theme="twilight"]', ["canvas", "surface", "surface-2", "accent-tint"]],
  ["museum", '[data-theme="museum"]', ["canvas", "surface", "surface-2", "accent-tint"]],
  ["stage", '[data-theme="stage"]', ["canvas", "surface", "surface-2"]],
])("%s theme tokens meet WCAG 2.2 AA", (_name, selector, backgrounds) => {
  const t = themeBlock(selector as string);

  it.each(TEXT_TOKENS)("text token %s reaches 4.5:1 on every surface", (token) => {
    for (const bg of backgrounds as string[]) {
      expect(contrast(t(token), t(bg)), `${token} on ${bg}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("CTA label reaches 4.5:1 on the accent fill and its hover state", () => {
    expect(contrast(t("on-accent"), t("accent"))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t("on-accent"), t("accent-hover"))).toBeGreaterThanOrEqual(4.5);
  });

  it("control borders and focus ring reach 3:1 against the canvas (SC 1.4.11)", () => {
    expect(contrast(t("line-strong"), t("canvas"))).toBeGreaterThanOrEqual(3);
    expect(contrast(t("accent-line"), t("canvas"))).toBeGreaterThanOrEqual(3);
  });
});

describe("site navigation covers every public page route exactly once", () => {
  const appDir = path.resolve(__dirname, "../../src/app");
  const pageRoutes: string[] = [];
  const walk = (dir: string) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory() && e.name !== "api") walk(p);
      else if (e.name === "page.tsx") {
        const rel = "/" + path.relative(appDir, path.dirname(p)).replace(/\\/g, "/");
        if (!rel.includes("[")) pageRoutes.push(rel === "/" ? "/" : rel);
      }
    }
  };
  walk(appDir);
  const navHrefs = NAV_GROUPS.flatMap((g) => g.items.map((i) => i.href));

  it("has no duplicate destinations", () => {
    expect(new Set(navHrefs).size).toBe(navHrefs.length);
  });

  it("links every static page route except home and nested trail pages", () => {
    const expected = pageRoutes.filter((r) => r !== "/" && r !== "/museum/trails").sort();
    expect([...navHrefs].sort()).toEqual(expected);
  });
});
