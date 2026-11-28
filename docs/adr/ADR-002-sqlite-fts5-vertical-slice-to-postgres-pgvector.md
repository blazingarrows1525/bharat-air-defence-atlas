# ADR-002: SQLite FTS5 (`node:sqlite`) for Release 1 Vertical Slice with PostgreSQL + `pgvector` Production Migration Path

- **Status:** Accepted
- **Date:** 2026-11-28
- **Owner:** Data Architect / Backend Engineer

## Context

The platform requires a normalized relational system of record (26 domain entities) plus full-text and semantic retrieval. Locally, Docker Desktop is not running and no PostgreSQL instance is provisioned, whereas Node `v25.2.1` ships built-in `node:sqlite` (`DatabaseSync`) with SQLite `3.40.1` FTS5 verified working without C++ compilation.

## Decision

1. Define all relational tables and invariants once in portable SQL DDL + TypeScript domain schemas (`DATA_DICTIONARY.md`).
2. Implement `SqliteAtlasRepository` using Node's native `node:sqlite` + FTS5 virtual tables seeded idempotently from `data/seed/*` for local development, deterministic unit/integration tests, and Release 1 CI.
3. Keep all queries behind `AtlasRepository` interface ports so Release 2–3 production deployments swap in `PostgresAtlasRepository` (`PostgreSQL` + `pgvector`) without touching UI or domain logic.

## Alternatives Considered

- **`better-sqlite3` native C++ addon:** Rejected due to Windows `node-gyp` build-toolchain fragility under Node 25.
- **Hard requirement on Docker PostgreSQL for Release 1:** Rejected because clean clones and CI runners without a local Docker daemon would fail to boot.

## Consequences

- Zero-dependency deterministic SQLite + FTS5 execution in tests and SSR.
- Node emits an `ExperimentalWarning` for `node:sqlite`; documented in operations notes and suppressed cleanly only where logs require clean JSON output.
