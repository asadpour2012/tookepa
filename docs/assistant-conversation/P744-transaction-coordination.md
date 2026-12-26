# P744 — Conversation and Discovery transaction coordination

## Scope

P744 hardens the process-local consistency boundary between the shared Conversation Core and the Discovery session workflow. It addresses partial multi-command Discovery turns, visibility of uncommitted Discovery state, and retries after the outer Conversation commit fails.

## Changes

- Add a per-session Discovery unit of work to the DiscoverySessionStore contract.
- Implement isolated working copies for the session aggregate and all command receipts in DiscoverySessionRepository.
- Serialize transactions for the same session and keep staged aggregate/receipt changes invisible to readers outside the transaction.
- Commit the aggregate and its receipts together only after the callback succeeds; discard the complete working copy when any step throws.
- Make nested same-session calls participate in the outer transaction. Cross-session nesting is rejected.
- Wrap each standalone DiscoveryConversationEngine.execute command in a session transaction.
- Wrap the complete AssistantDiscoveryBridge turn, including its bridge receipt, in one transaction. A bridge turn that issues START, CONTINUE and ANSWER now either commits all of those Discovery changes or none.
- Verify that a failed Conversation store commit can be retried with the same command ID and replay the already committed bridge receipt without executing Discovery a second time.

## Failure and retry contract

- A failure inside a Discovery engine command or any step of a multi-command Assistant bridge turn discards all staged Discovery state and receipts for that logical turn.
- If Discovery commits successfully but the separate Conversation store commit then fails, retrying the same Assistant command with the same Idempotency-Key replays the bridge receipt and does not advance Discovery again.
- The Conversation and Discovery stores remain separate process-local stores. P744 does not provide a true atomic commit across both stores. A retry without reusing the same idempotency key receives a new command identity and is not covered by the replay guarantee.

## Explicit non-goals and limits

- No Prisma contract, schema, migration, database, or durable persistence changes.
- No HTTP endpoint, request/response field, or public API behavior changes.
- No distributed transaction, cross-process lock, or multi-instance coordination.
- No persistence across backend restarts; both aggregates and receipts remain in memory.
- No change to Discovery state-machine rules, answer attribution, or free-text interpretation.

## Acceptance

- Repository tests prove rollback of aggregate and receipts, transaction isolation, and same-session serialization.
- Bridge integration tests prove all-or-nothing behavior for a multi-command Discovery turn.
- Cross-store retry test proves the same command ID replays the committed Discovery bridge receipt after a Conversation commit failure.
- Existing Backend tests and build pass in CI.
- No Prisma, migration, database, or HTTP contract files change.

## Verification

Run the following PowerShell commands:

    npm run test --workspace=apps/backend
    npm run build --workspace=apps/backend
