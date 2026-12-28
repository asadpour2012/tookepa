# Tookepa Assessment Report Engine

Status: Draft implementation specification
Scope: RIASEC assessment scoring, report composition, provider isolation, persistence, and presentation.

## Architectural boundary

The Report Engine is an independent Assessment capability. It does not depend on the conversational assistant, Dialogue Manager, conversation memory, specialist routing, or the shared conversational AI Gateway.

The data flow is:

```text
Completed Assessment
  -> Assessment validation
  -> ScoringService
  -> canonical six-dimension ranking + Holland code
  -> ReportService
  -> REPORT_CONTENT_PROVIDER
       -> DeterministicReportProvider (default)
       -> OllamaReportProvider (optional)
            -> deterministic fallback on failure or invalid output
  -> owner-scoped Report persistence
  -> localized dashboard report view
```

Providers receive only validated aggregate assessment data. Assessment IDs, user IDs, names, phone numbers, conversation transcripts, attachments, and specialist-routing state are not passed to content providers.

## Scoring contract

- Six RIASEC dimensions: R, I, A, S, E, C.
- Each dimension is the arithmetic mean of its valid 1-to-5 Likert responses, rounded to two decimal places.
- Ranking is descending by mean score.
- Ties use the canonical order R, I, A, S, E, C.
- The Holland code is the first three dimensions in that stable ranking.
- The scoring algorithm version remains `riasec-v1.0.0` because the underlying six numeric means are unchanged. The ranking and code are deterministic derivations of those means.
- No percentile, standardized score, population comparison, aptitude level, or ability claim is produced without validated norms.

## Report contract

Every generated report uses payload schema `riasec-report-v1` and contains:

1. Summary and age-band guidance.
2. All six raw mean scores and stable ranking.
3. Three leading interest dimensions and the three-letter Holland code.
4. Age-appropriate, low-risk exploration activities.
5. Learning and activity environment descriptions.
6. A practical 90-day exploration plan.
7. Reflection questions.
8. Explicit educational-use limitations and disclaimer.

Supported report locales: `fa`, `en`, `ar`, and `zh`.

The provider output validator requires all eight section IDs, unique section identifiers, non-empty titles and bodies, valid optional bullet lists, a non-empty model identifier, bounded text length, and non-negative integer token usage. A malformed model response is never persisted.

## Provider configuration

The default provider is deterministic and requires no network, API key, Ollama installation, or model download:

```env
REPORT_PROVIDER=deterministic
REPORT_PROVIDER_REQUEST_TIMEOUT_MS=90000
REPORT_OLLAMA_BASE_URL=http://127.0.0.1:11434
REPORT_OLLAMA_MODEL=qwen2.5:7b
```

To opt into local Ollama after installing Ollama and pulling the configured model:

```powershell
ollama pull qwen2.5:7b
```

Then set:

```env
REPORT_PROVIDER=ollama
```

When Ollama is unavailable, times out, or returns malformed/incomplete content, the report provider automatically falls back to the deterministic implementation. The report flow must remain available without Ollama.

Report configuration uses only `REPORT_*` environment variables. It must not depend on `AI_GATEWAY_*` or `AI_PROVIDER_*` configuration.

## Persistence and idempotency

- A report can only be generated for an assessment owned by the authenticated user and in `COMPLETED` state.
- All score rows must contain exactly one value for each of the six dimensions, use one supported scoring version, and remain within 1..5.
- The database's unique `Report.assessmentId` constraint remains the final duplicate guard.
- A report with the current schema and requested locale is returned from cache.
- If an existing report has an older payload schema or another locale, its stable report row is refreshed in place. The existing `PAID` status is preserved.
- Parallel first-generation requests re-read the owner-scoped report after a unique insert conflict.
- No Prisma schema, migration, or database change is part of this implementation.

The current data model stores one report row per assessment. Locale changes replace that report payload in place; historical locale variants and report revision history would require a separately approved schema change.

## API and UI

- `POST /reports/generate`: accepts `assessmentId`; locale is selected from the request's `Accept-Language` header.
- `GET /reports/me`: returns the authenticated user's latest report.
- `GET /reports/:id`: returns a report only to its owner.
- After completing an assessment, the dashboard requests report generation and opens `/report/:id`. If generation fails, the completed assessment remains available and the user can retry.
- The report page presents raw score bars, Holland code, stable ranking, and structured report sections.
- User-facing report UI labels are translated for fa/en/ar/zh.

## Safety and interpretation

RIASEC scores describe stated interests in this assessment. They do not establish competence, talent, personality, mental-health status, or guaranteed career fit. Suggestions are exploration prompts, not definitive job recommendations. Age-band guidance is educational and should be reviewed by a trusted adult for younger participants.

## Verification

Run the following after syncing the feature branch:

```powershell
npm run test --workspace=apps/backend -- src/modules/scoring/scoring.service.spec.ts src/modules/report/report.service.spec.ts src/modules/report/report.controller.spec.ts src/modules/report/llm/deterministic-report.provider.spec.ts src/modules/report/llm/report-output.validator.spec.ts src/modules/report/llm/resilient-report.provider.spec.ts src/modules/report/llm/ollama-report.provider.spec.ts src/modules/report/llm/report-locale.spec.ts src/modules/report/llm/avalai-llm.provider.spec.ts src/modules/report/llm/gapgpt-llm.provider.spec.ts src/modules/report/llm/failover-llm.provider.spec.ts src/modules/report/llm/llm-provider.error.spec.ts
npm run build --workspace=apps/backend
npm run type-check --workspace=apps/frontend
npm run build --workspace=apps/frontend
```

Local test execution and GitHub Actions status must be reported separately. This document does not claim that tests or builds have already passed.

## Product identity and interpretation boundaries

The user-facing name of this instrument is **Tookepa Educational Interest Exploration Assessment (RIASEC-based)**. It is an educational self-exploration tool informed by the RIASEC framework. It must not be described as the official O*NET Interest Profiler, an O*NET-endorsed instrument, or a psychometrically validated assessment.

The current implementation uses 60 responses on a 1-to-5 scale and computes a mean score for each of the six RIASEC dimensions. This version has no established population norms or psychometric validation evidence. Reports must not imply validated percentiles, peer comparisons, ability levels, or career-prediction accuracy.

The three-letter Holland code is a compact summary of ordered dimension scores, not a diagnosis or definitive career recommendation. When scores are tied, the stable implementation tie-break determines display order; the report must disclose that this order is procedural and does not establish a meaningful difference between tied interests.

## Age-specific exploration plan

The 90-day plan must be meaningfully adapted to the assessment age band:

- **7–10:** short, playful, safe experiences with trusted adult support; no pressure to decide on a future occupation.
- **11–14:** guided exploration, small individual or group projects, and reflection with a parent, teacher, or adviser.
- **15–18:** purposeful projects, introductory workshops or informed conversations, and cautious exploration of learning pathways. The report must not make a final study or career decision for the user.

These are educational activity suggestions, not validated developmental norms or predictions. The same age and interpretation boundaries must be preserved in fa, en, ar, and zh.

## Presentation requirements

- Render structured report sections using the report payload locale's text direction, independently from the dashboard navigation locale.
- Keep provider/model identifiers and token metadata out of the ordinary user-facing report view; retain them for operational diagnostics only.
