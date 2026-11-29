# Database Backup, Point-in-Time Restore & Disaster Recovery (`BACKUP_AND_RECOVERY.md`)

- **Owner:** DevOps / Platform Reliability Lead
- **Version:** 1.0.0
- **Status:** Active Operations Standard (`v1.0.0`)
- **Last Updated:** 2026-11-29
- **Dependencies:** [DEPLOYMENT_RUNBOOK.md](./DEPLOYMENT_RUNBOOK.md), [ROLLBACK_PLAN.md](./ROLLBACK_PLAN.md), [PRIVACY_AND_RETENTION.md](../security/PRIVACY_AND_RETENTION.md)

---

## 1. Recovery Principles & Source-of-Truth Hierarchy

**Bharat Air Defence Atlas** separates immutable scholarly seed data from mutable editorial/community queues:

1. **Authoritative Canonical Research Corpus (`data/seed/` + `git` history):**
   - `systems.json`, `sources.jsonl`, `claims.jsonl`, `timeline_events.jsonl`, `media.jsonl`, `media_claim_links.jsonl`, `lineage.jsonl`, `organisations.json`, `organisation_relationships.jsonl`, `conflicts.jsonl`, `countries.json`, `research_gaps.jsonl`, `glossary.json`, `museum_trails.json`, and `releases.jsonl` are version-controlled in Git with SHA-256 export checksums (`rel_2026_11_v8_slice8`).
   - Rebuilding any clean PostgreSQL/SQLite instance from seed takes under 5 seconds via `node scripts/validate_seed_and_export.mjs` and `node scripts/postgres_migrate_and_seed.mjs`.
2. **Mutable Operational Tables (`PostgreSQL` when `DATABASE_URL` configured / local `SQLite`):**
   - `correction_submissions`, `archive_contributions` (consent-gated oral histories), `quarantined_uploads`, and `audit_logs` contain user/reviewer submissions and audit history NOT regenerated from `data/seed/`.

---

## 2. Backup Objectives (`RPO` / `RTO`)

| Layer | Mechanism | RPO Target | RTO Target |
|---|---|---|---|
| **Canonical Seed Corpus** | Signed Git commits + immutable `DatasetRelease` SHA-256 manifests (`/datasets`) | `0` commits | `< 5 min` (`git checkout` + re-seed) |
| **Managed PostgreSQL (`DATABASE_URL`)** | Automated daily encrypted snapshots + Neon/RDS Point-in-Time Recovery (WAL archiving) | `<= 1 hour` (PITR) | `< 15 min` |
| **Quarantined Upload Objects** | Private encrypted S3/R2/Vercel Blob prefix (`atlas-quarantine/`) excluded from public CDN | `<= 24 hours` | `< 30 min` |

---

## 3. PostgreSQL Migration & Seed Rehydration Procedure

```powershell
# 1. Verify seed integrity locally before any database operation
node scripts/validate_seed_and_export.mjs

# 2. Apply idempotent schema & pgvector indexes (001_initial_pgvector_schema.sql) and re-sync approved seed tables
$env:DATABASE_URL="postgres://<USER>:<PASSWORD>@<HOST>/<DB>?sslmode=require"
node scripts/postgres_migrate_and_seed.mjs
```

- Notice: `postgres_migrate_and_seed.mjs` and `SqliteAtlasRepository.initializeAndSeed()` refresh curated seed tables transactionally while **never truncating** `correction_submissions`, `archive_contributions`, `quarantined_uploads`, or `audit_logs`.

---

## 4. Point-in-Time Recovery & Quarterly Drill Protocol

1. **Pre-Restore Snapshot:** Before any restore, capture a manual pre-restore DB snapshot so current `audit_logs` and recent `archive_contributions` are preserved.
2. **Encrypted Dump Verification (`pg_dump` / `pg_restore`):**
   - Restore to an isolated staging database (`DATABASE_URL_RESTORE_TEST`).
   - Verify row counts for `systems` (`24`), `claims` (`102`), `sources` (`101`), `archive_contributions`, `correction_submissions`, and `audit_logs`.
   - Confirm zero leaked pending `quarantined_pending` rows in `/api/v1/exports/*` or `/api/v1/research-lab`.
3. **Quarantine Storage Recovery:** Validate SHA-256 hashes recorded in `quarantined_uploads.sha256` match restored blob payloads before re-enabling `/editorial` uploads.
4. **Incident & Rollback Handoff:** Follow [ROLLBACK_PLAN.md](./ROLLBACK_PLAN.md) if reverting an application deployment concurrently with database PITR.
