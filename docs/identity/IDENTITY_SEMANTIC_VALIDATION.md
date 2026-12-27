# Identity Semantic Understanding & Validation

Status: Implemented local privacy-preserving baseline; model-backed semantic adapter remains a future gated extension.

## Purpose

Identity-First collection must remain inside the ordinary assistant conversation. The backend interprets the response in the context of the field it requested, extracts only account-owner identity fields, validates the result, and persists only accepted values.

## Processing stages

1. Normalize Unicode and common Persian/Arabic character variants.
2. Interpret the response intent: identity answer, greeting, thanks, acknowledgement, unrelated statement, or ambiguous response.
3. Extract explicitly introduced first/last names where the user supplies them in one conversational answer.
4. Validate extracted values against the account name shape contract.
5. Apply a server-side acceptance policy. Only high-confidence identity answers are persisted.
6. Ask for clarification through the normal chat composer when the answer is not accepted.

## Privacy and provider boundary

First and last names are sensitive personal data. The current AI Gateway blocks `sensitive` and `restricted` classifications, and its provider approvals are limited to the Report task. Therefore this implementation intentionally performs identity interpretation locally and does not transmit the answer, profile, or conversation to AvalAI, GapGPT, or another external provider.

The analyzer is exposed as a provider-independent backend service. A future model adapter may be added only after a separate privacy/security review establishes a lawful, approved processing path (for example, an approved local model). Provider output must remain an untrusted suggestion; backend policy and validation retain final authority. No provider, Gateway, or external data-sharing permission is enabled by this change.

## Persistence and ownership guarantees

- The authenticated JWT subject is the only account identifier used for reads and writes.
- Client-supplied user IDs are not accepted.
- The answer is interpreted against the currently missing field.
- Explicit full-name extraction may fill both fields only when both are currently missing.
- Existing profile fields are never overwritten by extraction.
- Invalid, ambiguous, unrelated, greeting, acknowledgement, and thanks responses do not write to the database.
- Stored conversational text is reported as incomplete so the ordinary chat can request a corrected value.
- The profile editing endpoint uses the same semantic checks for plain name values.
- No Prisma schema, migration, database, or API route change is required.

## Multilingual evaluation coverage

Regression tests cover Persian, English, Arabic, and Chinese greetings, thanks, acknowledgements, unrelated statements, plain names, explicit self-introductions, paired names, malformed values, and names that overlap with conversational vocabulary.

## Known limitation

This is a deterministic, local semantic baseline, not a general-purpose language model. It handles covered intents and explicit name patterns, but cannot guarantee interpretation of every novel sentence or verify a person's legal identity. Unrecognized or ambiguous responses fail closed. Expand the evaluation corpus before widening acceptance; do not describe the current analyzer as an LLM or as proof of identity.
