import { NextRequest, NextResponse } from "next/server";
import { getAtlasService } from "@/application/atlas-service";
import { apiError, SystemsQuerySchema } from "@/contracts/schemas";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const parsed = SystemsQuerySchema.safeParse({
    q: sp.get("q") ?? "",
    service: sp.get("service") ?? "",
    status: sp.get("status") ?? "",
    category: sp.get("category") ?? "",
    scope: sp.get("scope") ?? "",
    page: sp.get("page") ?? 1,
    pageSize: sp.get("pageSize") ?? 20,
  });

  if (!parsed.success) {
    return NextResponse.json(
      apiError("VALIDATION_ERROR", "Invalid catalogue filter parameters", parsed.error.flatten()),
      { status: 422 }
    );
  }

  const result = getAtlasService().listSystemsCatalog({
    ...parsed.data,
    scope: parsed.data.scope || "all",
  });
  return NextResponse.json({
    data: result.systems,
    variants: result.variants,
    candidates: result.candidates,
    pagination: result.pagination,
    datasetVersion: result.datasetVersion,
  });
}
