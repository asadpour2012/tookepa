# Tookepa — Universal Profile Physical Data Architecture

- Stage: P622
- Date: 2026-12-23
- Status: Proposed physical architecture — pending technical review and separate founder approval
- Logical contract: `TOOKEPA_PROFILE_DATA_CONTRACT.md` — approved by founder on 2026-12-23
- Baseline Git commit: `dc8590c`
- Scope: Proposed relational model, ERD, legacy mapping, constraints, temporal strategy, and staged migration plan.
- Implementation boundary: Design only. No Prisma, migration, database, API, application code, or data changes are authorized by this document.

---

## 1. Purpose and design principles

This document translates the approved logical contract into a candidate relational architecture. It is a design proposal, not an executable schema.

The design must:

1. Preserve the distinction between Account and Profile Subject.
2. Keep Profile as a logical aggregate rather than a mandatory monolithic JSON record.
3. Separate Membership, Relationship, Role Assignment, Organization Membership, and Authorization.
4. Preserve provenance for material information.
5. Separate Evidence, Claim, Score, and Insight.
6. Support multiple participants and multiple Reports per Assessment.
7. Separate Consent from Processing Legal Basis and Authorization.
8. Support historical reconstruction using Transaction Time and Valid Time where required.
9. Preserve existing identifiers and historical data.
10. Keep Wallet, Subscription, OTP, and authentication concerns outside the personal profile domain.
11. Support incremental implementation without requiring all future product features to be exposed in the MVP.
12. Avoid speculative fields, destructive cascades, and unverified identity mappings.

### 1.1 Evidence baseline and limitations

The design uses:

- Approved logical contract and C1–C10 decisions.
- P621 Prisma alignment audit.
- `apps/backend/src/prisma/contract.prisma` as the current ORM contract source identified in the audit.
- The reported PostgreSQL development schema, constraints, and migration ledger.
- Existing migration history documented in `TOOKEPA_DATABASE_STATE.md`.

The available database evidence confirms the reported existence of the current public tables and important constraints, including `Report.assessmentId` uniqueness and `Wallet.userId` uniqueness.

**Not yet verified for P622:**

- Current live row counts for all affected tables.
- Full distributions and nullability of legacy data.
- Duplicate or conflicting ChildProfile identities.
- Whether each historical Assessment concerns its initiating Account or another person.
- Whether legacy Report ownership and payment semantics can be reconstructed.
- Current local database drift against the latest committed contract.

No live database connection or fresh data profiling is claimed by this document. Unknown mappings must remain unknown until evidence is collected.

---

## 2. Physical design conventions

The following are proposed conventions, subject to compatibility with the existing Prisma ORM 8 contract and migration engine.

### 2.1 Identifiers

- Preserve existing IDs for `User`, `ChildProfile`, `Assessment`, `Response`, `Score`, and `Report`.
- Use the project's established identifier strategy for new records after verifying ORM support.
- Do not expose internal subject IDs as authentication credentials.
- Identity merge operations must preserve former identifiers and traceability.

### 2.2 Time fields

For ordinary records:

- `createdAt`: transaction/record creation time.
- `updatedAt`: last update time, where mutable updates are permitted.

For records requiring temporal history:

- `recordedAt`: when the platform stored the fact or revision.
- `validFrom`: when the fact became valid in the real world.
- `validUntil`: when the fact ceased to be valid; null means no known end.
- `supersededAt`: when a replacement became effective, where applicable.

Do not treat `updatedAt` alone as a temporal history solution.

### 2.3 Lifecycle and deletion

- Prefer explicit status and revocation/expiry timestamps for historical domain relationships.
- Avoid cascading deletion from Account to Profile Subject.
- Avoid cascading deletion of audit, financial, or historical evidence.
- Define retention and anonymization behavior separately before production implementation.
- Database constraints must prevent invalid states where practical, but must not replace application authorization.

### 2.4 Naming

Names below are proposed logical physical model names. They are not approved Prisma syntax or a final naming convention.

Existing model names remain unchanged during the initial expansion phase unless a separate migration explicitly approves a rename.

---

## 3. Proposed entity inventory

### 3.1 Identity and profile foundation

| Proposed model | Purpose | Main relationships |
|---|---|---|
| `User` (existing Account) | Authentication, account security, billing | Account Memberships, Wallet, Subscription |
| `ProfileSubject` | Canonical person identity | Profile, Memberships, Assessments, Claims |
| `Profile` (logical aggregate) | Consolidated subject profile | Derived from subject-owned domain records |
| `ProfileMembership` | Connects an Account to a Subject | User, ProfileSubject |
| `SubjectRelationship` | Real-world relationship between subjects | Source Subject, Target Subject |
| `Context` | Defines the domain in which information is meaningful | Role Assignments, Claims, Assessments |
| `RoleDefinition` | Catalog of contextual roles | Role Assignments |
| `SubjectRoleAssignment` | Assigns a role to a Subject in a Context | Subject, Role, Context |

`Profile` is not required to be a single physical table. Unless later requirements establish independently stored profile-level settings or versioned metadata, the profile overview should be a query/projection over subject-owned records.

### 3.2 Organization and group

| Proposed model | Purpose |
|---|---|
| `Organization` | School, company, university, or other institution |
| `OrganizationMembership` | Connects a Subject or authorized Account to an Organization |
| `Group` | Classroom, cohort, team, or temporary group |
| `GroupMembership` | Time-bound membership of a Subject in a Group |

Organization Membership and Profile Membership must remain separate.

Group may optionally belong to an Organization. Group membership must not grant unrestricted access to member profiles.

### 3.3 Profile information and provenance

| Proposed model | Purpose |
|---|---|
| `ProvenanceRecord` | Records origin, actor, contributor, method, source, context, and relevant times |
| `Claim` | Structured statement about a Profile Subject |
| `Evidence` | Source material or observation |
| `ClaimEvidence` | Many-to-many support/challenge relation |
| `Insight` | Versioned interpretation derived from Claims and Evidence |
| `InsightClaim` | Connects an Insight to Claims |
| `InsightEvidence` | Connects an Insight to Evidence |

`ProvenanceRecord` is a reusable provenance envelope. It must not become a substitute for domain-specific foreign keys.

For critical internal relations, use real foreign keys. A generic `sourceType + sourceId` reference may be used only for external or heterogeneous source references where a normal foreign key cannot be defined; such references require validation and must not be mistaken for referential integrity.

### 3.4 Assessment and reporting

| Proposed model | Purpose |
|---|---|
| `Assessment` (existing, extended) | A versioned evaluation concerning an explicit Subject |
| `AssessmentParticipant` | A participant and their explicit role in an Assessment |
| `Response` (existing, extended) | Answer or observation in an Assessment |
| `Score` (existing, extended) | Computed result using a declared scoring method |
| `Report` (existing, extended) | Independently identifiable report artifact |
| `ReportSource` | Connects a Report to one or more source Assessments or declared datasets |

An Assessment has one canonical Subject. Its participants may include the Subject, Initiator, Respondent, Recorder, Evaluator, and Observer.

An Assessment participant may have multiple role rows. Do not collapse all participant responsibilities into a single `userId`.

A Report is an independent artifact. The target model permits zero or more Reports per Assessment. The current unique constraint must remain until a separately approved migration removes or replaces it.

### 3.5 Privacy, authorization, and audit

| Proposed model | Purpose |
|---|---|
| `ConsentRecord` | Purpose- and scope-specific consent decision |
| `ProcessingLegalBasis` | Declared legal basis for a processing activity |
| `AuthorizationGrant` | Explicit scoped permission |
| `AccessAuditEvent` | Append-only record of sensitive access and security decisions |

These models represent separate concepts. A Consent record does not grant access by itself; an Authorization Grant does not establish a legal basis.

### 3.6 Goals and growth

| Proposed model | Purpose |
|---|---|
| `Goal` | Subject-owned desired outcome |
| `GrowthPlan` | Versioned plan for one or more Goals |
| `GrowthPlanGoal` | Many-to-many relation between plans and goals, if required |
| `GrowthProgress` | Historical event, observation, milestone, or outcome |

These are part of the universal architecture but may be delivered in a later product phase.

### 3.7 Existing independent domains

The following existing models remain separate:

- `Wallet`
- `WalletTransaction`
- `Subscription`
- `OtpChallenge`
- `OtpRateLimit`
- `Invite`
- `Job`

Their ownership and retention semantics must not be merged into Profile Subject data.

---

## 4. Proposed ERD

The following Mermaid ERD is a logical relational proposal. It intentionally omits exact SQL types, Prisma relation syntax, delete actions, and all physical indexes pending technical verification.

```mermaid
erDiagram
    User ||--o{ ProfileMembership : connects
    ProfileSubject ||--o{ ProfileMembership : has
    ProfileSubject ||--o{ SubjectRelationship : source
    ProfileSubject ||--o{ SubjectRoleAssignment : receives
    RoleDefinition ||--o{ SubjectRoleAssignment : defines
    Context ||--o{ SubjectRoleAssignment : scopes

    Organization ||--o{ OrganizationMembership : has
    ProfileSubject ||--o{ OrganizationMembership : participates
    Organization ||--o{ Group : contains
    Group ||--o{ GroupMembership : has
    ProfileSubject ||--o{ GroupMembership : joins

    ProfileSubject ||--o{ Claim : owns
    Claim ||--o{ ClaimEvidence : supported_by
    Evidence ||--o{ ClaimEvidence : supports
    ProvenanceRecord ||--o{ Claim : traces
    ProvenanceRecord ||--o{ Evidence : traces
    ProfileSubject ||--o{ Insight : receives
    Insight ||--o{ InsightClaim : derives_from
    Claim ||--o{ InsightClaim : contributes
    Insight ||--o{ InsightEvidence : uses
    Evidence ||--o{ InsightEvidence : contributes

    ProfileSubject ||--o{ Assessment : subject
    Assessment ||--o{ AssessmentParticipant : includes
    ProfileSubject o|--o{ AssessmentParticipant : participates
    User o|--o{ AssessmentParticipant : account
    Assessment ||--o{ Response : contains
    Assessment ||--o{ Score : produces
    Assessment ||--o{ Report : generates
    Report ||--o{ ReportSource : references
    ProvenanceRecord ||--o{ Assessment : traces
    ProvenanceRecord ||--o{ Report : traces

    ProfileSubject ||--o{ ConsentRecord : subject
    ProfileSubject ||--o{ ProcessingLegalBasis : concerns
    ProfileSubject ||--o{ AuthorizationGrant : protected
    User ||--o{ AuthorizationGrant : grantee
    ProfileSubject ||--o{ AccessAuditEvent : target

    ProfileSubject ||--o{ Goal : owns
    Goal ||--o{ GrowthPlanGoal : included
    GrowthPlan ||--o{ GrowthPlanGoal : contains
    GrowthPlan ||--o{ GrowthProgress : tracks

    User ||--o| Wallet : owns
    Wallet ||--o{ WalletTransaction : records
    User ||--o{ Subscription : holds
```

The ERD is not an instruction to create every model in one migration. Optional relations and unresolved historical mappings are deliberate.

---

## 5. Key relation and constraint proposals

### 5.1 Profile Subject and Membership

- `ProfileSubject` has a stable primary key independent of `User`.
- `ProfileMembership` references both `User` and `ProfileSubject`.
- A membership has status, type/purpose, `validFrom`, `validUntil`, and actor/verification metadata.
- A unique constraint must prevent duplicate simultaneously active equivalent memberships without preventing legitimate historical membership records.
- Membership does not itself grant access.

Do not impose a universal unique constraint on `ProfileSubject` attributes such as name, birth year, or phone. These are not reliable identity keys.

### 5.2 Relationships and roles

- `SubjectRelationship` must identify source Subject, target Subject, relationship type, direction, verification state, and validity period.
- `SubjectRoleAssignment` references Subject, RoleDefinition, and Context.
- Optional Organization and Group references must be explicit.
- Account security role (`User.role`) remains distinct.
- Relationship and Role Assignment do not independently grant access.

### 5.3 Organization and Group

- Organization identifiers must be independent of Account IDs.
- Organization Membership must preserve its subject/account participant semantics explicitly.
- Group may have an optional Organization parent.
- Group Membership must be time-bound and auditable.
- Organization and Group membership must not create implicit access to private profile information.

### 5.4 Claims, Evidence, and Insights

- `Claim` belongs to one Subject.
- `Evidence` preserves its source and contributor semantics.
- `ClaimEvidence` must define the relation type, such as supports, challenges, or contextualizes.
- `Insight` stores method/model version and generation metadata.
- `InsightClaim` and `InsightEvidence` preserve the inputs to each Insight.
- Important revisions must be traceable; superseded values must not be overwritten without history.
- An Assessment Score must not automatically become a confirmed Claim.

### 5.5 Assessment and participants

- New Assessments must explicitly reference a `ProfileSubject`.
- `AssessmentParticipant` must support a Subject participant and, where relevant, a linked Account.
- Participant role must be explicit and separately represented.
- Initiator, Respondent, Recorder, Evaluator, and Subject must not be inferred from one legacy Account field.
- The operation Actor belongs in provenance/audit metadata.
- Historical Assessments with unresolved Subject identity must remain marked unresolved during migration. Do not fabricate a Subject link.

For the transition period, `Assessment.subjectId` may need to be nullable for legacy records. New Assessment creation must require a verified Subject. A later NOT NULL constraint is permitted only after a measured and approved resolution strategy.

### 5.6 Response and Score

- Preserve existing IDs and Assessment relations.
- Add explicit participant/source references only after confirming how the current assessment workflow identifies respondents and recorders.
- Keep instrument item and scoring version references stable.
- Do not infer a Respondent from the Assessment owner if the workflow did not record that fact.
- Existing Response and Score rows must not be duplicated merely to fit the new domain model.

### 5.7 Report

- Preserve Report IDs, payloads, status, and existing Assessment/User links during expansion.
- Target cardinality: one Assessment to zero or many Reports.
- `Report.assessmentId` must become non-unique only through a separately approved migration.
- Introduce explicit Subject and requester semantics.
- Payer, wallet owner, generator, requester, Subject, and authorized viewer are separate concepts.
- Do not automatically reinterpret legacy `Report.userId` as Subject, payer, or requester without evidence.
- `ReportSource` may support reports derived from more than one Assessment or other declared dataset.

### 5.8 Consent, legal basis, and authorization

- Consent is scoped to a Subject, purpose, data category, activity, and relevant recipient/scope.
- Processing Legal Basis records the processing entity, purpose, data categories, basis code, jurisdiction, policy version, and effective period.
- Authorization Grant identifies a grantee, resource scope, permitted operations, purpose, grantor, status, and validity period.
- A guardian's authority must be verified according to applicable law and policy.
- Legal basis codes and child/guardian requirements must not be finalized without qualified legal review.
- No single generic consent field may serve as the entire privacy model.

### 5.9 Access Audit

- Audit records must be append-only at the application policy level.
- Store Actor, target Subject/resource, operation, purpose, decision, result, timestamp, correlation ID, and policy/version reference where applicable.
- Do not store OTP secrets, credentials, or unnecessary raw profile content.
- Audit access must itself be authorized and auditable.
- Audit retention and exceptional administrative access require separate policy decisions.

---

## 6. Temporal storage strategy

A full bitemporal implementation for every table is not proposed.

### 6.1 Required temporal coverage

| Domain | Proposed temporal treatment |
|---|---|
| ProfileMembership | Transaction and Valid Time |
| SubjectRelationship | Transaction and Valid Time |
| SubjectRoleAssignment | Transaction and Valid Time |
| OrganizationMembership | Transaction and Valid Time |
| GroupMembership | Transaction and Valid Time |
| AuthorizationGrant | Transaction and Valid Time |
| ConsentRecord | Transaction time plus decision/effective/withdrawal times |
| Claim | Transaction time and applicable Valid Time; revision history |
| Evidence | Recorded time and observed/valid time where known |
| Assessment | Lifecycle timestamps and recorded provenance |
| Report | Immutable generation record, source/version snapshot |
| Insight | Immutable generation record, source/version snapshot |
| AccessAuditEvent | Append-only event time and recording time |

### 6.2 Physical implementation options

The final implementation may combine:

- Explicit `validFrom` / `validUntil` fields on time-dependent records.
- Append-only revision/event tables for important corrections.
- Immutable report and insight generation records.
- `recordedAt` and `observedAt` metadata.
- Separate audit event storage.

Do not add generic history tables to every entity without a concrete query, retention, and integrity requirement.

A late-entered fact must preserve the earlier Valid Time and the later Transaction Time. A correction must retain the old value and its provenance.

---

## 7. Mapping existing models to the target design

| Existing model | Target mapping | Migration rule |
|---|---|---|
| `User` | Account | Preserve IDs, phone, role, auth and billing relations |
| `ChildProfile` | Candidate `ProfileSubject` plus initial profile information | Create a Subject only after duplicate/identity and ownership review; preserve original ChildProfile ID as a legacy reference |
| `Assessment` | Assessment with explicit Subject and participants | Preserve ID; resolve Subject only with evidence; mark ambiguous records unresolved |
| `Response` | Assessment Response and possible Evidence source | Preserve ID and Assessment relation; do not invent Respondent or Contributor |
| `Score` | Assessment Score and possible Evidence input | Preserve ID and algorithm version; do not convert automatically to Claim |
| `Report` | Independent Report artifact | Preserve ID/payload/status; preserve legacy User link; do not guess Subject or payer |
| `Job` | Occupation reference catalog | Keep separate; required skills are not a person's demonstrated skills |
| `Subscription` | Account financial domain | Keep linked to Account |
| `Wallet` | Account financial domain | Preserve one-wallet-per-account rule unless separately approved |
| `WalletTransaction` | Financial ledger | Preserve IDs, amounts, idempotency and history |
| `OtpChallenge` | Authentication domain | No Profile Subject relation required |
| `OtpRateLimit` | Authentication/security domain | Keep independent |
| `Invite` | Invitation workflow | Approval is not verified Membership |
| `Organization` | New target entity | No automatic import from `User.role = SCHOOL` |
| `Group` | New target entity | Create only from verified group/program records |

### 7.1 ChildProfile mapping rule

`ChildProfile.parentId` identifies the existing parent Account relation. It does not, by itself, prove that all other Accounts linked to a similarly named person represent the same individual.

The migration must:

1. Preserve the original ChildProfile ID.
2. Inspect actual duplicate and relationship evidence.
3. Create a stable ProfileSubject only under an approved mapping rule.
4. Create an initial ProfileMembership for the parent Account only where the current relationship is valid and supported.
5. Preserve original consent text and timestamp as legacy evidence; do not reinterpret them as a complete ConsentRecord.
6. Keep uncertain identity matches unresolved.
7. Avoid destructive cascade behavior.

### 7.2 Assessment mapping rule

`Assessment.userId` currently references the Account that owns/initiated the existing record according to the current schema semantics. It does not prove the assessed person in every historical workflow.

The migration must:

1. Preserve `Assessment.userId`.
2. Collect evidence about the actual Subject and Respondent from available workflow records.
3. Create participant rows only for roles supported by evidence.
4. Keep ambiguous Subject links unresolved.
5. Require explicit Subject selection for new Assessments after the new workflow is introduced.
6. Preserve Response and Score IDs and their Assessment links.

### 7.3 Report mapping rule

`Report.userId` must remain available as a legacy Account reference until its actual semantics are verified.

Do not infer payer, requester, Subject, or viewer from this field.

Preserve the current unique constraint on `Report.assessmentId` until the multi-report migration is separately approved.

---

## 8. Proposed indexes and constraints

These are design candidates, not final DDL.

| Model | Candidate constraint/index | Purpose |
|---|---|---|
| ProfileMembership | `(accountId, subjectId, membershipType, status)` | Membership lookup and duplicate prevention |
| ProfileMembership | `(subjectId, status, validFrom, validUntil)` | Subject membership history |
| SubjectRelationship | `(sourceSubjectId, targetSubjectId, relationshipType)` | Relationship lookup |
| SubjectRoleAssignment | `(subjectId, contextId, roleDefinitionId, status)` | Contextual role lookup |
| OrganizationMembership | `(organizationId, subjectId, status)` | Organization membership lookup |
| GroupMembership | `(groupId, subjectId, status)` | Group membership lookup |
| Claim | `(subjectId, domain, status)` | Profile domain queries |
| Evidence | `(subjectId, sourceType, recordedAt)` | Evidence retrieval |
| ClaimEvidence | Unique `(claimId, evidenceId, relationType)` | Prevent duplicate equivalent links |
| Insight | `(subjectId, status, createdAt)` | Insight history |
| Assessment | `(subjectId, status, startedAt)` | Subject assessment history |
| AssessmentParticipant | `(assessmentId, subjectId, role)` | Participant lookup and role integrity |
| Response | `(assessmentId, itemId)` plus reviewed uniqueness rule | Response integrity |
| Score | `(assessmentId, dimension, algorithmVersion)` plus reviewed uniqueness rule | Score integrity |
| Report | Non-unique `(assessmentId, createdAt)` | Multiple reports per assessment |
| ConsentRecord | `(subjectId, purpose, status)` | Consent lookup |
| AuthorizationGrant | `(grantee, subjectId, resourceCategory, status)` | Authorization evaluation |
| AccessAuditEvent | `(subjectId, occurredAt)` and `(actor, occurredAt)` | Audit investigation |
| GrowthProgress | `(goalId, occurredAt)` | Progress timeline |

The existing Response and Score uniqueness rules require product/workflow review before any new unique constraint is imposed. Do not assume that one Assessment item can have only one Response or one Score per dimension in every future workflow.

All indexes must be justified against expected queries and measured performance. Do not add every proposed index automatically.

---

## 9. Migration strategy

The future transition must use an additive, verifiable sequence.

### Phase 0 — Live baseline and data profiling

Before writing a migration:

- Confirm local Git branch and clean/dirty state.
- Verify `contract.prisma`, current snapshots, and migration files.
- Verify actual database contract hash and Ledger.
- Count records in every affected table.
- Profile nulls, duplicate candidates, orphan references, and status distributions.
- Inspect ChildProfile identity and ownership evidence.
- Inspect Assessment and Report semantics.
- Export a protected, access-controlled backup or restore point.
- Record source counts and query results without exposing personal data in project documentation.

No identity mapping is approved merely by a row count.

### Phase 1 — Additive identity foundation

- Add ProfileSubject.
- Add ProfileMembership.
- Preserve User as Account.
- Add explicit mapping metadata for legacy records.
- Backfill only mappings supported by evidence.
- Keep ambiguous legacy records unresolved.
- Verify counts, identifiers, and membership integrity.

### Phase 2 — Relationships, contexts, roles, organizations, and groups

- Add Context and RoleDefinition.
- Add SubjectRelationship and SubjectRoleAssignment.
- Add Organization and OrganizationMembership.
- Add Group and GroupMembership.
- Keep Account security roles separate.
- Do not grant access automatically during backfill.

### Phase 3 — Provenance, Claims, Evidence, and Insights

- Add ProvenanceRecord.
- Add Claim, Evidence, ClaimEvidence.
- Add Insight, InsightClaim, InsightEvidence.
- Connect new data flows first.
- Map existing Response and Score as source evidence only where semantics support it.
- Preserve original assessment outputs.

### Phase 4 — Assessment and Report transition

- Add explicit Assessment Subject and participant semantics.
- Keep historical Subject resolution nullable until reviewed.
- Preserve existing Assessment, Response, Score, and Report IDs.
- Introduce ReportSource if multi-source reports require it.
- Remove `Report.assessmentId` uniqueness only in a separate approved migration after compatibility and data checks.
- Do not silently reinterpret legacy Report ownership.

### Phase 5 — Consent, Legal Basis, Authorization, and Audit

- Add ConsentRecord and ProcessingLegalBasis independently.
- Add AuthorizationGrant and enforce deny-by-default policy in application services.
- Add AccessAuditEvent and test audit integrity.
- Complete legal review before production policy values are enabled.
- Do not infer historical consent scope from `consentText` alone.

### Phase 6 — Temporal history and growth domains

- Implement Valid Time and Transaction Time for required domains.
- Add revision/event records for important corrections.
- Add Goal, GrowthPlan, and GrowthProgress when the corresponding product workflow is ready.
- Preserve the distinction between current views and historical records.

### Phase 7 — Cutover and legacy retirement

- Compare source/destination counts and relationships.
- Run authorization and privacy tests.
- Verify old and new read paths during the compatibility period.
- Switch reads/writes only after an explicit release gate.
- Retain legacy columns/relations until the rollback window and audit requirements are satisfied.
- Remove obsolete fields only in a separately approved contract and migration.

---

## 10. Required data profiling before physical implementation

The following queries and inspections are required in the next verification stage. This document does not claim they have been executed.

Minimum counts:

- User
- ChildProfile
- Assessment
- Response
- Score
- Report
- Subscription
- Wallet
- WalletTransaction
- Invite

Minimum integrity checks:

- ChildProfile rows with missing or invalid parent references.
- Candidate duplicate ChildProfile records based on reviewed, non-sensitive matching criteria.
- Assessment status distribution and relation to User.
- Assessments with no Response or Score where unexpected.
- Report status distribution and relation to Assessment/User.
- Existing uniqueness and foreign-key constraints.
- Unresolved or orphaned references.
- Migration Ledger consistency and latest contract hash.

Privacy rule: do not copy names, phone numbers, raw answers, report payloads, OTP values, or other personal data into architecture documents or chat. Only aggregate counts, anonymized classifications, and integrity outcomes should be recorded.

---

## 11. Acceptance criteria for the physical design

The design is ready for a separate implementation proposal only when:

1. Every C1–C10 concept has a defined physical representation or a documented reason for a derived/non-table representation.
2. Account and ProfileSubject remain independent.
3. One Account can connect to multiple Subjects and multiple Accounts can connect to one Subject without duplicate identity creation.
4. Membership, Relationship, Role Assignment, and Authorization are independently modeled.
5. Organization and Group membership cannot grant implicit access to private profile data.
6. Provenance can distinguish Actor, Contributor, Source, Method, Context, and relevant times.
7. Claim, Evidence, Score, and Insight remain distinct.
8. Assessment participants support separate roles.
9. Multiple Reports per Assessment are supported by the target design.
10. Consent, Processing Legal Basis, and Authorization are independent.
11. Sensitive access can be audited without copying unnecessary personal content.
12. Important historical changes can be reconstructed.
13. Legacy IDs and ambiguous ownership are preserved.
14. Wallet, Subscription, OTP, and financial ledger remain separate.
15. Migration phases have measurable validation and rollback/compensation criteria.
16. Proposed constraints do not contradict actual product workflows.
17. The design has been reviewed against the live database and current ORM tooling.

---

## 12. Decisions still pending

The following require separate technical review and explicit approval before implementation:

- Exact Prisma model names and field types.
- Whether Group is a separate model or a specialized Organization structure.
- Whether Profile needs a physical metadata table.
- Exact membership uniqueness and reactivation rules.
- Subject identity verification and merge workflow.
- Provenance envelope versus domain-specific provenance fields.
- Exact temporal revision implementation.
- Authorization grant representation and policy engine.
- Access audit event catalog, immutability controls, and retention.
- Exact Assessment participant uniqueness rules.
- Exact Response and Score uniqueness rules.
- Multi-report migration strategy and compatibility window.
- Historical ChildProfile and Assessment mapping.
- Legal basis taxonomy, guardian authority, age thresholds, and jurisdiction policy.
- Data retention, anonymization, and deletion periods.
- Exact migration order and rollback/compensation scripts.

No item in this list may be treated as approved solely because it appears in this proposal.

---

## 13. P622 output and implementation boundary

P622 establishes:

- A proposed physical entity inventory.
- A proposed ERD.
- A legacy-to-target mapping matrix.
- Candidate constraints and indexes.
- A selective temporal strategy.
- A staged migration plan.
- Data profiling requirements.
- Acceptance criteria and unresolved decisions.

P622 does **not**:

- Modify `contract.prisma` or `schema.prisma`.
- Create or edit migration files.
- Run database queries or migrations.
- Change database data or constraints.
- Change API DTOs, controllers, services, or application code.
- Approve legal policy values or production authorization rules.
- Approve the physical design for implementation.

**Status:** Proposed physical architecture, pending technical review and separate founder approval.

**Next:** P623 — live data profiling, local contract/snapshot verification, and evidence-based legacy mapping. After P623, revise this design with measured data and resolve physical decisions before preparing a separate Prisma implementation patch.