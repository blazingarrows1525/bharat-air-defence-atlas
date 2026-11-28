# Privacy and Data Retention Policy (`PRIVACY_AND_RETENTION.md`)

- **Owner:** Cybersecurity & Privacy Reviewer
- **Version:** 1.0.0
- **Status:** Accepted Baseline (Step 6 Complete)
- **Last Updated:** 2026-11-28
- **Dependencies:** [THREAT_MODEL.md](./THREAT_MODEL.md)

---

## 1. Data Minimization Principle

- Public browsing (`Home`, `Catalogue`, `System Detail`, `Timeline`, `Sources`, `Methodology`, `Assistant`) requires **zero user accounts, zero tracking cookies, and zero analytics PII**.
- No IP addresses or full user prompts containing personal details are logged in persistent public audit logs by default.

## 2. Categories of Data Held

| Category | Storage Location | Purpose | Retention & Deletion Policy |
|---|---|---|---|
| Approved historical research records (`systems`, `claims`, `sources`, `events`) | Relational DB & `data/seed` | Public educational reference | Indefinite (versioned via `CHANGELOG.md` and `superseded` history). |
| Public correction submissions (`correction_submissions`) | `corrections` table | Editorial verification of public feedback | `contactNote` (optional) retained only while ticket is `pending`; cleared/anonymized within `90 days` of ticket resolution or immediately upon deletion request. |
| Future user-uploaded documents (Release 3) | Isolated private `quarantine` storage | Editorial review only | Private by default unless explicit publication rights granted; auto-purged if `rejected` after `30 days`. |

## 3. Data-Subject Rights & Export Exclusion

- Public open-data exports (`/api/v1/exports/*`) NEVER include `correction_submissions`, `contactNote`, IP metadata, session records, or quarantined uploads.
- The public status log surfaced on `/research-lab` & `/api/v1/research-lab` (`sanitizePublicCorrectionLog`) emits strictly aggregate ticket counts plus sanitized `correction_id`, `target_type`, `target_id`, `status`, and `created_at` — permanently stripping `contactNote`, reporter free-text messages, and suggested URLs.
