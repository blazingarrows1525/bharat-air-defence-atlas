# Design System Specification (`DESIGN_SYSTEM.md`)

- **Owner:** Front-End & Interaction-Design Lead
- **Version:** 1.0.0
- **Status:** Accepted Baseline (Step 5 Complete)
- **Last Updated:** 2026-11-28
- **Dependencies:** [DESIGN_RESEARCH.md](./DESIGN_RESEARCH.md), [TOOLING_EVALUATION.md](./architecture/TOOLING_EVALUATION.md)

---

## 1. Design Dials & Composition Rules

- **`DESIGN_VARIANCE: 7`** — Asymmetric split hero (`60/40`), mixed editorial spreads and structured comparison/evidence grids; never repetitive 3-card templates.
- **`MOTION_INTENSITY: 4`** — Purposeful CSS/observer transitions and controlled 3D camera orbit only; instant static fallback under `prefers-reduced-motion: reduce` or user "Static Mode" toggle.
- **`VISUAL_DENSITY: 5`** — Spacious editorial reading columns (`max-w-[65ch]`) paired with high-clarity scannable evidence rows (`max-w-[1400px]` page frame).

## 2. Locked Design Tokens (`apps/web/src/app/globals.css`)

### Color Palette (One Locked Dark Theme + One Locked Accent)

| Token | Hex | Role | WCAG Contrast Check |
|---|---|---|---|
| `--bg-canvas` | `#0B1016` | Primary page background | — |
| `--bg-surface` | `#121923` | Panels, evidence drawers, catalogue rows | — |
| `--bg-surface-alt` | `#172130` | Interactive hover / subtle table striping | — |
| `--border-subtle` | `#263244` | Hairline Swiss architectural rules | — |
| `--border-strong` | `#3B4C66` | Focused inputs, active table dividers | — |
| `--text-primary` | `#F1F5F9` | Headlines, body prose, primary values | `16.4:1` on `#0B1016` (AAA) |
| `--text-secondary` | `#B0BEC5` | Subheads, metadata, secondary labels | `9.2:1` on `#0B1016` (AAA) |
| `--text-muted` | `#8FA1B3` | Captions, table column headers | `6.4:1` on `#0B1016` (AA+) |
| `--accent-solid` | `#E08E36` | Primary CTA fill (`#0B1016` label text) | `7.1:1` (`#0B1016` on `#E08E36`, AAA) |
| `--accent-text` | `#F3AE5C` | Active links, citation chips, focus rings | `9.4:1` on `#0B1016` (AAA) |

### Semantic Evidence Status Indicators (Never Colour-Alone)

Every evidence badge renders **Icon + Text Label + Border Style**:
- `officially_documented`: ShieldCheck icon + `"Officially Documented"` + emerald-tinted border (`#34D399` text on `#0F2922`)
- `corroborated`: GitMerge icon + `"Corroborated"` + sky-tinted border (`#7DD3FC` text on `#0F2536`)
- `reported`: Newspaper icon + `"Reported (Secondary)"` + amber-tinted border (`#F3AE5C` text on `#2A1F12`)
- `claimed_disputed`: WarningCircle icon + `"Claimed / Disputed"` + rose-tinted border (`#FDA4AF` text on `#2E161C`)
- `unknown`: Question icon + `"Not Publicly Verified"` + neutral steel border (`#B0BEC5` on `#172130`)

## 3. Typography (Self-Hosted via `next/font/google`)

- **Display & UI Sans:** `Space Grotesk` (geometric aerospace authority, weights `500`, `700`) paired with `IBM Plex Sans` (`400`, `500`, `600`) for long-form readable research prose (explicitly avoiding `Inter`, `Fraunces`, and `Instrument Serif`).
- **Technical & Citation Mono:** `IBM Plex Mono` (`400`, `500`) for claim IDs (`clm_akash_001`), dates, units (`5,870 mm`), and source locators.
- **Devanagari Readiness:** `Noto Sans Devanagari` configured as fallback stack when bilingual Hindi terms/releases are displayed.

## 4. Shape, Spacing, and Responsive Rules

- **Shape Consistency Lock:** `rounded-[4px]` (`4px`) for panels, buttons, inputs, and badges; `rounded-full` strictly reserved for status dots when semantically meaningful.
- **Header Height:** Single-line desktop navigation (`h-16` = `64px`), collapsing to an accessible drawer below `768px`.
- **Hero Stability:** `min-h-[100dvh]` never `h-screen`; top padding `pt-16` (`64px`); max 4 text elements; primary CTA visible above the fold.
- **Breakpoints Verified:** `360px`, `430px`, `768px`, `1024px`, `1440px` with zero horizontal overflow.
- **Zero Em-Dashes in UI Copy:** UI headings, cards, captions, and button labels avoid em-dashes (`—`) cleanly, using colons, commas, or middots (`·`).

## 5. Component Inventory (Release 1 Slice & Shared Primitives)

1. `SiteHeader` / `MobileNavDrawer` + `SkipToMain` link
2. `MotionPreferenceProvider` (syncs `prefers-reduced-motion` + user `"Reduced Motion / 2D Fallback"` switch)
3. `EvidenceStatusBadge` (icon + semantic label)
4. `CitationDrawer` (opens exact source title, publisher, canonical link, locator, verbatim excerpt, conflict alert)
5. `VariantSelectorTabs` & `VariantComparisonGrid` (strictly separates `Mk-1`, `1S`, `Prime`, `Akash-NG` without merging specs)
6. `TimelineAxis` (displays exact date precision badges `DAY` / `MONTH` / `YEAR` and clickable evidence links)
7. `Akash3DViewer` (lazy-loaded React Three Fiber + Three.js exterior reconstruction with OrbitControls, Zoom min/max, Reset Camera, annotated exterior zones, Static 2D Technical Profile SVG/Canvas Fallback, and explicit *"Illustrative Exterior Reconstruction"* badge)
8. `GroundedAssistantPanel` (natural-language query box -> `/api/v1/assistant/query` -> cited answer or explicit abstention)
9. `EmptyState`, `LoadingSkeleton`, `ErrorBanner`, `NotVerifiedValue`
10. `DocumentaryFigure` (Frontend Slice F1, 2026-11-30): a hero-scale documentary still with a `4:3` reserved aspect box, an evidence-role badge, an always-visible credit line (attribution · event vs publication date · rights · source ID), a "Does not establish" boundary, and a link to the original record. A tombstone replaces the image on load failure; no substitute image is ever shown. Its input comes only from `selectHeroStill()` in `domain/media-presentation.ts`, never from hardcoded URLs.

## 6. Editorial Hero Rules (Frontend Slice F1)

- **Split:** 7/5 columns at `lg` (text left, documentary figure right), stacking text-first on mobile.
- **Display type:** homepage `text-5xl → xl:text-[5.25rem]`; dossier title `text-4xl → xl:text-7xl`; hero lead copy `text-lg`/`text-xl` (no `text-xs` body copy in heroes).
- **Actions:** at most 2 primary buttons, with secondary routes as a mono text-link row.
- **Stats:** only service-derived values with an explicit denominator source.
