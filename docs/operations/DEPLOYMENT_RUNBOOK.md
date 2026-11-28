# Deployment Runbook (`DEPLOYMENT_RUNBOOK.md`)

- **Owner:** DevOps / Release Engineer
- **Version:** 1.0.0
- **Status:** Accepted Baseline (Step 6 Complete)
- **Last Updated:** 2026-11-28
- **Dependencies:** [ARCHITECTURE.md](../architecture/ARCHITECTURE.md), [ROLLBACK_PLAN.md](./ROLLBACK_PLAN.md)

---

## 1. Environments

| Environment | Purpose | Persistence | AI Adapter Default |
|---|---|---|---|
| **Local Development** | Authoring, unit/E2E verification | Local SQLite (`node:sqlite` + FTS5) seeded from `data/seed/` | `ExtractiveCitationAdapter` (offline deterministic) |
| **CI Verification** | Automated PR/push gates | Ephemeral test DB per run | `ExtractiveCitationAdapter` |
| **Staging / Public Beta (Release 2–3)** | Pre-release QA, real DB & storage checks | Managed PostgreSQL + `pgvector` + private quarantine object bucket | Configurable `ModelProviderPort` (`GeminiProviderAdapter` / `Extractive` fallback) |
| **Production (Release 3+)** | Public educational release | Managed PostgreSQL + daily encrypted backups | Rate-limited `ModelProviderPort` with strict validator |

## 2. Clean-Clone Run & Verification Steps

```powershell
# 1. Validate research seed integrity and regenerate CSV exports
node scripts/validate_seed_and_export.mjs

# 2. Install web dependencies cleanly from lockfile
Set-Location apps/web
pnpm install --frozen-lockfile

# 3. Typecheck, lint, unit/integration/RAG evals, and production build
pnpm tsc --noEmit
pnpm lint
pnpm test
pnpm build

# 4. Run Playwright E2E + Axe-Core accessibility verification
pnpm test:e2e
```

## 3. Environment Variables (Never Commit `.env`)

Copy `.env.example` to `.env.local` if enabling optional staging integrations:
- `ATLAS_DB_PATH` — Optional path to SQLite file (defaults to `apps/web/.data/atlas.sqlite` seeded automatically from `data/seed/`).
- `ATLAS_AI_PROVIDER` — `extractive` (default, fail-closed) | `gemini` | `anthropic`.
- `GEMINI_API_KEY` / `ANTHROPIC_API_KEY` — Server-only optional keys; never exposed with `NEXT_PUBLIC_`.

## 4. Pre-Release Smoke Checklist

1. Verify `/api/v1/systems` returns `HTTP 200` with `8` verified systems (`9k33-osa`, `akash`, `m1-volna`, `s125-pechora`, `s75-dvina`, `sea-cat`, `trishul`, `vlsrsam`), `61` approved claims, `55` sources, `48` events, and `11` canonical conflicts.
2. Verify `/api/v1/lineage` returns `12` verified edges (`13` when `?includeDisputed=true`), `/api/v1/industry` returns `13` organisations and `12` relationships, and `/api/v1/procurement?systemId=sys_trishul` returns `5` Trishul milestones including Dec 2008 cancellation.
3. Verify `/api/v1/conflicts` returns `11` conflicts, `/api/v1/conflicts/CNF-AKASH-01` returns `HTTP 200` with `disposition_history`, and `/api/v1/evidence/coverage` returns `rubric_version = 2026.11.v1` with `8` snapshots.
4. Verify `/api/v1/media?systemId=sys_vlsrsam` returns `HTTP 200` with `3` documentary media entries and `/api/v1/media?systemId=sys_akash` returns `4` entries.
5. Verify `/api/v1/assistant/query` cites `src_ddp_akash` on baseline range, rejects Trishul operational induction citing `relid=45524`, and abstains cleanly on `"Akash-NG warhead mass"`, `"VL-SRSAM maximum range"`, or `"OSA-AK TELAR count"`.
6. Verify `/api/v1/exports/media?format=csv`, `/api/v1/exports/lineage?format=csv`, `/api/v1/exports/conflicts?format=csv`, `/api/v1/exports/coverage?format=json`, and `/api/v1/exports/claims?format=csv` leak zero pending corrections or unapproved records.
7. Verify security headers (`Content-Security-Policy` with scoped `youtube-nocookie.com` frame-src, `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`).
