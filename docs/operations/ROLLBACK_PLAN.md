# Rollback Plan (`ROLLBACK_PLAN.md`)

- **Owner:** DevOps / Release Engineer
- **Version:** 1.0.0
- **Status:** Accepted Baseline (Step 6 Complete)
- **Last Updated:** 2026-11-28
- **Dependencies:** [DEPLOYMENT_RUNBOOK.md](./DEPLOYMENT_RUNBOOK.md)

---

## 1. Trigger Conditions

Initiate immediate rollback if any release gate fails post-deploy:
- Unresolved `5xx` errors on `/`, `/systems/akash`, `/api/v1/*`, or `/assistant`.
- Any unapproved/quarantined claim, pending correction, or fabricated citation appearing in public output.
- Broken citation drawer or missing static 2D fallback on mobile/low-power devices.
- Newly discovered critical security vulnerability or CSP failure.

## 2. Rollback Procedures

### Application & Dataset Tag Rollback (Zero-Data-Loss)
1. Identify the last known-good annotated release tag (e.g., `git tag -l "v*"`).
2. Re-deploy the immutable artifact or checkout the prior release tag (`git checkout tags/<previous-tag>`) and re-run `node scripts/validate_seed_and_export.mjs && pnpm build`.
3. Verify `/api/v1/systems/akash` and `/api/v1/assistant/query` smoke checks pass before restoring traffic.

### Database Schema Migration Rollback (Release 2–3 PostgreSQL)
- Every additive schema change preserves backward compatibility for one release window; emergency rollback uses pre-migration point-in-time snapshot restore verified monthly in staging.
- Because Release 1 seed data is derived deterministically from version-controlled JSONL/JSON in `data/seed/`, rebuilding `atlas.sqlite` from a reverted Git tag guarantees 100% reproducible dataset state.

### Emergency AI Degradation Switch
- Set `ATLAS_AI_PROVIDER=extractive` to disable external LLM calls instantaneously while keeping citation-grounded research assistance active.
