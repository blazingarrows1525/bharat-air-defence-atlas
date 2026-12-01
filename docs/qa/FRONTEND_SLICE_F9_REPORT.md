# Frontend Slice F9: catalogue and search, rights and privacy hygiene, images and performance, more launch recordings

Date: 1 December 2026. Branch: `feat/frontend-slice-f9-catalogue-search-hygiene`, from `main` after PR #4.

## Scope

No Slice F9 was defined in the specs or backlogs. Four candidates from the open backlog were offered, and the owner chose all four:

1. **Catalogue and search:** image-led catalogue rows (BAA-UX-006) and site-wide search (spec §6.3).
2. **Rights and privacy hygiene:** canonical media rights (B-07), no third-party request before a click (B-09), and frozen release checksums (B-08).
3. **Images and performance:** responsive images (B-06), retiring the legacy Akash viewer (B-12), and measurements.
4. **More launch recordings:** the research F8 could not finish.

## What shipped

### Catalogue and search

- **Catalogue rows:**
  - Every row leads with the system's credited photograph, chosen by the dossier-hero rule, with title, publisher, date and licence underneath.
  - Each row counts the system's photos and clips.
  - Systems with no rights-cleared photograph say so instead of showing a substitute.
- **`/search`:**
  - **Coverage:** systems, missile types, claims, sources, photos and video, timeline events and glossary terms, Devanagari included.
  - **Matching:** every word must match the start of a word (AND).
  - **Designations:** match with or without the hyphen ("s400" finds S-400).
  - **Results:** grouped by type, with counts, a type filter and highlighted matches.
  - **Pages:** works without JavaScript (GET form). Result pages are not indexed.
- **Navigation:** the header link reads "Search the atlas", and Search is in the Explore menu, so it is reachable from the mobile drawer.

### Rights, privacy and checksums

- **B-07, canonical rights:** 96 records were migrated from 16 spellings to 7 canonical values, plus `licence_label`.
  - **Commons copies:** the three Commons copies filed as "GODL-India or GoI open" were checked against Commons metadata (GODL-India).
  - **PIB photographs:** the ten `static.pib.gov.in` photographs are now `goi_press_release`, "no separate licence stated". The PIB copyright page could not be retrieved (HTTP 404), so no licence is claimed.
  - **Validator:** enforces the values, CC versions, and that `youtube_embed` clips are never offered as files.
- **B-09, privacy:**
  - YouTube clips show a text poster in dossier media cards, on `/media` and on missile proof tiles.
  - `i.ytimg.com` was removed from the CSP `img-src`.
  - An end-to-end test scrolls `/systems/barak-8` and `/media` and asserts zero requests to YouTube or Google hosts before Play, then one `youtube-nocookie.com` iframe after.
  - The methodology page lists what loads from other sites.
- **B-08, frozen checksums:**
  - **Storage:** export digests are frozen at publication in `data/seed/release_manifests/<release_id>.json` (`pnpm release:freeze`, which never overwrites).
  - **Display:** the datasets pages show the published digest and whether today's download is still identical.
  - **New release:** `rel_2026_12_v10_f9` (v1.2.0) was cut for the F6–F9 data and frozen. The previous "current" release (v1.1.0, data cut-off 29 November) no longer matched the data: 79 sources then, 194 now. Earlier releases now say their digests were not stored.
  - **Validator:** requires a manifest for releases from 2026-12-01 and detects an edited one.

### Images and performance

- **B-06, responsive images:** Commons images get a `srcset` of Commons' own standard thumbnail widths.
  - **Widths:** 330, 500, 960, 1280 and 1920 px. They were verified by probing, because other widths return HTTP 400.
  - **Upper bound:** each `srcset` is bounded by the original's size, now stored per record. Those sizes were read from the Commons API for all 74 Commons files, and none of the existing thumbnails is wider than its original.
  - **No proxy:** images still come from the archive that publishes them, with no image proxy or rehosting.
- **B-12:** the four legacy `Akash*` viewer components were removed, and the homepage uses the general viewer.
- **`pnpm perf:vitals`:** a Playwright script (no new dependency, no Lighthouse install) that records LCP, CLS, bytes and third-party hosts. Results are in `docs/qa/F9_WEB_VITALS.json`.

### Launch recordings

Commons was searched by file title and video category for each system. Requests were paced, and searches were cut short several times by the Commons API rate limit. Each candidate was measured in Chrome as in F8: decoded audio, onset envelope, beat strength, sustained tonal partials, and frame contact sheets at 0.04–0.2 s steps around each onset.

| Clip | Licence | Verdict | Launch heard at |
| --- | --- | --- | --- |
| Patriot live fire, Crete (U.S. Army) | Public domain | Natural: flame at 11.28 s, +14 dB at 11.22–11.24 s | 11.24 s |
| Patriot live fire, camera beside launcher | Public domain | Natural: +14 dB at 4.6 s, flash at 4.8 s | 4.6 s |
| S-400, Ashuluk 2020 (Russian MoD) | CC BY 4.0 | Natural: ejection 37.7 s and ignition 38.7 s, both seen in the frames | 37.7 s |
| Igla, Northern Fleet (Russian MoD) | CC BY 4.0 | Natural: ejection 29.3 s, flight motor 29.7 s | 29.3 s |
| 2K12 Kub, BALT 2017 (Czech MoD) | CC BY 3.0 | Unverified: voice-over, no onset matched to a launch | Not offered |

**Not added:**

- **S-400, Kavkaz 2020:** a third S-400 clip, not checked frame by frame.
- **80th Brigade exercise:** no Strela-10 launch is shown.
- **Buryatia exercise:** mixes systems, including Tor.
- **Patriot site validation B-roll:** no launch.

**Excluded as combat footage:** two clips (a drone shoot-down, and a destroyed S-400).

**Not found with an open licence:** S-125, Osa, Tunguska, S-75, Barak-8, SPYDER, Aster 30 and HQ-9.

Eleven clips are now measured, and eight carry natural launch sound. Notes are in `research_notes/Missile launch audio sources and synthesis/verified_commons_audio.md`.

## Verification

| Check | Result |
| --- | --- |
| `node scripts/validate_seed_and_export.mjs` | Pass: 194 sources, 101 media, 10 releases (1 frozen), 11 launch recordings |
| `npm run lint` / `npm run typecheck` | Pass |
| `npx vitest run` | 175 / 175 (new: search, canonical rights, srcset widths, frozen manifests, recordings, frozen release integration) |
| `npm run build` | Pass (only the pre-existing Node SQLite experimental warning) |
| `npx playwright test` (desktop and mobile Chrome, axe WCAG 2.2 AA) | 41 passed, 3 project-specific skips, first run; includes 9 new F9 tests per project |
| Browser | Catalogue rows with credited photos; search for "s400" ranks S-400 Triumf first; Barak-8 YouTube clip shows the text poster with zero YouTube/Google resource entries and 9 `srcset` images |

### Measurements (`pnpm perf:vitals`)

Before was measured on the live F8 site over the network, and after on the F9 production build served locally. Bytes compare between the two; timings do not.

| Page | Viewport | Images after scrolling, before → after | Third-party hosts after |
| --- | --- | --- | --- |
| `/media` | phone | 33,256 → 13,397 KB | Wikimedia, PIB |
| `/media` | desktop | 33,256 → 5,894 KB | Wikimedia, PIB |
| `/systems/akash` | phone / desktop | 1,557 → 1,019 / 430 KB | Wikimedia, PIB (no `i.ytimg.com`) |
| `/` | phone / desktop | 1,043 → 448 / 668 KB | Wikimedia, PIB |
| `/catalogue` | phone / desktop | 0 → 3,331 / 3,332 KB (now image-led, lazy-loaded) | Wikimedia, PIB |

CLS was 0 on every page in both runs. Phone images are larger than desktop because the phone profile renders at 2× pixel density.

## Limits and items for the owner

- **Release approval:** `rel_2026_12_v10_f9` is recorded as approved, following the previous slices' practice. Confirm it, since it is now the citable current release.
- **PIB terms:** the ten PIB photographs are labelled "no separate licence stated" because the PIB copyright page could not be read. Their display is unchanged.
- **Recording research:** the Commons API rate-limited the search more than once, so coverage of the older Soviet systems is incomplete. The verdicts come from signal analysis, not listening.
  - In both Patriot clips the sound leads the first visible flame by up to 0.1–0.2 s. That fits a fixed encoding offset in DVIDS-sourced files, and the clips are kept with that note.
- **Timings:** LCP timings before and after are not comparable (network against local). Lighthouse itself was not run.
- **Security scan:** StackHawk HawkScan was not run: the `hawk` CLI is not installed and there is no API key.
- **Not committed:** nothing is committed or pushed.
