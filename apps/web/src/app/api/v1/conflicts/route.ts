import { NextRequest, NextResponse } from "next/server";
import { getAtlasService } from "@/application/atlas-service";
import { apiError, ConflictsQuerySchema } from "@/contracts/schemas";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const parsed = ConflictsQuerySchema.safeParse({
    subjectId: sp.get("subjectId") ?? "",
    conflictType: sp.get("conflictType") ?? "",
    status: sp.get("status") ?? "",
    q: sp.get("q") ?? "",
  });

  if (!parsed.success) {
    return NextResponse.json(
      apiError("VALIDATION_ERROR", "Invalid conflict filter parameters", parsed.error.flatten()),
      { status: 422 }
    );
  }

  return NextResponse.json(getAtlasService().listConflicts(parsed.data));
}
