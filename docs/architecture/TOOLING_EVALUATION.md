# Tooling and Dependency Compatibility Evaluation

- **Owner:** Principal Software Architect
- **Version:** 1.0.0
- **Status:** Accepted Baseline (Step 2 Complete)
- **Last Updated:** 2026-11-28
- **Dependencies:** [REPO_AUDIT.md](../../REPO_AUDIT.md)

---

## 1. Evaluation Method

All candidate package versions, peer dependencies, engine floors, and licenses were queried live from the npm and PyPI registries on **2026-11-28** (`npm view`, `pypi.org/pypi/<pkg>/json`). Versions are pinned to verified compatible ranges rather than blindly picking unstable or peer-conflicting `latest` releases.

## 2. Frontend, 3D, and Web Testing Stack (npm Registry, Accessed 2026-11-28)

| Package | Observed Version | License | Peer / Engine Constraints Observed | Compatibility & Selection Decision |
|---|---|---|---|---|
| `next` | `16.4.6` | MIT | `node >= 20.9.0`, `react ^19.0.0`, `react-dom ^19.0.0` | **Selected** for unified SSR/SSG App Router frontend and API routes. |
| `react` / `react-dom` | `19.3.1` | MIT | Compatible with `next@16.4.6` and `@react-three/fiber@9.8.2` (`>=19 <19.4`) | **Selected.** |
| `typescript` | `5.9.3` (pinned) vs `7.0.2` (`latest`) | Apache-2.0 | `typescript-eslint@8.56.0` (used by `eslint-config-next@16.4.6`) requires `>=4.8.4 <6.0.0` | **Pin `5.9.3`.** Reject `7.0.2` for now due to ESLint toolchain peer incompatibility. |
| `tailwindcss` / `@tailwindcss/postcss` | `4.3.5` | MIT | CSS-first v4 config via `@tailwindcss/postcss` | **Selected** for token-driven Swiss/editorial layout. |
| `three` / `@types/three` | `0.187.0` | MIT | Peer `>=0.159` for `@react-three/drei@10.7.9` | **Selected** for lazy-loaded exterior educational 3D viewer (`ADR-003`). |
| `@react-three/fiber` | `9.8.2` | MIT | `react >=19 <19.4`, `three >=0.156` | **Selected** (compatible with React `19.3.1` and Three `0.187.0`). |
| `@react-three/drei` | `10.7.9` | MIT | `react ^19`, `three >=0.159`, `@react-three/fiber ^9.0.0` | **Selected** selectively (`OrbitControls`, `Html` annotations, `Environment`/lighting helpers only). |
| `motion` | `14.14.0` | MIT | React 19 compatible | **Evaluated (Optional Release 2).** Native CSS transitions + `IntersectionObserver` cover Release 1 needs with zero bundle tax. |
| `gsap` | `3.15.1` | GSAP Standard "no charge" license | Non-OSI proprietary no-charge license | **Deferred / Avoid by default.** Prefer MIT `motion` or native CSS scroll/Reduced-Motion animations unless scrollytelling requires `ScrollTrigger`. |
| `@phosphor-icons/react` | `2.1.10` | MIT | React 19 compatible | **Selected** as single icon family across the UI. |
| `zod` | `4.6.7` | MIT | Zero runtime deps | **Selected** for boundary request/response and seed-data validation. |
| `vitest` | `5.1.2` | MIT | Fast unit/integration/contract runner | **Selected.** |
| `@playwright/test` | `1.65.1` | Apache-2.0 | Next.js `16.4.6` peer lists `>=1.51.1` | **Selected** for real-browser E2E & responsive testing. |
| `@axe-core/playwright` | `4.14.1` | MPL-2.0 | Pairs with Playwright | **Selected** for automated WCAG 2.1/2.2 AA accessibility audits. |

## 3. Backend, Storage, and Ingestion Stack (PyPI & Node Runtime, Accessed 2026-11-28)

| Package / Runtime | Observed Version | License | Constraints & Notes | Selection Decision |
|---|---|---|---|---|
| Node `node:sqlite` (`DatabaseSync` + FTS5) | Built into Node `v25.2.1` | Node MIT / SQLite Public Domain | Zero native build toolchain on Windows; supports FTS5 full-text indexing; emits Node experimental warning. | **Selected for Release 0–1 vertical slice & CI**, behind repository interface so PostgreSQL (`pgvector`) swaps in cleanly in Release 2–3 (`ADR-002`). |
| PostgreSQL + `pgvector` | Production target | PostgreSQL License | Docker daemon unavailable in current local session. | **Selected as production system-of-record target** via repository abstraction and portable SQL DDL. |
| `fastapi` | `0.165.0` | MIT | Requires `Python >=3.11` | **Selected for Release 2–3 Python ingestion/RAG microservice** via `uv` Python `3.12+` (`ADR-001`). |
| `pydantic` | `2.14.4` | MIT | Requires `Python >=3.10` | **Selected** for Python ingestion/RAG schemas. |
| `sqlalchemy` / `alembic` | `2.1.9` / `1.20.1` | MIT | SQLAlchemy `2.1.9` requires `Python >=3.11` | **Selected** for Release 2–3 Python persistence migrations. |
| `pypdf` | `7.2.0` | BSD-3-Clause | Used successfully in Phase 0 to verify CAG Report No. 24 of 2017 | **Selected** for primary native PDF text/page-index extraction in ingestion pipeline. |
| `pytest` / `httpx` / `ruff` | `9.2.0` / `0.29.0` / `0.17.6` | MIT / BSD-3-Clause / MIT | Standard Python test, HTTP, and lint tooling | **Selected** for Python service quality gates. |

## 4. Compatibility Verification Rules

1. Lockfiles (`pnpm-lock.yaml` or `package-lock.json`, plus `uv.lock` when Python services are initialized) are mandatory in CI.
2. Never upgrade `typescript` to `7.x` until `eslint-config-next` and `typescript-eslint` declare official peer support.
3. No dual icon libraries, dual CSS systems, or unapproved proprietary dependencies without an ADR update.
