# P2-20 report: short flights stay on the missile

- **Date:** 10 December 2026
- **Branch:** `feat/p2-20-short-flight-camera`
- **Audit row:** P2-14

## What was wrong

After a VSHORADS launch at the coastal default, from about T+5 s the frame was mostly open sea, with the missile a speck. The lens readout stayed at 35 mm. A new shot log in the audit hook (`__simAudit.shots`) showed the cause had two parts:

- **The chase camera lagged.** The director was in chase mode from 4.8 to 11.8 s. The chase camera eased towards its place in world space, so a Mach-2 round pulled it about 100 m behind its 4 m mark. A 1.6 m missile shrank to a few pixels. Larger, slower missiles hid this.
- **The wide trail shot showed nothing.** From 11.8 s the wide trail shot framed the whole trail from a fixed observer 3 km off, facing the sea. A MANPADS trail is under a pixel wide at that range, so the frame held no visible smoke.

## What changed

- **Chase easing:** the chase and onboard cameras ease in the missile's own frame. The camera glides in over about a second when the shot starts, then holds its framing at any speed.
- **Short flights:** flights shorter than 30 s (`SHORT_FLIGHT_S`) stay on the chase until the closing side view, and skip the tracking and wide trail shots. In the catalogue that covers the MANPADS rounds, Seacat, Trishul, 9M311, 9M37 and R-73 SAMAR.
- **Shot log:** the audit hook records each change of director shot with its time. The new test reads it.

## Result

Evidence: `reports/p2-20/vshorads-before-left-after-right.jpg`. At T+8.5, T+12.4 and T+16.4 s, VSHORADS now fills the chase shot, where before it was a speck over the sea.

| System | Shots after the change |
|---|---|
| VSHORADS | launcher, chase (4.8 s), side (18.2 s) |
| Akash | launcher, chase, tracking, wide trail, side (unchanged) |

`akash-trishul-chase-after.jpg` shows Akash and Trishul in the chase, held close with their plumes.

## Checks

| Check | Result |
|---|---|
| New browser test | `p2-20-short-flight-camera.spec.ts`, 4 of 4 passed (desktop and phone): VSHORADS runs launcher, chase, side; Akash keeps the wide trail shot. |
| Unit tests | 355 of 356 in the full run. The one failure was again the Python PDF quarantine fixture (`slice5-fixtures`), which this change does not touch; it passed 5 of 5 when rerun alone. It failed the same way in the P2-16 run. It runs under the default test timeout and starts Python, so it likely times out under full-suite load; flagged as a follow-up, not changed here. |
| Browser suite | 197 of 197 passed |
