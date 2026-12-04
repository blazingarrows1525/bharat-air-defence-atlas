import { NextResponse } from "next/server";
import { getAtlasService } from "@/application/atlas-service";
import {
  getSharedPostgresRepositoryIfConfigured,
  getStorageBackendStatus,
} from "@/infrastructure/postgres/postgres-repository";
import { isEditorialAuthConfigured } from "@/infrastructure/security/rbac";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const service = getAtlasService();
  const indiaSystems = service.listSystemsCatalog({ scope: "india_focus", page: 1, pageSize: 100 });
  const comparators = service.listSystemsCatalog({
    scope: "global_comparator",
    page: 1,
    pageSize: 100,
  });
  const storage = getStorageBackendStatus();

  let postgresReachable: boolean | null = null;
  if (storage.mode === "postgres") {
    try {
      const pgRepo = await getSharedPostgresRepositoryIfConfigured();
      if (pgRepo) {
        await pgRepo.listDatasetReleases();
        postgresReachable = true;
      } else {
        postgresReachable = false;
      }
    } catch {
      postgresReachable = false;
    }
  }

  const aiChoice = (process.env.ATLAS_AI_PROVIDER ?? "extractive").trim().toLowerCase();
  const hasGeminiKey = Boolean(process.env.GEMINI_API_KEY?.trim());
  const hasAnthropicKey = Boolean(process.env.ANTHROPIC_API_KEY?.trim());
  const activeAiAdapter =
    aiChoice === "gemini" && hasGeminiKey
      ? "gemini"
      : aiChoice === "anthropic" && hasAnthropicKey
        ? "anthropic"
        : "extractive_deterministic";

  const approvedReleases = service
    .listDatasetReleases()
    .filter((rel) => rel.approval_status === "approved")
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
  const latestRelease = approvedReleases[0] ?? null;

  const healthy = storage.mode !== "postgres" || postgresReachable === true;

  return NextResponse.json(
    {
      status: healthy ? "ok" : "degraded",
      service: "bharat-air-defence-atlas",
      datasetVersion: service.getDatasetVersion(),
      indiaSystemsVerified: indiaSystems.pagination.totalItems,
      globalComparators: comparators.pagination.totalItems,
      totalPublishedDossiers:
        indiaSystems.pagination.totalItems + comparators.pagination.totalItems,
      latestApprovedRelease: latestRelease
        ? {
            releaseId: latestRelease.release_id,
            version: latestRelease.version,
            dataCutoff: latestRelease.data_cutoff,
            freezeStatus: latestRelease.freeze_status ?? "not_recorded",
            frozenAt: latestRelease.frozen_at ?? null,
          }
        : null,
      storageBackend: {
        mode: storage.mode,
        configuredDatabaseUrl: storage.configuredDatabaseUrl,
        postgresSchemaReady: storage.postgresSchemaReady,
        postgresReachable,
      },
      editorialAuthConfigured: isEditorialAuthConfigured(),
      aiProvider: activeAiAdapter,
    },
    { status: healthy ? 200 : 503 }
  );
}
