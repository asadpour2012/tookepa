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
| `TEST_PASSED` | The identified test was executed and passed; execution environment and limitations must be recorded. |
| `IMPLEMENTED_AND_TESTED` | The identified implementation and its stated tests were completed successfully; this does not imply broader behavior is verified. |
| `INTEGRATION_TEST_PASSED` | The identified integration test was executed and passed against the explicitly named isolated environment. |

A source-code implementation is not automatically a verified runtime behavior. A test existing in the repository is not proof that the test has passed.

---

## 2. Document map and authority

| Document | Responsibility | Current status |
|---|---|---|
| `PROJECT_CONTEXT.md` — Section 37 | Product and architecture direction for User Intelligence and Profile | Existing project-level reference |
| `TOOKEPA_PROFILE_DATA_CONTRACT.md` | Logical domain contract and invariants | `APPROVED` within its explicit scope |
| `TOOKEPA_PROFILE_PRISMA_ALIGNMENT_AUDIT.md` | Detailed evidence, database inspection, migration history, Prisma alignment, and technical findings | Investigation record; includes P615, P621, P623, P625, P636, and P637 findings |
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

`TEST_PASSED` — updated 2026-12-23.

The earlier source-inspection findings remain valid as historical evidence. The concurrency test coverage has since been executed successfully.

**PR-01 — concurrent requestOtp**

- A dedicated concurrent integration test was added to `apps/backend/src/modules/auth/auth.service.integration.spec.ts`.
- Four simultaneous requests were exercised.
- Three requests fulfilled and one was rejected with HTTP 429.
- The observed send count and request count were both three.
- The rate-limit state and outstanding challenge behavior were checked by the test.
- Result: passed against the isolated `tookepa_otp_test` database.

**PR-02 — concurrent verifyOtp**

- The concurrent OTP verification integration test was executed.
- Two simultaneous verification attempts produced exactly one successful verification and one Unauthorized result.
- Welcome credit was granted only once.
- Result: passed against the isolated `tookepa_otp_test` database.

The integration test command was:

`npm run test --workspace=apps/backend -- --run src/modules/auth/auth.service.integration.spec.ts`

The latest recorded execution passed all 9 integration tests in the file, including the existing OTP tests and the wallet concurrency test added for PR-04.

The integration suite requires `RUN_OTP_INTEGRATION=true` and an isolated database whose `DATABASE_URL` targets `tookepa_otp_test`. It must never be run against `tookepa_dev` or production.

**Implementation/source commit:** `ee1c0ff16b9d76aed161726bcae058d1faac8246` — OTP concurrency test source.
**Test execution commit:** Not independently captured in the contemporaneous test output; do not infer it from the later documentation commit.
**Execution evidence:** The recorded integration run passed all 9 tests in `auth.service.integration.spec.ts` against isolated `tookepa_otp_test`.
**Evidence source:** `apps/backend/src/modules/auth/auth.service.integration.spec.ts`
**Detailed evidence:** `TOOKEPA_PROFILE_PRISMA_ALIGNMENT_AUDIT.md`, section 19.13.

### 4.8 Wallet welcome-credit idempotency

`IMPLEMENTED_AND_TESTED` for the welcome-credit concurrency path; generic wallet Credit/Debit behavior remains outside the verified scope.

**PR-03 — service-level concurrency hardening**

`apps/backend/src/modules/wallet/wallet.service.ts` was hardened to:

- Ensure the wallet using an upsert keyed by `userId`.
- Return early when the configured initial credit is zero.
- Lock the wallet row using `forUpdate()` within the caller's transaction.
- Check for the stable idempotency key `welcome-credit:<userId>:v1` after acquiring the lock.
- Avoid creating another welcome-credit ledger entry when the key already exists.
- Fail safely if the expected wallet row cannot be locked.

The wallet service unit tests were extended to cover lock ordering, an existing ledger entry, and a missing locked row.

Verification:

`npm run test --workspace=apps/backend -- --run src/modules/wallet/wallet.service.spec.ts`

Result: 13 tests passed.

The backend build also completed successfully.

**PR-04 — independent PostgreSQL transaction concurrency**

A PostgreSQL integration test was added to `apps/backend/src/modules/auth/auth.service.integration.spec.ts`.

The test runs eight independent transactions concurrently, each invoking `WalletService.grantWelcomeCredit` for the same user.

Assertions include:

- All eight transactions fulfill successfully.
- The final wallet balance is 300000.
- The expected welcome-credit idempotency key is present with CREDIT type, amount 300000, and balanceAfter 300000.

The database's unique constraint on `idempotencyKey` provides the at-most-one-row guarantee for that key.

The integration test passed as part of the 9-test PostgreSQL integration suite.

**Important limitation:** the integration test does not independently count all ledger rows matching the idempotency key. The at-most-one-row conclusion relies on the existing database uniqueness constraint. This test does not establish the correctness or concurrency semantics of every generic Credit/Debit operation.

**Implementation/source commits:**
- `a2745111a1c1f7f2606529ad03604808281e28e5` — wallet service and unit-test changes (PR-03).
- `e95434d37bb5ff3e83e7a972701a25f48a4c371e` — PostgreSQL integration-test source (PR-04).

**Test execution commit:** The exact SHA for the recorded 13-test unit run, backend build, and 9-test integration run was not independently captured in the contemporaneous execution output. These results must not be attributed to the documentation commit or inferred from the source commit.

**Evidence sources:**
- `apps/backend/src/modules/wallet/wallet.service.ts`
- `apps/backend/src/modules/wallet/wallet.service.spec.ts`
- `apps/backend/src/modules/auth/auth.service.integration.spec.ts`
- Existing wallet migration and unique constraint: `20261217T1524_add_wallet_foundation`.

---

## 5. Outstanding work — do not mark as complete

PR-01 through PR-04 are completed within the explicitly stated test scope and are recorded in section 4.7–4.8. They must not remain in the outstanding-work table.

The following items are still open or blocked. Their existence must not be mistaken for completed verification.

| ID | Status | Work required | Completion evidence |
|---|---|---|---|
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
- **Status:** APPROVED / VERIFIED / OBSERVED / PROPOSED / OPEN / NOT_TESTED / NOT_PROVEN / BLOCKED / SUPERSEDED / TEST_PASSED / IMPLEMENTED_AND_TESTED / INTEGRATION_TEST_PASSED
- **Branch / commit:** [branch and full SHA]
- **Evidence:** [paths, symbols, sections, database, or test output]
- **Method:** [source inspection / database query / contract comparison / executed test]
- **Test execution commit SHA:** [exact SHA, or `not recorded` when not independently captured]
- **Documentation commit SHA:** [exact SHA of the commit that records this finding; keep separate from source and execution commits]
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
- OTP concurrency coverage for `requestOtp` and `verifyOtp` has passed against the isolated `tookepa_otp_test` database.
- `grantWelcomeCredit` has been hardened with wallet-row locking and idempotency lookup; its wallet unit tests passed.
- Independent concurrent PostgreSQL transaction coverage for welcome credit passed with eight simultaneous transactions.
- These results verify the tested OTP and welcome-credit paths only; they do not establish the correctness of every generic wallet Credit/Debit operation.
- The historical local-versus-remote wallet-index discrepancy remains unresolved.
- No Profile physical schema migration or Profile database implementation is authorized by the logical contract approval alone.

**The next work must focus on the open items in section 5, not repeat the completed inventory in section 6.**

## 10. Latest review pass — 2026-12-23

**Review baseline:**
- Branch: `dev`
- Exact source commit: `3795887d721ab70138b3cb9de268d034e0fd2cab`
- This commit is the current GitHub `dev` baseline inspected for P635. It is one commit ahead of `62018d9` and includes the previously prepared P634 documentation changes.
- Local working-tree state at this newer commit has not been independently verified in this review.
- Documentation commit SHA for P635: pending; this patch is not committed.

### PR-05 — Wallet index discrepancy

`NOT_PROVEN`

Both WalletTransaction index definitions are present in the current Wallet migration at the reviewed commit. The discrepancy is not reproducible in the current synchronized state. The historical cause remains unknown because the exact local SHA at the time of the earlier `git grep` output was not captured.

Do not infer that the file was untracked, deleted, or otherwise changed.

Detailed evidence: Audit section 19.14.1.

### PR-06 — Index/query-plan review

`OPEN`

Source-level query inspection is complete for the current Assessment, Response, Score, Report, and Wallet service paths. Migration, source contract, snapshot, and Storage Contract metadata were also compared.

Candidates and qualifications:
- `Response(assessmentId)` and `Response(assessmentId, itemId)` have structural prefix overlap. The standalone index is also referenced by the Response Foreign Key metadata.
- `WalletTransaction(walletId)` and `WalletTransaction(walletId, createdAt)` have structural prefix overlap. The standalone index is also referenced by the WalletTransaction Foreign Key metadata.
- `Score(assessmentId)` is likewise associated with its Foreign Key metadata.
- Potential query optimization remains for `Assessment` filtered by `userId` and ordered by `startedAt`.

The Foreign Key metadata association does not, by itself, prove that an index must be retained forever or that it can safely be removed. ORM and Migration behavior must be verified before any change.

No query plan, representative workload, index-usage statistics, or index-removal decision has been produced. The previously recorded empty development tables do not provide a representative workload.

Detailed evidence: Audit sections 19.14.2 and 19.14.5.

### PR-07 — Physical Profile design review

`OPEN`

A static technical review was performed against the approved logical contract and current source. The design direction is aligned, but unresolved implementation-level details remain around Membership temporal uniqueness, AssessmentParticipant identity and role constraints, Response/Score concurrency and uniqueness, ProcessingLegalBasis completeness, Provenance structure, OrganizationMembership semantics, Access Audit immutability, temporal revision storage, temporal uniqueness for Relationship/Role/Group memberships, validity-range checks, per-FK deletion behavior, identity-merge traceability, and Consent/Authorization decision history.

The supplementary findings are documented in Audit sections 19.14.3 and 19.14.4. The newer source baseline for this supplementary review is `3795887d721ab70138b3cb9de268d034e0fd2cab`.

No physical design approval or implementation authorization is implied.

Detailed evidence: Audit section 19.14.3.

### Review boundary

- PR-05 remains unresolved historically; the origin of the standalone WalletTransaction `walletId` index in the current Wallet migration is now verified, but this does not resolve the earlier local-versus-remote Git discrepancy.
- PR-06 remains open pending representative query-plan and workload evidence; no index removal is authorized by the current evidence.
- PR-07 remains open pending design corrections and a separate approval.
- No code, Prisma contract, Schema, Migration, database, or data was changed by this review.

---

## 11. Latest evidence update — P637 — 2026-12-23

**Evidence location:** `TOOKEPA_PROFILE_PRISMA_ALIGNMENT_AUDIT.md`, section 19.15.

**Evidence environment:** local development database `tookepa_dev`, PostgreSQL 15.20, database user `tookepa`. The inspection was read-only. The exact local Git commit SHA associated with the database inspection was not independently recorded; do not infer one from the earlier GitHub baseline or from the documentation patch number.

### 11.1 Newly recorded database evidence

The live database inspection recorded the following:

- The actual index inventory includes the standalone `WalletTransaction(walletId)` index and the composite `WalletTransaction(walletId, createdAt)` index.
- The Wallet migration `20261217T1524_add_wallet_foundation` explicitly creates both indexes. Therefore, the origin of the standalone WalletTransaction `walletId` index in the current migration history is `VERIFIED`.
- The inspected Foreign Key inventory contains nine relationships and matches the previously recorded P623 inventory.
- The App Core Hash chain is continuous through the Wallet migration. The destination Core Hash of the Wallet migration matches the latest App contract and the App signature Core Hash. This continuity is `VERIFIED` by the recorded ledger and contract evidence.
- Profile Hash values exist in the signatures metadata, but the inspected Ledger rows do not populate the Profile origin/destination hash columns. The Profile Hash chain therefore cannot be reconstructed from the available Ledger evidence; status remains `OPEN`.
- The App signature contains an empty `invariants` object. Signature presence does not prove that specific invariants were validated; invariant validation remains `NOT_PROVEN`.
- One Ledger row has a blank migration name, identical Core origin/destination hashes, and an empty operations array. This is consistent with a possible no-op/checkpoint record, but its exact semantics have not been established; status remains `NOT_PROVEN`.
- The inspected index usage counters were all zero and `stats_reset` was null. This does not establish that the indexes are unused or redundant, because no reliable observation window can be inferred. No index deletion or retention decision follows from these counters.
- The OTP and Wallet Ledger rows contain the previously recorded migration operations and hashes. Their presence in the live Ledger is database evidence; it must not be conflated with a fresh migration execution or a new test run.

### 11.2 PR status after P637

| ID / subject | Status | Updated conclusion |
|---|---|---|
| PR-05 — historical local-versus-remote wallet-index discrepancy | `NOT_PROVEN` | The standalone WalletTransaction `walletId` index is now confirmed in the current Wallet migration and live database. This establishes its migration origin in the inspected history, but does not explain the earlier discrepancy between local `git grep` and GitHub. Resolve that historical discrepancy only by comparing exact local and remote file contents at identified commit SHAs. |
| PR-06 — index/query-plan review | `OPEN` | The live index inventory and Foreign Key associations are now recorded. Zero usage counters with a null reset timestamp are insufficient to establish redundancy. Representative workload, query plans, and a safe retain/drop assessment remain outstanding. Do not remove either Response or WalletTransaction prefix index based only on structural overlap or these statistics. |
| PR-07 — physical Profile design review | `OPEN` | P637 adds no new physical-design approval. The proposed physical design still requires technical review and separate founder approval. |
| App Core Hash chain | `VERIFIED` | The recorded Core Hash progression through the Wallet migration is continuous and its final destination matches the latest App contract and signature Core Hash. |
| Profile Hash chain reconstruction | `OPEN` | Ledger Profile origin/destination hash fields are blank in the inspected rows; the chain cannot be reconstructed from this evidence. |
| Invariant validation | `NOT_PROVEN` | An empty `invariants` object does not prove invariant execution or validation. |
| Blank-name Ledger row semantics | `NOT_PROVEN` | Do not label it definitively as a checkpoint or no-op migration until the tool's ledger semantics are verified. |

### 11.3 Anti-duplication and next-investigation rules

Before further work in this area:

1. Read Audit section 19.15 and this section 11 before issuing database queries or repeating the index inventory.
2. Reuse the recorded live database results while the database, migration history, and relevant contract remain unchanged. Repeat only the specific observation invalidated by a later change.
3. Do not rerun the same catalog queries merely to rediscover the nine Foreign Keys, the recorded index names, the Ledger rows, or the current Core Hash chain.
4. For PR-06, move to representative query patterns and `EXPLAIN`/query-plan evidence. Record the actual query, representative data/workload assumptions, plan, and limitations before making any index recommendation.
5. For PR-05, compare the exact local and remote migration files at explicit commit SHAs. The migration origin finding does not explain the historical Git discrepancy.
6. For Profile Hash reconstruction and the blank-name Ledger row, inspect the relevant contract/tool semantics before assigning meaning to metadata fields. Do not infer semantics from matching hashes or empty arrays alone.
7. Keep all conclusions read-only and documentary unless the founder separately authorizes a physical-design, Prisma, migration, schema, or database change.

**Change boundary:** P637/P638 documentation only. No code, Prisma contract, schema, migration, database, index, or data change is authorized or implied.
