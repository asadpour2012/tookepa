# P748 — Assistant attachment architecture decisions

## Status

**Decision record proposed for review; not yet approved for production implementation.**

This document resolves the open questions identified by P747 into explicit recommended defaults, security invariants, and delivery gates. It does not authorize runtime implementation, Prisma contract changes, migrations, database changes, infrastructure provisioning, or a public API change.

P748 is scoped to the Assistant attachment architecture. Any similarly numbered work item in another product area is independent.

## 1. Decision summary

| Area | Recommended decision | Approval / implementation boundary |
|---|---|---|
| Upload conversation authorization | Required before accepting or storing bytes. Resolve the conversation through an authoritative repository and verify the authenticated account or guest-session owner. | Security invariant; implement with the durable/shared Conversation ownership source. |
| Authenticated attachment access | Require a valid JWT for account-owned attachments on every download and revocation request, in addition to capability and conversation checks. | Security invariant; fail closed when JWT is absent or owner mismatches. |
| Guest attachment access | Keep a distinct guest-session identity and high-entropy capability. Do not treat a missing JWT or a client-supplied conversation ID as proof of guest ownership. | Guest ownership must be persisted and verified independently. |
| Binary storage | Use a private, S3-compatible object-store abstraction; keep provider selection deployment-neutral in the domain. | Provider and region remain deployment decisions; no bucket or vendor is selected here. |
| Download delivery | Proxy downloads through the backend initially. Re-authorize on every request and stream the object. | Signed URLs are deferred until a separate threat-model and leakage review. |
| Content validation and scanning | Validate actual content signatures and scan in quarantine. Fail closed: no Assistant use, preview, or download before a clean result. | Scanner product/provider and operational deployment remain open. |
| Quotas and rate limits | Enforce configurable limits at file, conversation, owner/session, concurrency, and time-window levels. | Numeric limits require product and capacity data; do not invent production values in code. |
| Retention and deletion | Keep the current 24-hour capability expiry only as a compatibility/default ceiling for the initial transition; make retention policy configurable by owner type and purpose. Revoke access immediately; delete asynchronously with durable retry. | Final retention periods, tombstone retention, and audit retention require product/privacy approval. |
| Conversation persistence | Durable authoritative Conversation ownership and history are a prerequisite for production multi-instance attachment access. | Do not claim multi-instance/restart-safe support while Conversation/Discovery remain process-local. |

## 2. Upload authorization decision

**Recommended default: authorize before accepting the upload body or creating any attachment artifact.**

1. Resolve the target conversation using the authoritative Conversation service/repository.
2. Derive the actor from verified authentication or a validated guest-session credential; never trust an owner identifier supplied in the request body.
3. Verify that the actor owns or is explicitly allowed to write to that conversation.
4. Only then allocate an attachment ID/storage key and accept or persist bytes.
5. Persist the same actor/conversation relationship and enforce it consistently for upload, Assistant turn resolution, download, and revocation.

A conversation ID is a locator, not an authorization credential. An authorization failure must not leave a file, metadata row, quota reservation, or reusable capability behind. Any temporary reservation must be released idempotently.

The current P745 controller's presence-only conversation ID check is insufficient for this requirement. P749/P750 work must not preserve that gap.

## 3. Authenticated and guest access decision

### Authenticated owner

For metadata whose persisted owner type is an account:

- Require a valid JWT on download and revocation.
- Derive the account ID exclusively from the verified JWT.
- Require the persisted owner ID and conversation authorization to match.
- Also require the attachment capability, conversation scope, non-expired state, non-revoked state, and AVAILABLE scan state.
- Reject missing, invalid, or mismatched JWTs even when the bearer capability is presented.

### Guest owner

For guest-owned metadata:

- Use a dedicated high-entropy guest-session identity/credential, separate from account identity.
- Bind the guest identity to the conversation and attachment at creation.
- Require the guest credential plus attachment capability and conversation scope on subsequent access.
- Do not infer guest ownership from `ownerId === undefined`, absent JWT, or possession of a caller-selected conversation ID.
- Define guest-session expiry and recovery behavior before implementation.

This makes account and guest authorization explicit and prevents the current OptionalJwtAuthGuard behavior from silently downgrading an account-owned record to bearer-only access.

## 4. Storage and download decisions

### Object storage

Adopt a vendor-neutral `AttachmentObjectStore` port backed by a **private S3-compatible object store** for the durable implementation.

Required properties:

- Private bucket/container; no public object ACLs.
- Backend-generated opaque random keys, unrelated to user filenames or IDs.
- Encryption in transit and at rest, provider-supported versioning/recovery controls where appropriate, and documented backup/restore.
- Streaming upload and download; bounded memory use.
- Explicit timeout, retry, checksum, and idempotent delete behavior.
- Separate quarantine and available-object access boundaries, whether implemented as separate prefixes or buckets.
- Provider credentials held only in server-side secret configuration.

**Not selected in P748:** a specific provider, hosting account, country/region, bucket topology, or pricing tier. Those depend on deployment jurisdiction, data-residency obligations, availability, cost, and operational ownership. Do not create infrastructure or hard-code a vendor as part of this decision record.

### Download path

Keep backend-proxied streaming as the initial production path:

1. Authenticate and authorize the actor.
2. Read durable metadata and check owner, conversation, capability hash, expiry, revocation, and scan state.
3. Stream from the private object store only after all checks pass.
4. Redact capabilities, authorization headers, and storage URLs from logs.

Do not expose permanent or long-lived object URLs. Short-lived signed URLs remain a future optimization only after reviewing query-string/log leakage, revocation latency, URL lifetime, and the inability to revoke an already-issued URL immediately.

## 5. Content validation and scanning decision

Adopt a quarantine-first, fail-closed pipeline:

1. Enforce request/file size and allowed-content policy.
2. Stream to quarantine while computing size and checksum.
3. Detect actual file type from content signatures; compare detected type with declared MIME type and allowed policy.
4. Reject mismatches, malformed content, unsupported formats, and limit violations.
5. Run malware/content scanning before transitioning to AVAILABLE.
6. Make scan failures, timeouts, unavailable scanner, and indeterminate results unavailable to the Assistant and download path. Retry only through bounded, observable lifecycle handling.
7. Record scanner identity/version, scan result, and safe error code; never log file bytes or bearer secrets.

The scanner must be behind an `AttachmentScanner` port. **No scanner vendor is selected here.** Provider choice, signature-update responsibility, archive/decompression policy, false-positive handling, and operational SLA require a security/operations review. A development fake scanner may be used in tests, but it must never be enabled as a production pass-through.

## 6. Quota, rate, and retention policy

### Quotas

The service must support configurable controls for:

- Maximum bytes per file.
- Maximum files and aggregate bytes per conversation.
- Maximum aggregate bytes per authenticated account.
- Maximum aggregate bytes per guest session.
- Concurrent uploads and upload request rate.
- Global storage pressure and admission control.

All quota reservations and releases must be durable/idempotent so retries, failed scans, and partial uploads cannot leak quota. Numeric production thresholds are intentionally not specified until expected traffic, model/provider limits, storage budget, and product policy are available.

### Retention

- Preserve the existing 24-hour capability expiry as a compatibility baseline during transition, not as a permanent product-wide retention decision.
- Make retention configurable by owner type and use case; do not silently extend guest retention.
- Expiry and revocation must deny new access synchronously.
- Physical deletion must be asynchronous, idempotent, retryable, and observable.
- Retain deletion tombstones and minimal audit events only for an explicitly approved period; avoid retaining file content or bearer secrets in audit records.
- A retention-policy change must include a migration/cleanup plan for already stored objects.

Final authenticated-user retention, guest retention, tombstone retention, and audit retention remain approval items.

## 7. Conversation persistence dependency and rollout order

P744 confirms that Conversation and Discovery state are still process-local. Therefore:

**Durable authoritative Conversation ownership and the history needed by Assistant must land before production multi-instance attachment access is enabled.**

The rollout must be coordinated as follows:

1. **Conversation durability work:** establish durable/shared Conversation ownership, access checks, history, and idempotency semantics. Discovery coordination must use the same authoritative conversation/session model where applicable.
2. **P749 — ports and contracts:** introduce attachment service, metadata repository, object-store, validator, scanner, and lifecycle interfaces; add contract tests and a deterministic local test adapter. Do not introduce production schema or infrastructure in this stage.
3. **P750 — durable metadata and object store:** after separate review, add the approved Prisma contract/migration and private object-store adapter. Preserve explicit lifecycle states and reconciliation for cross-store failures.
4. **P751 — security and lifecycle:** implement real content validation/scanning, configurable quotas, rate limits, durable worker claims/leases, cleanup retries, and observability.
5. **P752 — controlled rollout:** inventory existing local files, decide re-upload/import policy, verify backups and restore, deploy with monitoring, and retire local storage only after the retention window and rollback checks.

P749 interface work may proceed behind test/local adapters, but production multi-instance claims and rollout are blocked until Conversation durability and authorization are available. Attachment persistence alone must never be presented as making conversations durable.

## 8. Required acceptance tests

Before production rollout, tests must prove at least:

- Authenticated upload is rejected when the actor does not own or have access to the target conversation; no artifact or quota leak remains.
- Guest upload requires a validated guest identity and cannot be inferred from absent JWT.
- Account-owned download and revocation reject missing/invalid JWT even with a valid capability and conversation ID.
- Owner, conversation, capability, expiry, revocation, and scan-state mismatches all fail closed.
- Declared MIME spoofing and invalid signatures are rejected.
- Scanner unavailable, timeout, rejection, and indeterminate outcomes never become AVAILABLE.
- Quota reservations are safe under retries, concurrent uploads, and failed/aborted uploads.
- Object writes/deletes and lifecycle retries are idempotent; partial failures are reconciled.
- Multiple workers cannot concurrently corrupt lifecycle state.
- Conversation authorization and attachment access remain correct across backend restarts and multiple instances before enabling that deployment mode.
- Logs and telemetry contain no capability tokens, authorization headers, or signed object URLs.

## 9. Explicitly deferred decisions

The following cannot be responsibly finalized from repository evidence alone:

1. S3-compatible provider and deployment region.
2. Production scanner vendor, signature/update operations, and security SLA.
3. Numeric per-file, per-conversation, per-account, guest, and global quotas.
4. Final retention periods for authenticated uploads, guest uploads, tombstones, and audit events.
5. Data residency, backup retention, disaster recovery objectives, and cost envelope.

These are explicit approval gates, not implementation defaults to be guessed by developers.

## 10. Scope and non-goals

P748 is documentation and architecture-decision work only.

- No Assistant runtime source changes.
- No API or public payload changes.
- No Prisma contract, schema, migration, or database changes.
- No storage bucket, cloud account, scanner, or infrastructure provisioning.
- No deletion, import, or migration of existing local attachment files.
- No claim that current P745 attachments have become durable, scanned, or multi-instance safe.

## Acceptance

- P747 open questions have explicit recommended defaults and clearly identified approval gates.
- Authenticated and guest access semantics are unambiguous and fail closed.
- Upload authorization is required before accepting bytes.
- Storage remains vendor-neutral while requiring private S3-compatible object storage for the durable target.
- Download remains backend-proxied for the initial rollout.
- Validation and scanning gate all Assistant use.
- Quotas, retention, and lifecycle processing are specified without inventing unapproved numeric policies.
- Durable Conversation ownership/history is a hard prerequisite for production multi-instance attachment access.
- No runtime, Prisma, migration, database, API, or infrastructure change is included.
