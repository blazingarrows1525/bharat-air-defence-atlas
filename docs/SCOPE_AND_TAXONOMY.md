# Scope, Taxonomy, and Verification Rules (`SCOPE_AND_TAXONOMY.md`)

- **Owner:** Air-Defence Systems Domain Researcher / Data Architect
- **Version:** 1.0.0
- **Status:** Accepted Baseline (Phase 1)
- **Last Updated:** 2026-11-28
- **Dependencies:** [PROJECT_CHARTER.md](./PROJECT_CHARTER.md), [RESEARCH_METHODOLOGY.md](./RESEARCH_METHODOLOGY.md)

---

## 1. Working Definition of an Indian SAM Record

A **Surface-to-Air Missile (SAM) record** represents a guided missile weapon system intended to be launched from a ground or naval surface platform to engage aerial targets and historically operated, ordered, licensed-produced, co-developed, indigenously developed, trialled, or formally proposed in the Indian air-defence context.

The data model strictly separates:
- **System Family** (e.g., `Akash`, `Barak`, `Pechora / S-125`)
- **System / Programme** (e.g., `Akash Weapon System`)
- **Variant** (e.g., `Akash Mk-1`, `Akash-1S`, `Akash Prime`, `Akash-NG`)
- **Subsystems** (`Missile`, `Launcher`, `Sensor`, `FireControlComponent`, `CommandAndControlSystem`)
- **Service Operator & Platform** (`Indian Air Force`, `Indian Army`, `Indian Navy`; wheeled HMV, tracked chassis, warship fit, fixed/transportable battery)

## 2. Multi-Axis Role Taxonomy

Role bands are editorial classifications only and never imply verified range specs unless separately cited:

| Taxonomy Code | Category Label | Notes |
|---|---|---|
| `manpads` | Land-based Man-Portable Air-Defence System (MANPADS) | Shoulder-fired or tripod-portable VSHORAD. |
| `vehicle_vshorad` | Vehicle-Mounted Very-Short-Range System | Short-range IR/CLOS vehicular SAM. |
| `sr_point_sam` | Short-Range Point-Defence SAM | Fixed/semi-mobile point or airfield defence. |
| `sr_mobile_qrsam` | Short-Range Mobile / Quick-Reaction SAM | Mechanized column or rapid-reaction tactical SAM. |
| `mr_area_sam` | Medium-Range Area-Defence SAM | Medium-range theatre / VAPA defence. |
| `lr_area_sam` | Long-Range Area-Defence SAM | Long-range strategic/wide-area air defence. |
| `naval_point_sam` | Shipborne Point-Defence SAM | Close-in warship point defence. |
| `naval_area_sam` | Shipborne Local / Area-Defence SAM | Fleet/task-group medium/long-range naval SAM. |
| `gun_missile_hybrid` | Gun-Missile Hybrid Air-Defence System | Explicitly marked hybrid (e.g., `2K22 Tunguska`). |
| `air_to_air_adapted` | Surface-Launched Air-to-Air Adaptation | Explicitly separated adaptation (e.g., `SAMAR`). |

## 3. Programme and Acquisition Status Vocabulary

Milestones (`approval`, `contract`, `development`, `first_flight`, `user_trial`, `delivery`, `induction`, `upgrade`, `export`, `retirement`, `closure`) are tracked separately from overall programme status:

- `imported_inducted`
- `imported_delivered_unconfirmed_induction`
- `licensed_produced`
- `co_developed`
- `indigenous_inducted`
- `prototype_demonstrator`
- `tested_not_inducted`
- `cancelled_closed`
- `retired`
- `approved_pending_delivery`
- `under_development_trial`
- `reported_unconfirmed`
- `unverified_candidate` (default holding state before researcher + verifier approval)

## 4. Adjacent Systems (Excluded from Core SAM Catalogue, Covered in Conceptual Architecture)

To preserve taxonomic integrity, the following are tracked in contextual explainers or [EXCLUSIONS.md](./EXCLUSIONS.md) rather than merged into the conventional SAM inventory:
1. Strategic Ballistic Missile Defence (`PAD`, `AAD`, `BMD Phase-II`)
2. Unmodified Air-to-Air Missiles (`Astra`, `R-73` standalone air-launched, `MICA`, `Python-5`/`Derby` when air-launched — note that `SPYDER` and `SAMAR` are SAM systems *using* adapted/derived missiles)
3. Anti-Tank Guided Missiles (`Nag`, `Helina`), Anti-Ship / Cruise / Ballistic Missiles (`BrahMos`, `Prithvi`, `Agni`), ASAT (`Mission Shakti`)
4. Anti-aircraft gun-only systems (`L/70`, `ZSU-23-4 Shilka`, `ZU-23-2`)
5. Standalone sensors and C2 networks (`IACCS`, `Akashteer`, `Rohini`, `Arudhra`, `MF-STAR`) — modelled as `Sensor` / `CommandAndControlSystem` entities, not SAMs
6. Electronic warfare, counter-UAS soft-kill, and Directed Energy Weapons (DEW — note `IADWS` combines QRSAM, VSHORADS, and DEW as an integrated architecture trial)
