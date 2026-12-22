# Tookepa — Universal Personal Insight Profile Data Contract

**Status:** Proposed domain contract — detailed review pending
**Date:** 2026-12-22
**Architecture decisions:** D1–D10 approved by the founder on 2026-12-22
**Scope:** Universal identity, personal insight, provenance, consent, authorization, and API contract
**Audience:** All current and future Tookepa audiences

**Related documents:**
- `PROJECT_CONTEXT.md` — Section 37
- `TOOKEPA_PROFILE_UX.md`
- `TOOKEPA_PROFILE_DATA_AUDIT.md`

> This document defines the universal logical contract for understanding individuals across different life stages, roles, and contexts. Architecture decisions D1–D10 have been approved. The detailed data contract remains subject to review. This document does not prescribe Prisma models, database columns, migrations, or production API implementation.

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