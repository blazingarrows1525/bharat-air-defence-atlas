import { NextRequest, NextResponse } from "next/server";
import { getAtlasService } from "@/application/atlas-service";
import { apiError, MuseumTrailsQuerySchema } from "@/contracts/schemas";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const parsed = MuseumTrailsQuerySchema.safeParse({
    theme: sp.get("theme") ?? "",
  });

  if (!parsed.success) {
    return NextResponse.json(
      apiError("VALIDATION_ERROR", "Invalid museum trails query", parsed.error.flatten()),
      { status: 422 }
    );
  }

  const service = getAtlasService();
  const trails = service.listMuseumTrails(parsed.data);
  return NextResponse.json({
    trails,
    totalCount: trails.length,
    datasetVersion: service.getDatasetVersion(),
  });
}
