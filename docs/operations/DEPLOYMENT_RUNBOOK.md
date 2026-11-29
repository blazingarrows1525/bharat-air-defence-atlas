# Deployment Runbook (`DEPLOYMENT_RUNBOOK.md`)

- **Owner:** DevOps / Release Engineer
- **Version:** 1.2.0
- **Status:** Production `v1.1.0` (`22 / 22` India + Runtime PostgreSQL Bridge) Verified Standard
- **Last Updated:** 2026-11-29
- **Dependencies:** [ARCHITECTURE.md](../architecture/ARCHITECTURE.md), [ROLLBACK_PLAN.md](./ROLLBACK_PLAN.md), [BACKUP_AND_RECOVERY.md](./BACKUP_AND_RECOVERY.md)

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
- `ATLAS_STORAGE_BACKEND` — `sqlite` (default) | `postgres` (with `DATABASE_URL` and `scripts/postgres_migrate_and_seed.mjs`).
- `ATLAS_SESSION_SECRET` — >=32-character HMAC secret for editorial cookies (`503` fail-closed when unset).
- `ATLAS_ADMIN_CREDENTIALS` — Semicolon/comma-delimited `username:role:password` accounts for `/editorial`.
- `ATLAS_QUARANTINE_PYTHON` — Optional Python interpreter binary for `scripts/quarantine_extract.py` (defaults to `python` with `pypdf`).
- `ATLAS_AI_PROVIDER` — `extractive` (default, fail-closed) | `gemini` | `anthropic`.
- `GEMINI_API_KEY` / `ANTHROPIC_API_KEY` — Server-only optional keys; never exposed with `NEXT_PUBLIC_`.

## 4. Pre-Release Smoke Checklist

1. Verify `/api/v1/systems?scope=india_focus&pageSize=50` returns `HTTP 200` with `22` India-verified systems (`22 / 22`) and `/api/v1/systems?scope=global_comparator` returns `3` strictly isolated Global Comparators (`mim-104-patriot`, `sampt-aster-30`, `hq-9`), alongside `107` approved claims, `107` sources, `82` events, and `15` canonical conflicts.
2. Verify `/api/v1/lineage` returns `22` verified edges (`23` when `?includeDisputed=true`), `/api/v1/industry` returns `18` organisations and `25` relationships, and `/api/v1/procurement?systemId=sys_trishul` returns `5` Trishul milestones including Dec 2008 cancellation.
3. Verify `/api/v1/conflicts` returns `15` conflicts, `/api/v1/conflicts/CNF-OSAM-01` and `/api/v1/conflicts/CNF-STRELA10-01` return `HTTP 200`, and `/api/v1/evidence/coverage` returns `rubric_version = 2026.11.v1` with `25` snapshots (`operators = not_applicable` on comparators and closed Trishul TD).
4. Verify `/api/v1/countries` returns `8` `CoverageUniverse` countries (`united-states`, `france`, `china` linked strictly to comparator baselines), `/api/v1/research-gaps` returns `16` gap records + heatmap matrices, and `/api/v1/datasets/rel_2026_11_v9_slice9` returns `36` live SHA-256 file manifests across `12` datasets (`v1.1.0`).
5. Verify `/api/v1/research-lab` returns `HTTP 200` with `mlLabReport`, `timelineAnomalies`, `releaseDiffs` (`8`), `linkHealth`, PII-free `publicCorrectionLog`, and PII-free `contributionSummary`.
6. Verify `/technology`, `/operational-history`, `/museum` Classroom Source Exercises, and `/contribute` consent-gated quarantine (`/api/v1/contributions` returns `422` without `consentConfirmed=true`, `/api/v1/editorial/contributions` fails closed `401` unauthenticated).
7. Verify `/api/v1/glossary` returns `16` bilingual EN/HI canonical terms (`gls_akashteer`, `gls_iadws` included; `machine_draft` excluded), `/api/v1/museum/trails` returns `3` trails with `review_health`, and `/api/v1/media` returns `29` curated assets.
8. Verify `/api/v1/assistant/query` rejects false Indian service premises for `Patriot`/`HQ-9`, distinguishes `Akashteer`/`IADWS` as C2/integration architectures, cites `src_indianexpress_kvadrat_2012`, `src_toi_strela10_2026`, & `src_br_durg_class` (`4K33 Osa-M`), and abstains cleanly on undisclosed `9M33M` / `HQ-9` round masses/dimensions, `Akash-NG` warhead, and quarantined inputs.

---

## 5. Owner Cloud Activation Guide (When Moving Beyond Zero-Config SQLite)

The production app works cleanly out of the box with zero cloud credentials (`sqlite` + deterministic `ExtractiveCitationAdapter`). Whenever you decide to enable persistent multi-instance PostgreSQL storage, live `/editorial` login, or cloud LLM answer synthesis on Vercel:

1. **Managed PostgreSQL (`pgvector`) Persistence:**
   - Provision a managed Postgres database (e.g., Vercel Marketplace **Neon Postgres** linked to `bharat-air-defence-atlas`) to populate `DATABASE_URL`.
   - Run the idempotent migration and seeder once from repo root:
     ```powershell
     $env:DATABASE_URL="postgresql://..."
     node scripts/postgres_migrate_and_seed.mjs
     ```
   - Set Vercel Project Environment Variables:
     - `DATABASE_URL` = `<your Neon connection string>`
     - `ATLAS_STORAGE_BACKEND` = `postgres`
   - Once set, `/api/v1/contributions`, `/api/v1/corrections`, `/api/v1/editorial/*`, and `/api/v1/research-lab` automatically route persistent writes and PII-safe counts through `PostgresAtlasRepository`.

2. **Fail-Closed `/editorial` RBAC Authentication:**
   - Generate a random >=32-byte HMAC session secret:
     ```powershell
     node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
     ```
   - Set Vercel Project Environment Variables:
     - `ATLAS_SESSION_SECRET` = `<generated 64-char hex string>`
     - `ATLAS_ADMIN_CREDENTIALS` = `lead_editor:admin:<strong-password>,reviewer_in:reviewer:<strong-password>`

3. **Optional Cloud LLM Grounded Synthesis (Still Fail-Closed):**
   - Set either `ATLAS_AI_PROVIDER=gemini` + `GEMINI_API_KEY=<key>` **or** `ATLAS_AI_PROVIDER=anthropic` + `ANTHROPIC_API_KEY=<key>` in Vercel Project Environment Variables, then redeploy from the Vercel Dashboard.
