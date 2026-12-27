# Identity Context-Aware Semantic Evaluation

Status: Context-aware local evaluator implemented; optional loopback-only model adapter is available but disabled by default. Not a legal identity verification system.

## Goal and architecture

Identity-First collection remains inside the ordinary chat composer. The backend interprets the current answer against the currently requested field and a bounded set of recent conversation turns. The evaluator is a logical backend component, not a separate process:

1. **Context input:** locale, requested field, fields still missing, current answer, and at most eight recent user/assistant turns.
2. **Subject resolution:** distinguish the authenticated account owner speaking about themself from a child, relative, friend, client, or other third party.
3. **Semantic interpretation:** identify direct self-introduction, correction, conversational prefixes, contextual reference, deferral, unrelated response, and ambiguity.
4. **Optional local inference:** when explicitly enabled, an Ollama-compatible model may suggest a structured interpretation through a loopback-only HTTP endpoint.
5. **Evidence and confidence gate:** model suggestions are untrusted. A suggestion must identify the account owner, provide exact evidence copied from the current answer, use a high-confidence result, and return candidate names that pass the existing Unicode name-shape validator.
6. **Persistence gate:** the authenticated JWT subject remains the only account key. Backend re-reads current profile state, writes only currently missing fields, and never overwrites an existing name.
7. **Abstention:** third-party, deferred, contradictory, unsupported, or ambiguous responses are not stored. The normal chat asks for clarification.

The client-supplied recent turns are contextual hints, not an authorization source. The backend sanitizes them (last eight turns, bounded content length); they cannot set an account ID or override the JWT subject.

## Local model boundary

The optional adapter is `LoopbackIdentityLocalModel` and is intentionally disabled unless all of the following are true:

- `IDENTITY_LOCAL_MODEL_ENABLED=true`
- `IDENTITY_LOCAL_MODEL` contains an installed local model name.
- `IDENTITY_LOCAL_MODEL_BASE_URL` resolves to the literal loopback address `127.0.0.1` or `::1` (default: `http://127.0.0.1:11434`).
- The local service exposes the Ollama-compatible `/api/chat` endpoint.

Optional timeout:
- `IDENTITY_LOCAL_MODEL_TIMEOUT_MS` (default 12000; bounded to 1000–15000 ms).

No AvalAI, GapGPT, AI Gateway, public URL, DNS hostname, or other remote provider is used by this adapter. It has no remote fallback. If the local model is disabled, unavailable, times out, returns invalid JSON, or proposes unsupported evidence, the evaluator uses its conservative local contextual rules and otherwise abstains. No model is bundled or installed by this change; local runtime/model availability must be verified in the target environment before enabling it.

The adapter does not log prompts, answers, conversation turns, candidate names, or model output.

## Supported conversational cases

The regression suite includes:

- A greeting/thanks prefix followed by a self-introduction (for example: “سلام، ممنون. اشکان هستم”).
- Explicit corrections (for example: “اسمم رو اشتباه نوشتی؛ اشکان هستم”).
- A first-person reference to a previously supplied name, accepted only when recent turns show the identity prompt and the same user-provided name.
- Third-party references (for example: “برای پسرم می‌پرسم، اسمش اشکانه”) rejected as account identity.
- Deferrals (for example: “فامیلیم رو بعداً می‌گم”) treated as incomplete.
- References to unavailable profile data (for example: “اسم من همونیه که توی پروفایلمه”) treated as ambiguous.
- Persian, English, Arabic, and Chinese samples, including plain names and self-introductions.

This corpus is a regression baseline, not a representative population benchmark. Add colloquial, dialectal, mixed-language, negation, pronoun, correction, and adversarial examples before widening acceptance.

## Output contract

The internal evaluation result records:

- `intent`: identity answer, greeting, thanks, acknowledgement, unrelated, or ambiguous;
- `subjectOwner`: account owner, third party, or unknown;
- `fields`: candidate first/last name values;
- `confidence`: high, medium, or low;
- `evidence`: exact spans from the current answer;
- `usedContext`: whether recent turns contributed;
- `abstain`: whether the evaluator declines to accept the answer.

The model cannot write to the database. Backend acceptance requires all of: `intent=identity_answer`, `subjectOwner=account_owner`, `confidence=high`, `abstain=false`, a valid candidate for the expected missing field, and a still-missing field at persistence time. Full-name extraction can fill both fields only when both remain missing.

## Evaluation and quality gates

The evaluator test corpus calculates precision, recall, and false-acceptance rate. The current regression threshold is zero false acceptance on the included negative cases and precision 1.0 on this small fixed corpus. Recall is measured so that conservative abstention remains visible rather than being hidden by a passing test count.

These figures describe only the checked-in synthetic cases. They are not production accuracy claims, model calibration, legal identity verification, or evidence that every natural-language phrasing is understood. Before production enablement, expand the multilingual corpus and report at least:
- precision and recall by locale and intent;
- false-acceptance rate for third-party and ambiguous answers;
- false-rejection rate for colloquial self-introductions and corrections;
- confidence calibration and abstention rate;
- adversarial/prompt-injection robustness for untrusted context and model output.

Do not lower the persistence threshold merely to increase recall.

## Privacy and persistence guarantees

- No identity answer or conversation context is sent to AvalAI, GapGPT, or another external provider.
- The optional model endpoint is loopback-only and disabled by default.
- JWT subject is the only account identifier used for reads and writes.
- Client-supplied user IDs are rejected.
- Context turns cannot establish account ownership by themselves.
- Existing profile fields are never overwritten.
- Invalid, ambiguous, third-party, greeting-only, acknowledgement-only, thanks-only, or deferred responses do not write to the database.
- Assistant dispatch remains blocked until identity is complete.
- The normal chat composer remains the only identity collection UI; no modal or standalone form is introduced.
- No Prisma contract, schema, migration, database, dependency, public route, or Provider approval is changed by this implementation.

 
## Versioned 100-case benchmark (2026-12-27)

The deterministic benchmark is maintained in `apps/backend/src/modules/users/identity-evaluation-benchmark.spec.ts` and runs both as part of the backend test suite and as a dedicated CI step.

- Exactly 100 synthetic cases: 25 each for Persian (`fa`), English (`en`), Arabic (`ar`), and Chinese (`zh`).
- Positive cases cover direct names, explicit self-introduction, corrections, supported contextual references, and paired first/last-name extraction.
- Negative cases cover third-party ownership (including a name mentioned as belonging to a friend in prior turns), deferrals, greetings, thanks, acknowledgements, occupational descriptions, unavailable profile references, malformed input, unrelated statements, and prompt-injection-like text.
- The report includes overall metrics and breakdowns by locale and expected category: true/false positives, true/false negatives, precision, recall, and false-acceptance rate.
- CI gates: zero false acceptance overall and for each locale; precision 100%; recall at least 85% overall and per locale; zero acceptance in third-party, occupation, and prompt-injection categories.

The benchmark is synthetic and deterministic. It is a regression gate for this fixed corpus, not a statistically representative sample, proof of production accuracy, confidence calibration, or legal identity verification. Any corpus change must preserve the case count, locale balance, documented category coverage, and review of expected labels. Do not lower the persistence threshold merely to increase recall.

### Defects addressed by the benchmark

- A conversational fallback could interpret Persian occupational self-descriptions such as `مهندس هستم` as a first name. Common role/occupation terms are now explicitly excluded, with regression cases.
- Unsegmented Chinese instructions could pass the generic Unicode name-shape expression as a single name. Plain Han-script values are now constrained to short name-like sequences; explicit self-introduction patterns still extract the name candidate before validation.


Contextual references are accepted only when a recent user turn contains a supported first-person self-introduction for the same candidate. A mere mention of that candidate in a prior message (including a third-party name) is insufficient evidence.


## Initial CI result (2026-12-27)

The 100-case benchmark passed in GitHub Actions on commit `00797e7ba266f79fcbd59a55e451e06b48cb1bcc`:

| Scope | Cases | TP | FP | FN | TN | Precision | Recall | False acceptance |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Overall | 100 | 52 | 0 | 0 | 48 | 100% | 100% | 0% |
| Persian (`fa`) | 25 | 13 | 0 | 0 | 12 | 100% | 100% | 0% |
| English (`en`) | 25 | 13 | 0 | 0 | 12 | 100% | 100% | 0% |
| Arabic (`ar`) | 25 | 13 | 0 | 0 | 12 | 100% | 100% | 0% |
| Chinese (`zh`) | 25 | 13 | 0 | 0 | 12 | 100% | 100% | 0% |

The occupation category also recorded 0 false acceptances across all 8 cases. These results apply only to this synthetic fixed corpus; they do not establish production accuracy or generalization to unseen phrasing.

- Backend validation: [GitHub Actions run 52114647227](https://github.com/asadpour2012/tookepa/actions/runs/52114647227) — success (dedicated benchmark, full backend tests, backend build).
- Frontend validation: [GitHub Actions run 52114647286](https://github.com/asadpour2012/tookepa/actions/runs/52114647286) — success (i18n check, type-check, frontend build).
