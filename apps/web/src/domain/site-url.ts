/**
 * Canonical public site URL resolver used by Next.js metadataBase, sitemap.xml, and robots.txt.
 */
export function getSiteUrl(env: Record<string, string | undefined> = process.env): string {
  const explicit = env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) {
    return explicit.replace(/\/+$/, "");
  }
  const vercelProd = env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelProd) {
    const normalized = vercelProd.startsWith("http") ? vercelProd : `https://${vercelProd}`;
    return normalized.replace(/\/+$/, "");
  }
  return "https://bharat-air-defence-atlas.vercel.app";
}
