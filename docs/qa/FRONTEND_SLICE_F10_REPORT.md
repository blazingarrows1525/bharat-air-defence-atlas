# Frontend Slice F10: research pages, missing photos and clips, QA hardening, procedural 3D exhibits

Date: 1 December 2026. Branch: `feat/frontend-slice-f10-research-media-qa-3d`, from `main` after PR #5.

## Scope

No Slice F10 was defined. Four open items were offered, and the owner chose all four:

1. **Research pages:** recompose the research routes (BAA-UX-007), raise their dense text, and remove the legacy token block.
2. **Media:** find photographs for the dossiers without one, and keep hunting for launch recordings.
3. **QA hardening:** viewports, zoom, keyboard, screen-reader structure and WebGL context loss.
4. **3D exhibits:** better procedural 3D exhibits from documented dimensions.

## What shipped

### 1. Research pages

- **One header for all eight pages.** `ResearchPageHeader` gives each page a plain title, a short lede, a line of related links and its downloads.
  - The uppercase tracked label above each title was removed, because the breadcrumb already places the page.
  - New titles: Chronology, Sources, Lineage, Procurement and service life, Where sources disagree, Research gaps, Countries, Compare systems.
- **Chronology.** The page is now a reading list grouped by decade (date column, event, cited claim) instead of a boxed card per event. Event anchors and the highlight parameter still work.
- **Sources.** The page is now a bibliography grouped by the methodology's evidence tiers.
  - Each source's title opens its record page.
  - Each source shows up to three citing claims, then an "and N more" link.
  - Page height fell from 44,400 to 30,100 px.
  - Fixed along the way: the tier filter stopped at Tier 4, so the 15 Tier 5 sources could not be filtered.
- **Dense text.**
  - Text classes of 10–12 px were raised to 12–13 px in the five other research components, the shared evidence badge and the map panels.
  - The lineage diagram's labels went from 10–11.5 to 12–13 units.
  - Wide letter-spacing was removed. Forced capitals were dropped from fixed labels; labels built from data keep them, because those contain acronyms.
  - Share of text at 12 px or smaller (Chrome, 1440 px):

    | Page | Before | After |
    | --- | --- | --- |
    | `/timeline` | 55% | 0% |
    | `/sources` | 88% | 0% |
    | `/procurement` | 79% | 0% |
    | `/conflicts` | 75% | 1% |
    | `/research-gaps` | 86% | 2% |
    | `/compare` | 95% | 2% |
    | `/lineage` | 72% | 37% |
    | `/countries` | 83% | 80% |

    What remains on lineage and countries is SVG diagram text.
- **Legacy tokens.** The 33-token dark graphite `:root` fallback was removed, and Museum Light is now the root default. The token contrast tests are unchanged and pass.

### 2. Photographs and launch clips

- **M-1 Volna** has two photographs, so 24 of 25 dossiers now lead with a rights-cleared photograph:
  - a U.S. Navy public-domain photograph of an SA-N-1 in flight (1983);
  - a CC BY-SA 3.0 photograph of a Volna missile on display at the Black Sea Fleet Museum in Sevastopol.
- **Trishul.** No openly licensed photograph of the missile exists on Commons. The only image is a CC0 drawing, and other hits are the frigate INS Trishul.
- **VSHORADS** already had its photograph. The earlier "no photo" reading came from page data embedded for other rows.
- **Excluded.** A public-domain photograph of the SA-N-1 launcher on a Soviet ship was left out, because its Commons record names no photographer or date.
- **Launch video.** Commons searches by title and category returned no openly licensed launch video for S-125, Osa, Tunguska, Pantsir, S-75, Barak-8 (MRSAM), Sea Cat, Kub or Strela-10 beyond the clips already measured in F9.
- **Release.** `rel_2026_12_v11_f10` (v1.3.0) was cut for this data and frozen. Release v1.2.0 keeps its published digests and reports the 9 of its 36 downloads that changed (coverage, media and sources): the drift report working as designed.

### 3. QA hardening (Chrome)

New suite `tests/e2e/f10-qa-hardening.spec.ts`, run on 16 routes:

- **No sideways scrolling** at 390, 768, 1024, 1366 and 1920 px.
- **Reflow at 200% and 400% zoom** (640 and 320 CSS px, WCAG 1.4.10).
- **One `h1`, no skipped heading levels**, and header, nav, main and footer landmarks on every page.
  - **Found:** `/media` jumped from `h1` to the cards' `h3`.
  - **Fixed:** with a "Records" `h2`.
- **Keyboard:**
  - The first Tab reaches the skip link, with a visible focus ring, and the skip link moves focus into the main content.
  - The timeline filters work from the keyboard and announce their result count.
- **WebGL context loss:**
  - The dossier exhibit falls back to the 2D profile.
  - The simulator now says the browser took back the graphics context, keeps flying on its charts, and offers "Try 3D again", which restores the 3D stage.
  - Before this change, the simulator wrongly said 3D was unavailable in the browser.

### 4. Procedural 3D exhibits

- **Exhibit model** (`domain/exhibit-airframe.ts`, `components/procedural-parts.tsx`): the dossier's 3D exhibit is rebuilt from the system's documented dimensions.
  - **Proportions:** documented length and stages, using the launch simulator's rule (missile fact, then the variant's verified spec), and a documented diameter where one exists.
  - **Shape:** a tangent-ogive nose, sustainer body, a wider booster for two-stage rounds, swept trapezoidal fin planforms and a nozzle bell.
  - **Unchanged:** the clickable zones, exploded view and reduced-motion behaviour.
- **Caption.** A caption under the 3D view states which figures are cited and which are class-typical, for example: "5.87 m long (cited), with a class-typical diameter because none is documented". The outline is labelled generic. Nothing is a scan or CAD model.
- **Simulator fins.** The simulator's missiles use the same swept fin planforms instead of flat boxes.

## Verification

| Check | Result |
| --- | --- |
| `node scripts/validate_seed_and_export.mjs` | Pass: 196 sources, 103 media, 11 releases (2 frozen), 11 launch recordings |
| `npx vitest run` | 180 / 180 (new: procedural airframe; frozen-release drift reported for exactly coverage, media and sources) |
| `npm run lint`, `npm run typecheck`, `npm run build` | Pass (only the pre-existing Node SQLite experimental warning) |
| `npx playwright test` (desktop and mobile Chrome, axe WCAG 2.2 AA) | 53 passed, 15 skipped: the 12 QA tests run on desktop only, plus 3 earlier project-specific skips |
| Browser | Chronology, sources and lineage redesigns reviewed at 1440 px; Akash 3D exhibit built at 5.87 m with booster fins; simulator context loss recovers with "Try 3D again" |

## Limits and items for the owner

- **Other browsers:** Firefox and WebKit were not run. Playwright needs a one-time download of those browser builds, which waits for the owner's approval. Everything above ran in Chrome only.
- **Screen readers:** no screen reader was driven. The structural checks (headings, landmarks, names via axe) stand in for it.
- **3D proportions:** most rounds document a length but not a diameter, so their 3D diameter is class-typical, and the caption says so. Only one round in the catalogue documents both.
- **Release approval:** release v1.3.0 is recorded as approved, as in previous slices; confirm it.
- **Security scan:** StackHawk HawkScan was not run (no `hawk` CLI or API key).
