# P7: landing page, system pages and catalogue

Branch `feat/p7-landing-and-dossiers`, from `main` at `7ab80c5` (P6). No dataset change: release v1.10.0 stays current.

## What the audit found
- The home page listed the systems in three overlapping sections, and five of its six launches were hidden behind arrow buttons over an empty sky.
- A system page opened with evidence percentages and said nothing about the missile itself.
- The catalogue was 41 rows, each nearly a screen tall, with the same badges repeated.

## What changed
| Page | Change |
|---|---|
| Home | Six named launch buttons; each draws its missile to scale beside a 1.8 m person, and 3D loads only on play. One index of India's 23 systems, grouped by how India came by them, replaces two card sections. A stronger scrim keeps the opening copy readable before the 3D sky loads. |
| System pages | Six key figures, each linked to its source or marked "Not published". A scale drawing of the measured missiles; missiles with no published length are named, not drawn. Plainer section names. Previous and next system links. |
| Catalogue | A compact register: photograph with credit, summary, and cited figures that all come from one named missile. India first, comparators in their own group. |

## Fixed on the way
- **Trishul** was filed under systems bought from other countries because its status is "cancelled". Country of origin now decides, with a test.
- The home index briefly showed each system's earliest event year. That reads as an acquisition date, which the data does not support, so it was dropped before release.
- The catalogue's search-result description claimed 25 dossiers; there are 41. It no longer states a count.
- Labels in the scale drawing shrank to about 7 px on phones. They are now page text.

## Home page without a graphics card
The automated checks on `main` failed on P6's pull request and again after it merged: opening the header menus on the home page took over 30 s on the GitHub runner. That runner has no graphics card, so the opening 3D scene was drawn on the processor, at full quality, every frame. Reproduced locally by forcing Chrome to do the same (16 threads):

| | Before | After |
|---|---|---|
| Frames per second, page at rest | 2 | not limited by the page |
| Open and close all four header menus | 6.3 s | 0.3 s |

When 3D would be drawn on the processor, the opening scene and the turntable exhibit now show their still versions, which already existed for browsers with no 3D at all. Machines with a graphics card are unchanged. The simulator keeps its own light mode, since a reader opens it on purpose. One shared check (`components/webgl-support.ts`) replaces three copies.

## Page loads
Local production build, cold cache, Chrome, median of three. Network time is not included. Layout shift is before scrolling; the browser test, which scrolls the whole page, reads at most 0.002.

| Page | Main content, desktop | Main content, phone size | Layout shift | JavaScript |
|---|---|---|---|---|
| Home | 0.92 s | 0.55 s | 0 | 561 KB |
| Akash | 0.66 s | 0.48 s | 0 | 243 KB |
| Catalogue | 0.19 s | 0.26 s | 0 | 143 KB |

The phone figures use a phone-sized window on a desktop processor, so a real phone will be slower. The Akash page is 11,939 px tall on a 375 px phone, just under the 12,000 px limit: the next addition to that page needs something folded away.

## Checks
| Check | Result |
|---|---|
| Seed validator | passes; 41 systems, unchanged |
| `tsc`, `eslint`, production build | clean |
| `vitest` | 408 of 408 on a quiet machine. In the last full run, with the processor near 90%, the PDF quarantine test (untouched here; it starts Python) ran past its 5 s limit; it passes when given 30 s. |
| Playwright, desktop and phone | 199 passed, 35 skipped by design, 0 failed. After the final title and markup edits the affected files ran again: 61 passed, and the home load-time check failed once (2.72 s against a 2.5 s limit) while other programs held the processor near 90%. Run alone it passed five times out of five (1.3 to 2.0 s), and it had read 0.64 s earlier the same day. |
| HawkScan (dynamic security scan) | not run: no StackHawk API key on this machine. No routes, API or input handling were added. |

After the graphics-card fix: landing, navigation and simulator files passed again (41 passed, 9 skipped), and the landing and navigation files passed with the graphics card disabled (15 of 15).

## Not in this release
- **Operations room and radar lab:** drafted, then set aside at the owner's decision. Not on this branch.
- **Simulator:** behaviour unchanged; it now shares the graphics check above. Per-system opening settings were left alone.
