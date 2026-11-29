import type { AssistantResponse } from "../domain/types";
import type { PostgresAtlasRepository } from "../infrastructure/postgres/postgres-repository";
import { getSharedPostgresRepositoryIfConfigured } from "../infrastructure/postgres/postgres-repository";
import {
  createModelProviderAdapter,
  runFailClosedAssistantQuery,
  type AssistantRetrievalPort,
} from "../infrastructure/rag/extractive-provider";
import type { AtlasRepository } from "../infrastructure/sqlite/atlas-repository";
import { getSharedAtlasRepository } from "./atlas-service";

/**
 * Selects PostgreSQL hybrid claim retrieval when configured, otherwise SQLite FTS5.
 */
export function createAssistantRetrievalPort(
  sqliteRepo: AtlasRepository,
  pgRepo: Pick<PostgresAtlasRepository, "searchApprovedClaimsHybrid"> | null
): AssistantRetrievalPort {
  if (!pgRepo) {
    return sqliteRepo;
  }
  return {
    searchApprovedClaims: (query, systemId) => pgRepo.searchApprovedClaimsHybrid(query, systemId),
    listSubsystems: (systemId) => sqliteRepo.listSubsystems(systemId),
    listCandidates: () => sqliteRepo.listCandidates(),
  };
}

export async function queryResearchAssistant(input: {
  question: string;
  systemId?: string;
}): Promise<AssistantResponse> {
  const sqliteRepo = getSharedAtlasRepository();
  const pgRepo = await getSharedPostgresRepositoryIfConfigured();
  const retrievalPort = createAssistantRetrievalPort(sqliteRepo, pgRepo);
  const provider = createModelProviderAdapter();
  return runFailClosedAssistantQuery(retrievalPort, provider, input);
}
