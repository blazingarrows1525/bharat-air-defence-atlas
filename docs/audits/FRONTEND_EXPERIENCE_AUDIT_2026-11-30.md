# Frontend Experience Audit — 2026-11-30

- **Scope:** Repository-grounded audit of the public frontend (homepage, navigation, dossiers, media, 3D, design tokens, accessibility, performance, trust) plus the backend contracts it depends on.
- **Audit date:** 2026-11-30
- **Branch / HEAD:** `main` @ `3addf6978b0c223095d491a5adf53c4184cba59d` (`feat: complete Postgres RAG/glossary parity, SEO/health endpoints, and v1.1.0 release`)
- **Working tree at start:** clean, in sync with `origin/main`. No pre-existing user modifications.
- **Method:** source reading, seed-data analysis with Node scripts, baseline quality gates, and local browser inspection (dev server, in-app browser) at 1440×900 and 360×800.
- **Not covered:** live Vercel deployment (not opened), external design references (section 10), Lighthouse/Web Vitals, GPU/WebGL device testing. Each is marked `NOT RUN`.

---

## 1. Executive summary

The platform's research layer is unusually strong: canonical seed data, typed contracts, deterministic validators, fail-closed AI and RBAC, explicit uncertainty (`Not publicly verified`), and per-item media provenance with a "what this does not prove" field. The frontend does not yet reflect that depth. It reads as a dark technical dashboard:

- **The homepage and all 25 dossiers render zero photographs above the fold.** The homepage loads no `<img>` at all (`document.images.length === 0` at 360×800). Rights-annotated photography exists in the seed (24 stills) but only appears deep inside dossier media galleries.
- **A data defect hides 10 of 24 rights-annotated stills.** Ten Slice 8–9 media rows use `availability_status: "active"`, which is not a member of `MediaAvailabilityStatus` (`"available" | "unavailable" | "link_only"`). `MediaItemCard` renders inline images only for `"available"`, so these rows show "Image preview unavailable". This was confirmed in the browser on `/systems/s400-triumf`. Neither the seed validator nor the SQLite mapper enforces the enum.
- **Navigation overload.** The header has 14 desktop links plus 9 mobile-only extras (23 in the drawer), and the hero has 7 equal-weight CTAs that stack into a wall on mobile.
- **Repetition.** Most sections use the same bordered `rounded-[4px]` card grid at `text-xs`. Hierarchy comes from mono labels rather than scale, imagery, or composition.
- **Hardcoded facts in JSX.** The homepage hardcodes the `/ 22` denominator, the release label `Release 3 (v1.1.0)`, "3 Guided Trails", four timeline event IDs, and the four "architecture stage" explainer bodies (including BEL Rajendra and Akash-NG claims) that are not linked to claim IDs.

**Recommended first slice:** a rights-aware documentary-imagery foundation. Fix the media status defect at the data and validator layer, then add a canonical hero-still selector and an editorial photo-led hero to both the homepage and the shared dossier template. See section 15.

---

## 2. Git and environment baseline

| Item | Value |
|---|---|
| Branch | `main` (tracking `origin/main`, 0 ahead / 0 behind) |
| HEAD | `3addf69` |
| Recent history | Slice 1–9 feature commits; last 5: `3addf69`, `0ef0093`, `a1141a5`, `c4a7b7a`, `ad457bd` |
| Node | v25 (engines `>=24 <26`) |
| Package manager | pnpm 9.15.9 (`apps/web/pnpm-lock.yaml`) |
| Framework | Next.js 16.4.6 App Router, React 19.3.1, TypeScript 5.9.3, Tailwind 4.3.5 |
| 3D | three 0.187.0, @react-three/fiber 9.8.2, @react-three/drei 10.7.9 |
| Validation | zod 4.6.7 |
| Data | Node `node:sqlite` + FTS5 (default), async `pg` Postgres adapter (opt-in) |
| Tests | Vitest 5.1.2 (13 files), Playwright 1.65.1 + axe-core 4.14.1 (1 spec, desktop + mobile projects) |
| Env var names (values not read) | `DATABASE_URL`, `ATLAS_STORAGE_BACKEND`, `ATLAS_AI_PROVIDER`, `GEMINI_API_KEY`, `ANTHROPIC_API_KEY`, `ATLAS_SESSION_SECRET`, `ATLAS_ADMIN_CREDENTIALS` |

**File tree summary:**

- `apps/web/src/app`: 31 page routes and 40+ API route handlers under `/api/v1`.
- `apps/web/src/components`: 40 client and server components.
- `apps/web/src/domain`: types, invariants, rubric, research lab, glossary, coverage universe.
- `apps/web/src/application`: `atlas-service.ts`, assistant service.
- `apps/web/src/infrastructure`: SQLite (3,135-line repository), Postgres, RAG, security, seed parsers.
- `data/seed`: 16 canonical JSON/JSONL files.
- `docs`: registers, ADRs, QA slice reports, security, AI, operations.
- `scripts`: validator/exporter, link checker, Postgres migrate, quarantine, ML lab.

---

## 3. Feature matrix

| Feature | Route(s) | State | Notes |
|---|---|---|---|
| Catalogue (India + comparators) | `/catalogue` | Implemented | Text and table only, no thumbnails |
| Dossiers (25) | `/systems/[slug]` | Implemented | Single generic template; no photo hero |
| Variant separation | dossier tabs | Implemented, a11y partial | `role="tab"` without `tabpanel`, `aria-controls` or arrow-key handling |
| 2D schematic + procedural 3D | dossier, home | Implemented | Procedural primitives only; no GLB assets in repo |
| Documentary media | dossier gallery, `/media` | Implemented, **partially broken** | 10/24 stills hidden by the `"active"` status defect |
| Timeline | `/timeline` | Implemented | |
| Lineage / Industry / Procurement | `/lineage`, `/industry`, `/procurement`, `/organisations/[slug]` | Implemented | Not visually inspected in this pass |
| Conflicts | `/conflicts`, `/conflicts/[id]` | Implemented | |
| Evidence coverage / Research gaps | `/evidence/coverage`, `/research-gaps` | Implemented | |
| Countries + safe map | `/countries`, `/countries/[slug]` | Implemented | |
| Datasets | `/datasets`, `/datasets/[id]` | Implemented, **integrity caveat** | The current release's checksums are recomputed live from seed, so any seed edit silently changes the "immutable" current release hashes |
| Glossary EN/HI | `/glossary`, `/glossary/[termId]` | Implemented | |
| Museum + trails + classroom | `/museum`, `/museum/trails` | Implemented | |
| Technology / Operational history | `/technology`, `/operational-history` | Implemented | |
| Compare | `/compare` | Implemented | |
| Assistant (RAG) | `/assistant` | Implemented (extractive fallback) | Cloud LLM adapters need secrets; fail-closed |
| ML research lab | `/research-lab` | Implemented | Scores come from `data/seed/ml_lab_report.json`; reproducibility not re-run (`NOT RUN`) |
| Contribute / Editorial RBAC | `/contribute`, `/editorial` | Implemented, gated | Fails closed without secrets |
| Live deployment parity | — | Not verified | `NOT RUN` |

**Seed counts recomputed on 2026-11-30:** 25 systems (22 `india_focus` + 3 `global_comparator`), 39 variants, 29 media items (5 video, 24 image), with stills on 20 of 25 systems. No media exists for `sys_s75_dvina`, `sys_sea_cat`, `sys_m1_volna`, `sys_trishul` or `sys_spyder`.

---

## 4. Route-by-route visual UX audit

Screenshots were taken in the in-app browser against the local dev server (`pnpm --dir apps/web dev`, port 3001). They are not saved in the repo, because `test-results/` is gitignored. Routes not listed were not visually inspected in this pass.

| Route | Viewport | Observation |
|---|---|---|
| `/` | 1440×900 | 50/50 split hero. Left: headline plus 7 equal-weight CTAs. Right: 2D Akash schematic with a provenance label. Below the fold: four repeated card strips (coverage stats, timeline teasers, architecture stages, research pathways), all at `text-xs`. No photography. Release jargon ("Release 3 (v1.1.0) Full 22 / 22 India Verification…") used as a section heading. |
| `/` | 360×800 | No horizontal overflow (`scrollWidth 360`). The 7 CTAs consume the whole first viewport; the schematic starts at y≈730. Page height 6,789 px. Zero images. |
| `/systems/akash` | 1440×900 | The header is a stack of 4 pill badges, a 5xl title, a summary, alias chips, 6 cross-link pills and a 4-cell rubric strip before any visual. The first visual is the schematic, about 600 px down. Media gallery and photos appear after specs and known/unknown lists. |
| `/systems/s400-triumf` | 1440×900 | The CC BY-SA 3.0 launcher photo (`med_s400_launcher_ru`) renders as "Image preview unavailable; use verified publisher link below". **Defect** (section 9, F-01). |

---

## 5. Component and design-token inventory

- **Tokens (`globals.css @theme`):** `--color-canvas #0b1016`, `surface #121923`, `surface-alt #172130`, `border-subtle #263244`, `border-strong #3b4c66`, `ink-primary #f1f5f9`, `ink-secondary #b0bec5`, `ink-muted #8fa1b3`, `accent-solid #e08e36`, `accent-text #f3ae5c`. Fonts: Space Grotesk (display), IBM Plex Sans (body), IBM Plex Mono.
- **Token adoption gap:** components use raw hex classes (`bg-[#121923]`, `text-[#F3AE5C]`) rather than the declared tokens (`bg-surface`, `text-accent-text`). A grep finds hundreds of literal hex utilities, which makes any visual-system change a multi-file search-and-replace.
- **No type or spacing scale** beyond Tailwind defaults. Body copy inside cards is predominantly `text-xs` (12px) on dark, which hurts long-form reading.
- **Shared primitives present:** `SiteHeader`, `SiteFooter`, `MotionPreferenceProvider`, `EvidenceBadge`, `CitationDrawer`, `CorrectionForm`, `MediaItemCard`, `DocumentaryMediaGallery`, `System3DViewerShell`, `System2DSchematic`, `System3DScene`.
- **Missing primitives:** `Figure` with credit line, `PageHero`, `SectionHeading`, `Breadcrumbs`, a grouped nav/mega-menu, `Tabs` with full ARIA pattern, and `StatBlock`.
- **Duplicates / legacy:** `Akash3DViewer`, `AkashViewerShell` and `Akash2DFallback` coexist with the generalized `System3DViewerShell`, `System3DScene` and `System2DSchematic`. The homepage still uses the Akash-specific shell. These are candidates for consolidation (not changed in Slice F1).

---

## 6. 3D asset inventory and assessment

- `docs/3D_ASSET_REGISTER.csv`: 27 rows, all `original_in_house`, CC BY 4.0. Labels are `Illustrative exterior reconstruction` or `Schematic exterior only`. Documented and approximated features are recorded per row. This is good provenance practice.
- **No GLB/glTF assets exist in the repository.** All meshes are procedural `THREE` primitives (cones, cylinders, boxes) parameterised by `silhouetteType` and a few `systemId` checks in `System3DScene.tsx`.
- Visual fidelity is low by design: correctly labelled and honest, but not "museum-quality". Any GLB upgrade needs Blender modelling from documented exterior references, a register entry per model, and size budgets. **Requires human approval** for asset sourcing and licensing (section 13).
- **Strengths:** `next/dynamic` with `ssr:false`, WebGL capability probe, error boundary to the 2D fallback, reduced-motion respected, geometry memoised.
- GPU disposal, context loss and low-memory behaviour: `NOT RUN`.

---

## 7. Media inventory, licensing and embeds

- **29 items:** 5 YouTube videos (3 `official_gov_youtube_embed`, 2 `youtube_standard_embed_allowed`) and 24 stills. Thumbnail hosts: `i.ytimg.com` (5), `static.pib.gov.in` (10), `upload.wikimedia.org` (14). All three hosts are in the CSP `img-src` allowlist.
- `availability_status`: 17 `available`, 2 `link_only`, **10 `active` (invalid)**.
- `rights_status` is free text with 10 distinct spellings, for example `godl_india_or_goi_open` alongside `EdictGov-India (Government Open Data Licence - India)`, and `public_domain` alongside `Public domain`. This should be normalised to an enum plus a separate `licence_label` (backlog B-07).
- **Reachability check (2026-11-30)** of the 10 `active` image URLs from this machine:
  - HTTP 200/206: `med_pechora_sindoor_2025`, `med_osa_vdnkh_2026`, `med_s400_launcher_ru`, `med_godavari_usn_2008`, `med_kub_transporter_cc0`, `med_patriot_launch_pd`.
  - HTTP 429 (Wikimedia rate limit, **unverified**): `med_strela10_vehicle`, `med_aster30_display`, `med_hq9_parade_pd`, `med_osam_nanuchka_pd`.
- **Video privacy:** iframes load only on click via `youtube-nocookie.com`. However, YouTube **thumbnails** (`i.ytimg.com`) load on page render, before any user action. That sends a request to a Google host. The privacy policy should state this explicitly, or the thumbnails should be proxied or self-hosted where licences allow (backlog B-09).
- **Image weight:** stills are hotlinked as full-resolution Wikimedia/PIB originals with `images.unoptimized: true`. No responsive `srcset`, so mobile downloads desktop-size originals. Byte sizes were not measured (`NOT RUN`).

---

## 8. Backend, data and API integration map

`data/seed/*.json(l)` → `infrastructure/seed` parsers → `SqliteAtlasRepository` (FTS5, built at boot) or `PostgresAtlasRepository` → `application/atlas-service.ts` (`getAtlasService()`) → server pages (`force-dynamic`) → client components via props. `/api/v1/*` handlers use the same service with Zod contracts in `contracts/schemas.ts`. Exports and dataset checksums are derived live from the same service.

- **Canonical source of truth:** seed files. UI components should only format.
- **Violations (hardcoded facts in JSX):** listed in section 1. The homepage "architecture stage" cards carry factual statements without claim IDs.

---

## 9. Findings: accessibility, performance, security, data integrity

| ID | Severity | Finding | Reproduction |
|---|---|---|---|
| F-01 | **P0 data integrity / UX** | 10 media rows use `availability_status: "active"`, outside the type union. Rights-annotated images are hidden and the provenance table shows a non-canonical status. The validator does not enforce the enum, and the repository casts the string unchecked (`atlas-repository.ts:1821`). | Open `/systems/s400-triumf`: the still shows "Image preview unavailable". |
| F-02 | P1 UX | Zero photography on the homepage and dossier heroes, despite 24 rights-annotated stills. | Open `/` and run `document.images.length` → `0`. |
| F-03 | P1 IA | 23 navigation items with no grouping; 7 equal-weight hero CTAs. | View `/` at 360×800. |
| F-04 | P1 trust | Hardcoded facts and denominators in homepage JSX (section 1). | `apps/web/src/app/page.tsx` |
| F-05 | P1 a11y | Dossier variant tabs: `role="tab"` without `role="tablist"` association to panels, no `aria-controls`, no arrow-key roving focus (WAI-ARIA Tabs pattern). | `SystemDossierClient.tsx` variant tablist. Not yet confirmed with a screen reader. |
| F-06 | P2 a11y | Dense `text-xs` body copy on dark surfaces across cards and captions. Contrast passes, but readability at 200% zoom is poor. | Most cards |
| F-07 | P2 perf | Full-size remote originals with no `srcset`, `images.unoptimized: true`, every route `force-dynamic`. | `next.config.ts` |
| F-08 | P2 privacy | `i.ytimg.com` thumbnails requested before user action. | Open `/systems/akash` and inspect network requests. |
| F-09 | P2 data integrity | The current dataset release's SHA-256 checksums are recomputed at request time from live seed, so they are not immutable. | `atlas-service.ts:296–339` |
| F-10 | P2 maintainability | Raw hex utilities instead of theme tokens; legacy Akash-only viewer components duplicate the generalized viewer. | `components/*` |
| F-11 | P3 | `rights_status` free-text spellings (section 7). | `data/seed/media.jsonl` |
| F-12 | P3 a11y | Axe sweeps in e2e are tagged WCAG 2.1 AA; the target is WCAG 2.2 AA. | `tests/e2e/vertical-slice.spec.ts` |

No security regressions were found in this pass. CSP, `frame-ancestors 'none'`, nosniff, Referrer-Policy and the RBAC fail-closed paths were read but not penetration-tested.

---

## 10. Design reference audit

**`NOT RUN`.** The external references named in the brief (bruno-simon.com, activetheory.net, lusion.co, oceanx.org, Google Arts & Culture, Awwwards WebGL, three.js / R3F / Next.js / web.dev / WCAG 2.2 docs) were **not opened** in this audit. No claims are made about their content. This should be a bounded, documented research task before the larger visual-system slice (backlog B-02).

---

## 11. Proposed art direction

**Swiss/Bauhaus editorial grid + digital aerospace museum + authentic documentary photography + restrained 3D.**

- **Grid:** 12-column grid at a 1440 max width, with full-bleed image bands that break the grid deliberately. Asymmetric 7/5 and 8/4 splits instead of uniform card rows.
- **Type:** keep Space Grotesk, IBM Plex Sans and IBM Plex Mono. Introduce a real scale (display 64–88px desktop, 40px mobile; body 17–18px for prose; mono only for IDs, dates and units). Move body copy out of `text-xs`.
- **Imagery:** documentary stills are the primary texture, always with a museum-style credit line (publisher · date · rights · source ID) and the "what it shows / does not prove" note close by. No stock imagery and no generated imagery.
- **Colour:** keep the dark canvas and single amber accent. Add one warm-neutral "paper" surface for long-form editorial sections to break the dashboard monotony.
- **Motion:** opacity and translate reveals only, honouring reduced motion and Static Mode. No looping decoration.
- **Rejected:** HUD/radar clichés, glitch, aurora gradients, neumorphism, decorative charts.

**Concept A — Exhibition hall (recommended).** Homepage: full-height split hero with headline and two actions on the left, and a large credited documentary still on the right, then a live-data coverage band, a horizontal timeline strip, editorial pathway spreads and a methodology band. Dossier: photo-led split hero with identity, status and evidence on the left and the credited hero still on the right, then exhibit (2D/3D), variants, narrative, media, and the evidence ledger.

**Concept B — Archive drawer.** Index-card typographic layout with smaller thumbnails and a denser research-first catalogue. More credible to specialists, less cinematic. Kept as the fallback if the rights posture limits imagery.

---

## 12. Prioritised backlog

| ID | Item | Depends on | Effort | Owner | Acceptance / tests |
|---|---|---|---|---|---|
| **B-01** | **Slice F1: media status fix + validator enum + photo-led heroes (home + dossier)** | — | M | Frontend + data | Section 15 |
| B-02 | Documented design-reference audit (section 10) + type/spacing scale + migrate raw hex to tokens | B-01 | M | Design system | Token usage lint; no visual regressions in e2e screenshots |
| B-03 | Grouped navigation (Explore / History / Technology / Evidence & Data / Museum / Tools / About), breadcrumbs, mobile drawer focus trap | B-02 | M | Frontend | Every existing route reachable; axe clean; keyboard e2e |
| B-04 | Move homepage facts (stages, teaser events, denominators) to canonical records or service queries | B-01 | S | Data + frontend | No literal counts in `page.tsx`; unit test on derived values |
| B-05 | Accessible Tabs primitive; apply to variant selector | B-02 | S | Frontend | Arrow-key e2e; axe |
| B-06 | Responsive image pipeline: Next image optimisation with remotePatterns or self-hosted derivatives where licence permits, `srcset`, explicit dimensions | B-01 | M | Perf | Measured bytes before/after; LCP recorded |
| B-07 | Normalise `rights_status` to enum + `licence_label` | B-01 | S | Data | Validator enforces; export schema bump |
| B-08 | Freeze dataset release checksums at publish time | — | S | Data | Stored manifest; test that a seed edit does not change a published release |
| B-09 | Thumbnail privacy: self-host or document `i.ytimg.com` pre-click request | — | S | Privacy | Network e2e asserts no third-party request before click, or policy updated |
| B-10 | Timeline strip on the homepage from canonical events | B-04 | M | Frontend | Derived from service; table alternative |
| B-11 | GLB exterior models (Blender) for 2–3 systems, with register entries and budgets | Human approval | L | 3D | Size budgets recorded; fallback parity |
| B-12 | Consolidate legacy `Akash*` viewer components into the generalized viewer | B-01 | S | Frontend | Home uses `System3DViewerShell`; Akash e2e unchanged |
| B-13 | Upgrade axe tags to WCAG 2.2 AA; add Lighthouse measurement script | — | S | QA | Recorded numbers |

---

## 13. Risk register and items requiring human approval

- **Seed correction (F-01):** changing `availability_status` alters the live-computed v1.1.0 media checksum (F-09). Approve the correction and decide whether to cut a new release record.
- **Hotlinking third-party originals:** licence terms (CC BY-SA 3.0/4.0) permit reuse with attribution. Wikimedia discourages heavy hotlinking, and PIB terms should be reviewed before any rehosting. **Approval needed** before downloading or rehosting any image.
- **GLB modelling:** asset sourcing, licence and accuracy labels. **Approval needed.**
- **New dependencies:** none proposed for Slice F1.
- **Deploy and push:** not performed. **Approval needed.**

---

## 14. Commands run and outcomes

| Command | Outcome |
|---|---|
| `git status --short --branch`, `git rev-parse HEAD`, `git log --oneline -12` | Clean `main` @ `3addf69` |
| `pnpm tsc --noEmit` (apps/web) | **PASS** (exit 0) |
| `pnpm lint` | **PASS** (exit 0) |
| `pnpm test` (Vitest) | **PASS**: 13 files, 84/84 tests |
| `pnpm --dir apps/web dev` (in-app browser) | Served on :3001; routes in section 4 inspected |
| Node fetch of 10 `active` image URLs | 6 reachable, 4 rate-limited (unverified) |
| `pnpm build`, `pnpm test:e2e` (baseline) | `NOT RUN` before edits (run after Slice F1; see the slice report) |
| Lighthouse / Web Vitals | `NOT RUN` |
| Live site inspection | `NOT RUN` |
| `node scripts/validate_seed_and_export.mjs` (baseline) | `NOT RUN` before edits |

---

## 15. Recommended first implementation slice (F1): rights-aware documentary imagery foundation

**Scope**

1. **Data fix (F-01):** set the 10 `"active"` media rows to `"available"`, the canonical member that matches their intent. Add an enum check for `availability_status` and `media_type` to `scripts/validate_seed_and_export.mjs`, and a guard test so the defect cannot recur. Regenerate `docs/MEDIA_REGISTER.csv` through the validator.
2. **Domain selector:** add a pure `selectHeroStill(media)` in `domain/` that returns an `available` still with a thumbnail and rights status, preferring `launch_test`, then `flight_test`, `exercise`, `static_display` and `historical`, and excluding `illustration`. It returns `null` otherwise, so no fabrication is possible. Unit-tested.
3. **`DocumentaryFigure` component:** a large image with an always-visible credit line (publisher · event/publication date · rights · source ID · original-record link) and the "what it shows / does not prove" note. It has an honest broken-image fallback and explicit aspect ratio, so there is no layout shift.
4. **Dossier hero:** a 7/5 split with identity, status, summary and actions on the left and `DocumentaryFigure` on the right. When no still exists (5 systems), it shows an honest empty state that points to the schematic. No other dossier sections change.
5. **Homepage hero:** headline plus two primary actions and a secondary text-link row (replacing the 7-CTA wall), with the featured still chosen by the same selector from the Akash dossier's canonical media. The `/ 22` denominator comes from the candidate count instead of a literal. The schematic exhibit moves into its own section below the hero, unchanged.

**Must stay unchanged:** all routes, APIs, exports, citations, media click-to-load, the 2D/3D viewer behaviour, RBAC and assistant.

**Acceptance criteria:** typecheck, lint, Vitest and production build pass. Playwright/Axe e2e pass on desktop and mobile, or any failures are documented against the baseline. No horizontal overflow at 360/1440. The S-400 still renders. The homepage renders ≥1 credited image. All displayed facts come from the service. No new dependencies.
