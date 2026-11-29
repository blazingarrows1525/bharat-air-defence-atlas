import { NextRequest, NextResponse } from "next/server";
import { getAtlasService } from "@/application/atlas-service";
import { requireEditorialPermission } from "@/infrastructure/security/editorial-auth-guard";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const guard = requireEditorialPermission(req, "quarantine:read");
  if (guard.response) return guard.response;

  return NextResponse.json({
    contributions: getAtlasService().listArchiveContributions(),
  });
}
