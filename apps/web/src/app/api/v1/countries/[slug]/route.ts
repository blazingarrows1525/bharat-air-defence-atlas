import { NextRequest, NextResponse } from "next/server";
import { getAtlasService } from "@/application/atlas-service";
import { apiError } from "@/contracts/schemas";

export const runtime = "nodejs";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const detail = getAtlasService().getCountryDetail(slug);
  if (!detail) {
    return NextResponse.json(apiError("NOT_FOUND", `Country '${slug}' not found`), { status: 404 });
  }
  return NextResponse.json(detail);
}
