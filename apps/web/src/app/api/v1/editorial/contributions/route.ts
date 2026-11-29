import { NextRequest, NextResponse } from "next/server";
import { getAtlasService } from "@/application/atlas-service";
import { getSharedPostgresRepositoryIfConfigured } from "@/infrastructure/postgres/postgres-repository";
import { requireEditorialPermission } from "@/infrastructure/security/editorial-auth-guard";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const guard = requireEditorialPermission(req, "quarantine:read");
  if (guard.response) return guard.response;

  const pgRepo = await getSharedPostgresRepositoryIfConfigured();
  const contributions = pgRepo
    ? await pgRepo.listArchiveContributions()
    : getAtlasService().listArchiveContributions();

  return NextResponse.json({
    contributions,
  });
}
