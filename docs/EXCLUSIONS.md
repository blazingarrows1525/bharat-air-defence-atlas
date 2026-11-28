# Exclusions and Boundary Register (`EXCLUSIONS.md`)

- **Owner:** Air-Defence Systems Domain Researcher
- **Version:** 1.0.0
- **Status:** Accepted Baseline (Phase 2)
- **Last Updated:** 2026-11-28
- **Dependencies:** [SCOPE_AND_TAXONOMY.md](./SCOPE_AND_TAXONOMY.md), [SYSTEM_CANDIDATES.md](./SYSTEM_CANDIDATES.md)

---

## 1. Taxonomic Exclusions (Adjacent Capabilities Kept Separate)

Items below appear frequently alongside SAMs in public commentary or air-defence news, so this register explicitly documents why they are **excluded from the core SAM system catalogue** (though referenced in conceptual air-defence explainers):

| Item / Programme | Actual Category | Why Excluded from Core SAM Catalogue | Where Handled Instead |
|---|---|---|---|
| **Prithvi Air Defence (`PAD` / Pradyumna), `AAD` (Ashwin), `AD-1`, `BMD Phase-II`** | Strategic Ballistic Missile Defence (BMD) | Designed for exo-/endo-atmospheric anti-ballistic interception of SRBM/MRBM/5,000 km-class ballistic warheads (e.g., PIB `PRID=2035xxx` July 2024 Phase-II BMD test), rather than tactical/theatre surface-to-air anti-aircraft/cruise-missile defence. | Architecture explainer (`BMD vs SAM`) |
| **Astra (Mk-1/2/3), MICA, R-73 (air-launched), Python-5 / Derby (air-launched)** | Air-to-Air Missiles (AAMs) | Air-launched aircraft munitions. Note: **SPYDER** (uses Python-5/Derby ground-launched) and **SAMAR** (uses reconditioned air-to-air missiles in a ground launcher) are separate SAM adaptations and ARE tracked cleanly in `SYSTEM_CANDIDATES.md`. | Contextual lineage notes only |
| **Stinger (air-to-air / Apache ATAS)** | Helicopter air-to-air missile | Any procurement of Stinger for Apache helicopters is air-launched, not evidence of an Indian ground-launched MANPADS. | Guardrail rule (Section 3.6) |
| **Nag / Helina / Dhruvastra** | Anti-Tank Guided Missiles (ATGMs) | Surface-to-surface / air-to-surface armour-defeat weapons, unrelated to air defence. | Excluded completely |
| **BrahMos, Nirbhay, Prithvi, Agni** | Anti-ship, cruise, and surface-to-surface ballistic missiles | Offensive strike missiles, not air-defence interceptors. | Excluded completely |
| **Mission Shakti (`PDV Mk-II`)** | Anti-Satellite (ASAT) kinetic kill vehicle | Space-domain interceptor, not SAM. | Excluded completely |
| **Bofors L/70, ZSU-23-4 Shilka, ZU-23-2** | Anti-aircraft artillery (gun-only AAA) | Unguided/radar-directed gun systems without surface-to-air missiles. (Contrast `2K22 Tunguska`, which is a gun-missile hybrid.) | Architecture explainer (`Gun vs Hybrid vs SAM`) |
| **IACCS, Akashteer, Rajendra Radar, Rohini, Arudhra, MF-STAR** | Sensors and Command & Control (C2) networks | Crucial subsystems modelled as `Sensor` and `CommandAndControlSystem` entities linked to SAM batteries, never listed as standalone SAM missiles. | Subsystem tables & Industry graph |
| **Exhibition mock-ups / unsolicited OEM brochures** | Unconfirmed marketing exhibits | Presence at Aero India / DefExpo does not establish Indian procurement, trial, or induction. | Excluded unless primary Indian official procurement/trial record exists |
