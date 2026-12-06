# Slice S6 report: original launch sound sourcing

- **Date:** 6 December 2026
- **Branch:** `feat/s6-launch-audio` (from `main` `1100373`)
- **Closes:** R-02 in part (see "Still open")

## Outcome

`docs/research/LAUNCH_AUDIO_SOURCING_REGISTER.csv` lists all 39 missile types with the recordings held, their verdicts, new openly licensed candidates, and archive clips that cannot be used as audio (YouTube embeds). After this slice:

| Status | Missiles |
|---|---|
| Round-specific natural recording | 4 |
| System-level natural recording only | 5 |
| Recording held but music or unverified | 4 |
| None located | 26 |

Counts by missile are unchanged: the two new natural clips are for S-400 and Patriot, which already had one; they add a third launch to choose from for each. **No openly licensed launch audio was found on Wikimedia Commons for any Indian system** (Akash, Akash-NG, MRSAM / Barak-8, VL-SRSAM, QRSAM, Trishul, SPYDER, SAMAR, Kusha): their footage in the archive is YouTube-embedded broadcaster or ministry video, whose soundtrack cannot be extracted under its terms.

## Candidates measured (streamed into the browser with the owner's approval, about 82 MB; nothing saved to disk)

| Clip (Commons) | Licence | Verdict | Adopted |
|---|---|---|---|
| 1537th AA Rocket Regiment's S-400 … Kavkaz 2020 (22-09-2020) | CC BY 4.0 (Russian MoD) | **natural** — ejection blips 9.1–9.3 s; motor lights at 10.06 s with a 16 dB rise from a -30 dBFS background; roar falling in pitch as it climbs | `rec_s400_kavkaz_2020` |
| Artemis Strike (563615) | Public domain (U.S. Army) | **natural** — Patriot launch seen 22.6–23.4 s; 24 dB rise from -37 dBFS at 24.4 s, about 1.2 s later (sound crossing the bay) | `rec_patriot_artemis_2017` |
| Airborne Troops air defence crews destroy an AFU drone | CC BY 4.0 | **unverified** — the Strela-10 firing at 42.75 s coincides with an edit; the level does not rise above the running soundtrack | no |
| 80th Motorized Rifle Brigade exercise with 2S1, 9K35 & MT-LBVMK | CC BY 4.0 | no identifiable 9K35 launch on screen; onsets are shells, small arms and smoke grenades | no |
| Artemis Strike (564348), (563787); Strong Europe Spotlight (564648) | Public domain | edited packages of the same exercise; not adopted (563615 is the b-roll) | no |
| 装備品紹介 PAC-3 | CC BY 3.0 | no launch onset in the audio | no |

Neither adopted source names the missile round, so both are system-level (offered for any round of that system), like the existing S-400 and Patriot clips.

## Method and calibration

The F9 method recorded in `launch_audio.json` was re-implemented in the browser: 10 ms loudness envelope (dBFS) and onsets against a 0.3 s baseline; beat strength from the autocorrelation of the onset envelope at 60–200 BPM; sustained tonal partials (20 dB above the local spectral median, 80 Hz–4 kHz, held 0.5 s). Calibrated against F9's measurements before use: QRSAM onset 3.46 s (F9: 3.48 s), VSHORADS onset 1.00 s over -37 dBFS (F9: 0.98 s, -37 dBFS). The beat-strength scale differs from F9's (the Akash music clip reads 0.21 here, 0.62 in F9, both at about 191–194 BPM), so verdicts use relative values; every adopted onset was also checked against video frames.

## Data changes

- `sources.jsonl` +2, `media.jsonl` +2 (approved, rights fields complete), `launch_audio.json` +2; regenerated rows in `docs/SOURCE_REGISTER.csv`, `docs/MEDIA_REGISTER.csv`, `docs/LAUNCH_AUDIO_REGISTER.csv`.
- No frozen release was changed. The latest frozen release (v1.5.0) now reports that its `sources`, `media` and `coverage` downloads differ from the current data; the integration test states exactly that.

## Verification

Seed validator passes (238 sources, 105 media, 13 recordings). Vitest 224/224 (new `tests/unit/s6-launch-audio.test.ts`; S-400 and Patriot recording lists and the release-change lists updated). Playwright 114 passed, 20 skipped by design, 0 failed. Lint and typecheck clean.

## Still open

- 26 missiles have no launch recording; every Indian system lacks openly licensed launch audio. Getting it needs either ministry or DRDO footage released under an open licence (for example GODL-India uploads to Commons) or permission from the publishers.
- A new data release (v1.6.0) should be frozen to cover the added sources and media.
