# P2-8 report: landing effects

- **Date:** 10 December 2026
- **Branch:** `feat/p2-8-landing`
- **Closes:** P2-13 (the landing pages had no 3D or scroll-driven motion).
- **Plan targets:** LCP on `/` at most 2.5 s on desktop (lab); CLS at most 0.05; every effect off under reduced motion; no new axe violations.

The atlas is an evidence-first archive, so each effect serves reading or evidence (plan A5). The adopted five:

| Effect (A5) | What it is here |
|---|---|
| 7. Sunset scroll | The hero's backdrop is the launch simulator's own sky. Scrolling through the hero runs dawn, day, dusk and night. The four panoramas are tone-mapped once from the simulator's CC0 Poly Haven HDR photographs into 5-8 KB WebP files (`public/landing/sky/`). A caption names the source. |
| 6. Photo trail | "From the archive": moving a mouse across the band lays a short trail of the archive's own photographs, using the same rule as a hero photograph (approved, available, attributed, licensed, with stated limits). Comparator systems are excluded. A list beneath carries every photograph as a link to its system, with its credit on hover or focus. |
| 10. Liquid glass | The site header is translucent glass: blur and saturation of the page behind, a light upper rim and a dark lower rim. It is 86% opaque so every label keeps AA contrast over any page, and solid where `backdrop-filter` is unsupported. |
| 8. Follow text | The home h1 and three section titles only: each word leans at most 3 px toward the mouse within 240 px. Never body text or data. |
| 9. Book flip | The home chronology is a ledger of the decades with page turns. Arrow keys and buttons turn pages, and each turn is a history entry (`#decade-1980`), so back and forward work. Phones and reduced motion get the plain list. |

Flashlight mode and silk page (optional) are not built. Glass shatter, pour scroll and pond ripple were rejected in the plan.

**Decision: liquid glass without SVG displacement.** The plan suggested refraction through an SVG filter. `backdrop-filter: url(#filter)` is not supported across browsers and fails differently in each, so refraction is approximated with blur, saturation and rims. Chrome-only SVG displacement would add risk for little gain.

**Reduced motion.** The system setting and the site's own "Static Mode" switch both:
- hold the hero on the day sky and stop listening to scroll;
- remove the trail band;
- show the plain decade list instead of the ledger;
- leave the title words still.

Touch devices never get the trail band (`pointer: fine` only) or follow text, and they get the list instead of the ledger below 1024 px.

**No layout shift.**
- The sky layers are absolutely positioned behind solid reading panels.
- The ledger has a fixed height.
- Ledger or list is chosen by CSS media queries, not after hydration.

## Checks

| Check | Result |
|---|---|
| Browser tests (`tests/e2e/p2-8-landing.spec.ts`, desktop and phone) | 10 of 10 passed: sky dawn to night, ledger keys and back button, trail and credits, system reduced motion, the site's switch, web vitals and axe |
| Unit tests (`tests/unit/p2-8-landing.test.ts`, 4, in the full suite) | 344 of 344 passed |
| Full browser suite | 193 of 193 passed |
| Type check, lint, production build | clean |

**Web vitals** (local production build, Playwright lab, whole page scrolled):

| Run | CLS | LCP |
|---|---|---|
| Desktop 1440 x 900 | 0.0000 in all four runs | 296-1,112 ms |
| Phone 360 x 800 | 0.0000 in all four runs | 208-888 ms |

The axe scan of the whole home page (WCAG 2.0, 2.1 and 2.2 A/AA) has no violations, checked both over the dawn sky and with the hero scrolled to night.

**Not measured.**
- The plan's "under 2 ms of main-thread time per frame" was not profiled. Per frame the sky sets four opacities, and follow text reads six to nine word boxes and writes their transforms, only while the mouse moves.
- Real phones are not measured.

Fixes during review:
- The sky cycle now completes within the first 60% of the hero, so night is seen while the hero is still on screen.
- The hero photograph and its caption sit on the same reading panel as the headline, so the caption stays readable over the night sky.
- Captions use 12 px text, the site's minimum.

Evidence in `reports/p2-8/`:
- `desktop-hero-sky-sheet.jpg`: dawn, day, dusk, night.
- `desktop-ledger.png`.
- `desktop-photo-trail.png`.
- `phone-hero-dawn.png`.
