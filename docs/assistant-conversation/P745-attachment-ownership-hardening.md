# P745 — Assistant attachment ownership and access hardening

## Scope

P745 hardens the process-local attachment capability flow introduced in P742. It does not introduce durable attachment metadata or change the Prisma contract, migrations, database, or public chat payload shape.

## Changes

- Every new upload is bound to both the trusted owner identity and the exact conversation ID, including authenticated uploads.
- Chat attachment resolution checks the same owner and conversation pair before the attachment is admitted to a turn.
- Download and revocation require the one-time bearer capability and conversation ID in request headers. The capability is no longer placed in the download URL by the floating Assistant client.
- Attachment capabilities expire after 24 hours.
- `DELETE /assistant/attachments/:id` revokes the capability and removes the attachment data and metadata files after verifying the same owner, conversation, and capability.
- CORS explicitly allows the two Assistant attachment headers.
- Tests cover owner mismatch, conversation mismatch, expiry, revocation, guest upload scope, authenticated upload scope, and header-based download authorization.

## Compatibility and operational notes

- Metadata written by the earlier P742 format does not contain a conversation binding or expiry. It is intentionally rejected by the new fail-closed validation; users must re-upload any such still-needed attachment after deployment. Existing files are not automatically deleted by this change.
- Expired capabilities are denied. Physical cleanup of expired files is not scheduled in this process-local implementation; the explicit revoke endpoint removes files immediately. A bounded cleanup policy belongs with the durable attachment lifecycle work.
- The frontend opens downloads through a short-lived Blob URL after an authenticated fetch. The capability is held in component memory and sent in a request header, not a query string.
- Guest access remains a bearer-capability model. Anyone possessing both the capability and conversation ID can use it until expiry or revocation; these values must remain private.
- The attachment store remains local to one backend process and filesystem. It is not durable, shared across instances, malware-scanned, or backed by object storage.

## Verification boundary

P745 verifies ownership at both account and conversation scope and adds capability expiry/revocation. It does not claim durable persistence, multi-instance consistency, antivirus scanning, content inspection, or a full retention/garbage-collection service. Those require a separately reviewed persistence and operations design.
