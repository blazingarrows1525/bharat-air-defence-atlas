# Design Research and Reference Audit (`DESIGN_RESEARCH.md`)

- **Owner:** Front-End & Interaction-Design Lead / UX Researcher
- **Version:** 1.0.0
- **Status:** Accepted Baseline (Step 5 Complete)
- **Last Updated:** 2026-11-28
- **Dependencies:** [PROJECT_CHARTER.md](./PROJECT_CHARTER.md), [TOOLING_EVALUATION.md](./architecture/TOOLING_EVALUATION.md)

---

## 1. Live Website Reference Audit (Accessed 2026-11-28)

Each reference site below was queried directly over HTTPS on **2026-11-28** to verify live HTML structure, viewport constraints, semantic landmarks (`<nav>`, `<main>`, skip links), canvas usage, reduced-motion declarations, and security headers (`CSP`), distinguishing **directly observed markup/headers** from architectural inference.

| Reference Site | Category | Live Observations (HTML/Headers, 2026-11-28) | Inference / Architectural Note | What to Adapt | What to Reject |
|---|---|---|---|---|---|
| `https://bruno-simon.com/` | Immersive WebGL Portfolio | `HTTP 200`, `58.8 KB` initial shell, `<canvas>` present, `nav=False`, `main=False`, `skip=False`, `h1=[]`, `viewport=width=device-width, initial-scale=1.0`, Google Fonts | Full-viewport WebGL game canvas controls rendering; DOM semantics absent in initial markup. | Crisp camera inertia & playful object spatiality on demand. | Reject canvas-first layout without semantic DOM (`<main>`, `<nav>`, headings) and keyboard navigation. |
| `https://activetheory.net/` | Creative 3D Agency | `HTTP 200`, `11.4 KB` loader shell, `user-scalable=no`, `maximum-scale=1.0`, `nav=False`, `main=False`, `skip=False`, `@font-face` | Custom JS application shell boots full-screen WebGL after load. | Disciplined dark atmosphere and smooth state transitions. | Reject `user-scalable=no` (WCAG zoom failure) and blank pre-JS initial DOM. |
| `https://lusion.co/` | 3D Storytelling Studio | `HTTP 200`, `59.6 KB`, `<canvas>` present, `h1` present (`We create 3D visual storytelling...`), `maximum-scale=1.0`, `user-scalable=no`, `nav=False`, `main=False` | Hybrid WebGL canvas + typed DOM headline overlay. | Using a clear editorial headline alongside a focused 3D object. | Reject `user-scalable=no` and heavy continuous post-processing loops on research pages. |
| `https://oceanx.org/` | Science & Exploration Storytelling | `HTTP 200`, `nav=True`, `main=False`, `skip=False`, `h1=['For the ocean,For humanity,For our future.', 'Our Expeditions']`, `26` script tags | Narrative science portal combining expedition imagery, structured facts, and video/canvas storytelling. | Editorial authority framing a real scientific/technical domain. | Reject `26`-script initial payload weight and lack of skip-to-content landmarks. |
| `https://threejs.org/` | 3D Engine Home & Docs | `HTTP 200`, `h1=['three.js r187']`, `user-scalable=no`, `geist` font detected | Focused showcase grid linked cleanly to documentation. | `Geist`/clean technical typography and minimal chrome around 3D viewports. | Reject `user-scalable=no` in viewport meta. |
| `https://r3f.docs.pmnd.rs/` | Technical 3D Docs | `HTTP 200`, `14.7 KB`, `skip=True`, `initial-scale=1` (pinch zoom preserved) | Fast documentation shell with keyboard skip link. | Declarative R3F scene isolation inside React islands. | None (reference docs pattern). |
| `https://gsap.com/docs/v3/Plugins/ScrollTrigger/` | Motion Docs | `HTTP 200`, `nav=True`, `main=True`, `skip=True`, `h1=['ScrollTrigger']` | Clean landmark structure and clear animation trigger specs. | Using explicit trigger cleanup and `prefers-reduced-motion` awareness. | Reject GSAP proprietary no-charge license for simple CSS/Observer reveals when native APIs suffice. |
| `https://nextjs.org/docs/app/guides/lazy-loading` | Framework Performance Docs | `HTTP 200`, `nav=True`, `main=True`, `skip=True`, `cspHeader=True`, `geist` fonts | Official Next.js SSR + `dynamic()` lazy client island guidance with active CSP header. | Dynamic import (`ssr: false`) for WebGL 3D viewers + strict HTTP `Content-Security-Policy` headers. | — |
| `https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions` | Accessibility Standard | `HTTP 200`, `nav=True`, `main=True`, `skip=True`, `reducedMotionInHTML=True`, `cspHeader=True` | Reference implementation of WCAG 2.2 SC 2.3.3 and clean landmark hierarchy. | Mandatory motion-disable toggle + `prefers-reduced-motion` parity + CSP headers. | — |
| `https://missilethreat.csis.org/` | Non-3D Defence Reference Atlas | `HTTP 200`, `nav=True`, `main=True`, `skip=True`, `reducedMotionInHTML=True`, Google Fonts | Structured missile/interceptor taxonomy and reference dossiers. | Clean dossier typography, clear taxonomy categorization, and structured range/parameter blocks. | Reject WordPress-style `36`-script bloat and avoid any live operational coverage maps. |
| `https://www.sipri.org/` | Non-3D Arms & Policy Institute | `HTTP 200`, `nav=True`, `skip=True`, `maximum-scale=1.0` | Academic policy tables, structured databases, and downloadable fact sheets. | Academic gravity, methodological transparency, and source tables. | Reject `maximum-scale=1.0` zoom restriction and `40`-script overhead. |
| `https://ourworldindata.org/` | Non-3D Open Data Platform | `HTTP 200`, `nav=True`, `skip=True`, `5` script tags | Fast, light HTML shell with Grapher methodology/download tabs on every data panel. | Treating open-data exports, units, methodology notes, and citations as first-class UI elements. | — |
| `https://pudding.cool/` | Non-3D Visual Journalism | `HTTP 200`, `nav=True`, `main=True`, `skip=True`, `2` script tags | Ultra-lightweight bespoke visual essays with sharp narrative scrollytelling. | Tight editorial pacing and custom annotated technical explainers. | Reject bespoke one-off layouts that hide raw data tables. |
| `https://airandspace.si.edu/` & `https://www.iwm.org.uk/` | Aerospace & Historical Museums | Both `HTTP 200`, `nav=True`, `main=True`, `skip=True`, clean `initial-scale=1.0` | Artifact-led curation combining object provenance, archival context, and accessible museum navigation. | Artifact provenance labels, exhibition clarity, and plain-language summaries layered above archival records. | Reject promotional museum ticket CTAs. |
| `https://www.britishmuseum.org/` | Museum Reference (Blocked) | `HTTP 403: Forbidden` to automated HTTP client | Bot/WAF protection blocked automated inspection; recorded honestly as inaccessible without fabricating observations. | — | — |

---

## 2. Evaluation of Visual Reference Styles (Prompt Section 6.2 — Sets A & B)

| Style Family | Verdict | Rationale for Bharat Air Defence Atlas |
|---|---|---|
| **Swiss Design & Bauhaus Grid** | **Adopted (Primary)** | Enforces strict alignment, clear tabular comparison, unmistakable hierarchy, and high scannability for complex research records. |
| **Editorial** | **Adopted (Primary)** | Large-scale headings, wide reading columns (`65ch` prose cap inside generous `max-w-[1400px]` containers), and footnote/evidence drawers fit a serious historical publication. |
| **Minimalism** | **Adopted (Data & Source Views)** | Keeps citation drawers, methodology pages, and claim tables calm and distraction-free. |
| **Futuristic (Restrained Aerospace)** | **Selectively Adapted** | Controlled dark-graphite telemetry hairlines, chamfered technical callouts, and calibrated 3D exterior inspection without sci-fi HUD clichés. |
| **Isometric & Vector Art** | **Selectively Adapted** | Clean non-sensitive conceptual diagrams (sensor -> C2 -> interceptor flow, land vs naval layers) with accessible text alternatives. |
| **Glassmorphism** | **Selectively Adapted (Controls Only)** | Subtle frosted overlays only for floating 3D camera controls and evidence drawers, with solid opaque fallbacks and `>= 4.5:1` contrast. |
| **Retro / Mid-Century Modern** | **Selectively Adapted (Timeline Only)** | Subtle typographic era markers for 1960s–1980s Cold War/IGMDP timeline chapters. |
| **Liquid Chrome / Skeuomorphism** | **Rejected (Micro-accents only)** | Heavy reflections reduce contrast and feel ornamental rather than evidentiary. |
| **Neumorphism** | **Rejected** | Low border/elevation contrast harms WCAG AA affordance on buttons and filters. |
| **Brutalism / Anti-Design / Glitch / Cyberpunk** | **Rejected** | Makes a sober historical archive look like an arcade game or operational war-room console. |
| **Memphis / Pop Art / Vaporwave / Psychedelic / Grunge / Steampunk / Boho / Victorian / Clay / Pixel / Graffiti / Handwritten / Art Nouveau / Ukiyo-e / Maximalism / Aurora / Y2K** | **Rejected** | Incompatible with credible Indian defence history; risks trivializing historical records or introducing AI-slop gradients (`Aurora`). |

---

## 3. Three Original Art-Direction Concepts

### Concept 1: **Graphite Aerospace Atlas (Selected)**
- **Palette:** Deep graphite ink canvas (`#0B1016`), elevated slate panel (`#121923`), structural steel hairlines (`#263244`), high-contrast alabaster text (`#F1F5F9`), muted steel secondary text (`#94A3B8`), and **one singular warm signal-amber accent (`#E08E36` for fills with `#0B1016` text / `#F3AE5C` for text & active borders)**.
- **Strengths:** Feels unmistakably like a modern aerospace museum + archival atlas; pairs seamlessly with a lazy-loaded Three.js exterior model stage; avoids both generic AI-purple dark gradients and warm-beige craft clichés; guarantees WCAG AA/AAA text legibility.

### Concept 2: **Archival Paper & Iron Folio**
- **Palette:** Cool archival paper (`#F5F7FA`), deep iron ink (`#0F172A`), drafting-rule borders (`#CBD5E1`), and muted cobalt accent (`#1D4ED8`).
- **Strengths:** Outstanding for long-form reading and print-like policy reports.
- **Why Runner-Up:** Less cohesive around a dark-stage 3D aerospace specimen viewer without forcing a jarring dark-section flip mid-page (violating Page Theme Lock).

### Concept 3: **Declassified Blueprint & Monospace Ledger**
- **Palette:** Blueprint indigo (`#0A192F`) with raw white vector lines and cyan monospace tables.
- **Why Rejected:** Visually borders on an operational command console or military simulator, conflicting with Section 6.1 and Section 12 boundaries.

## 4. Selected Visual Direction Summary

We select **Concept 1: Graphite Aerospace Atlas** (`DESIGN_VARIANCE: 7`, `MOTION_INTENSITY: 4`, `VISUAL_DENSITY: 5`). It enforces strict Swiss grid discipline, generous asymmetric editorial composition, one locked dark theme across all routes, one locked amber accent (`#E08E36` / `#F3AE5C`), sharp precision `4px` technical corners, zero em-dashes in UI chrome, `@phosphor-icons/react` line icons (`strokeWidth` consistent), and zero decorative clutter.
