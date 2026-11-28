# Copyright, Licensing, and Attribution Policy (`COPYRIGHT_AND_ATTRIBUTION.md`)

- **Owner:** Source-Verification Editor & 3D Technical Lead
- **Version:** 1.0.0
- **Status:** Accepted Baseline (Step 6 Complete)
- **Last Updated:** 2026-11-28
- **Dependencies:** [3D_ASSET_REGISTER.csv](../3D_ASSET_REGISTER.csv), [SOURCE_REGISTER.csv](../SOURCE_REGISTER.csv)

---

## 1. Platform Code & Original Compilation Licensing

- **Original Software Source Code:** Licensed under **MIT** (unless otherwise noted per package dependency).
- **Original Structured Research Compilation & Procedural 2D/3D Educational Assets:** Licensed under **CC BY 4.0** (attribution required to *Bharat Air Defence Atlas* and the original underlying public sources).

## 2. Third-Party Source Material & Fair Quotation

- All external government publications (PIB, DDPMoD, Parliament replies, CAG reports), DPSU product records (BDL, BEL), and secondary news articles remain the property/jurisdiction of their respective publishers.
- The platform stores **bibliographic metadata, canonical outbound URLs, page/paragraph locators, and brief supporting factual excerpts** strictly for verification and citation transparency — never full copyrighted article bodies or paywalled PDFs.
- External websites checked during research that returned access blocks (e.g., `britishmuseum.org` HTTP `403`, or sites requiring login/paywalls) are not scraped or bypassed.

## 3. 3D & Visual Asset Provenance

- Every 3D model and 2D illustration must have an approved entry in [3D_ASSET_REGISTER.csv](../3D_ASSET_REGISTER.csv) documenting origin, licence, creator, and accuracy status before rendering on public pages.
- Release 1–6 deliver exclusively **in-house procedural CC BY 4.0 exterior 3D/2D geometries** (`docs/3D_ASSET_REGISTER.csv`), avoiding unvetted third-party `.glb` copyright risks.
- **ML Research Lab Dataset Policy (`MODEL_CARD_SLICE6.md`):** Offline silhouette classification and `dHash` near-duplicate prototypes (`scripts/ml_research_lab.py`) train exclusively on synthetic procedural PIL geometric renders (CC BY 4.0), never scraping or ingesting copyrighted third-party press photography as model training data.
