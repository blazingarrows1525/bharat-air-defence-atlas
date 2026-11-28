import { NextRequest, NextResponse } from "next/server";
import { getAtlasService } from "@/application/atlas-service";
import { apiError } from "@/contracts/schemas";

export const runtime = "nodejs";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ trailId: string }> }
) {
  const { trailId } = await context.params;
  const service = getAtlasService();
  const trail = service.getMuseumTrail(trailId);

  if (!trail) {
    return NextResponse.json(
      apiError("NOT_FOUND", `Museum trail '${trailId}' does not exist or is not published.`),
      { status: 404 }
    );
  }

  return NextResponse.json({
    trail,
    datasetVersion: service.getDatasetVersion(),
  });
}
