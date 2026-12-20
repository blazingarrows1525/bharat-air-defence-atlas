# P4: defence-grade pass

Branch `feat/p4-defence-grade`, from `main` at `4dd6db8` (P3).

## 1. Audit

| Finding | Measured | Cause |
|---|---|---|
| Home page lag | 50.6 MB transferred on load; three WebGL contexts at once | The six-launch showcase autoplayed from 640 px, loading 2K **and** 4K HDR skies and ground textures; the turntable exhibit mounted at load; the story canvas ran a 2048 px shadow map at up to 1.75 DPR |
| "Toy" look | Indigo/violet palette, 12-16 px radii, soft pills | Twilight Range tokens; default Tailwind radii |
| Thin coverage | 25 systems (22 Indian, 3 comparators), 39 rounds | No ballistic missile defence; few comparators for the Indian systems' peers |
| Flat 3D image | Plume clipped flat, no lens response | Scenes rendered straight to screen with no grade |
| Assistant gap | A unit-cost question about an unknown system answered with Akash and Barak contract values | Retrieval matched the word "cost" across programmes |

## 2. Changes

### Performance (`components/landing/LaunchHero.tsx`, `ExhibitHero.tsx`, `LaunchStoryScene.tsx`)
- The showcase never starts on its own; it runs only after "Play the live launch" and unmounts when scrolled out of view.
- The exhibit's canvas mounts when within 300 px of the viewport and stops drawing when it leaves.
- Story scene: shadow map 1024 px below 64 rem, DPR capped at 1.25 (1.5 on laptops).

### Data (release v1.8.0, `rel_2026_12_v16_p4`)
| System | Scope | Evidence |
|---|---|---|
| Indian BMD interceptors (PDV / AAD / AD-1) | India | PIB relid 158392, 158774; PRID 1541431, 1873179 (exact excerpts); Wikipedia rev 1389762399 |
| S-300PMU (5V55R) | Comparator | Wikipedia rev 1387438648 (missile table citing Zaloga 2023) |
| Buk-M1 (9M38M1) | Comparator | Wikipedia rev 1387453290 |
| NASAMS (AIM-120) | Comparator | Wikipedia revs 1391480604, 1390148633 |
| IRIS-T SLM | Comparator | Wikipedia rev 1391851602 |
| Iron Dome (Tamir) | Comparator | Wikipedia rev 1391584005 (citing Jane's) |
| THAAD | Comparator | Wikipedia rev 1391780389 (citing Astronautix) |
| HQ-16 / LY-80 | Comparator | Wikipedia rev 1391038706 |

Rules kept: no figure without a source; PDV, AAD, AD-1, IRIS-T SL and HQ-16 have no published size and are listed unmeasured; no new round carries a researched exterior (each has a stated reason in `airframes.json`, and draws class-typical); no deployment sites. The photo register records each new system as "none located" with a note that the Commons search is still to do.

### Identity: Range Instrumentation (`app/globals.css`)
Gunmetal graphite (`#0b0d10` / `#12161b` / `#181d23`), steel hairlines (`#252c34`, `#66717c`), amber `#e3a83e` as the only live signal, radii 1-5 px, corner-bracket glass panels, a faint survey grid on section grounds. Theme renamed `twilight` to `range`. Lowest text contrast 5.71:1 (range) and 6.36:1 (stage).

### Lens grade (`components/scene-grade.tsx`)
Bloom (threshold above the HDR dusk sky, so only the flame and flares glow), ACES filmic tone mapping as the final effect (the composer renders to half-float, so three.js does not tone-map), vignette, sensor grain. Story: from 640 px; simulator: the two effects tiers only, never on a software renderer.

### Assistant (`infrastructure/rag/extractive-provider.ts`)
Unit-cost guard; comparator and BMD names added to the numeric and service-conflation guards. EVAL-07 now uses RBS 70 NG as its out-of-corpus case and checks that NASAMS cost abstains without borrowing crore figures.

## 3. Checks
| Check | Result |
|---|---|
| `validate_seed_and_export.mjs` | 33 systems, 49 variants, 49 rounds, 260 sources, 121 claims, 16 releases (7 frozen) |
| `tsc --noEmit`, `eslint .` | clean |
| `vitest run` | 401 / 401 |
| Playwright (full) | see the pull request |

## 4. Follow-up done in P5 (release v1.9.0)
- Twenty Commons photographs for the new systems; six of the eight meet three. HQ-16 / LY-80 has two (a likely scale model was rejected), IRIS-T SLM none located.
- 9M38M1 exterior read from a side-on museum photograph. The AMRAAM photo is too oblique to read stations honestly, so the remaining new rounds stay class-typical.

## 5. Not done
- Kashtan (Indian Navy Talwar class) was considered and left out: its missile is the 9M311 already covered by Tunguska.
- HawkScan: no hawk CLI or StackHawk key on this machine.
