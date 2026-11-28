import { NextRequest, NextResponse } from "next/server";
import { getAtlasService } from "@/application/atlas-service";
import { apiError } from "@/contracts/schemas";

export const runtime = "nodejs";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ conflictId: string }> }
) {
  const { conflictId } = await context.params;
  const detail = getAtlasService().getConflictDetail(conflictId);
  if (!detail) {
    return NextResponse.json(
      apiError("NOT_FOUND", `SourceConflict '${conflictId}' was not found.`),
      { status: 404 }
    );
  }
  return NextResponse.json(detail);
}
