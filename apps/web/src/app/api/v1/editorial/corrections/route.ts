import { NextRequest, NextResponse } from "next/server";
import { getAtlasService } from "@/application/atlas-service";
import { requireEditorialPermission } from "@/infrastructure/security/editorial-auth-guard";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const guard = requireEditorialPermission(req, "quarantine:read");
  if (guard.response) return guard.response;

  const service = getAtlasService();
  return NextResponse.json({
    corrections: service.listCorrections(),
    auditLogs: service.listAuditLogs(40),
  });
}
