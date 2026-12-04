import React from "react";
import type { JsonLd } from "@/types/seo";

/** Renders Schema.org structured data safely inside App Router pages without client JS. */
export function JsonLdScript({ data }: { data: JsonLd | JsonLd[] }) {
  const safeJson = JSON.stringify(data).replace(/</g, "\\u003c");
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: safeJson }}
      suppressHydrationWarning
    />
  );
}
