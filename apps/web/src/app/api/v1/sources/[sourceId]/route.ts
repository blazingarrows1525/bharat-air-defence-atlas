import { NextRequest, NextResponse } from "next/server";
import { getAtlasService } from "@/application/atlas-service";
import { apiError } from "@/contracts/schemas";

export const runtime = "nodejs";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ sourceId: string }> }
) {
  const { sourceId } = await context.params;
  const detail = getAtlasService().getSourceDetail(sourceId);
  if (!detail) {
    return NextResponse.json(
      apiError("NOT_FOUND", `Source record '${sourceId}' was not found.`),
      { status: 404 }
    );
  }
  return NextResponse.json(detail);
}
