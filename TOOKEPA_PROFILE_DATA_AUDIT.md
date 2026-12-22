# Tookepa — Personal Insight Profile Data & API Audit

**Status:** Audit of the current `dev` source
**Date:** 2026-12-22
**Scope:** Read-only architecture and contract audit; no schema, API, or application changes
**Related documents:** `TOOKEPA_PROFILE_UX.md`; `PROJECT_CONTEXT.md` Section 37

> This audit describes the repository source inspected on the `dev` branch. It does not independently verify the live database, deployed environment, or unpushed local changes. The Prisma contract is treated as the current code-level schema contract.

---

## 1. Executive summary

The current backend already contains useful foundations for a future personal insight profile:

- Account identity and role.
- Parent-to-child profile relation at the schema level.
- Assessment sessions, answers, scores, and generated reports.
- A job catalog containing occupation descriptions and skill metadata.

However, there is no canonical personal insight profile entity, no profile section or progressive-discovery model, and no API that assembles the eight UX domains into a single user-owned profile.

Some existing modules are only placeholders. In particular, the child-profile service returns a hard-coded sample and does not persist records. The report and user endpoints also require a security review before being reused by a personal profile experience.

**Conclusion:** Reuse the existing account, assessment, score, and report foundations where appropriate. Do not treat the current child profile or user endpoints as production-ready profile infrastructure. Define ownership and data provenance before proposing schema changes.

## 2. Current schema inventory

Source inspected: `apps/backend/src/prisma/contract.prisma`.

| Model | Current purpose | Relevant fields / relations | Audit assessment |
|---|---|---|---|
| `User` | Account identity | `id`, `phone`, `role`, timestamps; relations to child profiles, assessments, reports, subscriptions, wallet | Account foundation only; not a personal insight profile |
| `ChildProfile` | Child associated with a parent | `parentId`, `name`, `birthYear`, `band`, consent text/time | Basic child identity and consent record only |
| `Assessment` | Assessment session | `userId`, `band`, `formId`, status, dates; responses, scores, report | Reusable evidence source, but currently owned by a User |
| `Response` | Assessment answers | `assessmentId`, `itemId`, numeric/text value, answer time | Assessment-specific answers; not a general profile fact store |
| `Score` | Computed assessment dimensions | `assessmentId`, dimension, value, algorithm version | Reusable assessment result with algorithm provenance |
| `Report` | Generated report | `assessmentId`, `userId`, JSON payload, algorithm/tone/model versions, status | Reusable report artifact; not a complete profile |
| `Job` | Occupation catalog | titles, occupation code, cluster, description, RIASEC code, key skills, tools, salary/demand metadata | Reference catalog, not a user's skills or career history |
| `Subscription` | Subscription state | plan, status, dates, user relation | Billing context, not profile content |
| `Wallet` / `WalletTransaction` | Credit ledger | balance and immutable transactions | Financial domain; keep separate from profile |
| `OtpChallenge` / `OtpRateLimit` | OTP authentication | challenge, expiry, attempts, rate-limit data | Authentication infrastructure |
| `Invite` | Beta invitation | role, name, phone, status, note | Invitation workflow; not a profile record |

The schema does not currently define dedicated models for personal interests, values, skills, education history, work/project experience, goals, constraints/resources, progress entries, profile sections, or general evidence/provenance.

## 3. Mapping the eight UX domains to current capabilities

| UX domain | Existing support | Gap / conclusion |
|---|---|---|
| 1. Basic information | `User.phone`, `User.role`; `ChildProfile.name`, `birthYear`, `band` | No general personal identity/profile record. Account data must remain separate. |
| 2. Education and experience | No dedicated individual history model | Education stage, study history, work history, projects, and activities need a future contract. |
| 3. Interests and values | Assessment responses and RIASEC scores provide limited assessment evidence | No direct, evolving interest/value record. Do not equate a RIASEC score with a confirmed personal preference. |
| 4. Abilities and skills | Assessment scores; `Job.keySkills` is occupation reference data | No user-owned skill record, proficiency evidence, or demonstrated capability history. |
| 5. Goals and aspirations | No dedicated model identified | Goals and desired directions need a future contract. |
| 6. Circumstances and resources | Age band and child consent are partial context | No general availability, resources, constraints, or support-context record. Collect only purpose-relevant data. |
| 7. Assessment results | `Assessment`, `Response`, `Score`, `Report` | Strongest existing area. Can be integrated through ownership-safe read APIs and explicit result provenance. |
| 8. Experience and progress | Assessment lifecycle timestamps; no general activity/progress model | No unified milestone, reflection, project outcome, or growth-history record. |

## 4. Existing API and module audit

The following routes were identified in the inspected controllers. Route availability in the deployed environment was not tested.

### 4.1 Authentication

**Controller:** `modules/auth/auth.controller.ts`

- `POST /auth/request-otp`
- `POST /auth/verify-otp`
- `GET /auth/me` — protected by JWT guard; returns account `id`, `phone`, and `role`.

Assessment: `/auth/me` is an account endpoint, not a personal insight profile endpoint. Keep that boundary.

### 4.2 Child profiles

**Controller:** `modules/child-profile/child-profile.controller.ts`

- `POST /child-profiles`

Findings:

- The controller does not show a JWT guard or derive the parent identity from an authenticated request.
- The service currently returns a hard-coded `child_1` result.
- The service contains a TODO for database persistence.
- The schema has a `ChildProfile.parentId` relation and consent fields, but the current service does not use them.

Assessment: The model is a useful starting point, but this endpoint/service is not ready to serve as secure, persistent parent-child profile infrastructure.

### 4.3 Assessments

**Controller:** `modules/assessment/assessment.controller.ts`

- `POST /assessment/start`
- `GET /assessment/me`
- `GET /assessment/:id`
- `GET /assessment/:id/items`
- `POST /assessment/:id/answer`
- `POST /assessment/:id/complete`

Findings:

- The controller is protected by JWT.
- The service checks that an assessment belongs to the authenticated user before reading or submitting answers.
- Assessments store responses and computed scores.
- The assessment schema currently relates an assessment to `User`, not directly to `ChildProfile`.

Assessment: Reusable for a user's own assessment history. Before supporting parent-managed child assessments, define an explicit subject/owner model so that the account performing an action and the person being assessed cannot be confused.

### 4.4 Reports

**Controller:** `modules/report/report.controller.ts`

- `POST /reports/generate`
- `GET /reports/:id`

Findings:

- The inspected controller does not show a JWT guard.
- The report service looks up reports and assessments by identifier without an authenticated ownership check in the shown methods.
- The report service derives report input from assessment scores and stores model/version metadata.
- The service comments indicate that free-form child text is not sent to the LLM; the shown generation input contains scores, labels, and age band.

Assessment: The report data is valuable, but these routes must not be exposed as profile data until authentication, ownership, and parent/child access rules are reviewed and enforced.

### 4.5 Users

**Controller:** `modules/users/users.controller.ts`

- `GET /users/:id`

Findings:

- The inspected controller does not show a JWT guard.
- The service currently returns a hard-coded phone number and `STUDENT` role rather than querying the database.

Assessment: Not suitable as a source for a personal profile. Do not build the new page against this placeholder.

## 5. Important domain and ownership findings

### 5.1 Account owner versus profile subject

The existing schema has a parent-to-child relation, but assessments and reports are linked to `User`. A parent account and a child profile are therefore not yet represented consistently across the assessment lifecycle.

The future contract must explicitly distinguish:

- The authenticated account performing an action.
- The person whose profile is being viewed or updated.
- The person who provided a particular answer or piece of evidence.
- The person authorized to view or manage that information.

A parent-child relationship must not automatically grant unrestricted access to every category of a child's information.

### 5.2 Consent is currently narrow

`ChildProfile` contains `consentText` and `consentAt`, but the inspected contract does not provide a broader consent/authorization model covering purpose, scope, actor, revocation, visibility, or history.

Do not assume these two fields are sufficient for all future child-protection and data-sharing requirements.

### 5.3 Assessment evidence is not the same as profile truth

An assessment answer or score is evidence produced in a specific context and under a specific instrument/version. It should not silently become a permanent, confirmed personal fact.

The future profile contract should preserve the distinction between:

- Direct self-report.
- Parent/guardian report.
- Assessment response/result.
- Demonstrated evidence.
- Third-party feedback.
- AI interpretation.

### 5.4 Job catalog data is not individual capability data

`Job.keySkills` describes skills associated with an occupation. It does not mean a user possesses those skills. User capability records must be separate and, where possible, supported by evidence and context.

## 6. Reuse versus new domain capabilities

### Reuse, with appropriate access controls

- `User` for account identity and authentication.
- `ChildProfile` as a starting point for the child subject relationship, after persistence and authorization are implemented.
- `Assessment`, `Response`, and `Score` for assessment history and results.
- `Report` for generated report artifacts after ownership checks.
- `Job` as a reference catalog for career exploration.

### New capabilities required by the UX

The following are domain capabilities, not yet a proposed physical schema:

1. Canonical personal insight profile and profile subject identity.
2. Profile sections and section completion rules.
3. Education and experience records.
4. Interest and value records.
5. Skills and capability records with evidence.
6. Goals and aspirations.
7. Circumstances and resources.
8. General evidence and provenance.
9. Growth activities, milestones, and reflections.
10. Consent, access scope, and visibility history appropriate to the subject and data category.

These capabilities should be modeled only after the canonical data contract is agreed. This audit intentionally does not prescribe table names, columns, migrations, or API payloads.

## 7. Recommended future API boundaries

No endpoint is being implemented in this audit. The following are logical API responsibilities for the next contract-design phase:

| Logical responsibility | Expected behavior |
|---|---|
| Read profile overview | Return the authorized subject's profile summary and real section states |
| Read a profile section | Return only the selected section and its permitted information |
| Update a profile section | Validate ownership, authorization, consent, and input rules |
| Read assessment history | Reuse existing assessment records for the correct subject |
| Read report artifacts | Return only reports the requester is authorized to access |
| Record a discovery answer | Preserve source, subject, actor, timestamp, and applicable consent |
| Record progress | Add a dated activity or milestone without overwriting historical evidence |
| Review access and privacy | Expose understandable visibility and consent controls |

The API should use the authenticated identity for authorization. A client-supplied subject ID must never be treated as proof of access.

## 8. Risks to resolve before implementation

| Priority | Risk | Required resolution |
|---|---|---|
| Critical | Report endpoints lack visible authentication/ownership enforcement in inspected controllers/services | Security review and authorization design before reuse |
| Critical | Child profile endpoint is not visibly authenticated and service is non-persistent | Define authenticated parent identity, child subject authorization, and actual persistence |
| Critical | Parent account and child assessment subject are not consistently modeled | Define subject/actor/owner relationships |
| High | User endpoint returns hard-coded data and lacks visible authorization | Replace or avoid; do not consume as profile source |
| High | No provenance model for facts, evidence, and AI interpretations | Define source, timestamp, confidence, and version semantics |
| High | Child consent fields are too narrow for the full future UX | Define consent scope, actor, purpose, visibility, and revocation |
| Medium | No section completeness contract | Define required/optional items and real completion rules |
| Medium | Assessment results may be misrepresented as permanent traits | Preserve instrument, date, algorithm version, and interpretation boundaries |

## 9. Recommended implementation sequence

1. Agree on the subject/actor/owner and parent-child authorization model.
2. Define the canonical personal insight profile data contract.
3. Map existing assessment and report records into that contract without duplicating source-of-truth data.
4. Define provenance, consent, visibility, and historical-change behavior.
5. Define read/write API contracts and validation.
6. Review the report, child-profile, and user endpoint security gaps.
7. Only then propose database changes and implementation patches.

## 10. Audit conclusion

The current system has a useful assessment foundation, but it does not yet have the data model or secure API surface required by the Comprehensive Personal Insight Profile UX.

The next deliverable should be a **canonical data contract and ownership/consent design**, not a database migration. The contract should first settle who the profile is about, who may contribute information, who may access it, and how every piece of information retains its origin.

No database, API, or application code was changed as part of this audit.