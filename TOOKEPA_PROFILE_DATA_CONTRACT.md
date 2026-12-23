# Tookepa — Universal Personal Insight Profile Data Contract

**Status:** Approved logical domain contract — explicitly approved by the founder on 2026-12-23
**Last updated:** 2026-12-23
**Contract scope:** Logical domain semantics, relationships, lifecycle, security boundaries, provenance, temporal behavior, and acceptance criteria.
**Approval boundary:** The logical domain contract is approved. This approval does not approve physical Prisma models, database constraints, migrations, API implementation, production security policy values, or jurisdiction-specific legal policies. Those require separate design and approval.
**Date:** 2026-12-22
**Architecture decisions:** D1–D10 approved by the founder on 2026-12-22
**Scope:** Universal identity, personal insight, provenance, consent, authorization, and API contract
**Audience:** All current and future Tookepa audiences

**Related documents:**
- `PROJECT_CONTEXT.md` — Section 37
- `TOOKEPA_PROFILE_UX.md`
- `TOOKEPA_PROFILE_DATA_AUDIT.md`

> This document defines the universal logical contract for understanding individuals across different life stages, roles, and contexts. Architecture decisions D1–D10 and the detailed logical data contract have been approved by the founder. This document does not prescribe Prisma models, database columns, migrations, or production API implementation. Physical design and implementation require separate approval.

---

## 1. Purpose and architectural principle

Tookepa must provide a unified foundation for understanding people and supporting their growth throughout different stages of life.

The personal insight profile must not be designed exclusively for students, children, parents, employees, or business owners.

It must support:

- Personal development and self-understanding.
- Education and academic development.
- Career discovery and professional growth.
- Employment and career transitions.
- Entrepreneurship and business development.
- Leadership and management development.
- Family and parenting contexts.
- Specialist-guided development.
- Organizational learning and talent development in future phases.

The architecture must separate the universal profile foundation from audience-specific capabilities.

**Core principle: One person, one coherent personal insight identity, multiple roles, multiple contexts, and extensible areas of development.**

A person may simultaneously be a student, employee, parent, entrepreneur, or manager. These roles must not create separate, disconnected personal identities.

## 2. Universal identity concepts

The following concepts must remain distinct.

### 2.1 Account

An Account represents an authenticated Tookepa identity.

Responsibilities include:

- Authentication and security.
- Account-level settings.
- Account roles and permissions.
- Billing and wallet ownership.
- Sessions and security context.

The current `User` model is the foundation for this concept.

An account is not automatically the subject of every profile or assessment it accesses.

### 2.2 Person / Profile Subject

A Profile Subject represents the real individual whose information Tookepa collects, organizes, and analyzes.

A subject may be:

- An individual using Tookepa independently.
- A child or teenager whose profile is managed by an authorized guardian.
- A student.
- A graduate.
- An employee or specialist.
- A job seeker.
- A business owner or entrepreneur.
- A manager or organizational leader.
- A parent or guardian.
- A person receiving specialist support.

The subject is the central identity for personal insight information.

A subject must not be identified solely by an authenticated account ID.

### 2.3 Actor

An Actor is the account or authorized system process performing an operation.

Examples:

- A person updating their own profile.
- A parent entering information for an authorized child.
- A specialist recording an authorized observation.
- An organization administrator managing an approved organizational workflow.
- A system importing an assessment result.

Every write operation must be attributable to an actor or a clearly identified system process.

### 2.4 Contributor

A Contributor is the originator of a particular piece of information.

The contributor may be:

- The subject.
- A parent or guardian.
- A teacher or educator.
- A specialist or coach.
- A manager or authorized colleague.
- An assessment instrument.
- An authorized third-party feedback source.
- An automated system.

The actor and contributor can be different.

For example, a parent may enter information provided by a child. A manager may submit structured feedback about an employee. The contract must preserve who originated the information and who recorded it.

### 2.5 Authorized Viewer

An Authorized Viewer is an account or permitted role that may access specific information about a subject.

Access must be evaluated using:

- Relationship to the subject.
- Authorization scope.
- Purpose of access.
- Information category.
- Consent and applicable legal requirements.
- Current authorization status.

Being a parent, guardian, specialist, manager, or account owner must not automatically imply unrestricted access.

## 3. Roles and contexts are not identities

Tookepa must not treat audience categories as mutually exclusive account or profile types.

A person may have several roles at the same time, including:

- Student.
- University student.
- Graduate.
- Employee.
- Specialist.
- Job seeker.
- Entrepreneur.
- Business owner.
- Manager.
- Parent.
- Guardian.
- Educator.
- Mentor.

Roles may change over time and must be represented as contextual relationships or attributes rather than permanently defining the person's identity.

### 3.1 Contexts

A context describes the area in which information is relevant.

Examples:

- Personal development.
- Education.
- Career.
- Employment.
- Entrepreneurship.
- Business management.
- Family.
- Health and wellbeing, only where explicitly justified and appropriately protected.
- Organizational development.

A subject may have several active contexts.

Context-specific information must remain connected to the same subject identity.

### 3.2 Audience-specific experiences

Different audiences may receive different navigation, questions, recommendations, and specialist capabilities.

However, these experiences must use the same universal identity and provenance principles.

The interface may adapt to a person's selected goals and contexts without creating an incompatible data model for each audience.

## 4. Relationship model

The conceptual relationship is:

`Account → acts as Actor → performs an authorized operation on a Profile Subject`

The operation may create or update:

`Profile Subject → owns → Profile Information`

Each information item preserves:

`Information → Source + Contributor + Actor + Context + Visibility + Time`

An account may act on:

- Its own subject profile.
- A child subject profile, if authorized.
- Another individual's profile through an explicitly granted authorization.
- An organizational or specialist workflow, only within its approved scope.

A subject may later create or link an independent account without creating a duplicate personal insight identity.

### 4.1 Conceptual diagram

```mermaid
flowchart TD
    A[Account] --> B[Actor]
    B -->|authorized operation| C[Profile Subject]
    C --> D[Universal Personal Insight Profile]
    D --> E[Shared Personal Domains]
    D --> F[Context-specific Domains]
    D --> G[Evidence and Assessments]
    H[Contributor] -->|originates| I[Profile Information]
    I --> D
    J[Authorized Viewer] -->|scoped access| D
    K[Relationship and Authorization] --> J
    L[Consent and Purpose] --> J
```

---

## 5. Canonical identity and profile contract

### 5.1 Profile Subject

Profile Subject is the canonical identity of the individual whose information is collected and interpreted by Tookepa.

Contract:

- A subject exists independently of an Account.
- A subject may exist before registration or without ever creating an Account.
- A subject remains the same individual when their Account, role, age, education, employment, or life context changes.
- A subject may be connected to multiple Accounts through explicit Membership records.
- A subject must not be duplicated merely because a parent, specialist, school, or organization creates a separate Account.
- A subject is the canonical owner/reference of personal insight information.
- A subject identifier is an internal stable identifier, not a public authentication credential.

Identity resolution rules:

1. Never infer identity equality solely from a shared name, age, phone number, school, or other weak attribute.
2. Never automatically merge two subjects based on probabilistic similarity.
3. Identity linking or merging must require a verified process, an authorized actor, and an auditable decision.
4. When identity is uncertain, preserve separate records and mark the possible match for review.
5. A merge must preserve aliases, former identifiers, source references, and the ability to trace historical records to the merge decision.
6. A mistaken merge must have a controlled correction procedure; it must not silently rewrite historical provenance.

### 5.2 Account

Account is the authentication and platform-access identity.

It owns or participates in:

- Authentication credentials and verified contact channels.
- Sessions and security events.
- Account-level settings.
- Platform-level security roles.
- Billing, subscriptions, and wallet ownership.
- Membership connections to one or more Profile Subjects.

Account is not the canonical owner of all personal information created through that Account.

The current `User` model is the existing Account foundation. Its current identifiers and relationships must be preserved during any future transition.

### 5.3 Logical Profile

A Profile is the logical, consolidated view of information belonging to one Profile Subject.

It is not required to be a single physical table or aggregate JSON document.

It may combine:

- Shared identity and basic information.
- Education and experience.
- Interests, values, and preferences.
- Skills and demonstrated capabilities.
- Goals and aspirations.
- Circumstances, resources, and constraints.
- Assessment history and results.
- Evidence and insights.
- Growth plans and progress.
- Context-specific information.

Profile sections are views over domain records. Section completion is computed from explicit completion rules and must not be confused with the existence of a subject.

### 5.4 Identity, account, and profile invariants

- One real person must have one canonical Profile Subject within the identity-resolution rules of the platform.
- Multiple Accounts may be connected to the same subject when properly verified and authorized.
- One Account may be connected to multiple subjects when the applicable Memberships are valid.
- Account deletion, suspension, or phone-number change must not automatically delete the subject or historical evidence.
- A subject must not be forced to create an Account merely to be represented in an authorized assessment workflow.
- Financial ownership and payment responsibility remain separate from Profile Subject ownership.
- Profile information must never be assigned to a subject based only on the Account that submitted it.

## 6. Membership, Relationship, Role Assignment, Context, Organization, and Group

These concepts are independent. Implementations must not collapse them into one generic relation or role field.

### 6.1 Profile Membership

Membership connects an Account to a Profile Subject.

Its logical attributes include:

- Account.
- Profile Subject.
- Membership type or purpose.
- Status.
- Start and end of validity.
- Creation and termination actors.
- Verification method and evidence, where applicable.
- Optional operational restrictions.

Expected lifecycle states include pending, active, suspended, revoked, and expired.

Rules:

- Membership proves an account-to-subject association only.
- Membership does not grant unrestricted read or write access.
- A subject may have several active memberships.
- An Account may have memberships to several subjects.
- Revocation or expiry must not delete the subject or historical information.
- Reconnection must create or reactivate a traceable membership according to the future physical design; it must not create a duplicate subject.

### 6.2 Relationship

Relationship describes a real-world or domain relationship between two subjects, or between a subject and another domain entity.

Examples:

- Parent and child.
- Legal guardian and dependent.
- Specialist and client.
- Teacher and student.
- Mentor and mentee.
- Manager and employee.

Logical attributes:

- Source subject and target subject/entity.
- Relationship type and direction.
- Status.
- Validity period.
- Verification status.
- Evidence or source of verification.
- Actor who created or confirmed the relationship.
- Context and applicable restrictions.

Rules:

- Relationship is not Account Membership.
- Relationship does not imply Authorization.
- Relationship may be unverified, disputed, suspended, ended, or expired.
- Direction and semantics must be explicit; parent-to-child must not be treated as interchangeable with child-to-parent in policy evaluation.
- Sensitive relationship evidence must be protected independently.
- Historical relationships must remain traceable after their end date.

### 6.3 Role Assignment

Role Assignment attaches a role to a Profile Subject within a defined Context.

Examples:

- Student in an educational context.
- Employee in an employment context.
- Parent in a family context.
- Manager in an organization.
- Mentor in a development program.

Logical attributes:

- Profile Subject.
- Role definition.
- Context.
- Optional Organization or Group.
- Status.
- Validity period.
- Assignment source and evidence.
- Assigning Actor.

Rules:

- A subject may have multiple simultaneous Role Assignments.
- Role Assignments are time-dependent and historical.
- Role Assignment is not an Account security role.
- Role Assignment does not independently grant access to data.
- `User.role` remains an Account-level legacy/security attribute until a separate approved migration changes its responsibilities.
- Platform roles such as ADMIN and operational permissions remain in the Account/security domain.

### 6.4 Context

Context defines the domain in which a role, activity, claim, assessment, or relationship has meaning.

Examples:

- Personal development.
- Education.
- Career.
- Employment.
- Entrepreneurship.
- Family.
- Organization development.
- Specialist-guided development.

Rules:

- A subject may participate in several contexts simultaneously.
- Context must not become a substitute for Organization identity.
- Context-specific facts must remain connected to the canonical subject.
- Context changes must not erase historical context.
- Context-specific visibility and access must be evaluated separately.

### 6.5 Organization

Organization is an independently identifiable domain entity.

Examples:

- School.
- University.
- Company.
- Consultancy.
- Training center.
- Non-profit institution.

Logical capabilities:

- Organization identity and status.
- Organization-level Accounts and operational contacts.
- Organization Membership.
- Subject participation or affiliation.
- Organization roles.
- Programs, groups, and workflows.
- Organization-scoped Authorization.
- Historical membership and status.

Rules:

- Organization Membership is separate from Profile Membership.
- A person's affiliation with an Organization does not authorize that Organization to read the person's private Profile.
- An Organization administrator does not automatically become an authorized viewer of every member.
- Organization-level permissions must be scoped to a defined purpose, resource category, and period.
- Organization ownership, administration, and subject consent are distinct concepts.

### 6.6 Group

Group represents a collection of subjects or accounts for a defined purpose.

Examples:

- A classroom.
- A project team.
- A cohort.
- A workshop group.
- A temporary assessment group.

Group may be implemented as a specialized Organization structure or as a separate physical entity later. This is an open physical-design decision.

Regardless of physical representation:

- Group membership must be explicit and time-bound.
- Group membership does not imply access to every member's private information.
- Group administrators and facilitators require explicit scoped permissions.
- Group membership history must be retained according to the applicable retention policy.

## 7. Universal profile information, Claims, Evidence, and Insight

### 7.1 Profile Domain and Section

A Profile Domain groups information by a meaningful area, such as education, interests, skills, experience, goals, or progress.

A Profile Section is a logical presentation and completion unit within a domain.

The contract must support:

- Shared domains across audiences.
- Context-specific domains.
- Versioned section definitions and completion rules.
- Optional and required information.
- Incomplete, not-started, in-review, and completed states.
- Source-aware completion.
- Different presentation rules without creating duplicate subject identities.

A section's completion state must be derived from its declared requirements and valid underlying records, not from a hard-coded UI assumption.

### 7.2 Claim

A Claim is a structured statement about a Profile Subject.

Examples:

- The subject reports an interest in design.
- The subject has completed a particular course.
- A skill was demonstrated in a project.
- An assessment suggests a preference pattern.
- A specialist recorded an observation.

Logical attributes:

- Subject.
- Claim type and domain.
- Statement or structured value.
- Context.
- Status.
- Contributor and recording Actor.
- Provenance reference.
- Supporting and contradicting Evidence references.
- Confidence or certainty semantics, when meaningful.
- Observed and valid time.
- Recorded and revision time.
- Review or verification information.

Claim status must distinguish at least:

- Proposed.
- Active or accepted for current use.
- Under review.
- Disputed.
- Rejected.
- Superseded.
- Expired.
- Withdrawn or deleted under an applicable policy.

Rules:

- A Claim is not automatically a verified fact.
- An AI-generated interpretation must remain identifiable as an interpretation.
- An assessment score must not silently become a permanent personality or capability Claim.
- Contradictory Claims may coexist when they have different sources, contexts, or validity periods.
- Replacing a Claim must preserve its historical record and the reason for replacement.
- Confidence must not be fabricated when the source method does not support a defensible confidence estimate.

### 7.3 Evidence

Evidence is the source material or observation supporting, challenging, or contextualizing a Claim or Insight.

Possible forms:

- Self-report.
- Parent or guardian report.
- Teacher or specialist observation.
- Assessment Response.
- Assessment Score.
- Project or portfolio evidence.
- Course or credential record.
- Work experience.
- Structured third-party feedback.
- System-generated analytical evidence.

Rules:

- Evidence must preserve its original source and context.
- Evidence must not be copied unnecessarily into multiple profile records.
- Existing Response and Score records should be referenced or mapped where possible instead of being duplicated.
- Evidence must be distinguishable from the interpretation built from it.
- Evidence can support multiple Claims, and a Claim can rely on multiple Evidence items.
- Evidence may be restricted, disputed, expired, withdrawn, or superseded without erasing its audit history.
- Sensitive raw content must be minimized and access-controlled.
- Evidence retention and deletion must follow the applicable legal and product policies.

### 7.4 Insight

Insight is an analytical interpretation derived from one or more Claims and Evidence items.

Logical attributes:

- Subject.
- Insight type and purpose.
- Context.
- Referenced Claims and Evidence.
- Method and algorithm version.
- Model version, when applicable.
- Generation Actor or system process.
- Confidence and limitations, when supported.
- Creation time.
- Validity or review period.
- Status and supersession links.

Rules:

- Insight must remain distinct from Claim and Evidence.
- Every material Insight must be traceable to its input sources and generation method.
- New Insights must not silently overwrite earlier Insights.
- An Insight must not be presented as a diagnosis or certainty when the underlying evidence does not justify that conclusion.
- An Insight with stale or invalidated inputs must be eligible for review or regeneration.
- AI-generated content must be identifiable as machine-generated where relevant.

## 8. Provenance contract

Provenance is a cross-domain capability. It is not limited to Claims and does not require every domain to use one universal physical table.

For each material information item, the logical contract must be able to represent the following dimensions when applicable:

| Dimension | Meaning |
|---|---|
| Subject | About whom the information exists |
| Actor | Who performed the recording or change operation |
| Contributor | Who or what originated the information |
| Source | The document, response, event, instrument, or external origin |
| Method | How the information was collected or produced |
| Context | The context in which it is meaningful |
| Recorded At | When it entered the platform |
| Observed At | When the underlying event or fact was observed |
| Valid From / Until | The period during which it is considered valid |
| Version | Instrument, schema, algorithm, model, or process version |
| Transformation | Material transformations applied to the source |
| Review | Verification, rejection, or correction history |

Rules:

- Actor and Contributor may be different.
- Contributor and Source may be different.
- A system process may be Actor or Contributor where appropriate.
- Unknown provenance must remain unknown; do not fill it with guessed values.
- Provenance detail must be proportionate to the importance and sensitivity of the information.
- Provenance must support tracing a derived Insight back to the source evidence.
- The absence of a source must not be represented as a fabricated source.
- Provenance references must remain resolvable for as long as the dependent information is retained.

## 9. Assessment, participants, Response, Score, and Report

### 9.1 Assessment

Assessment is a versioned execution of an instrument or evaluation process about a Profile Subject.

The canonical subject of an assessment must be explicit and must not be inferred solely from the Account that initiated it.

Logical attributes include:

- Subject.
- Instrument and instrument version.
- Purpose and Context.
- Status and lifecycle timestamps.
- Initiator.
- Participants.
- Applicable consent and processing basis references.
- Generation and scoring method versions.
- Provenance.
- Result and report references.

An Assessment may have one or more participants, and one person may perform more than one participant role.

### 9.2 Assessment Participant

The contract distinguishes these roles:

| Role | Meaning |
|---|---|
| Subject | Person being assessed |
| Initiator | Person or process that starts the assessment |
| Respondent | Person who supplies answers |
| Recorder | Person or system that records the answers |
| Evaluator | Human or process responsible for evaluation |
| Actor | Account or system process performing a particular operation |
| Observer | Authorized participant observing the process, if applicable |

Rules:

- Participants are attached to the Assessment with explicit role semantics.
- A participant may have more than one role, but the roles must remain separately identifiable.
- A parent may initiate an assessment while the child is the Subject and Respondent.
- A specialist may evaluate without becoming the Subject.
- The system may record answers without being their Contributor.
- The actor for each important operation must be traceable.
- The Assessment Subject must be established before results are treated as belonging to a Profile Subject.

### 9.3 Response

Response is the answer or submitted observation associated with an Assessment item.

Where applicable it must preserve:

- Assessment and instrument item/version.
- Subject.
- Respondent.
- Recorder.
- Answer or observation time.
- Recording time.
- Source and method.
- Status and correction history.

Response is evidence from a specific assessment context. It is not automatically a general profile fact.

### 9.4 Score

Score is a computed result derived from Responses and a declared scoring method.

It must preserve:

- Assessment and Subject references.
- Dimension or scoring key.
- Value and unit/scale semantics.
- Algorithm and configuration version.
- Calculation time.
- Input references.
- Status and correction history.

A Score must not be treated as an independently verified skill, preference, or diagnosis.

### 9.5 Report

A Report is an independently identifiable output artifact generated from an Assessment or another declared set of source data.

The target contract supports zero or more Reports per Assessment.

Each Report must preserve:

- Subject.
- Source Assessment or source dataset.
- Report purpose and type.
- Template/version.
- Algorithm version.
- Model version, if applicable.
- Generation Actor or process.
- Generation time.
- Status.
- Validity and supersession state.
- Access and sharing policy.
- Provenance references.

Rules:

- Reports are separate artifacts; regenerating a report must not silently overwrite its predecessor.
- A Report may be requested by one person, concern another subject, be paid for by a third party, and be viewed by another authorized party.
- Requester, Subject, payer, wallet owner, generator, and authorized viewer are separate concepts.
- Report ownership must not be inferred from `Report.userId` without a documented semantic mapping.
- Historical Report identifiers and payloads must be preserved during migration unless a separately approved retention or deletion policy requires otherwise.
- The current unique constraint on `Report.assessmentId` remains unchanged until a separate physical migration is designed and approved.

## 10. Consent and Processing Legal Basis

### 10.1 Consent

Consent represents a person's or legally authorized representative's recorded agreement for a defined processing purpose and scope.

Logical attributes:

- Subject.
- Granting person or representative.
- Authority/representation evidence where required.
- Purpose.
- Data categories.
- Processing activities.
- Recipient or sharing scope.
- Text and version presented.
- Decision and status.
- Granted, refused, withdrawn, and expiry times.
- Collection method and Actor.
- Jurisdiction or policy context.
- Related processing activities.

Expected states include pending, granted, refused, withdrawn, expired, and superseded.

Rules:

- Consent must be purpose-specific and scope-aware.
- Consent must be versioned.
- Withdrawal must affect future processing where legally and technically applicable.
- Withdrawal must not silently erase the historical fact that processing occurred.
- A guardian's authority must be established according to applicable law and context.
- A child or teenager's own rights and applicable assent requirements must not be ignored.
- A single generic consent field is not sufficient for all future processing scenarios.

### 10.2 Processing Legal Basis

Processing Legal Basis is the declared legal basis relied upon for a particular processing purpose.

It is independent from Consent.

Logical attributes:

- Responsible controller or processing entity.
- Purpose.
- Data categories.
- Processing activity.
- Legal basis type.
- Jurisdiction and policy version.
- Effective period.
- Assessment or legal review reference.
- Related consent, where consent is required.
- Status and review history.

Rules:

- Consent must not be assumed to be the only possible legal basis.
- Authorization to access data is not itself a legal basis for processing.
- A legal basis does not itself grant a user permission to view data.
- The applicable basis must be determined for the actual purpose, data category, subject age, and jurisdiction.
- Legal classifications and child/guardian requirements require qualified legal review before production policy is finalized.
- Do not hard-code a single jurisdiction's rules as universal platform behavior.

### 10.3 Separation of privacy concepts

The following remain distinct:

- Consent: recorded agreement where required.
- Processing Legal Basis: legal justification for processing.
- Authorization: permission to perform an operation.
- Relationship: real-world connection.
- Membership: Account-to-Subject connection.
- Account Role: platform security role.

No one of these concepts may silently substitute for another.

## 11. Authorization and access-control contract

Authorization determines whether a particular Actor may perform a particular operation on a particular resource.

The logical decision inputs include:

- Actor and authenticated Account.
- Target Profile Subject.
- Resource and resource identifier.
- Operation, such as read, create, update, share, export, or delete.
- Information category.
- Purpose of access.
- Context and Organization scope.
- Relationship and Membership evidence, where relevant.
- Explicit grants and applicable policy.
- Consent and legal constraints.
- Time validity and current status.
- Relevant restrictions and conditions.

Rules:

1. Default to deny when authorization cannot be established.
2. Evaluate authorization at request time; do not rely solely on an old UI decision.
3. Apply least privilege and purpose limitation.
4. Scope access by resource category and operation.
5. Expire, revoke, or suspend grants when their conditions cease to hold.
6. Do not infer unrestricted access from parenthood, guardianship, specialist status, employment, organization membership, or Account ownership.
7. Do not trust a client-supplied Subject ID as proof of access.
8. Re-check access for sensitive exports, sharing, and report retrieval.
9. Keep platform administration separate from ordinary profile access; exceptional access must be controlled and audited.
10. A denial or error must not reveal whether an unrelated subject or private resource exists.

The policy engine and physical grant representation remain implementation decisions, but the above semantics are mandatory.

## 12. Access Audit and security event contract

Access Audit is an independent security capability.

For important access and processing events, the logical record must support:

- Actor and authenticated Account, where applicable.
- Target Subject and resource.
- Requested operation.
- Information category.
- Declared purpose.
- Authorization decision or policy reference.
- Result: allowed, denied, or error.
- Timestamp.
- Request/correlation identifier.
- Organization or Context, where relevant.
- Source channel or client metadata, where justified.
- Relevant policy/version identifier.

Events to consider include:

- Read of sensitive profile data.
- Create or update.
- Report generation and retrieval.
- Sharing and export.
- Consent and authorization changes.
- Failed or denied access attempts.
- Exceptional administrative access.

Rules:

- Audit records must not unnecessarily duplicate sensitive content.
- Audit history must be protected against unauthorized modification.
- Audit retention must be defined by security and legal policy.
- Access to audit records is itself subject to authorization and audit.
- Failed attempts should be recorded at a level proportionate to security risk.
- Audit logging must not expose secrets, OTP values, credentials, or unnecessary raw personal content.
- Operational logs and security audit records are distinct concerns.

## 13. Temporal and historical data contract

### 13.1 Transaction Time

Transaction Time describes when a record or revision was stored in the platform.

It supports questions such as:

- When did Tookepa learn this information?
- When was this correction recorded?
- What did the system know at a particular point in time?

### 13.2 Valid Time

Valid Time describes when the information is considered true or applicable in the real world.

It supports questions such as:

- When was the person employed?
- During which period was a role active?
- When did a relationship or authorization apply?

### 13.3 Historical rules

- Transaction Time and Valid Time must not be conflated.
- A late-entered historical fact must preserve both its actual validity period and its later recording time.
- Corrections must not silently erase the prior value or its provenance.
- Role Assignments, Memberships, Relationships, Consent, Authorization, and important Claims require historical lifecycle semantics.
- Reports and Insights must preserve the version and source state from which they were generated.
- Superseded, rejected, expired, and withdrawn records must remain distinguishable.
- Not every table requires a full bitemporal implementation.
- The physical strategy may use revision records, effective date ranges, append-only events, or a selective temporal design.
- The chosen physical strategy must preserve the logical ability to reconstruct important historical states.

## 14. Goals, Growth Plans, and Progress

### 14.1 Goal

A Goal is a subject-owned desired outcome within a Context.

It may include:

- Subject.
- Goal category and description.
- Context.
- Priority.
- Status.
- Target period or target date.
- Origin and motivation.
- Supporting Claims or Insights.
- Creation and review history.

A Goal is not a system recommendation unless explicitly identified as such.

### 14.2 Growth Plan

A Growth Plan is a structured approach to pursuing one or more Goals.

It may include:

- Subject.
- Related Goals.
- Plan version.
- Purpose and Context.
- Start and end dates.
- Actions and milestones.
- Responsible participants.
- Source Insights and evidence.
- Status and revision history.

A new plan must not silently erase a prior plan.

### 14.3 Growth Progress

Growth Progress records an event, observation, reflection, milestone, or outcome related to a Goal or Growth Plan.

It must support:

- Subject.
- Related Goal and Plan.
- Event type.
- Contributor and recording Actor.
- Source and context.
- Event time and recorded time.
- Evidence references.
- Status and correction history.

Progress must be appendable over time and must not be reduced to a single mutable percentage when the underlying history matters.

## 15. Data lifecycle, privacy, retention, and deletion

Every domain must have an explicit lifecycle appropriate to its sensitivity and purpose.

The contract distinguishes:

- Active.
- Inactive.
- Suspended.
- Expired.
- Withdrawn.
- Superseded.
- Archived.
- Deleted or anonymized, where legally permitted and required.

Rules:

1. Deactivation is not the same as deletion.
2. Revoking access does not delete historical evidence.
3. Deleting an Account does not automatically delete a Profile Subject shared with other valid Accounts.
4. Deleting a subject must consider legal retention, linked reports, evidence, audit, and derived information.
5. Financial records must remain in their separate retention domain.
6. Deletion and anonymization must propagate to dependent data according to a documented policy.
7. Legal holds and mandatory retention must be considered.
8. Data minimization applies to collection, storage, processing, analytics, and audit.
9. Derived Claims and Insights must be reviewed when their source data is deleted, withdrawn, or invalidated.
10. No destructive cascade behavior may be assumed from conceptual relationships.

Exact retention periods, deletion exceptions, and jurisdiction-specific rules remain pending legal and security policy decisions.

## 16. Logical relationship and cardinality contract

The following cardinalities describe the target domain semantics, not database constraints:

| Relationship | Logical cardinality | Rule |
|---|---|---|
| Account → Membership | 1 to many | An Account may connect to multiple subjects |
| Profile Subject → Membership | 1 to many | A subject may connect to multiple Accounts |
| Profile Subject → Role Assignment | 1 to many | Roles are contextual and time-dependent |
| Role Assignment → Role | many to 1 | Each assignment identifies one role definition |
| Role Assignment → Context | many to 1 | Each assignment has a defined context |
| Profile Subject → Relationship | 1 to many | Multiple relationships may exist |
| Organization → Organization Membership | 1 to many | Organization membership is explicit |
| Profile Subject → Organization Membership | 1 to many | A subject may belong to multiple organizations |
| Organization → Group | 1 to many or optional | Depends on the approved group model |
| Profile Subject → Claim | 1 to many | Claims belong to a subject |
| Claim ↔ Evidence | many to many | Evidence may support multiple claims |
| Profile Subject → Assessment | 1 to many | Assessments belong to their subject |
| Assessment → Participant | 1 to many | Multiple participants and roles are supported |
| Assessment → Response | 1 to many | Responses belong to an assessment |
| Assessment → Score | 1 to many | Scores may represent multiple dimensions |
| Assessment → Report | 1 to zero or many | Multiple independent reports are supported |
| Report → Insight | 1 to many or optional | Reports may contain or reference insights |
| Insight ↔ Claim | many to many | Insights may use multiple claims |
| Insight ↔ Evidence | many to many | Insights may reference multiple evidence items |
| Profile Subject → Consent | 1 to many | Consent is purpose- and scope-specific |
| Profile Subject → Authorization | 1 to many | Grants are independent and scoped |
| Profile Subject → Access Audit | 1 to many | Access events are traceable |
| Goal → Growth Plan | 1 to many | A goal may have multiple plans over time |
| Growth Plan → Growth Progress | 1 to many | A plan may have multiple progress records |

These cardinalities do not prescribe foreign-key names, uniqueness, indexes, delete behavior, or Prisma relation syntax.

## 17. Logical API contract and trust boundaries

This section defines API semantics only. It does not approve endpoint paths, DTO implementations, or production API changes.

Logical operations include:

- Resolve or create a Profile Subject through a verified identity workflow.
- Link or unlink an Account through Membership.
- Read an authorized Profile overview.
- Read an authorized Profile Domain or Section.
- Create or revise profile information with provenance.
- Record and review Claims and Evidence.
- Start an Assessment for an explicit Subject.
- Record participant roles and Responses.
- Read authorized Assessment history.
- Generate and retrieve authorized Reports.
- Manage Consent and Authorization.
- Review relevant access history.
- Create Goals, Growth Plans, and Progress records.

Trust-boundary rules:

- The authenticated Account is derived from trusted authentication context.
- A client-provided Subject ID is a requested target, not proof of ownership or access.
- Every write identifies the Actor and preserves the Contributor where different.
- Every sensitive read and write evaluates current Authorization.
- Purpose and information category must be available to policy evaluation where relevant.
- API responses must not expose records outside the authorized scope.
- DTO validation must reject inconsistent Subject, participant, and resource relationships.
- Report retrieval must enforce authorization and ownership semantics.
- Existing insecure or placeholder endpoints must not be treated as production-ready merely because a logical API operation is defined.

## 18. Data migration and backward-compatibility contract

Future migrations must be additive and controlled wherever practical.

Mandatory principles:

1. Preserve existing identifiers unless a reviewed mapping explicitly requires otherwise.
2. Do not rewrite historical migrations that have already been applied.
3. Never infer a Profile Subject mapping from an Account ID alone.
4. Preserve the original parent reference and provenance of existing ChildProfile records.
5. Preserve Assessment, Response, Score, and Report identifiers and source relationships.
6. Do not attach ambiguous historical assessments to a subject without evidence.
7. Preserve the existing `Report.assessmentId` uniqueness until a separate approved migration changes it.
8. Keep Account billing, Subscription, Wallet, and WalletTransaction in their independent domain.
9. Make data transformations deterministic, idempotent, countable, and auditable.
10. Validate source and destination record counts and relationship integrity.
11. Use staged expand, backfill, verify, switch, and contract steps where appropriate.
12. Define rollback or compensating procedures before destructive or irreversible steps.
13. Retain a clear distinction between legacy and migrated records during transition.
14. Update `TOOKEPA_DATABASE_STATE.md` after each approved physical change.
15. Do not treat this logical contract as permission to execute migrations.

### 18.1 Current legacy mapping principles

| Existing model | Current meaning | Target logical relationship | Migration caution |
|---|---|---|---|
| User | Account | Account | Do not assume User is also the Profile Subject |
| ChildProfile | Basic child record linked to parent | Candidate Profile Subject and initial profile data | Verify identity, ownership, and duplicate risk |
| Assessment | Assessment owned by User | Assessment with explicit Subject and participants | Historical Subject may be ambiguous |
| Response | Assessment answer | Assessment Evidence | Preserve respondent and recorder uncertainty |
| Score | Computed assessment dimension | Scoring result and possible Evidence input | Do not convert automatically into a confirmed Claim |
| Report | Generated report linked to Assessment and User | Independent Report artifact | Preserve historical owner semantics and payload |
| Job | Occupation reference catalog | Reference data | Never treat job skills as a user's possessed skills |
| Subscription | Account subscription | Account financial domain | Keep separate from Profile |
| Wallet | Account wallet | Account financial domain | Keep separate from Profile Subject |
| WalletTransaction | Financial ledger | Account financial domain | Preserve idempotency and ledger history |
| OtpChallenge | Authentication challenge | Account/authentication domain | Keep separate from Profile |
| OtpRateLimit | Authentication rate limit | Authentication/security domain | Keep separate from Profile |
| Invite | Invitation workflow | Invitation domain | Invitation is not verified Membership |

## 19. Acceptance scenarios

A future implementation conforming to this contract must pass at least these scenarios:

1. An Account connects to multiple Profile Subjects without automatically gaining unrestricted access.
2. Multiple authorized Accounts connect to the same Profile Subject without creating duplicate identities.
3. A child has a Profile Subject before creating an independent Account.
4. A parent-child Relationship exists while authorization remains separately scoped.
5. A parent initiates an Assessment, a child responds, and the system records the answers; all participant roles remain distinguishable.
6. A specialist records an observation while the subject remains the owner of the relevant profile information.
7. A person holds multiple Role Assignments in different Contexts at the same time.
8. A Role Assignment expires without deleting its historical record.
9. A subject belongs to multiple Organizations without any Organization gaining implicit access to private profile data.
10. Group membership does not grant unrestricted access to group members' private records.
11. A Contributor provides information and a different Actor records it.
12. A Claim is supported by multiple Evidence items and can be disputed or superseded without losing history.
13. An assessment score remains distinguishable from a confirmed personal capability.
14. A derived Insight can be traced to its input Claims, Evidence, and method versions.
15. One Assessment produces multiple independent Reports without deleting earlier Reports.
16. A Report requester, Subject, payer, wallet owner, and viewer may be different persons.
17. A legal processing basis is recorded independently of Consent.
18. Consent withdrawal affects future applicable processing without silently rewriting historical events.
19. A guardian's authority and applicable child-protection rules are checked before granting access.
20. A denied attempt to access sensitive data is recorded according to the audit policy.
21. A late-entered historical fact preserves its Valid Time and Transaction Time separately.
22. A correction preserves the prior value and the reason for the correction.
23. Account deletion does not accidentally remove a subject who remains connected to another valid Account.
24. A migration preserves historical IDs and leaves ambiguous ownership unresolved.
25. A user cannot retrieve another subject's Report merely by supplying its identifier.
26. A financial transaction remains independent of the Profile Subject and retains its idempotency guarantees.

## 20. Non-functional requirements

The eventual physical and API design must address:

- Privacy by design and data minimization.
- Least-privilege authorization.
- Tenant and Organization isolation.
- Traceable provenance.
- Historical reconstruction for important changes.
- Consistent identity resolution.
- Idempotent write operations where retries are possible.
- Safe concurrency for membership and authorization changes.
- Auditable migrations.
- Query performance for subject-centric profile views.
- Versioned instruments, scoring methods, reports, and insights.
- Secure handling of child and adolescent information.
- Internationalization of user-facing labels without changing canonical data semantics.
- Data export, correction, retention, and deletion workflows.

These requirements do not prescribe a specific database, ORM, policy engine, event architecture, or storage technology.

## 21. Decisions intentionally left open

The logical contract is complete in scope, but the following decisions remain outside its approval boundary:

1. Exact Prisma model and enum names.
2. Physical separation or consolidation of Organization and Group.
3. Physical representation of Profile and Profile Sections.
4. Exact identity verification and subject-merge workflow.
5. Whether provenance is represented through shared records, domain-specific fields, or a hybrid.
6. Physical strategy for temporal history.
7. Authorization policy engine and grant representation.
8. Exact audit event catalog and retention period.
9. Legal bases, guardian authority, age thresholds, and jurisdiction-specific consent requirements.
10. Exact API routes, DTOs, guards, and response shapes.
11. Physical strategy for multiple Reports per Assessment.
12. Historical mapping of existing ChildProfile and Assessment records.
13. Retention, anonymization, and deletion periods.
14. Organization and Group hierarchy rules.
15. Exact migration order, backfill strategy, and rollback procedures.

Each decision must be documented in the appropriate architecture, security, legal, API, or database artifact before implementation.

## 22. Contract status and approval boundary

This document now contains the detailed logical contract for the universal personal insight profile and the C1–C10 architecture.

**Completed in P621:**

- Canonical identity and Account separation.
- Membership, Relationship, and Authorization separation.
- Contextual Role Assignment.
- Organization and Group semantics.
- Claims, Evidence, Insight, and universal Provenance.
- Assessment participants and Report lifecycle.
- Consent and Processing Legal Basis separation.
- Access Audit semantics.
- Transaction Time and Valid Time semantics.
- Goals, Growth Plans, and Progress.
- Lifecycle, migration, API trust boundaries, and acceptance scenarios.

**Not approved by this document:**

- Physical database or Prisma design.
- Migration execution.
- Production API or application changes.
- Legal interpretation or jurisdiction-specific compliance policy.
- Production security policy values and retention periods.

**Status:** Detailed logical contract completed; pending founder review and explicit approval. No physical implementation is authorized by this status.
