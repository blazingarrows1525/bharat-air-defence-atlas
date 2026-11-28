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
- `ATLAS_STORAGE_BACKEND` — `sqlite` (default) | `postgres` (with `DATABASE_URL` and `scripts/postgres_migrate_and_seed.mjs`).
- `ATLAS_SESSION_SECRET` — >=32-character HMAC secret for editorial cookies (`503` fail-closed when unset).
- `ATLAS_ADMIN_CREDENTIALS` — Semicolon/comma-delimited `username:role:password` accounts for `/editorial`.
- `ATLAS_QUARANTINE_PYTHON` — Optional Python interpreter binary for `scripts/quarantine_extract.py` (defaults to `python` with `pypdf`).
- `ATLAS_AI_PROVIDER` — `extractive` (default, fail-closed) | `gemini` | `anthropic`.
- `GEMINI_API_KEY` / `ANTHROPIC_API_KEY` — Server-only optional keys; never exposed with `NEXT_PUBLIC_`.

## 4. Pre-Release Smoke Checklist

1. Verify `/api/v1/systems` returns `HTTP 200` with `19` verified systems (`2k22-tunguska`, `9k33-osa`, `akash`, `barak-1`, `barak-8`, `m1-volna`, `project-kusha`, `qrsam`, `s125-pechora`, `s400-triumf`, `s75-dvina`, `samar`, `sea-cat`, `spyder`, `strela-igla-manpads`, `trishul`, `vl-shtil`, `vlsrsam`, `vshorads`), `90` approved claims, `79` sources, `72` events, and `13` canonical conflicts.
2. Verify `/api/v1/lineage` returns `18` verified edges (`19` when `?includeDisputed=true`), `/api/v1/industry` returns `15` organisations and `21` relationships, and `/api/v1/procurement?systemId=sys_trishul` returns `5` Trishul milestones including Dec 2008 cancellation.
3. Verify `/api/v1/conflicts` returns `13` conflicts, `/api/v1/conflicts/CNF-AKASH-01` returns `HTTP 200` with `disposition_history`, and `/api/v1/evidence/coverage` returns `rubric_version = 2026.11.v1` with `19` snapshots.
4. Verify `/api/v1/countries` returns `8` `CoverageUniverse` countries (`united-states` showing `0` verified systems), `/api/v1/research-gaps` returns `16` gap records + heatmap matrices, and `/api/v1/datasets/rel_2026_11_v7_slice7` returns `36` live SHA-256 file manifests across `12` datasets (`v0.9.0-slice7`).
5. Verify `/api/v1/research-lab` returns `HTTP 200` with `mlLabReport`, `timelineAnomalies`, `releaseDiffs` (`6`), `linkHealth`, and PII-free `publicCorrectionLog`.
6. Verify `/api/v1/compare?systems=akash,barak-8,strela-igla-manpads` returns `HTTP 200` with `3` entries preserving `Not publicly verified` bounds and non-ranking caveats.
7. Verify `/api/v1/glossary` returns `14` bilingual EN/HI canonical terms excluding `machine_draft` translations (`gls_hypergolic` returns canonical EN fallback), `/api/v1/museum/trails` returns `3` trails with `review_health`, and `/api/v1/editorial/quarantine` returns `HTTP 401` unauthenticated (`503` on `/api/v1/editorial/login` when unset).
8. Verify `/api/v1/media` returns `HTTP 200` with `19` curated documentary entries (`/api/v1/media?systemId=sys_vlsrsam` returns `3`, `/api/v1/media?systemId=sys_akash` returns `5`, `/api/v1/media?systemId=sys_kusha` returns `2`).
9. Verify `/api/v1/assistant/query` cites `src_ddp_akash` on baseline range, cites `src_pib_1481713` (`70 km`) on `Barak-8 MR-SAM`, cites `src_pib_1700423` on Army ARHMD Make-II PSO for IGLA (`556` kits), rejects Trishul operational induction citing `relid=45524`, and abstains cleanly on `"Akash-NG warhead mass"`, `"VL-SRSAM maximum range"`, `"OSA-AK TELAR count"`, `"S-400 squadron count"`, `"Project Kusha maximum intercept range"`, `"Igla warhead weight"`, and quarantined uploads.
10. Verify `/api/v1/exports/{media,lineage,conflicts,coverage,countries,research_gaps,claims,glossary}?format=csv|json|jsonl` leak zero pending corrections, quarantined text, or unreviewed translations.
11. Verify security headers (`Content-Security-Policy` with scoped `youtube-nocookie.com` frame-src, `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`).
