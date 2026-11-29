import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/domain/site-url";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/editorial",
          "/api/v1/editorial/",
          "/api/v1/contributions",
          "/api/v1/corrections",
        ],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}
