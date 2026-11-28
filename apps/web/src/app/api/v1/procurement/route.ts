import { NextRequest, NextResponse } from "next/server";
import { getAtlasService } from "@/application/atlas-service";
import { apiError, ProcurementQuerySchema } from "@/contracts/schemas";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const parsed = ProcurementQuerySchema.safeParse({
    systemId: sp.get("systemId") ?? "",
    swimlane: sp.get("swimlane") ?? "",
    milestoneStatus: sp.get("milestoneStatus") ?? "",
    q: sp.get("q") ?? "",
  });

  if (!parsed.success) {
    return NextResponse.json(
      apiError("VALIDATION_ERROR", "Invalid procurement filter parameters", parsed.error.flatten()),
      { status: 422 }
    );
  }

  return NextResponse.json(getAtlasService().listProcurement(parsed.data));
}
