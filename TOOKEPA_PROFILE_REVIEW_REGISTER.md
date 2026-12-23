# Tookepa Profile — Review Register & Evidence Ledger

**Document type:** Long-term engineering review register
**Created:** 2026-12-23
**Scope:** Profile logical contract, physical data design, Prisma alignment, development database, migrations, indexes, ORM behavior, OTP concurrency, and wallet idempotency
**Primary purpose:** Preserve completed investigation work and prevent future developers from repeating audits without first checking existing evidence.

---

## 1. How to use this document

This document is the navigation and status register for the Profile architecture and Prisma-alignment investigation.

It does not replace the detailed technical documents. It records their status, conclusions, evidence locations, limitations, and outstanding work.

Before starting another investigation in this scope:

1. Read this register first.
2. Read the referenced section of the detailed audit.
3. Check whether new commits, migrations, schema changes, or runtime behavior have invalidated the previous evidence.
4. Repeat only the parts invalidated by new evidence.
5. Record new findings here and in the relevant detailed document.

Do not repeat a completed investigation merely because its results are not present in the current conversation.

### 1.1 Status vocabulary

Use these labels consistently:

| Status | Meaning |
|---|---|
| `APPROVED` | Explicitly approved by the founder within the stated approval boundary. |
| `VERIFIED` | Supported by direct source, database, migration, or generated-contract evidence. |
| `OBSERVED` | Seen in a source or environment, but not necessarily tested as runtime behavior. |
| `PROPOSED` | A design proposal that has not received the required approval. |
| `OPEN` | Requires further investigation, implementation, or a decision. |
| `NOT_TESTED` | Test or runtime verification has not been executed. |
| `NOT_PROVEN` | Available evidence is insufficient to establish the claim. |
| `BLOCKED` | Cannot be completed until a named prerequisite is available. |
| `SUPERSEDED` | Replaced by a later verified result; retain the historical record. |

A source-code implementation is not automatically a verified runtime behavior. A test existing in the repository is not proof that the test has passed.

---

## 2. Document map and authority

| Document | Responsibility | Current status |
|---|---|---|
| `PROJECT_CONTEXT.md` — Section 37 | Product and architecture direction for User Intelligence and Profile | Existing project-level reference |
| `TOOKEPA_PROFILE_DATA_CONTRACT.md` | Logical domain contract and invariants | `APPROVED` within its explicit scope |
| `TOOKEPA_PROFILE_PRISMA_ALIGNMENT_AUDIT.md` | Detailed evidence, database inspection, migration history, Prisma alignment, and technical findings | Investigation record; includes P615, P621, P623, and P625 findings |
| `TOOKEPA_PROFILE_PHYSICAL_DATA_DESIGN.md` | Proposed physical model and entity design | `PROPOSED`; technical review and separate founder approval required |
| `TOOKEPA_PROFILE_REVIEW_REGISTER.md` | Long-term status index, evidence map, unresolved work, and anti-duplication rules | This document |

### 2.1 Authority and conflict resolution

The logical contract is authoritative for approved domain semantics.

The physical design is not approved merely because the logical contract is approved.

The audit records observed implementation and database evidence. It does not independently authorize architectural changes.

If documents conflict:

1. Do not silently choose one version.
2. Identify whether the conflict concerns an approved decision, a proposal, or an observed implementation.
3. Check the latest source code, Git history, active Prisma contract, migrations, and database state as appropriate.
4. Record the conflict and its resolution in the relevant documents.
5. Obtain founder approval where the change crosses an approval boundary.

---

## 3. Approval boundary

### 3.1 Approved

`APPROVED`

The founder approved the logical Profile domain contract and its architecture decisions D1–D10 / C1–C10 on 2026-12-22 and 2026-12-23.

The approved scope includes logical identity, Account versus Profile Subject, membership, relationships, roles, contexts, provenance, consent, authorization concepts, and domain invariants.

See:

- `TOOKEPA_PROFILE_DATA_CONTRACT.md`
- `TOOKEPA_PROFILE_PRISMA_ALIGNMENT_AUDIT.md`, sections 17 and 18

### 3.2 Not included in that approval

The approval does not authorize:

- Physical Prisma model changes.
- Database table or column changes.
- New or modified constraints and indexes.
- Migrations or database execution.
- API or service implementation.
- Production authorization policy values.
- Jurisdiction-specific legal or retention policies.

These require technical review and separate approval as applicable.

### 3.3 Physical design

`PROPOSED`

`TOOKEPA_PROFILE_PHYSICAL_DATA_DESIGN.md` contains the proposed physical design derived from the approved logical contract.

It must not be treated as an approved implementation specification.

Before implementation:

1. Review the design against the active Prisma contract and current code.
2. Review migration compatibility and data migration requirements.
3. Review ownership, authorization, consent, provenance, and lifecycle behavior.
4. Review indexes, constraints, query patterns, and transaction boundaries.
5. Record technical approval findings.
6. Obtain separate founder approval for the physical design.

---

## 4. Completed investigation register

The following work has already been performed and must not be repeated from zero without a specific reason.

### 4.1 Logical domain contract

`APPROVED`

- Universal Profile Subject concept separated from authenticated Account.
- Actor and Contributor distinguished.
- Membership distinguished from real-world Relationship.
- Profile Role Assignment distinguished from Account security roles.
- Context distinguished from Organization and Group.
- Provenance, Evidence, Claim, Insight, Consent, and Authorization concepts documented.
- Historical validity and lifecycle requirements documented.
- Logical invariants and acceptance criteria recorded.

**Primary evidence:** `TOOKEPA_PROFILE_DATA_CONTRACT.md`

**Detailed audit references:** `TOOKEPA_PROFILE_PRISMA_ALIGNMENT_AUDIT.md`, sections 17 and 18.

Do not redesign these logical concepts as if no prior decision exists. A proposed change must identify the exact invariant or requirement that needs revision.

### 4.2 Existing migration location and history

`VERIFIED` for the reported repository evidence.

Migration source directory:

`apps/backend/migrations/app/`

Previously inspected migrations:

- `20261212T1753_init/migration.ts`
- `20261212T1810_init/migration.ts`
- `20261215T2038_add_otp_persistence/migration.ts`
- `20261217T1524_add_wallet_foundation/migration.ts`

The four migration snapshots and their hash chain were recorded in the detailed audit.

**Primary evidence:** `TOOKEPA_PROFILE_PRISMA_ALIGNMENT_AUDIT.md`, sections 19.1 and 19.12.

Do not rediscover the migration directory or repeat the initial migration inventory unless the migration tree or branch history has changed.

### 4.3 Development database inventory

`OBSERVED`

The development database was inspected and its table inventory, selected columns, relationships, constraints, indexes, and row counts were recorded.

The reported environment was:

- PostgreSQL 15.20.
- Database: `tookepa_dev`.
- Docker container: `tookepa-postgres`.
- Host port: `15432`.

Reported tables:

- Assessment
- ChildProfile
- Invite
- Job
- OtpChallenge
- OtpRateLimit
- Report
- Response
- Score
- Subscription
- User
- Wallet
- WalletTransaction

Reported row counts and structural details are in the detailed audit.

Important limitation: the principal Profile and Assessment domain tables were empty in the inspected development database. This does not prove that historical production data does not exist and does not establish domain mapping requirements.

**Primary evidence:** `TOOKEPA_PROFILE_PRISMA_ALIGNMENT_AUDIT.md`, sections 19.4–19.9.

Do not repeat the same inventory merely to rediscover the table names or the previously reported row counts. Recheck only when the database, migrations, or relevant data have changed.

### 4.4 Prisma contract and snapshots

`VERIFIED` for the recorded comparison.

The active contract source is:

`apps/backend/src/prisma/contract.prisma`

The active contract JSON was compared with the final recorded migration snapshot. The recorded result was exact equality.

Recorded evidence includes:

- Four migration snapshot folders.
- Their migration hash chain.
- A shared ProfileHash across the four snapshots.
- StorageHash, ExecutionHash, and ProfileHash from generated `contract.d.ts`.
- Active `contract.json` equality with the final snapshot.

The ORM contract source is not interchangeable with an older or generated `schema.prisma` file.

**Primary evidence:** `TOOKEPA_PROFILE_PRISMA_ALIGNMENT_AUDIT.md`, sections 19.1 and 19.8, plus the P625 addendum where available.

Re-run the comparison only if the active contract, snapshots, generated contract, or migration history has changed.

### 4.5 Index inventory and origin

`VERIFIED` for the recorded migration evidence; one historical local-versus-remote discrepancy remains `NOT_PROVEN`.

The initial migration `20261212T1810_init/migration.ts` contains the previously identified indexes:

- `Assessment_userId`
- `ChildProfile_parentId`
- `Report_userId`
- `Response_assessmentId_idx`
- `Subscription_userId_idx`

The wallet migration `20261217T1524_add_wallet_foundation/migration.ts` defines:

- `WalletTransaction_walletId_idx_2e003173`
- `WalletTransaction_walletId_createdAt_idx_5931d2fb`

The recorded migration and snapshot hashes are preserved in the detailed audit.

A previous local `git grep` did not show the wallet index names, while the remote `dev` migration evidence did. The cause of that discrepancy was not established.

Do not invent a cause or treat the discrepancy as resolved until the exact local and remote files are compared at known commit SHAs.

Potential prefix redundancy between:

- `Response.assessmentId` and `(assessmentId, itemId)`.
- `WalletTransaction.walletId` and `(walletId, createdAt)`.

is only a candidate for query-plan review. No index removal has been approved.

**Primary evidence:** `TOOKEPA_PROFILE_PRISMA_ALIGNMENT_AUDIT.md`, sections 19.7 and 19.13.

### 4.6 `temporal.UpdatedAt`

`VERIFIED` for the generated ORM contract evidence.

The recorded models using `temporal.UpdatedAt` include:

- User.updatedAt
- OtpRateLimit.updatedAt
- Wallet.updatedAt

The generated contract declares `timestampNow` for creation and update behavior.

The migration creates `timestamptz(3) NOT NULL`; the recorded migration inspection did not identify a corresponding database trigger or default that independently implements the ORM update behavior.

Consequently, do not assume that direct SQL updates automatically refresh `updatedAt`.

**Primary evidence:** `TOOKEPA_PROFILE_PRISMA_ALIGNMENT_AUDIT.md`, section 19.13.

If the ORM version or temporal contract changes, revisit this finding.

### 4.7 OTP transaction and concurrency implementation

`OBSERVED`

The inspected `requestOtp` implementation uses a transaction, upserts the rate-limit row, locks that row with `forUpdate()`, updates the request count, enforces the limit, consumes previous challenges, and creates a new challenge.

The inspected `verifyOtp` implementation locks the newest unconsumed challenge, checks attempts, updates attempt state, consumes the challenge, and performs user creation and welcome credit within the transaction.

A dedicated concurrent `requestOtp` integration test was not identified in the inspected test files.

The integration test named:

`serializes concurrent verification attempts and grants welcome credit only once`

was found in:

`apps/backend/src/modules/auth/auth.service.integration.spec.ts`

Its source code was inspected, but it was not executed during this audit.

The test requires `RUN_OTP_INTEGRATION=true` and an isolated database whose `DATABASE_URL` targets `tookepa_otp_test`. It must never be run against `tookepa_dev`.

**Primary evidence:** `TOOKEPA_PROFILE_PRISMA_ALIGNMENT_AUDIT.md`, section 19.13.

### 4.8 Wallet welcome-credit idempotency

`OBSERVED` for implementation; independent concurrent-call behavior remains `OPEN`.

The inspected WalletService:

- Ensures a wallet using an upsert keyed by `userId`.
- Uses `welcome-credit:<userId>:v1` as the welcome-credit idempotency key.
- Relies on the unique `idempotencyKey` constraint.
- Grants the welcome credit as part of the inspected OTP verification flow.

The inspected service does not establish that two independent concurrent calls to `grantWelcomeCredit` both return a successful idempotent result. A unique-key collision may cause one transaction to fail rather than return the already-created transaction.

The wallet service does not currently establish a complete generic Credit/Debit operation contract.

Do not describe generic wallet concurrency or all idempotency cases as tested.

**Primary evidence:** `TOOKEPA_PROFILE_PRISMA_ALIGNMENT_AUDIT.md`, section 19.13.

---

## 5. Outstanding work — do not mark as complete

These items are intentionally open. Their existence must not be mistaken for completed verification.

| ID | Status | Work required | Completion evidence |
|---|---|---|---|
| PR-01 | `OPEN` / `NOT_TESTED` | Add or validate a dedicated concurrent `requestOtp` integration test. | Test executed successfully against an isolated OTP test database; result and environment recorded. |
| PR-02 | `OPEN` / `NOT_TESTED` | Execute the existing concurrent OTP verification integration test in its isolated test environment. | Test output, commit SHA, and test database identity recorded. |
| PR-03 | `OPEN` | Harden or explicitly define the independent concurrent-call behavior of `grantWelcomeCredit`. | Implementation and tests demonstrate the intended idempotent outcome under concurrent calls. |
| PR-04 | `OPEN` | Add concurrency coverage for the wallet service's independent idempotency boundary. | Test result and transaction behavior recorded. |
| PR-05 | `NOT_PROVEN` | Resolve the historical local-versus-remote wallet-index grep discrepancy. | Exact local and remote file contents compared at identified commit SHAs. |
| PR-06 | `OPEN` | Review possible prefix index redundancy using actual query patterns and query plans. | Query plans, workload evidence, and an explicit retain/drop decision. |
| PR-07 | `OPEN` | Review the proposed physical Profile design technically. | Written review with model, constraints, migration, security, and compatibility findings. |
| PR-08 | `BLOCKED` where historical data is unavailable | Determine legacy data mapping for ChildProfile, Assessment, Response, Score, and Report when representative historical data is available. | Documented mapping rules and test fixtures based on valid source data. |
| PR-09 | `OPEN` | Define Report ownership, requester, and payer semantics in the target model. | Approved logical decision and corresponding physical design. |
| PR-10 | `OPEN` | Review service and endpoint authorization against the approved Profile access contract. | Endpoint/service matrix, tests, and security review evidence. |
| PR-11 | `OPEN` | Review consent, retention, deletion, and jurisdiction-specific policies before production implementation. | Explicit policy decisions and implementation acceptance criteria. |

### 5.1 Safe test execution rules

Before running any integration test:

1. Read the current test file and its setup.
2. Confirm the current branch and commit.
3. Confirm the test database is isolated.
4. Confirm the database name and connection target.
5. Never point destructive or concurrency integration tests at `tookepa_dev` or production.
6. Record the exact command, environment flags, commit SHA, and result.
7. Distinguish test discovery, test execution, and test success.

A test that was inspected but not executed must remain `NOT_TESTED`.

---

## 6. Explicitly completed work — avoid repeating it

Unless new evidence invalidates it, future work must not restart these tasks:

- Re-identifying the migration source directory.
- Re-inventorying the four migrations already listed in section 4.2.
- Reconstructing the recorded migration snapshot hash chain.
- Repeating the initial development database table inventory and reported row counts.
- Re-extracting the same selected columns and constraints already recorded.
- Repeating the initial active `contract.json` versus final snapshot comparison without a changed input.
- Re-discovering the initial index definitions and their recorded migration origins.
- Re-reading the same generated `temporal.UpdatedAt` declaration without a changed contract.
- Re-inspecting the same OTP and wallet service methods merely to reproduce the findings in this register.
- Re-asking the founder to approve the logical Profile contract, unless a specific logical decision is being changed.

This list does not prohibit targeted regression checks after relevant code, schema, migration, or environment changes.

---

## 7. Evidence provenance and reproducibility

Every future finding added to this register must include:

- Date of inspection.
- Branch name and exact commit SHA.
- Exact file path and relevant symbol, section, or line range.
- Database identity and environment, if database evidence is involved.
- Exact command or test name, where applicable.
- Whether the evidence is static source inspection, generated metadata, live database observation, or executed test output.
- Result and limitations.
- Whether the finding supersedes an earlier finding.

### 7.1 Evidence strength

Use the following distinctions:

- **Source inspected:** code or configuration was read; runtime behavior is not thereby proven.
- **Migration inspected:** migration operations were read; actual database state is not thereby proven.
- **Database observed:** a live database query returned a result at a particular time.
- **Contract compared:** two identified artifacts were compared; this does not prove runtime behavior.
- **Test executed:** the named test actually ran.
- **Test passed:** the executed test completed successfully.
- **Production verified:** only use when production evidence and authorization to inspect it actually exist.

Never upgrade a finding's status without new evidence.

### 7.2 Historical evidence

Historical findings remain useful even after the code changes.

When a later investigation supersedes an earlier result:

1. Preserve the original finding.
2. Mark it `SUPERSEDED`.
3. Add the new finding with its own date and commit SHA.
4. Explain exactly what changed and why the new evidence is stronger.

Do not erase historical findings merely to make the current document shorter.

---

## 8. Update protocol for future developers

Whenever work in this scope is performed:

1. Update the detailed audit document with the complete technical evidence.
2. Update this register with the status, conclusion, and exact evidence location.
3. Update `PROJECT_CONTEXT.md` only when the project-level architecture or current development direction changes.
4. Update `TOOKEPA_PROFILE_DATA_CONTRACT.md` only when a logical contract decision is explicitly changed and approved.
5. Update the physical design only after its review and approval boundary is respected.
6. Keep proposals visibly separate from approved decisions.
7. Never report a test as passed unless it was actually executed and passed.
8. Never claim a database migration was applied unless the target database confirms it.
9. Preserve unresolved discrepancies rather than guessing their cause.
10. Do not repeat prior investigations without identifying what new evidence requires the repetition.

### 8.1 Required entry template

Use this template when adding a new investigation:

```md
### YYYY-MM-DD — [Short investigation title]

- **ID:** PR-XX
- **Status:** VERIFIED / OBSERVED / OPEN / NOT_TESTED / NOT_PROVEN
- **Branch / commit:** [branch and full SHA]
- **Evidence:** [paths, symbols, sections, database, or test output]
- **Method:** [source inspection / database query / contract comparison / executed test]
- **Finding:** [precise conclusion]
- **Limitations:** [what the evidence does not prove]
- **Follow-up:** [next action, or none]
- **Supersedes:** [previous entry, if applicable]
```

---

## 9. Current overall conclusion

As of 2026-12-23:

- The logical Profile contract is approved within its documented boundary.
- The physical Profile data design remains a proposal.
- The existing migration chain, development database inventory, selected constraints, index origins, active contract comparison, and generated temporal behavior have been investigated and documented.
- OTP and wallet service implementations have been inspected, but not all concurrency behaviors have been tested.
- The concurrent OTP verification integration test was found but not executed during the recorded audit.
- Concurrent `requestOtp` coverage remains outstanding.
- Independent concurrent `grantWelcomeCredit` idempotency remains outstanding.
- The historical local-versus-remote wallet-index discrepancy remains unresolved.
- No Profile physical schema migration or Profile database implementation is authorized by the logical contract approval alone.

**The next work must focus on the open items in section 5, not repeat the completed inventory in section 6.**
