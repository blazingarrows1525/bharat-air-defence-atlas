import { NextRequest, NextResponse } from "next/server";
import { getAtlasService } from "@/application/atlas-service";
import { apiError, ArchiveContributionDecisionSchema } from "@/contracts/schemas";
import { getSharedPostgresRepositoryIfConfigured } from "@/infrastructure/postgres/postgres-repository";
import { requireEditorialPermission } from "@/infrastructure/security/editorial-auth-guard";

export const runtime = "nodejs";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const guard = requireEditorialPermission(req, "quarantine:approve_promote", { isMutation: true });
  if (guard.response) return guard.response;

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(apiError("INVALID_JSON", "Request body must be valid JSON."), {
      status: 400,
    });
  }

  const parsed = ArchiveContributionDecisionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      apiError("VALIDATION_ERROR", "Invalid contribution triage decision.", parsed.error.flatten()),
      { status: 422 }
    );
  }

  const pgRepo = await getSharedPostgresRepositoryIfConfigured();
  const updated = pgRepo
    ? await pgRepo.decideArchiveContribution({
        contributionId: id,
        status: parsed.data.status,
        actor: guard.user.username,
        reviewerNote: parsed.data.reviewerNote,
      })
    : getAtlasService().decideArchiveContribution({
        contributionId: id,
        status: parsed.data.status,
        actor: guard.user.username,
        reviewerNote: parsed.data.reviewerNote,
      });

  if (!updated) {
    return NextResponse.json(apiError("NOT_FOUND", `Contribution ${id} not found.`), {
      status: 404,
    });
  }

  return NextResponse.json({ contribution: updated });
}
