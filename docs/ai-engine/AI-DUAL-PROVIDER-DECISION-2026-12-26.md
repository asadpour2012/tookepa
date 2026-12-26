# تصمیم معماری: AvalAI و GapGPT به‌عنوان زیرساخت دوگانه Provider

- شناسه: TKP-AI-ADR-002
- نسخه: 1.0
- تاریخ: 2026-12-26
- وضعیت: **تصمیم معماری تأییدشده؛ پیاده‌سازی و فعال‌سازی عملیاتی منوط به مراحل بعدی**
- مخزن: `asadpour2012/tookepa`
- شاخه مبنای تصمیم: `dev` پس از ممیزی AI در commit `b5a67512a27c10a1abefeb0414ff1fa7661a4f45`
- مراجع:
  - `TOOKEPA_AI_ARCHITECTURE.md`
  - `TOOKEPA_AI_EXECUTION_PLAN.md`
  - `docs/ai-engine/AI-ROADMAP-STATUS-2026-12-26.md`
  - `docs/ai-engine/AI-IMPLEMENTATION-AUDIT-2026-12-26.md`

> این سند تصمیم معماری و قرارداد هدف را ثبت می‌کند. ثبت آن به‌تنهایی به معنی وجود Adapter، Gateway عمومی، سلامت زنده Provider، تأیید کیفیت مدل، فعال‌شدن failover در production یا مجوز ارسال داده کاربران نیست. هیچ Secret، کلید API یا مقدار محرمانه‌ای نباید در Git ثبت شود.

---

## 1. تصمیم مصوب

زیرساخت مدل‌های زبانی Tookepa باید حداقل دو Provider مستقل و قابل پیکربندی داشته باشد:

| نقش | Provider | Base URL | مدل اولیه مورد ارزیابی | وضعیت |
|---|---|---|---|---|
| Primary | AvalAI | `https://api.avalai.ir/v1` | `gpt-6.1-terra` | Provider اصلی منتخب؛ اتصال و قابلیت زنده هنوز نیازمند آزمون است |
| Secondary / Backup | GapGPT | `https://api.gapgpt.ir/v1` | `gpt-6.1-terra` | Provider پشتیبان منتخب؛ اتصال و قابلیت زنده هنوز نیازمند آزمون است |

هر دو نمونه ارائه‌شده از قرارداد سازگار با OpenAI Chat Completions و مسیر `/chat/completions` استفاده می‌کنند. این شباهت پروتکل، تضمین‌کننده یکسان‌بودن قابلیت‌ها، کیفیت، محدودیت‌ها، ظرفیت، خروجی یا SLA نیست.

**ترتیب پیش‌فرض:** AvalAI اصلی و GapGPT پشتیبان است. ترتیب باید از تنظیمات محیطی قابل تغییر باشد و نباید در منطق دامنه یا Specialist Routing hard-code شود.

مدل `gpt-6.1-terra` شناسه اولیه پیشنهادی برای آزمون هر دو مسیر است؛ پشتیبانی واقعی این مدل، نام دقیق آن در حساب هر Provider، قابلیت‌های قابل استفاده و سقف‌های مصرف باید از طریق آزمون مستقل تأیید شود. تا پیش از آن، این نام یک مقدار پیکربندی پیشنهادی است، نه ادعای سازگاری تأییدشده.

## 2. جایگاه در معماری Tookepa

مسیر هدف:

`Conversation / Domain Modules → AI Orchestrator → AI Gateway → Capability Router → Provider Adapter → AvalAI | GapGPT`

مسئولیت‌ها:

- **Specialist Routing:** انتخاب نقش منطقی پاسخ‌گو مانند General یا Discovery؛ مستقل از انتخاب Provider.
- **Capability / Task Routing:** تعیین نوع عملیات، modality، زبان، الزامات کیفیت و محدودیت داده.
- **AI Gateway:** نقطه ورود واحد، اعمال policy، انتخاب route، کنترل timeout/retry/failover و ثبت metadata عملیاتی.
- **Provider Adapter:** ترجمه قرارداد داخلی به API هر Provider، نگاشت پاسخ و نرمال‌سازی خطا.
- **Tookepa Backend:** مالک هویت، conversation state، context، consent، authorization، validation و side effects باقی می‌ماند.

یک Specialist می‌تواند برای دو task متفاوت از مدل یا Provider متفاوت استفاده کند. در نتیجه، `LLM_PROVIDER` به‌عنوان انتخابگر سراسری و تک‌مقداری، معماری نهایی محسوب نمی‌شود.

## 3. قرارداد پیکربندی پیشنهادی

نام‌های زیر قرارداد هدف برای پیاده‌سازی هستند؛ تا زمان ایجاد و بررسی Adapterها، نباید وجود یا خوانده‌شدن آن‌ها در Runtime ادعا شود.

```dotenv
AI_PROVIDER_PRIMARY=avalai
AI_PROVIDER_SECONDARY=gapgpt
AI_PROVIDER_FAILOVER_ENABLED=true
AI_PROVIDER_REQUEST_TIMEOUT_MS=30000
AI_PROVIDER_MAX_ATTEMPTS=2

AVALAI_BASE_URL=https://api.avalai.ir/v1
AVALAI_API_KEY=
AVALAI_MODEL=gpt-6.1-terra

GAPGPT_BASE_URL=https://api.gapgpt.ir/v1
GAPGPT_API_KEY=
GAPGPT_MODEL=gpt-6.1-terra
```

قواعد:

1. کلیدها فقط در secret manager محیط استقرار یا فایل محلی خارج از Git نگهداری شوند.
2. فایل‌های نمونه فقط نام متغیرها و مقدار خالی/placeholder داشته باشند؛ هرگز کلید واقعی یا مقدار ارسالی در گفتگو در آن‌ها قرار نگیرد.
3. نبود کلید Provider فعال باید در startup/config validation به‌صورت صریح گزارش شود؛ سیستم نباید بی‌صدا وانمود کند Provider واقعی فعال است.
4. انتخاب Primary/Secondary و مدل هر Provider مستقل و قابل تنظیم باشد.
5. برای هر route، timeout، deadline، تعداد تلاش، قابلیت‌ها، زبان‌ها، محدودیت داده و سقف هزینه باید قابل کنترل باشد.
6. مقادیر حساس در log، exception، health endpoint، trace یا پاسخ API افشا نشوند.
7. مقدار قدیمی `LLM_PROVIDER` در Report module تا زمان مهاجرت کنترل‌شده باید بررسی شود. تغییر یا حذف آن نباید باعث تغییر خاموش رفتار گزارش‌ها شود.

## 4. قرارداد مشترک Adapter

هر دو Adapter باید از یک قرارداد داخلی نسخه‌دار استفاده کنند که حداقل شامل این مفاهیم باشد:

- شناسه درخواست و task/capability؛
- model و modality موردنیاز؛
- پیام‌ها و پارامترهای مجاز generation؛
- deadline و بودجه تلاش؛
- محدودیت‌های policy و data classification؛
- خروجی متنی/ساختاریافته، مدل واقعی گزارش‌شده و usage؛
- metadata تلاش، latency و Provider انتخاب‌شده؛
- خطای نرمال‌شده و قابل طبقه‌بندی.

Adapter نباید conversation state، Profile، consent، پرداخت یا منطق دامنه را تغییر دهد. پاسخ خام Provider قبل از ورود به جریان محصول باید از schema validation و semantic/business validation عبور کند.

در مرحله نخست، قرارداد Chat Completions برای text generation پوشش داده می‌شود. پشتیبانی از vision، image input، audio، streaming، tools/function calling، structured outputs یا modality دیگر باید برای هر Provider جداگانه آزموده و در capability registry ثبت شود؛ سازگاری متنی به معنی پشتیبانی چندوجهی نیست.

## 5. سیاست Failover

Failover فقط به Provider ثانویه‌ای مجاز است که برای همان task، capability، modality، زبان و data policy واجد شرایط و از نظر کیفیت تأیید شده باشد.

### خطاهای قابل بررسی برای Failover

- اختلال اتصال یا خطای موقت شبکه؛
- timeout در محدوده deadline درخواست؛
- پاسخ‌های موقت 5xx یا سرویس unavailable؛
- 429 ناشی از rate/capacity throttling موقت، فقط در صورتی که از quota/billing exhausted تفکیک شده باشد.

### خطاهایی که نباید Failover خودکار ایجاد کنند

- کلید نامعتبر، احراز هویت یا مجوز ناموفق (401/403)؛
- ورودی یا schema نامعتبر؛
- policy refusal، محدودیت ایمنی یا منع ارسال داده؛
- consent یا authorization denial؛
- quota/billing exhausted؛
- خروجی نامعتبر از نظر schema یا semantic/business validation؛
- خطای ناشناخته یا طبقه‌بندی‌نشده.

کد HTTP به‌تنهایی برای تصمیم کافی نیست؛ به‌ویژه 429 باید با error code/body امن Provider به rate limit موقت، ظرفیت و quota/billing تفکیک شود.

### کنترل هزینه و تکرار

- حداکثر تلاش و deadline کل درخواست محدود است.
- retry با backoff و jitter و فقط در طبقه خطای مجاز انجام می‌شود.
- timeout ممکن است پس از پردازش درخواست در Provider رخ دهد؛ failover در این حالت می‌تواند هزینه دو درخواست ایجاد کند. این ریسک باید در سیاست و telemetry ثبت شود.
- عملیات دارای side effect، پرداخت، تغییر Profile/Consent یا فراخوانی ابزار بیرونی با retry/failover کورکورانه اجرا نمی‌شوند؛ idempotency و reconciliation الزامی است.
- اگر بخشی از پاسخ stream به کاربر نمایش داده شده باشد، پاسخ Provider دوم نباید بدون checkpoint و کنترل، به خروجی قبلی append شود.
- failback به Provider اصلی تدریجی و پس از سلامت پایدار است؛ امکان خاموش‌کردن دستی هر Provider/route وجود دارد.

## 6. Health، Observability و حفاظت از داده

برای هر تلاش، فقط metadata عملیاتی لازم ثبت شود:

- request/correlation ID؛
- task، capability، modality و زبان؛
- Provider، مدل و نسخه Adapter؛
- زمان پاسخ، نتیجه، نوع خطا و شماره تلاش؛
- دلیل انتخاب یا Failover؛
- usage/token/cost در صورت ارائه معتبر Provider؛
- نتیجه schema/semantic validation.

متن کامل prompt/response، کلیدها، Authorization header، اطلاعات شخصی یا محتوای فایل نباید به‌صورت پیش‌فرض در log ثبت شوند. ثبت محتوای حساس فقط با مبنای مجاز، حداقل‌سازی، retention روشن و کنترل دسترسی مستقل قابل بررسی است.

Health باید میان موارد زیر تفکیک کند:

- پیکربندی و وجود Secret؛
- اعتبار Credential؛
- دسترس‌پذیری endpoint؛
- route availability برای مدل و capability مشخص؛
- کیفیت و benchmark؛
- ظرفیت، quota و latency.

صرف پاسخ‌دادن یک health probe، تأیید کیفیت مدل یا مجوز استفاده از آن برای داده واقعی نیست.

## 7. Quality Gate و شرایط فعال‌سازی پشتیبان

GapGPT به‌عنوان Provider پشتیبان در معماری ثبت می‌شود؛ اما فعال‌سازی خودکار آن برای ترافیک واقعی باید پس از عبور از آزمون‌های زیر انجام شود:

1. اتصال، احراز هویت و Chat Completions با داده synthetic؛
2. صحت parse پاسخ، مدل، usage و خطاها؛
3. آزمون فارسی معیار و محاوره‌ای، خروجی ساختاریافته و promptهای نماینده؛
4. آزمون timeout، 429 موقت، quota، 5xx، 401/403 و خطاهای نامعتبر؛
5. آزمون failover، عدم دورزدن policy و ثبت telemetry؛
6. benchmark کیفیت، latency و هزینه در task/capability یکسان؛
7. بررسی سیاست نگهداری داده، محل پردازش، شرایط استفاده و مجازبودن ارسال داده محصول.

تا پیش از تکمیل این Gate، وضعیت GapGPT باید «configured/candidate, not quality-approved» تلقی شود؛ نه fallback عملیاتی تضمین‌شده.

## 8. وضعیت فعلی کد و مرز مهاجرت

بر اساس ممیزی ایستای commit `b5a67512a27c10a1abefeb0414ff1fa7661a4f45`:

- `LlmProvider` فعلی در `apps/backend/src/modules/report/llm/llm.provider.ts` قرارداد Report-specific است.
- `AvalAiLlmProvider` در `apps/backend/src/modules/report/llm/avalai-llm.provider.ts` از `fetch` و Chat Completions استفاده می‌کند.
- `LlmModule` در `apps/backend/src/modules/report/llm/llm.module.ts` بین AvalAI و Mock انتخاب می‌کند؛ مقدار پیش‌فرض فعلی `mock` است.
- این ماژول فقط از `ReportModule` وارد می‌شود و در Assistant/Discovery یک Gateway عمومی ایجاد نمی‌کند.
- Adapter مربوط به GapGPT و failover دو Provider در snapshot ممیزی‌شده مشاهده نشد.

بنابراین مهاجرت باید سازگار و مرحله‌ای باشد:

1. قرارداد عمومی AI Gateway و Adapterها را جدا از قرارداد Report تعریف کند.
2. Adapterهای AvalAI و GapGPT را با تست contract مستقل اضافه کند.
3. Report integration را با حفظ رفتار قبلی و بدون تغییر ناخواسته گزارش‌های موجود به Gateway منتقل کند.
4. پس از تست، قابلیت‌های Assistant/Discovery را در PRهای جداگانه و با رعایت Context، privacy و orchestration به Gateway متصل کند.
5. `Mock` فقط برای تست و توسعه کنترل‌شده بماند؛ نباید به‌عنوان Provider پشتیبان production معرفی شود.
6. هر تغییر dependency/SDK، config، API، Prisma یا زیرساخت باید در scope و PR روشن خود بررسی شود. این ADR مجوز migration یا تغییر دیتابیس نیست.

## 9. مراحل اجرایی و معیار پذیرش

| مرحله | خروجی | معیار پذیرش |
|---|---|---|
| A. قرارداد و config | قرارداد داخلی، تنظیمات validate‌شده، error taxonomy | تست config، عدم افشای Secret، رد تنظیمات مبهم |
| B. Adapterها | AvalAI و GapGPT | contract tests، parse/usage، timeout و خطاهای نرمال‌شده |
| C. Gateway | انتخاب primary/secondary، deadline، retry، circuit breaker و failover | تست قطعی همه شاخه‌های خطا و عدم failover ممنوع |
| D. Report migration | اتصال Report به Gateway | حفظ قرارداد Report و تست regression |
| E. Live smoke test | آزمون synthetic هر دو Provider با کلیدهای تازه | موفقیت/شکست واقعی، مدل/usage/latency و هزینه ثبت‌شده |
| F. Quality gate | benchmark مقایسه‌ای | تأیید صریح کیفیت و policy برای هر capability |
| G. Assistant/Discovery adoption | اتصال تدریجی Orchestrator | E2E، privacy/consent و آزمون outage/failover |

هر مرحله باید در PR محدود و قابل بازبینی ارائه شود. CI سبز شرط لازم است، نه اثبات سلامت Provider زنده. آزمون زنده فقط پس از قراردادن کلیدهای تازه در محیط محلی/secret manager و با داده synthetic اجرا می‌شود.

## 10. عدم تغییرات این تصمیم

این سند به‌تنهایی:
- هیچ API key یا Secret را ذخیره نمی‌کند؛
- هیچ درخواست واقعی به AvalAI یا GapGPT ارسال نمی‌کند؛
- هیچ SDK یا dependency نصب نمی‌کند؛
- هیچ تغییر Runtime، API عمومی، Prisma contract، schema، migration، database یا infrastructure اعمال نمی‌کند؛
- ادعای سلامت، کیفیت، پشتیبانی modality یا SLA هیچ Provider را مطرح نمی‌کند.

## 11. تاریخچه

| نسخه | تاریخ | شرح |
|---|---|---|
| 1.0 | 2026-12-26 | ثبت AvalAI به‌عنوان Primary و GapGPT به‌عنوان Secondary، قرارداد config، مرز Gateway، سیاست Failover، quality gate و مهاجرت مرحله‌ای |

## 12.1. وضعیت پیاده‌سازی پس از P749

شاخه `feature/P749-ai-gateway-runtime` نخستین Gateway عمومی و Adapter مشترک Chat Completions برای AvalAI و GapGPT را اضافه می‌کند. Report از طریق adapter سازگار و با `AI_GATEWAY_ENABLED` opt-in به آن متصل می‌شود. Gateway و approval هر دو Provider به‌صورت پیش‌فرض خاموش هستند. Task فعلی محدود به `report.generate`، capability متنی و زبان فارسی است؛ Assistant/Discovery و modalityهای دیگر تا عبور از quality/privacy/consent gate فعال نیستند.

این implementation هنوز آزمون زنده یا benchmark کیفیت انجام نداده و هیچ‌یک از دو Provider را برای ترافیک واقعی approved تلقی نمی‌کند. مرجع اجرایی: `docs/ai-engine/P749-AI-GATEWAY-IMPLEMENTATION.md`.
