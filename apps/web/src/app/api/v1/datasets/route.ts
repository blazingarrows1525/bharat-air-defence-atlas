import { NextResponse } from "next/server";
import { getAtlasService } from "@/application/atlas-service";

export const runtime = "nodejs";

export async function GET() {
  const releases = getAtlasService().listDatasetReleases();
  return NextResponse.json({ releases });
}
