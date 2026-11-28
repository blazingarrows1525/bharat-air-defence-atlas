import { NextRequest, NextResponse } from "next/server";
import { getAtlasService } from "@/application/atlas-service";
import { apiError, GlossaryTranslationDecisionSchema } from "@/contracts/schemas";
import { requireEditorialPermission } from "@/infrastructure/security/editorial-auth-guard";

export const runtime = "nodejs";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ termId: string }> }
) {
  const guard = requireEditorialPermission(req, "glossary:review_translation", {
    isMutation: true,
  });
  if (guard.response) return guard.response;

  const { termId } = await context.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(apiError("INVALID_JSON", "Malformed JSON body"), { status: 400 });
  }

  const parsed = GlossaryTranslationDecisionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      apiError("VALIDATION_ERROR", "Invalid translation review payload", parsed.error.flatten()),
      { status: 422 }
    );
  }

  const updated = getAtlasService().reviewGlossaryTranslation({
    termId,
    languageTag: parsed.data.languageTag,
    status: parsed.data.status,
    reviewedTerm: parsed.data.reviewedTerm,
    reviewedDefinition: parsed.data.reviewedDefinition,
    actor: guard.user.username,
  });

  if (!updated) {
    return NextResponse.json(
      apiError("NOT_FOUND", `Glossary term '${termId}' or language entry not found.`),
      { status: 404 }
    );
  }

  return NextResponse.json({ term: updated });
}
