# ADR-001: Unified Next.js 16 Application with Modular Domain Core (Releasing Python Ingestion Separately)

- **Status:** Accepted
- **Date:** 2026-11-28
- **Owner:** Principal Software Architect

## Context

`REPO_AUDIT.md` confirmed the host runs Node `v25.2.1` cleanly while Docker daemon is stopped and host Python is `3.10.11` (below `fastapi@0.165.0`'s `>=3.11` floor). At the same time, Section 10.1 asks us to avoid premature microservice proliferation while preserving clean SOLID boundaries across Domain, Application, Infrastructure, and Interface layers.

## Decision

Adopt a unified **Next.js `16.4.6` (React `19.3.1`, TypeScript `5.9.3`)** application housing both SSR/App Router UI and validated `/api/v1/*` route handlers, organized internally with strict clean-architecture layering (`domain/`, `application/`, `infrastructure/`, `components/`). Pin `typescript@5.9.3` because `eslint-config-next@16.4.6` depends on `typescript-eslint@8.56.0` (`>=4.8.4 <6.0.0`). Defer standalone Python FastAPI (`uv` Python `3.12+`) to Release 3 bulk PDF/OCR ingestion and embedding workers communicating through the shared relational store.

## Alternatives Considered

- **Split Next.js + FastAPI from day one:** Rejected for Release 0–1 because it duplicates schema definitions across TS and Python, requires dual process management in local/CI smoke tests, and offers zero throughput benefit for a read-heavy historical reference slice.

## Consequences

- Single-command install, build, typecheck, and E2E test execution on clean clones.
- Strict TypeScript interfaces (`RepositoryPort`, `ModelProviderPort`) ensure future Python or external DB extraction remains non-breaking.
