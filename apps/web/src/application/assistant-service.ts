import type { AssistantResponse } from "../domain/types";
import {
  createModelProviderAdapter,
  runFailClosedAssistantQuery,
} from "../infrastructure/rag/extractive-provider";
import { getSharedAtlasRepository } from "./atlas-service";

export async function queryResearchAssistant(input: {
  question: string;
  systemId?: string;
}): Promise<AssistantResponse> {
  const repo = getSharedAtlasRepository();
  const provider = createModelProviderAdapter();
  return runFailClosedAssistantQuery(repo, provider, input);
}
