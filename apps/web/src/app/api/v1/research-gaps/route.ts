import { NextRequest, NextResponse } from "next/server";
import { getAtlasService } from "@/application/atlas-service";
import { apiError, ResearchGapsQuerySchema } from "@/contracts/schemas";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const parsed = ResearchGapsQuerySchema.safeParse({
    countryId: sp.get("countryId") ?? "",
    gapType: sp.get("gapType") ?? "",
    category: sp.get("category") ?? "",
    priority: sp.get("priority") ?? "",
  });

  if (!parsed.success) {
    return NextResponse.json(
      apiError("VALIDATION_ERROR", "Invalid research gap query parameters", parsed.error.flatten()),
      { status: 422 }
    );
  }

  return NextResponse.json(getAtlasService().listResearchGaps(parsed.data));
}
