# P742 — Assistant conversation hardening

## Included

- Canonical idempotency fingerprints include the message role and recursively sort object keys.
- Turn handlers receive the conversation snapshot read under the per-conversation lock. Assistant routing uses recent assistant history to recognize contextual follow-ups in an existing discovery conversation.
- Discovery bridge turns now have a whole-turn receipt as well as the orchestrator's step receipts. A retry after the Conversation commit fails replays the bridge result instead of advancing the Discovery state again.
- Conversation and Discovery receipt keys use tuple encoding rather than ambiguous colon concatenation.
- Uploads are bound to an owner. The upload response returns a random one-time bearer capability; only its SHA-256 hash is stored. Chat verifies the capability and owner, and downloads require the capability.
- Guest uploads are scoped to a conversation ID supplied during upload. The floating assistant sends that ID, keeps the token in component memory, and supplies it for chat and download.
- CORS allows the existing `Idempotency-Key` request header.
- Previously tracked runtime upload files are removed from the repository; the root ignore rule already excludes `apps/backend/var/`.

## Guarantees and limits

The default Conversation and Discovery repositories remain process-local and in-memory. Their state and receipts are lost on process restart; per-conversation locks and idempotency are not coordinated across multiple backend instances. The bridge receipt closes the normal-process retry gap between Discovery mutation and Conversation commit, but it does not create a durable distributed transaction.

A durable multi-instance guarantee requires an approved persistence design for Conversation, Discovery and attachment metadata, with atomic receipt/state commits (and an outbox or equivalent for cross-domain effects). This patch intentionally does not modify Prisma contracts, migrations, or the database.

Attachment capabilities are bearer secrets. The frontend keeps them in component memory and includes them in attachment download URLs; anyone obtaining such a URL can use it. Expiration, revocation, malware scanning, and durable attachment lifecycle management remain future work.
