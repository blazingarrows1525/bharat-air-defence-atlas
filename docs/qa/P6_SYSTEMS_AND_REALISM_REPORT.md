# P6: eight more systems and launch realism

Branch `feat/p6-more-systems-realism`, from `main` at `b33d2d2` (P5).

## Systems (data release v1.10.0, `rel_2026_12_v18_p6`)
| System | Round | Placed beside | Source (pinned revision) |
|---|---|---|---|
| Tor-M1 | 9M330 (2.9 m, 235 mm, 167 kg) | QRSAM | Wikipedia 1391281500 |
| Pantsir-S1 | 57E6 (3.16 m; diameter uncited in source, left out) | 2K22 Tunguska | Wikipedia 1391639895 |
| Crotale | R440 (2.89 m, 150 mm, 80 kg, Mach 2.3) | Pakistan Air Force operator | Wikipedia 1389429134 |
| HQ-7 / FM-90 | HQ-7 (3 m, 156 mm, 84.5 kg) | Crotale lineage | Wikipedia 1387637036 |
| Spada 2000 / Aspide 2000 | Aspide 2000 (3.7 m, 234 mm, 240 kg) | Pakistan's 2007 order (750 rounds, 10 batteries) | Wikipedia 1390161207 |
| CAMM / Sky Sabre | CAMM (3.2 m, 166 mm, 99 kg, cold soft vertical launch) | VL-SRSAM | Wikipedia 1391114672 |
| Arrow 2 | Arrow 2 (6.8 m, 1,300 kg, two stages) | PDV, AAD, AD-1 | Wikipedia 1389285564 |
| David's Sling | Stunner (about 4.95 m; source marks estimates) | PDV, AAD, AD-1 | Wikipedia 1392508832 |

Twenty rights-cleared Commons photographs, each viewed before captioning. Tor, Pantsir, HQ-7, CAMM and Arrow meet three; Spada and David's Sling have two, Crotale one (reasons in the photo register). Photos of later variants (Tor-M2E, Pantsir-S2, Crotale NG, CAMM-ER, naval HHQ-7 and Albatros) say so in their caveats.

## Simulator realism
- **Heat shimmer:** a final lens pass bends the image along the exhaust behind a burning motor: strongest at the nozzle, fading six body lengths downstream, scaled by live thrust and apparent size. Off with reduced motion, on the onboard camera and on software renderers.
- **Vignette and sensor grain** in the same pass.
- **Fixed:** P4's `SceneGrade` composer ran on top of the simulator's existing composer (bloom, depth of field, motion blur), rendering the scene twice on the effects tiers. It is removed from the simulator; the story scene keeps it (it has no other composer).

- **Fixed (images):** Commons thumbnail URLs from P5 and P6 carried a tracking query string (`?utm_source=...`); on small originals it stopped the responsive `srcset` being built (caught by the S10 media-speed test). All forty are stripped back to clean Commons paths.

## Checks
| Check | Result |
|---|---|
| Seed validator | 41 systems, 57 rounds, 308 sources, 130 claims, 155 media |
| `tsc`, `eslint` | clean |
| `vitest` | 409 / 409 |
| Playwright (full) | see the pull request |
