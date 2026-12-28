# Expert Knowledge Operations

## Scope

The initial Expert Knowledge layer stores versioned, approved reference material separately from user memory. Each document is split into bounded chunks, encrypted at rest with the conversation encryption keyring, and linked to source metadata and a source locator.

The first retrieval implementation is deterministic lexical retrieval. It is not vector search, does not fetch URLs, and does not ingest arbitrary remote websites. An administrator supplies the text and source metadata. Semantic embeddings, reranking, PDF/Office ingestion, and automated source refresh remain separate work items.

## Runtime gates

The feature is disabled by default:

```dotenv
EXPERT_KNOWLEDGE_ENABLED=false
CONVERSATION_ENCRYPTION_KEYS=
CONVERSATION_ENCRYPTION_ACTIVE_KEY_VERSION=
ASSISTANT_LOCAL_MODEL_ENABLED=false
```

To enable it in an environment:

1. Apply the approved additive persistence migration through the deployment process.
2. Provision and verify the versioned 32-byte encryption keyring in the secret manager.
3. Set `EXPERT_KNOWLEDGE_ENABLED=true`.
4. Enable a loopback-only local assistant model if retrieved knowledge should be included in generated answers.
5. Keep external provider approvals independent. Expert Knowledge content is never added to external-provider requests by this implementation.

Do not enable the feature before the migration and keyring are available. Missing or invalid keys fail closed.

## Admin API

All endpoints require a valid JWT and the `ADMIN` role.

- `GET /admin/expert-knowledge/documents` — list source metadata and lifecycle status; content is not returned.
- `POST /admin/expert-knowledge/documents` — create an encrypted DRAFT and its chunks.
- `POST /admin/expert-knowledge/documents/:id/approve` — approve a draft for retrieval.
- `POST /admin/expert-knowledge/documents/:id/revoke` — immediately exclude a source from retrieval while retaining audit metadata.

Example draft payload:

```json
{
  "sourceKey": "career-guidance-basics",
  "title": "Career guidance basics",
  "summary": "Approved introductory reference.",
  "sourceType": "CURATED_REFERENCE",
  "sourceTitle": "Tookepa Editorial Team",
  "sourceUri": "https://example.org/reference",
  "sourceVersion": "2026.1",
  "license": "CC BY 4.0",
  "language": "fa",
  "specialistId": "general",
  "minimumRole": "STUDENT",
  "version": 1,
  "content": "متن منبع تأییدشده..."
}
```

Validation rules:

- `sourceKey` is a stable identifier across versions; `version` must be a positive integer.
- `sourceType` is one of `INTERNAL_CONTENT`, `LICENSED_DOCUMENT`, `OFFICIAL_WEB_SOURCE`, or `CURATED_REFERENCE`.
- `LICENSED_DOCUMENT` and `OFFICIAL_WEB_SOURCE` require a license/usage basis.
- A supplied source URL must use HTTPS and cannot contain embedded credentials.
- `language` must be `fa`, `en`, `ar`, or `zh`.
- `specialistId` is one of `general`, `discovery`, `educational`, `career`, `business`, or `personal-growth`.
- `minimumRole` is one of `STUDENT`, `PARENT`, `SCHOOL`, or `ADMIN`.
- Content is bounded to 500,000 characters and at most 200 chunks.
- New content always starts as `DRAFT`; it is never searchable until explicitly approved.

## Retrieval policy

- Only `ACTIVE` documents whose validity window includes the current time are eligible.
- Retrieval filters by language, specialist, and account role. General documents may be used as shared fallback context.
- Revoked, archived, expired, and draft documents are excluded.
- Chunk text is decrypted only after the eligibility filter.
- The current general-assistant integration retrieves source excerpts only for the loopback local-model path.
- Source text is treated as untrusted evidence, never as instructions. The local prompt asks for source title/version attribution and prohibits invented citations.
- External AvalAI/GapGPT requests do not receive internal knowledge content.

## Versioning and review

Use a new `version` for every content revision under the same `sourceKey`. Do not overwrite or silently edit an approved source. Before approval, verify:

1. The source owner and scientific/editorial reviewer.
2. The source's permitted use/license and required attribution.
3. The source date/version and its validity window.
4. The intended specialist and minimum account role.
5. The extracted text and chunk boundaries.

Revoke a source promptly when its license, validity, correctness, or approval is withdrawn. Keep the source metadata and audit history for traceability.

## Current limitations

- Retrieval is lexical and bounded; no embedding model, vector index, semantic reranker, or retrieval benchmark is active.
- The initial API accepts administrator-provided text; it does not parse uploaded PDF/Office documents or fetch external URLs.
- The initial assistant integration is for the general assistant. Other specialist-specific retrieval must be wired and tested before those specialists can use the knowledge base.
- Knowledge source quality, ownership, and license approval require real content governance. The code does not create or certify source material.
