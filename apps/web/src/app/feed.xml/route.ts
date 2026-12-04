import { getAtlasService } from "@/application/atlas-service";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/constants/seo";
import { buildRssItems } from "@/services/seo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function cdata(value: string): string {
  return `<![CDATA[${value.replace(/\]\]>/g, "]]]]><![CDATA[>")}]]>`;
}

export function GET(): Response {
  const releases = getAtlasService().listDatasetReleases();
  const items = buildRssItems(releases);
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${cdata(SITE_NAME)}</title>
    <link>${SITE_URL}</link>
    <description>${cdata(SITE_DESCRIPTION)}</description>
    <language>en-in</language>
    <atom:link href="${SITE_URL}/feed.xml" rel="self" type="application/rss+xml" />
    ${items
      .map(
        (item) => `<item>
      <title>${cdata(item.title)}</title>
      <link>${item.link}</link>
      <description>${cdata(item.description)}</description>
      <pubDate>${item.pubDate}</pubDate>
      <guid isPermaLink="true">${item.guid}</guid>
    </item>`
      )
      .join("\n    ")}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
