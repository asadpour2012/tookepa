# Tookepa — Comprehensive Personal Insight Profile UX

**Status:** UX design specification
**Date:** 2026-12-22
**Scope:** Product and experience design only
**Related decision:** PROJECT_CONTEXT.md — Section 37, Tookepa User Intelligence & AI Roadmap

---

## 1. Purpose

The Comprehensive Personal Insight Profile is the central, gradually evolving record of a person's interests, abilities, experiences, circumstances, goals, and growth.

It must be distinct from the account profile.

- **Account profile:** Identifies the account and contains account-related information such as phone number and account role.
- **Personal insight profile:** Helps Tookepa understand the person and build a progressively more accurate picture of their development needs and opportunities.

The profile is not a one-time registration form. It is a long-term, user-controlled process of discovery and understanding.

## 2. Product principles

1. Ask only questions that have a clear purpose.
2. Collect information gradually instead of presenting a long form.
3. Explain briefly why each requested piece of information matters.
4. Let users skip optional questions and return later.
5. Avoid asking for information already available and sufficiently reliable.
6. Distinguish user-provided information from assessment results, observations, and AI-generated interpretations.
7. Let users review and correct their information.
8. Never present an inference as a confirmed personal fact.
9. Make privacy, consent, and control visible.
10. Provide useful value as the profile develops; do not make users complete every section before benefiting from Tookepa.

## 3. Initial audience and extensibility

The first experience should prioritize:

- Students and teenagers.
- Parents or guardians who use Tookepa to support a child.

The underlying experience must remain extensible to:

- University students.
- Employees and job seekers.
- Business owners and managers.
- Other adults and professional groups.

The profile should therefore have a shared foundation and context-dependent sections. Different audiences must not be forced through an identical questionnaire.

When a parent or guardian manages a child's profile, the system must clearly distinguish the account owner from the person whose information is being collected. These family-specific access, consent and visibility rules must be designed before implementation. They must not define the general membership model used for peers, employees or team members.

## 4. Information architecture

The proposed route is:

`/profile/insights`

This route represents the personal insight profile and must remain separate from `/profile`, which represents account information.

The page consists of four main areas:

### 4.1 Profile overview

At the top of the page:

- Page title: Personal Insight Profile.
- A short explanation of what the profile is used for.
- A concise indication of the profile's current state.
- A primary action to continue the next useful discovery step.
- A list or grid of the profile's main sections.

The overview must not imply that Tookepa already knows information that has not been collected.

### 4.2 Profile sections

The profile is organized into eight conceptual sections:

| Section | Purpose | Example information |
|---|---|---|
| 1. Basic information | Establish essential personal context | Preferred name, age range, location at an appropriate level |
| 2. Education and experience | Understand the person's current and previous context | Education stage, field of study, activities, work or project experience |
| 3. Interests and values | Understand what attracts and motivates the person | Topics of interest, preferred activities, personal and work values |
| 4. Abilities and skills | Identify existing capabilities and areas to develop | Skills, strengths, self-reported abilities, demonstrated capabilities |
| 5. Goals and aspirations | Understand desired outcomes | Short-term goals, long-term aspirations, preferred directions |
| 6. Circumstances and resources | Understand relevant practical constraints | Available time, learning opportunities, access to resources, relevant limitations |
| 7. Assessment results | Bring formal assessment evidence into one place | Completed assessments, results, dates, and related reports |
| 8. Experience and progress | Track development over time | Completed activities, projects, milestones, reflections, and feedback |

These are information domains, not eight mandatory forms. Each domain can contain multiple small discovery steps.

### 4.3 Next recommended step

The page should guide the user toward one useful next action.

Examples:

- Complete one missing basic detail.
- Explore an important interest.
- Add a skill or experience.
- Clarify a development goal.
- Review a completed assessment.

The recommendation should be based on actual profile data and the user's context. Until a recommendation engine exists, the interface must not pretend that an AI recommendation has been generated.

### 4.4 Recent profile activity

When supported by real data, show a concise history of meaningful changes:

- Information added or updated.
- Assessment completed.
- Goal created or revised.
- Progress milestone recorded.

Do not display fabricated activity or placeholder history as real user data.

## 5. Section-level interaction

Each section should have:

- A clear title.
- A short explanation.
- A visible state: not started, in progress, or completed.
- A concise description of what is missing or available.
- An action to continue or review.
- An indication when the information was last updated, when that information is available.

Opening a section should lead to a focused experience rather than displaying every question at once.

Questions should be grouped into short, meaningful steps. The interface should support appropriate input types, including:

- Single-choice and multiple-choice answers.
- Short text.
- Longer descriptions when necessary.
- Date or year selection when relevant.
- Skill or interest selection.
- Optional evidence or examples.

The chosen input must match the question. Do not use long free-text fields when structured choices are more useful.

## 6. Progressive discovery

The system should collect information through several complementary methods:

1. Direct questions in the profile.
2. Adaptive conversational questions.
3. Short assessments and interactive activities.
4. Information derived from completed Tookepa assessments.
5. Projects, examples, and user-provided evidence.
6. Reflections and progress updates.
7. Feedback from other people, only where appropriate and with suitable consent.

These methods must contribute to a coherent profile without repeatedly asking the same question.

A discovery step should be offered when it is relevant, timely, and likely to provide value. Users should be able to postpone nonessential steps.

## 7. Completion and progress representation

The profile overview may eventually show an overall completion indicator and section-level progress.

However:

- Completion must be calculated from actual stored information and defined completeness rules.
- A section must not be considered complete merely because the user opened it.
- Optional information must not unnecessarily prevent completion.
- A skipped question must not be represented as an answer.
- Unknown information must remain distinct from an explicit negative answer.
- The system must not show a fabricated percentage or arbitrary completion score.

Until the data model and completeness rules are defined, the UI should use neutral states such as "Not started" and "In progress" instead of invented percentages.

## 8. Information provenance and trust

The future data model must distinguish at least these information categories:

- User-provided information.
- Parent- or guardian-provided information.
- Assessment results.
- Evidence and examples.
- Feedback from other people.
- AI-generated analysis and interpretation.

Where applicable, each item should retain:

- Source.
- Creation or observation time.
- Last update time.
- Confidence or reliability.
- Consent and visibility context.
- Relevant assessment or model version.
- Historical changes.

AI-generated interpretations must be visibly distinguishable from confirmed information. Users must be able to challenge or correct information that does not reflect their actual circumstances.

## 9. Privacy and user control

The experience must support the following principles:

- Clear explanation of why information is requested.
- Appropriate consent before collecting or using sensitive information.
- Special protection for children and teenagers.
- Role-based access for parents, guardians, and other authorized parties.
- Clear distinction between information visible to the user and information shared with others.
- Ability to review and correct personal information.
- Appropriate deletion, retention, and access policies.
- Collection of only the information necessary for a defined purpose.

Do not expose a person's personal insight profile to a parent, guardian, referrer, manager or another account merely because of an assumed relationship or membership. Access must follow explicit, purpose-specific authorization and applicable consent rules.

## 10. Visual and interaction direction

The page should feel like a personal growth workspace, not an administrative data-entry screen.

Design direction:

- Reuse the existing Tookepa dashboard layout and navigation patterns.
- Preserve the existing brand identity and dashboard visual language.
- Use clear hierarchy, restrained surfaces, and readable spacing.
- Prefer compact section cards or grouped panels.
- Make section states understandable without relying on color alone.
- Support Persian and Arabic RTL layouts and English and Chinese LTR layouts.
- Ensure responsive behavior on mobile and desktop.
- Keep the distinction between account information and personal insight visually and semantically clear.

Do not introduce unrelated colors, decorative effects, or artificial completion indicators.

## 11. Proposed page hierarchy

The initial page structure should follow this order:

1. Page heading and short introduction.
2. Profile overview and actual progress state, when available.
3. Next useful discovery step.
4. Eight profile sections.
5. Recent activity, when real activity data exists.
6. Privacy and information-control entry point.

The user should understand what the profile is, what it contains, and what they can do next without reading a long explanation.

## 12. Initial release boundaries

The first implementation should not attempt to build the entire Tookepa Intelligence vision.

Recommended initial scope:

- Establish the independent personal insight profile page.
- Define the shared profile structure.
- Prioritize the student and parent experiences.
- Support review and gradual completion.
- Connect existing assessment results only after their data contracts are verified.
- Keep unsupported sections clearly identified as not yet available.
- Avoid fabricated data, scores, recommendations, or completion percentages.

The following remain outside this UX-only phase:

- Database migrations.
- New backend APIs.
- AI orchestration and specialist advisors.
- Automated recommendations.
- Long-term progress analytics.
- External feedback workflows.

## 13. Acceptance criteria for the UX design

The design is ready for the next phase when:

1. Account information and personal insight information are clearly separate.
2. The proposed route and navigation entry are agreed upon.
3. The eight information domains and their purposes are clear.
4. Student and parent journeys are distinguishable.
5. The gradual discovery experience is defined.
6. Skipping, reviewing, and correcting information are accounted for.
7. Completion states do not depend on invented values.
8. Privacy, consent, and child-protection requirements are represented.
9. The design supports all four Tookepa locales and both text directions.
10. The design can be mapped to a future data contract without prematurely assuming database fields or API behavior.

## 14. Next step after approval

After the UX structure is reviewed and approved:

1. Audit the current backend models and APIs against these eight information domains.
2. Identify reusable existing entities and genuine data gaps.
3. Define the canonical personal insight profile data contract.
4. Define ownership, parent-child relationships, consent, provenance, and access rules.
5. Design the API contract.
6. Implement the backend and frontend incrementally.

No database or API changes should be made solely on the basis of this UX document.

## 12. Collaboration context and member terminology — founder decision, 2026-12-28

The profile experience must distinguish the person's private insight profile from their participation in family, referral, organization and team contexts.

- “Child” is a contextual member concept, not a family-only identity category.
- Use “فرزند” only in a family/guardian context. Use “عضو متصل”, “عضو گروه” or “کارمند” in referral, peer and organization contexts.
- A user/referral code connects people only after the applicable acceptance flow. It does not grant access to the other person's personal insight profile, assessment, report, memory or conversations.
- Organization onboarding is a separate workflow: organization application/verification, personnel invitation or registration, each person's own account and acceptance, then scoped membership.
- Personal dashboard, family management and collaboration workspaces must be separate navigation contexts.
- Workspace membership and workspace roles must not be inferred from global account roles or family relationships.
- Task assignment/reassignment belongs to a workspace and must not transfer ownership of a person's profile data.
- Future versions may support multiple independent workgroups, including invitees who are not connected through a referral chain.

See `TOOKEPA_COLLABORATION_AND_MEMBERSHIP_MODEL.md` for the domain boundaries and phased delivery. This is a product/UX decision; it does not approve API, Prisma, migration or database changes.
