# Frontend Visual & Exhibition Reference Audit (December 2026)

- **Access Date:** 6 December 2026 (`2026-12-05T20:48–20:55Z`)
- **Tooling:** Headless Google Chrome via local Playwright (`1440x900`), strictly honouring bot/WAF challenge boundaries (no CAPTCHA/Cloudflare/429 bypasses attempted).
- **Screenshots Saved (Local QA Scratch):** `scratch/ref_shots/01_*.png` through `28_*.png` (`results.json` and `results_2.json`).

---

## 1. Summary of Inspected vs Blocked References

Out of **28 URLs** attempted across the Priority Reference Set (§5) and live deployed production checks (§3.1, §4.6):

- **22 URLs loaded cleanly (`HTTP 200`, `blocked=false`)** and were visually inspected and DOM-measured.
- **6 URLs returned anti-bot challenges (`HTTP 403` Cloudflare or `HTTP 429`)** and are explicitly marked **BLOCKED (not inspected)**:
  - `https://www.si.edu/openaccess` (`403`, Cloudflare *"Please continue when verification is complete"*)
  - `https://www.si.edu/openaccess/faq` (`403`, Cloudflare *"Please continue when verification is complete"*)
  - `https://www.si.edu/openaccess/devtools` (`403`, Cloudflare *"Please continue when verification is complete"*)
  - `https://www.iwm.org.uk/` (`403`, Cloudflare *"Performing security verification"*)
  - `https://numiko.com/insights/best-museum-websites-2026` (`403`, Cloudflare *"Performing security verification"*)
  - `https://www.casestudies.com/company/sketchfab/case-study/boom-supersonic-engages-its-visitors-with-an-annotated-3d-model` (`429`, FeaturedCustomers *"One moment please"*)

> **Boundary Note:** No inference or fabrication of visual/API details is made for blocked URLs beyond their publicly verifiable status codes (`F11` report & user brief notes on Smithsonian Open Access support for GLB/CC0 remain attributed only to project documentation, not direct inspection of `si.edu`).

---

## 2. Inspected Museum & Editorial Websites

### 2.1 Smithsonian National Air and Space Museum (`https://airandspace.si.edu/`)
- **Status & Metrics:** `HTTP 200` · `Barlow` `76.5px` H1 / `17px` body · `27` images · `scrollHeight: 6486px` (`desktop 1440x900`).
- **Visual & Interaction Observations:** Full-bleed aerospace gallery photograph fills the entire opening viewport with high-contrast dark scrims anchoring an expressive high-contrast display headline (*"Take your curiosity to new heights"*) and crisp 1-sentence value proposition directly over the exhibition artefact (Apollo Command Module + astronaut suit). Top utility bar cleanly separates primary actions from 5 top-level grouped menus (`Visit`, `What's On`, `Explore`, `Learn`, `Give`) and search.
- **Adapt for Atlas:** Object/artefact visual ownership above the fold; clean top navigation separation; direct exhibition invitation before metrics walls.
- **Reject for Atlas:** Ticketing/membership CTAs, overlaid bright yellow headline over multi-subject collage, and museum-visit logistics irrelevant to a digital research atlas.
- **Rights/Licence:** Smithsonian Institution public portal reference only (no external copy/assets reused).

### 2.2 The Metropolitan Museum of Art (`https://www.metmuseum.org/`)
- **Status & Metrics:** `HTTP 200` · `austin` serif `68px` H1 / `Inter` `16px` body · `67` images · `scrollHeight: 4339px`.
- **Visual & Interaction Observations:** Edge-to-edge architectural photography occupies 70% of the first viewport above a stark white editorial band (`#FFFFFF`) carrying a generous editorial H1 (`68px`) and two crisp pill/rect CTAs. Zero badge clutter over photography aside from a subtle circular caption/credit trigger (`©`) in the bottom-right corner — photography breathes without top-left pill labels obscuring subjects.
- **Adapt for Atlas:** Uncluttered full-bleed / widescreen opening image frame; clean credit marker placement outside subject focal areas (below frame or subtle corner anchor, never stamping `FLIGHT TRIAL` pills across missile flight lines); disciplined 2-CTA ceiling.
- **Reject for Atlas:** Pure white (`#FFFFFF`) hospital-bright backdrop (keep warm archival cream `#F3F0E7` for long research reading ergonomics).

### 2.3 Rijksmuseum (`https://www.rijksmuseum.nl/en`)
- **Status & Metrics:** `HTTP 200` · `RijksText` display header over dark slate canvas (`rgb(64,71,79)`) · `30` images · `scrollHeight: 4047px`.
- **Visual & Interaction Observations:** Monumental architectural typography layered with atmospheric low-key gallery photography (Night Watch room). Strong atmosphere, minimal chrome.
- **Adapt for Atlas:** Monumental display typography confidence and atmospheric exhibition lighting on dark `stage` bands (launch simulator, 3D exhibit stage, film room).
- **Reject for Atlas:** Oversized display watermark text overlapping dark photography where foreground contrast drops below WCAG 4.5:1; full-page dark grey reading body text (fails fatigue-free long-form bibliography reading).

### 2.4 Science Museum Group (`https://www.sciencemuseumgroup.org.uk/`)
- **Status & Metrics:** `HTTP 200` · `SMGsans` `60px` H1 / `18px` body · `14` images · `scrollHeight: 2306px`.
- **Visual & Interaction Observations:** Crisp `18px` body readability, structured dark navigation band transitioning into full-bleed collection storytelling, concise scroll depth (`2306px` homepage vs Atlas's `11671px`). Demonstrates restrained section count (`3–5` distinct curated chapters rather than endless vertical stacks).
- **Adapt for Atlas:** Generous `16–18px` reading prose scale, restrained total page height on landing views, dark-header-to-editorial-surface transition.
- **Reject for Atlas:** Notice in `20_sciencemuseum_desktop.png` the faint text *"ABOUT ... AS THE WORLD'S LEADING..."* over the bright skin/yellow sweater area has low contrast without a proper gradient scrim — reinforces why Atlas **must** keep headlines & captions on clean tonal surfaces or contrast-verified scrims (`>= 4.5:1`).

### 2.5 OceanX (`https://oceanx.org/`)
- **Status & Metrics:** `HTTP 200` · `zeist` `120px` display headline · `34` images · `scrollHeight: 7018px`.
- **Visual & Interaction Observations:** High-impact dark oceanic editorial aesthetic with `120px` stacked typographic statement (`"For the ocean, For humanity, For our future."`), restrained single hairline rule, and clean top bar with single subtle saffron/coral dot CTA indicator.
- **Adapt for Atlas:** Confident typographic rhythm, single crisp horizontal hairline dividers replacing boxed `rounded-[4px] border` rectangles everywhere, restrained accent dot/rule discipline.
- **Reject for Atlas:** Heavy marketing email-capture overlay box above the fold and reliance on slow-loading ambient backgrounds (`0` canvas/video loaded cleanly within 2s headless window, leaving black field).

---

## 3. Inspected 3D, Exhibition & Aerospace Case Studies

### 3.1 Atopia — *The Met: Decoding the Temple of Dendur* (`https://atopia.space/case-studies/...`)
- **Status & Metrics:** `HTTP 200` · `Montserrat` `40px` H1 on pure black exhibition canvas · `scrollHeight: 2064px`.
- **Visual & Interaction Observations:** Centred high-clarity 3D architectural artefact showcase directly inside the first viewport above a structured editorial case-study narrative (*Challenge / Solution*). Clean separation between neutral dark stage framing the illuminated stone monument and editorial narrative below.
- **Adapt for Atlas:** Putting the illuminated 3D artefact centrepiece directly inside the showcase band with narrative callouts tied to architectural zones.

### 3.2 Undream Studio — *The Silence Museum* (`https://www.undreamstudio.com/projects/the-silence-museum/`)
- **Status & Metrics:** `HTTP 200` · `Geist` `30px` H1 · `1` WebGL canvas + `8` images · `scrollHeight: 900px` locked split viewport.
- **Visual & Interaction Observations:** Minimal `[BACK]` breadcrumb, red/accent live dot eyebrow (`· PROJECT`), clean studio night-lighting render (`THE Silence`), and structured prose column (`65–72ch` width).
- **Adapt for Atlas:** Museum lighting discipline (warm key light vs deep midnight skyfill on 3D object surfaces), restrained chrome around dark 3D stage, optimal line measure for exhibit notes.
- **Reject for Atlas:** Tiny `7.5px` body base scale (`Geist`/Inter mismatch), fixed `900px` locked scroll height, and purely atmospheric WebGL backgrounds where users inspect technical artefacts.

### 3.3 Laan Labs — *RadianceView Aircraft Inspection* (`https://labs.laan.com/casestudies/radianceview-...`)
- **Status & Metrics:** `HTTP 200` · `IBM Plex Sans` (`48px` H1 / `16px` body — same sans family used by Atlas!) · `15` images · `scrollHeight: 15314px`.
- **Visual & Interaction Observations:** Shows how `IBM Plex Sans` creates authoritative technical aerospace documentation when paired with generous padding, clear step indicators (`01. CAPTURE · 02. PROCESS · 03. VISUALIZE`), and **every inspection finding anchored to exact exterior locations on the airframe**.
- **Adapt for Atlas:** External hotspot anchoring pattern for missile exterior features (nose cone, strakes, canards, booster staging joint, inlet lip, tail fins) linked to evidence basis; clean numbered workflow strips without heavy bordered cards.

### 3.4 Augmented Island Studios — *Robinson Helicopters (RHC)* & Spójnia — *Comtec 3D* & Plattar — *Saab AR/3D*
- **`rhc` (`HTTP 200`, `#EAE8E4` warm paper background, `Host Grotesk`):** Warm off-white gallery paper (`#EAE8E4`) paired with dark grid-calibrated aerospace studio stage on the right! Demonstrates how **warm museum paper + dark CAD/studio stage** works natively together — validating Atlas's `[data-theme="museum"]` (`#F3F0E7`) × `[data-theme="stage"]` (`#071A2B`) dual polarity!
- **`spojnia` (`HTTP 200`, `DM Sans` `84px` H1):** Left headline/intro + right translucent dark spec card with subtle orthogonal crosshair markers (`+`). Great pattern for 3D viewer dimension/provenance callout panel over a dark stage. (Reject ambient blurred glow clouds over text.)
- **`saab` (`HTTP 200`, `#FAF9F7` warm paper, `Hanken Grotesk` `60px` + `Source Sans 3` `16px`):** Clean asymmetric 2-column defence industrial showcase (`Case studies / Industrial products -> SAAB -> headline -> 4-column spec strip below hairline rule`: Industry / Sector / Region / Capabilities). Notice how clean the 4-column key-value specification strip is WITHOUT borders around every cell! **Direct upgrade model for Atlas System Dossier specs & homepage stats!**

### 3.5 WebGL Showcase & Technical Docs (`activetheory.net`, `lusion.co`, `mesh3d.gallery`, `awwwards.com/websites/webgl`, `curate.tours`, `threejs.org/docs/`, `threejs.org/docs/pages/WebGLRenderer`, `r3f.docs.pmnd.rs/advanced/pitfalls`, `w3.org/TR/media-accessibility-reqs/`)
- **`Active Theory` & `Lusion` (`HTTP 200`):** Preloader progress counters (`/39`, `000%`) delay meaningful first paint behind heavy full-screen shaders (`scrollHeight: 900px`, blank until loaded). **Reject preloader gates unconditionally** — violates Atlas LCP budget (`<= 2.5s`) and SSR content availability.
- **`curate.tours` (`HTTP 200`):** Lightweight R3F museum walkthroughs work best when curated rooms/objects are clearly bounded and keyboard-navigable rather than overloaded with continuous expensive postprocessing.
- **`three.js` `WebGLRenderer` & `R3F Pitfalls` (`HTTP 200`):**
  - Never allocate `new THREE.Geometry` / `Material` inside React components without memoization & explicit `.dispose()` cleanup, or recreate objects during per-frame `useFrame` loops.
  - Share reusable materials and geometries across static launcher rounds (critical for Atlas's multi-round Akash/S-400/Osa/Patriot launchers!).
  - Guard `useFrame` against React `setState` triggers; mutate refs/uniforms directly (already practised well in `LaunchSimulatorScene.tsx`, needs extending to shared materials and cover-remnant props).
  - Cap `dpr` on mobile/high-DPI screens (`<= 1.5`) and gate multi-pass bloom/shadow maps to `cinematic` mode only.
- **`W3C Media Accessibility User Requirements` (`HTTP 200`):**
  - Never auto-play audio or video; preserve clear accessible controls (`play/pause`, `volume/mute`, keyboard operability), visible transcripts/captions/sound verdicts, and predictable focus when media state transitions.

---

## 4. Direct Inspection of Live Production Deployment (`https://bharat-air-defence-atlas.vercel.app`)

- **Public Access Result:** Both `https://bharat-air-defence-atlas.vercel.app/` (`16_atlas_prod_home_desktop.png`) and `https://bharat-air-defence-atlas.vercel.app/systems/akash` (`17_atlas_prod_akash_desktop.png`) returned `HTTP 200 OK` publicly (`blocked=false`; `ssoProtection` applies only to preview branches).
- **Observed Production Visual Gap (Matches Local Build Before Phase B/C):**
  1. **Homepage Hero Crowding (`16_atlas_prod_home`):** Above-the-fold left column packs eyebrow + giant headline (`84px Space Grotesk`) + paragraph + 2 buttons + hairline rule + **5 secondary inline links** + **3 KPI counters (`22 / 22`, `107`, `236`)**, pushing visual density high while the Kusha launch photograph sits boxed on the right with a full multi-line credit + caveat ledger underneath and a floating `LAUNCH TEST` badge stamped inside the photo corner.
  2. **Akash Dossier Hero (`17_atlas_prod_akash`):** Stacks breadcrumb -> eyebrow -> H1 -> description -> `Also known as:` -> italic mono `Dossier sys_akash` -> 11-link chapter nav bar -> *before* the visitor reaches the 3D/2D Exhibit or Specifications. The Ladakh photograph carries an overlaid `FLIGHT TRIAL` chip covering sky/top corner and verbose legal caveats below it inside the hero split.
  3. **Scroll & Card Repetition:** Homepage stretches to `11,640px` in production (matches local `11,671px`), while Akash stretches to `17,286px`. Many research routes replicate identical `rounded-[4px] border border-line bg-surface p-4` card grids with excessive small `10–11px` mono labels.
