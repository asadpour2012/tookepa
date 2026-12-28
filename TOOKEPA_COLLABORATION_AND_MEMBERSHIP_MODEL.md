# Tookepa — Relationships, Membership & Collaboration Domain

**Status:** Product-domain decision approved by the founder on 2026-12-28  
**Version:** 0.1 — conceptual/product specification  
**Scope:** Product semantics, collaboration UX, logical domain boundaries and phased delivery  
**Related documents:** `PROJECT_CONTEXT.md`, `TOOKEPA_PROFILE_UX.md`, `TOOKEPA_PROFILE_ARCHITECTURE_DECISIONS.md`, `TOOKEPA_PROFILE_CONCEPTUAL_DATA_MODEL.md`, `TOOKEPA_PROFILE_DATA_CONTRACT.md`

> This document defines a general membership and collaboration model across personal connections, families, organizations and teams. “Child / فرزند” is reserved for an actual family or guardianship context; it is not the universal name for a person connected to or participating in Tookepa. This is a product and conceptual-domain decision only; it does not authorize API, Prisma, migration, database, or production permission changes.

## 1. Product decision

In Tookepa, **Member is the general concept for a person participating in a relationship or collaboration space**. A person remains one independent Tookepa user/profile and may participate in several relationships and collaboration spaces. Family/guardian relationships are one specific context, not the definition of membership.

User-facing terminology must be selected by context:
- Family context: child / فرزند, where legally and socially appropriate.
- Personal or friend network: connected member / عضو متصل.
- Organization: employee or organization member / کارمند یا عضو سازمان.
- Team or workgroup: team member / عضو گروه کاری.

Do not force all contexts to use the family term in the UI.

## 2. Separate concepts — never collapse them into one permission

| Concept | Meaning | What it does not imply |
|---|---|---|
| Account / User | Authenticated person with their own identity | Membership in another person's account |
| Personal Insight Profile | Private, person-owned information and growth record | Automatic visibility to a referrer, parent, manager or organization |
| Relationship | A typed connection between two users or an organization and a user | Permission to read personal data |
| Collaboration Space | A bounded group/workspace with its own purpose and membership | Ownership of members' personal accounts |
| Membership | A user's participation in a space with a scoped role and status | Global authority outside that space |
| Member | A person participating in a specific relationship or collaboration space | A separate human identity, a subordinate account or necessarily a minor |
| Task Assignment | A scoped delegation of work to a member | Transfer of account ownership or personal profile access |

Family guardianship, referral/invitation, organizational employment and friend/team connections are distinct relationship types. Authorization must be derived from an explicit permission policy for the requested resource and action, not merely from the existence of a relationship.

## 3. Supported collaboration scenarios

### 3.1 Person-to-person referral or connection

1. Each user has a shareable Tookepa user/referral code.
2. Another user enters the code or follows an invitation link.
3. The target user sees who is requesting the connection and the intended purpose.
4. The connection becomes active only after the required acceptance/consent.
5. The connection may enable permitted collaboration features, but does not expose private profile, assessment, report, memory or conversation data by default.

A referral code is a discovery/connection mechanism, not an authorization token.

### 3.2 Organization and workforce

1. An organization submits a dedicated registration/application form and supplies its required identity and administrative details.
2. The organization is verified/approved according to a future-defined policy before it can manage a workspace.
3. Personnel are invited or registered through a controlled organization workflow.
4. Each employee joins using their own account and accepts the membership and relevant data-use terms.
5. Employees appear as organization members within that organization's workspace.
6. Authorized organization roles can create, assign, reassign and monitor work tasks within the organization's scope.

Organization membership must not silently grant access to personal assessment results, private conversations, personal memories or unrelated profile domains. Any workforce analytics must use a separately defined purpose, minimum necessary data, transparency and lawful basis/consent where required.

### 3.3 Friends and small teams

The first collaboration foundation should leave room for small groups of friends or peers. In later versions, users may create multiple independent workgroups and invite people who are not connected through the original referral chain. Membership in one group must not imply membership or access in another.

## 4. Task collaboration

Within a collaboration space, authorized roles may:
- create a task with title, description, priority, due date and status;
- assign it to an eligible member;
- transfer/reassign it to another eligible member;
- record who assigned or transferred it, when, and why where required;
- track status, completion evidence and progress;
- view only tasks and metadata permitted by the space role.

Task assignment and transfer must be auditable and scoped to one workspace. A task transfer changes its responsible member; it does not transfer personal data ownership. The task lifecycle, concurrency rules, notifications and acceptance behavior require a dedicated implementation design before coding.

## 5. Membership roles and access boundaries

The conceptual model must support workspace-scoped roles such as:
- Owner / Organization administrator;
- Manager / Coordinator;
- Member / Employee;
- Guest / invited collaborator (later phase).

Exact role names and permissions are not yet approved. Do not reuse global account roles as workspace roles.

Minimum invariants:
1. Every membership belongs to exactly one collaboration space and one user/profile subject.
2. A user can have multiple memberships in different spaces.
3. Membership has an explicit lifecycle (invited, pending, active, suspended, left, removed).
4. Membership termination revokes workspace access without deleting the user's account or personal profile.
5. A referral, family or employment relationship alone never grants access to private profile data.
6. Every task operation is authorized against the relevant workspace and membership.
7. Sensitive profile/assessment/report/conversation data requires its own purpose-specific access and consent policy.
8. Minors' family/guardian safeguards remain separate and cannot be bypassed by a team or organization membership.

## 6. Phased delivery

### Phase A — foundation and current product UX
- Clarify dashboard navigation so personal profile and collaboration spaces are separate.
- Introduce a conceptual “Connections & Workspaces” area without exposing nonfunctional controls as completed features.
- Keep any existing family/guardian profile behavior clearly labeled as family context; do not reuse it as the generalized membership implementation.
- Define dashboard states for no workspace, invitation pending, active membership and organization workspace.

### Phase B — referral connections and organization onboarding
- User code / invitation flow with explicit acceptance.
- Organization application form and verification workflow.
- Organization member invitation/onboarding.
- Scoped membership roles and revocation.
- Do not assume that the current `ChildProfile` stub provides these capabilities.

### Phase C — tasks inside a workspace
- Workspace task creation, assignment, reassignment, status and audit history.
- Authorization and notification rules.
- Task views for member and manager.

### Phase D — multiple groups and external collaborators
- Multiple workspaces per user.
- Invitations to non-referral users.
- Independent membership, roles and task boards per workspace.
- Cross-workspace access remains denied unless explicitly granted.

## 7. UX requirements

- The personal dashboard must not conflate “my personal progress” with “people I manage” or “workspaces I belong to”.
- Show the active workspace name and role when the user enters a workspace.
- Provide clear context switching between personal space and collaboration spaces.
- Explain why a connection or organization invitation is requested and what data becomes visible.
- Provide accept, decline, leave and report/block pathways where applicable.
- Do not use the family label “فرزند” for organization employees, friends or general team members.
- Make pending, active, suspended and ended membership states distinguishable.
- On small screens, keep primary task actions and current workspace context visible.

## 8. Acceptance criteria for the conceptual decision

- A user can conceptually be a manager in one workspace and a member in another.
- A person can be connected to another user by referral without exposing private profile data.
- An organization member uses their own account and retains ownership of their personal profile.
- Organization administrators can manage only organization-scoped membership and tasks, subject to approved permissions.
- Family guardian relationships remain separate from organization/team memberships.
- Multiple future workgroups can include people outside the referral network.
- The legacy technical model `ChildProfile` is not treated as the final universal membership model; general collaboration uses Member and Membership concepts.

## 9. Explicitly not approved by this document

No Prisma schema/model/enum, migration, database operation, API endpoint, global role, production authorization rule, bulk import, organization verification policy, legal basis, notification provider, or task execution workflow is approved here. Those require separate design, repository inspection and explicit implementation authorization.
