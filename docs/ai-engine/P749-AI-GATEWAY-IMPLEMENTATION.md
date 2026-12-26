# P749 — پیاده‌سازی زیرساخت اولیه AI Gateway دو Provider

- شناسه: TKP-AI-P749
- تاریخ: 2026-12-26
- مبنای کد: شاخه `dev` در commit `43a9c3ded2a841b8fce1df0f4bb3debc3670e3c1`
- وضعیت: پیاده‌سازی اولیه در شاخه Feature؛ منتظر CI و بازبینی
- تصمیم Provider: AvalAI اصلی، GapGPT پشتیبان
- ADR: `docs/ai-engine/AI-DUAL-PROVIDER-DECISION-2026-12-26.md`

## 1. هدف و دامنه

P749 نخستین مرز عمومی و قابل تزریق AI Gateway را در Backend ایجاد می‌کند. Gateway از قرارداد Report-specific قبلی جداست و task/capability را مستقل از Specialist Routing بررسی می‌کند.

خروجی‌های این مرحله:
- قرارداد versionable برای درخواست/پاسخ متن، Task، Capability، Locale، Data Classification، Usage و Correlation ID؛
- Adapter مشترک OpenAI-compatible برای دو endpoint منتخب؛
- Capability Router با ترتیب Primary/Secondary و بررسی credential، approval، task، capability و locale؛
- error taxonomy نرمال‌شده و Failover محدود؛
- Circuit Breaker محلی برای هر Provider؛
- timeout/deadline، شمارش تلاش، token usage و تخمین هزینه اختیاری؛
- ثبت telemetry ساختاریافته بدون prompt، response، API key یا header؛
- اتصال سازگار Report به Gateway به‌صورت opt-in؛
- تست‌های Unit/contract با داده synthetic و fetch mock.

## 2. ساختار کد

`apps/backend/src/modules/ai-gateway/`

- `ai-gateway.contracts.ts`: قراردادهای Task، Capability، request/result، Adapter و config.
- `ai-gateway.config.ts`: خواندن و اعتبارسنجی environment.
- `openai-compatible.provider.ts`: Adapter مشترک Chat Completions برای AvalAI و GapGPT.
- `ai-capability.router.ts`: eligibility و ترتیب route.
- `ai-gateway.errors.ts`: خطاهای نرمال‌شده و policy errors.
- `ai-provider-circuit-breaker.ts`: مدار مستقل process-local برای هر Provider.
- `ai-provider.registry.ts`: ثبت و بازیابی Adapterها با شناسه پایدار.
- `ai-provider-rate-limiter.ts`: محدودیت هم‌زمانی و تعداد درخواست در پنجره یک‌دقیقه‌ای، مستقل برای هر Provider و در همان process.
- `ai-gateway.service.ts`: اجرای route، deadline، rate limit، failover، usage، cost estimate و telemetry.
- `ai-gateway.module.ts`: ثبت و export سرویس Gateway.

اتصال Report در `apps/backend/src/modules/report/llm/report-ai-gateway.adapter.ts` انجام شده است. `LlmModule` در صورت فعال‌بودن صریح Gateway از این adapter استفاده می‌کند؛ در غیر این صورت رفتار قبلی حفظ می‌شود.

## 3. Task و Capability Registry فعلی

| Task | Capability | وضعیت |
|---|---|---|
| `report.generate` | `text.generate` | تنها Task مجاز فعلی، پس از approval هر Provider |
| `assistant.respond` | `text.chat` | در قرارداد شناخته شده، اما هنوز approved نیست |
| `discovery.respond` | `text.chat` | در قرارداد شناخته شده، اما هنوز approved نیست |

هر دو Adapter در این مرحله فقط Chat Completions متنی را پیاده می‌کنند. Capabilityهای vision، document extraction، audio STT/TTS/realtime در قرارداد شناخته شده‌اند، اما هیچ Provider برای آن‌ها register/approve نشده است؛ بنابراین Router باید آن‌ها را رد کند.

زبان اولیه پذیرفته‌شده برای route فعلی `fa` است. اضافه‌شدن زبان یا task جدید نیازمند آزمون کیفیت مستقل و گسترش صریح approval است.

## 4. تنظیمات محیطی

Gateway به‌صورت پیش‌فرض خاموش است و هر دو capability approval به‌صورت پیش‌فرض false هستند:

```dotenv
AI_GATEWAY_ENABLED=false
AI_PROVIDER_PRIMARY=avalai
AI_PROVIDER_SECONDARY=gapgpt
AI_PROVIDER_FAILOVER_ENABLED=true
AI_PROVIDER_MAX_ATTEMPTS=2
AI_PROVIDER_REQUEST_TIMEOUT_MS=30000
AI_PROVIDER_CIRCUIT_FAILURE_THRESHOLD=3
AI_PROVIDER_CIRCUIT_RESET_MS=30000
AI_PROVIDER_MAX_CONCURRENT_REQUESTS=5
AI_PROVIDER_MAX_REQUESTS_PER_MINUTE=60

AVALAI_BASE_URL=https://api.avalai.ir/v1
AVALAI_API_KEY=
AVALAI_MODEL=gpt-6.1-terra
AI_PROVIDER_AVALAI_TEXT_APPROVED=false
AVALAI_INPUT_COST_USD_PER_1K=
AVALAI_OUTPUT_COST_USD_PER_1K=

GAPGPT_BASE_URL=https://api.gapgpt.ir/v1
GAPGPT_API_KEY=
GAPGPT_MODEL=gpt-6.1-terra
AI_PROVIDER_GAPGPT_TEXT_APPROVED=false
GAPGPT_INPUT_COST_USD_PER_1K=
GAPGPT_OUTPUT_COST_USD_PER_1K=
```

قواعد:
1. کلیدها فقط در secret manager یا فایل محلی خارج از Git قرار می‌گیرند.
2. اگر capability برای Provider approved شود، API key همان Provider اجباری است.
3. اگر Gateway فعال شود، حداقل یک Provider دارای credential و approval لازم است؛ در غیر این صورت startup/config validation fail می‌شود.
4. Approval فعلی فقط برای Task گزارش و زبان فارسی معتبر است؛ Assistant/Discovery از این approval ارث نمی‌برند.
5. مدل پیش‌فرض `gpt-6.1-terra` فقط candidate اولیه است؛ نام مدل و پشتیبانی آن در هر حساب هنوز باید با آزمون زنده تأیید شود.
6. Cost estimate فقط وقتی محاسبه می‌شود که نرخ ورودی و خروجی هر دو از منبع معتبر و به‌روز در environment تنظیم شده باشند؛ در غیر این صورت `null/unknown` ثبت می‌شود. هیچ قیمت ساختگی hard-code نشده است.
7. Base URL باید HTTPS باشد؛ HTTP فقط برای localhost مجاز است.

## 5. سیاست مسیریابی و Failover

- ترتیب پیش‌فرض AvalAI سپس GapGPT است؛ ترتیب از environment قابل تغییر است.
- Provider فقط در صورت داشتن کلید، capability approval، task approval، capability تطبیق‌یافته و locale مجاز وارد route می‌شود.
- سقف تلاش حداکثر دو است: یک تلاش به ازای هر Provider. retry مجدد روی همان Provider در P749 فعال نیست تا خطر تکرار هزینه و درخواست پس از timeout کنترل شود.
- timeout/deadline کل درخواست محدود است.
- خطاهای شبکه، timeout، 5xx و 429 موقت می‌توانند failover را فعال کنند.
- error codeهای quota/billing، 401/403، درخواست نامعتبر، پاسخ نامعتبر و خطاهای ناشناخته failover نمی‌شوند.
- محدودیت محلی هم‌زمانی و تعداد درخواست در هر Provider اعمال می‌شود؛ عبور از سقف باعث skip آن Provider و بررسی candidate بعدی می‌شود.
- circuit breaker پس از تعداد شکست‌های موقت پیکربندی‌شده باز می‌شود و پس از cooldown تنها یک probe نیمه‌باز می‌پذیرد.
- circuit state در حافظه همان process است؛ هنوز بین چند instance مشترک نیست.
- پاسخ Provider دوم جایگزین نتیجه اول می‌شود؛ streaming و partial output در این مرحله پشتیبانی نمی‌شود.

## 6. Privacy و Safety Gate

Gateway فعلاً فقط data classificationهای `public` و `internal` را می‌پذیرد. `sensitive` و `restricted` پیش از تماس شبکه رد می‌شوند.

Report adapter فقط این داده‌ها را ارسال می‌کند:
- numeric scores؛
- derived labels؛
- age band؛
- locale ثابت `fa-IR`.

شناسه assessment و هر متن آزاد کاربر به Provider ارسال نمی‌شود. Report integration همچنان به مسئولیت‌های قبلی Backend برای authorization و مالکیت داده وابسته است.

Assistant و Discovery هنوز از Gateway فراخوانی نمی‌شوند؛ متن مکالمه و context آن‌ها ممکن است حساس یا شخصی باشد. اتصال آن‌ها به مرحله‌ای مستقل نیاز دارد که conversation authorization، consent، context minimization، provenance، prompt construction، safety validation و کیفیت task-specific را پیش از ارسال enforce کند. صرف اضافه‌شدن نام Task به Registry مجوز route نیست.

## 7. Observability و هزینه

برای هر اجرای موفق/ناموفق metadata عملیاتی ثبت می‌شود:
- correlation ID؛
- task و capability؛
- Provider/model؛
- latency، تعداد تلاش، failover flag؛
- token usage؛
- estimated cost یا unknown؛
- نوع خطا و status code در رخداد شکست.

Prompt، response، Authorization header، API key و محتوای فایل در log نوشته نمی‌شوند. وضعیت `getProviderRuntimeState` فقط configured/approval/circuit state محلی را نشان می‌دهد و **health probe زنده endpoint نیست**.

## 8. محدودیت‌های صریح P749

این مرحله هنوز موارد زیر را تحویل نمی‌دهد:
- اتصال زنده و تأیید کیفیت هیچ Provider؛
- health probing واقعی و route availability بین‌میزبانی؛
- circuit breaker توزیع‌شده یا rate limiting سراسری؛
- backoff/jitter و retry تکراری روی یک Provider؛
- failback تدریجی فعال؛
- پشتیبانی streaming، tools/function calling یا structured output تضمین‌شده؛
- vision، OCR، document parsing، STT، TTS یا real-time audio؛
- اتصال LLM به Assistant/Discovery؛
- durable telemetry/cost ledger؛
- Provider-specific quality benchmark و privacy/legal approval.

این موارد نباید در مستندات محصول به‌عنوان قابلیت عملیاتی موجود معرفی شوند.

## 9. آزمون و پذیرش

تست‌های افزوده‌شده با fetch mock و داده synthetic موارد زیر را پوشش می‌دهند:
- config امن و fail-closed؛
- اعتبارسنجی credential و approval؛
- capability/task/locale routing؛
- Chat Completions request/response و token usage؛
- classification خطا؛
- عدم failover روی authentication؛
- failover روی خطای موقت؛
- privacy block برای sensitive data؛
- circuit breaker closed/open/half-open؛
- Report adapter و عدم ارسال assessment ID.

CI باید backend tests و build و frontend checks را اجرا کند. این تست‌ها سلامت زنده، کیفیت مدل، billing یا policy سرویس Provider را ثابت نمی‌کنند.

## 10. مراحل بعدی

1. پس از CI و sync محلی، اجرای تست‌ها و build واقعی در working copy.
2. چرخش هر دو کلید افشاشده قبلی و قراردادن کلیدهای جدید فقط در environment محلی.
3. آزمون زنده synthetic جداگانه برای هر Provider؛ هیچ داده واقعی کاربر استفاده نشود.
4. benchmark فارسی و بررسی هزینه/latency/retention/data residency؛ فقط پس از آن approval هر Provider.
5. مرحله مستقل برای retry/backoff، health probe، rate-limit policy و telemetry durable.
6. اتصال Assistant/Discovery پس از تکمیل Context/Consent/Safety integration و آزمون E2E.
7. modalityهای تصویر/سند/صوت فقط با Adapter و acceptance test مستقل.

## 11. عدم تغییرات

- هیچ Prisma contract، schema، migration یا دیتابیس تغییر نکرده است.
- هیچ dependency یا SDK جدیدی نصب نشده است.
- هیچ Secret در Git قرار نگرفته است.
- هیچ درخواست زنده به AvalAI یا GapGPT ارسال نشده است.
- هیچ تغییری در قرارداد عمومی HTTP یا UI ایجاد نشده است.
