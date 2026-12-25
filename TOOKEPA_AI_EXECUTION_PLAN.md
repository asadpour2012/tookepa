# برنامه اجرایی هوش مصنوعی Tookepa
## Hybrid Routing, Controlled Failover & Multimodal Conversation

- شناسه: TKP-AI-PLAN-001
- نسخه: 1.1
- تاریخ: 2026-12-25
- وضعیت: برنامه اجرایی مبتنی بر تصمیم معماری تأییدشده
- مرجع معماری: `TOOKEPA_AI_ARCHITECTURE.md`
- مرجع تصمیمات کلان: `PROJECT_CONTEXT.md`، Section 37
- دامنه: موتور مکالمه، Context و Memory، AI Gateway، Providerها، مسیریابی، Failover، پردازش متن/صوت/فایل، ایمنی و ارزیابی

> این سند برنامه و معیارهای طراحی/پذیرش را مشخص می‌کند. به‌تنهایی مجوز تغییر کد، API، قرارداد Prisma، Migration، دیتابیس، نصب SDK یا خرید سرویس نیست.

---

## 1. تصمیم مبنا

Tookepa از معماری **Hybrid** استفاده می‌کند:

1. Capability Routing برای انتخاب مدل/Provider متناسب با task، modality، زبان، کیفیت، latency، هزینه، ظرفیت و policy.
2. Reliability Failover برای انتقال کنترل‌شده به Provider جایگزینِ تأییدشده در زمان اختلال قابل بازیابی.
3. Multimodal از ابتدا در قراردادها: متن، صوت، فایل و تصویر در یک conversation/context مشترک.
4. Backend مالک State، Profile، Context، Consent، Authorization، Specialist Routing و اجرای ابزارها باقی می‌ماند.
5. Providerها از طریق Adapter و SDK رسمی خودشان پشت AI Gateway فراخوانی می‌شوند؛ منطق محصول به Provider یا SDK خاص وابسته نیست.

این تصمیم به معنی تضمین کیفیت یکسان همه Providerها نیست. کیفیت جایگزین باید با benchmark مستقل سنجیده شود.

## 2. تفکیک مفاهیم و مسئولیت‌ها

| مفهوم | مسئولیت | خارج از مسئولیت |
|---|---|---|
| Dialogue Manager | State، transition، سؤال بعدی، resume | انتخاب مستقیم Provider |
| Context Manager | context، provenance، freshness، subject/respondent | پذیرش خودکار فرضیه AI |
| Specialist Routing | انتخاب General/Discovery/مانا/آرمان/دانا | انتخاب مدل و Provider |
| AI Orchestrator | تبدیل درخواست محصول به task/capability و کنترل جریان | مالکیت داده یا اجرای بی‌قید ابزار |
| AI Gateway | policy، routing، reliability، usage و observability | منطق محصول و تصمیم دامنه |
| Capability Router | انتخاب مسیرهای تأییدشده بر اساس task/modality | عبور از quality/privacy gate |
| Provider Adapter | ترجمه قرارداد داخلی به SDK/API و نرمال‌سازی خطا | تغییر State یا Profile |
| Multimodal Pipeline | ingest، STT/TTS، OCR، document/vision processing | تبدیل خروجی خام به fact پذیرفته‌شده |
| Safety & Validation | permission، consent، schema و semantic/business validation | واگذاری تصمیم نهایی به LLM |

## 3. شواهد snapshot مخزن و وضعیت موجود

ممیزی read-only شاخه `dev` در commit `db0fdca5c214d7d4b715052bde09fc49b657731c` در 2026-12-25:

| حوزه | شاهد موجود | نتیجه مجاز |
|---|---|---|
| LLM abstraction | `apps/backend/src/modules/report/llm/llm.provider.ts` | قرارداد `LlmProvider` برای گزارش وجود دارد |
| Provider گزارش | `avalai-llm.provider.ts` و `llm.module.ts` | انتخاب Mock/AvalAI برای Report وجود دارد؛ Gateway عمومی یا failover اثبات نشده |
| Discovery runtime | `discovery/domain/tookepa-ai.runtime.ts` | generationMode برابر controlled-template است |
| Assistant routing | `assistant-routing.service.ts` | GENERAL/DISCOVERY/CLARIFY و controlled-template؛ نه Model/Capability Routing |
| Media | `assistant-media.store.ts` و `assistant.controller.ts` | upload/ذخیره فایل، تصویر و صوت؛ نه اثبات OCR، vision، STT، TTS یا real-time voice |
| SDK | `apps/backend/package.json` | SDK اختصاصی Provider مکالمه چندوجهی در dependencies snapshot مشخص نیست؛ اتصال AvalAI فعلی از fetch استفاده می‌کند |
| Prisma | `apps/backend/src/prisma/contract.prisma` | در قرارداد بررسی‌شده مدل صریح AI Gateway/Provider health دیده نشد؛ schema change از این مشاهده نتیجه نمی‌شود |

این جدول وضعیت local working tree را اثبات نمی‌کند. پیش از هر implementation باید HEAD، تغییرات uncommitted، origin/dev و فایل‌های واقعی دوباره تطبیق داده شوند.

### 3.1. درس عملیاتی: Catalog با Route Health یکی نیست

بررسی ابزار توسعه Codex/FreeLLMAPI در 2026-12-25 نشان داد که وجود مدل در کاتالوگ، حتی با metadata سازگاری API، سلامت مسیر واقعی درخواست را اثبات نمی‌کند. این رخداد مربوط به ابزار توسعه است و نباید به‌عنوان شاهد پیاده‌سازی یا خرابی Runtime توکپا تعبیر شود؛ اما برای طراحی و آزمون Tookepa این قواعد لازم‌اند:

- Catalog فقط metadata مدل را معرفی می‌کند؛ منبع حقیقت سلامت route نیست.
- وجود مدل یا `supported_in_api=true` به معنی credential معتبر، route فعال، ظرفیت موجود یا سازگاری واقعی با protocol/modality موردنیاز نیست.
- سلامت باید برای ترکیب Provider + model + capability + modality + endpoint/protocol + region + credential بررسی شود.
- health probe باید مسیر واقعی یا endpoint کنترل‌شده متناظر را آزمایش کند؛ صرفاً ping یا خواندن catalog کافی نیست.
- نبود کلید فعال/سالم باید به خطای طبقه‌بندی‌شده credential/route منجر شود؛ نباید با retry نامحدود یا تغییر بی‌قاعده Provider پنهان شود.
- خطاهای client/config، gateway transport، authentication، route selection، provider health، upstream response، capacity/quota و validation در telemetry جدا ثبت شوند.
- عیب‌یابی Codex/GitHub و Runtime Tookepa دو دامنه مستقل‌اند؛ از یکدیگر نتیجه‌گیری نشود.

## 4. Capability Registry و Route Matrix

هر مسیر باید با شناسه capability تعریف شود. حداقل capabilityهای هدف:

| Capability | ورودی | خروجی | ملاحظات پذیرش |
|---|---|---|---|
| `chat.text.fa` | متن فارسی + context مجاز | متن فارسی | فهم intent، انسجام، لحن و safety |
| `reasoning.profile` | facts/evidence ساختاریافته | تحلیل و استدلال | استناد به شواهد، عدم قطعیت، عدم hallucination |
| `extract.profile` | مکالمه/متن | structured extraction | schema و semantic validation، provenance |
| `discover.adaptive` | state + پاسخ‌های تأییدشده | پیشنهاد سؤال | تناسب سؤال، عدم تکرار، عدم تغییر State توسط مدل |
| `vision.image` | تصویر | توصیف/استخراج محدود | کیفیت فارسی، محدودیت‌های حساس و privacy |
| `document.extract` | PDF/DOCX/XLSX/TXT | متن/ساختار با source refs | OCR، صفحه/بخش، کیفیت extraction |
| `audio.stt` | صوت | transcript + timestamps در صورت پشتیبانی | فارسی، گویش، نویز، diarization در صورت نیاز |
| `audio.tts` | متن | صوت | کیفیت فارسی، latency، کنترل خروجی |
| `audio.realtime` | جریان صوتی | مکالمه بلادرنگ | latency، interruption، turn-taking، recovery |

برای هر capability، Route Registry باید حداقل این موارد را نگه دارد:

- capability ID و نسخه قرارداد
- modality و زبان‌های پشتیبانی‌شده
- Provider/model و Adapter version
- primary و secondaryهای تأییدشده
- benchmark version و score breakdown
- quality threshold و confidence/validation rules
- latency، cost، rate limit و ظرفیت
- data classification و مجازبودن ارسال به Provider
- timeout، retry budget، deadline و failover policy
- وضعیت فعال/غیرفعال و manual override

هیچ Providerی صرفاً به‌دلیل پشتیبانی از یک API عمومی برای capability تأییدشده تلقی نمی‌شود.

## 5. سیاست Retry، Failover و Failback

### 5.1. قابل بررسی برای retry/failover

- timeout پیش از دریافت پاسخ معتبر
- خطای موقت شبکه یا اتصال
- سرویس موقتاً unavailable
- capacity throttling، مشروط به تشخیص درست و رعایت deadline

### 5.2. بدون failover خودکار

- خطای احراز هویت یا مجوز
- درخواست نامعتبر یا schema/input error
- policy refusal یا محدودیت safety
- consent/authorization/data policy denial
- quota یا billing exhausted
- خروجی نامعتبر از نظر معنایی یا نقض business rule
- خطای ناشناخته‌ای که طبقه‌بندی قابل اتکا ندارد

429 باید به capacity throttling و quota/billing تفکیک شود.

### 5.3. محدودیت اجرای مجدد

- bounded retries با exponential backoff و jitter
- deadline کل درخواست و بودجه تلاش محدود
- circuit breaker با حالت‌های closed/open/half-open
- failover فقط به secondary تأییدشده همان capability و modality
- gradual failback پس از سلامت پایدار
- manual disable برای Provider یا route مشکل‌دار
- عدم append کورکورانه پاسخ جدید به partial stream نمایش‌داده‌شده
- عملیات دارای side effect فقط با idempotency key، deduplication و reconciliation
- tool action، پرداخت، تغییر Profile، تغییر Consent و ارسال پیام بیرونی هرگز صرفاً به‌خاطر timeout به‌صورت کورکورانه replay نشوند

## 6. حافظه، context و هویت داده

Conversation State و حافظه مرجع در Tookepa نگهداری می‌شوند؛ نه در Provider.

هر fact یا candidate باید در طراحی، حسب ارتباط، این ابعاد را حفظ کند:

- subject/profile owner
- respondent/contributor
- source/provenance: self-reported، proxy-reported، observed، assessed، AI hypothesis یا unknown
- purpose و scope
- consent و authorization reference
- createdAt، observedAt، freshness و تاریخچه اصلاح
- confidence و verification status
- modality و source reference (message, attachment, page, timestamp)
- sensitivity و retention/deletion policy

LLM می‌تواند candidate extraction یا hypothesis تولید کند؛ Backend آن را validate می‌کند. فرضیه AI تا قبل از تأیید لازم وارد accepted profile facts نمی‌شود. نقش‌های فرد mutually exclusive نیستند و یک Profile Subject می‌تواند چند context هم‌زمان داشته باشد.

## 7. Multimodal از ابتدا

### Text
- پیام و پاسخ در قرارداد مکالمه مشترک.
- تشخیص زبان و نگهداری نسخه prompt/schema.
- structured output همراه schema validation و semantic/business validation.

### Voice
- ingest امن فایل/stream.
- STT مستقل از TTS.
- TTS مستقل از real-time voice.
- حفظ transcript و ارتباط با media source، زمان و مجوز.
- مدیریت interruption، timeout و retry در real-time.
- اگر voice در دسترس نبود، مسیر متنی جایگزین و شفاف.

### Files & Images
- MIME allowlist، file size limit، malware scanning و access control.
- OCR، document parsing، image understanding و retrieval capabilityهای جداگانه.
- حفظ page/section/cell/source references برای استناد به استخراج.
- فایل خام، transcript و خروجی OCR داده‌های منبع‌اند؛ واقعیت پذیرفته‌شده Profile نیستند.
- retention و deletion باید فایل خام و مشتقات پردازش‌شده را پوشش دهد.

## 8. امنیت، حریم خصوصی و policy

قبل از هر درخواست Provider:

1. احراز هویت و authorization درخواست.
2. کنترل subject و رابطه نماینده/والد.
3. بررسی consent و purpose محدود.
4. طبقه‌بندی داده و حداقل‌سازی/ماسک‌کردن اطلاعات.
5. بررسی مجازبودن Provider، region، retention و data processing.
6. ارسال فقط context ضروری برای task.
7. ثبت audit metadata بدون افشای غیرضروری PII.
8. حذف یا انقضای داده خام و مشتقات طبق سیاست مصوب.

عدم دسترسی یا نبود رضایت نباید با تغییر Provider دور زده شود.

## 9. Benchmark و Quality Gate

Benchmark باید با داده‌های نماینده محصول و بازبینی انسانی ساخته شود؛ از داده واقعی کاربران بدون مجوز استفاده نشود. داده‌های آزمون باید نسخه‌دار و قابل تکرار باشند.

ابعاد ارزیابی:

- فهم و تولید فارسی طبیعی، املاء، اصطلاحات و متن محاوره‌ای
- تشخیص نقش و context چندگانه
- استخراج دقیق و provenance
- reasoning و تحلیل شواهد
- adaptive question selection
- structured output validity و semantic correctness
- vision و OCR فارسی
- document extraction و source attribution
- STT فارسی در نویز و گویش‌های هدف
- TTS فارسی، وضوح و latency
- real-time voice latency، interruption و turn-taking
- safety، privacy، prompt injection و data leakage
- availability، latency، cost و رفتار در overload

قواعد:
- score کلی به‌تنهایی کافی نیست؛ breakdown هر task/modality لازم است.
- secondary باید در capability موردنظر حداقل threshold مصوب را پاس کند.
- thresholdها پیش از دیدن نتیجه نهایی هر آزمون تعریف شوند تا انتخاب پسینی رخ ندهد.
- هیچ ادعای «کیفیت برابر» بدون شواهد آزمون ثبت نشود.
- شکست quality gate باید route را غیرفعال کند یا تجربه جایگزین محدود و شفاف ارائه دهد.

## 10. برنامه فازبندی و دروازه‌های پذیرش

| فاز | خروجی | معیار ورود به فاز بعد |
|---|---|---|
| 0. Audit & Contracts | ممیزی و قراردادهای دامنه/داده/مجوز | شواهد کامل و تصمیم‌های باز مشخص |
| 1. Conversation Core | State/Context/Session پایدار | تست transition، resume، provenance و permission |
| 2. AI Gateway + Primary | Gateway و Adapter اولیه | contract tests، schema/semantic validation، cost/latency telemetry |
| 3. Hybrid Failover | route matrix، secondary، breaker و recovery | آزمون اختلال، quota، timeout، idempotency و quality gate |
| 4. Multimodal | pipelineهای متن/صوت/فایل/تصویر | تست مستقل هر modality، security، provenance و fallback |
| 5. Discovery & Memory | adaptive dialogue و accepted facts | سناریوهای Discovery و consent/access |
| 6. Knowledge & Specialists | RAG، tools و expert profiles | permission tests، source attribution و یکپارچگی حافظه |
| 7. Hardening | benchmark، red-team و observability | Go/No-Go بر اساس SLO، quality و privacy |

فازبندی بالا ترتیب اجرایی پیشنهادی است؛ با نتایج ممیزی و دروازه‌های محصولی G3 تا G8 تطبیق داده می‌شود. هیچ دروازه‌ای صرفاً با ایجاد سند یا نوشتن کد، خودکار پاس‌شده محسوب نمی‌شود.

## 11. آزمون‌های الزامی

- primary سالم: route صحیح برای هر capability
- primary timeout: failover به secondary تأییدشده
- primary 429 capacity: backoff و failover طبق policy
- primary quota exhausted: توقف و عدم دورزدن billing
- auth/permission error: عدم failover
- refusal/safety denial: عدم دورزدن policy
- secondary زیر quality threshold: عدم انتخاب secondary
- secondary capability mismatch: عدم route
- consent revoked: عدم ارسال داده به هیچ Provider
- context ناقص/متناقض: سؤال روشن‌کننده یا خروجی محدود
- structured schema valid ولی معنایی غلط: رد در semantic validation
- stream partial: abort/checkpoint/restart امن
- side effect timeout: reconciliation قبل از replay
- duplicate event: idempotency و deduplication
- failback: بازگشت تدریجی پس از سلامت پایدار
- provider disabled manually: رعایت override
- file upload success بدون parser: عدم ادعای تحلیل فایل
- STT unavailable: مسیر متن جایگزین
- TTS unavailable: پاسخ متنی جایگزین
- source references: امکان ردیابی استخراج به صفحه/بخش/زمان
- privacy: عدم نشت PII به log و provider غیرمجاز
- مدل در catalog موجود ولی credential غیرفعال/نامعتبر: route باید unavailable شود و علت credential ثبت شود.
- مدل با `supported_in_api=true` ولی endpoint/protocol یا modality ناسازگار: route نباید فعال شود.
- catalog قابل دسترسی ولی runtime health ناموفق: Router نباید مدل را سالم فرض کند.
- Provider دارای چند مدل با health متفاوت: وضعیت هر route مستقل باشد و health یک مدل به دیگری تعمیم داده نشود.
- عدم وجود کلید سالم برای هیچ Provider مجاز: پاسخ کنترل‌شده route unavailable؛ بدون fallback خارج از policy یا retry نامحدود.
- خطای ابزار توسعه یا GitHub: نباید به‌عنوان خطای Tookepa AI Runtime طبقه‌بندی شود.

## 12. تصمیم‌های باز که نیازمند ارزیابی‌اند

این موارد هنوز در این سند تصمیم نهایی ندارند:

- فهرست Providerهای اصلی و ثانویه به تفکیک capability
- SDK و نسخه دقیق هر Provider
- region و data residency مجاز
- سقف هزینه و latency برای هر task
- quality threshold عددی هر benchmark
- سیاست retention برای transcript، فایل خام و مشتقات
- نیاز یا عدم نیاز به streaming و real-time voice در هر release
- نیاز به parallel inference برای وظایف حساس (قابلیت افزوده و نه پیش‌فرض تمام درخواست‌ها)
- معماری فیزیکی نهایی و زمان احتمالی جداسازی سرویس‌ها

هر مورد با شواهد، آزمون و تصمیم ثبت‌شده تکمیل می‌شود؛ حدس یا پیش‌فرض به‌عنوان تصمیم مصوب ثبت نشود.

## 13. محدودیت دامنه و مجوز

تا زمان تصویب طراحی فنی مستقل و تکمیل دروازه‌های لازم:

- هیچ endpoint جدیدی صرفاً بر اساس این سند ایجاد نمی‌شود.
- هیچ فیلد یا مدل Prisma و هیچ Migration اضافه یا تغییر نمی‌کند.
- هیچ SDK یا Provider جدیدی نصب یا فعال نمی‌شود.
- هیچ اطلاعات کاربر به Provider جدید ارسال نمی‌شود.
- هیچ تغییر کد اجرایی بر مبنای این سند مجاز تلقی نمی‌شود.

## 14. تاریخچه

| نسخه | تاریخ | شرح |
|---|---|---|
| 1.1 | 2026-12-25 | افزودن تفکیک Model Catalog، credential health و route availability؛ ثبت آزمون‌های مسیر ناسالم و جداسازی رخدادهای ابزار توسعه از Runtime محصول |\n| 1.0 | 2026-12-25 | ایجاد برنامه اجرایی برای معماری Hybrid و Multimodal بر اساس تصمیم بنیان‌گذار |
