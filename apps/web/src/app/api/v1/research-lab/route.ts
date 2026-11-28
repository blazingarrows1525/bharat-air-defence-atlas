import { NextResponse } from "next/server";
import { getAtlasService } from "@/application/atlas-service";

export const dynamic = "force-dynamic";

export async function GET() {
  const service = getAtlasService();
  return NextResponse.json(service.getResearchLabPayload(), { status: 200 });
}
