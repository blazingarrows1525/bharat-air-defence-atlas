import { NextRequest, NextResponse } from "next/server";
import { getAtlasService } from "@/application/atlas-service";
import { apiError } from "@/contracts/schemas";
import { getSharedPostgresRepositoryIfConfigured } from "@/infrastructure/postgres/postgres-repository";
import { requireEditorialPermission } from "@/infrastructure/security/editorial-auth-guard";

export const runtime = "nodejs";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ uploadId: string }> }
) {
  const guard = requireEditorialPermission(req, "quarantine:approve_promote", {
    isMutation: true,
  });
  if (guard.response) return guard.response;

  const { uploadId } = await context.params;
  const pgRepo = await getSharedPostgresRepositoryIfConfigured();
  const promoted = pgRepo
    ? await pgRepo.promoteQuarantinedUpload(uploadId, guard.user.username)
    : getAtlasService().promoteQuarantinedUpload(uploadId, guard.user.username);
  if (!promoted) {
    return NextResponse.json(
      apiError(
        "NOT_FOUND_OR_INVALID_STATE",
        `Upload '${uploadId}' is not eligible for promotion from extracted quarantine.`
      ),
      { status: 404 }
    );
  }

  return NextResponse.json({ upload: promoted });
}
