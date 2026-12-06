# Frontend Visual Direction & Art-Direction Specification (`FRONTEND_VISUAL_DIRECTION_2026-12.md`)

- **Date:** 6 December 2026
- **Inputs Audited:** Priority museum/aerospace references (`FRONTEND_REFERENCE_AUDIT_2026-12.md`), all 34 URL / 306 viewport checks (`route_audit_summary.json`), desktop/tablet/mobile contact sheets (`scratch/contact_sheets/*`), existing tokens (`apps/web/src/app/globals.css`), and `docs/brand/*`.

---

## 1. Visual Diagnosis of the Current Site (Post-F13 Baseline)

Inspecting rendered contact sheets across `32` App Router pages revealed four systemic visual problems that token renaming cannot solve:

1. **Above-the-fold Hero Competition (`/` & `/systems/[slug]`):**
   - Homepage opens with 5 stacked blocks (eyebrow -> 84px headline -> lede -> 2 CTAs -> hairline -> 5 secondary text links -> 3 large KPI metrics `22 / 22 · 107 · 236`) squeezing the primary photograph into a narrow bordered frame with corner pill labels (`LAUNCH TEST`) stamped over the sky/missile flight line.
   - System dossiers dump up to 6 taxonomy/status/alias lines + `Also known as` + italic monospace ID (`Dossier sys_samar`) + full caption caveat box + an 11-link chapter bar before visitors ever see the 3D/2D object exhibit or specifications.
2. **Corner-Badge Occlusion on Documentary Photographs:**
   - Floating glass/paper pill chips (`FLIGHT TRIAL`, `STATIC DISPLAY`, `ILLUSTRATIVE AID`) sit inside `<figure>` top-left corners over aircraft/missile photographs (`01_home`, `04_system_akash`, `05_system_s400`, `06_system_samar`), directly obstructing visual inspection of airframe details.
3. **Cookie-Cutter Monotone Box Stacking & Tiny Mono Proliferation:**
   - Sub-pages overwhelmingly share an identical layout skeleton: bordered header -> 1px `border-line bg-surface p-4 rounded-[4px]` grids or vertical stacks. Desktop `/media` hits **50,401 px (`35×` screen width)** with **53.6% of visible measured text below `12px`**, `/sources` hits **35,753 px**, `/industry` hits **39.0% `<12px`**, and `/coverage` hits **34.3% `<12px`**.
   - `/compare` and `/assistant` lead mobile screens with `12–25` bordered filter pills ("pill-chip walls"), pushing the actual table/prompt below the fold.
4. **Inconsistent Stage Polarity & Token Hacks:**
   - `/technology`, `/lineage`, and `/countries` drop raw dark `#071A2B` boxes inline without museum framing legends, while `globals.css` masks hardcoded dark-mode Tailwind classes (`bg-emerald-950/60 text-emerald-300`) by inverting `--color-emerald-950` in `:root` — confusing maintainers and causing visual ambiguity.

---

## 2. Comparison of 3 Evaluated Visual Directions (Using Supplied Style Vocabulary)

Using the owner-supplied style vocabulary (§6.2) evaluated strictly against audience credibility (defence historians, serving/retired service personnel, educators, public readers):

| Dimension | Direction A: **Sparse Minimalist Swiss Ledger** | Direction B (**SELECTED**): **Indian Aerospace Archival Folio & Night Exhibition Stage** | Direction C: **Dark Futuristic Defence Observatory** |
|---|---|---|---|
| **Style Blend** | `Swiss Design` + `Minimalism` + `Editorial` | `Museum Editorial` + `Swiss Design` + `Restrained Bauhaus` + `Precise Technical Vector Diagrams` + `Selective Midnight Stage` + `Subtle Skeuomorphic Instrument Chrome` (3D/Sim only) | `Futuristic` + `Glassmorphism` + `Dark Editorial` + `Isometric` |
| **Canvas Polarity** | Bright white `#FFFFFF` everywhere | Warm Archival Paper (`#F3F0E7` / `#FBFAF6`) for prose & scholarship; Midnight Navy Stage (`#071A2B` / `#0D1F30`) for 3D exhibits, launch theatre, film room & technical vector diagrams | Full-site dark charcoal (`#0A111A`) |
| **Audience Fit** | Strong for citations, sterile for object storytelling and public history | **Optimal balance:** museum warmth & long-form legibility on paper paired with dramatic contrast and colour fidelity on rockets/launcher exhibits & footage | Risks resembling promotional defence contractor/video-game marketing; causes eye strain on long bibliography pages |
| **Visual Restraint vs Memorability** | High clarity, low emotional memorability | **Distinctive cultural identity** (editorial cream + deep navy + disciplined saffron/verdigris ink accents) without official GoI impersonation | High short-term impact, high risk of neon/glow bloat & readability failures |
| **Accessibility & Perf** | Easy WCAG AA, lowest GPU cost | Easy WCAG 2.2 AA (`>= 7:1` ink on cream paper; `>= 4.5:1` scrims on stage), GPU scenes clearly stage-isolated | Risk of translucent glass failing contrast on varied backdrops |

**Rejected Styles Explicitly Excluded Global-Wide (§6.2):** `Cyberpunk`, `Vaporwave`, `Glitch`, `Psychedelic`, `Anti-design`, `Heavy Grunge`, `Y2K`, `Graffiti`, `Excessive Aurora` (undermine historical evidentiary authority and accessibility). `Mid-century Modern` / `Retro Archival` accents are permitted sparingly *only* inside Cold War (`1960s–1980s`) historical museum callout rules or vector timelines.

---

## 3. Selected Art Direction: **Indian Aerospace Archival Folio & Night Exhibition Stage**

### 3.1 Core Design System Rules
1. **Color & Contrast Palette (WCAG 2.2 AA Verified & Semantic Clean-up):**
   - **Archival Paper (`--t-canvas` `#F3F0E7`)** & **Elevated Folio Sheet (`--t-surface` `#FBFAF6`)**, separated by subtle tonal shifts (`#ECE8DC` / `#F6F3EC`) and hairlines rather than wrapping every card in 1px borders.
   - **Primary Ink (`#12283B` on cream: contrast ~`14.1:1`)**, **Secondary Ink (`#33475A`: `9.2:1`)**, **Steel Caption Metadata (`#526270`: darkened slightly from `#5A6976` for crisp AA headroom at `12–13px`)**.
   - **Midnight Stage (`#071A2B` canvas, `#0E2336` stage panel, `#163047` raised control surface)** exclusively for site header/footer, documentary Film Room, `System3DScene`, `LaunchSimulatorScene`, and conceptual architecture vector diagrams.
   - **Indian Contextual Accents (Non-Official):** Warm Saffron CTA (`#F28C28` fill + `#071A2B` ink = `7.8:1` — primary actions only); Deep Saffron Link Ink (`#9A4D0B` on paper = `6.1:1`); Botanical/Signal Green (`#127050` on `#DDF1E8` tint = `5.8:1`); Crimson Warning (`#A12C2C` on `#F8E1E1` tint = `6.2:1`).
   - **Cleanup Mandate:** Remove inverse `--color-emerald-950: #ddf1e8` CSS masking hacks in `globals.css`; migrate all component status pills directly to explicit semantic tokens (`bg-ok-tint text-ok-ink border-ok-line`, `bg-info-tint text-info-ink border-info-line`, `bg-danger-tint text-danger-ink border-danger-line`).
2. **Typography Hierarchy (§6.5):**
   - **Display (`Space Grotesk`, `500/700`):** Confident museum titles (`clamp(2.25rem, 4.5vw, 4.75rem)` on Home, `2.25rem–3.5rem` on Dossiers/Sections), tight `-0.025em` tracking.
   - **Body (`IBM Plex Sans`, `400/500/600`):** Minimum **`15px–16px`** for all narrative prose, tables, caveats, definitions, and card body copy (`leading-[1.6]`, max measure `68ch`). Avoid `10–12px` body prose everywhere (`<= 5%` tiny text budget across non-table metadata).
   - **Technical Register (`IBM Plex Mono`, `400/500`):** Strictly reserved for IDs (`sys_akash`), metric dimensions (`5.87 m × 350 mm`), dates (`1965-09-08`), SHA-256 digests, and source locators (`>= 12px`, except dense chart axis ticks `11px`).
3. **Editorial Rhythm & Photography Rules (§14.4):**
   - **Zero corner badges pasted on top of photographs.** Move role (`Flight Trial`, `Static Display`, `Illustrative Aid`), date, publisher, and `What it does not prove` into a clean structured editorial caption rail *underneath* the photographic frame.
   - **Break grid monotony:** Alternate between full-bleed / 7:5 asymmetric exhibition spreads, numbered editorial index tables, open hairline-separated typographic strips (`Saab`-inspired 4-column key-value ledges), dark Midnight Stage theatres, and clean SVG technical diagrams. Never stack >2 identical 1px-bordered card grids back-to-back.
   - **Collapse pill-chip walls:** Where selectable items exceed 8 (e.g., `/compare` system picker, `/assistant` prompt suggestions), present clean grouped select/disclosure drawers or compact scrollable selector rails on mobile rather than 25-pill button clouds.
4. **Logo & Brand Asset Completion (§6.4):**
   - Retain **Open Folio** mark (opened dossier spine + rising interceptor trajectory arc, never official Indian state/military crests or tricolor flags).
   - Ship reusable `<BrandLockup>` (`horizontal` | `stacked` | `symbol` | `light` | `dark` | `monochrome`), multi-size generated/rasterized PNG favicons (`icon-16.png`, `icon-32.png`, `icon-192.png`, `icon-512.png`, `apple-icon.png` 180×180), updated `manifest.ts`, `Brand Guidelines` clear-space & usage showcase on `/methodology#brand-identity` (or dedicated brand section), and accessible alt semantics.
5. **Interaction System & Motion Respect (§6.6):**
   - Tactile contrast transitions (`150ms cubic-bezier(0.22,1,0.36,1)`), zero infinite idle bounce, `>= 2px` high-contrast `--t-focus` ring on every keyboard stop, disabled/loading/error states paired with explanatory helper text, and full `prefers-reduced-motion` + site Static Mode compliance across all CSS/SVG/R3F choreography.
