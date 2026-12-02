# Openly licensed 3D models of the listed surface-to-air missiles (availability, licences, reuse)

Scope note: exterior shape only. No model file was downloaded and no sign-in was used. Sketchfab data (licence label, downloadable flag, face and vertex counts, glTF/GLB archive size, description, tags, publish date) was read from Sketchfab's public Data API v3 model records (`https://api.sketchfab.com/v3/search?type=models&q=…` and `https://api.sketchfab.com/v3/models/{uid}`), which return the same metadata that the model page shows. Research date: 2026-12-02. The model pages were **not** inspected visually in a 3D viewer, so fin counts and proportions were **not** checked against photos (see Gaps).

Licence terms used for the verdicts:
- "CC Attribution" on Sketchfab = CC BY (credit required; redistribution and commercial use allowed). This is the only licence label found on any candidate that fits this project. No CC0 or CC BY-SA model was found for any listed missile.
- "CC Attribution-NonCommercial(-ShareAlike)" = NC, so **unusable** under the project's rules.
- Sketchfab "Standard", "Free Standard" and "Editorial" are store licences, not CC. Sketchfab's licence page forbids making the asset available "as a stand-alone file", and Editorial assets "cannot be used for any commercial or promotional use" — [Sketchfab licenses](https://sketchfab.com/licenses). Both are **unusable** for a site that must be allowed to redistribute.
- A CC label is only valid if the uploader holds the rights. Uploads that say "Not my model", "ripped from [game]", "from War Thunder", or "credit goes to [someone else]" are marked **unusable (provenance)** even when the label says CC BY.

---

## Do museums or public bodies publish 3D scans of any of these missiles?

### Takeaway
No museum or public body was found publishing an openly licensed 3D scan of any listed missile. The Smithsonian's open-access API has no 3D media for any missile record. The only real-object scans found are a commercial photogrammetry scan of an S-125 Newa-SC launcher (paid Standard licence) and a war-documentation scan of a destroyed Tunguska (no licence shown, no download).

### Cited Findings
- A Smithsonian Open Access (EDAN) API search for `missile AND online_media_type:"3D Images"` returned 0 records — [Smithsonian Open Access API](https://api.si.edu/openaccess/api/v1.0/search).
- The Smithsonian holds catalogue records for relevant objects, but with **no** online media (no images, no 3D): "Sa-7 Surface to Air (Sam)" at the National Museum of American History — [NMAH record](https://n2t.net/ark:/65665/ng49ca746a9-0570-704b-e053-15f76fa0b4fa); "stand, surface to air tartar missle" (NMAH) — [NMAH record](https://n2t.net/ark:/65665/ng49ca746b2-6041-704b-e053-15f76fa0b4fa); Nike Ajax and Nike Hercules missiles (NMAH), also without media — [NMAH Nike Ajax](https://n2t.net/ark:/65665/ng49ca746b3-d14a-704b-e053-15f76fa0b4fa).
- NASM's "Missile, Surface-to-Air, Lark" has images only, no 3D — [NASM record](http://n2t.net/ark:/65665/nv9f5c09680-b2ad-490b-b029-bfb1a474c573). NASM also holds physical scale models (e.g. Standard SM-2, Bomarc, Sparrow III) with no 3D scan found — [NASM SM-2 model](https://si.edu/object/model-missile-standard-sm-2:nasm_A19981609000).
- A web search found no missile model on 3d.si.edu itself — [3d.si.edu explore](https://3d.si.edu/explore).
- **S-125 Newa (SA-3) photogrammetry scan, real vehicle:** "Self-propelled rocket launcher S-125 Newa 01" (guides folded) and "…02" (guides unfolded) by archiwum_xyz. Page says "Created in RC from 1491 images (DJI mini 3 Pro, SONY a6000)", vehicles supplied by Motodemont; 500,062 and 1,000,037 faces; licence **Standard**; not downloadable on Sketchfab ("To download, find this model on FAB"). Includes the launcher vehicle — [Newa 01](https://sketchfab.com/3d-models/f2b4afe90eb54369b7b95aadfcf9b0ad); [Newa 02](https://sketchfab.com/3d-models/81ec6a33e6dd4928ac58f7a02a552580). **Unusable (Standard licence).**
- **Tunguska scan, real vehicle:** "Russian Weapons System – Tunguska, Balakliia" by SKEIRON, 9,386,196 faces, described as "a digitized model" of a destroyed Tunguska, made for a war-documentation archive funded by the Howard G. Buffett Foundation; no licence shown; not downloadable — [Skeiron Tunguska](https://sketchfab.com/3d-models/a648f177b1ae444ca3b59f596e917213). **Unusable (no licence / no download).**
- The CSIS account on Sketchfab (CSIS is a think tank, not a government body) has "MIM-104 Patriot Launcher" (676,286 faces, 2017) with no licence and download off — [csis Patriot launcher](https://sketchfab.com/3d-models/68f874853be6481db434ea4bf71bb5fa). **Unusable.**
- Sketchfab searches for "missile photogrammetry", "missile museum scan", "SAM launcher photogrammetry", "S-75 scan" and "anti-aircraft missile scan" turned up no museum scan of any listed missile under a CC licence. The scan-like results were other objects (e.g. a V2 rocket remnant, Cape Canaveral blockhouses, a nuclear missile launch console under CC BY-NC-SA) — [Sketchfab search API](https://api.sketchfab.com/v3/search?type=models&q=missile%20museum%20scan).

### Inferences
- For a CC0 or CC BY scan of a real Akash, SA-2, SA-3 or other listed missile, the likely route is to ask a museum (e.g. Indian Air Force Museum Palam, Polish or Czech military museums holding S-75/S-125 hardware, or the Smithsonian for its SA-7) to scan the object or license one. Nothing suitable is published now.

### Gaps
- NASA 3D Resources and Europeana were not searched in this session. NASA's collection is focused on spacecraft, so a SAM there is unlikely, but this was not verified.
- Indian, Russian and Israeli museum portals were not checked for 3D content.

---

## What does Wikimedia Commons hold?

### Takeaway
Commons holds no 3D model of any listed missile. Its 3D support is STL only (no textures). A search of all STL files for "missile" or "rocket" returned only space launch vehicles.

### Cited Findings
- Commons API file search `missile filemime:application/sla` (STL) returned 2 files, both space launchers: [File:Atlas-Able.stl](https://commons.wikimedia.org/wiki/File:Atlas-Able.stl), [File:Thor-Able.stl](https://commons.wikimedia.org/wiki/File:Thor-Able.stl). A "rocket" STL search returned 13 files, all space launchers, toys or unrelated objects (e.g. N1, Falcon 9, Titan-IV, Long March 2F) — [Commons API search](https://commons.wikimedia.org/w/api.php?action=query&list=search&srsearch=rocket%20filemime:application/sla&srnamespace=6).
- STL searches for "Patriot" and for "S-75 OR S-125 OR Igla OR Kub OR Osa" returned 0 files, and a glTF-mime search for "missile" returned 0 — [Commons API search](https://commons.wikimedia.org/w/api.php?action=query&list=search&srsearch=missile%20filemime:application/sla&srnamespace=6).
- Commons supports only STL for 3D. The feature launched in February 2018 — [MediaWiki Extension:3D](https://www.mediawiki.org/wiki/Extension:3D); [InfoDocket, 2018](https://www.infodocket.com/2018/02/22/new-feature-wikimedia-commons-now-allow-uploads-of-3d-models/). The glTF support request is still open — [Phabricator T246901](https://phabricator.wikimedia.org/T246901). A Community Wishlist item for full-colour 3D was still collecting support in December 2025 — [Meta wishlist](https://meta.wikimedia.org/wiki/Community_Wishlist/Wishes/Support_full_colour_3D_models_on_Wikimedia_projects).
- A category search for "3D models of weapons" returned, among others, "Category:DRDO ASMI" and "Category:EL/M-2084". These are a DRDO submachine gun and an IAI/Elta radar, not missiles — [Commons category search](https://commons.wikimedia.org/w/api.php?action=query&list=search&srsearch=3D%20models%20of%20weapons&srnamespace=14).

### Inferences
- The project's brief assumed Commons accepts glTF. It currently does not, so Commons could only host an untextured STL of any model the project commissions.

### Gaps
- Commons returned HTTP 429 (rate limit) before the contents of "Category:3D models of weapons" and "Category:3D models of military equipment" could be listed, so a stray SAM STL filed only by category, with no "missile" text, cannot be fully ruled out.

---

## What is on Sketchfab under CC licences for each missile?

### Takeaway
Sketchfab is the only source with downloadable CC BY candidates. About 35 CC BY models cover 15 of the 25 listed missiles or systems, but almost all are game assets with no stated reference, and many CC BY uploads are invalid game rips. **Nothing was found** for Trishul, QRSAM, VL-SRSAM, VSHORADS, SA-N-1/V-600 (as such), 5V27 (as such), standalone 48N6/40N6, Shtil (naval), Barak-1, Derby or Sea Cat. Python-5 and Aster 15 exist only under Editorial (unusable).

All rows below come from the model's Sketchfab record (URL in column 2). "Formats" for every downloadable Sketchfab model are the auto-converted glTF, GLB and USDZ plus the uploader's original "source" archive. "GLB" is the size of the GLB archive. "Faces" is Sketchfab's face count. Every Sketchfab download needs a free Sketchfab account (platform behaviour; not re-checked on each page). "Scan?" is "hand-made" unless the page says it is a scan.

### Candidate table (CC BY and downloadable unless noted)

| Missile | Model page | Author (username / display) | Licence as stated | Faces / GLB | Scan or hand-made; claimed reference | Launcher/vehicle? | Page-visible problems | Verdict |
|---|---|---|---|---|---|---|---|---|
| Akash | [Akash-missile-5@R7](https://sketchfab.com/3d-models/040e8de128a042309a27ce8fcc43df31) | darthbollen | CC Attribution | 17,628 / 0.61 MB | Hand-made; no description or reference (2017) | Not stated | No description at all | Usable with caveats: needs a visual check against photos |
| Akash | [Akash Air defence](https://sketchfab.com/3d-models/9203b581632f49db9ebceee61ad4d51c) | UttamChejara | CC Attribution | 1,941,943 / 102.23 MB | Hand-made; generic system text, no reference (2026-09) | Yes (tagged military-vehicle) | Very heavy for the web; needs decimation | Usable with caveats |
| Akash | [akash air defence system](https://sketchfab.com/3d-models/2a639a7f406a42a7a742986d98082dc4) | Chenzoss | CC Attribution | 119,998 / 13.99 MB | No description beyond the title | Likely system | See "Chenzoss pattern" below | Low confidence |
| SAMAR (R-73 airframe) | [R-73 Vympel](https://sketchfab.com/3d-models/84000c961dd64dc0b4ff276dbe5b134b) | Jeyhun1985 | CC Attribution | 345,040 / 13.98 MB | "R-73 Vympel air-to-air missile (USSR/Russia)."; no reference | Missile only | Same uploader posts War Thunder rips (Buk-M3, Osa-AKM, F-16C), so provenance is uncertain | Caution: confirm with the author |
| SAMAR (R-73) | [Game Ready R-73](https://sketchfab.com/3d-models/00e9be4be4d447a7963eae1fa4ab5cb9) | jokesforboats / SydneeFlop | CC Attribution | 6,914 / 1.36 MB | "a Russian R-73 AA-11 Archer. Game ready." | Missile only | None stated | Usable with caveats |
| SAMAR (R-73) | [r-73](https://sketchfab.com/3d-models/e6fd720506094589b7be7403913221e1) | stepa-2280458 | CC Attribution | 9,872 / 0.76 MB | No description | Missile only | No description | Usable with caveats |
| SAMAR (R-73 and others) | [Simple GameReady Weapons for Fighter Jet Games](https://sketchfab.com/3d-models/4c231dda5e8a4db39c2f53c3e16f57e9) | ekmekarasikodlamaytb | CC Attribution | 19,464 / 4.59 MB | Author: "the models are not very accurate/realistic" | Pack | Self-declared inaccurate | Not recommended |
| SAMAR (R-27 airframe) | [R-27 missile](https://sketchfab.com/3d-models/591da8c5de134ebab061cf98dcb4f077) | nitfright | CC Attribution | 2,512 / 0.09 MB | "the russian R-27 long-range air to air missile"; tag "noaiused" | Missile only | Very low poly | Usable as a placeholder |
| SAMAR (R-27ET) | [cart with "R-27ET" A-A soviet missiles](https://sketchfab.com/3d-models/fadb1f9ef8cd4425aeada7d918255200) | Tiltow | CC Attribution | 8,250 / 1.94 MB | Reference images linked on the page (imgur) | Ground loading cart | Low poly | Usable with caveats |
| SAMAR (R-27) | [R-27-2023](https://sketchfab.com/3d-models/588bf9a36e1f4122986817bdaa8f2e1e) | darpalmyra / DAR PALMYRA ENGINEERING CONSULTANT | CC Attribution | 12,066 / 1.3 MB | No description | Missile only | Variant (R/T/ET/EM) not stated | Usable with caveats |
| V-750 (SA-2) | [S-75 Volkhov launcher SM-90 with 5Ya23 missile](https://sketchfab.com/3d-models/69a6b347d2ff4f4e921bf9a4ac6cad0e) | xFORTUNAx | CC Attribution | 59,961 / 83.37 MB | "Built from scratch in Blender from reference photos"; "Real-world scale (length 9.01 m…)"; made for the game "Air Superiority" | Yes, SM-90 launcher | "Markings are made up"; the missile is the later 5Ya23 (S-75M3), not V-750 | Best SA-2 candidate; check differences between the V-750 and 5Ya23 airframes |
| V-750 (SA-2) | [SAM S-75 "Dvina"](https://sketchfab.com/3d-models/ed7d4831832d499482a6aa9620a858e4) | manyakasia | CC Attribution | 8,066 / 7.89 MB | "3D model of soviet SAM S-75 "Dvina"."; no reference | Yes (tagged rocketlauncher) | Low poly; "rusty" texture | Usable with caveats |
| 5V27 (SA-3) | [ЗРК С-125 «Нева» / SAM S-125 "Neva"](https://sketchfab.com/3d-models/4482f05be23b49099c2cf553a2f38dcd) | mishauriku2008 / teanid | CC Attribution | 192,126 / 9.52 MB | Blender (tag); no reference; missile variant not stated | Yes, system | Not stated whether the missiles are 5V24 or 5V27 | Usable with caveats |
| V-600 / 5V24 (SA-3, and SA-N-1 family) | [SA3](https://sketchfab.com/3d-models/8d893bb0e58e4ace9874710b97223b48) | desertfox2 / DesertFox | CC Attribution | 4,024 / 0.26 MB | Description names "5V24 (V-600) missiles" | Probably launcher plus missiles | Very low poly | Placeholder only |
| 3M9 (SA-6) | [2K12 Kub](https://sketchfab.com/3d-models/4e2e8506c9e546b3b7da1554db8185bc) | ultrakill / UltraKill | CC Attribution | 9,354 / 2.0 MB | No description (2013; tagged staffpicks) | Yes, vehicle | An identical-face-count copy by brunob (2014, no download) exists, [here](https://sketchfab.com/3d-models/112f883cb8f648feb898527db2789cde); ultrakill's is the earlier upload | Usable with caveats |
| 9M33 / SA-N-4 (4K33) | [ZIF-122 & 4K33 Osa-M Missile](https://sketchfab.com/3d-models/5cd6b3ec8b9d4e798f662dd9aefefb43) | ArtBlender / Art Blender | CC Attribution | 7,386 / 0.42 MB | Made "to make an aircraft carrier"; no reference | Yes, ZIF-122 naval launcher | Author: "the missile seems to have been slightly deformed" | Usable with caveats (the only SA-N-4 model) |
| 9M311 (Tunguska) | [Rocket 9М311](https://sketchfab.com/3d-models/862ec8f015d84517aa1cb461e7bc1b08) | pravda2033 / Pravda | CC Attribution | 288 / 0.04 MB | "An example of the Soviet model of the 9M311 Rocket for your game" | Missile only | 288 faces, very crude | Placeholder only |
| Tunguska system | [2K22 Tunguska](https://sketchfab.com/3d-models/54ff4d655755473d99eab1ccc7eb6bfc) | usedm | CC Attribution | 37,290 / 7.64 MB | Game asset; no reference | Yes, vehicle | None stated | Usable with caveats |
| Tunguska system | [ZPRK 2S6 \| High-Quality model](https://sketchfab.com/3d-models/6abda21a837e4663a8d84d35efec4926) | scout. / Scout | CC Attribution | 218,306 / 13.94 MB | No description | Yes, vehicle | Provenance unstated | Caution |
| Tunguska system | [Low poly 2k22 Tunguska](https://sketchfab.com/3d-models/0bea108df2434f779418e51af9597f5b) | S1Priv / SIpriv | CC Attribution | 29,144 / 1.91 MB | Made in Blockbench, pixel-art style (tags) | Yes | Stylised, not realistic | Stylised use only |
| 9M37 (SA-13) | [Strela-10 SAM (9A35 on MT-LB)](https://sketchfab.com/3d-models/cc7b0e4c13d3490bbc6c5acdd735b422) | xFORTUNAx | CC Attribution | 175,686 / 28.71 MB | "Built from scratch in Blender from reference photos"; real-world scale 6.47 m | Yes, MT-LB with 4 missile containers | Missiles are inside containers, not exposed | Good launcher candidate |
| 9M37 (SA-13) | [MTLB Strela-10 (low-poly)](https://sketchfab.com/3d-models/bbc5ef74a6024739aa89d7e5bbd53f21) | ScurvyWoof | CC Attribution | 18,341 / 1.73 MB | Made for the Ancient Warfare 3 Workshop | Yes | Low poly | Usable with caveats |
| 48N6/40N6 (S-400) | [s-400](https://sketchfab.com/3d-models/3458009aa5df425f9bd3e1651709d54d) | sami1230 | CC Attribution | 1,065,775 / 51.47 MB | "HIGH POLY 3D MODEL OF UNTEXTURED S-400 MADE IN BLENDER" | Yes, truck/launcher | Untextured; very heavy; no separate missile | Usable with caveats (launcher only) |
| 48N6 (S-300/S-400 family) | [S-400 Launcher on MAZ-543 with 5V55R Missiles](https://sketchfab.com/3d-models/a174bb760614407c8af1e614cecf7457) | xFORTUNAx | CC Attribution | 278,250 / 36.45 MB | "Built from scratch in Blender from public reference drawings"; animated | Yes | Mislabelled: 5V55R is an S-300PS missile, and the MAZ-543 self-propelled launcher is S-300P-family, while the S-400 TEL is a semi-trailer (5P85TE2). It is not a 48N6/40N6 model. The page also shows a template glitch, "~NaNk triangles" | Usable only as "S-300PS launcher" |
| S-300 family | [S-300 5P85 Launcher with 9M83 Missiles](https://sketchfab.com/3d-models/da2204450fda471a949e4100e62e14a4) | xFORTUNAx | CC Attribution | 285,136 / 39.15 MB | "public reference drawings"; animated | Yes | Mismatch: 9M83 is the S-300V (tracked) missile, not used on the 5P85 | Not for 48N6 |
| S-300 family | [Lowpoly S300](https://sketchfab.com/3d-models/db81bd95b7a14ecf8e0be4e605681a7f) | S1Priv / SIpriv | CC Attribution | 24,028 / 1.69 MB | Blockbench, pixel-art (tags) | Yes | Stylised | Stylised use only |
| 9M317 (Shtil's land counterpart) | [Buk M3 Missile](https://sketchfab.com/3d-models/9309ded5439641ed8f5afa6fb6a5973e) | modelmakingfan / modelmakerfan10 | CC Attribution | 6,437 / 0.28 MB | "missile not best but decent of the 9K317M BUK-M3 missile" | Missile only | Self-described as rough; this is the 9M317M (Buk-M3), not the 9M317/9M317E fired by Shtil-1 | Placeholder only |
| 9M38/9M317 (Buk) | [BUK Missile System](https://sketchfab.com/3d-models/7663f9fca2ce485da8c0fafcf2d40d10) | azlan | CC Attribution | 49,002 / 6.27 MB | "Modeled in 3dsmax" (2017) | Yes, launcher vehicle | Variant not stated | Usable with caveats |
| Barak-8 | [Barak 8 air defence system](https://sketchfab.com/3d-models/663ee44ba3a54bb5ac5eb68e3a847f66) | ANIMATIONRO / ANIMator bhaiya | CC Attribution | 12,979 / 0.69 MB | "this is air defence system of india if you uce this so no worries you can uce this free" | System | Low poly; no reference | Usable with caveats |
| Barak-8 | [barak 8 air defence system](https://sketchfab.com/3d-models/2a027ce7ca664a50b8161b5240620f6d) | Chenzoss | CC Attribution | 119,998 / 12.67 MB | Title only | System | Chenzoss pattern | Low confidence |
| Python-5 / Derby (SPYDER) | [spyder air defense](https://sketchfab.com/3d-models/1e70db6dd2ef4ca78863f1ba9b562ecf) | Chenzoss | CC Attribution | 119,998 / 15.38 MB | Title only | System | Chenzoss pattern | Low confidence |
| Patriot | [MIM-104 Patriot Missile System](https://sketchfab.com/3d-models/163622db973542ffbf697490d1bc571f) | SnicksGameDevelopment | CC Attribution | 21,214 / 2.66 MB | "Feel free to use as long as credit is given!!" | Yes, truck/launcher | Low poly; PAC-2 or PAC-3 not stated | Usable with caveats |
| Patriot | [MIM-104 Patriot Surface-To-Air Missile (SAM)](https://sketchfab.com/3d-models/7a64d0af78514a159877edab1ab2bccb) | MirzaArrafiERV_45 / Muhamad Mirza Arrafi | CC Attribution | 13,649 / 2.72 MB | Generic multilingual description | Launcher (tags sam-launcher) | Low poly | Usable with caveats |
| Patriot | [MIM-104 Patriot Air Defense System](https://sketchfab.com/3d-models/95e1e402426f4ddcb543af7a0455cf05) | MirzaArrafiERV_45 | CC Attribution | 11,612 / 3.78 MB | Generic | System | Low poly | Usable with caveats |
| Patriot PAC-2 | [Patriot Launcher (MAN 8x8) with PAC-2 Missiles](https://sketchfab.com/3d-models/c02eb6f436074d62a6d24ac8dc79f04b) | xFORTUNAx | CC Attribution | 165,598 / 22.38 MB | "Built from scratch in Blender from public reference drawings"; "Simple PBR materials, no textures" | Yes, MAN 8x8 (European-style) launcher | "~NaNk triangles" glitch; not the US M983 HEMTT configuration | Usable with caveats |
| Patriot | [MIM-104 Patriot Air Defense System](https://sketchfab.com/3d-models/977f1f08a2014da99138a3364b7a56cd) | Chenzoss | CC Attribution | 119,997 / 14.26 MB | Title only | System | Chenzoss pattern | Low confidence |
| Aster 30 (SAMP/T) | [samp-t air defense system](https://sketchfab.com/3d-models/e5873e4c96a24c14a9ae6ac40d7d8696) (duplicate: [096f1bd3…](https://sketchfab.com/3d-models/096f1bd31fc646b9908d5f1d9b7e0d34)) | Chenzoss | CC Attribution | 119,999 / 14.77 MB | Title only | System | Chenzoss pattern | Low confidence |
| S-400 | [S-400 Triumf missile launcher truck](https://sketchfab.com/3d-models/c2631f0da36b49cda7d7f849b373283f) (duplicate: [0f630ad7…](https://sketchfab.com/3d-models/0f630ad76a32435f928a0512c2b4f71a)) | Chenzoss | CC Attribution | 120,000 / 14.54 MB | Title only | Truck | Chenzoss pattern | Low confidence |

**Chenzoss pattern (inference):** six unrelated systems by Chenzoss (Akash, Barak 8, SPYDER, Patriot, SAMP/T, S-400) all have 119,997–120,000 faces, were published in two batches (2025-06-18 and 2025-06-27), and have descriptions identical to their titles — [Akash](https://sketchfab.com/3d-models/2a639a7f406a42a7a742986d98082dc4); [Patriot](https://sketchfab.com/3d-models/977f1f08a2014da99138a3364b7a56cd); [S-400](https://sketchfab.com/3d-models/c2631f0da36b49cda7d7f849b373283f). A fixed ~120k face budget across different subjects is typical of automated image- or text-to-3D output. Treat these as unreferenced and likely inaccurate until checked visually.

**xFORTUNAx note:** the xFORTUNAx models (published 2026-10-28 to 2026-11-27) are the most detailed CC BY items. They claim real-world scale and reference photos or drawings, but they were made for the author's mobile game and contain labelling errors (above) — [S-75 Volkhov](https://sketchfab.com/3d-models/69a6b347d2ff4f4e921bf9a4ac6cad0e); [S-300 5P85](https://sketchfab.com/3d-models/da2204450fda471a949e4100e62e14a4). The same author's "9K338 Igla-S MANPADS and 9M342 missile" (15,156 faces, 2026-11-27) showed **no licence and no download** when checked — [Igla-S](https://sketchfab.com/3d-models/c6915db171ee4bcf8438074c3ddece91).

### Found but unusable (licence or provenance), by missile
- **Python-5:** "Rafael Python 5" by RubberMan, **Editorial**, no download — [link](https://sketchfab.com/3d-models/39b7715f773c4bdc8280f8bacebe5650).
- **Aster 15:** "Aster 15 Missile" by RubberMan, **Editorial**, no download — [link](https://sketchfab.com/3d-models/c2249f7bf7dd456da7c0e77d6bb06636). "Aster-30 Missile System" by youmeng: no licence, no download — [link](https://sketchfab.com/3d-models/210c55761f8448e1b9f26083433919d8).
- **Aster 30 / SAMP/T:** "SAMP/T Mamba SAM – French Army (WARNO mod)" by rran81, **Free Standard**, downloadable, 40,245 faces — [link](https://sketchfab.com/3d-models/c261b0c9b9ca4a5f9e8df569f9e294a4). "Italian FSAF SAMP/T (War Thunder)" and "FR FSAF SAMP/T (Mamba) (War Thunder)" by KojfDiscord, labelled CC BY but game rips — [IT](https://sketchfab.com/3d-models/af579ca1ac8f47f4953c4f986bac8f0d), [FR](https://sketchfab.com/3d-models/c730d01e6e784a1dad0f978c6d4eb714).
- **PAC-3:** "PAC-3 Missile" by RubberMan, **Editorial**, no download — [link](https://sketchfab.com/3d-models/4104c87c7cb5478f974745b20dd83b7a). "MIM-104F PAC-3 MSE Missile" by visualmotion: no licence, no download — [link](https://sketchfab.com/3d-models/2e38fedee69446018e516eacbb9b3a19). "MIM-104 Patriot Launcher – US Army (WARNO mod)" by rran81, **Free Standard** — [link](https://sketchfab.com/3d-models/f30ef54c005a4677a8694c34a2d3a5a1). "MIM-104 Patriot" by jeandiz, **Standard** — [link](https://sketchfab.com/3d-models/5aa6d27d22274a7aac54ed7cc0eee7c7).
- **HQ-9:** "Chinese HQ-9" by 42manako, labelled CC Attribution, but the description says "Not my model." — [link](https://sketchfab.com/3d-models/246c635701c0421ca02e67202a6494e9). **Unusable (provenance).** It is the only HQ-9 found.
- **S-400:** "S-400 Triumf SAM system" by 42manako, **CC BY-NC**, "Not my model." — [link](https://sketchfab.com/3d-models/1a109bdd906149249dce0a18cdfbe708). "S-400 Triumf TEL – Russian Army (WARNO mod)" by rran81, **Free Standard**, 5P85TE2 semi-trailer with canisters — [link](https://sketchfab.com/3d-models/c7431d16f35f460f824d147924bb724c). "S-400 BAZ-6402 (SA-21 Growler)" by niktord22, **Standard** — [link](https://sketchfab.com/3d-models/23fb4a01d7524d62bbb2d71d3e8f39d3).
- **9M317 / Shtil family:** "9M317ME missile (FBX)", "(BLENDER)" and "9M317 BUK-M3" by Jeyhun1985: no licence, no download — [9M317ME](https://sketchfab.com/3d-models/d9da54b9a64e4d73bfe21342697ebea6), [9M317](https://sketchfab.com/3d-models/de0c994e1e354d9a9e6a77857ea331e1). "9M317" by Frazzle: no licence — [link](https://sketchfab.com/3d-models/d3cccb0a3da945c6b025527f1c018764). "Buk-M3 9K317 SAM" by Jeyhun1985, CC BY label but "from War Thunder" — [link](https://sketchfab.com/3d-models/923878eda87a4b28bae10799023086c5). "Buk-M3 SAM TELAR (WARNO mod)" by rran81, **Free Standard** — [link](https://sketchfab.com/3d-models/c7c46493b92a4ff080edd24b5b5d2efc). Nothing naval (Shtil, 3S90 launcher) was found.
- **SA-8 Osa:** three 42manako Osa variants are **CC BY-NC** and "ripped from Wargame: Red Dragon" — [Osa](https://sketchfab.com/3d-models/6d3a68d0b0d441ad881af1bd6d6486b5). "Osa-AKM SAM system" by Jeyhun1985 is labelled CC BY but "form War Thunder" — [link](https://sketchfab.com/3d-models/485a4207e55545188e93bef5f1e2413f).
- **Tunguska:** "2S6 Tunguska (War Thunder)" by KojfDiscord (rip) — [link](https://sketchfab.com/3d-models/dd5c6c0b5497401daf222c57a22f6c23); "Ukrainian 2S6 Tunguska" by 42manako, "a retexture of War Thunder's 2S6" — [link](https://sketchfab.com/3d-models/bc4f794b07bd4916bd3400ac6d40fe64); "ZPRK 2K22 Tunguska" by Karosio, **CC BY-NC-SA** — [link](https://sketchfab.com/3d-models/0527201d3e274afa9c12d75979338c33).
- **SA-13:** "9K35 Strela-10 (SA-13 Gopher)" by 42manako, **CC BY-NC**, "ripped from Combat Mission: Black Sea" — [link](https://sketchfab.com/3d-models/447cc310cdc24f6e88341e1fee41aa0e).
- **SA-2 / SA-3 / SA-6 support items:** 42manako's PR-11AM (S-75 transloader), SNR-125 radar and 1S91 radar credit the model to "Archedyne", and the 9T217B (Osa) says "Not my model" — [PR-11AM](https://sketchfab.com/3d-models/109b3edc0b244a4fb7c6f7c6e26ea62d), [SNR-125](https://sketchfab.com/3d-models/54440aecde394e109ff96186c925ae47). "S-75 5YA23 (SA-2 Guideline)" by niktord22, **Editorial** — [link](https://sketchfab.com/3d-models/70190e9aca564b5bab683d5becaefe77). "S-125 Missile" by AtlanticDragon: no licence, no download — [link](https://sketchfab.com/3d-models/f6047700afd14748b5f42b9f1c9f7849).

### No match found on Sketchfab (searched)
- Trishul (only Hindu trident objects), QRSAM, VL-SRSAM / SRSAM, VSHORADS, "SAMAR" — [Sketchfab search API](https://api.sketchfab.com/v3/search?type=models&q=Trishul). A "DRDO missile" search found the Astra air-to-air missile (FireIceBox, CC BY, 41,408 faces) and Agni models, but no DRDO SAMs — [Astra](https://sketchfab.com/3d-models/abc0a45f29004721acad42176f7b0a18).
- SA-N-1 "Volna": results were radios and furniture only. 5V27 / V-601: nothing — [Sketchfab search API](https://api.sketchfab.com/v3/search?type=models&q=Volna).
- 48N6 / 40N6 as standalone missiles: nothing — [Sketchfab search API](https://api.sketchfab.com/v3/search?type=models&q=48N6).
- Barak-1: results were F-16 "Barak" aircraft and Polish "barak" (barracks) buildings — [Sketchfab search API](https://api.sketchfab.com/v3/search?type=models&q=Barak%201).
- Derby / I-Derby: nothing relevant. Sea Cat / Seacat / Tigercat: nothing relevant — [Sketchfab search API](https://api.sketchfab.com/v3/search?type=models&q=Seacat).
- Igla / Igla-1 / Igla-S: no CC-licensed downloadable model. The only one, xFORTUNAx's Igla-S, has no licence or download. Note that 9K333 Verba, Igla's successor and not on the list, has CC BY models — [Verba by s-k_2005](https://sketchfab.com/3d-models/d7e05be0f5384e93a96ca47d84f1da07).

### Inferences
- Coverage is better for Soviet/Russian systems because of wargame and mod communities. Indian systems (Trishul, QRSAM, VL-SRSAM, VSHORADS) have no models at all. The two Akash models with real content have no stated reference.
- Missile-only CC BY models (as opposed to whole systems) exist only for R-73, R-27, 9M311 (crude), 4K33 Osa-M (naval 9M33 equivalent) and 9M317M (rough). For most listed missiles the project would have to extract the missile from a launcher model or build its own.

### Gaps
- No model was opened in a viewer, so fin count, wing planform, canard and booster configuration, and proportions were not verified for any candidate. Each "usable with caveats" row needs a human visual check against reference photos before use.
- Sketchfab's API label "CC Attribution" does not give the licence version. The version (Sketchfab currently uses CC BY 4.0) was not confirmed on each page.
- The "source" archive format (e.g. .blend, .fbx, .obj) is not listed in the API record and was not checked.

---

## Are there CC0 or CC BY models on other repositories (Thingiverse, Printables, Cults3D, Free3D, TurboSquid, MakerWorld, MyMiniFactory)?

### Takeaway
A few printable models for these missiles exist on Printables, MakerWorld, MyMiniFactory and Thingiverse mirrors. Their licences could not be confirmed because Printables and MakerWorld blocked automated reading (HTTP 403). CGTrader and some MyMiniFactory items are paid. Nothing confirmed CC0 or CC BY was found outside Sketchfab.

### Cited Findings
- Printables: "Patriot launcher", described as a small-scale MIM-104 launcher for wargaming — [Printables 814695](https://www.printables.com/model/814695-patriot-launcher); "Ultimate missile collection", which includes PAC-3 CRI and PAC-3 MSE — [Printables 1104599](https://www.printables.com/model/1104599-ultimate-missile-collection); an S-75 "illustration" relief print — [Printables 1197836](https://www.printables.com/model/1197836-s-75-dvina-air-defence-system-illustration). Licence for all three not readable (403 to automated fetch).
- MakerWorld: "9K38 Igla display model", described as a non-functional display replica — [MakerWorld 3337807](https://makerworld.com/de/models/3337807-9k38-igla-display-model). Search results also described MakerWorld PAC-3 MSE and PAC-2 (1:28) replicas, but the result list did not say which URL is which (candidates include [596781](https://makerworld.com/models/596781), [2515691](https://makerworld.com/models/2515691), [736798](https://makerworld.com/en/models/736798) and [804519](https://makerworld.com/models/804519)). Licences not readable (403).
- MyMiniFactory: "S-75 Dvina SA-2 Guideline SAM air defence missile system" — [MyMiniFactory 295304](https://www.myminifactory.com/fr/object/3d-print-s-75-dvina-sa-2-guideline-sam-air-defence-missile-system-soviet-union-communism-red-army-military-russia-cold-era-war-295304); "S-125 Neva Pechora SA-3 Goa SAM missiles truck", listed at $8.90 (paid) — [MyMiniFactory 295303](https://www.myminifactory.com/fr/object/3d-print-s-125-neva-pechora-sa-3-goa-sam-missiles-truck-soviet-union-communism-red-army-military-russia-cold-era-war-295303).
- Thingiverse: a "2K12 Kub (SA6)" printable model is mirrored on STLFinder — [STLFinder](https://stlfinder.com/model/2k12-kub-sa6-7XzEZ87F/1447906). Licence not verified on Thingiverse itself.
- CGTrader lists paid SA-2/S-75 and Patriot models — [CGTrader SA-2 Guideline](https://www.cgtrader.com/3d-models/military/rocketry/sa-2-guideline); [CGTrader MIM-104 PAC-3](https://www.cgtrader.com/3d-models/vehicle/military-vehicle/mim-104-patriot-pac-3). These are paid royalty-free licences, unusable for redistribution.

### Inferences
- Printables and MakerWorld default to licences such as "Standard Digital File License" or CC BY-NC variants. Each page must be checked by hand. Assume unusable until a CC BY or CC0 label is confirmed on the page.
- Printable (3D-print) models are usually simplified and scaled for printing (thickened fins, flat bases), so even if licensed CC BY they would need clean-up for an accurate web exterior.

### Gaps
- Licences for the Printables, MakerWorld and Thingiverse items above were not read (403 blocks; a direct API query was not permitted in this session).
- Cults3D, Free3D and TurboSquid free items were not searched individually. Their free tiers commonly carry "personal use" or royalty-free-not-redistributable terms, but this was not verified per item.

---

## Which candidates are good enough for a public, non-commercial educational website that must credit authors and only uses redistributable licences?

### Takeaway
No candidate is ready to use without a visual accuracy check. The strongest openly licensed (CC BY, author appears to be the creator) starting points are listed below, mostly for launchers or vehicles rather than the bare missile. For 10 of the 25 listed items there is no usable open model, and the project would need to build its own.

### Cited Findings (shortlist; all CC Attribution and downloadable per their Sketchfab records)
- **SA-2 / V-750:** xFORTUNAx "S-75 Volkhov launcher SM-90 with 5Ya23 missile" (reference photos claimed, real-world scale, but a 5Ya23 rather than V-750 missile and made-up markings) — [link](https://sketchfab.com/3d-models/69a6b347d2ff4f4e921bf9a4ac6cad0e). Backup: manyakasia "SAM S-75 Dvina" — [link](https://sketchfab.com/3d-models/ed7d4831832d499482a6aa9620a858e4).
- **SA-3 / 5V27 (and V-600 family):** mishauriku2008 "S-125 Neva", 192k faces — [link](https://sketchfab.com/3d-models/4482f05be23b49099c2cf553a2f38dcd).
- **SA-6 / 3M9:** ultrakill "2K12 Kub" (2013) — [link](https://sketchfab.com/3d-models/4e2e8506c9e546b3b7da1554db8185bc).
- **SA-N-4 / 9M33 (naval 4K33):** ArtBlender "ZIF-122 & 4K33 Osa-M Missile"; the author notes slight deformation — [link](https://sketchfab.com/3d-models/5cd6b3ec8b9d4e798f662dd9aefefb43).
- **SA-13 / 9M37 (launcher only):** xFORTUNAx "Strela-10 SAM (9A35 on MT-LB)" — [link](https://sketchfab.com/3d-models/cc7b0e4c13d3490bbc6c5acdd735b422).
- **Tunguska (vehicle):** usedm "2K22 Tunguska" — [link](https://sketchfab.com/3d-models/54ff4d655755473d99eab1ccc7eb6bfc). The 9M311 missile model is only a 288-face placeholder — [link](https://sketchfab.com/3d-models/862ec8f015d84517aa1cb461e7bc1b08).
- **SAMAR (R-73 / R-27 airframes):** jokesforboats "Game Ready R-73" — [link](https://sketchfab.com/3d-models/00e9be4be4d447a7963eae1fa4ab5cb9); Tiltow "R-27ET" cart (reference images linked) — [link](https://sketchfab.com/3d-models/fadb1f9ef8cd4425aeada7d918255200). Neither includes a SAMAR ground launcher.
- **Patriot:** SnicksGameDevelopment "MIM-104 Patriot Missile System" (explicit "use as long as credit is given") — [link](https://sketchfab.com/3d-models/163622db973542ffbf697490d1bc571f); xFORTUNAx PAC-2 on a MAN 8x8 (untextured) — [link](https://sketchfab.com/3d-models/c02eb6f436074d62a6d24ac8dc79f04b).
- **Akash:** darthbollen "Akash-missile-5@R7" (missile, 17.6k faces, no description) — [link](https://sketchfab.com/3d-models/040e8de128a042309a27ce8fcc43df31); UttamChejara "Akash Air defence" (system, 1.94M faces, needs decimation) — [link](https://sketchfab.com/3d-models/9203b581632f49db9ebceee61ad4d51c).
- **Barak-8:** ANIMATIONRO "Barak 8 air defence system" (low poly, no reference) — [link](https://sketchfab.com/3d-models/663ee44ba3a54bb5ac5eb68e3a847f66).
- **S-400 (launcher only):** sami1230 "s-400" (untextured, 1.07M faces) — [link](https://sketchfab.com/3d-models/3458009aa5df425f9bd3e1651709d54d).

### Inferences
- **No usable open model:** Trishul, QRSAM, VL-SRSAM, VSHORADS, Igla / Igla-1 / Igla-S, standalone 48N6 / 40N6, 9M317 for Shtil (only the rough Buk-M3 9M317M exists), Barak-1, Python-5, Derby, Sea Cat, Aster 15 / 30 (only Free Standard, Editorial, rips or Chenzoss), HQ-9 (only a "Not my model" upload), and SA-N-1 as such.
- **Required credit format (CC BY):** model title, author name with link to the Sketchfab profile, link to the model page, "CC BY" with a licence link, and a note of any changes (e.g. decimation, re-texturing).
- **Risk ranking:** (1) xFORTUNAx, ultrakill, mishauriku2008, ArtBlender and SnicksGameDevelopment show the clearest signs of original authorship. (2) Accounts that also post game rips (Jeyhun1985, 42manako, KojfDiscord) should be avoided, or the author contacted, even for CC BY items. (3) Chenzoss items are low confidence.
- Given the accuracy requirement, the project's own procedural 3D exhibits are likely to be more accurate than most of these CC BY game assets for the missile bodies. The open models are most useful as launcher or vehicle context.

### Gaps
- Accuracy against photographs (fin count, wing shape, booster or sustainer split) was not checked for any shortlisted model. That needs a manual pass in each model's Sketchfab viewer.
- Whether each CC BY uploader really created the model cannot be confirmed from the page. Only explicit statements ("Not my model", "ripped", "from War Thunder") were used to exclude items.
