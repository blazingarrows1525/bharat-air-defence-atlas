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

1. Verify `/api/v1/systems` returns `HTTP 200` with `6` verified systems (`akash`, `s75-dvina`, `s125-pechora`, `sea-cat`, `m1-volna`, `vlsrsam`), `51` approved claims, `44` sources, and `39` events.
2. Verify `/api/v1/media?systemId=sys_vlsrsam` returns `HTTP 200` with `3` documentary media entries and `/api/v1/media?systemId=sys_akash` returns `4` entries.
3. Verify `/api/v1/assistant/query` cites `src_ddp_akash` on baseline range, cites `src_pib_2115509` on VL-SRSAM 26 Mar 2025 trial, and abstains cleanly on `"Akash-NG warhead mass"` or `"VL-SRSAM maximum range"`.
4. Verify `/api/v1/exports/media?format=csv` and `/api/v1/exports/claims?format=csv` leak zero pending corrections or unapproved records.
5. Verify security headers (`Content-Security-Policy` with scoped `youtube-nocookie.com` frame-src, `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`).
