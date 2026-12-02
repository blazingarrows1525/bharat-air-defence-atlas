# Build missile exhibits from photos, not downloads

Every one of the Bharat Air Defence Atlas's 39 catalogue rounds can be given a sourced, museum-defensible exterior, but the shape has to be read from openly licensed photographs. Published data rarely goes beyond length, body diameter, one span figure and mass, and no openly licensed 3D model or museum scan exists that the atlas could reuse as it stands. **Length and diameter trace to a manufacturer, an Indian integrator or a Russian technical source for about 30 of the 39 entries**: DDP and BDL for Akash, QRSAM, VL-SRSAM and MRSAM, Eurosam for Aster, a Soviet technical description for the 3M9, and a Tomsk Polytechnic training manual for Igla. **Akash-NG, Kusha, 40N6, PAC-3 MSE and HQ-9/HQ-9B have no usable body dimensions, and Trishul rests on a single 2005 news figure.** No source publishes chord lengths or surface stations for any of them, so every surface position below is read from a named Commons photograph and is good to roughly ±5 percentage points of length. Two conventions hold almost everywhere. First, surface sets share the same roll planes; the exceptions are Sea Cat, whose tail fins are offset 45°, and the Igla family, which pairs its canards with perpendicular destabilisers. Second, newer rounds fold their surfaces to fit sealed canisters. **Openly licensed photographs exist for every entry except Trishul, SAMAR, 40N6 and Aster 15.** The bare HQ-9, HQ-9B, 9M311 and 9M317ME rounds appear only inside canisters, tubes or deck cells. On reuse, the picture is bleak:

- The Smithsonian's open-access API returns no missile in 3D.
- Wikimedia Commons accepts only untextured STL and holds no SAM ([Smithsonian Open Access API](https://api.si.edu/openaccess/api/v1.0/search); [MediaWiki Extension:3D](https://www.mediawiki.org/wiki/Extension:3D)).
- The one photogrammetry scan of real hardware, an S-125 launcher, carries a paid Standard licence.
- Sketchfab's roughly 35 CC BY candidates are unreferenced game assets. They cover 15 of 25 missile families, mostly as launchers, and nothing for Trishul, QRSAM, VL-SRSAM or VSHORADS.

The atlas should build procedurally from the sourced table below, store an evidence grade with every dimension, and use the best CC BY models only as launcher context after a visual check.

## Seven kinds of part build every catalogue exterior

The catalogue spans seven decades and five countries, yet its exteriors reduce to seven kinds of part:

- **Body:** one cylinder, or two of different diameter joined by a conical flare or a necked adaptor.
- **Nose:** an ogive or conical radome, a hemispherical infrared dome, a blunt ellipsoid, or a dome carrying a needle spike or a tripod-mounted cone.
- **Sustainer surfaces:** up to three cruciform sets — nose canards, mid-body wings or long-chord strakes, and tail fins.
- **Booster surfaces:** a fourth set, on any booster.
- **Intake ducts:** only on the two integral rocket-ramjets, Akash and the 3M9.
- **External raceways:** on at least seven types.
- **Nozzle:** single on every type except Aster's booster, which has two steerable nozzles. Some nozzles carry visible jet or thrust-vector vanes.

The V-750 is the most elaborate case, with nose fins, mid-body wings and tail controls on a 500 mm sustainer, plus four large fins on a 654 mm booster ([APA S-75](https://www.ausairpower.net/APA-S-75-Volkhov.html)). The PAC-2 is the simplest. It is a constant-diameter body with four delta fins at the base and nothing forward ([Army Technology](https://www.army-technology.com/projects/patriot/); [WSMR display round](https://commons.wikimedia.org/wiki/File:MIM-104_Patriot_WSMR.jpg)).

**Roll indexing is the most consequential default.** Every type photographed clearly enough to judge keeps all its surface sets in the same four planes. That includes the V-750, S-125/Volna and 3M9 museum rounds, the Aster 30 model, the Barak-8 and Barak-1 display rounds, the Python-5 and the PAC-3 dummy. It also includes the PIB launch photographs of Akash-NG, QRSAM and VL-SRSAM, and a rear view of Akash on its launcher. Missilery.info states outright that the 9M37's canards and wings lie in one plane ([missilery.info 9M37M](https://en.missilery.info/node/13237)). Three types depart from this:

- **Sea Cat:** the small tail fins lie in planes offset 45° from the wings ([missilery.info Sea Cat](https://en.missilery.info/node/13004)). The [IWM Duxford round](https://commons.wikimedia.org/wiki/File:Seacat_Seawolf_IWM_Duxford.JPG) shows the same offset.
- **Igla family:** one pair of steel canards, then a smaller pair of destabilisers and two gas-jet nozzles in the plane at 90° to them ([TPU manual](https://portal.tpu.ru/files/departments/publish/VK_AkylovBaydakovVasiliev.pdf)).
- **9M33:** the tail unit spins freely in flight, so its indexing is arbitrary. Displays show it in line with the canards ([missilery.info Osa-AKM](https://en.missilery.info/node/12930)).

Whether a set reads as "+" or "X" depends only on the reference axis. Akash and the 3M9 ride their rails in X, while the PAC-3's fins read "+" against its raceway.

**Folding is the second recurring trait, and it means each exhibit needs two poses**, stowed and in flight:

- **S-125 booster:** the stabilisers are folded or rotated on the rail and swing out after launch ([APA S-125](https://ausairpower.net/APA-S-125-Neva.html)).
- **3M9:** the tail folds for container transport ([missilery.info Kub](https://en.missilery.info/missile/kub)).
- **9M33M2 and 9M33M3:** these gained folding tail wings for their boxes ([weaponsystems.net](https://weaponsystems.net/system/1065-9M33%20Osa)).
- **9M317ME:** folding tail rudders ([missilery.info](https://en.missilery.info/node/13129)).
- **9M311:** the booster has four folding fins ([Wikipedia, 2K22 Tunguska](https://en.wikipedia.org/wiki/2K22_Tunguska)).
- **Igla:** the canards and wings spring open as the missile leaves the tube ([TPU manual](https://portal.tpu.ru/files/departments/publish/VK_AkylovBaydakovVasiliev.pdf)).

The 48N6 is a likely but unconfirmed case. Its 1,134 mm tail span is more than twice its 519 mm body, and red stowed surfaces show inside the MAKS display canister ([APA](https://www.ausairpower.net/APA-Grumble-Gargoyle.html); [48N6E3 display](https://commons.wikimedia.org/wiki/File:S-400_missile_48N6E3.jpg)).

The evidence thins in a predictable order. Launch mass is almost always published, and length and diameter usually are. One span figure is published sometimes, often without saying which surface set it measures; Barak-8's 0.94 m and the 5V27's 2,200 mm are examples. Chords, sweep angles and stations are essentially never published. The table therefore gives the published envelope, and the sections after it give stations as fractions of length from the nose tip, read from named photographs. The atlas's `airframes.json` measures stations from the tail, so subtract each value from 1.

The sources range from DDP product pages to uncited Wikipedia infoboxes and game-community forums. The atlas should therefore carry a grade with every number — official or integrator, reputable secondary, aggregator or uncited, photo read — so captions can tell a BDL figure from an estimate.

| Catalogue entry | Stages and motor | Length | Body diameter | Span | Launch mass | Dimension source | Best openly licensed exterior photo |
|---|---|---|---|---|---|---|---|
| Akash Mk-1 | 1 body, integral rocket-ramjet | 5.87 m (alt. 5.78) | 350 mm | 1,105 mm (unverified excerpt) | 710–720 kg | [DDP](https://www.ddpmod.gov.in/en/resources/products/akash-weapon-system) | [NMM Bengaluru exhibit](https://commons.wikimedia.org/wiki/File:AKASH_Surface_to_Air_Missile_at_National_Military_Memorial,_Bengaluru,_Karnataka,_India_(Ank_Kumar,_Infosys_Limited)_01.jpg), CC BY-SA 4.0 |
| Akash Prime | As Mk-1; no separate figures | — | — | — | — | — | [Akash-Prime test](https://commons.wikimedia.org/wiki/File:Akash-Prime_SAM.jpg), GODL-India |
| Akash-NG | 1, dual-pulse solid | Not published | Not published (slender) | Not published | 350 kg (press) | [Wikipedia](https://en.wikipedia.org/wiki/Akash-NG) | [Maiden launch 2021](https://commons.wikimedia.org/wiki/File:Akash-NG_missile_test_on_25_January_2021.jpg), GODL-India |
| QRSAM | 1, solid | 4.364 m | 225 mm | Not published | 270 kg | [BDL](https://www.bdl-india.in/qrsam) | [Test, 23 Dec 2019](https://commons.wikimedia.org/wiki/File:QRSAM_tested_on_23_December_2019_(2).jpg), GODL-India |
| VL-SRSAM | 1, solid, jet vanes | 3.931 m (Janes ~3.8) | 178 mm | 508 mm (uncited) | 170 kg | [BDL](https://bdl-india.in/VLSRSAM) | [VLS test](https://commons.wikimedia.org/wiki/File:VL-SRSAM_tested_from_vertical_launch_system.jpg), GODL-India |
| VSHORADS | 1, dual-thrust plus RCS | ~2.0 m | 90 mm | 320 mm (uncited) | 20.5–21 kg | [Janes](https://www.janes.com/defence-intelligence-insights/defence-news/weapons/aero-india-2023-drdo-completes-development-of-vshorads) | [Test firing 2025](https://commons.wikimedia.org/wiki/File:VSHORADS_Test_firing.jpg), GODL-India |
| Trishul | 1, dual-thrust | ~3.0 m | ~200 mm | Not published | 130 kg | [Wikipedia](https://en.wikipedia.org/wiki/Trishul_(missile)) | None found |
| Kusha (first round) | Apparently 2 sections | Not published | Not published | Not published | Not published | [ThePrint](https://theprint.in/defence/project-kusha-indias-desi-s-400-takes-to-the-skies-maiden-test-flight-successful/2994844/) | [Kusha M1](https://commons.wikimedia.org/wiki/File:Kusha_M1.jpg), GODL-India |
| R-73E (SAMAR-1) | 1 | 2.93 m | 165 mm (alt. 170) | 510 mm | 105 kg | [Wikipedia](https://en.wikipedia.org/wiki/R-73_(missile)) | None for SAMAR |
| R-27 (SAMAR-2) | 1 | 4.08 m (R); ~4.5 m (ET) | 230 mm (R); 260 mm (ET) | 772 mm; ~800 mm | 253 kg; 343–348 kg | [Wikipedia](https://en.wikipedia.org/wiki/R-27_(air-to-air_missile)) | None for SAMAR |
| Barak-8 (MRSAM/LR-SAM) | 1, dual-pulse, TVC | 4.5 m | 225 mm | 940 mm | 275 kg | [BDL](https://bdl-india.in/MRSAM1) | [IAI stand, Paris 2015](https://commons.wikimedia.org/wiki/File:Israel_Aerospace_Industries_missiles.jpg), CC BY-SA 4.0 |
| Barak-1 | 1 | 2.1 m (alt. 2.175) | 170 mm (alt. 180) | 685 mm | 98 kg | [Seaforces](https://www.seaforces.org/wpnsys/SURFACE/Barak-1-SAM.htm) | [Display round](https://commons.wikimedia.org/wiki/File:Barak_SAM.jpg), CC BY-SA 4.0 |
| Python-5 (SPYDER) | 1; MR rounds add booster | 3.1 m | 160 mm | 640 mm | 105 kg | [Wikipedia](https://en.wikipedia.org/wiki/Python_(missile)) | [Inert round](https://commons.wikimedia.org/wiki/File:Python5-missile001.jpg), CC BY-SA 3.0 |
| Derby (SPYDER) | 1; MR rounds add booster | 3.62 m | 160 mm (alt. 156) | 640 mm | 118 kg (alt. 121) | [Wikipedia](https://en.wikipedia.org/wiki/Derby_(missile)) | [I-Derby mock-ups](https://commons.wikimedia.org/wiki/File:Rafael_I-Derby_Missiles.jpg), CC BY-SA 4.0 |
| V-750 (SA-2) | 2: solid booster, liquid sustainer | 10.73–11.2 m | 654 / 500 mm | 2,566 / 1,691 mm | 2,163–2,450 kg | [APA](https://www.ausairpower.net/APA-S-75-Volkhov.html) | [V-750 on SM-63](https://commons.wikimedia.org/wiki/File:SM-63.jpg), public domain |
| V-601P / 5V27 | 2, all solid | 5.948 m (alt. 6.09) | 552 / 379 mm | 2,200 mm (set unstated) | 980 kg (alt. 953) | [missilery.info](https://en.missilery.info/node/12818) | [5P73, Perm](https://commons.wikimedia.org/wiki/File:Forward_view_of_S-125_launcher_5P73_in_Perm.jpg), CC BY-SA 3.0 |
| V-600 (4K90) | 2, all solid | 5.885 m | Not given separately | Not published | 923 kg | [missilery.info Volna](https://en.missilery.info/missile/m1) | [Vladivostok 4K90](https://commons.wikimedia.org/wiki/File:Ракета_4К90_%28ЗРК_«Волна»%29_в_музее_«Владивостокская_крепость»,_2006-09-20,_DSC05705crop.jpg), CC BY-SA 4.0 |
| V-601 (4K91) | 2, all solid | 5.948 m | 552 / 379 mm | Not published | 980 kg | [missilery.info Volna](https://en.missilery.info/missile/m1) | [Sevastopol](https://commons.wikimedia.org/wiki/File:M-1_Volna_Sevastopol_1.JPG), CC BY-SA 3.0 |
| 3M9 (Kvadrat) | 1, integral rocket-ramjet | 5.85 m | 330 mm (561 over intakes) | Wing 932 / tail 1,214 mm | 605 kg | [missilery.info Kub](https://en.missilery.info/missile/kub) | [2P25, St Petersburg](https://commons.wikimedia.org/wiki/File:2P25_TEL_with_3_3M9_missiles_of_the_surface-to-air_missile_complex_2K12_«Kub»_in_Military-historical_Museum_of_Artillery,_Engineer_and_Signal_Corps_in_Saint-Petersburg,_Russia.jpg), public domain |
| 48N6 series | 1, solid, TVC vanes | 7.5 m | 519 mm (alt. 500) | Tail 1,134 mm | 1,800–1,900 kg | [APA](https://www.ausairpower.net/APA-Grumble-Gargoyle.html) | [48N6E3, MAKS 2011](https://commons.wikimedia.org/wiki/File:S-400_missile_48N6E3.jpg), CC BY-SA 4.0 |
| 40N6 | 2 (per RT) | Not published (canister 7.825 m) | Not published (canister 1.0 m) | Not published | 1,893 kg | [Altair](https://www.altair.com.pl/wiadomosci/pdf/33239) | None found |
| Shtil-1 round (9M317E) | 1, solid | 5.55 m | 400 mm | 860 mm (control fins) | 715 kg | [missilery.info](https://en.missilery.info/node/13129) | [Land 9M317](https://commons.wikimedia.org/wiki/File:9M317_surface-to-air_missile_of_Buk-M2E.jpg), CC BY-SA 2.0 |
| VL-Shtil round (9M317ME/M) | 1, solid, gas rudders | 5.083 m (alt. 5.18) | 360 mm | 820 mm | 581 kg | [missilery.info](https://en.missilery.info/node/13129) | [In ship cells (video)](https://commons.wikimedia.org/wiki/File:9M317M_surface-to-air-missiles.webm), CC BY 4.0 |
| 9M33 / 9M33M (Osa-M) | 1, dual-mode solid | 3.158 m | 206 mm | 650 mm | 128 kg | [missilery.info Osa-M](https://en.missilery.info/node/12931) | [Launcher hatch only](https://commons.wikimedia.org/wiki/File:SA-N-4.jpg), public domain |
| 9M33M2 (Osa-AK) | 1, dual-mode solid | 3.158 m | 206 mm | 650 mm | 128 kg | [weaponsystems.net](https://weaponsystems.net/system/1065-9M33%20Osa) | [9M33M3U, Ostrava](https://commons.wikimedia.org/wiki/File:9M33M3U_Ostrava_2019.jpg), CC BY-SA 4.0 |
| 9M33M3 (Osa-AKM) | 1, dual-mode solid | 3.158 m | 206 mm | 650 mm | 126.3 kg | [missilery.info](https://en.missilery.info/node/12930) | [MAKS 2005 round](https://commons.wikimedia.org/wiki/File:Osa-AKM_9M33M3.jpg), public domain |
| 9M311 | 2, two-calibre booster plus unpowered dart | ~2.56 m | 152 / 76 mm | Booster 500 mm | 42–43.2 kg | [missilery.info](https://en.missilery.info/node/13363) | [Turret tubes only](https://commons.wikimedia.org/wiki/File:9K22_Tunguska_gun_and_missiles.JPG), CC BY-SA 3.0 |
| 9M37 family | 1 (dual-mode) | 2.19 m (9M37M); 2.223 m (9M333) | 120 mm | 360 mm | 39.2–41 kg | [missilery.info](https://en.missilery.info/node/13237) | [9M37 over container](https://commons.wikimedia.org/wiki/File:9M37_surface-to-air_missile_of_Strela-10_system.jpg), CC BY-SA 4.0 |
| 9M39 (Igla) | Eject motor plus flight motor | 1.639 m (alt. 1.574) | 72.2 mm | Not published | 10.6 kg | [TPU manual](https://portal.tpu.ru/files/departments/publish/VK_AkylovBaydakovVasiliev.pdf) | [SA-16/SA-18 sheet](https://commons.wikimedia.org/wiki/File:SA-16_and_SA-18_missiles_and_launchers.jpg), public domain |
| 9M313 (Igla-1) | As Igla (inferred) | 1.673 m | 72 mm | Not published | 10.8 kg | [missilery.info](https://en.missilery.info/node/858) | Same sheet, public domain |
| 9M342 (Igla-S) | As Igla (inferred) | 1.635 m | 72 mm | Not published | 11.7 kg | [DefenseReview (KBM data)](https://defensereview.com/?p=3393) | [9M342 beside tube](https://commons.wikimedia.org/wiki/File:Missile_9M342_%28Igla-S%29.jpg), CC BY-SA 4.0 |
| PAC-2 GEM-T | 1, solid | 5.2–5.31 m | 400–410 mm | 840–920 mm | ~900 kg (MIM-104A/B) | [Designation-Systems](https://designation-systems.net/dusrm/m-104.html) | [WSMR display round](https://commons.wikimedia.org/wiki/File:MIM-104_Patriot_WSMR.jpg), public domain |
| PAC-3 CRI | 1, solid, 180 attitude-control motors | ~5.2 m (third-party) | ~250 mm (third-party) | Not published | 312 kg | [CSIS](https://missilethreat.csis.org/system/patriot/) | [JASDF dummy](https://commons.wikimedia.org/wiki/File:JASDF_MIM-104_Patriot_PAC-3_Missile(dummy_model)_left_side_view_at_Hamamatsu_Air_Base_October_20,_2019.jpg), CC BY-SA 4.0 |
| PAC-3 MSE | 1, dual-pulse | Not published | Motor ~290 mm (forum) | "Larger control fins" | Not published | [LM Fast Facts](https://sustainability.lockheedmartin.com/content/dam/lockheed-martin/mfc/documents/business-area-landing/26-01176-IAMD-PAC-3-MSE-Fast-Facts.pdf) | [LM exhibit, MSPO 2026](https://commons.wikimedia.org/wiki/File:PAC-3_MSE_interceptor_missile_-_MSPO_2026,_Poland,_Kielce.jpg), CC BY 4.0 |
| Aster 30 | 2: booster plus dart | 4.9 m (dart 2.6) | Dart 180 mm; booster ~360–400 mm (photo) | Booster 790–850 / dart 360 mm | 450 kg | [Eurosam](https://eurosam.com/aster-missiles-family/) | [MBDA model](https://commons.wikimedia.org/wiki/File:MBDA_Aster_p1220947.jpg), GFDL / CC BY-SA |
| Aster 15 | 2: booster plus dart | 4.2 m (dart 2.6) | Dart 180 mm | Booster 790 / dart 360 mm | 310 kg | [Eurosam](https://eurosam.com/aster-missiles-family/) | None confirmed |
| HQ-9 | Disputed: 1 or 2 | ~6.8 m | 446–520 mm (or 700/560 two-stage) | Not published | 1,300–2,000 kg | [Army Technology](https://www.army-technology.com/projects/hong-qi-9-hq-9-air-defence-missile-system/) | [Canisters only](https://commons.wikimedia.org/wiki/File:HQ-9_Surface-to-air_missiles_20170919.jpg), CC BY-SA 4.0 |
| HQ-9B | 2 (per Army Recognition) | Not published | Not published | Not published | 1,300–1,500 kg | [Army Recognition](https://armyrecognition.com/military-products/army/air-defense-systems/air-defense-vehicles/hq-9b) | [Canisters only](https://commons.wikimedia.org/wiki/File:HQ-9B_surface-to-air_missile_20250921.jpg), CC BY-SA 4.0 |
| Sea Cat (GWS-22 fit) | 1 case, boost and sustain grains | 1.48 m | 190–220 mm | 650–700 mm | 68 kg | [Seaforces](https://www.seaforces.org/wpnsys/SURFACE/Sea-Cat-SAM.htm) | [IWM Duxford](https://commons.wikimedia.org/wiki/File:Seacat_Seawolf_IWM_Duxford.JPG), CC BY-SA 3.0 |

Several conflicts in the table are traps for a modeller rather than noise:

- **Barak-8 diameter:** Naval Technology's 0.54 m is almost certainly the ER booster's diameter applied to the whole missile ([Naval Technology](https://www.naval-technology.com/projects/naval-barak-8-surface-air-missiles/); [BDL](https://bdl-india.in/MRSAM1)).
- **Akash-NG:** aggregator pages giving 5.8 m and 350 mm have copied Akash Mk-1, and the photographs contradict them ([Wikipedia, Akash-NG](https://en.wikipedia.org/wiki/Akash-NG)).
- **Infobox and FAS errors:** the Trishul infobox's "200 cm" diameter contradicts its own text. The S-75 infobox's 700 mm matches no primary source. FAS's 400 kg S-125 mass is plainly wrong ([Wikipedia, Trishul](https://en.wikipedia.org/wiki/Trishul_(missile)); [Wikipedia, S-75](https://en.wikipedia.org/wiki/S-75_Dvina); [FAS S-125](https://nuke.fas.org/guide/russia/airdef/s-125.htm)).
- **Container figures read as missile figures:**
  - The "7.8 m" 40N6 length in aggregator listings is the canister ([Altair](https://www.altair.com.pl/wiadomosci/pdf/33239)).
  - FAS's 2.83 m 9M311 length is probably the container ([FAS 2S6M](https://man.fas.org/dod-101/sys/land/row/2s6m.htm)).
  - A 2,635 kg 48N6 listing is probably a missile-in-canister mass ([APA S-400](https://www.ausairpower.net/APA-S-400-Triumf.html)).

## India's own rounds split into one ramjet family and a slim canister generation

### Akash Mk-1 and Akash Prime keep the Kub-style four-duct ramjet layout

**Akash is a single 350 mm body about 5.8–5.9 m long, with four long tubular ramjet intake ducts on the mid-body.** Four large clipped-delta wings and four smaller clipped-delta tail fins sit in line with each other ([DDP](https://www.ddpmod.gov.in/en/resources/products/akash-weapon-system); [Wikipedia](https://en.wikipedia.org/wiki/Akash_(missile))). The figures differ by source:

- **DDP:** 5,870 mm, 350 mm and 710 kg.
- **BusinessLine (via Wikipedia):** 5.78 m and 720 kg.
- **Army Technology:** a 1,105 mm wingspan, seen only in a search excerpt and never confirmed ([Army Technology](https://www.army-technology.com/projects/akashsurfacetoairmis/)).

The model must not have a stage joint. The solid booster burns inside the casing that then becomes the ramjet combustor, and no source describes a separating stage.

The photographs fix the layout along the body:

- **Intake ducts:** in the 2026 Republic Day photo, red blanking covers mark the forward ends of the ducts at about 25–30% of length ([PIB photo](https://commons.wikimedia.org/wiki/File:Akash_SAM_Republic_day_Parade.jpg)). The ducts sit at 45° between the wing planes.
- **Wings and tail fins:** on the National Military Memorial exhibit, the large wings sit in the aft half, very roughly 60–80%, and the tail fins at 85–95%. Perspective makes the wing station uncertain ([NMM Bengaluru exhibit](https://commons.wikimedia.org/wiki/File:AKASH_Surface_to_Air_Missile_at_National_Military_Memorial,_Bengaluru,_Karnataka,_India_(Ank_Kumar,_Infosys_Limited)_01.jpg)).
- **Nozzle and fin indexing:** a rear view from Aero India 2011 shows a single large circular nozzle, with wings and fins in X on a three-round semi-trailer launcher ([Aero India 2011](https://commons.wikimedia.org/wiki/File:Akash_missile_Aero_India_2011.JPG)).

Wikipedia says the wings move for pitch and yaw, and the tail fins carry ailerons for roll. It gives no inline citation, so an exhibit should not animate them as fact.

The 2026 parade rounds are the closest thing to a documented service finish. They have a gloss-white body, red "AKASH" lettering behind the nose, and a long, pointed, dark olive-green ogive radome. The memorial exhibit is white to light grey with black DRDO lettering.

All Akash variants launch at an incline from three-round launchers:

- **Army:** a tracked self-propelled launcher that slews 360° and elevates from 6° to 60°.
- **IAF:** a towed trailer that elevates from 8° to 55° ([Wikipedia](https://en.wikipedia.org/wiki/Akash_(missile))).

No source publishes separate Akash Prime airframe figures. The 2021 PIB test photo shows the same silhouette, so the Mk-1 geometry applies ([Akash-Prime test](https://commons.wikimedia.org/wiki/File:Akash-Prime_SAM.jpg)).

### Akash-NG, QRSAM and VL-SRSAM are slim single-body canister rounds

**Akash-NG shares only a name with Akash.** It is a much slimmer, intake-free airframe with a dual-pulse solid motor and a 350 kg press-quoted launch mass. The forward fin set is fixed and provides lift; only the rear set steers ([Wikipedia, citing Mathrubhumi and DRDO interviews](https://en.wikipedia.org/wiki/Akash-NG)). The 2021 PIB maiden-launch photograph shows, from nose to tail ([PIB photo](https://commons.wikimedia.org/wiki/File:Akash-NG_missile_test_on_25_January_2021.jpg)):

- an olive/grey-green pointed ogive radome;
- a light-grey forebody;
- four small swept, cropped-delta fixed fins at 38–46% of length;
- a black or very dark grey body from there to the tail;
- four clipped-delta tail fins at 88–100%, in line with the forward set;
- a single nozzle.

The missile leaves an inclined canister on a multi-axle truck, and each launcher carries six canisters ([PIB](https://pib.gov.in/PressReleaseIframePage.aspx?PRID=1989502)). No official length or diameter exists. A 350 kg mass at an Akash-like length implies a much smaller diameter than 350 mm, which fits the photographs.

**QRSAM is the best-specified Indian round.** DDP and BDL agree on 4,364 mm length, 225 mm diameter, 270 kg, a single-stage solid motor and an inclined launch from a canister ([DDP](https://www.ddpmod.gov.in/en/resources/products/quick-reaction-surface-air-missile-qr-sam); [BDL](https://www.bdl-india.in/qrsam)). The December 2019 PIB photograph, viewed at full resolution, shows ([PIB photo](https://commons.wikimedia.org/wiki/File:QRSAM_tested_on_23_December_2019_(2).jpg)):

- a short, pointed black radome;
- a narrow tan/yellow band;
- a light-grey forebody to about 35–37% of length, then a dark slate-blue body to the tail;
- four trapezoidal, cropped-delta wings at 41–58%, with a small fairing at the leading edge of each wing root;
- four smaller clipped-delta tail fins at 91–100%, in line with the wings;
- a single nozzle.

The yellow surfaces and slate-blue body are a test telemetry livery. Wingspan, canister size and rounds per launcher are unpublished. The commonly quoted figure of six per launcher has no source.

**VL-SRSAM inherits the Astra Mk-1 airframe.** BDL gives 3,931 mm, 178 mm and 170 kg; Janes estimated about 3.8 m. Wikipedia's 508 mm wingspan has no citation ([BDL](https://bdl-india.in/VLSRSAM); [Wikipedia](https://en.wikipedia.org/wiki/VL-SRSAM)). The PIB vertical-launch photograph shows ([PIB photo](https://commons.wikimedia.org/wiki/File:VL-SRSAM_tested_from_vertical_launch_system.jpg)):

- a sharply pointed grey ogive nose with a yellowish band, and a silver-grey body;
- a raised cable raceway along one side, from about a third of the length to the tail;
- four long-chord, short-span, almost rectangular white wings with a cut-back leading corner, at 49–67%;
- an olive/khaki section at 79–91%;
- four small white clipped-delta tail fins at 91–97%, in line with the wings;
- dark hardware ringing the nozzle, consistent with the jet-vane thrust vectoring the Indian Express reports.

Wikipedia, without citations, describes a hot launch from twin quad-pack canisters, eight missiles per canister and forty per ship VLS.

### VSHORADS, Kusha and Trishul remain thinly documented

**VSHORADS is about 2 m long, 90 mm in diameter and 20.5–21 kg.** It has a dual-thrust motor and a miniaturised reaction-control system, and fires from an olive-green tube on the shoulder or a tripod ([Janes](https://www.janes.com/defence-intelligence-insights/defence-news/weapons/aero-india-2023-drdo-completes-development-of-vshorads); [PIB](https://pib.gov.in/PressReleasePage.aspx?PRID=1862617)). The February 2025 trial photograph shows ([PIB photo](https://commons.wikimedia.org/wiki/File:VSHORADS_Test_firing.jpg)):

- a white test round with a pointed nose and a thin protrusion at the tip;
- four small trapezoidal fins at about 50% of length;
- four swept tail fins at 94–100%;
- both fin sets deployed in flight, which suggests they fold in the tube;
- a short cylinder trailing behind the missile, possibly an ejected closure or a spent eject motor.

A separate PIB image shows the tube: olive green with a metal band near the front, a DRDO roundel, and a sight and grip unit underneath ([PIB photo](https://commons.wikimedia.org/wiki/File:Defence_Minister_Rajnath_Singh_explained_about_VSHORADS.jpg)). Tube length and the eject arrangement are unpublished.

**Kusha, DRDO's long-range SAM, first flew on 23 July 2026.** Neither ThePrint nor the official broadcaster's report gives stages, dimensions, mass or launcher ([ThePrint](https://theprint.in/defence/project-kusha-indias-desi-s-400-takes-to-the-skies-maiden-test-flight-successful/2994844/); [NewsOnAir](https://newsonair.gov.in/drdo-successfully-conducts-maiden-flight-test-of-long-range-surface-to-air-missile-kusha/)). The only exterior evidence is one PIB photograph of the round rising vertically ([Kusha M1](https://commons.wikimedia.org/wiki/File:Kusha_M1.jpg)). From nose to tail it shows:

- a yellow/olive pointed nose, the top 9% of length;
- a light-grey forebody to about 30%;
- a long copper-brown section with an external raceway;
- two sets of small cropped-delta cruciform fins, at about 36% and about 70%, apparently in line;
- a conical flare at about 79%, opening to an aft section roughly 1.3–1.4 times the upper-body diameter;
- four large, nearly rectangular base fins at 91–100%;
- a single nozzle.

The flare suggests a separable booster, but no source confirms one. The exhibit should be captioned "first development round, as photographed".

**Trishul is the least documented entry.** It is about 3 m long (some sources say 3.1 m), about 200 mm in diameter and 130 kg, with a dual-thrust solid motor. It was fired from BMP-2 chassis, trucks and, in 2002, from INS Dronacharya ([Wikipedia, citing Outlook India](https://en.wikipedia.org/wiki/Trishul_(missile))). No openly licensed photograph was found. The only image is a user-drawn CC0 SVG that cannot be verified ([TRISHUL SAM.svg](https://commons.wikimedia.org/wiki/File:TRISHUL_SAM.svg)). With a length-to-diameter ratio near 15, any fin layout would be invented. The honest exhibit is a dimensioned silhouette captioned "configuration not published".

### SAMAR reuses unmodified Russian air-to-air airframes

**SAMAR-1 fires R-73E missiles from a twin-rail turret on an Ashok Leyland Stallion truck. SAMAR-2 fires R-27 variants from a BEML-Tatra T815 8×8** ([Wikipedia](https://en.wikipedia.org/wiki/SAMAR_Air_Defence_System)). The R-73 is 2.93 m long, 165 mm in diameter (Deagel says 170 mm), spans 510 mm and weighs 105 kg ([Wikipedia, R-73](https://en.wikipedia.org/wiki/R-73_(missile)); [Deagel](https://www.deagel.com/weapons/r-73/a001033)). The R-27 comes in two main sizes ([Wikipedia, R-27](https://en.wikipedia.org/wiki/R-27_(air-to-air_missile))):

| | Length | Diameter | Span | Mass |
|---|---|---|---|---|
| R-27R | 4.08 m | 230 mm | 772 mm | 253 kg |
| R-27ET (larger motor section) | ~4.5 m | 260 mm | ~800 mm | 343–348 kg |

The pages consulted did not document either airframe's surface planforms. Commons has no SAMAR photographs, and the sources do not say which R-27 sub-variant appears on displayed SAMAR-2 launchers.

## Barak-8 flies without a booster in Indian service; only ER and SPYDER-MR add one

**The Indian MRSAM/LR-SAM is a single uniform airframe** of 4.5 m, 225 mm and 275 kg. It has a dual-pulse solid motor, uses thrust-vector plus aerodynamic control, and launches vertically from ships or vehicles ([BDL](https://bdl-india.in/MRSAM1)). The 0.94 m span appears without saying which surface set it measures ([Seaforces](https://www.seaforces.org/wpnsys/SURFACE/Barak-8-LRSAM.htm)). The 2015 IAI display photograph shows two all-white mock-ups ([IAI stand, Paris 2015](https://commons.wikimedia.org/wiki/File:Israel_Aerospace_Industries_missiles.jpg)). The boosterless round has:

- a long, fairly sharp tangent-ogive nose of 3–4 body diameters, ending at a circumferential joint;
- small dark panels and a black circular fitting near the roots of the forward surfaces;
- four short delta forward surfaces at 15–20% of length, with leading edges swept about 45–55°, a root chord of 1.5–2 diameters and an exposed semi-span of 1–1.5 diameters;
- one long, narrow strip running aft along the body, which could be a raceway or a strake;
- four trapezoidal tail fins with their trailing edges at the base, in line with the forward set;
- a constant diameter from nose joint to base, with no boat-tail.

The second mock-up is the Barak-8ER configuration. It adds a wider booster joined by a conical flare. The booster and flare together make up 20–25% of total length, and four large trapezoidal booster fins sit in line with the missile's own fins. Sources disagree on the ER booster's diameter: 0.54 m (Jane's and Flightglobal via Wikipedia) or 35 cm (Seaforces). They give its length with booster as "nearly 6 m" or 5.8 m ([Wikipedia](https://en.wikipedia.org/wiki/Barak_8); [Seaforces](https://www.seaforces.org/wpnsys/SURFACE/Barak-8-LRSAM.htm)).

Ships carry the missile in 8-cell VLS modules arranged 2×4. On land it fires from an 8-cell, two-tier TEL. No source states whether the launch is hot or cold, how the missile turns over, or what size the canister is ([Seaforces](https://www.seaforces.org/wpnsys/SURFACE/Barak-8-LRSAM.htm); [PIB, Army MRSAM test](https://pib.gov.in/PressReleasePage.aspx?PRID=1810241)).

**Barak-1 is a 2.1 m (or 2.175 m), 170 mm (or 180 mm), 98 kg missile with a 685 mm span.** It is "launched straight up" from an eight-cell container module weighing 1,700 kg ([Wikipedia](https://en.wikipedia.org/wiki/Barak_1); [Seaforces](https://www.seaforces.org/wpnsys/SURFACE/Barak-1-SAM.htm)). The 2008 display round has ([display round](https://commons.wikimedia.org/wiki/File:Barak_SAM.jpg)):

- a black tangent-ogive nose of 2.5–3 diameters with a slightly blunted tip;
- a light grey or silver body with thin panel lines;
- four black delta wings with a very long root chord of 4–5 diameters, spanning about 38–62% of length, with leading edges swept about 70° and square trailing edges;
- four small black clipped-delta tail fins in the last 10–12%, in line with the wings.

These display colours may not match service rounds. A public-domain US Navy photograph shows vertical launches from ship cells ([RSS Vengeance](https://commons.wikimedia.org/wiki/File:RSS_Vengeance_Barak.jpg)).

**SPYDER fires Python-5 and Derby from canisters on a truck turret that rotates 360°** ([Army Technology](https://www.army-technology.com/projects/spyder/)). The launch is "slant", with no published elevation. SPYDER-SR carries four canisters and SPYDER-MR eight.

The **Python-5** is 3.1 m long, 160 mm in diameter, spans 640 mm and weighs 105 kg. Wikipedia credits it with "eighteen aerodynamic surfaces" ([Wikipedia](https://en.wikipedia.org/wiki/Python_(missile))). The inert round shows ([inert Python-5](https://commons.wikimedia.org/wiki/File:Python5-missile001.jpg)):

- a hemispherical, bronze-tinted dome;
- four small, narrow, swept canards directly behind the dome;
- a second set of four much larger delta canards right behind them, with a root chord of 2–3 diameters;
- a raceway and an umbilical connector along the body;
- four large, swept, long-chord tail wings with their trailing edges near the base.

All sets are in line. The finish is medium-light grey with a blue "INERT" band. The photograph shows only twelve surfaces, so open sources do not account for six of the eighteen.

**Derby** is 3.62 m long, 160 mm in diameter (Army Technology says 156 mm), spans 640 mm and weighs 118 kg (or 121 kg) ([Wikipedia](https://en.wikipedia.org/wiki/Derby_(missile))). The 2016 I-Derby MR SAM mock-up shows the missile section ([I-Derby mock-ups](https://commons.wikimedia.org/wiki/File:Rafael_I-Derby_Missiles.jpg)):

- grey, with an ogive nose;
- four large clipped-delta canards 2–3 diameters behind the nose joint, with a small rectangular tab just aft of them on one face;
- four trapezoidal tail fins with hinge fittings at the root.

Behind the missile, an interstage collar with brackets leads through a conical shoulder to a fatter booster. The booster carries four large clipped-delta fins, in line with the missile's fins. Flightglobal reported that this booster comes from the Barak missile ([Flightglobal](https://www.flightglobal.com/rafaels-spyder-to-give-new-missiles-first-spin/52447.article)).

The launchers photograph well:

- **SPYDER-SR:** an olive Mercedes-Benz Actros 8×8 with a dark-grey lattice frame raised well above 45° but short of vertical ([SPYDER-SR, Aero India 2013](https://commons.wikimedia.org/wiki/File:Rafael_SPYDER_SAM_System.JPG)).
- **SPYDER-MR:** a larger dark-grey frame for eight canisters ([SPYDER-MR, Paris 2013](https://commons.wikimedia.org/wiki/File:Spyder_MR_at_Paris_Air_Show_2013.jpg)).

## Legacy rail rounds expose every booster, wing and intake

### V-750 is two diameters and four surface sets on a single rail

**The V-750 family is 10.73–11.2 m long and 2,163–2,450 kg, depending on variant.** It has a 654 mm solid booster spanning 2,566 mm and a 500 mm liquid-fuel sustainer whose wings span 1,691 mm ([APA S-75](https://www.ausairpower.net/APA-S-75-Volkhov.html)). The surfaces, front to back, are:

- small fins on the nose;
- smaller cropped-delta wings near the middle of the upper stage;
- small control surfaces at its extreme rear;
- four large cropped-delta booster fins, which carry small trailing-edge roll surfaces ([Wikipedia](https://en.wikipedia.org/wiki/S-75_Dvina)).

Later variants change the nose:

- The V-750SM has a longer barometric probe.
- The 15D drops the forward fins in favour of a bulbous warhead section.
- From the D model on, four long strip antennas run between the forward and middle fins, in place of the earlier small antennas.

On the 20D and 5Ya23, a short black pipe crosses the stage joint to feed gas to the sustainer's turbopump until separation ([Brügge](https://b14643.eu/Spacerockets/Specials/SAM_S-75/index.htm)). A declassified 1963 summary gives the second stage as about 8 m long ([CIA](https://www.cia.gov/readingroom/docs/1963-02-27b.pdf)). That puts the joint at roughly 74–76% of length from the nose — an inference, not a published station.

The public-domain St Petersburg museum photograph shows the exhibit pose ([SM-63.jpg](https://commons.wikimedia.org/wiki/File:SM-63.jpg)):

- the round rides above the beam of a dark-olive SM-63 launcher;
- the finish is weathered matte light grey to grey-green;
- the nose is long and sharply pointed, with two small swept fins visible behind the tip;
- a short flared adaptor joins the sustainer to the booster;
- every surface set lies in the same planes, in X on the rail.

The launcher trains through 360°, typically elevates 30–60°, and the booster drops away after about six seconds ([NMUSAF](https://www.nationalmuseum.af.mil/Visit/Museum-Exhibits/Fact-Sheets/Display/Article/196037/)). India holds an example at the Indian Naval Maritime Museum in Kochi, photographed under CC BY 4.0 ([Kochi exhibit](https://commons.wikimedia.org/wiki/File:S-75_Dvina_%28SA-2_Guideline%29_surface-to-air_missile_displayed_at_Indian_Naval_Maritime_Museum,_Kochi,_Kerala,_India_01.jpg)).

### The S-125 and Volna rounds share one canard airframe with swing-out booster fins

**The land 5V27 and the naval 4K91 are the same 5,948 mm, 980 kg round, with a 552 mm booster and a 379 mm sustainer.** The V-600/4K90 is 5,885 mm and 923 kg ([missilery.info S-125M](https://en.missilery.info/node/12818); [missilery.info Volna](https://en.missilery.info/missile/m1)). Jane's, via Wikipedia, gives 6.09 m, 375 mm and 953 kg, plus a 2,200 mm span that probably belongs to the booster fins ([Wikipedia](https://en.wikipedia.org/wiki/S-125_Neva/Pechora)). The layout is canard:

- cruciform canard controls at the nose;
- a cruciform rear wing with roll ailerons on the sustainer;
- four large stabilisers on the booster that fold out under acceleration and lock in place ([APA S-125](https://ausairpower.net/APA-S-125-Neva.html)). FAS describes them as rotating through 90°.

Later variants added a pair of destabilising fins to the interstage. These deploy after separation so the spent booster tumbles instead of gliding.

The near-side-on Vladivostok photograph of a 4K90 gives the best proportions ([Vladivostok 4K90](https://commons.wikimedia.org/wiki/File:Ракета_4К90_%28ЗРК_«Волна»%29_в_музее_«Владивостокская_крепость»,_2006-09-20,_DSC05705crop.jpg)):

- a long conical nose with a small canard just behind it;
- a thin longitudinal strip along the sustainer;
- large cropped-delta wings in the sustainer's aft half, with pod-like tip fairings that the museum captions as radio-command antennas;
- a necked adaptor with openings, stepping up to the fat booster at roughly 60–65% of length;
- large, nearly rectangular booster fins, shown deployed and in line with the wings.

The round is natural metal with red tips, probably museum restoration paint. The Perm 5P73 photograph shows light-grey sustainers with a broad red band behind the canards, off-white boosters, and four rounds on paired inclined beams at about 35–45° ([5P73, Perm](https://commons.wikimedia.org/wiki/File:Forward_view_of_S-125_launcher_5P73_in_Perm.jpg)).

The launchers differ between land and sea:

- **Land:** the 5P73 has four rails and a minimum launch angle of 9°; the 5P71 has two rails ([missilery.info](https://en.missilery.info/node/12818)).
- **Sea:** the ZIF-101 twin-arm launcher hangs both missiles under its guide beams. It reloads from two vertical drums of eight rounds; the ZIF-102 swaps the drums for a conveyor and holds 32 ([missilery.info Volna](https://en.missilery.info/missile/m1)).

### The 3M9 shows Akash's ancestry and ejects two parts in flight

**The 3M9 is a single-stage integral rocket-ramjet, 5,850 mm long and 330 mm in diameter (561 mm across the intakes).** It spans 932 mm across the wings and 1,214 mm across the tail and weighs 605 kg. These figures come from missilery.info, which cites the 1981 Soviet technical description ([missilery.info Kub](https://en.missilery.info/missile/kub)). Western estimates of 1,245 mm and 1,524 mm probably describe the tail and are best kept as alternatives.

The four intakes carry conical centre bodies. Fibreglass plugs close them until the ramjet starts, and the inner nozzle insert with its fibreglass grating is shot off at the end of boost ([missilery.info](https://en.missilery.info/missile/kub); [APA](https://www.ausairpower.net/APA-2K12-Kvadrat.html)). These two events are the only "staging" an animation should show.

The public-domain St Petersburg photograph shows three olive rounds on the 2P25 tracked launcher, elevated about 35–40° ([2P25, St Petersburg](https://commons.wikimedia.org/wiki/File:2P25_TEL_with_3_3M9_missiles_of_the_surface-to-air_missile_complex_2K12_«Kub»_in_Military-historical_Museum_of_Artillery,_Engineer_and_Signal_Corps_in_Saint-Petersburg,_Russia.jpg)). Each round has:

- an off-white ogival radome over roughly the first fifth of its length;
- cropped-delta wings at about mid-length;
- a cropped-delta tail set at the rear, in X on the rail and in line with the wings.

No text gives the intakes' axial position, or their roll position relative to the wings. A CC BY-SA profile drawing is the best proportion check ([profile drawing](https://commons.wikimedia.org/wiki/File:3M9_9M38M1_9M317_9M317ME_profile_view_drawing_(Russian_captions).svg)). Akash's ducts sit between the wing planes, and the 3M9 likely matches, but that is unconfirmed.

### Sea Cat is the one round with deliberately offset surfaces

**Sea Cat is a 1.48 m, 68 kg subsonic round.** Its diameter is given as 190 mm or 220 mm, and its span as 650 mm or 700 mm, depending on source ([Seaforces](https://www.seaforces.org/wpnsys/SURFACE/Sea-Cat-SAM.htm); [NavWeaps](https://navweaps.com/Weapons/WMBR_Sea_Cat.php)). Its surfaces are:

- four large swept wings with a 60° leading-edge angle, made of glass fabric and rigid foam;
- four small, nearly rectangular tail stabilisers in planes 45° from the wings, carrying sockets for tracer flares ([missilery.info](https://en.missilery.info/node/13004)).

One motor case holds both the boost and sustain grains, so there is no external joint.

The IWM Duxford round shows the overall shape ([IWM Duxford](https://commons.wikimedia.org/wiki/File:Seacat_Seawolf_IWM_Duxford.JPG)):

- a blunt, rounded nose of about 1.5 diameters;
- a slight boat-tail;
- wings at 35–55% of length in X;
- tail fins in "+" at the base.

The museum has painted the wings yellow. The Swedish Navy round is a better finish reference: white, with a yellow band behind the nose, a brown band aft and "RKT MTR" stencilling. Its wings and fins are left in unpainted brown glass fabric ([Robot 07](https://commons.wikimedia.org/wiki/File:Shorts_Seacat_(Robot_07)_SAM_001.jpg)).

Every installation used a trainable four-round launcher of about 3,000 kg, reloaded by hand with the rails vertical. Missilery.info's 4.7 t figure conflicts with this ([Wikipedia](https://en.wikipedia.org/wiki/Seacat_(missile))). The Leander-class GWS-22 fit put one quadruple launcher on each side ([History of War](https://www.historyofwar.org/articles/weapons_type12m.html)).

## Modern Russian rounds fold their fins into sealed containers

### The 48N6, 40N6 and Shtil rounds are tail-steered cylinders with vanes in the exhaust

**The 48N6 series is a single-stage, 7.5 m, 519 mm, 1,800–1,900 kg cylinder, with control fins at the tail only, spanning 1,134 mm.** A 48N6E3 cutaway shows thrust-vector vanes in its nozzle ([APA](https://www.ausairpower.net/APA-Grumble-Gargoyle.html); [APA S-400](https://www.ausairpower.net/APA-S-400-Triumf.html)). FAS gives 0.50 m, which is probably rounding. No source describes the nose shape, the fin count or orientation, or the canister's dimensions.

The MAKS 2011 display round sits inside a skeletal canister mock-up made of green ring frames and a domed end cap ([48N6E3 display](https://commons.wikimedia.org/wiki/File:S-400_missile_48N6E3.jpg)). The round is gloss white with a red "48Н6Е3" stencil, a small blue emblem and an orange/copper external raceway. Red trapezoidal surfaces lie stowed at the domed end. Real canisters are matt olive cylinders with closely spaced ring stiffeners and domed closures ([MAKS canisters](https://commons.wikimedia.org/wiki/File:Antey-2500_and_S-400_missiles.jpg)), carried four to a 5P85-series TEL ([FAS](https://nuke.fas.org/guide/russia/airdef/s-300pmu.htm)).

**The 40N6 can be modelled only as a canister.** Almaz-Antey's Army-2018 disclosure gives ([Altair](https://www.altair.com.pl/wiadomosci/pdf/33239)):

- a 1,893 kg missile, 2,600 kg in its canister;
- a canister 7,825 mm long and 1,000 mm in diameter;
- delivery in packs of two canisters.

RT calls it two-stage with aerodynamic control fins ([RT](https://russiatoday.ru/russia/article/548242-dalnyaya-raketa-prometei-oruzhie/amp)). No missile length, diameter or photograph is public.

**The naval Shtil rounds come in two sizes.** Both use the Buk layout: long-chord, very low-aspect strakes on the mid-body and four tail control fins ([missilery.info](https://en.missilery.info/node/13129)).

- **9M317E**, fired from the inclined 3S90 single-arm launcher: 5,550 mm long, 400 mm in diameter, control fins spanning 860 mm, 715 kg.
- **9M317ME/M**, fired vertically: 5,083 mm long (a user-made drawing gives 5,180 mm), 360 mm in diameter, 820 mm span, 581 kg, or 1,040 kg in its MS-487 canister. Its wings are "significantly reduced", its tail rudders fold, and a block of gas rudders sits on the nozzle.

The land 9M317 is the closest photographed proxy. It has a dark-green body, a long white ogive radome, and light-grey strakes and tail fins in X ([land 9M317, MAKS 2007](https://commons.wikimedia.org/wiki/File:9M317_surface-to-air_missile_of_Buk-M2E.jpg)). Indian Talwar-class frigates carry the 3S-90 single arm on the foredeck ([INS Trikand](https://commons.wikimedia.org/wiki/File:INS_Trikand_(F51)-image47.jpg)).

### Short-range rounds use canards, free-spinning tails and two-calibre darts

**The 9M33 family shares one airframe across all variants.** It is 3,158 mm long and 206 mm in diameter, its tail spans 650 mm, and it weighs 126–128 kg. It is a canard design with a single-stage dual-mode motor ([missilery.info Osa-AKM](https://en.missilery.info/node/12930); [missilery.info Osa-M](https://en.missilery.info/node/12931)). The variants differ only in their tail wings:

- **Osa-M (naval 9M33M):** fixed, non-folding wings.
- **9M33M2 and 9M33M3:** folding wings, added so the round fits its container ([weaponsystems.net](https://weaponsystems.net/system/1065-9M33%20Osa)).

The CC BY-SA Ostrava round gives clean stations ([9M33M3U, Ostrava](https://commons.wikimedia.org/wiki/File:9M33M3U_Ostrava_2019.jpg)):

- a green conical nose over 0–11% of length, with a red ring at its base;
- small delta canards at 14–21%;
- trapezoidal tail wings on a collar at 90–99%;
- pale grey-green overall, with canards and tail wings displayed in line, "+".

The public-domain MAKS 2005 round wears a white manufacturer display scheme with a red band and stripe ([MAKS 2005 round](https://commons.wikimedia.org/wiki/File:Osa-AKM_9M33M3.jpg)). The containers are ribbed olive boxes with bottom-hinged front lids, six to a vehicle ([Osa-AKM container](https://commons.wikimedia.org/wiki/File:OSA_AKM_missile_container.jpg)). The naval ZIF-122 is a pop-up twin-beam launcher that retracts under a circular hatch above a 20-round drum magazine ([missilery.info Osa-M](https://en.missilery.info/node/12931)).

**The 9M311 is a two-calibre round.** A 152 mm plastic-cased booster with four folding fins spanning 0.50 m sits behind an unpowered 76 mm canard dart. The whole round is about 2.56 m long and weighs 42–43.2 kg, or 57 kg in its glass-fibre tube ([missilery.info](https://en.missilery.info/node/13363); [weaponsystems.net](https://weaponsystems.net/system/1433-9M311)). Wikipedia, without citation, says the dart carries four fixed fins and four steerable surfaces. A gas ejector pushes the round from its tube, then the booster fires and separates after about 2.4–2.6 s.

No bare 9M311 has been photographed openly. The CC BY-SA turret photograph shows 2×2 clusters of olive tubes with domed caps ([Tunguska turret](https://commons.wikimedia.org/wiki/File:9K22_Tunguska_gun_and_missiles.JPG)).

**The 9M37 family is 120 mm in calibre and spans 360 mm, in two lengths:**

| | Length | Mass |
|---|---|---|
| 9M37M | 2,190 mm | 39.2 kg |
| 9M333 | 2,223 mm | 41 kg |

It is a canard design whose rudders and tail wings lie in one plane, with a truncated-cone nozzle. Each round sits in a 303 × 320 × 2,300 mm box, four to a 9A35 turret ([missilery.info 9M37M](https://en.missilery.info/node/13237); [missilery.info 9M333](https://en.missilery.info/node/1395)). The museum round shows ([9M37 over container](https://commons.wikimedia.org/wiki/File:9M37_surface-to-air_missile_of_Strela-10_system.jpg)):

- a grey-green body with a rounded seeker dome;
- clipped-delta canards a short distance behind the nose;
- small round windows in pairs on the mid-body;
- red-and-white markings on the aft set.

### The three Igla rounds differ chiefly at the nose

**The 9M39 Igla is 1,639 mm long, 72.2 mm in calibre and 10.6 kg** ([TPU manual](https://portal.tpu.ru/files/departments/publish/VK_AkylovBaydakovVasiliev.pdf)). Wikipedia gives 1,574 mm. The difference may be the eject motor, which stays in the tube, or the spike. The Tomsk manual describes, front to back:

- a glass dome carrying a metal needle spike;
- one pair of steel canards that fold into slots;
- two gas-jet nozzles and a smaller pair of destabilisers, set at an angle, in the plane at 90° to the canards;
- four folding tail wings on the nozzle housing, wrapped anticlockwise inside the tube.

The 9P39 tube is 1,699 mm long, glass-fabric and epoxy, with a flared sensor-block mouth. The launch runs in three steps:

1. An eject motor pushes the missile out at 28–30 m/s, spinning it at about 20 rev/s.
2. The spent eject motor is caught inside the tube.
3. The flight motor ignites about 0.4 s later, at least 5.5 m from the gunner.

The **9M313 Igla-1** is 1,673 mm and 10.8 kg. Its nose is a small cone held ahead of the dome on a three-rod tripod. Its tail stabiliser vanes lie flat against the tail when stowed ([missilery.info](https://en.missilery.info/node/858)).

The **9M342 Igla-S** is 1,635 mm and 11.7 kg ([DefenseReview, reproducing KBM data](https://defensereview.com/?p=3393)). Its photograph shows ([9M342 beside tube](https://commons.wikimedia.org/wiki/File:Missile_9M342_%28Igla-S%29.jpg)):

- a red-tipped needle spike rather than a tripod;
- a cluster of small surfaces behind the dome;
- a red band on the mid-body;
- four small folding wings at the tail;
- an olive tube with a black front cap.

A public-domain US government sheet draws both earlier noses side by side. The spike is about 4% of length and the tripod with its cone about 6–7% ([SA-16/SA-18 sheet](https://commons.wikimedia.org/wiki/File:SA-16_and_SA-18_missiles_and_launchers.jpg)).

## Patriot and Aster are well photographed; HQ-9 survives only as canisters

**The PAC-2 airframe is 5.2–5.31 m long and 400–410 mm in diameter, spans 840–920 mm and weighs about 900 kg.** It is single-stage with four delta tail fins ([Designation-Systems](https://designation-systems.net/dusrm/m-104.html); [Army Technology](https://www.army-technology.com/projects/patriot/)). No source gives figures specific to the GEM-T, whose changes are described as internal ([CSIS](https://missilethreat.csis.org/system/patriot/)). The public-domain White Sands display round shows ([WSMR display round](https://commons.wikimedia.org/wiki/File:MIM-104_Patriot_WSMR.jpg)):

- a long white ogive nose, the white section about a quarter of the length;
- a constant-diameter orange-brown body with a black band and a dark raceway strip;
- four clipped-delta fins flush with the base;
- a short dark nozzle.

This is probably a display scheme. The PAC-2 canister measures 6.13 × 1.07 × 0.98 m ([US Army CMH](https://webdoc.sub.gwdg.de/ebook/p/2005/CMH_2/www.army.mil/cmh-pg/books/www/264.htm)).

**PAC-3 CRI is a clean-sheet, 312 kg airframe**, roughly 5.2 m by 250 mm according to third-party sources only ([CSIS](https://missilethreat.csis.org/system/patriot/)). It has 180 attitude-control motors in a band behind the radome. The CC BY-SA JASDF dummy shows ([left side](https://commons.wikimedia.org/wiki/File:JASDF_MIM-104_Patriot_PAC-3_Missile(dummy_model)_left_side_view_at_Hamamatsu_Air_Base_October_20,_2019.jpg); [fins](https://commons.wikimedia.org/wiki/File:JASDF_MIM-104_Patriot_PAC-3_Missile(dummy_model)_fixed_fins_at_Hamamatsu_Air_Base_October_20,_2019.jpg)):

- a sharp conical radome over 0–16% of length, with a red ring at its base;
- the band of attitude-control motors at 17–24%, a dense grid of small dark ports;
- a screw-fastened raceway;
- four long, low-aspect trapezoidal fixed fins at 69–85%, with a root chord of 2.5–3 diameters and a height of 0.3–0.4 diameters;
- four small tail control fins at 87–92%, about 0.7 diameters in chord;
- both fin sets in line, and "+" relative to the raceway;
- a blunt base, gloss white overall.

The **PAC-3 MSE** keeps this layout. Lockheed Martin confirms a larger dual-pulse motor and "larger control fins" but publishes no dimensions ([LM Fast Facts](https://sustainability.lockheedmartin.com/content/dam/lockheed-martin/mfc/documents/business-area-landing/26-01176-IAMD-PAC-3-MSE-Fast-Facts.pdf)). A forum post cites an 11.4 in (about 290 mm) motor ([Secret Projects](https://www.secretprojects.co.uk/goto/post?id=846252)). The MSPO 2026 exhibit shows ([MSPO 2026](https://commons.wikimedia.org/wiki/File:PAC-3_MSE_interceptor_missile_-_MSPO_2026,_Poland,_Kielce.jpg)):

- an olive-drab body with a dark-grey radome;
- a joint ring near 40% of length;
- very long, strake-like fixed fins;
- small swept control fins at the tail.

**Aster 30 is 4.9 m long and 450 kg; Aster 15 is 4.2 m and 310 kg. Both use the same 2.6 m, 180 mm, 110 kg dart** ([Eurosam](https://eurosam.com/aster-missiles-family/); [Army Technology](https://www.army-technology.com/projects/aster-30/)). The Aster 30 booster is 2.3 m long and 340 kg, with two steerable nozzles. A gas generator vents through four small nozzles at the wing roots to steer the dart directly. Spans are 790–850 mm for the booster and 360 mm for the dart ([Weapon Systems](https://weaponsystems.net/system/1150-Aster); [Seaforces](https://seaforces.org/wpnsys/SURFACE/Aster-SAM.htm)).

Scaled to 4.9 m, the MBDA model shows, nose to tail ([MBDA Aster model](https://commons.wikimedia.org/wiki/File:MBDA_Aster_p1220947.jpg)):

- a long tangent-ogive nose;
- four long-chord rectangular wings at 25–43% of length, about 0.8–0.9 m in chord;
- four small trapezoidal control fins at 48–51%;
- a conical adapter about 0.3 m long;
- a booster about 360–400 mm in diameter. No official figure exists; a forum gives 380 mm ([War Thunder forum](https://forum.warthunder.com/t/the-samp-t-mamba-history-design-performance-discussion/241199));
- four large clipped-delta booster fins with a root chord of 1.3–1.4 m.

All three sets are in line, and the model is gloss white with black lettering. Subtracting the dart from the totals gives an Aster 15 booster of about 1.6 m and 200 kg.

**HQ-9 is about 6.8 m long, and the sources disagree on almost everything else** ([Army Technology](https://www.army-technology.com/projects/hong-qi-9-hq-9-air-defence-missile-system/); [APA](https://www.ausairpower.net/APA-HQ-9-FD-FT-2000.html); [Army Recognition](https://armyrecognition.com/military-products/army/air-defense-systems/air-defense-vehicles/hq-9b)):

- **Army Technology:** two stages of 700 mm and 560 mm, and about 2,000 kg.
- **APA:** an airframe that "appears identical" to the 48N6, with prominent external thrust-vector vanes behind the nozzle; it quotes 0.446 m for the FT-2000 derivative.
- **Army Recognition:** 1,300–1,500 kg for the HQ-9B.

No openly licensed photograph shows the bare round, so the exhibit can be only a canister. CC BY-SA photographs show four vertical, ring-stiffened cylinders on the TEL ([HQ-9 TEL, 2017](https://commons.wikimedia.org/wiki/File:HQ-9_Surface-to-air_missiles_20170919.jpg); [HQ-9B, 2025](https://commons.wikimedia.org/wiki/File:HQ-9B_surface-to-air_missile_20250921.jpg)). Each has 10–11 rings, two flanged bands, a domed base and a shallow red-domed top cover, in three-tone or digital camouflage. Janes reports that HQ-9B TELs can also carry eight smaller missiles, which have no public dimensions ([Janes](https://www.janes.com/defence-news/china-deploys-upgraded-hq-9b-surface-to-air-missile/)).

## Five launch mechanisms cover every documented departure

How a round leaves its launcher determines what the exhibit animates. The catalogue falls into five mechanisms, plus a handful of rounds whose mode is unpublished.

| Mechanism | Catalogue rounds | What to animate |
|---|---|---|
| Inclined rail, round exposed | V-750 on SM-63; 5V27/V-600 on 5P71/5P73; 4K90/4K91 slung under ZIF-101/102 arms; 3M9 on 2P25; Akash Mk-1/Prime; Sea Cat four-round launcher; SAMAR twin rail; 9M317E on 3S90; original 9M33 on four rails; 9M33M on pop-up ZIF-122 | Launcher trains and elevates; motor fires on the rail; boosters separate in flight (V-750 after about 6 s; S-125 booster fins swing out first) |
| Inclined canister or box | QRSAM; Akash-NG; PAC-2, PAC-3 CRI and MSE; Python-5 and Derby on SPYDER; 9M33M2/M3; 9M37; 9M311 (gas-ejected from its tube, then booster fires) | Canister pack raised to a fixed or slewed angle; round bursts through the front cover |
| Vertical hot launch | Aster 15/30 (inferred from Sylver's per-cell exhaust vents); VL-SRSAM (reported, uncited) | Booster ignites in the cell; nozzle steering or jet vanes turn the round over; Aster booster jettisons after turnover |
| Vertical cold ejection | 48N6 series; 9M317ME/M; HQ-9/HQ-9B | Gas or catapult ejects the round clear of the canister; motor lights in the air; vanes tilt it toward the target |
| Man-portable tube | 9M39, 9M313, 9M342; VSHORADS (eject arrangement unpublished) | Eject motor fires and is caught in the tube; folded surfaces spring open; flight motor lights about 0.4 s later |

The sources for these sequences are specific. For the 9M317ME, ATO.ru describes a "cold vertical start": the missile is ejected from its container by a catapult, ignites once airborne, and gas vanes then incline it toward the target ([ATO.ru](https://www.ato.ru/content/russian-navy-start-receiving-9m317m-missiles)). FAS describes the 48N6E2 starting "in the upright position with help of a catapult" ([FAS](https://nuke.fas.org/guide/russia/airdef/s-300pmu.htm)). Army Recognition and APA both describe gas ejection from sealed tubes for the HQ-9 ([Army Recognition](https://armyrecognition.com/military-products/army/air-defense-systems/air-defense-vehicles/hq-9b); [APA](https://www.ausairpower.net/APA-HQ-9-FD-FT-2000.html)). For Aster, Eurosam confirms vertical launch, Army Technology confirms booster jettison after turnover, and Seaforces notes that each Sylver cell has its own exhaust vent ([Sylver](https://www.seaforces.org/wpnsys/SURFACE/DCNS-Sylver-vertical-launching-system.htm)).

Elevation angles are published only for older rail systems: 30–60° typical for the SM-63, a 9° minimum for the 5P73, and 6–60° (Army) and 8–55° (IAF) for Akash. Patriot's fixed launch elevation is unpublished. The 38° figure in circulation comes only from a game forum, and photographs suggest 35–50° ([CSIS](https://missilethreat.csis.org/system/patriot/)). SPYDER's "slant" launch reads well above 45° in photographs, with no published figure.

Barak-8, Barak-1 and Kusha launch vertically by an unpublished mode, and the 40N6 launch method is undocumented. Trishul's launcher arrangement is also unknown.

## Photographed paint is mostly display livery, not service finish

No manufacturer or official source found specifies paint for any catalogue round, so every exhibit colour should name the photograph and context it came from. Four contexts recur.

**Test-flight telemetry liveries** dominate the new Indian rounds:

- QRSAM: black radome, tan band, light-grey forebody, slate-blue aft body, yellow surfaces.
- VL-SRSAM: silver-grey body, white surfaces, olive band.
- Akash-NG: olive radome, light-grey forebody, black aft body.
- Kusha: yellow nose, copper-brown body.

Sources: [QRSAM](https://commons.wikimedia.org/wiki/File:QRSAM_tested_on_23_December_2019_(2).jpg); [VL-SRSAM](https://commons.wikimedia.org/wiki/File:VL-SRSAM_tested_from_vertical_launch_system.jpg); [Akash-NG](https://commons.wikimedia.org/wiki/File:Akash-NG_missile_test_on_25_January_2021.jpg); [Kusha](https://commons.wikimedia.org/wiki/File:Kusha_M1.jpg).

**Trade-show display finishes** are mostly gloss white:

- Barak-8.
- Aster 30.
- 48N6E3, with a red stencil and copper raceway.
- PAC-3 dummy, with a red radome ring and black port dots.
- Osa-AKM round at MAKS, with a red band and stripe.

Sources: [IAI](https://commons.wikimedia.org/wiki/File:Israel_Aerospace_Industries_missiles.jpg); [MBDA](https://commons.wikimedia.org/wiki/File:MBDA_Aster_p1220947.jpg); [48N6E3](https://commons.wikimedia.org/wiki/File:S-400_missile_48N6E3.jpg).

**Museum rounds** are weathered or restored:

- V-750 at St Petersburg: matte grey-green.
- 4K90 at Vladivostok: natural metal with red tips.
- Sea Cat at IWM Duxford: yellow wings.

**Rounds on parade or on a launcher** come closest to service finish:

- Akash, 2026 parade: white body, red lettering, olive radome ([PIB](https://commons.wikimedia.org/wiki/File:Akash_SAM_Republic_day_Parade.jpg)).
- Land 9M317: dark green with a white radome and grey surfaces.
- 3M9: olive with an off-white radome.
- PAC-3 MSE exhibit: olive drab with a dark-grey radome.
- Swedish Navy Sea Cat: white with yellow and brown bands and unpainted glass-fabric surfaces.

Canisters are better documented than the rounds inside them:

- S-400: olive, ring-stiffened cylinders.
- SAMP/T: dark-olive, ribbed square packs with red or orange bands and white cell covers ([SAMP/T launcher](https://commons.wikimedia.org/wiki/File:Salon_du_Bourget_20090619_108.jpg); [reload](https://commons.wikimedia.org/wiki/File:Italian_Army_-_4th_Anti-aircraft_Artillery_Regiment_%22Peschiera%22_SAMPT_missile_reloading.jpg)).
- Patriot M903: olive quad boxes and tan single MSE boxes ([M903](https://commons.wikimedia.org/wiki/File:Patriot_PAC-3_MSE_SIAF-2022.jpg)).
- HQ-9 and HQ-9B: camouflaged cylinders with red domed caps.

## No reusable open 3D model or museum scan exists

**No museum or public body publishes an openly licensed scan of any catalogue missile.**

- **Smithsonian:** a search of its open-access API for missile records with 3D media returned zero. Its SA-7, Tartar-stand and Nike records carry no media at all ([Smithsonian Open Access API](https://api.si.edu/openaccess/api/v1.0/search); [NMAH SA-7 record](https://n2t.net/ark:/65665/ng49ca746a9-0570-704b-e053-15f76fa0b4fa)).
- **S-125 Newa scan:** two photogrammetry scans of a real S-125 Newa launcher, built from 1,491 images, carry Sketchfab's paid Standard licence and cannot be downloaded there ([Newa 01](https://sketchfab.com/3d-models/f2b4afe90eb54369b7b95aadfcf9b0ad)). Sketchfab's licence page bars redistributing Standard assets as stand-alone files ([Sketchfab licences](https://sketchfab.com/licenses)).
- **Tunguska scan:** a war-documentation scan of a destroyed Tunguska shows no licence and offers no download ([Skeiron Tunguska](https://sketchfab.com/3d-models/a648f177b1ae444ca3b59f596e917213)).

The museum search has gaps: NASA, Europeana and Indian, Russian and Israeli museum portals were not checked.

**Wikimedia Commons cannot host what the atlas needs.** Its 3D support is limited to STL, so models carry no texture. The request to add glTF remains open, and a wish for full-colour 3D was still gathering support in December 2025 ([Extension:3D](https://www.mediawiki.org/wiki/Extension:3D); [Phabricator T246901](https://phabricator.wikimedia.org/T246901); [Meta wishlist](https://meta.wikimedia.org/wiki/Community_Wishlist/Wishes/Support_full_colour_3D_models_on_Wikimedia_projects)). An STL search for "missile" returns only the Atlas-Able and Thor-Able space launchers, and searches for Patriot and the Soviet types return nothing ([Commons API search](https://commons.wikimedia.org/w/api.php?action=query&list=search&srsearch=missile%20filemime:application/sla&srnamespace=6)).

**Sketchfab is the only source of downloadable CC BY candidates, and most fail scrutiny.** About 35 CC BY models cover 15 of 25 missile families. They are game assets with no stated reference, and no shortlisted model was inspected in a 3D viewer, so their fin counts and proportions are unverified. Several CC BY labels are invalid:

- **Game rips:** the uploader states the model came from War Thunder, says "Not my model", or credits someone else. The only HQ-9, for example, is a "Not my model" upload ([HQ-9](https://sketchfab.com/3d-models/246c635701c0421ca02e67202a6494e9)).
- **Likely machine-generated:** six unrelated systems by one uploader each have about 120,000 faces and descriptions identical to their titles, the signature of automated generation ([Chenzoss Akash](https://sketchfab.com/3d-models/2a639a7f406a42a7a742986d98082dc4)).
- **Mislabelled:** the most detailed author, xFORTUNAx, claims real-world scale and reference photos, but labels an S-300PS launcher with 5V55R missiles as S-400 and pairs 9M83 missiles with the wrong 5P85 launcher.
- **Not open at all:** Python-5, Aster 15 and PAC-3 exist only under Editorial licences, and xFORTUNAx's Igla-S shows no licence ([Python-5](https://sketchfab.com/3d-models/39b7715f773c4bdc8280f8bacebe5650); [Aster 15](https://sketchfab.com/3d-models/c2249f7bf7dd456da7c0e77d6bb06636); [Igla-S](https://sketchfab.com/3d-models/c6915db171ee4bcf8438074c3ddece91)).

The candidates worth a visual check are these:

| Family | Best CC BY candidate | Contents | Caveat |
|---|---|---|---|
| SA-2 / V-750 | [xFORTUNAx S-75 Volkhov SM-90](https://sketchfab.com/3d-models/69a6b347d2ff4f4e921bf9a4ac6cad0e) | SM-90 launcher with 5Ya23 missile; claims reference photos and real scale | 5Ya23, not V-750; markings invented |
| SA-3 / 5V27 | [mishauriku2008 S-125 Neva](https://sketchfab.com/3d-models/4482f05be23b49099c2cf553a2f38dcd) | System, 192k faces | Missile variant not stated |
| SA-6 / 3M9 | [ultrakill 2K12 Kub](https://sketchfab.com/3d-models/4e2e8506c9e546b3b7da1554db8185bc) | Vehicle, 9.4k faces (2013) | No description |
| SA-N-4 / 9M33M | [ArtBlender ZIF-122 and 4K33](https://sketchfab.com/3d-models/5cd6b3ec8b9d4e798f662dd9aefefb43) | Naval launcher with missile | Author notes the missile is slightly deformed |
| SA-13 / 9M37 | [xFORTUNAx Strela-10](https://sketchfab.com/3d-models/cc7b0e4c13d3490bbc6c5acdd735b422) | MT-LB with four containers | Missiles hidden in boxes |
| Tunguska | [usedm 2K22](https://sketchfab.com/3d-models/54ff4d655755473d99eab1ccc7eb6bfc) | Vehicle | The only 9M311 is a 288-face placeholder |
| SAMAR airframes | [Game Ready R-73](https://sketchfab.com/3d-models/00e9be4be4d447a7963eae1fa4ab5cb9); [Tiltow R-27ET](https://sketchfab.com/3d-models/fadb1f9ef8cd4425aeada7d918255200) | Missiles; R-27ET on a ground cart with linked references | No SAMAR launcher |
| Patriot | [SnicksGameDevelopment MIM-104](https://sketchfab.com/3d-models/163622db973542ffbf697490d1bc571f); [xFORTUNAx PAC-2 on MAN 8×8](https://sketchfab.com/3d-models/c02eb6f436074d62a6d24ac8dc79f04b) | Launchers | Low poly; untextured European launcher |
| Akash | [darthbollen missile](https://sketchfab.com/3d-models/040e8de128a042309a27ce8fcc43df31); [UttamChejara system](https://sketchfab.com/3d-models/9203b581632f49db9ebceee61ad4d51c) | 17.6k-face missile; 1.94M-face system | No description or reference; system needs heavy decimation |
| Barak-8 | [ANIMATIONRO system](https://sketchfab.com/3d-models/663ee44ba3a54bb5ac5eb68e3a847f66) | System, 13k faces | No reference |
| S-400 | [sami1230 s-400](https://sketchfab.com/3d-models/3458009aa5df425f9bd3e1651709d54d) | Untextured launcher, 1.07M faces | No separate 48N6 |

**No usable open model exists for 15 entries:**

- Indian rounds: Trishul, QRSAM, VL-SRSAM and VSHORADS.
- Soviet and Russian rounds: the Igla family, a standalone 48N6 or 40N6, the naval Shtil 9M317, and the SA-N-1 as such.
- Others: Barak-1, Python-5, Derby, Sea Cat, Aster and HQ-9.

Printable models on Printables and MakerWorld exist for Patriot, S-75 and Igla, but their licence pages blocked automated reading. MyMiniFactory's S-125 truck costs $8.90, and CGTrader's SA-2 and Patriot models carry paid, non-redistributable licences ([Printables Patriot](https://www.printables.com/model/814695-patriot-launcher); [MyMiniFactory S-125](https://www.myminifactory.com/fr/object/3d-print-s-125-neva-pechora-sa-3-goa-sam-missiles-truck-soviet-union-communism-red-army-military-russia-cold-era-war-295303); [CGTrader SA-2](https://www.cgtrader.com/3d-models/military/rocketry/sa-2-guideline)). Any CC BY model the atlas does adopt needs a full credit: title, linked author profile, model page, "CC BY" with a licence link, and a note of changes such as decimation or re-texturing.

## Conclusion

The binding constraint on these exhibits is not licensing but planform data. Every reusable 3D asset is less trustworthy than a procedural model built from the stations above. Every station above is a photo read. So the atlas's real product is an evidence chain: each fin and band should point back to a named photograph or document and carry its grade. That makes the exhibits more honest than any commercial model, provided the captions expose the grades rather than hide them. The cheapest way to upgrade a photo read to a measurement is to photograph objects India already displays: the Akash at the National Military Memorial in Bengaluru, the SA-2 at the Indian Naval Maritime Museum in Kochi and the holdings of the IAF Museum at Palam. Measured, square-on photography or a commissioned scan there would resolve more open questions than further web searching.

There is also an opening. Trishul, QRSAM, VL-SRSAM, VSHORADS, Akash-NG and Kusha — the rounds of most interest to an Indian audience — have no open 3D representation anywhere. Procedural exhibits built from this evidence and published under CC BY would be the first. Commons can take only untextured STL exports of them, so the textured originals should live with the atlas.
