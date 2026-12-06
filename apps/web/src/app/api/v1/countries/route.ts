import { NextRequest, NextResponse } from "next/server";
import { getAtlasService } from "@/application/atlas-service";
import { apiError, CountriesQuerySchema } from "@/contracts/schemas";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const parsed = CountriesQuerySchema.safeParse({
    role: sp.get("role") ?? undefined,
    q: sp.get("q") ?? undefined,
  });
  if (!parsed.success) {
    return NextResponse.json(
      apiError("VALIDATION_ERROR", "Invalid countries query parameters.", {
        issues: parsed.error.issues,
      }),
      { status: 400 }
    );
  }
  return NextResponse.json(getAtlasService().listCountries(parsed.data));
}
