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

## Where this is used

- `data/seed/launch_audio.json` records each verdict, validated by `scripts/validate_seed_and_export.mjs`.
- The launch simulator offers Off, Model sound (synthesised for every missile) and Original recording (natural-sound clips only, lined up with the simulated launch). Built in Slice F8.

## Slice F9 additions (measured 1 December 2026)

Found by searching Commons file titles and video categories for each atlas system (API requests paced to stay under the rate limit). Same method as above; the audio of every clip was mixed across channels, because one clip carries sound on one channel only.

| Media ID | Commons file | Licence | Audio | Evidence | Launch sound at (s) |
| --- | --- | --- | --- | --- | --- |
| med_patriot_crete_2017 | Patriot Live Fire (563866).webm | Public domain (U.S. Army) | Natural | Third shot: flame first visible at 11.28 s; +14 dB step at 11.22–11.24 s, within one frame; middle shot silent; beat strength 0.22; no tonal partials | 11.24 |
| med_patriot_gopro_2017 | Patriot Live Fire Go Pro (582982).webm | Public domain (U.S. Army) | Natural | Camera beside the launcher: +14 dB step at 4.6 s, ignition flash at 4.8 s; beat strength 0.07 | 4.6 |
| med_s400_ashuluk_2020 | S-400 firing at the Ashuluk Training Ground (2020-09-15).webm | CC BY 4.0 (Russian MoD) | Natural | Canister close-up: +17 dB at 37.7 s with the cold-launch ejection seen at 37.8 s, and +17 dB at 38.7 s with motor ignition seen at 38.6 s; beat strength 0.05 | 37.7 |
| med_igla_northern_fleet_2017 | Игла - Расчеты ПЗРК Северного флота … .ogv (480p WebM) | CC BY 4.0 (Russian MoD) | Natural | Sound on one channel. Ejection flash 29.2 s, +17 dB report 29.3 s; near-silent coast; flight motor ignites at 29.7 s in picture and sound; beat strength 0.14 | 29.3 |
| med_kub_balt_2017 | Bojové střelby - BALT 2017.ogv (480p WebM) | CC BY 3.0 (Czech MoD) | Unverified | News report with interviews and voice-over; the step at 134.8 s comes after the missile has left the frame | — |

Measured and not added:

- *1537th Anti-Aircraft Rocket Regiment's S-400 at the Ashuluk TG during Kavkaz 2020 exercise (22-09-2020).webm* (CC BY 4.0): an onset at 40.02 s near a cold launch at 40 s, not checked frame by frame; it would be a third S-400 clip.
- *80th Motorized Rifle Brigade's battalion exercise with 2S1, 9K35 & MT-LBVMK (30-03-2020).webm* (CC BY 4.0): no Strela-10 launch is shown.
- *Зенитчики ВВО отразили массированный ракетно-авиационный удар … в Бурятии.ogv* (CC BY 4.0): mixes several systems, including Tor, which the atlas does not cover; attribution of each launch is unclear.
- *B-Roll Patriot Site Validation at Mount Eitam and Large Makhteh (DOD 105395629).webm* (public domain): march order and validation training, no launch.

Excluded on sight: *Airborne Troops air defence combat crews destroy an AFU drone.webm* and *15th artillery reconnaissance brigade destroyed s-400.webm* (combat footage).

Still not found on Commons: openly licensed launch video with sound for S-125/Pechora, Osa, Tunguska, S-75, Barak-8, SPYDER, Aster 30 and HQ-9.

## Slice F10 search (1 December 2026)

Commons title searches (`intitle:<name> filetype:video`) and video categories returned no openly licensed launch video for S-125, Osa, Tunguska, Pantsir, S-75, Barak-8 or MRSAM, Sea Cat, Kub or Strela-10, beyond the clips measured in F9. The API returned zero hits rather than failing, for example for `intitle:Tunguska filetype:video` and `intitle:S-125 filetype:video`.

