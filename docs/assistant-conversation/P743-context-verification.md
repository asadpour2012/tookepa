# P743 — Assistant conversation context verification

## Scope

This stage closes the verification gap between the shared Conversation Core and Assistant routing.

P742 already introduced the runtime path that:
- reads the conversation snapshot while the Conversation Core lock is held;
- passes the snapshot to the Assistant turn handler;
- maps the last 12 stored messages and the current specialist into the routing context;
- recognizes a bounded set of contextual follow-ups only when the prior history contains an assistant message.

P743 does not duplicate that runtime behavior. It adds regression coverage for the controller-to-router handoff and the routing decision that reuses the prior specialist for a contextual follow-up.

## Changes

- Verify that AssistantController forwards the locked snapshot's specialist and exactly the latest 12 messages to AssistantRoutingService.
- Verify that a contextual follow-up returns to the specialist associated with the previous assistant turn.
- Verify that a user-only history does not qualify as an assistant contextual follow-up.
- Keep the existing API, Conversation Core, in-memory store, Discovery bridge, and request/response behavior unchanged.

## Explicit non-goals and limits

- No Prisma contract, schema, migration, database, or persistence changes.
- No new API endpoint or request/response field.
- No Provider, SDK, AI Gateway, model routing, or real LLM prompt integration.
- No persistent user memory, profile facts, expert knowledge, or RAG.
- Conversation and Discovery state remain process-local and are lost on backend restart.
- The 12-message context is currently used for specialist follow-up routing; this stage does not claim that a model consumes the full transcript to generate context-aware answers.

## Acceptance

- Controller-level regression test proves the locked Conversation snapshot is transformed into the bounded routing context.
- Routing tests prove specialist continuity for valid contextual follow-ups and reject user-only history as sufficient evidence.
- Existing Backend tests and build pass in CI.
- No public API or database contract changes are introduced.

## Verification commands

```powershell
npm run test --workspace=apps/backend
npm run build --workspace=apps/backend
```

Local execution is intentionally deferred to the repository owner's subsequent local synchronization and validation step.
