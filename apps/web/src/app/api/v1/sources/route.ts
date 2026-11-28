import { NextRequest, NextResponse } from "next/server";
import { getAtlasService } from "@/application/atlas-service";
import { apiError, SourcesQuerySchema } from "@/contracts/schemas";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const parsed = SourcesQuerySchema.safeParse({
    tier: sp.get("tier") ?? "",
    q: sp.get("q") ?? "",
  });

  if (!parsed.success) {
    return NextResponse.json(
      apiError("VALIDATION_ERROR", "Invalid source query parameters", parsed.error.flatten()),
      { status: 422 }
    );
  }

  return NextResponse.json(getAtlasService().listSources(parsed.data));
}
