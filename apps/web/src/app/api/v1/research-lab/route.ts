import { NextResponse } from "next/server";
import { getAtlasService, mergeResearchLabGovernance } from "@/application/atlas-service";
import { getSharedPostgresRepositoryIfConfigured } from "@/infrastructure/postgres/postgres-repository";

export const dynamic = "force-dynamic";

export async function GET() {
  const service = getAtlasService();
  let payload = service.getResearchLabPayload();
  const pgRepo = await getSharedPostgresRepositoryIfConfigured();
  if (pgRepo) {
    const [corrections, contributions] = await Promise.all([
      pgRepo.listCorrections(),
      pgRepo.listArchiveContributions(),
    ]);
    payload = mergeResearchLabGovernance(payload, corrections, contributions);
  }
  return NextResponse.json(payload, { status: 200 });
}
