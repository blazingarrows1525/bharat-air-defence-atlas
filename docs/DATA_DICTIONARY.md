# Data Dictionary and Relational Schema (`DATA_DICTIONARY.md`)

- **Owner:** Data Architect / Data Engineer
- **Version:** 1.1.0
- **Status:** Release 3 `v1.1.0` Synchronized
- **Last Updated:** 2026-11-29
- **Dependencies:** [SCOPE_AND_TAXONOMY.md](./SCOPE_AND_TAXONOMY.md), [RESEARCH_METHODOLOGY.md](./RESEARCH_METHODOLOGY.md), [ARCHITECTURE.md](./architecture/ARCHITECTURE.md)

---

## 1. Modeling Rules

1. **Normalized system of record:** Facts live in typed entities linked by explicit foreign keys and `Claim` -> `Evidence` -> `Source` provenance tables.
2. **Explicit Nulls:** Missing measurements remain SQL `NULL` (rendered as `Not publicly verified`), never `0`.
3. **Variant & Service Isolation:** `System`, `Variant`, and `Service` are distinct tables connected via `OperatorRelationship`.
4. **Release 1 Slice vs Full Schema:** All 26 Section 9.2 entities are defined below; Release 1 materializes the core read/citation/correction tables in SQLite (`node:sqlite` + FTS5), while Release 2–3 migrations add full multi-user RBAC and background ingestion queue tables in PostgreSQL + `pgvector`.

## 2. Domain Entities (26 Minimum Entities, Section 9.2)

| # | Entity | Primary Key | Key Columns & Relationships | Release 1 Materialized |
|---|---|---|---|---|
| 1 | `SystemFamily` | `family_id` | `name`, `origin_type`, `country_of_origin`, `summary` | Yes |
| 2 | `System` | `system_id` | `slug`, `family_id -> SystemFamily`, `name`, `aliases_json`, `taxonomy_category`, `programme_status`, `verification_status`, `atlas_scope` (`india_focus` / `global_comparator`), `country_of_origin`, `last_reviewed_at`, `reviewer` | Yes |
| 3 | `Variant` | `variant_id` | `system_id -> System`, `name`, `guidance_type`, `launcher_type`, `status`, `specs_json` (explicit unit/null objects) | Yes |
| 4 | `Missile` | `missile_id` | `variant_id -> Variant`, `designation`, `propulsion_summary`, `seeker_class`, `length_mm` (nullable), `mass_kg` (nullable) | Schema Ready (mapped in Variant specs for R1) |
| 5 | `Launcher` | `launcher_id` | `variant_id -> Variant`, `configuration`, `canisterized`, `mobility_class` | Schema Ready |
| 6 | `Sensor` | `sensor_id` | `name`, `sensor_role` (`surveillance`, `tracking`, `mfr`), `notes` | Yes (`subsystems`) |
| 7 | `FireControlComponent` | `fc_id` | `name`, `system_id -> System`, `component_type`, `notes` | Schema Ready |
| 8 | `CommandAndControlSystem` | `c2_id` | `name`, `scope`, `notes` | Yes (`subsystems`) |
| 9 | `Service` | `service_id` | `name` (`Indian Air Force`, `Indian Army`, `Indian Navy`), `short_name` | Yes |
| 10 | `OperatorRelationship` | `op_rel_id` | `system_id`, `variant_id`, `service_id`, `role_status`, `claim_id -> Claim` | Yes |
| 11 | `Platform` | `platform_id` | `category` (`high_mobility_vehicle`, `tracked_chassis`, `warship_class`, `fixed_non_sensitive`), `notes` (coarse non-sensitive resolution only) | Schema Ready |
| 12 | `Programme` | `programme_id` | `name` (e.g., `IGMDP`), `start_year`, `umbrella_agency` | Schema Ready |
| 13 | `Organisation` | `org_id` | `name`, `org_type` (`research_agency`, `dpsu`, `private_oem`, `foreign_oem`), `country` | Yes |
| 14 | `OrganisationRole` | `org_role_id` | `org_id -> Organisation`, `system_id -> System`, `edge_type`, `notes`, `claim_id -> Claim` | Yes |
| 15 | `Event` | `event_id` | `system_id`, `variant_id`, `service_id`, `event_type`, `event_date`, `date_precision`, `title`, `summary`, `evidence_status` | Yes |
| 16 | `Claim` | `claim_id` | `subject_id`, `variant_id`, `service_id`, `category`, `predicate`, `object_value`, `value_type`, `event_date`, `date_precision`, `evidence_status`, `confidence_rationale`, `review_status`, `reviewer`, `version` | Yes |
| 17 | `Evidence` | `evidence_id` | `claim_id -> Claim`, `source_id -> Source`, `locator`, `excerpt` | Yes |
| 18 | `Source` | `source_id` | `title`, `publisher`, `author`, `source_type`, `tier`, `canonical_url`, `publication_date`, `accessed_date`, `rights_status`, `syndication_group`, `notes` | Yes |
| 19 | `SourceSnapshot` | `snapshot_id` | `source_id -> Source`, `captured_at`, `content_hash`, `archive_url`, `http_status` | Schema Ready |
| 20 | `SourceRelationship` | `src_rel_id` | `from_source_id`, `to_source_id`, `relation_type` (`cites`, `syndicates`, `corroborates`, `supersedes`) | Schema Ready |
| 21 | `ExportRecord` | `export_id` | `system_id`, `variant_id`, `destination_country`, `approval_date`, `delivery_status`, `claim_id -> Claim` | Schema Ready (represented via Claims for R1) |
| 22 | `ProductionRecord` | `prod_id` | `system_id`, `org_id`, `contract_date`, `order_scope_note`, `claim_id -> Claim` | Schema Ready |
| 23 | `UpgradeRecord` | `upgrade_id` | `base_variant_id`, `target_variant_id`, `upgrade_summary`, `claim_id -> Claim` | Schema Ready |
| 24 | `StatusHistory` | `status_hist_id` | `entity_type`, `entity_id`, `from_status`, `to_status`, `changed_at`, `actor` | Schema Ready |
| 25 | `MediaAsset` / `AssetLicence` | `asset_id` | `system_id`, `variant_id`, `asset_origin`, `licence`, `attribution_wording`, `accuracy_label`, `format`, `status` | Yes (`3D_ASSET_REGISTER.csv`) |
| 26 | `GlossaryTerm` / `CorrectionSubmission` / `EditorialReview` / `AuditLog` / `SchemaVersion` | `term_id`, `correction_id`, `review_id`, `audit_id`, `schema_version` | Term definitions; public non-publishing correction queue; editorial decision records; immutable action audit log; migration version tracker | Yes (`glossary`, `corrections`, `audit_logs`, `schema_versions` in R1 SQLite) |
| 27 | `ArchiveContribution` | `contribution_id` | `contributor_name`, `contribution_type`, `system_id`, `narrative_summary`, `rights_declaration`, `consent_confirmed`, `consent_version`, `status` (`quarantined_pending` / `approved_for_research` / `declined`) | Yes (`archive_contributions` in SQLite & PostgreSQL; PII withheld from public routes) |

## 3. Core Invariants Enforced in Database & Validators

1. `Claim.review_status = 'approved'` REQUIRES `COUNT(Evidence WHERE claim_id = Claim.claim_id) >= 1`.
2. Public API queries MUST filter `Claim.review_status = 'approved'` and `System.verification_status = 'verified_published'`.
3. `CorrectionSubmission` rows NEVER mutate `Claim` or `System` directly; only authenticated `EditorialReview` transitions update published claims and append an `AuditLog` record.

## Documentary media rights and release manifests (Slice F9)

- **`media.rights_status`** is one of: `godl_india`, `goi_press_release` (a PIB release photograph with no separate licence stated), `public_domain`, `cc0`, `cc_by`, `cc_by_sa`, `youtube_embed` (shown only through YouTube's embed; not licensed for reuse).
- **`media.licence_label`** holds the exact licence as the rights holder states it, for example "CC BY-SA 4.0". CC labels must name the licence and its version.
- **`media.image_width` / `media.image_height`** are the original Commons file's pixel size. They are required for Commons files, and bound the responsive `srcset`.
- **`data/seed/release_manifests/<release_id>.json`** stores a release's export digests frozen at publication: `release_id`, `version`, `frozen_at`, `dataset_version_sha256`, `files` (dataset, format, record count, SHA-256) and `manifest_sha256`, the SHA-256 of the canonical file list. Releases created from 2026-12-01 must have one; `pnpm release:freeze` writes it and refuses to overwrite.

## Missile exterior configurations (Slice F11)

`data/seed/airframes.json` holds one record per researched missile type (`missile_id`). It describes the outside of the round only, for the procedural 3D exhibit, the 2D profile and the launch simulator:

- **`profile`:** stations from the tail (0) to the nose base, each `[station, diameter ÷ body diameter]`. A wider booster or a flare is a change of diameter.
- **`nose`:** `ogive`, `cone`, `blunt`, `dome` or `spike`, with an optional `bluntness`.
- **`booster`:** present only for a separable stage; `to` is where it ends. A missile type that documents two stages must have one, and one that documents a single stage must not.
- **`surfaces`:** every set of `nose_vane`, `canard`, `wing`, `fin` (fixed fins), `strake`, `tail` and `booster_fin` surfaces, with count, roll (0 for "+", 45 for "X"), root trailing-edge station, root chord, taper, exposed span in body diameters and leading-edge sweep. `rollAssumed` marks a roll no source or photograph shows.
- **`intakes`, `raceways`, `nozzle`:** external features in the same units.
- **`paint`:** names from a fixed palette, as photographed; notes say when a photograph shows a display or museum scheme.
- **`launch`:** `method` (`rail`, `canister`, `tube`, `twin_arm`, `vls_cell`, `vertical`) and `ignition` (`hot`, `cold`, `eject`, or `unstated` when no source says), `folding` surfaces and an optional `container`. Since Slice F12, `rounds` (how many one launcher carries) and `smoke` (`standard` or `reduced`) may be set, each only with a `launch` basis.
- **`basis`:** for each part, a registered source (`kind: "source"`) or the photograph it was read from (`kind: "photo"`: an approved image of the same system, or a registered Commons image source).
- **`confidence`:** `documented` (a cited source describes the profile or surfaces) or `photo_read`. Missile types with no record get a class-typical shape, labelled as such.

Length and diameter are never stored here; they come from the missile type's cited facts in `missiles.json`. A missile type with no cited length is drawn at a class-typical size for its class (MANPADS, short, medium or long range) and says so.

