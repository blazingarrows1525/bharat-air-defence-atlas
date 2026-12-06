# Route Composition & Acceptance Specification (`ROUTE_DESIGN_SPEC.md`)

Single canonical route specification aligning [`SITE_NAVIGATION`](../../apps/web/src/components/site-navigation.ts), [`SEO Constants`](../../apps/web/src/constants/seo.ts), and Sections 7, 8 & 15 of the transformation plan.

---

## 1. Universal Shell & Navigation
- **Header (`SiteHeader`):** Midnight Stage (`#071A2B`), horizontal Open Folio lockup, 4 primary disclosure menus (`Explore`, `History`, `Evidence & Data`, `Research Tools`), Search link, Interactive Motion toggle, and keyboard-trapped mobile drawer with Escape return-focus.
- **Footer (`SiteFooter`):** Midnight Stage (`#071A2B`), independent non-official disclaimer, live canonical cut-off date, full grouped sitemap, Open Data download columns, and `/contribute` pathway.
- **Not Found Experience:** Upgrade root `app/not-found.tsx` (currently generic) plus dynamic routes so missing records render a helpful Museum Light archive recovery view (links to `/catalogue`, `/search`, `/sources`) instead of bare Next.js `404` boilerplate.

---

## 2. Homepage (`/`) — Curated Exhibition Sequence (§7)
- **Canonical Data Source:** `AtlasService.getHomeExhibitionData()` (`systems`, `claims`, `media`, `timeline`, `coverageSummary`, `lineage`, `launch_audio`). **Zero hardcoded record IDs, dates, counts, or prose assertions.**
- **Composition Hierarchy:**
  1. **Documentary Opening Hero (`7:5` / Full-bleed Framed Photographic Spread):** Large uncluttered hero photograph (no corner badge obscuring image!), bold `Space Grotesk` headline (*"Indian SAM history, verified claim by claim."*), 1-sentence plain visitor value proposition, **max 2 primary CTAs** (`Explore Verified Systems`, `Watch Documentary Archive`) and crisp secondary navigation row below hairline; caption + rights + attribution neatly aligned *below* image. No crowded 3-number KPI block competing in the initial focal point.
  2. **Collection Scope & Transparency Strip (`Saab`-inspired borderless 4-column editorial ledger):** Data-derived denominators (`22 / 22 India Families`, `3 Global Comparators`, `107 Approved Claims`, `236 Audited Sources`, `103 Documentary Plates & Clips`) with concise human definitions — never raw release IDs.
  3. **Chronological Exhibition Strip (Decade Timeline Rail):** Horizontal-scroll desktop / editorial-step mobile chronology (`1960s` -> `2020s`) driven by canonical `selectDecadeHighlights()`, showing date precision, event summary, primary source deep link, and jump-to-timeline link.
  4. **Featured Missile Family Exhibits:** Asymmetric 2-up / feature+pair spread (`selectEraExhibits()`) prioritizing hero photography, origin type, induction decade, and direct `Open Exhibit & Specs` actions.
  5. **India's Development Story (New Data-Driven 4-Pathway Section):** Clean 4-column museum narrative distinguishing **Imports**, **Licensed Production**, **Co-Development**, and **Indigenous R&D**, each backed dynamically by canonical `systems.json` + `organisations.json` + claim/source counts and filtered links into `/catalogue`, `/lineage`, `/industry`.
  6. **Documentary Film Room (Midnight Stage `[data-theme="stage"]`):** Exclusive click-to-load curated launch/historical videos powered by root `MediaPlaybackProvider` (zero autoplay, zero pre-click YouTube/Google requests, starting film B pauses film A immediately, audio verdict visible).
  7. **Research Workspaces Index:** Structured editorial index linking `/lineage`, `/procurement`, `/industry`, `/evidence/coverage`, `/conflicts`, `/research-gaps`, `/datasets`, `/assistant`, `/museum` without identical 4-card grid wallpaper.
  8. **Methodology & Trust Ledger + Footer:** Plain-English explanation of six-tier verification, `Not publicly verified` vs zero rule, source conflict preservation, and correction workflow (`/contribute`, `/methodology`).
- **Acceptance Criteria:** Desktop viewport 1 shows Hero + Photograph cleanly (`scrollHeight <= 8200px` overall); `0` pre-click YouTube/Google requests; `LCP <= 2.5s` phone & desktop.

---

## 3. System Dossier (`/systems/[slug]`) — Object First, Evidence Always Visible (§8)
- **Canonical Data Source:** `AtlasService.getSystemDetail(slug)` (`system`, `variants`, `claims`, `missiles`, `recordings`, `media`, `threeDAssets`, `conflicts`, `coverageSnapshot`, `industryLinks`).
- **Composition Hierarchy:**
  1. **Breadcrumb + Quiet Classification Line:** Single crisp line (e.g. `Short-Range Point SAM · Indigenous · Inducted`) — no stacked 4-badge wall before H1!
  2. **Hero Spread (`Object First`):** Uncluttered primary photograph (no top-left overlay chip) alongside H1, concise narrative summary, **2–3 high-value actions** (`Inspect 3D Exterior`, `Simulate Launch`, `Compare`), and structured caption bar below photo (`publisher`, `date`, `rights`, `what it proves / does not prove`). Aliases, IDs, and Secondary Badges sit neatly in a compact accordion/disclosure below or inside the At-a-Glance ledger!
  3. **Sticky In-Page Chapter Navigator** (semantic anchors, keyboard focusable).
  4. **Variant Selector (`role="tablist"` ARIA Tabs synced to `?variant=` URL param):** Switching variant or round updates URL (`history.replaceState` / router query) cleanly and updates both 2D/3D exhibit and specification metrics without page reload or losing focus.
  5. **Interactive 2D/3D Exterior Exhibit Stage (`[data-theme="stage"]`):** Studio-lit procedural / verified GLB exterior, annotated exterior hotspots, honest truth badge (`PHOTO-REFERENCED RECONSTRUCTION` / `DOCUMENTED EXTERIOR RECONSTRUCTION` / `CLASS-TYPICAL ILLUSTRATION`), readable `cited / estimated / class-typical` dimensions, exploded exterior assembly toggle, fullscreen mode, and crisp 2D scaled fallback.
  6. **Documented Public Specifications & Missile Family Spread:** Clean key-value table with explicit citation links and `"Not publicly verified"` states.
  7. **Educational Launch Exhibition Stage:** Curated scenery environment selector, weather/time/wind controls, deterministic canister cover pop + settling remnant, smoke/dust/plume + `Off | Model sound (synthesised) | Original recording` audio strip synced with global playback focus.
  8. **Historical Milestones, Operator/Industry Context, Documentary Film Gallery (`useExclusivePlayback`), Source Conflicts, Coverage & Correction Route.**

---

## 4. Remaining 22 Route Families Composition Matrix (§15)

| Route(s) | Primary Visual Composition | Key Architectural / Visual Upgrade Target |
|---|---|---|
| `/catalogue` | Editorial search/filter ledger + large landscape photographic spread rows (5:3 photo left, structured summary + round count + media count right, zero badge clutter) | Clean 15px readable metadata; replace `text-[11px]` wall; preserve unverified candidate transparency (`0` unverified today) |
| `/search` | Focused search bar + clean type tabs (`All`, `Systems`, `Missile Types`, `Media`, `Timeline`, `Claims`, `Sources`, `Glossary`) + editorial list rows | Instant word-prefix & hyphen-insensitive matching (`s400` -> `S-400`); helpful widen-search empty state |
| `/compare` | Compact horizontal system selector drawer/strip (replacing 25-pill mobile wall!) + side-by-side aligned spec matrix table + variant dropdowns | Zero mobile 25-pill wall blocking table; CSV/JSON export hook; equal-height spec rows |
| `/timeline` | Sticky decade index rail (`1960s`–`2020s`) + horizontal filter strip + open ruled chronological entries (no 82 identical boxed cards) | Reduce vertical sprawl (`15,303px` -> `< 9,500px`); date precision indicators + citation drawers |
| `/operational-history` | Chaptered magazine-style historical monograph with inset pull-quotes paired beside disputed/corroborated claim evidence rails | Editorial prose (`16px` / `68ch`); clear conflict links |
| `/technology` | Midnight Stage interactive conceptual flow diagram + accessible equivalent spec table + glossary term pop-links | Strict non-operational label + legible diagram node sizing (`>= 13px`) |
| `/lineage` | Split Vector Diagram (`stage`) + Inspector sidebar + Accessible Table tab; **fix dynamic variant->system mapping** | Eliminate hardcoded 8 `var_*` prefixes; responsive mobile node list fallback |
| `/industry` & `/organisations/[slug]` | Filterable relationship ledger (`prime_integrator` / `rd_lead` / `subsystems` / `exploratory_talk`) + clean org profiles with **sanitized URLs** | Reduce `39.0%` `<12px` text ratio on `/industry` to `< 5%`; grouped agency table |
| `/procurement` | Filterable approval-to-induction milestone ledger (`Single-Source Projection`, never summing ordered/delivered or rupee inflation) | Clean ruled table + decade groups (`12,108px` -> `< 7,500px`) |
| `/countries` & `/countries/[slug]` | Cohesive dual-column Atlas Map Stage (non-operational country-level only) beside Country Profile Drawer + Origin/Gap breakdown | Fix `16_country_detail` badge/id noise; sanitize external URLs; domain `not-found` |
| `/media` | **Editorial Film Room (`stage`) + Compact 3-column Contact Sheet / Grid + Exclusive Single-Player Coordinator + Audio Verdicts passed from `launch_audio.json`** | Collapse **`50,401px` height & `53.6%` `<12px` text** via compact 2–3 col archival plates (`<= 14,000px`), explicit page/load grouping, zero pre-click YouTube/Commons media loads |
| `/sources` & `/sources/[sourceId]` | Grouped Tier 1–6 Bibliography Table/Index with collapsible or clean multi-column layout + rich Source Detail ledger | Collapse **`35,753px` vertical stack** via clean tiered multi-column bibliography index & search/filter |
| `/conflicts` & `/conflicts/[conflictId]` | Side-by-side editorial dispute table (Assertion A vs Assertion B preserved without averaging, disposition timeline) | Domain `not-found`; remove raw snake_case tags |
| `/evidence/coverage` | Readable 14-dimension coverage matrix table + explicit Rubric Caveats (coverage completeness != combat effectiveness) | Raise **`34.3%` `<12px` text** to `>= 13–14px`; replace boxed cards with ruled audit table |
| `/research-gaps` | Interactive 2D Heatmap (`Country × Decade` & `Category × Decade`, `unknown != 0`) + drilldown Drawer showing exact `gap_id` actions | Clean accessible `<button>` grid cells & CSV/JSONL export |
| `/datasets` & `/datasets/[releaseId]` | Crisp release table with **human labels** (no raw `india_focus_systems` snake_case strings!) + **cached server-side SHA-256 export digest computation** | **Eliminate `2.46s` cold render lag causing Playwright `vertical-slice:350` flake** + clean dark-badge class hacks |
| `/glossary` & `/glossary/[termId]` | Bilingual Reader (`EN` / `HI` / Transliteration tabs), clean definition index, human-reviewed vs machine-draft quarantine notice | Raise **`29.9%` `<12px` text**; fix Postgres parity + clean filter controls |
| `/museum` & `/museum/trails` | Guided Kiosk/Classroom Exhibition Mode passing `missiles` to `System3DViewerShell` + exclusive `MuseumShell` video playback integration | Fix missing `missiles` prop (`MuseumShell:370`); ensure keyboard Next/Prev & Trail progress |
| `/assistant` | Focused Research Desk (search box + fail-closed safety rule FIRST, compact 3–4 sample queries in subtle inline list rather than mobile chip wall) + Citation Drawer | Clean abstention banners & clickable source citations |
| `/research-lab` | Lab Notebook / Model Card layout showing offline synthetic silhouettes (`PyTorch`), URL health log & timeline anomaly detector | Clean tabular metric readouts (`14px+`) |
| `/methodology` | Authoritative Editorial Policy, Six-Tier Evidence Hierarchy, **Open Folio Brand System Spec (§6.4)**, External Host Privacy Disclosure & Export strips | Clear visual showcase of Open Folio mark, colour tokens, & clear-space |
| `/contribute` | Calm consent-gated archival submission form with inline validation, pending status confirmation & quarantine assurance | Accessible labels, error summary, non-PII guarantees |
| `/editorial` | Fail-closed RBAC workbench (`503` notice when unconfigured; SSR auto-fetch + review tabs for contributions, corrections, quarantine promotions, glossary translations when authenticated) | Add missing correction/quarantine/glossary UI actions & SSR auto-load |
