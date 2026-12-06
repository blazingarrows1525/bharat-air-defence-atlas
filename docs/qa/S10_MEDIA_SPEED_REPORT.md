# Slice S10 report: media archive speed

- **Date:** 7 December 2026
- **Branch:** `feat/s10-media-speed` (from `main` `1ab55e3`)
- **Closes:** R-09 (`/media` took 21 s to settle on desktop because many images loaded at once)
- **Target (B3 S10):** `/media` settles in 6 s or less on desktop.

## Outcome

**The target is already met**, so this slice measures it and adds a regression guard; no code change was needed. Earlier slices removed the cause:

- the archive shows a first set of clips and stills with "Show all" controls (NP-13 and F14);
- every archive image is `loading="lazy"`;
- every Commons image has a responsive `srcset` of the archive's standard widths (F9, `ArchiveImage`).

Measured on a local production build (`next start`), with no throttling:

| Measure | Desktop 1440 px | Phone (Pixel 5 emulation) |
|---|---|---|
| `load` event | 164 ms | 164 ms |
| Network idle after load | **1.0 to 1.2 s** (two runs: 1,237 and 1,047 ms; a third: 1,221 ms) | 998 ms |
| Network idle after scrolling the whole page | 2.9 s | 4.4 s |
| Requests (after full scroll) | 91 | 89 |
| Image bytes (after full scroll) | 585 KB | 1.37 MB (2x density) |
| Images rendered / loaded eagerly | 11 / 0 | 11 / 0 |
| Page height | 7,427 px | 16,144 px |

Raw output: `reports/media-speed-s10/`.

## Regression guard

`tests/e2e/s10-media-speed.spec.ts` runs on desktop and phone. It checks three things:

- `/media` reaches network idle within 6 s;
- no archive image loads eagerly;
- every Commons image offers a `srcset`, with at most 16 images rendered before "Show all".

## Not measured here

- **Field data:** these are lab numbers on a fast local connection.
- **Phone length:** `/media` is 16,144 px tall on a phone. This slice's target was speed, not length.
