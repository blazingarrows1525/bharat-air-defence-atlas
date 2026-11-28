import { NextRequest, NextResponse } from "next/server";
import { getAtlasService } from "@/application/atlas-service";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  return NextResponse.json(
    getAtlasService().listCountries({
      role: sp.get("role") ?? "",
      q: sp.get("q") ?? "",
    })
  );
}
