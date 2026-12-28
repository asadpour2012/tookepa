# برنامه اجرایی هوش مصنوعی Tookepa
## Hybrid Routing, Controlled Failover & Multimodal Conversation

- شناسه: TKP-AI-PLAN-001
- نسخه: 1.4
- تاریخ: 2026-12-26
- وضعیت: برنامه اجرایی مبتنی بر تصمیم معماری تأییدشده
- مرجع معماری: `TOOKEPA_AI_ARCHITECTURE.md`
- مرجع تصمیمات کلان: `PROJECT_CONTEXT.md`، Section 37
- دامنه: موتور مکالمه، Context و Memory، AI Gateway، Providerها، مسیریابی، Failover، پردازش متن/صوت/فایل، ایمنی و ارزیابی؛ به‌همراه اتصال معماری هفت ماژول محصول و برنامه رشد ۹۰ روزه طبق سند مکمل

> این سند برنامه و معیارهای طراحی/پذیرش را مشخص می‌کند. به‌تنهایی مجوز تغییر کد، API، قرارداد Prisma، Migration، دیتابیس، نصب SDK یا خرید سرویس نیست.

---


> **مرجع ممیزی:** پیش از برآورد یا اجرای هر گام، سند `TOOKEPA_AI_IMPLEMENTATION_AUDIT.md` را همراه این برنامه بخوانید. ممیزی مذکور static/read-only است و جایگزین اجرای build/test، بررسی runtime، تطبیق DB و بررسی کامل امنیت در محیط محلی نیست. موارد موجود/نیازمند اصلاح/ساخت از صفر و پیامدهای API/Prisma/Migration در آن با سطح اطمینان تفکیک شده‌اند.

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

### 2.1. مرز موتور AI با موتور هوشمندی محصول

هفت ماژول User Intelligence، Goal Engine، Planning Engine، Task Manager، Progress Intelligence، Adaptive Coach و Conversation Manager منطق محصولی Tookepa هستند؛ AI Gateway، Context/Memory، Specialist Routing، Multimodal و Safety اجزای افقی مشترک‌اند و نباید با این هفت ماژول خلط شوند. قرارداد مسئولیت و چرخه برنامه ۹۰ روزه در سند TOOKEPA_INTELLIGENCE_ENGINE.md تعریف شده است.

**مرز فناوری:** هسته و قواعد دامنه در Backend فعلی Node.js/TypeScript پیاده می‌شوند. مدل‌های AI وظایف زبانی و تولید پیشنهاد را انجام می‌دهند، اما fact پذیرفته‌شده، ظرفیت قطعی، مجوز و اثر جانبی را تعیین نمی‌کنند. Python از ابتدا لازم نیست؛ استفاده از آن فقط برای workload اثبات‌شده، پس از benchmark مقایسه‌ای و ADR مستقل قابل بررسی است. هیچ منطق دامنه‌ای نباید به‌صورت موازی در دو runtime مالکیت پیدا کند.

**چرخه برنامه ۹۰ روزه:** هدف تأییدشده به برنامه نسخه‌دار ماهانه/هفتگی/روزانه تبدیل می‌شود؛ Backend امکان‌پذیری، ظرفیت، effort و dependency را اعتبارسنجی می‌کند؛ Task Manager اجرا را ثبت می‌کند؛ Progress Intelligence عملکرد را می‌سنجد؛ Adaptive Coach پیشنهاد اصلاح می‌دهد و Planning Engine نسخه جدید را کنترل می‌کند. جزئیات اجرایی و معیارهای پذیرش در سند موتور هوشمندی است.

## 3. شواهد snapshot مخزن و وضعیت موجود

ممیزی read-only شاخه `dev` در commit `bfcecbbc655fe9b662de0b7675478f6ae8029205` در 2026-12-25؛ جزئیات شواهد، محدودیت‌ها و نقشه شکاف در `TOOKEPA_AI_IMPLEMENTATION_AUDIT.md` ثبت شده است:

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

### 6.1. Identity-First Conversation — گیت اجباری پیش از تمام دستیارها

این گیت یک الزام پایه‌ای و سراسری است؛ نه یک قابلیت اختیاری، نه بخشی از Discovery و نه وابسته به نوع کارشناس. تمام دستیارهای موجود و دستیارهایی که در آینده اضافه می‌شوند باید از همین گیت مرکزی عبور کنند.

**ترتیب اجرایی:**

1. در شروع مکالمه دستیار، Backend وضعیت احراز هویت را بررسی می‌کند.
2. کاربر مهمان برای ادامه باید وارد حساب شود یا ثبت‌نام کند؛ هیچ نامی به‌عنوان هویت حساب به‌صورت موقت و بدون اتصال معتبر به حساب ذخیره نمی‌شود.
3. پس از احراز هویت، Backend مقادیر `User.firstName` و `User.lastName` را می‌خواند.
4. اگر هر دو ناقص باشند، دستیار هر دو را درخواست می‌کند؛ اگر فقط یکی ناقص باشد، فقط همان فیلد را می‌پرسد.
5. تا دریافت و اعتبارسنجی اطلاعات ناقص و تأیید ذخیره موفق در دیتابیس، درخواست اصلی اجرا نمی‌شود و Specialist/Capability Routing انجام نمی‌گیرد.
6. پس از تکمیل، اطلاعات حساب در منبع مرجع باقی می‌ماند و برای تمام دستیارها و رابط پروفایل قابل استفاده است.
7. در مکالمات بعدی وضعیت دوباره از Backend بررسی می‌شود؛ اما اگر اطلاعات کامل باشد، درخواست مجدد نام لازم نیست.
8. اصلاح نام در پروفایل باید در استفاده بعدی تمام دستیارها منعکس شود.

**قواعد پیاده‌سازی:**

- گیت در Orchestrator یا middleware/domain gate مشترک و پیش از dispatch قرار می‌گیرد؛ نه در هر Specialist به‌صورت جداگانه.
- کلاینت فقط اطلاعات را نمایش و دریافت می‌کند؛ تصمیم عبور از گیت و ذخیره نهایی با Backend است.
- شناسه کاربر فقط از session/JWT معتبر استخراج می‌شود.
- داده ناقص، خالی یا صرفاً whitespace کامل محسوب نمی‌شود.
- هیچ مقدار هویتی از مدل، پیام‌های قبلی، شماره تلفن یا نام کاربری حدس زده نمی‌شود.
- استفاده از نام کوچک پس از تکمیل، طبیعی، محترمانه و غیرتکراری است.
- هویت صاحب حساب از subject مکالمه و اطلاعات اشخاص ثالث جدا نگه داشته می‌شود.
- تمام رابط‌ها و دستیارهای جدید باید به قرارداد مشترک Identity Gate متصل شوند؛ مسیر bypass ممنوع است.

**قرارداد تجربه کاربری onboarding:** اگر نام یا نام خانوادگی ناقص است، اولین پیام دستیار در همان گفت‌وگو باید محترمانه همان مقدار ناقص را بپرسد. پاسخ در composer معمولی چت دریافت می‌شود؛ هیچ modal، dialog، فرم یا ورودی جداگانه‌ای برای onboarding نمایش داده نمی‌شود. در صورت ناقص بودن هر دو مقدار، هر کدام در نوبت مستقل دریافت و بلافاصله پس از اعتبارسنجی Backend ذخیره می‌شود. فقط پس از تأیید ذخیره آخرین فیلد، مکالمه عادی و پردازش درخواست اصلی آزاد می‌شود. فرم صفحه Profile فقط برای مشاهده/ویرایش داوطلبانه پروفایل است.

**معیارهای پذیرش و تست اجباری:**

1. کاربر احراز هویت‌نشده پیش از شروع مکالمه به ورود/ثبت‌نام هدایت شود.
2. کاربر جدید بدون نام و نام خانوادگی، در همان فضای چت ابتدا پیام محترمانه دستیار برای دریافت نام کوچک را ببیند؛ پاسخ را در چت بنویسد، سپس در نوبت بعد نام خانوادگی را پاسخ دهد؛ هیچ فرم یا Dialog نمایش داده نشود و درخواست اصلی اجرا نشود.
3. کاربری که فقط نام کوچک دارد، فقط نام خانوادگی‌اش را وارد کند و بالعکس.
4. کاربر دارای هر دو مقدار کامل، بدون پرسش مجدد وارد مکالمه عادی شود.
5. پاسخ نامعتبر، خالی یا whitespace باعث عبور از گیت نشود.
6. تا قبل از تأیید ذخیره موفق، درخواست اصلی و ابزارهای تخصصی اجرا نشوند.
7. پس از ذخیره، مقدار دقیق در `GET /auth/me` و پروفایل قابل بازیابی باشد.
8. تغییر نام در پروفایل در مکالمه بعدی منعکس شود.
9. چند دستیار و Specialist متفاوت دقیقاً از یک گیت مشترک تبعیت کنند.
10. هیچ کاربری نتواند نام حساب دیگری را با تغییر شناسه درخواست بخواند یا به‌روزرسانی کند.
11. نام صاحب حساب در جریان Discovery مربوط به شخص ثالث به‌اشتباه به‌عنوان نام subject ثبت نشود.
12. درخواست‌های هم‌زمان یا retry باعث ثبت تکراری، overwrite ناخواسته یا عبور زودهنگام از گیت نشوند.
13. پس از تکمیل موفق، نام کوچک به‌صورت طبیعی در پاسخ‌ها استفاده شود و در هر پیام تکرار تصنعی نداشته باشد.
14. تست نشان دهد دستیار یا رابط تازه‌افزوده‌شده نیز بدون پیاده‌سازی گیت مستقل، از قانون مرکزی پیروی می‌کند.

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

## 10. برنامه اجرایی نسخه نخست و دروازه‌های پذیرش

### اصل غیرقابل تغییر نسخه نخست

نسخه نخست موتور Tookepa باید هر چهار ستون زیر را به‌صورت واقعی، قابل استفاده و یکپارچه ارائه کند؛ این موارد صرفاً قابلیت‌های آتی یا قراردادهای خالی نیستند:

1. **مسیریابی هوشمند:** Specialist Routing و Capability/Model/Provider Routing از ابتدا عملیاتی و مستقل باشند؛ انتخاب کارشناس و سپس انتخاب capability و route مناسب، با primary و secondary تأییدشده در مسیرهای بحرانی.
2. **پردازش چندوجهی واقعی:** متن، صوت، تصویر و فایل در یک conversation/context مشترک پردازش شوند. دریافت یا ذخیره پیوست به‌تنهایی پذیرش این الزام نیست.
3. **حافظه و Context:** context مکالمه و حافظه پایدار کاربر از ابتدا قابل ذخیره، بازیابی، اصلاح و حذف، دارای provenance/freshness/consent/access و قابل استفاده در پاسخ باشند.
4. **دانش کارشناسان:** Expert Knowledge Layer از ابتدا امکان ثبت، نسخه‌بندی، نمایه‌سازی، بازیابی و استناد به منابع را با RAG مجوزمحور فراهم کند؛ دانش کارشناسان از حافظه شخصی کاربران جدا بماند.

بلوغ، پوشش زبانی، ظرفیت، کیفیت و دامنه هر capability می‌تواند پس از عرضه گسترش یابد؛ اما حذف هر یک از چهار ستون از نسخه نخست یا موکول‌کردن آن به فاز آینده مجاز نیست. اگر یک مسیر به دلیل محدودیت Provider یا policy در دسترس نباشد، باید وضعیت و جایگزین شفاف داشته باشد؛ ادعای پردازش موفق یا fallback تأییدنشده ممنوع است.

### فاز 0 — ممیزی هدفمند و تثبیت قراردادها (کوتاه و time-boxed)

- ممیزی read-only کد، Providerها، SDKها، APIها، مدل داده، consent، مکالمه، حافظه، دانش و media pipeline.
- ثبت شواهد، قابلیت‌های واقعاً موجود، شکاف‌ها و وابستگی‌های مسدودکننده؛ بدون تکرار ممیزی‌های قبلی مگر برای تطبیق با HEAD جاری.
- تثبیت قراردادهای Conversation, Message, Event, State, Context, Memory, Knowledge Source/Chunk, Provenance, Consent, Authorization و Capability.
- تعیین threat model، طبقه‌بندی داده، معیارهای اولیه benchmark و تصمیم‌های فنی باز.
- خروجی فاز: نقشه شکاف و طراحی اجرایی قابل پیاده‌سازی؛ نه دوره‌ای طولانی برای عقب‌انداختن چهار ستون.
- هیچ تغییر API، Prisma، Migration، دیتابیس یا dependency بدون بررسی و مجوز فنی مستقل انجام نمی‌شود.

### فاز 1 — هسته یکپارچه هوشمندی نسخه نخست

این فاز چهار ستون را در یک مسیر مکالمه مشترک می‌سازد؛ کار موازی روی اجزا مجاز است، اما پذیرش فقط با یکپارچگی end-to-end انجام می‌شود.

- Conversation Core، Dialogue Manager و State Machine تحت مالکیت Backend.
- Context Manager و حافظه پایدار با تفکیک Conversation Context، User/Profile Memory و AI hypotheses.
- Expert Knowledge Layer شامل ingestion، نسخه‌بندی، metadata، chunk/source references، retrieval و permission-aware RAG.
- AI Orchestrator با Specialist Routing و Capability Router مستقل.
- AI Gateway و Provider Adapterها با route registry، primary و secondary تأییدشده برای capabilityهای بحرانی.
- پردازش واقعی text، image، document/file و audio؛ حداقل vision/OCR برای تصویر، استخراج ساختارمند اسناد پشتیبانی‌شده، STT و TTS برای صوت.
- Safety, Consent, Authorization, Schema/Semantic Validation و provenance در تمام مسیرها.
- ذخیره پایدار مکالمه و بازیابی context/memory/knowledge در درخواست بعدی.
- آزمون یکپارچه سناریوهایی که در یک مکالمه، انتخاب متخصص، مسیریابی مدل، تحلیل پیوست، حافظه و دانش کارشناسی را با هم به‌کار می‌گیرند.

### فاز 2 — تاب‌آوری، کیفیت و تکمیل پوشش

- تکمیل route matrix و benchmark تفکیکی برای هر capability/modality/language.
- health monitoring، bounded retry، deadline، circuit breaker، capacity/quota classification، failover و gradual failback.
- hardening امنیت فایل، prompt-injection defense در اسناد و retrieval، retention/deletion و audit.
- گسترش Providerها، زبان‌ها، فرمت‌ها و real-time voice بر اساس نیاز و آزمون؛ real-time voice قابلیت جدا از STT/TTS است و نباید با پشتیبانی صوت پایه اشتباه شود.
- تست‌های بار، هزینه، latency، دسترس‌پذیری، red-team و بازیابی پس از اختلال.

### دروازه پذیرش نسخه نخست (Release 1 Gate)

عرضه نسخه نخست منوط به عبور همه موارد زیر است:

- Specialist Routing و Capability/Provider Routing در یک درخواست واقعی و با ثبت دلیل انتخاب مسیر کار کنند.
- برای هر capability بحرانی primary فعال و secondary تأییدشده وجود داشته باشد؛ استثناها باید صریح، محدود و با graceful degradation مستند شوند.
- مسیرهای واقعی text، image، document/file و audio (STT و TTS) end-to-end اجرا و آزموده شده باشند؛ upload تنها مردود است.
- گیت Identity-First برای تمام دستیارها پیش از اجرای درخواست اصلی اعمال شود؛ احراز هویت، بررسی فیلدهای نام و نام خانوادگی، دریافت فقط مقادیر ناقص، ذخیره در حساب و عدم تکرار درخواست در مکالمات بعدی آزموده شوند.
- حافظه مکالمه و حافظه پایدار کاربر در درخواست‌های بعدی بازیابی شوند؛ اصلاح، حذف، freshness، provenance و permission آزموده شوند.
- Expert Knowledge با نسخه منبع، retrieval مجوزمحور و ارجاع قابل ردیابی به منبع پاسخ دهد.
- سناریوی ترکیبی «متن + پیوست + حافظه + دانش کارشناس + تعویض Specialist/Provider» با حفظ یک conversation identity پاس شود.
- هیچ فرضیه AI بدون تأیید لازم به fact پذیرفته‌شده تبدیل نشود.
- consent/authorization denial، policy refusal، auth failure و exhausted quota با failover دور زده نشوند.
- عدم دسترسی route یا parser به‌صورت شفاف گزارش شود و سیستم وانمود به تحلیل موفق نکند.
- معیارهای کیفیت، privacy، امنیت، latency و هزینه پیش از Go/No-Go تعریف و با شواهد آزمون ثبت شوند.

هر فاز باید ورودی، خروجی، وابستگی، مالک، آزمون پذیرش و تصمیم Go/No-Go داشته باشد. نوشتن سند یا کد به‌تنهایی به معنی پاس‌شدن آزمون نیست.

## 11. آزمون‌های الزامی نسخه نخست و تاب‌آوری

آزمون‌های زیر برای پذیرش نسخه نخست الزامی‌اند و نباید به سخت‌سازی آینده موکول شوند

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

این موارد هنوز نیازمند شواهد، benchmark یا تصمیم فنی مستقل‌اند و نباید به‌عنوان قابلیت موجود فرض شوند:

- فهرست Providerهای اصلی و ثانویه به تفکیک capability و modality
- SDK و نسخه دقیق هر Provider و سازگاری واقعی protocol/streaming/tools
- region و data residency مجاز و قرارداد پردازش داده هر Provider
- سقف هزینه و latency برای هر task و سیاست بودجه هر مکالمه
- quality threshold عددی هر benchmark و مجموعه داده ارزیابی
- سیاست retention، deletion و export برای transcript، فایل خام، مشتقات و حافظه
- مدل authorization و consent برای حافظه، اسناد دانش و کاربران نماینده/والد
- منابع اولیه دانش کارشناسان، مالک علمی/تخصصی هر منبع، چرخه بازبینی و نسخه‌بندی
- فناوری storage/index/vector retrieval با توجه به زیرساخت موجود؛ انتخاب ابزار به معنی مجوز migration نیست
- دامنه زبان‌ها و فرمت‌های فایل در Release 1 در برابر گسترش بعدی
- نیاز به parallel inference برای وظایف حساس
- real-time voice، diarization و interruption پیشرفته؛ این موارد جدا از حداقل STT/TTS نسخه نخست ارزیابی می‌شوند

## 13. محدودیت دامنه و مجوز

تا زمان تصویب طراحی فنی مستقل و تکمیل دروازه‌های لازم:

- هیچ endpoint جدیدی صرفاً بر اساس این سند ایجاد نمی‌شود.
- هیچ فیلد یا مدل Prisma و هیچ Migration اضافه یا تغییر نمی‌کند.
- هیچ SDK یا Provider جدیدی نصب یا فعال نمی‌شود.
- هیچ اطلاعات کاربر به Provider جدید ارسال نمی‌شود.
- هیچ تغییر کد اجرایی بر مبنای این سند مجاز تلقی نمی‌شود.


## 17. مکث موقت مسیر اجرای محلی و استقرار VPS — 2026-12-28

**وضعیت: موقتاً متوقف به تصمیم بنیان‌گذار؛ منتظر پاسخ تیکت صفر و یک و انتخاب سرور نهایی.** این مکث فقط اجرای محیط AI محلی و آماده‌سازی استقرار inference روی VPS را پوشش می‌دهد؛ توسعه سایر بخش‌های Tookepa ادامه دارد و مسیر AI لغو نشده است.

### 17.1. وضعیت محیط توسعه محلی

- سیستم توسعه: 16 GB RAM؛ Intel Core i5-6400 (4 cores/4 threads)؛ NVIDIA GeForce GT 730 با 2 GB حافظه گزارش‌شده.
- فضای آزاد گزارش‌شده: درایو C برابر 24 GB و درایو F برابر 231.3 GB.
- Ollama نصب نیست؛ فرمان `ollama` شناسایی نشد و endpoint پیش‌فرض `127.0.0.1:11434` در زمان بررسی در دسترس نبود.
- هیچ مدل محلی دانلود یا انتخاب نهایی نشده است. ارزیابی اولیه در صورت ازسرگیری باید CPU-first باشد؛ GPU فعلی مبنای ظرفیت‌سنجی قرار نگیرد.
- نصب و دانلود مدل تا تعیین VPS متوقف است؛ در صورت تصویب نصب، مسیر ذخیره مدل‌ها روی F بررسی شود تا فضای C اشغال نشود.

### 17.2. گزینه‌های VPS در انتظار تصمیم

| ارائه‌دهنده/پلن | منابع اعلام‌شده | قیمت اعلام‌شده | وضعیت |
|---|---|---|---|
| شرکت اول، g1-medium1 | 4 vCPU، 12 GB RAM، 75 GB SSD | 68,700 ریال/ساعت | گزینه اقتصادی اولیه؛ انتخاب نشده |
| شرکت اول، ls1-large2 | 8 vCPU، 32 GB RAM، 256 GB Local Volume | 208,050 ریال/ساعت | گزینه بزرگ‌تر؛ هزینه بالاتر، انتخاب نشده |
| صفر و یک، SSD08 | 6 vCPU، 16 GB RAM، 200 GB SSD | شروع از 52,620,000 ریال | در انتظار پاسخ تیکت درباره دوره قیمت، CPU، نوع SSD، ترافیک، ارتقا و بکاپ |

مبالغ بالا عین اطلاعات اعلام‌شده/نمایش‌داده‌شده در زمان بررسی‌اند؛ دوره صورتحساب و هزینه نهایی باید از فروشنده تأیید شود. پورت 10G به‌تنهایی تضمین throughput یا ترافیک نامحدود نیست.

### 17.3. اصول سازگاری محیط توسعه و تولید

- قرارداد داخلی Backend و adapter مدل باید مستقل از محیط باشد؛ آدرس endpoint، مدل نصب‌شده و محدودیت منابع از config محیطی تأمین شوند.
- در حالت Ollama روی همان ماشین Backend، endpoint loopback مانند `http://127.0.0.1:11434` حفظ شود؛ API مدل به اینترنت عمومی باز نشود.
- مدل تولید باید با مدل ارزیابی‌شده از نظر tag/digest، quantization، قالب و تنظیمات generation قابل ردیابی و تا حد امکان یکسان باشد.
- نسخه Ollama، مدل، Context Length، timeout، concurrency و محدودیت حافظه ثبت شوند؛ کیفیت و latency در CPU/GPU واقعی VPS جداگانه benchmark شود.
- VPS اصلی باید ابتدا برای Backend، PostgreSQL، Redis، Frontend (در صورت میزبانی مشترک)، سیستم‌عامل و فضای رشد ظرفیت کافی داشته باشد. اجرای هم‌زمان مدل 4B روی VPS شانزده‌گیگابایتی بدون benchmark و اندازه‌گیری حافظه تضمین نمی‌شود.
- اگر منابع VPS برای inference کافی نبود، مدل از VPS اصلی جدا و روی سرویس خصوصی inference اجرا شود؛ این جداسازی نیازمند طراحی شبکه خصوصی، احراز هویت، TLS/کنترل دسترسی و بازبینی adapter است.

### 17.4. شرط ازسرگیری و محدوده مجوز

ازسرگیری پس از دریافت پاسخ تیکت صفر و یک، مقایسه گزینه‌ها و انتخاب VPS با تأیید بنیان‌گذار انجام می‌شود. سپس دو مسیر هماهنگ پیش می‌روند: (1) نصب/پیکربندی Ollama و ارزیابی مدل روی سیستم Windows توسعه، (2) طراحی ظرفیت و استقرار متناظر روی VPS منتخب. این ثبت مستنداتی مجوز نصب، دانلود مدل، خرید سرور، تغییر env/feature flag، فعال‌سازی Provider یا consent، تغییر API/Prisma/Migration/DB یا کد اجرایی نیست.

مرجع جزئیات وضعیت محلی: `docs/ai-engine/LOCAL-LLM-DEPLOYMENT-STATUS.md`.

## 14. تاریخچه

| نسخه | تاریخ | شرح |
|---|---|---|
| 1.6 | 2026-12-28 | ثبت مکث موقت تا پاسخ تیکت VPS، مشخصات محیط Windows توسعه، گزینه‌های VPS و شروط هماهنگ ازسرگیری local و production |
| 1.5 | 2026-12-26 | ثبت وضعیت اجرایی P749، Gateway مشترک دو Provider، route eligibility، rate limiting process-local، اتصال opt-in Report و گیت‌های باز |
| 1.4 | 2026-12-26 | افزودن مرز هفت ماژول محصول، چرخه برنامه ۹۰ روزه و سیاست Node.js/TypeScript با Python مشروط؛ ارجاع به سند موتور هوشمندی |
| 1.3 | 2026-12-25 | ارجاع به ممیزی پیاده‌سازی مستقل و اصلاح snapshot شواهد به commit bfcecbb؛ تصریح محدودیت‌های ممیزی ایستا |
| 1.2 | 2026-12-25 | الزام عملیاتی‌شدن چهار ستون در نسخه نخست؛ بازچینی فازها، Release 1 Gate و آزمون‌های یکپارچه |
| 1.1 | 2026-12-25 | افزودن تفکیک Model Catalog، credential health و route availability؛ ثبت آزمون‌های مسیر ناسالم و جداسازی رخدادهای ابزار توسعه از Runtime محصول |
| 1.0 | 2026-12-25 | ایجاد برنامه اجرایی برای معماری Hybrid و Multimodal بر اساس تصمیم بنیان‌گذار |

## 12. تصمیم دو Provider اولیه

AvalAI به‌عنوان Primary و GapGPT به‌عنوان Secondary/Backup انتخاب شده‌اند. قرارداد config، مدل اولیه مورد ارزیابی، error taxonomy، سیاست Failover، quality gate، مهاجرت سازگار Report و مراحل اتصال Assistant/Discovery در `docs/ai-engine/AI-DUAL-PROVIDER-DECISION-2026-12-26.md` ثبت شده‌اند. این تصمیم جایگزین Gateway عمومی موجود در طرح نیست و انتخاب Provider را از Specialist Routing مستقل نگه می‌دارد. پیاده‌سازی و فعال‌سازی عملیاتی باید مرحله‌ای، با تست و بدون ثبت Secret در Git انجام شود.

## 15. وضعیت اجرایی P749 — AI Gateway دو Provider

P749 نخستین implementation slice برای Gateway عمومی است و در شاخه `feature/P749-ai-gateway-runtime` انجام شده است:

- قرارداد عمومی Task/Capability و Text Generation؛
- Adapter مشترک OpenAI-compatible برای AvalAI و GapGPT؛
- route eligibility با بررسی credential، approval، task، capability و locale؛
- timeout/deadline و سقف دو تلاش (یک بار برای هر Provider)؛
- error normalization، failover فقط برای خطاهای موقت و circuit breaker process-local؛
- token usage، cost estimate اختیاری با نرخ environment و telemetry redacted؛
- اتصال سازگار Report به Gateway با opt-in؛ پیش‌فرض Gateway خاموش و Provider approval خاموش است.

**محدوده واقعی فعلی:** فقط `report.generate` با `text.generate` و locale فارسی `fa` قابلیت approval دارد. Assistant/Discovery هنوز مصرف‌کننده Gateway نیستند و صرف ثبت Task در قرارداد، اجازه route به آن‌ها نمی‌دهد. قبل از اتصال آن‌ها باید privacy، consent، context minimization، provenance، safety/semantic validation و quality gate مخصوص همان task پیاده و آزموده شود.

**محدودیت‌های باز:** آزمون زنده Provider، benchmark کیفیت، health probe واقعی، rate limiting سراسری، circuit breaker توزیع‌شده، backoff/jitter، failback تدریجی، streaming/tools و modalityهای vision/document/audio در این مرحله پیاده‌سازی نشده‌اند. Token usage ثبت می‌شود؛ cost فقط با نرخ معتبر و پیکربندی‌شده تخمین زده می‌شود و در غیر این صورت unknown است.

جزئیات فایل‌ها، env vars، رفتار fail-closed، تست‌ها و گام‌های بعدی در `docs/ai-engine/P749-AI-GATEWAY-IMPLEMENTATION.md` آمده است. فعال‌سازی live منوط به چرخش کلیدهای افشاشده و آزمون synthetic مستقل است.

## 16. وضعیت اجرایی Identity-First — 2026-12-27

گیت Backend برای Assistant و Discovery در شاخه `feat/identity-first-assistant-gate` پیاده‌سازی شده است: JWT اجباری، بررسی DB-backed فیلدهای `User.firstName` و `User.lastName` و توقف پیش از dispatch با 428. بازبینی بعدی مشخص کرد رابط onboarding در آن پیاده‌سازی اشتباهاً فرم‌محور بود. شاخه `fix/identity-first-chat-conversation` آن رابط را حذف و دریافت هویت را به جریان پیام عادی `MessagesWorkspace` منتقل می‌کند؛ پیش‌بررسی `GET /users/me`، پرسش نوبتی فقط برای فیلد ناقص، ذخیره فوری پاسخ از طریق `POST /users/me/identity-answer` و ادامه چت پس از تکمیل. `PATCH /users/me` و فرم Profile فقط برای ویرایش داوطلبانه پروفایل باقی می‌مانند. دکوراتور `@IdentityFirstAssistant()` قرارداد اجباری Backend برای کنترلرهای دستیار آینده است. نام کوچک از پروفایل تأییدشده در پاسخ نخست استفاده می‌شود و هویت صاحب حساب از Subject اشخاص ثالث جدا می‌ماند. هیچ Schema/Migration جدیدی در این اصلاح لازم نیست. تست‌های سرویس و کنترلر برای ثبت مکالمه‌ای نام افزوده شده‌اند. PR شماره 17 با squash merge در Commit `c4b6602f276819fcd421c603f3f80ca08eeaf0fa` وارد `dev` شد و CI مربوط به PR برای Backend و Frontend موفق بود؛ workflowهای پس از merge نیز موفق شدند و فقط آزمون E2E محلی پس از همگام‌سازی باقی است. سند جزئیات: `docs/ai-engine/IDENTITY-FIRST-RUNTIME-IMPLEMENTATION-2026-12-27.md`.
