import path from "node:path";
import type { NextConfig } from "next";

// Security headers grounded in OWASP / Next.js official configuration docs
// Source: https://nextjs.org/docs/app/api-reference/config/next-config-js/headers
const securityHeaders = [
  {
    key: "X-Content-Type-Options",
    value: "nosniff",
  },
  {
    key: "Referrer-Policy",
    value: "strict-origin-when-cross-origin",
  },
  {
    key: "X-Frame-Options",
    value: "DENY",
  },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
      "style-src 'self' 'unsafe-inline'",
      // No YouTube or Google image host: clip posters are text until a visitor clicks (Slice F9, B-09).
      "img-src 'self' data: blob: https://static.pib.gov.in https://upload.wikimedia.org",
      "font-src 'self' data:",
      // Rights-cleared launch footage (Wikimedia Commons) plays natively, only after a click.
      "media-src 'self' https://upload.wikimedia.org",
      "connect-src 'self'",
      "frame-src https://www.youtube-nocookie.com",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join("; "),
  },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    unoptimized: true,
  },
  outputFileTracingRoot: path.join(__dirname, "..", ".."),
  outputFileTracingIncludes: {
    "/*": [
      "./../../data/seed/**/*",
      "./../../docs/SYSTEM_CANDIDATES.md",
      "./../../docs/audits/LINK_HEALTH_REPORT.json",
      "./../../scripts/quarantine_extract.py",
      "./src/infrastructure/postgres/*.sql",
    ],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
