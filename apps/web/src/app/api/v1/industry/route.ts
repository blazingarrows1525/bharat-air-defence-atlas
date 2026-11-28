import { NextRequest, NextResponse } from "next/server";
import { getAtlasService } from "@/application/atlas-service";
import { apiError, IndustryQuerySchema } from "@/contracts/schemas";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const parsed = IndustryQuerySchema.safeParse({
    orgType: sp.get("orgType") ?? "",
    status: sp.get("status") ?? "",
    systemId: sp.get("systemId") ?? "",
    q: sp.get("q") ?? "",
  });

  if (!parsed.success) {
    return NextResponse.json(
      apiError("VALIDATION_ERROR", "Invalid industry filter parameters", parsed.error.flatten()),
      { status: 422 }
    );
  }

  return NextResponse.json(getAtlasService().listIndustry(parsed.data));
}
