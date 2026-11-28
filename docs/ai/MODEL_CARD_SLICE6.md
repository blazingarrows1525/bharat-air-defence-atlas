# ML Research Lab Model Card (`MODEL_CARD_SLICE6.md`)

- **Model ID:** `atlas-procedural-silhouette-mlp-v1`
- **Task IDs:** `ml_task_documentary_silhouette_cls`, `ml_task_media_dhash_dedupe`
- **Release Tag:** `0.8.0-slice6` (`rel_2026_11_v6_slice6`)
- **Author:** AI / ML Research Lead
- **Last Verified Run:** `2026-11-29` (`data/seed/ml_lab_report.json`)

---

## 1. Model & Pipeline Overview

| Field | Specification |
|---|---|
| **Architecture** | Deterministic 12-feature morphological descriptor + 2-layer PyTorch MLP (`12 -> 32 -> 5`, ReLU, `AdamW`) with closed-form NumPy linear ridge fallback when PyTorch is absent (`scripts/ml_research_lab.py`) |
| **Perceptual Hash Module** | 64-bit grayscale gradient difference hash (`dHash`, Hamming distance threshold `<= 12` bits) + normalized feature cosine similarity |
| **Random Seed & Split** | `SEED = 42`; stratified grouped split (`10` train / `4` eval per class -> `50` train / `20` held-out eval) |
| **Runtime Detection** | Automatic CUDA (`cuda:0 NVIDIA GeForce RTX 3060 Laptop GPU` observed locally) -> Apple MPS -> PyTorch CPU -> NumPy CPU deterministic fallback |
| **Pinned Observed Versions** | Python `3.10.11`, PyTorch `2.14.0+cu126`, NumPy `1.26.2`, Pillow `12.3.0`, scikit-learn `1.3.2` |
| **Licence** | Code under **MIT**; synthetic procedural renders under **CC BY 4.0** |

## 2. Training Data Governance & Rights Compliance (Section 12.5)

- Trained **100% on offline procedural geometric PIL silhouettes** generated programmatically across 5 coarse documentary categories (`missile_airframe`, `launcher_vehicle`, `radar_sensor`, `naval_vls`, `diagram_schematic`).
- **Zero copyrighted news photos, third-party scrapes, private uploads, or classified images** are used in training or validation.
- **Public Runtime Decoupling (Section 12.3):** The Next.js production server (`/research-lab`, `/api/v1/research-lab`) never depends on PyTorch or GPU hardware at request time; it reads only validated reproducible metadata (`data/seed/ml_lab_report.json`) paired with deterministic corpus audits.

## 3. Observed Metrics (`ml_lab_report.json`)

- **Held-Out Synthetic Silhouette Classification:** `100%` accuracy (`20 / 20` eval samples, diagonal 5×5 confusion matrix, precision `1.0` & recall `1.0` across all 5 classes).
- **Perceptual `dHash` Media Deduplication:** Precision `1.0`, Recall `1.0` across `10` paired comparisons (`near_duplicate` distances `0..2` bits vs distinct-class distances `18..36` bits).

## 4. Intended Uses, Prohibited Uses & Limitations

- **Intended Use:** Offline curation hints for broad documentary media category pre-tagging and near-duplicate triage prior to human curator review.
- **Prohibited Uses:**
  1. Zero autonomous approval of claims, media records, or glossary translations into the public SQLite/PostgreSQL corpus.
  2. Never infer specific missile system names, variant identities, operational readiness, or unit counts from images.
  3. Zero flight trajectory, seeker performance, guidance law, interception envelope, or tactical modeling.
- **Limitations:** Synthetic geometric abstraction scores do not transfer 1:1 to noisy historical black-and-white scans or cluttered open-air photographs without separate human-curated evaluation and rights clearance.
