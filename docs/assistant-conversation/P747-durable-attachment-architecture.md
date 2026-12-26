# P747 — Durable Assistant attachment architecture

## Status

Design proposal only. This document records the current implementation, target boundaries, rollout dependencies, and decisions that require explicit approval. It does not authorize implementation, Prisma contract changes, migrations, database changes, or a public API change.

## 1. Current implementation after P745

- AssistantMediaStore writes attachment bytes and JSON metadata to the backend instance filesystem. The directory is configured by ASSISTANT_UPLOAD_DIR and defaults to var/assistant-uploads under the backend working directory.
- Upload uses Nest FileInterceptor and receives the complete file as a Buffer before writing it. The current per-file limit is 12 MiB.
- Metadata contains the attachment ID, sanitized display name, declared MIME type, size, kind, extension, owner ID, conversation ID, SHA-256 hash of the bearer capability, and a fixed 24-hour expiry.
- Download and chat attachment resolution validate the capability, owner scope, conversation scope, expiry, and metadata shape. The capability is sent in headers for download, not in the URL query.
- The upload controller validates that conversationId is present but does not currently ask ConversationCore to authorize that actor for the conversation before writing the attachment. An authenticated user can therefore create an attachment bound to an arbitrary conversation ID; a later chat turn should reject a mismatched actor, leaving an orphaned attachment until expiry/revocation.
- The download route uses OptionalJwtAuthGuard. When no JWT is present, the controller passes ownerId as undefined and the store skips the owner comparison; possession of the capability and conversation ID is therefore sufficient even when metadata ownerId belongs to an authenticated account. This may be an intentional bearer-capability policy, but it is not equivalent to mandatory account-owner authentication and must be explicitly decided before production rollout.
- Revocation removes the data and metadata files after the same checks.
- The accepted MIME type is selected from an allowlist supplied by the upload request. The current store does not inspect file magic bytes or run malware scanning.
- Expired attachments are denied, but there is no scheduled physical cleanup for expired files. Revocation is the only explicit immediate file deletion path.
- There is no durable metadata repository, shared object store, per-owner aggregate quota, upload idempotency contract, or multi-instance coordination in this module.
- Conversation and Discovery state are still process-local/in-memory (see P744). Persisting attachment bytes and metadata alone will not make the associated conversation durable or safely shareable across backend instances.

## 2. Problems the next stage must solve

1. Instance affinity: an attachment written on one backend instance is not guaranteed to be available on another instance.
2. Lifecycle leakage: expired capabilities stop working, but their bytes and metadata remain on disk without a bounded cleanup process.
3. Split-write failures: storing bytes and metadata as separate files can leave orphaned or incomplete artifacts after process or filesystem failure.
4. Validation gap: client-declared MIME type is not proof of actual content type; no malware or content scanning currently gates use by the Assistant.
5. Resource control: a per-file size limit does not bound total storage per account, guest session, or time window. Buffer-based uploads also consume application memory while receiving files.
6. Conversation dependency: current conversation ownership and history are not durable. A durable attachment record must not outlive or become detached from an authoritative conversation ownership record without an explicit retention policy.
7. Operational visibility: cleanup backlog, scan failures, orphaned objects, and storage usage do not yet have durable metrics or retry records.

## 3. Target architecture

Keep the Assistant domain independent of the selected storage vendor through explicit ports:

| Component | Responsibility |
|---|---|
| AssistantAttachmentService | Orchestrate authorization, upload, download, revocation, and lifecycle transitions. |
| AttachmentMetadataRepository | Persist ownership, conversation binding, capability hash, status, expiry, checksum, and storage reference. |
| AttachmentObjectStore | Store and stream private binary objects; expose put, read-stream, head, and delete operations without public access. |
| AttachmentContentValidator | Enforce allowed size/type and compare detected content with the declared MIME type using file signatures. |
| AttachmentScanner | Scan content before it becomes available to chat or download; scanner provider remains undecided. |
| AttachmentLifecycleWorker | Retry incomplete uploads/deletes and reclaim expired or revoked objects using distributed claims or a durable queue. |
| Conversation ownership repository | Authoritatively verify that the authenticated account or guest session may attach to the target conversation. |

### Storage and metadata

- Store binary content in a private S3-compatible object store; keep the vendor/provider undecided until deployment, cost, region, and operational requirements are reviewed.
- Store metadata and lifecycle state in the application database. Do not store binary file contents in relational rows.
- Use opaque random object keys generated by the backend. Never derive storage paths from the original filename or accept a client-supplied object key.
- Persist only a one-way hash of the bearer capability. Never persist or log the plaintext token.
- Keep the object bucket private. The first implementation should continue to proxy downloads through the backend so authorization, revocation, and audit checks happen on every request. Any future short-lived signed URL design requires a separate review of query-string leakage and logging.
- The storage adapter must support streaming. Avoid loading entire uploads or downloads into application memory when the chosen adapter permits streaming.

### Suggested metadata fields (conceptual, not a Prisma schema)

- id, ownerId, conversationId, storageKey, originalName, declaredMimeType, detectedMimeType, sizeBytes, checksumSha256
- capabilityHash, createdAt, expiresAt, revokedAt, deletedAt
- lifecycleStatus, scanStatus, scanCompletedAt, lastErrorCode, retryAfter

Exact names, indexes, relations, retention of tombstones, and database constraints are intentionally deferred to a separately approved physical data design.

### Lifecycle state model

Suggested states:

UPLOADING -> QUARANTINED -> SCANNING -> AVAILABLE

Failure and terminal paths: REJECTED, REVOKED, EXPIRED, DELETE_PENDING, DELETED.

- An attachment is not eligible for Assistant context, download, or preview until it reaches AVAILABLE.
- Revocation and expiry must make access fail immediately, even if physical deletion is still queued.
- Physical deletion is idempotent and retryable. Keep enough metadata to observe and retry deletion; do not erase the only record of a failed object deletion.
- A worker must use a durable claim/lease or queue so multiple backend instances cannot race to process the same lifecycle task. A plain in-process interval on every instance is insufficient.

## 4. Proposed upload and access flows

### Upload

1. Authenticate the account or establish the guest session capability.
2. Verify that the actor owns or may write to the requested conversation using the authoritative conversation repository; do not trust conversationId alone.
3. Enforce file count, byte size, per-owner quota, rate limits, and allowed content policy before accepting the body where possible.
4. Create a durable PENDING/UPLOADING metadata record with a random ID and storage key.
5. Stream bytes into a private quarantine location while computing size and checksum.
6. Detect actual file type and compare it with the allowlist and declared MIME type.
7. Scan the content. Reject or quarantine failures; do not pass unscanned content to model providers.
8. Mark the record AVAILABLE only after object storage, metadata, validation, and scan results are consistent.
9. Return the public attachment descriptor and the one-time capability. Return the plaintext capability only once.

Database and object storage do not share an atomic transaction. The implementation must therefore use explicit lifecycle states, idempotency, compensating cleanup, and retryable reconciliation rather than pretending that a cross-system transaction is atomic.

### Chat use and download

- Resolve attachment IDs through the metadata repository and verify owner, conversation, capability hash, expiry, revocation state, and AVAILABLE/scan state on every use.
- For authenticated requests, derive owner identity only from the verified JWT. For guests, use a high-entropy guest-session identity/capability rather than treating a client-chosen conversation ID as a secret.
- Before rollout, explicitly decide whether account-owned attachments require a valid JWT on every download/revoke request or whether the capability alone is intentionally sufficient. If JWT is required for account-owned records, reject unauthenticated access based on the persisted owner type; do not infer guest ownership from a missing JWT.
- Authorize the actor against the authoritative conversation record before accepting an upload, not only later when the chat turn is executed. Persist and enforce the owner/conversation relation consistently across upload, chat use, download, and revocation.
- Keep capability material out of URLs, logs, analytics, exception messages, and model prompts.
- Stream the private object only after authorization. Define and test the behavior of an already-started download when revocation occurs.

### Revocation, expiry, and cleanup

- Revocation changes the durable state first so new access is denied immediately; object deletion follows asynchronously and can be retried.
- Expiry is enforced synchronously at access time and also creates a cleanup task.
- The worker processes expired, revoked, rejected, and orphaned objects with bounded batches, retry/backoff, and observability.
- Cleanup must be safe under multiple workers and backend instances. Use durable claims/leases or queue semantics.
- Retention duration is a product/privacy decision. The current 24-hour TTL is an implementation constant, not an approved long-term retention policy.

## 5. Security and operations requirements

- Validate file signatures and content type; do not trust filename extensions or client MIME headers.
- Scan files before they are exposed to the Assistant or users. Treat parser and archive processing as untrusted input and enforce decompression/resource limits if such formats are enabled.
- Keep storage private and encrypt transport and stored objects using the selected provider's supported controls.
- Add per-account and guest-session quotas, upload rate limits, concurrent-upload limits, and storage usage accounting.
- Redact capability tokens, authorization headers, signed URLs, and sensitive filenames from logs and telemetry.
- Record lifecycle events and safe error codes without recording file contents or bearer secrets.
- Monitor upload failures, pending scans, scan rejection, expired-object backlog, deletion retries, orphaned objects, storage bytes, and quota rejections.
- Define backup, restore, data-region, retention, and incident-response requirements before selecting a production storage provider.

## 6. Dependency on durable conversations

P744 explicitly leaves Conversation and Discovery stores in memory. P747 must not claim multi-instance or restart-safe attachment behavior until the conversation ownership and conversation history needed by Assistant are also durable or are provided by a shared authoritative service.

Implementation sequencing must therefore coordinate with the Conversation persistence work. If durable conversation persistence is not ready, the first attachment-storage release must either remain single-instance with an explicit operational constraint or avoid claiming cross-instance conversation support.

## 7. Migration and compatibility

- P745 rejects legacy P742 metadata that lacks conversation binding and expiry. Those attachments require re-upload if still needed.
- P745 local files are not automatically imported by this design. A migration tool, inventory, integrity check, and explicit retention/deletion window would be required before moving existing local files.
- Do not delete the current upload directory as part of deployment or migration until the operator has verified the migration inventory and retention decision.
- During cutover, define whether old and new storage backends can coexist temporarily; do not silently fall back to local storage when durable storage fails.

## 8. Delivery stages and approval gates

| Stage | Scope | Gate |
|---|---|---|
| P747 (this document) | Current-state audit and target architecture only. | Architecture review; no runtime or database change. |
| P748 | Approve storage provider, data region, TTL/retention, guest model, quota limits, scanning provider, and dependency sequencing with Conversation persistence. | Explicit product/security/operations approval. |
| P749 | Introduce storage and repository interfaces plus contract tests and a deterministic local test adapter. | No production schema or provider rollout without approval. |
| P750 | Implement durable metadata and private object storage, including the separately approved Prisma contract and migration. | Migration review, rollback plan, integration tests. |
| P751 | Add content validation/scanning, quotas, and lifecycle worker with retry/reconciliation. | Security tests and multi-instance worker tests. |
| P752 | Controlled deployment, migration/re-upload plan, monitoring, and retirement of local storage. | Verified backup, inventory, cutover, and rollback. |

Stage numbers are planning identifiers and may be reordered after the architecture review.

## 9. Decisions still open

1. Which S3-compatible provider and deployment region meet cost, data-residency, backup, and availability requirements?
2. Should the initial download path remain backend-proxied, or is a reviewed short-lived signed access mechanism required for large files?
3. What retention policy applies to guest uploads, authenticated uploads, and user-revoked attachments?
4. Which malware/content scanner and quarantine behavior are acceptable?
5. What per-file, per-conversation, per-account, and global quotas should apply?
6. Which Conversation persistence stage must land before multi-instance attachment access is enabled?
7. What retention is required for deletion tombstones and audit events?

## 10. Explicit non-goals of P747

- No source-code changes to AssistantMediaStore, AssistantController, frontend upload/download behavior, or API payloads.
- No Prisma contract, schema, migration, database, or infrastructure provisioning changes.
- No selection of a storage vendor, scanner, region, or final retention policy.
- No claim that P745 attachments are durable, shared across instances, malware-scanned, or automatically garbage-collected.

## Acceptance

- The current implementation and its operational/security limits are accurately recorded.
- The target separates metadata persistence, binary object storage, validation/scanning, lifecycle processing, and conversation authorization.
- Cross-instance behavior is explicitly gated on durable conversation ownership/history.
- All unresolved product, security, and infrastructure decisions are visible before implementation.
- CI remains green because this stage is documentation-only.