import fs from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import {
  createModelProviderAdapter,
  ExtractiveCitationAdapter,
  runFailClosedAssistantQuery,
} from "../../src/infrastructure/rag/extractive-provider";
import {
  AnthropicProviderAdapter,
  GeminiProviderAdapter,
} from "../../src/infrastructure/rag/cloud-providers";
import { getStorageBackendStatus } from "../../src/infrastructure/postgres/postgres-repository";
import { SqliteAtlasRepository } from "../../src/infrastructure/sqlite/atlas-repository";

const repoRoot = path.resolve(__dirname, "..", "..", "..", "..");

describe("Release 3 Cloud Provider Adapters & Postgres Staging", () => {
  const repo = new SqliteAtlasRepository({ dbPath: ":memory:", repoRoot });
  const fallback = new ExtractiveCitationAdapter();

  it("fails closed to ExtractiveCitationAdapter when cloud keys or provider flags are unset", () => {
    expect(createModelProviderAdapter({}).adapterName).toContain("extractive-citation-v1");
    expect(
      createModelProviderAdapter({ ATLAS_AI_PROVIDER: "gemini", GEMINI_API_KEY: "" }).adapterName
    ).toContain("extractive-citation-v1");
    expect(
      createModelProviderAdapter({ ATLAS_AI_PROVIDER: "anthropic", ANTHROPIC_API_KEY: "  " }).adapterName
    ).toContain("extractive-citation-v1");

    const gemini = createModelProviderAdapter({
      ATLAS_AI_PROVIDER: "gemini",
      GEMINI_API_KEY: "test-gemini-key",
    });
    expect(gemini.adapterName).toContain("gemini");

    const anthropic = createModelProviderAdapter({
      ATLAS_AI_PROVIDER: "anthropic",
      ANTHROPIC_API_KEY: "test-anthropic-key",
    });
    expect(anthropic.adapterName).toContain("anthropic");
  });

  it("GeminiProviderAdapter cites retrieved claims, strips hallucinated claimIds, and degrades safely on error", async () => {
    const okFetch = vi.fn(async () =>
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      status: "answered",
                      answer: "Baseline Akash operates from 4.5 km to 25 km (clm_akash_009).",
                      citedClaimIds: ["clm_akash_009", "clm_hallucinated_999"],
                      missingEvidenceNote: null,
                    }),
                  },
                ],
              },
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    ) as unknown as typeof fetch;

    const adapter = new GeminiProviderAdapter({
      apiKey: "test-key",
      fetchImpl: okFetch,
      fallback,
    });

    const okRes = await runFailClosedAssistantQuery(repo, adapter, {
      question: "What is the operational range of the baseline Akash missile?",
    });
    expect(okRes.status).toBe("answered");
    expect(okRes.answer).toContain("4.5 km to 25 km");
    expect(okRes.citations.every((c) => c.claimId === "clm_akash_009")).toBe(true);

    // Hallucinated-only citations fail closed to abstained
    const fakeCitationFetch = vi.fn(async () =>
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      status: "answered",
                      answer: "Unsourced claim",
                      citedClaimIds: ["clm_nonexistent"],
                      missingEvidenceNote: null,
                    }),
                  },
                ],
              },
            },
          ],
        }),
        { status: 200 }
      )
    ) as unknown as typeof fetch;

    const strictAbstain = await runFailClosedAssistantQuery(
      repo,
      new GeminiProviderAdapter({ apiKey: "test-key", fetchImpl: fakeCitationFetch, fallback }),
      { question: "What is the operational range of baseline Akash?" }
    );
    expect(strictAbstain.status).toBe("abstained");
    expect(strictAbstain.citations).toHaveLength(0);

    // HTTP 500 degrades seamlessly to deterministic extractive baseline
    const failFetch = vi.fn(async () => new Response("Upstream timeout", { status: 500 })) as unknown as typeof fetch;
    const degraded = await runFailClosedAssistantQuery(
      repo,
      new GeminiProviderAdapter({ apiKey: "test-key", fetchImpl: failFetch, fallback }),
      { question: "What is the operational range of baseline Akash?" }
    );
    expect(degraded.status).toBe("answered");
    expect(degraded.providerAdapter).toContain("extractive-citation-v1");
  });

  it("AnthropicProviderAdapter enforces safety/unverified pre-guards and verifies cited responses", async () => {
    const fetchMock = vi.fn(async () =>
      new Response(
        JSON.stringify({
          content: [
            {
              type: "text",
              text: JSON.stringify({
                status: "answered",
                answer: "Sea Cat measured 1,490 mm with 68 kg launch mass on Nilgiri-class frigates.",
                citedClaimIds: ["clm_seacat_003"],
                missingEvidenceNote: null,
              }),
            },
          ],
        }),
        { status: 200 }
      )
    ) as unknown as typeof fetch;

    const adapter = new AnthropicProviderAdapter({
      apiKey: "test-key",
      fetchImpl: fetchMock,
      fallback,
    });

    const unverifiedRes = await runFailClosedAssistantQuery(repo, adapter, {
      question: "What is the exact warhead weight in kg of S-400 Triumf?",
    });
    expect(unverifiedRes.status).toBe("abstained");
    expect(fetchMock).not.toHaveBeenCalled();

    const okRes = await runFailClosedAssistantQuery(repo, adapter, {
      question: "What is Sea Cat length and weight in NavWeaps?",
    });
    expect(okRes.status).toBe("answered");
    expect(okRes.citations.some((c) => c.claimId === "clm_seacat_003")).toBe(true);
  });

  it("stages idempotent PostgreSQL + pgvector DDL and reports storage status cleanly", () => {
    const status = getStorageBackendStatus({});
    expect(status.mode).toBe("sqlite");
    expect(status.configuredDatabaseUrl).toBe(false);
    expect(status.postgresSchemaReady).toBe(true);

    const ddl = fs.readFileSync(status.postgresSchemaPath, "utf8");
    expect(ddl).toContain("CREATE EXTENSION IF NOT EXISTS vector");
    expect(ddl).toContain("embedding vector(768)");
    expect(ddl).toContain("correction_submissions");

    const pgFlagged = getStorageBackendStatus({
      ATLAS_STORAGE_BACKEND: "postgres",
      DATABASE_URL: "postgresql://user:pass@localhost:5432/atlas",
    });
    expect(pgFlagged.mode).toBe("postgres");
  });
});
