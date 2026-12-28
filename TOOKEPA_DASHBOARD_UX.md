# Tookepa — Dashboard Product UX Specification

**Status:** Product/UX specification approved for implementation planning  
**Date:** 2026-12-28  
**Version:** 0.1  
**Scope:** Authenticated dashboard information architecture, personal space, collaboration-space entry points and responsive states  
**Related:** `TOOKEPA_PROFILE_UX.md`, `TOOKEPA_COLLABORATION_AND_MEMBERSHIP_MODEL.md`, `TOOKEPA_PROFILE_DATA_CONTRACT.md`

> This document defines the first dashboard UX milestone. It does not approve new API contracts, Prisma models, migrations, database changes or nonfunctional actions. UI must use verified existing data and must not fabricate memberships, tasks, scores or organization status.

## 1. Dashboard purpose

The dashboard is the authenticated user's home and the navigation hub for their personal growth and collaboration activity. It must clearly distinguish:

1. **Personal Space:** the user's own account, personal insight profile, assessments, reports and growth journey.
2. **Collaboration Spaces:** separate contexts in which the user participates as a family member, connected peer, organization employee, manager or team member.

The dashboard must not treat a person managed in a collaboration context as a child account or subordinate identity.

## 2. Information architecture

### 2.1 Global dashboard shell

- Keep the existing authenticated dashboard shell, ribbon navigation and floating assistant behavior.
- Keep the floating assistant restricted to authenticated dashboard pages; it must not appear on public marketing pages.
- Preserve the existing four locales: fa, en, ar and zh; direction must follow locale (fa/ar RTL, en/zh LTR).
- Preserve the brand palette centered on `#39296a` and `#83205e`, with compatible neutral surfaces.
- Internal navigation stays in the same tab.
- The active personal/workspace context must be visible and unambiguous.

### 2.2 Dashboard landing page

Recommended hierarchy:

1. **Welcome header:** user's display name, short contextual greeting and current personal-space context.
2. **Personal journey summary:** latest assessment state, validated six-dimension result only when completed, and next meaningful action.
3. **Personal quick actions:** profile, assessment, report and growth plan where those capabilities are actually available.
4. **Collaboration spaces overview:** active/pending spaces only when returned by a real authorized API; otherwise show a truthful empty state or a clearly marked planned state.
5. **Recent activity:** only persisted, authorized events; omit this section until a real source exists.
6. **Guidance card:** short explanation that assessment is a starting point, not a fixed label.

### 2.3 Personal Space

Personal Space is always owned and controlled by the signed-in user. It includes:
- account profile and settings;
- personal insight profile;
- the user's own assessments and reports;
- personal goals and growth plans;
- private conversations and confirmed memory, subject to their own controls.

A parent, referrer, manager or organization administrator does not gain access to these items merely because of a relationship or membership.

### 2.4 Collaboration Spaces

A dedicated area will eventually list:
- family/guardian spaces;
- referral or peer connections;
- organization workspaces;
- friend/team workgroups.

Each card must show the space name, context type, the current user's role, membership status and a safe next action. Do not mix family labels with organization/team labels. Use **Member / عضو** as the general term for a person participating in a connection or workspace. Use **Child / فرزند** only for an actual family or guardian relationship; never use it as the generic label for peers, employees or team members.

For the initial UI milestone:
- render only data supported by an existing, verified API;
- if no collaboration API exists, show an honest empty/planned state without fake members or tasks;
- do not expose active-looking create, invite, transfer or task buttons until their backend workflows exist.

## 3. Context switching

- Personal Space is the default landing context.
- Entering a Collaboration Space must show its name and the user's workspace-scoped role in the header.
- Switching context must be explicit and reversible.
- The user must never mistake an organization/team view for their private personal profile.
- Membership in one workspace must not imply membership in another.

## 4. States and loading

The landing page must represent at least:
- initial loading;
- no completed assessment;
- assessment in progress;
- assessment abandoned;
- assessment completed with all six valid scores;
- request/authentication/permission/service error;
- no collaboration spaces;
- pending invitations (only if backed by API);
- active collaboration spaces (only if backed by API).

A missing assessment is not an error. A partial or malformed score set must never be shown as a completed result. Error messages should be localized and actionable without leaking internal details.

## 5. Responsive behavior

- Desktop: personal journey is the primary column; collaboration overview is a secondary column or a full-width section below it.
- Tablet: cards reflow to two columns where practical.
- Mobile: single-column flow, clear section headings, compact cards, no horizontal overflow, and context switching remains reachable.
- Preserve readable text and touch targets; do not hide key state labels behind hover-only behavior.

## 6. Accessibility and interaction

- Use semantic landmarks and heading order.
- Every icon-only control needs an accessible name.
- Keyboard focus must be visible.
- Status must be conveyed by text/icon as well as color.
- Avoid inert controls styled as buttons.
- Loading and error changes should be announced appropriately.

## 7. Data and security constraints

- The authenticated identity comes from the existing trusted session/JWT path, never from a client-supplied user ID.
- Personal data, workspace membership and workspace tasks are separate data scopes.
- Referral codes are connection/discovery mechanisms, not access tokens.
- Organization employment or team membership does not grant access to personal assessment/report/conversation/memory data.
- Any future task assignment or transfer must be authorized within the workspace and recorded in an audit history.
- No sample/demo data may be presented as the signed-in user's actual data.

## 8. Implementation sequence

### P754 — Dashboard visual and navigation foundation
- Refine the existing dashboard page without discarding its verified assessment state handling.
- Separate Personal Space from Collaboration Spaces visually.
- Add only truthful empty/planned states until membership APIs are implemented.
- Keep all four locales complete.
- Add component-level or page tests for loading, assessment states, locale direction and empty collaboration state.

### P755 — Personal profile and insight journey
- Connect the profile overview to the approved logical profile contract.
- Preserve account profile vs personal insight profile separation.
- Do not change physical schema until a separately reviewed data design is approved.

### P756 — Collaboration entry points
- After membership API design and approval, implement referral connection and organization onboarding UI.
- Add scoped workspace context and membership status.
- Keep family guardian flows distinct.

### P757 — Workspace tasks
- Only after task domain/API design, implement assignment, transfer, status and activity UI.

## 9. Acceptance criteria for P754

- The dashboard clearly distinguishes Personal Space and Collaboration Spaces.
- Existing assessment state behavior and validated score display remain intact.
- No fake collaboration spaces, members, tasks or invitations are displayed.
- All new visible strings are present in fa/en/ar/zh.
- RTL/LTR layouts are correct.
- Mobile layout has no horizontal overflow.
- No Prisma, migration or database changes are made in P754.

## P755 implementation note — personal profile and latest report

The dashboard now supplements the existing assessment journey with authenticated account and report summaries:

- The account summary reads `GET /auth/me`; it displays only the signed-in user's name and phone and links to the existing profile page.
- The latest report summary reads the new owner-scoped `GET /reports/me` endpoint. A report link is rendered only when the endpoint returns a real report ID.
- A missing report is represented as an empty state; a request failure is represented separately. No placeholder report, generated report ID, or report content is fabricated.
- The report detail continues to use the existing owner-scoped `GET /reports/:id` route.
- The backend latest-report lookup is filtered by the JWT-derived user ID and ordered by creation time. The client never supplies the owner ID.
- New visible copy is translated in fa/en/ar/zh. Dates use the shared locale-aware formatter.
- This step adds an API read endpoint and tests, but does not change Prisma contracts, schema, migrations, database records, or report generation/provider behavior.

P755 validation remains pending until CI and the user's local checks complete.

## P756 — Complete the personal journey with verified capabilities

The dashboard must present the user's personal journey as one coherent experience while keeping the underlying domains separate:

- **Assessment:** use the existing authenticated GET /assessment/me response and validated six-dimension scores. Preserve loading, not-started, in-progress, abandoned, completed and error states.
- **Personal Insight Profile:** do not label the existing /profile account-settings page as the Personal Insight Profile. The current page reads and updates account identity fields through /auth/me and /users/me; it is not the canonical insight profile. A dedicated insight-profile route and a verified owner-scoped data contract/API are not present in this branch yet.
- **Report:** use the owner-scoped GET /reports/me latest-report endpoint and existing /report/:id detail page. Show only real report status, date and available content.
- **Growth Plan / 90-day path:** the current /gap-plans service verifies report ownership but deliberately returns 503 GAP_PLAN_PERSISTENCE_NOT_CONFIGURED; there is no dashboard growth-plan page or persisted 90-day plan to display. Do not generate placeholder milestones, progress, dates or a fake plan. Keep this capability clearly unavailable/planned until persistence and a real contract are implemented.

Implementation must not infer insight-profile data from account fields, report payloads or assessment scores. Each section needs its own loading, empty and error semantics where applicable. Keep all visible copy complete in fa/en/ar/zh and preserve RTL/LTR behavior.

P756 is a frontend/product milestone only until a separate data/API design is approved. It does not authorize Prisma, migration or database changes.
