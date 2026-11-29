import { NextRequest, NextResponse } from "next/server";
import { getAtlasService } from "@/application/atlas-service";
import { apiError, CorrectionDecisionSchema } from "@/contracts/schemas";
import { getSharedPostgresRepositoryIfConfigured } from "@/infrastructure/postgres/postgres-repository";
import { requireEditorialPermission } from "@/infrastructure/security/editorial-auth-guard";

export const runtime = "nodejs";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ correctionId: string }> }
) {
  const guard = requireEditorialPermission(req, "corrections:decide", { isMutation: true });
  if (guard.response) return guard.response;

  const { correctionId } = await context.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(apiError("INVALID_JSON", "Malformed JSON body"), { status: 400 });
  }

  const parsed = CorrectionDecisionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      apiError("VALIDATION_ERROR", "Invalid correction decision payload", parsed.error.flatten()),
      { status: 422 }
    );
  }

  const pgRepo = await getSharedPostgresRepositoryIfConfigured();
  const updated = pgRepo
    ? await pgRepo.decideCorrection({
        correctionId,
        status: parsed.data.decision,
        reviewerNote: parsed.data.reviewerNote,
        actor: guard.user.username,
      })
    : getAtlasService().decideCorrection({
        correctionId,
        status: parsed.data.decision,
        reviewerNote: parsed.data.reviewerNote,
        actor: guard.user.username,
      });

  if (!updated) {
    return NextResponse.json(
      apiError("NOT_FOUND", `Correction '${correctionId}' not found.`),
      { status: 404 }
    );
  }

  return NextResponse.json({ correction: updated });
}
