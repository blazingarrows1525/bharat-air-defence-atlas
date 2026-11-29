# Bharat Air Defence Atlas

> **Independent Public-History & Source-Audited Reference Platform**  
> **Important Notice:** This is an independent educational research project. It is **not** affiliated with, endorsed by, or speaking on behalf of the Government of India, Ministry of Defence, DRDO, the Indian Armed Forces, BDL, or BEL.

**Repository:** `https://github.com/blazingarrows1525/bharat-air-defence-atlas`  
**Live Deployment:** `https://bharat-air-defence-atlas.vercel.app`  
**Research Baseline Cut-Off:** 29 November 2026 (Release 3 `v1.0.0` Complete)  
**Current Delivery Stage:** Release 3 `v1.0.0` (`21 / 22` Verified India SAM Families across Batches 01–08 + `3` Isolated Global Comparators, `1 / 22` Honest Holdout [`Osa-M`]; `37` Variants, `101` Sources, `102` Claims, `78` Timeline Events, `28` Documentary Media Assets & `/media`, `/technology`, `/operational-history`, Qualified `/compare`, `16` EN/HI Glossary Terms, `3` Curated Museum Trails + Classroom Exercises, Consent-Gated `/contribute` Quarantine, Reproducible CUDA/CPU ML Research Lab + Model Card, Fail-Closed RBAC `/editorial` & Python `pypdf` Upload Quarantine, Async `PostgresAtlasRepository`, `8` SHA-256 Dataset Releases across `12` datasets)

---

## What This Platform Is

**Bharat Air Defence Atlas** builds a deeply sourced, variant-accurate, fail-closed digital record of India's surface-to-air missile (SAM) heritage, connecting primary official publications, parliamentary replies, audit findings, industrial records, interactive 3D/2D educational visualizers, and a strictly citation-grounded research assistant.

### Non-Negotiable Standards
- **Atomic Claim Provenance:** Every published factual statement links to a verified source ID, canonical URL, date, and page/paragraph locator.
- **Explicit Uncertainty:** Unverified fields render honestly as `Not publicly verified` — never coerced to `0` or guessed.
- **Source Conflict Preservation:** Discrepancies (such as 2014 initial commissioning vs. 10 July 2015 formal IAF ceremony, or CAG Paragraph 2.1 redaction) are surfaced transparently.
- **Operational Security Boundary:** Zero live deployment coordinates, coverage arcs, radar blind spots, or tactical employment guidance.

## Repository Structure

```text
/apps/web               # Next.js 16 App Router frontend, API route handlers, 3D/2D viewer & SQLite FTS5 store
/data/seed              # Authoritative verified JSON/JSONL records (sources, systems, claims, events, glossary)
/docs                   # Charter, methodology, candidate register, dossiers, ADRs, OpenAPI, security, QA & ops
/scripts                # Seed referential integrity validator & deterministic CSV generator
```

## Quick Start (Local Development & Verification)

```powershell
# 1. Validate seed data and regenerate CSV registers
node scripts/validate_seed_and_export.mjs

# 2. Install & run Next.js application
Set-Location apps/web
pnpm install --frozen-lockfile
pnpm dev
```

Visit `http://localhost:3000`.

### Quality Gates

```powershell
Set-Location apps/web
pnpm tsc --noEmit
pnpm lint
pnpm test
pnpm build
pnpm test:e2e
```

## Documentation Index (Section 21 Deliverables)

- **Audit & Status:** [REPO_AUDIT.md](./REPO_AUDIT.md) · [BASELINE_AUDIT.md](./docs/audits/BASELINE_AUDIT.md) · [KNOWN_ISSUES.md](./docs/audits/KNOWN_ISSUES.md) · [UPGRADE_PLAN.md](./docs/operations/UPGRADE_PLAN.md) · [PROJECT_STATUS.md](./PROJECT_STATUS.md) · [CHANGELOG.md](./CHANGELOG.md)
- **Charter & Methodology:** [PROJECT_CHARTER.md](./docs/PROJECT_CHARTER.md) · [SCOPE_AND_TAXONOMY.md](./docs/SCOPE_AND_TAXONOMY.md) · [RESEARCH_METHODOLOGY.md](./docs/RESEARCH_METHODOLOGY.md) · [RESEARCH_PLAN.md](./docs/RESEARCH_PLAN.md)
- **Evidence & Systems:** [SYSTEM_CANDIDATES.md](./docs/SYSTEM_CANDIDATES.md) · [SYS-AKASH.md](./docs/system-dossiers/SYS-AKASH.md) · [SYS-VL-SRSAM.md](./docs/system-dossiers/SYS-VL-SRSAM.md) · [SYS-TRISHUL.md](./docs/system-dossiers/SYS-TRISHUL.md) · [SYS-9K33-OSA.md](./docs/system-dossiers/SYS-9K33-OSA.md) · [SYS-S75-DVINA.md](./docs/system-dossiers/SYS-S75-DVINA.md) · [SYS-S125-PECHORA.md](./docs/system-dossiers/SYS-S125-PECHORA.md) · [SYS-SEA-CAT.md](./docs/system-dossiers/SYS-SEA-CAT.md) · [SYS-M1-VOLNA.md](./docs/system-dossiers/SYS-M1-VOLNA.md) · [SOURCE_REGISTER.csv](./docs/SOURCE_REGISTER.csv) · [CLAIM_REGISTER.csv](./docs/CLAIM_REGISTER.csv) · [TIMELINE_EVENTS.csv](./docs/TIMELINE_EVENTS.csv) · [MEDIA_REGISTER.csv](./docs/MEDIA_REGISTER.csv) · [LINEAGE_REGISTER.csv](./docs/LINEAGE_REGISTER.csv) · [INDUSTRY_RELATIONSHIPS.csv](./docs/INDUSTRY_RELATIONSHIPS.csv) · [CONFLICT_REGISTER.csv](./docs/CONFLICT_REGISTER.csv) · [COUNTRY_PROFILES.csv](./docs/COUNTRY_PROFILES.csv) · [RESEARCH_GAP_REGISTER.csv](./docs/RESEARCH_GAP_REGISTER.csv) · [GLOSSARY_REGISTER.csv](./docs/GLOSSARY_REGISTER.csv) · [MUSEUM_TRAILS.csv](./docs/MUSEUM_TRAILS.csv) · [RELEASE_REGISTER.csv](./docs/RELEASE_REGISTER.csv) · [CONFLICTS_AND_GAPS.md](./docs/CONFLICTS_AND_GAPS.md) · [EXCLUSIONS.md](./docs/EXCLUSIONS.md)
- **Architecture & Contracts:** [ARCHITECTURE.md](./docs/architecture/ARCHITECTURE.md) · [TOOLING_EVALUATION.md](./docs/architecture/TOOLING_EVALUATION.md) · [DATA_DICTIONARY.md](./docs/DATA_DICTIONARY.md) · [openapi.yaml](./docs/API_CONTRACTS/openapi.yaml) · [ADRs](./docs/adr/ADR-001-unified-nextjs-and-modular-domain.md)
- **Design & 3D:** [DESIGN_RESEARCH.md](./docs/DESIGN_RESEARCH.md) · [DESIGN_SYSTEM.md](./docs/DESIGN_SYSTEM.md) · [3D_ASSET_REGISTER.csv](./docs/3D_ASSET_REGISTER.csv)
- **AI & Security:** [MODEL_EVALUATION.md](./docs/ai/MODEL_EVALUATION.md) · [MODEL_CARD_SLICE6.md](./docs/ai/MODEL_CARD_SLICE6.md) · [AI_RAG_DESIGN.md](./docs/ai/AI_RAG_DESIGN.md) · [AI_EVALUATION.md](./docs/ai/AI_EVALUATION.md) · [THREAT_MODEL.md](./docs/security/THREAT_MODEL.md) · [PRIVACY_AND_RETENTION.md](./docs/security/PRIVACY_AND_RETENTION.md) · [COPYRIGHT_AND_ATTRIBUTION.md](./docs/security/COPYRIGHT_AND_ATTRIBUTION.md)
- **Testing & Operations:** [TEST_STRATEGY.md](./docs/testing/TEST_STRATEGY.md) · [RISK_REGISTER.md](./docs/operations/RISK_REGISTER.md) · [DEPLOYMENT_RUNBOOK.md](./docs/operations/DEPLOYMENT_RUNBOOK.md) · [ROLLBACK_PLAN.md](./docs/operations/ROLLBACK_PLAN.md) · [BACKUP_AND_RECOVERY.md](./docs/operations/BACKUP_AND_RECOVERY.md) · [LINK_HEALTH_REPORT.json](./docs/audits/LINK_HEALTH_REPORT.json) · [RELEASE_3_SLICE_8_REPORT.md](./docs/qa/RELEASE_3_SLICE_8_REPORT.md)
