import { NextRequest, NextResponse } from "next/server";
import { getAtlasService } from "@/application/atlas-service";
import { apiError, LineageQuerySchema } from "@/contracts/schemas";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const parsed = LineageQuerySchema.safeParse({
    entityId: sp.get("entityId") ?? "",
    relationType: sp.get("relationType") ?? "",
    includeDisputed: sp.get("includeDisputed") ?? "false",
  });

  if (!parsed.success) {
    return NextResponse.json(
      apiError("VALIDATION_ERROR", "Invalid lineage filter parameters", parsed.error.flatten()),
      { status: 422 }
    );
  }

  return NextResponse.json(
    getAtlasService().listLineage({
      entityId: parsed.data.entityId || undefined,
      relationType: parsed.data.relationType || undefined,
      includeDisputed: parsed.data.includeDisputed === "true",
    })
  );
}
