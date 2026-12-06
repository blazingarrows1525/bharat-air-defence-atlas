# Slice S9 report: phone dossier length

- **Date:** 7 December 2026
- **Branch:** `feat/s9-phone-dossier-length` (from `main` `0415a12`)
- **Closes:** R-08 (simulator section 3,400 to 3,700 px on phones) and the S9 target: every dossier is at most 12,000 px tall at 375 px.

## Outcome

Range at 375 px: **16,046 to 22,130 px before, 8,766 to 11,780 px after** (all 25 dossiers under 12,000). Desktop is unchanged.

| What changed on phones (below 1024 px) | Before | After |
|---|---|---|
| Exhibit (2D profile and 3D exterior) | about 1,750 to 1,980 px | a 174 px card with "Open the exhibit" |
| Missile types | about 1,650 to 1,920 px | a card with "Open the missile types" |
| Launch simulator | 3,400 to 4,000 px | a card with "Open the launch simulator" |
| Subsystems and industry | 600 to 1,170 px | a card with "Open subsystems and industry" |
| Report-an-error form | 635 px | a card with "Open the correction form" |
| Claim ledger | first 8 claims | first 4 claims; the same "Show all" button opens the rest |
| Archival photographs | first 3 | first 2; the same "Show all" button opens the rest |

**Nothing is removed from the page.** The sections stay in the HTML and are hidden by CSS below the `lg` breakpoint, the same pattern as NP-13, so server and client render the same markup.

Two things open a fold automatically:

- a link into a folded section, such as the chapter navigation or `#launch-simulation`;
- the "Fly" action on the missile types, which opens the simulator before scrolling to it.

Folding a section stops any clip or launch sound playing inside it.

H3 (folding the simulator on phones saves at least 3,000 px) holds: the simulator alone accounted for 3,226 to 3,826 px. Simulator use on desktop is unaffected because nothing is folded there.

## Heights at 375 px (scroll height, local production build)

| Dossier | Before | After |
|---|---|---|
| `/systems/2k12-kub-kvadrat` | 17815 | 10012 |
| `/systems/2k22-tunguska` | 16564 | 8766 |
| `/systems/osa-m` | 19020 | 10551 |
| `/systems/9k33-osa` | 19659 | 10435 |
| `/systems/9k35-strela-10` | 17285 | 9826 |
| `/systems/akash` | 22130 | 11780 |
| `/systems/barak-1` | 16835 | 8907 |
| `/systems/barak-8` | 19962 | 11120 |
| `/systems/hq-9` | 16613 | 8944 |
| `/systems/m1-volna` | 18448 | 9937 |
| `/systems/mim-104-patriot` | 18474 | 10841 |
| `/systems/project-kusha` | 16046 | 8882 |
| `/systems/qrsam` | 18820 | 10763 |
| `/systems/s125-pechora` | 19621 | 10359 |
| `/systems/s400-triumf` | 18689 | 10221 |
| `/systems/s75-dvina` | 19448 | 10075 |
| `/systems/samar` | 17551 | 9485 |
| `/systems/sampt-aster-30` | 18731 | 10437 |
| `/systems/spyder` | 16765 | 9132 |
| `/systems/sea-cat` | 18636 | 9934 |
| `/systems/strela-igla-manpads` | 19493 | 10237 |
| `/systems/trishul` | 16739 | 9007 |
| `/systems/vlsrsam` | 18971 | 10508 |
| `/systems/vl-shtil` | 17226 | 9577 |
| `/systems/vshorads` | 18193 | 10258 |

Raw measurements with per-section heights: `reports/dossier-length-s9/phone-375-before.txt` and `phone-375-after.txt`.

## Verification

- **New test:** `tests/e2e/s9-phone-dossier-length.spec.ts`, run on desktop and phone. It checks five things:
  - every dossier is at most 12,000 px at 375 px;
  - the simulator opens and folds away;
  - a hash link opens its fold;
  - "Fly" opens the simulator;
  - phones show four claims and two photographs first, and "Show all" reveals the rest.
- **Desktop:** the simulator, all claims (first 8) and all photographs (first 3) show as before, with no fold buttons.

## Still illustrative

Nothing new: this slice only changes what is shown first on phones.
