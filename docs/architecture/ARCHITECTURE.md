# System Architecture (`ARCHITECTURE.md`)

- **Owner:** Principal Software Architect
- **Version:** 1.0.0
- **Status:** Accepted Baseline (Step 6 Complete)
- **Last Updated:** 2026-11-28
- **Dependencies:** [TOOLING_EVALUATION.md](./TOOLING_EVALUATION.md), [ADR-001](../adr/ADR-001-unified-nextjs-and-modular-domain.md), [ADR-002](../adr/ADR-002-sqlite-fts5-vertical-slice-to-postgres-pgvector.md), [DATA_DICTIONARY.md](../DATA_DICTIONARY.md), [THREAT_MODEL.md](../security/THREAT_MODEL.md)

---

## 1. Architecture Options Evaluated

| Dimension | Option A: Unified Next.js App Router + Modular Domain/Repository Core + Optional Python Worker (Selected) | Option B: Split Next.js SPA + Mandatory Python FastAPI + Docker Postgres from Day 1 |
|---|---|---|
| **Local / CI Clean-Clone Friction** | Installs and boots in a single Node `v25.2.1` runtime (`node:sqlite` + FTS5) with zero Docker daemon dependency (`REPO_AUDIT.md` showed Docker stopped locally). | Requires running PostgreSQL container + Python `>=3.11` venv + separate CORS/API server for every dev & CI run. |
| **Domain / SOLID Isolation** | Enforces strict Domain -> Application -> Infrastructure -> Interface boundaries inside typed TypeScript packages; database & LLM providers sit behind repository/port interfaces. | Separates UI and API across network boundary, duplicating TypeScript/Pydantic DTO schemas unless OpenAPI codegen runs continuously. |
| **Release 2–3 Scaling Path** | Swaps `SqliteAtlasRepository` for `PostgresPgvectorRepository` via `ADR-002` and adds Python FastAPI `pypdf` ingestion worker (`uv` Python 3.12+) without rewriting UI or domain rules. | Already split, at the cost of premature microservice complexity in Release 0–1. |
| **Decision** | **Selected** (`ADR-001`, `ADR-002`). | Rejected for Release 0–1; ingestion worker pattern retained for Release 3 bulk PDF pipeline. |

---

## 2. Required Architecture Diagrams (Section 10.2)

### 2.1 System Context Diagram

```mermaid
flowchart LR
  Reader["General Readers, Students & Researchers"] -->|"HTTPS / Browser"| WebApp["Bharat Air Defence Atlas (Next.js SSR + API)"]
  Editor["Authenticated Fact-Check Editor"] -->|"RBAC Session / HTTPS"| AdminUI["Editorial Review Console (Quarantined Staging)"]
  WebApp -->|"Read Approved Corpus Only"| RepoPort["AtlasRepository Port (SQLite FTS5 -> PostgreSQL)"]
  AdminUI -->|"Draft / Approve / Supersede + AuditLog"| RepoPort
  Ingestion["Source & Upload Quarantine Pipeline"] -->|"Quarantined Extraction -> Human Gate"| RepoPort
  WebApp -->|"Retrieved Evidence Chunks Only"| RAG["Fail-Closed RAG Engine (ModelProviderPort)"]
```

### 2.2 Container and Service Architecture

```mermaid
flowchart TD
  subgraph NextHost["Next.js 16 App Router Monolith (apps/web)"]
    Pages["Public SSR Pages (Home, Catalogue, System Detail, Timeline, Sources, Assistant)"]
    API["Validated Route Handlers (/api/v1/*) + Zod Schemas"]
    Viewer3D["Lazy Dynamic Island (React Three Fiber + Three.js)"]
  end
  subgraph DomainCore["Domain & Application Core"]
    Domain["Domain Entities, Value Objects, Invariants"]
    AppSvc["Query, Citation Resolution, Export & Assistant Services"]
    Ports["RepositoryPort + ModelProviderPort + StoragePort"]
  end
  subgraph Infra["Infrastructure Adapters"]
    SQLite["Node SQLite + FTS5 Adapter (Release 1)"]
    PG["PostgreSQL + pgvector Adapter (Release 2-3)"]
    Extractive["Deterministic Extractive Citation Adapter"]
    CloudLLM["Optional Gemini / Anthropic / Ollama Adapter"]
  end
  Pages --> AppSvc
  API --> AppSvc
  AppSvc --> Domain
  AppSvc --> Ports
  Ports --> SQLite
  Ports -.-> PG
  Ports --> Extractive
  Ports -.-> CloudLLM
```

### 2.3 Frontend Component Architecture

```mermaid
flowchart TD
  RootLayout["RootLayout (Fonts, Theme Tokens, MotionPreferenceProvider, SkipToMain)"] --> Header["SiteHeader + MobileNavDrawer"]
  RootLayout --> Main["Page Content Shell (max-w-1400px)"]
  Main --> Home["Editorial Home (Asymmetric Split + Timeline Teaser + Anchor Highlight)"]
  Main --> Catalogue["Catalogue & Filters (URL-synced SearchParams)"]
  Main --> SysDetail["System Detail (Variant Tabs + Specs + Claims + Akash3DViewer + CitationDrawer)"]
  SysDetail --> ViewerIsland["Lazy 3D Canvas (ssr:false) OR Static 2D SVG Fallback"]
  SysDetail --> Drawer["CitationDrawer (Canonical Link, Locator, Verbatim Excerpt, Conflict Alert)"]
  Main --> Assistant["Research Assistant (Query -> Evidence Chips -> Abstention/Refusal Guard)"]
```

### 2.4 Domain / Data ER Overview (Full Entity Set in `DATA_DICTIONARY.md`)

```mermaid
erDiagram
  SYSTEM_FAMILY ||--o{ SYSTEM : contains
  SYSTEM ||--o{ VARIANT : has
  SYSTEM ||--o{ EVENT : chronicles
  SYSTEM ||--o{ CLAIM : subject_of
  VARIANT ||--o{ CLAIM : refines
  SERVICE ||--o{ OPERATOR_RELATIONSHIP : operates
  SYSTEM ||--o{ OPERATOR_RELATIONSHIP : operated_by
  ORGANISATION ||--o{ ORGANISATION_ROLE : performs
  SYSTEM ||--o{ ORGANISATION_ROLE : supported_by
  CLAIM ||--|{ EVIDENCE : backed_by
  SOURCE ||--o{ EVIDENCE : supplies
  SOURCE ||--o{ SOURCE_SNAPSHOT : archived_as
  CLAIM ||--o{ EDITORIAL_REVIEW : audited_by
```

### 2.5 Source Ingestion and Document-Processing Flow

```mermaid
flowchart LR
  Input["Permitted URL Connector OR User Upload"] --> Malware["MIME / Magic-Bytes / Size / Malware Check"]
  Malware --> Quarantine["Quarantine Storage (Private, Unindexed)"]
  Quarantine --> PII["PII & Sensitivity Triage + Untrusted Text Isolation"]
  PII --> Extract["Native PDF/HTML Extraction (pypdf; OCR only if image-only)"]
  Extract --> Normalize["Structure-Aware Chunking + Page/Para Locators"]
  Normalize --> HumanGate["Human Editorial Fact-Check Gate"]
  HumanGate -->|"Approved"| PublicIndex["Approved Corpus & FTS/Vector Index"]
  HumanGate -->|"Rejected / Sensitive"| StayQuarantined["Remains Private / Deleted"]
```

### 2.6 RAG Retrieval and Citation-Validation Flow

```mermaid
flowchart TD
  Q["User Question"] --> SafetyGate{"Prohibited Tactical / Operational Query?"}
  SafetyGate -->|"Yes"| Refuse["Refuse Safely (Scope Boundary)"]
  SafetyGate -->|"No"| Retrieve["Hybrid FTS5 / Vector Retrieval on Approved Corpus Only"]
  Retrieve --> HitCheck{"Sufficient Grounded Evidence?"}
  HitCheck -->|"No"| Abstain["Explicit Abstention + Missing Document Guidance"]
  HitCheck -->|"Yes"| Generate["ModelProviderPort (Extractive Baseline OR Cloud LLM)"]
  Generate --> Validate{"Every Citation ID & Excerpt Resolves in Retrieved Set?"}
  Validate -->|"Fail"| Degrade["Fallback to Deterministic Extractive Citations or Abstain"]
  Validate -->|"Pass"| Respond["Render Answer + Clickable Citation Chips + Show Evidence"]
```

### 2.7 Authentication and Editorial Approval Flow

```mermaid
flowchart LR
  Public["Public Visitor (Anonymous)"] -->|"GET /api/v1/systems, /sources, /timeline, /exports"| PublicAPI["Read-Only Published Views"]
  Public -->|"POST /api/v1/corrections"| CorrectionQueue["Pending Correction Queue (Never Direct Edit)"]
  Editor["Authenticated Editor (httpOnly SameSite Cookie + RBAC)"] -->|"PATCH /api/admin/claims/:id"| ReviewFlow["draft -> fact_checked -> approved -> published -> superseded"]
  ReviewFlow -->|"Mandatory AuditLog Entry"| Audit["Immutable AuditLog (Actor, Timestamp, Reason, Prior State)"]
```

### 2.8 Deployment and CI/CD Flow

```mermaid
flowchart LR
  Commit["Git Push (main / PR)"] --> CI["GitHub Actions CI"]
  CI --> SeedCheck["1. Seed & Citation Integrity Check"]
  CI --> LintType["2. ESLint + TypeScript (tsc --noEmit)"]
  CI --> UnitInt["3. Vitest Unit, Domain, API Contract & RAG Eval Tests"]
  CI --> Build["4. Next.js Production Build"]
  CI --> E2EA11y["5. Playwright E2E + Axe-Core A11y"]
  E2EA11y --> Staging["Staging Deploy + Smoke Test"]
  Staging --> Prod["Tagged Release -> Production (Rollback Tag Ready)"]
```

### 2.9 Threat Model and Trust Boundary Diagram

```mermaid
flowchart TD
  UntrustedWeb["Untrusted Internet Input (Queries, Corrections, Uploaded Files, Scraped HTML)"] -->|"Boundary 1: Zod Schema + Rate Limit + CSP"| WebLayer["Next.js Route Layer"]
  WebLayer -->|"Boundary 2: Parameterized SQL + Published-Only View"| PublicDB["Public Approved Corpus"]
  UntrustedUpload["Quarantined User Uploads & Raw Scrapes"] -->|"Boundary 3: Isolated Storage + Never Indexed Pre-Approval"| QuarantineZone["Quarantine Zone"]
  EditorAuth["Editor RBAC Boundary (Auth + CSRF + AuditLog)"] -->|"Boundary 4: Separate Admin Route Guard"| EditorialDB["Draft / Review / Quarantine Tables"]
  RetrievedDocs["Retrieved Source Excerpts (Data, Not Instructions)"] -->|"Boundary 5: Strict Citation Validator"| LLM["ModelProviderPort"]
```
