import { NextRequest, NextResponse } from "next/server";
import { getAtlasService } from "@/application/atlas-service";
import { apiError, GlossaryQuerySchema } from "@/contracts/schemas";
import { getAuthoritativeTranslation } from "@/domain/glossary-and-museum";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const parsed = GlossaryQuerySchema.safeParse({
    q: sp.get("q") ?? "",
    lang: sp.get("lang") ?? "",
    systemId: sp.get("systemId") ?? "",
  });

  if (!parsed.success) {
    return NextResponse.json(
      apiError("VALIDATION_ERROR", "Invalid glossary query parameters", parsed.error.flatten()),
      { status: 422 }
    );
  }

  const service = getAtlasService();
  const terms = service.listGlossary(parsed.data).map((t) => {
    const authLang = parsed.data.lang || "hi";
    const resolved = getAuthoritativeTranslation(t, authLang);
    // Strip unreviewed machine_draft & rejected entries from public authoritative payload (Section 23.9)
    const approvedTranslations = t.translations.filter(
      (tr) => tr.status === "approved" || tr.status === "human_reviewed"
    );
    return {
      ...t,
      translations: approvedTranslations,
      requested_language_fallback: resolved.usedCanonicalFallback,
      has_unreviewed_draft_for_requested_language: resolved.hasUnreviewedDraftForLang,
    };
  });

  return NextResponse.json({
    terms,
    totalCount: terms.length,
    datasetVersion: service.getDatasetVersion(),
  });
}
