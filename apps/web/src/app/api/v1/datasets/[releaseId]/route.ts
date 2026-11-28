import { NextRequest, NextResponse } from "next/server";
import { getAtlasService } from "@/application/atlas-service";
import { apiError } from "@/contracts/schemas";

export const runtime = "nodejs";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ releaseId: string }> }
) {
  const { releaseId } = await context.params;
  const release = getAtlasService().getDatasetReleaseDetail(releaseId);
  if (!release) {
    return NextResponse.json(
      apiError("NOT_FOUND", `Dataset release '${releaseId}' not found`),
      { status: 404 }
    );
  }
  return NextResponse.json({ release });
}
