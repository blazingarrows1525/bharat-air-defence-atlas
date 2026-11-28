import { NextRequest, NextResponse } from "next/server";
import { getAtlasService } from "@/application/atlas-service";
import { apiError, EvidenceCoverageQuerySchema } from "@/contracts/schemas";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const parsed = EvidenceCoverageQuerySchema.safeParse({
    systemId: sp.get("systemId") ?? "",
    band: sp.get("band") ?? "",
  });

  if (!parsed.success) {
    return NextResponse.json(
      apiError("VALIDATION_ERROR", "Invalid evidence coverage filter parameters", parsed.error.flatten()),
      { status: 422 }
    );
  }

  return NextResponse.json(getAtlasService().listEvidenceCoverage(parsed.data));
}
