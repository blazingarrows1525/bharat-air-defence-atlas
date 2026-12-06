# Reverse-Engineering Architecture & Data-Flow Map (`REVERSE_ENGINEERING_MAP.md`)

- **Verified Baseline:** Git HEAD `462cc679fd88ea00f066c620a97c0006f7819962` + working tree on `feat/frontend-slice-f14-playback-audit-launch` (inspected 6 December 2026).
- **Companion Registry:** Route/component inventory lives in [`docs/audits/ROUTE_AND_COMPONENT_INVENTORY.csv`](./ROUTE_AND_COMPONENT_INVENTORY.csv) (kept single-source; do not duplicate).

---

## 1. End-to-End Architecture Layers

```
data/seed/*.json{l} + data/seed/release_manifests/*.json
        │
        ▼ (boot ingest / sync + scripts/validate_seed_and_export.mjs)
infrastructure/
  ├── sqlite/atlas-repository.ts       (default embedded node:sqlite + FTS5 runtime)
  ├── postgres/postgres-repository.ts  (async pg + pgvector adapter when DATABASE_URL + ATLAS_STORAGE_BACKEND=postgres)
  ├── seed/*                           (missiles, airframes, launch_audio, release_manifests loaders)
  ├── rag/*                            (policy-and-validator.ts, extractive-provider.ts, cloud-providers.ts)
  └── security/*                       (rbac.ts, editorial-auth-guard.ts, rate-limiter.ts, quarantine-worker.ts -> scripts/quarantine_extract.py)
        │
        ▼
application/
  ├── atlas-service.ts                 (getAtlasService(), CRUD/search/export/SHA-256/dossier/compare/lineage/coverage)
  ├── assistant-service.ts             (retrieval, fail-closed deterministic guard, citation validation)
  └── media-playback.ts                (Slice F14 single-active-player store — currently uncommitted partial draft)
        │
        ▼
domain/* (17 pure TypeScript modules: types, invariants, airframe-spec, exhibit-airframe,
          flight-dynamics, launch-simulation, launch-acoustics, media-presentation,
          wikimedia-images, atlas-search, homepage-curation, coverage-rubric,
          coverage-universe, glossary-and-museum, release-manifest, research-lab, site-url)
        │
        ▼
apps/web/src/
  ├── app/**/page.tsx                  (32 public/editorial App Router pages + systems/[slug]/not-found.tsx)
  ├── app/api/v1/**/route.ts           (38 API route handlers + /feed.xml RSS + /sitemap.xml + /robots.txt + /manifest.webmanifest + /opengraph-image)
  ├── services/seo/*                   (modular canonical URLs, OpenGraph/Twitter metadata, schema.org JSON-LD)
  └── components/*                     (UI shell, Museum Light + Stage tokens, R3F 3D exhibits/launch sim, Web Audio engine, media gallery)
```

---

## 2. Canonical Seed Corpus (`data/seed/*` — Frozen `v1.5.0` / `rel_2026_12_v13_f12`)

| File | Verified Count | Consumer / Role |
|---|---|---|
| `systems.json` | `25` verified (`22` India + `3` global comparators), `39` variants, `0` held candidates | Core dossiers, catalogue, search, compare |
| `missiles.json` | `39` missile types (`msl_*`) | Dossier missile family exhibits, simulator round selector, 3D scale dims |
| `airframes.json` | `35` exterior specs (`v1.5.0`) + `4` class-typical fallbacks (`40N6`, `HQ-9` shape, `HQ-9B`, `Trishul`) | `domain/airframe-spec.ts` -> `System3DScene`, `AirframeProfile`, `LaunchSimulatorScene` |
| `launch_audio.json` | `11` reviewed recordings (`8` `natural` [4 missile-specific, 4 system-level], `1` `music`, `2` `unverified`) | `LaunchRecordingPlayer`, `LaunchSimulator`, `MediaItemCard` audio verdict prop |
| `media.jsonl` + `media_claim_links.jsonl` | `103` media assets (`24` videos, `79` images per F12/F13 catalogue split; `media.jsonl` exact breakdown queried dynamically) | Hero stills, documentary gallery, `/media`, museum steps |
| `sources.jsonl` | `236` Tier 1–6 sources | `/sources`, `/sources/[sourceId]`, citations |
| `claims.jsonl` | `107` approved atomic claims + evidence locators | Dossier spec/claim tables, compare, RAG index |
| `timeline_events.jsonl` | `82` dated historical events (day/month/year precision) | `/timeline`, `/procurement`, homepage chronology |
| `lineage.jsonl` | `23` edges (verified + `1` disputed held behind toggle) | `/lineage` directional graph, chronology & accessible table |
| `organisations.json` + `organisation_relationships.jsonl` | `18` orgs, `25` typed industrial links | `/industry`, `/organisations/[slug]`, dossiers |
| `conflicts.jsonl` | `15` canonical conflicts (`6` resolved, `4` partial, `5` open) | `/conflicts`, `/conflicts/[conflictId]`, dossiers |
| `countries.json` | `8` coverage universe countries | `/countries`, `/countries/[slug]`, `/research-gaps` |
| `research_gaps.jsonl` | `16` explicit unknown/gap records | `/research-gaps`, `/countries/[slug]` |
| `glossary.json` | `16` EN/HI bilingual terms | `/glossary`, `/glossary/[termId]`, `/museum` |
| `museum_trails.json` | `3` curated guided trails | `/museum`, `/museum/trails` |
| `releases.jsonl` + `release_manifests/*.json` | `13` releases (`4` frozen SHA-256 manifests: `v1.2.0`..`v1.5.0`) | `/datasets`, `/datasets/[releaseId]`, `/api/v1/health`, `/feed.xml` |
| `ml_lab_report.json` | Offline PyTorch/NumPy model cards + URL health + timeline audits | `/research-lab`, `/api/v1/research-lab` |

---

## 3. Data-Flow Traces by Feature Family

### 3.1 Dossiers & 3D Exterior Programme (`/systems/[slug]`, `/catalogue`, `/compare`, `/museum`)
- **Flow:** `data/seed/{systems,missiles,airframes,media,claims,conflicts}.json*` -> `SqliteAtlasRepository` + `loadMissileCatalogue()` + `loadLaunchRecordings()` -> `AtlasService.getSystemDetail(slug)` -> `SystemDossierClient` -> mounts `DocumentaryFigure`, `System3DViewerShell` (`System3DScene` R3F + `AirframeModel` OR `System2DSchematic`/`AirframeProfile`), `MissileFamilyExhibit`, `LaunchSimulator` (`LaunchSimulatorScene` + `useLaunchSound` + `LaunchRecordingPlayer`), `DocumentaryMediaGallery`, `CitationDrawer`, `CorrectionFormModal`.
- **State Owners:** React local state in `SystemDossierClient` (`selectedVariantId`, `selectedMissileId`, `serviceFilter`, `statusFilter`, `activeClaim`); `selectedVariantId` is **not** currently synced to `?variant=` URL query params.
- **Known Gap Confirmed:** `MuseumShell.tsx:370` passes `variants` and `threeDAssets` to `System3DViewerShell` without `missiles`, so `/museum` falls back to generic `CLASS_SPECS` instead of researched `airframes.json` rounds.

### 3.2 Documentary Video, Launch Simulation Audio & Exclusivity
- **Flow:** `data/seed/media.jsonl` + `launch_audio.json` -> `MediaItemCard` (clicks request native `<video>` OR click-to-load `youtube-nocookie.com` iframe) / `MuseumShell` (trail video step iframe) / `LaunchSimulator` (`SoundMode: "off" | "model" | "recording"`, using `useLaunchSound` Web Audio synthesizer OR `LaunchRecordingPlayer` `<video>` synced to `launch_at_s`).
- **State Owner:** Uncommitted Slice F14 `application/media-playback.ts` (`acquirePlayback`, `releasePlayback`, `subscribePlayback` + React `useExclusivePlayback` hook).
- **Known Gaps Confirmed:**
  1. `LaunchSimulator.tsx` derives `sound` from `!soundFocus.isActive ? "off" : soundMode`, leaving internal `soundMode` state non-`"off"` if interrupted externally; not yet reset cleanly via subscription/effect.
  2. `tests/e2e/f14-media-playback.spec.ts` covers `MediaItemCard` + `LaunchRecordingPlayer`, but does **not** verify `MuseumShell` `"museum-embed"` or `LaunchSimulator` `"model"` sound mutual exclusion.
  3. Homepage lacks an inline exclusive documentary film room (currently links out).
  4. `MediaArchiveClient.tsx:182` does not pass `audio` verdict metadata from `launch_audio.json` to `MediaItemCard`.

### 3.3 Research Graphs, Matrices & Bilingual Lexicon
- **Lineage (`/lineage`):** `LineageExplorerClient` builds SVG directional graph + Chronology + `Accessible Table` (`role="tab"`), but `getSystemSlugForEntity()` hardcodes `8` `var_*` system prefix mappings instead of resolving variant-to-system links from canonical repository data.
- **Countries API (`/api/v1/countries`):** Directly forwards raw `sp.get("role")` / `sp.get("q")` without Zod schema validation (`contracts/schemas.ts`).
- **Glossary (`/glossary`, `/glossary/[termId]`):** `AtlasService.listGlossary()` handles SQLite synchronously; `PostgresAtlasRepository` parity path is bypassed in SSR glossary pages and `/glossary` includes draft translations without uniform server-side draft filtering toggle parity.

### 3.4 Editorial Governance, Quarantine & PostgreSQL Parity
- **Fail-Closed Auth (`/editorial`, `/api/v1/editorial/*`):** `rbac.ts` (HMAC-SHA256 stateless token cookies) + `editorial-auth-guard.ts` fails closed with `HTTP 503` if `ATLAS_SESSION_SECRET` / `ATLAS_ADMIN_CREDENTIALS` are unset.
- **Quarantine Upload Screening (`quarantine-worker.ts`):** Spawns isolated Python `scripts/quarantine_extract.py` (5 MB / 40 pages / magic-byte screening). **Confirmed bug:** `quarantine-worker.ts:146` runs `JSON.parse(stdoutText)` outside `try/catch`, risking unhandled throw if worker outputs invalid JSON; additionally **hundreds of leftover `upl_*` test files** sit in `apps/web/.data/quarantine/`.
- **Postgres Parity (`postgres-repository.ts`):** `listSourceConflicts` (`L537-546`) ignores stored `competing_claims_side_a_json` / `competing_claims_side_b_json`; `listVerifiedSystems` omits `secondary_taxonomy` and variant name matching on `q`.

### 3.5 AI Research Assistant & Security Boundaries
- **RAG (`assistant-service.ts`, `extractive-provider.ts`, `policy-and-validator.ts`, `cloud-providers.ts`):** Queries SQLite FTS5 (`searchVerifiedClaims`) -> runs `checkAssistantSafetyPolicy()` + `evaluateDeterministicDomainGuard()` (blocks unverified candidates, operational targeting/coordinates/frequencies) -> synthesizes via cloud adapter (`gemini`/`anthropic` when env configured) OR fail-closed `ExtractiveCitationAdapter` -> validates output citations via `validateAssistantCitations()`.
- **HTTP Headers & CSP (`apps/web/next.config.ts`):** Enforces `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, strict `img-src 'self' data: blob: https://static.pib.gov.in https://upload.wikimedia.org` (no `i.ytimg.com`!), `media-src 'self' https://upload.wikimedia.org`, `frame-src https://www.youtube-nocookie.com`.
