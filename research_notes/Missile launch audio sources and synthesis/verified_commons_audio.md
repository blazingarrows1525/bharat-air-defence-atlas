# Verified audio of the atlas's Commons launch videos

Working notes for the sound slice (Slice F8), measured 1 December 2026 in Chrome.

Method: each file was decoded with the Web Audio API (`decodeAudioData`) and analysed for:

- the level envelope (10–40 ms resolution around launches);
- onset alignment with the picture, using contact sheets of video frames;
- rhythmic beat strength (autocorrelation of the onset envelope, 60–200 BPM);
- sustained tonal partials (more than 20 dB above the local spectral median, 80 Hz–4 kHz).

| Media ID | File | Audio | Evidence | Launch sound at (s) |
| --- | --- | --- | --- | --- |
| med_vshorads_2022_clip | VSHORADS.webm (480p derivative) | Natural | Floor −37 dB; onset +24 dB at 0.98 s; broadband roar decays from 1.1 to 3.5 s as the missile departs; beat strength 0.18; no sustained tonal partials | 0.98 |
| med_qrsam_test_clip | QRSAM_test.webm (480p derivative) | Natural, with wind noise | Ignition flash visible at about 3.2 s; onset +12 dB at 3.48 s, about 0.28 s later, consistent with sound travelling about 95 m; beat strength 0.03; no tonal partials | 3.48 |
| med_s400_ashuluk_2013 | 2nd Air Defense Division's S-400 SAMs firing at the Ashuluk Training Ground (13-04-2013).webm (480p) | Natural, multi-shot edit | Level steps at picture cuts; onset at 16.3 s with the cold-launch ejection seen at 16–17 s; second onset at 21.3 s on the motor-firing shot; beat strength 0.08 | 16.3 |
| med_shtil_9m317m_admiral_essen | 9M317M_surface-to-air-missiles.webm (480p) | Natural | Interior shots 0–24 s at −23 dB; onsets at 26.2 s and 27.4 s match vertical launches seen at 26.3 s and 27.5 s; beat strength 0.09 | 26.2 |
| med_akash_sam_clip | Akash_SAM.webm (480p) | Music | Beat strength 0.62 at about 191 BPM throughout (a rhythmic track); the launch is already under way at 0 s | — |
| med_iadws_maiden_2025 | DRDO IADWS maiden flight test, Odisha, August 2025 (original webm; no 480p derivative exists) | Unverified | Split-screen composite; steady level with no onset matching the launches seen in panels at 15–23 s; beat strength 0.11 | — |

These are signal measurements, not listening tests. Confirm each verdict against the file's Commons description before the site labels a clip "natural sound".

## Planned use (not yet built)

- `data/seed/launch_audio.json`: a validated catalogue linking these media to missile types, with an audio kind and the launch time.
- Simulator sound modes: Off (default), Model sound (synthesised for every missile: thrust-driven roar, sound travel time, air absorption, Doppler, transients), and Recording (where a natural-sound clip exists; synced to the simulated launch).
