import { NextRequest, NextResponse } from "next/server";
import { getAtlasService } from "@/application/atlas-service";
import { apiError, CompareQuerySchema } from "@/contracts/schemas";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const parsed = CompareQuerySchema.safeParse({
    systems: sp.get("systems") ?? "",
  });

  if (!parsed.success) {
    return NextResponse.json(
      apiError("VALIDATION_ERROR", "Invalid compare systems parameter", parsed.error.flatten()),
      { status: 422 }
    );
  }

  const slugs = parsed.data.systems
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  return NextResponse.json(getAtlasService().getCompareWorkspace(slugs), { status: 200 });
}
