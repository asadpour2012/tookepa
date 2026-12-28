# برنامه تحویل هوش مکالمه‌ای طبیعی Tookepa
## Natural Conversational Intelligence Delivery Plan

- شناسه: TKP-AI-CONV-001
- نسخه: 1.0
- تاریخ: 2026-12-27
- وضعیت: برنامه اجرایی مصوب بر اساس درخواست بنیان‌گذار؛ پیاده‌سازی مرحله‌ای در شاخه Feature
- شاخه مبنا: `dev` در commit `41701f5b86de29e170fa63bb49517be5b79c532f`
- شاخه اجرا: `feature/conversational-intelligence-core`
- مراجع معماری: `TOOKEPA_AI_ARCHITECTURE.md` نسخه 1.6، `TOOKEPA_AI_EXECUTION_PLAN.md` نسخه 1.4، `TOOKEPA_INTELLIGENCE_ENGINE.md` نسخه 1.0
- مرجع شواهد: `TOOKEPA_AI_IMPLEMENTATION_AUDIT.md` نسخه 1.0 و بررسی مجدد فایل‌های جاری در commit مبنا

> این سند برنامه تحویل و معیارهای پذیرش را تثبیت می‌کند. تکمیل سند، ساخت کد یا موفقیت CI به‌تنهایی به معنی آماده‌بودن هوش مکالمه‌ای واقعی نیست. پذیرش نهایی فقط با اجرای End-to-End روی مدل واقعی و محیط کنترل‌شده انجام می‌شود.

---

## 1. هدف محصول و معیار موفقیت

Tookepa باید یک دستیار مکالمه‌ای طبیعی و چندمرحله‌ای باشد؛ کاربر بتواند با زبان عادی و بدون حفظ عبارت‌های از پیش تعیین‌شده:
- سؤال‌های عمومی و تخصصی، از جمله سؤال‌های پیش‌بینی‌نشده مطرح کند؛
- به سؤال جاری با پاسخ محاوره‌ای، توضیحی، ناقص یا چندبخشی پاسخ دهد؛
- موضوع را تغییر دهد، سؤال فرعی بپرسد و به موضوع قبلی برگردد؛
- پاسخ قبلی را اصلاح یا تکمیل کند؛
- به پیام‌های قبلی ارجاع دهد؛
- در صورت نیاز تصویر، صوت و فایل ارائه کند؛
- پاسخ روشن، مرتبط و متناسب با زمینه دریافت کند.

سیستم نباید برای هر صورت‌بندی تازه به یک شرط یا واژه‌نامه جدید وابسته باشد. مدل زبانی مسئول فهم زبان طبیعی، استخراج معنا، استدلال زبانی و تولید پاسخ است؛ Backend مسئول State، مجوز، مالکیت داده، اعتبارسنجی، حافظه مرجع و اثرات جانبی باقی می‌ماند.

**محدودیت علمی:** پاسخ صحیح به تمام سؤال‌های ممکن قابل تضمین نیست. رفتار مورد انتظار در نبود دانش یا اطمینان کافی، اعلام محدودیت، ارائه پاسخ محدود یا پرسیدن سؤال روشن‌کننده است؛ نه جعل پاسخ یا توقف بی‌دلیل.

## 2. شواهد قطعی در نسخه مبنا

ممیزی مجدد شاخه `dev` در commit `41701f5` این موارد را مستقیماً نشان داد:

1. `apps/backend/src/modules/discovery/domain/tookepa-ai.runtime.ts` پاسخ‌های Discovery را از دیکشنری ثابت چهارزبانه می‌سازد و `generationMode: controlled-template` برمی‌گرداند.
2. `apps/backend/src/modules/assistant/assistant-routing.service.ts` مسیر General/Discovery را با فهرست کلیدواژه‌ها و follow-upهای محدود انتخاب می‌کند؛ پاسخ‌هایش نیز قالب ثابت‌اند.
3. `apps/backend/src/modules/assistant/assistant-discovery.bridge.ts` پاسخ انتخاب موضوع خود/شخص دیگر را با تطبیق دقیق رشته در `SELF_SUBJECT` کنترل می‌کند. بنابراین عبارتی مانند «در مورد خودم هست» در وضعیت فعلی الزاماً پذیرفته نمی‌شود.
4. `apps/backend/src/modules/ai-gateway/ai-capability.router.ts` taskهای `assistant.respond` و `discovery.respond` را در قرارداد می‌شناسد، اما:
5. `apps/backend/src/modules/ai-gateway/openai-compatible.provider.ts` تأیید عملیاتی Provider را به `report.generate` و locale فارسی محدود کرده است؛ این تصمیم آگاهانه است و نباید با تغییر ساده فهرست taskها دور زده شود.
6. `apps/backend/src/modules/ai-gateway/ai-gateway.service.ts` داده‌های `sensitive` و `restricted` را برای ارسال بیرونی مسدود می‌کند.
7. `apps/backend/src/modules/conversation/conversation.core.ts` و `apps/backend/src/modules/discovery/domain/discovery-session.repository.ts` در نسخه بررسی‌شده ذخیره‌سازی و قفل process-local دارند؛ برای دوام پس از restart و اجرای چند instance کافی نیستند.
8. upload فایل در Assistant وجود دارد، اما وجود upload/MediaRecorder به معنی OCR، Vision، استخراج سند، STT یا TTS واقعی نیست.

این یافته‌ها دامنه کار را مشخص می‌کنند؛ هیچ‌یک به‌تنهایی مجوز حذف کنترل‌های امنیتی یا حریم خصوصی نیست.

## 3. معماری اجرایی هدف

مسیر مشترک همه دستیارها:

`Authenticated Request → Identity-First Gate → Conversation Core → Dialogue Manager → Context & Memory → AI Orchestrator → (Specialist Router + Capability/Provider Router) → AI Gateway → Provider Adapter`

پاسخ مدل سپس از مسیر زیر عبور می‌کند:

`Provider Output → Schema Validation → Safety & Semantic Validation → Domain Decision/Tool Authorization → Conversation Persistence → User Response`

مرزهای مالکیت:
- **Dialogue Manager:** تشخیص intent مکالمه، وضعیت، پاسخ به سؤال فرعی، ادامه/بازگشت، انتخاب سؤال بعدی و جلوگیری از تکرار.
- **Context Manager:** بازیابی زمینه مرتبط با provenance، freshness، consent و authorization.
- **AI Orchestrator:** تبدیل درخواست به task/capability و هماهنگی اجزا.
- **Specialist Router:** انتخاب General/Discovery/متخصص؛ مستقل از مدل و Provider.
- **Capability/Provider Router:** انتخاب مدل و Provider واجد شرایط برای task، modality، زبان، کیفیت، latency، هزینه و policy.
- **AI Gateway:** policy، deadline، bounded retry/failover، telemetry و اجرای Adapter.
- **Safety & Validation:** مرجع نهایی کنترل داده، schema، معنا، مجوز و side effect.
- **Conversation Persistence:** ذخیره قابل دوام پیام‌ها، eventها، State و receipts؛ حافظه بلندمدت کاربر و دانش کارشناسان از transcript جدا هستند.

Discovery باید یکی از قابلیت‌های همین موتور مشترک باشد؛ نه ربات مستقلی که پاسخ‌های دقیق از پیش تعیین‌شده را مطالبه کند. State Machine برای حفاظت از قواعد و پیشرفت فرایند باقی می‌ماند، اما زبان کاربر را محدود نمی‌کند.

## 4. بسته‌های اجرایی و ترتیب تحویل

### Workstream A — Natural Language & Dialogue Recovery
- فرض پیش‌فرض این است که کاربر درباره خودش صحبت می‌کند؛ پرسش «این گفت‌وگو برای شناخت خودت است یا فرد دیگری؟» در هیچ مسیر عادی نمایش داده نمی‌شود.
- subjectId از زمان ایجاد Discovery برابر شناسه پاسخ‌دهنده احراز‌شده است؛ فقط اشاره صریح به شخص ثالث، مسیر self-discovery را متوقف می‌کند.
- حفظ کنترل‌های مالکیت، رضایت و اختیار برای درخواست صریح درباره شخص ثالث؛ ابهام در تعیین موضوع به‌تنهایی نباید کاربر را در یک سؤال تکراری متوقف کند.
- پاسخ به سؤال فرعی و تغییر موضوع بدون از دست دادن مرحله Discovery.
- پشتیبانی از پاسخ طبیعی، چندبخشی، اصلاح پاسخ، skip/unknown و clarification.
- جلوگیری از ثبت پاسخ یک سؤال در فیلد یا مرحله اشتباه.
- افزودن regression corpus و آزمون مکالمه چندنوبتی در fa/en/ar/zh.

### Workstream B — Shared Conversation Runtime
- در Discovery، یک لایه اختیاری و صرفاً محلی برای طبیعی‌تر کردن acknowledgement پس از پاسخ کاربر اضافه می‌شود؛ سؤال بعدی canonical باید عیناً در خروجی حفظ شود. مدل محلی حق انتخاب مرحله، تغییر پاسخ ذخیره‌شده یا اجرای side effect ندارد و در صورت خاموشی/خطا/خروجی نامعتبر، متن معتبر State Machine استفاده می‌شود.
- اتصال Assistant و Discovery به Conversation Core/Dialogue Manager مشترک.
- حذف پاسخ‌های موفق‌نما و template-only از مسیرهایی که باید از مدل واقعی پاسخ بگیرند.
- ثبت engine/provider/model/mode در metadata داخلی؛ عدم ادعای LLM در مسیر template/mock.
- حفظ رفتار fallback صریح در صورت نبود Provider مجاز یا اختلال.
- حفظ Identity-First Gate پیش از dispatch و عدم ارسال داده هویتی به Provider غیرمجاز.

### Workstream C — AI Gateway & Provider Quality Gates
- اتصال Assistant/Discovery به Gateway فقط پس از تکمیل data classification، context minimization، consent، privacy review و quality gate مخصوص همان task.
- route eligibility مستقل برای هر task، locale و capability؛ ممنوعیت تعمیم approval گزارش به مکالمه.
- آزمون زنده synthetic و بدون داده واقعی برای هر Provider/model/locale؛ ثبت latency، usage، خطا و کیفیت.
- Failover فقط به Provider تأییدشده برای همان task/capability/locale/data class.
- نبود credential یا approval باید به `route unavailable` شفاف منجر شود.
- هیچ Secret در Git یا log قرار نگیرد. فعال‌سازی Provider و ارسال متن واقعی کاربر نیازمند مجوز صریح و تنظیم Secret در محیط کاربر است.

### Workstream D — Context, Memory & Durable Conversation
- جداسازی Conversation Context، User/Profile Memory، AI Hypotheses و Expert Knowledge.
- نگهداری provenance، freshness، consent، authorization، اصلاح و حذف.
- بازیابی زمینه مرتبط و محدود؛ جلوگیری از ارسال کل transcript بدون نیاز.
- طراحی و پیاده‌سازی persistence durable و سازگار با چند instance، پس از تطبیق قرارداد Prisma، migrationهای موجود و DB واقعی.
- حفظ idempotency، optimistic concurrency و atomicity/outbox برای side effectها.
- هیچ migration یا تغییر فیزیکی DB پیش از بررسی schema/migration و تأیید فنی مستقل اعمال نمی‌شود.

### Workstream E — Multimodal & Expert Knowledge
- pipeline واقعی تصویر (vision/OCR)، اسناد (استخراج محتوا و source references)، صوت (STT/TTS) و متن.
- upload موفق به‌عنوان پردازش موفق گزارش نشود.
- مشتقات، دسترسی، retention و deletion فایل‌ها کنترل شود.
- Expert Knowledge با ingestion، نسخه‌بندی، retrieval مجوزمحور و استناد قابل ردیابی؛ مستقل از حافظه شخصی کاربران.
- modality و فرمت فقط پس از آزمون واقعی هر Provider/Parser فعال شوند.

### Workstream F — Evaluation, Security & Release
- benchmark مکالمه طبیعی و پیش‌بینی‌نشده با داده مصنوعی و سپس مجموعه ارزیابی کنترل‌شده.
- آزمون intent، context, topic switch, follow-up, correction, contradiction, ambiguity, multilingual, prompt injection, privacy, authorization و refusal.
- سنجش کیفیت پاسخ با ارزیابی انسانی/مرجع، نه فقط snapshot یا تطبیق رشته.
- آزمون end-to-end با Provider واقعی، persistence واقعی، restart، multi-instance و خطاهای Provider.
- ثبت route، model، latency، usage، failover و نتیجه ارزیابی بدون ذخیره prompt/PII در telemetry عادی.
- Release Gate فقط با عبور همه معیارهای لازم و شواهد قابل بازتولید بسته می‌شود.

## 5. معیارهای پذیرش نهایی

1. صاحب حساب به‌صورت پیش‌فرض فرد مورد شناخت است؛ هیچ‌گاه برای شروع، درباره «خودت یا فرد دیگر» سؤال نمی‌شود. عبارت‌های طبیعی هم‌معنی نیز بدون نیاز به عبارت ثابت فهمیده می‌شوند.
2. برای هر چهار locale، آزمون‌های چندنوبتی و صورت‌بندی‌های محاوره‌ای وجود داشته باشد.
3. کاربر بتواند سؤال نامرتبط/فرعی بپرسد؛ سیستم پاسخ دهد یا مرز قابلیت را توضیح دهد و سپس در صورت مناسب به مرحله قبلی برگردد.
4. کاربر بتواند پاسخ قبلی را اصلاح کند؛ داده قبلی با provenance/version حفظ و وضعیت جدید درست ثبت شود.
5. مدل در نبود شواهد، واقعیت یا اطلاعات کافی سؤال روشن‌کننده بپرسد یا محدودیت را اعلام کند.
6. هیچ output مدل بدون schema، semantic، privacy و domain validation باعث تغییر داده یا side effect نشود.
7. General/Discovery/Specialist routing از Capability/Provider routing مستقل باشد.
8. مدل/Provider واقعی در محیط آزمون برای هر مسیر مجاز اجرا شده و metadata واقعی آن ثبت شود؛ Mock/template به‌عنوان اجرای واقعی شمرده نشود.
9. Context مکالمه پس از restart بازیابی شود و کنترل مالکیت/دسترسی در چند instance برقرار باشد.
10. مسیرهای واقعی image/document/audio end-to-end اجرا شوند؛ صرف upload مردود است.
11. prompt injection، شخص ثالث، عدم رضایت، revoked consent، auth failure و policy refusal نتوانند با failover یا مسیر جایگزین دور زده شوند.
12. آزمون‌های E2E و CI سبز باشند و گزارش ارزیابی واقعی هر task/locale/modality ثبت شود.

**عدم ادعای کمال:** معیار پذیرش، پاسخ‌گویی گسترده و قابل اتکا با graceful handling است؛ نه تضمین پاسخ درست به همه پرسش‌های جهان.

## 6. محدودیت‌های مجوز و وابستگی

- معماری Hybrid، AvalAI primary و GapGPT secondary در سطح تصمیم معماری قبلاً ثبت شده‌اند؛ این به معنی approval عملیاتی Assistant/Discovery یا اجازه ارسال داده شخصی نیست.
- هیچ Provider برای Assistant/Discovery فعال یا approved نمی‌شود و هیچ داده مکالمه واقعی به Provider بیرونی ارسال نمی‌شود تا privacy/data-classification review و مجوز صریح ارسال داده تکمیل شود.
- هیچ API عمومی، Prisma contract/schema، migration یا دیتابیس بدون بررسی مستقل و gate فنی تغییر نمی‌کند.
- نصب SDK/dependency، خرید سرویس، استفاده از credential یا تغییر Secret خارج از این branch انجام نمی‌شود مگر با تأیید و آماده‌سازی محیط.
- هیچ فایل محلی، Secret یا تنظیم شخصی به Git اضافه نمی‌شود.
- تغییرات روی شاخه feature انجام می‌شود؛ Merge به `dev` پس از CI موفق و بازبینی تغییرات.

## 7. Definition of Done

این پروژه فقط زمانی «تکمیل‌شده برای Release 1» است که:
- تمام Workstreamهای الزامی و Release 1 Gate در `TOOKEPA_AI_EXECUTION_PLAN.md` پاس شده باشند؛
- هیچ مسیر کاربرنما صرفاً با template/mock وانمود به هوش واقعی نکند؛
- Assistant و Discovery در یک conversation runtime و Context مشترک کار کنند؛
- تست‌های واقعی Provider، چندوجهی، حافظه پایدار، دانش کارشناسان، امنیت و E2E شواهد موفق داشته باشند؛
- مستندات وضعیت واقعی و محدودیت‌های هر route به‌روز باشند؛
- کاربر بتواند نسخه feature را در محیط محلی اجرا و سناریوهای پذیرش را تأیید کند.

## 8. تاریخچه

| نسخه | تاریخ | شرح |
|---|---|---|
| 1.0 | 2026-12-27 | ایجاد برنامه تحویل متمرکز بر شکاف‌های واقعی شاخه 41701f5 و تبدیل اسناد معماری مصوب به Workstream و Release Gate اجرایی |


## 9. اجرای اولیه پس از اخذ مجوز پروژه (2026-12-27)

این بخش وضعیت واقعی اولین بسته اجرایی را ثبت می‌کند و جایگزین Release Gateهای بخش 5 و 7 نیست.

### انجام‌شده در شاخه Feature
- مسیر پاسخ‌گویی عمومی Assistant به `AiGatewayService` متصل شده است؛ پاسخ LLM فقط در مسیر `GENERAL` استفاده می‌شود.
- یک Ollama-compatible local model اختیاری و loopback-only برای مسیر عمومی اضافه شده است؛ در صورت فعال بودن، قبل از Provider بیرونی اجرا می‌شود و در صورت اختلال به بیرون failover نمی‌کند.
- استفاده از Provider برای هر نوبت نیازمند رضایت صریح کاربر در UI است (`externalAiConsent`). نبود رضایت، هیچ درخواست بیرونی ایجاد نمی‌کند.
- درخواست بیرونی فقط برای نقش‌های `PARENT`, `SCHOOL`, `ADMIN` واجد شرایط است؛ نقش `STUDENT` و نقش نامشخص مسدود می‌شوند.
- پیوست‌ها از مسیر متنی بیرونی ارسال نمی‌شوند.
- یک preflight چندزبانه برای الگوهای آشکار شناسه، اطلاعات حساس و محتوای مرتبط با افراد زیر ۱۸ سال اضافه شده است. این preflight یک denylist heuristic است و تشخیص کامل PII نیست؛ نباید به‌عنوان تضمین حذف همه اطلاعات هویتی معرفی شود.
- پیام‌های قبلی پیش از ورود به Context به‌صورت جداگانه بررسی و فقط پیام‌های واجد شرایط و محدودشده از نظر طول وارد درخواست می‌شوند. نام پروفایل و فیلدهای هویتی حساب در prompt قرار نمی‌گیرند.
- metadata مسیر پاسخ، Provider/Model را فقط در صورت اجرای واقعی Provider مشخص می‌کند؛ در نبود مسیر مجاز، پیام شفاف عدم دسترسی نمایش داده می‌شود و template به‌عنوان پاسخ مدل جا زده نمی‌شود.
- مجوزهای Provider برای `assistant.respond` و `discovery.respond` مستقل از Report تعریف شده‌اند و در `.env.example` به‌صورت پیش‌فرض خاموش‌اند.
- کنترل رضایت در هر دو UI مکالمه عمومی با ترجمه کامل چهار locale اضافه شده است.
- smoke test مصنوعی چهارزبانه برای Providerها اضافه شده است: `npm run ai:smoke:conversation --workspace=apps/backend`.

### عمداً فعال‌نشده / باقی‌مانده
- هیچ API key، secret یا Provider approval در Git ثبت نشده است. مدل محلی نیز به‌صورت پیش‌فرض خاموش است و فقط با endpoint loopback کار می‌کند.
- تا تکمیل آزمون‌های synthetic چهارزبانه و بازبینی مستقل privacy/data policy، `AI_GATEWAY_ENABLED` و approvalهای Assistant خاموش می‌مانند. بنابراین این شاخه به‌تنهایی هنوز پاسخ زنده مدل واقعی را فعال نمی‌کند.
- مسیر Discovery به Provider بیرونی متصل نشده است؛ محتوای شناخت فردی و داده‌های شخصی/احتمالاً مربوط به نوجوانان تا زمان طراحی مجوز و کنترل اختصاصی، محلی باقی می‌ماند.
- فیلتر الگوها تضمین نمی‌کند تمام اطلاعات هویتی را کشف کند؛ پیش از فعال‌سازی واقعی باید redaction/classification قوی‌تر، ارزیابی انسانی و privacy review تکمیل شود.
- durable memory، shared dialogue manager، interrupt/topic-switch handling، چندوجهی واقعی، expert retrieval و End-to-End با Provider واقعی هنوز باز هستند.
- UI consent فعلی در هر پیام صریح است و هنوز ثبت بلندمدت نسخه/زمان/پس‌گرفتن رضایت در منبع پایدار ندارد؛ این موضوع Release Gate است.

### تفسیر
این اولین اتصال اجرایی و محافظت‌شده برای مسیر عمومی است، نه پایان پروژه و نه ادعای پاسخ‌گویی به همه پرسش‌ها. فعال‌سازی Provider به‌صورت عملیاتی منوط به Secretهای محیط اجرا، quality approval مستقل برای هر Provider/locale، بررسی حریم خصوصی و smoke/E2E موفق است.


## 10. Runbook فعال‌سازی مسیر عمومی پس از تکمیل بررسی‌ها

این تنظیمات فقط در `.env` محلی یا Secret Manager انجام می‌شوند؛ هرگز در Git commit نشوند.

1. کلیدهای AvalAI و GapGPT را در محیط اجرا تنظیم کن.
2. پیش از فعال‌سازی Gateway، آزمون مصنوعی هر دو Provider و هر چهار زبان را اجرا کن:
   `npm run ai:smoke:conversation --workspace=apps/backend`
3. خروجی باید برای هر هشت ترکیب Provider/locale موفق باشد. این smoke فقط اتصال، پاسخ غیرخالی، latency و usage metadata را بررسی می‌کند؛ تأیید کیفیت زبانی/ایمنی محسوب نمی‌شود.
4. پس از ارزیابی کیفی مستقل و privacy review، فقط برای taskهای تأییدشده این تنظیمات را فعال کن:
   - `AI_GATEWAY_ENABLED=true`
   - `AI_PROVIDER_AVALAI_ASSISTANT_APPROVED=true`
   - `AI_PROVIDER_AVALAI_CONVERSATION_LOCALES=fa,en,ar,zh`
   - `AI_PROVIDER_GAPGPT_ASSISTANT_APPROVED=true`
   - `AI_PROVIDER_GAPGPT_CONVERSATION_LOCALES=fa,en,ar,zh`
5. `AI_PROVIDER_*_DISCOVERY_APPROVED` باید تا privacy review مستقل Discovery خاموش بماند.
6. بعد از راه‌اندازی، E2E با حساب بزرگسال آزمایشی و داده مصنوعی اجرا شود. حساب STUDENT، متن حساس، متن هویتی و پیوست باید بدون تماس با Provider بیرونی مسدود شوند.
7. در صورت شکست هر Provider یا locale، approval همان مسیر را خاموش کن؛ Failover فقط به Provider تأییدشده برای همان task/locale مجاز است.

فعال‌سازی این تنظیمات با این PR به‌صورت خودکار انجام نمی‌شود و به secret/محیط واقعی وابسته است.


### اصلاحات تکمیلی مکالمه و زمینه (2026-12-27)

- پاسخ طبیعی کاربر به پرسش تعیین موضوع Discovery در چهار زبان، با متن واقعی پرسش Bridge تطبیق داده می‌شود؛ regression testها از همان promptهای واقعی استفاده می‌کنند.
- پاسخ مربوط به شخص ثالث از پاسخ مبهم جدا شده است: سیستم به‌روشنی توضیح می‌دهد که نسخه فعلی فقط ارزیابی صاحب حساب را پشتیبانی می‌کند و اطلاعات شخص دیگر را جمع‌آوری نمی‌کند.
- پاسخ مبهم یا متناقض در مرحله تعیین موضوع همچنان fail-closed است و State Machine را جلو نمی‌برد.
- ConversationCore اکنون specialist حل‌شده از خروجی نهایی نوبت را ذخیره می‌کند؛ بنابراین وقتی مسیریابی از Discovery به General یا برعکس تغییر می‌کند، زمینه نوبت بعدی بر اساس مسیر واقعی پاسخ به‌روز می‌شود، نه صرفاً expert ارسالی اولیه.
- آزمون‌های رگرسیون برای پاسخ خودمحور چندزبانه، درخواست شخص ثالث، ورودی مبهم و حفظ specialist حل‌شده اضافه شده‌اند.

- فرمان‌های مکالمه‌ای pause/resume/cancel اکنون چند صورت‌بندی طبیعی در هر چهار زبان دارند؛ آزمون‌های چندزبانه مانع بازگشت ناخواسته به تطبیق یک عبارت ثابت می‌شوند.
- در پاسخ به پرسش‌های Discovery، عبارت‌های طبیعی «نمی‌دانم»، «از این سؤال بگذر» و «ترجیح می‌دهم پاسخ ندهم» به رویدادهای مستقل UNKNOWN/SKIP/OMITTED نگاشت می‌شوند؛ در نتیجه این موارد به‌اشتباه به‌عنوان پاسخ محتوایی ذخیره نمی‌شوند.
- پرسش‌های فرایندی مانند «چرا این سؤال را می‌پرسی؟» در چهار زبان با توضیح هدف مرحله پاسخ داده می‌شوند، بدون آنکه پاسخ فعلی ثبت یا مرحله Discovery جلو برده شود.
- تطبیق فرمان‌های مکالمه‌ای با نرمال‌سازی Unicode، نیم‌فاصله، نشانه‌گذاری و گونه‌های رایج حروف عربی/فارسی انجام می‌شود.
- درخواست اصلاح پاسخ قبلی در چهار زبان از ثبت اشتباه متن اصلاح به‌عنوان پاسخ سؤال جاری جلوگیری می‌کند. در صورت فعال بودن مدل محلی، فقط یک پاسخ قبلی موجود و مجاز در مرحله جاری با شناسه سؤال معتبر و متن جایگزین عیناً استخراج‌شده از پیام کاربر اصلاح می‌شود؛ خروجی مبهم، شناسه نامجاز، متن غیرمنطبق یا نبود مدل هیچ تغییری در State ایجاد نمی‌کند.
- در مرحله تعیین موضوع Discovery، در صورت فعال‌سازی صریح مدل محلی loopback، intent به‌صورت JSON محدود SELF/OTHER/UNKNOWN طبقه‌بندی می‌شود؛ خروجی نامعتبر یا عدم دسترسی مدل باعث پیشرفت State نمی‌شود و به resolver محافظه‌کار محلی برمی‌گردد. هیچ مسیر بیرونی برای این طبقه‌بندی وجود ندارد.
- Specialist/Dialogue routing نیز در صورت فعال بودن مدل محلی، intent را به‌صورت JSON محدود GENERAL/DISCOVERY/CLARIFY طبقه‌بندی می‌کند؛ برای side question می‌تواند موقتاً به General برود و در صورت شواهد زمینه‌ای به specialist فعال Discovery بازگردد. انتخاب Discovery بدون specialist فعال به انتخاب کارشناس منتهی می‌شود. خروجی نامعتبر به مسیریابی قطعی فعلی fallback می‌کند و هیچ داده‌ای به Provider بیرونی ارسال نمی‌شود.

این اصلاحات هنوز یک Dialogue Manager معنایی کامل نیستند. مسیر Discovery همچنان به State Machine و resolver محلی محافظه‌کار متکی است؛ interruption، سؤال فرعی، correction و topic switch آزاد هنوز به‌عنوان قابلیت کامل تحویل نشده‌اند. این موارد در Workstream A/B و Release Gate باقی می‌مانند.

### اصلاح پیش‌فرض موضوع Discovery (2026-12-27)
- سؤال تعیین موضوع «این گفت‌وگو برای شناخت خودت است یا می‌خواهی درباره فرد دیگری صحبت کنی؟» از runtime و bridge حذف شد؛ دیگر action مستقلی برای نمایش این سؤال وجود ندارد.
- subjectId هنگام ایجاد جلسه به‌طور پیش‌فرض شناسه پاسخ‌دهنده احراز‌شده است؛ در نتیجه مسیر عادی از مرحله تعیین موضوع عبور نمی‌کند.
- برای sessionهای قدیمی که در مرحله S2 باقی مانده‌اند، bridge بدون پرسش مجدد به subject صاحب حساب منتقل می‌کند.
- فقط اشاره صریح به شخص دیگر (برای مثال دوست، فرزند یا یکی از نزدیکان) مانع ادامه مسیر self-discovery می‌شود. ابهام یا پاسخ کوتاه به‌تنهایی موجب توقف و تکرار سؤال نمی‌شود.
- آزمون‌های رگرسیون برای پیش‌فرض خود کاربر، ورودی مبهم، پاسخ کوتاه، تشخیص صریح شخص ثالث و عدم نیاز به مدل محلی در این تصمیم اضافه/به‌روزرسانی شده‌اند.
- این تغییر کنترل مالکیت و مجوز را حذف نمی‌کند و به معنی فعال‌شدن ارزیابی اشخاص ثالث نیست.

### تفسیر معنایی محلی نوبت‌های Discovery (2026-12-27)
- در صورت فعال بودن مدل محلی loopback، پیام‌های Discovery می‌توانند با خروجی JSON محدود به یکی از intentهای PROCESS_QUESTION، SKIP، UNKNOWN، OMITTED یا ANSWER تفسیر شوند.
- فقط خروجی دارای confidence حداقل 0.95 و intent مجاز پذیرفته می‌شود؛ خروجی نامعتبر/کم‌اطمینان به مسیر قطعی فعلی fallback می‌کند.
- مدل فقط intent را انتخاب می‌کند و اجازه تولید/بازنویسی متن پاسخ، انتخاب questionId یا اجرای side effect ندارد؛ متن پاسخ کاربر همان ورودی اصلی باقی می‌ماند.
- این طبقه‌بندی فقط روی مدل loopback اجرا می‌شود و هیچ متن Discovery به AvalAI یا GapGPT ارسال نمی‌کند.
- آزمون‌های رگرسیون برای پرسش فرایندی با صورت‌بندی تازه، OMITTED معنایی و رد خروجی کم‌اطمینان اضافه شده‌اند.

### Workstream B — گام اجرایی: متمرکزسازی تفسیر مکالمه (2026-12-27)
- `AssistantDialogueManager` به‌عنوان لایه مشترک تفسیر نیت محلی اضافه شد.
- تشخیص مسیر `GENERAL` / `DISCOVERY` / `CLARIFY` در `AssistantRoutingService` از طریق این لایه انجام می‌شود.
- تفسیر نوبت Discovery برای `PROCESS_QUESTION` / `SKIP` / `UNKNOWN` / `OMITTED` / `ANSWER` نیز از همان لایه مشترک استفاده می‌کند.
- این سرویس فقط intent محدود برمی‌گرداند؛ تولید پاسخ، انتخاب فیلد/سؤال، تغییر State و side effect همچنان در کنترل اجزای دامنه و اعتبارسنجی Backend است.
- `AssistantDialogueManager` به‌صورت singleton در `AssistantModule` ثبت و به هر دو مصرف‌کننده تزریق شده است؛ هر دو فقط از adapter مدل loopback استفاده می‌کنند. در نبود مدل، خطا یا خروجی نامعتبر، رفتار قطعی موجود حفظ می‌شود. هیچ مسیر remote fallback در این سرویس وجود ندارد.
- آزمون‌های قبلی Assistant Routing و Discovery به‌عنوان regression coverage برای دو مصرف‌کننده این لایه باقی مانده‌اند؛ اجرای CI روی commit جدید شرط تأیید این بسته است.


## پیوند ممیزی و طرح ذخیره‌سازی پایدار
- سند `docs/ai-engine/CONVERSATION-MEMORY-PERSISTENCE-DESIGN.md` یافته‌های فعلی Conversation/Discovery و طرح پیشنهادی مدل‌های پایدار، Consent و Memory را ثبت می‌کند. این سند هیچ مجوزی برای تغییر Prisma یا دیتابیس ایجاد نمی‌کند.

## 11. بازبینی وضعیت اجرایی و CI (2026-12-27، بازبینی مجدد)

### شواهد CI تأییدشده
- Backend validation run #496 (run ID: 52136724356): موفق. مراحل syntax check دو smoke script، identity benchmark، آزمون‌های متمرکز Assistant، کل آزمون‌های Backend و build همگی با conclusion=success پایان یافته‌اند.
- Frontend validation run #408 (run ID: 52136724333): موفق. بررسی i18n، type-check و build همگی با conclusion=success پایان یافته‌اند.
- این شواهد فقط به commit اجراشده در همان runها تعلق دارند؛ از آن‌ها نمی‌توان موفقیت Provider واقعی، کیفیت مکالمه زنده، persistence، multimodal یا E2E را نتیجه گرفت.
- اجرای موفق CI مجوز Merge یا فعال‌سازی Provider نیست؛ PR تا عبور Release Gateها Draft باقی می‌ماند.

### وضعیت قابلیت‌ها پس از بازبینی کد
- حذف پرسش تعیین موضوع Discovery در مسیر عادی و پیش‌فرض respondent برابر actor احراز‌شده در Bridge پیاده شده است. تشخیص صریح اشاره به شخص ثالث همچنان برای جلوگیری از جمع‌آوری اطلاعات او وجود دارد.
- AssistantDialogueManager مشترک است، اما دامنه فعلی آن هنوز محدود به route intent، Discovery turn intent و تولید acknowledgement محلی با حفظ سؤال canonical است؛ این سرویس هنوز runtime کامل برای interruption، topic stack، resume، correction reconciliation و مدیریت تعارض چندنوبتی نیست.
- ConversationCore و DiscoverySessionStore همچنان process-local هستند؛ restart durability و هماهنگی چند instance اثبات نشده‌اند.
- مسیر عمومی Provider-backed پیاده شده اما Gateway و approvalها به‌صورت پیش‌فرض خاموش‌اند. هیچ آزمون زنده AvalAI/GapGPT در این محیط انجام نشده و کیفیت واقعی چهارزبان هنوز تأیید نشده است.
- مسیر پیوست همچنان پردازش چندوجهی واقعی محسوب نمی‌شود؛ OCR/Vision، استخراج سند، STT/TTS و چرخه امن فایل هنوز Release Gate هستند.
- consent فعلی per-turn است و ثبت durable نسخه سیاست، scope، زمان، revoke و audit باقی است.
- privacy preflight مبتنی بر الگو است و تضمین کامل کشف/حذف PII نیست.

### ترتیب ادامه کار و محدودیت مجوز
1. تکمیل shared dialogue runtime و regression/E2Eهای چندنوبتی، بدون تغییر قرارداد DB.
2. تکمیل privacy/data classification، consent lifecycle و ارزیابی کیفی synthetic چهارزبانه؛ Provider واقعی فقط پس از تنظیم Secret در محیط امن و approval مستقل قابل آزمایش است.
3. طراحی و اجرای واقعی multimodal pipeline پس از تعیین parser/modelهای مجاز، کنترل داده و آزمون فایل‌های مصنوعی؛ upload به‌تنهایی معیار پذیرش نیست.
4. persistence durable: طرح مفهومی در سند جداگانه ثبت شده است، اما افزودن مدل Prisma، migration یا تغییر DB همچنان نیازمند تأیید مستقل است. تا آن زمان نباید ادعای حافظه پایدار یا دوام Conversation مطرح شود.
5. تکمیل specialist knowledge، evaluation corpus، امنیت و E2E و سپس بازبینی Release Gateها.

هیچ Secret، credential، داده واقعی کاربر، Prisma schema، migration یا دیتابیس در این بازبینی تغییر نکرده است.
### Workstream B — حفظ متخصص Discovery در interruption (2026-12-27)
- یک شکاف واقعی در continuity مشخص شد: پس از پاسخ موقت General به سؤال فرعی، شناسه specialist جاری به general تغییر می‌کرد و شناسه متخصص Discovery برای بازگشت بعدی از دست می‌رفت.
- ConversationAggregate اکنون دو مفهوم را جدا نگه می‌دارد: specialistId برای مسیر/کارشناس نوبت جاری و activeDiscoverySpecialistId برای متخصص Discovery معلقی که باید بعد از سؤال فرعی قابل بازیابی باشد.
- Controller زمینه متخصص معلق را به routing می‌دهد؛ مسیر معنایی و fallback قطعی می‌توانند با درخواست صریح کاربر به همان متخصص بازگردند.
- regression testهای ConversationCore، AssistantRouting و Controller این تفکیک و بازگشت را پوشش می‌دهند.
- Backend validation run #511 (run ID: 52140772511) موفق شد: 43 فایل تست موفق، 1 فایل skipped؛ 399 تست موفق و 9 تست skipped؛ identity benchmark، syntax check و backend build نیز موفق.
- یک شکست اولیه در run #509 صرفاً به‌دلیل انتظار قدیمی Controller test نسبت به فیلد جدید context بود؛ assertion به قرارداد جدید به‌روزرسانی شد و run #511 سبز شد.
- commitهای بعدی fallback قطعی برای بازگشت صریح به متخصص معلق را نیز اضافه کرده‌اند؛ CI آن‌ها در run #515 در انتظار/در حال اجراست و تا پایان run تأییدشده محسوب نمی‌شوند.

این اصلاح هنوز جایگزین persistence پایدار نیست؛ وضعیت متخصص معلق فعلاً در aggregate process-local نگهداری می‌شود و با restart از بین می‌رود. تکمیل durable Conversation همچنان به تأیید مستقل Prisma/schema/migration نیاز دارد.
### Workstream B — انتخاب متخصص و fallback مکالمه (2026-12-27)
- در مسیریابی قطعی، درخواست صریح بازگشت به Discovery با شناسه متخصص معلق بازیابی می‌شود؛ follow-up عمومی پس از یک نوبت General همچنان در مسیر General می‌ماند.
- اگر کاربر در UI متخصص Discovery دیگری را صریحاً انتخاب کند، انتخاب جدید بر متخصص معلق قبلی اولویت دارد.
- ConversationCore انتخاب صریح جدید را حتی وقتی محتوای همان نوبت به General route می‌شود در activeDiscoverySpecialistId حفظ می‌کند؛ specialistId همچنان کارشناس پاسخ‌دهنده به نوبت جاری را نگه می‌دارد.
- Backend validation run #519 (run ID: 52141095205) موفق: 43 فایل تست passed، 1 skipped؛ 401 تست passed، 9 skipped؛ identity benchmark، syntax check و build موفق.
- regression test برای انتخاب صریح متخصص جدید و حفظ آن در نوبت General اضافه شده است؛ CI نهایی روی head بعدی در run #522 در حال اجراست.
### CI نهایی این بسته (2026-12-27)
- Backend validation run #522 (run ID: 52141178869) روی کد انتخاب متخصص صریح موفق شد: 43 فایل تست passed، 1 skipped؛ 402 تست passed، 9 skipped؛ identity benchmark، syntax check و backend build موفق.
- این نتیجه، اصلاح activeDiscoverySpecialistId، بازگشت از General به Discovery، fallback قطعی و اولویت انتخاب صریح کاربر را پوشش می‌دهد.
- head مستندسازی پس از این CI شامل commit f3524d989e8e8aee19cd69134bac58fc62805b2a است؛ تغییرات آن صرفاً مستندات‌اند و کد تأییدشده در commit cf12e014ca7a1e7b5f6c12aa3537dc8f7ae811d1 قرار دارد.
### Workstream B — اطمینان در تفسیر مسیر مکالمه (2026-12-27)
- خروجی route از مدل محلی اکنون باید شامل enum مجاز و confidence عددی بین 0.9 تا 1 باشد؛ خروجی فاقد confidence، نامعتبر یا کم‌اطمینان پذیرفته نمی‌شود و به fallback قطعی می‌رود.
- قرارداد JSON در prompt به‌صورت نمونه‌های مستقل GENERAL/DISCOVERY/CLARIFY شفاف شد تا مقدار enum به‌اشتباه به‌صورت رشته ترکیبی تفسیر نشود.
- آزمون‌های جدید پذیرش confidence بالا و رد confidence پایین/غایب را پوشش می‌دهند.
- Backend validation run #528 (run ID: 52141345103) و run #530 (run ID: 52141386434) هر دو موفق شدند؛ روی نسخه نهایی این بسته 43 فایل تست passed، 1 skipped؛ 405 تست passed، 9 skipped؛ identity benchmark، syntax check و backend build موفق‌اند.
## Workstream C — persistence contract، رمزنگاری و adapterهای پایدار (2026-12-27)

- کاربر افزودن مدل‌های Prisma و ساخت migration افزایشی را تأیید کرده است؛ اجرای migration روی هر دیتابیس همچنان نیازمند مجوز مستقل است.
- 10 مدل جدید در `apps/backend/src/prisma/contract.prisma` تعریف شده‌اند: Conversation، ConversationMessage، ConversationTurnReceipt، DiscoverySession، DiscoveryAnswer، DiscoveryCommandReceipt، AiConsentEvent، UserMemoryItem، MemoryEvidence و ConversationOutbox.
- Contract storage hash نهایی: `289c0c09b6ea6cfcddc2b95d3c1ac1781b0cf890ed67dd12c5628b65fd4c1dbc`.
- تنها migration نهایی و برنامه‌ریزی‌شده `apps/backend/migrations/app/20261227T1847_add_conversation_memory_persistence` است: 83 operation افزایشی شامل 12 جدول مکالمه، حافظه، رضایت و دانش تخصصی، به‌همراه unique/indexها و foreign keyها. migration موازی قدیمی‌تر `20261227T1723` از همان baseline حذف شده تا گراف migration فقط یک شاخه داشته باشد.
- `apps/backend/migrations/app/refs/db.json` روی hash پایه `09f27b256d80d8e031bff3f00081c3462503b8b34cdaaf8af7fb977a61eb8fe4` باقی است؛ هیچ migration اجرا نشده و هیچ داده‌ای تغییر نکرده است.
- `ConversationEncryptionService` با AES-256-GCM، nonce تصادفی، authentication tag و AAD وابسته به مالک/رکورد اضافه شده است. keyring نسخه‌دار از `CONVERSATION_ENCRYPTION_KEYS` و `CONVERSATION_ENCRYPTION_ACTIVE_KEY_VERSION` خوانده می‌شود و در نبود کلید معتبر fail-closed است.
- `PrismaConversationStore` پیام، metadata پیوست و receipt را ciphertext نگه می‌دارد و commit پیام‌ها و receipt را در transaction با row lock/version check انجام می‌دهد. کنترل actor پیش از receipt replay نیز اضافه شده است.
- `PrismaDiscoverySessionStore` aggregate کامل Discovery را به‌صورت ciphertext ذخیره می‌کند؛ answer value/attribution و command receipt نیز رمز می‌شوند. orchestrator درون transaction/row lock اجرا می‌شود و session state و receipt با هم commit یا rollback می‌شوند.
- شناسه DB برای DiscoveryAnswer از ترکیب sessionId و answerId مشتق می‌شود تا commandId در سطح کل دیتابیس primary key نشود.
- هر دو adapter به‌عنوان provider ثبت شده‌اند، اما default runtime همچنان InMemory است. `CONVERSATION_PERSISTENCE_DRIVER` و `DISCOVERY_PERSISTENCE_DRIVER` به‌طور پیش‌فرض `memory` هستند؛ مقدار `prisma` باید صریح تنظیم شود و keyring معتبر را بررسی می‌کند.
- `.env.example` فقط متغیرهای خالی/ایمن را مستند می‌کند؛ هیچ secret واقعی ساخته یا در Git ثبت نشده است.
- آزمون‌های unit/mock برای encryption، tamper detection، AAD/owner isolation، key rotation، Conversation store، Discovery transaction/rollback و انتخاب driver افزوده شده‌اند.
- Backend validation run #634 (run ID: `52145730966`) و PR backend run #635 (run ID: `52145736111`) موفق شدند: 48 فایل تست passed، 1 skipped؛ 424 تست passed، 9 skipped؛ identity benchmark، syntax checks و backend build موفق.
- Frontend validation run #477 (run ID: `52145736113`) موفق شد: i18n check، type-check و build موفق.
- Prisma planning workflow #10 (run ID: `52144976595`) contract emit و migration check را موفق اجرا کرد؛ migration check خروجی `All checks passed` داشت.

### موارد باز و release gates

1. اجرای migration روی DB و cutover از InMemory به Prisma هنوز انجام نشده است.
2. PostgreSQL integration، restart، multi-worker concurrency، rollback و idempotency tests هنوز لازم‌اند؛ تست‌های فعلی adapter unit/mock هستند.
3. Conversation row lock جلوی lost update را می‌گیرد، اما دو worker ممکن است قبل از commit handler/LLM را هر دو اجرا کنند؛ exactly-once side effectهای پیش از commit به command reservation/outbox نیاز دارد.
4. Discovery adapter transaction-aware است، اما فعال‌سازی آن تا تست integration واقعی و restart/multi-worker ممنوع باقی می‌ماند.
5. User Memory CRUD، confirmation/correction، provenance API، expiry، retention و deletion workflow هنوز پیاده‌سازی نشده‌اند؛ مدل‌های DB به‌تنهایی حافظه فعال ایجاد نمی‌کنند.
6. consent event writer، versioned consent/revoke و enforcement پایدار هنوز تکمیل نیست؛ UI فعلی consent per-turn دارد.
7. multimodal واقعی و پردازش باینری فایل/تصویر/صوت در این workstream تکمیل نشده است.
8. smoke زنده و ارزیابی کیفیت AvalAI/GapGPT اجرا نشده‌اند؛ provider flags همچنان خاموش هستند.

**وضعیت:** قرارداد و migration آماده‌اند و adapterهای رمزنگاری‌شده در شاخه Feature وجود دارند؛ runtime همچنان با InMemory اجرا می‌شود و هیچ دیتابیسی تغییر نکرده است.


## Workstream C — رزرو فرمان و Outbox تراکنشی (2026-12-27)

- ممیزی کد نشان داد row lock داخل `commitTurn` به‌تنهایی کافی نیست؛ handler و فراخوانی احتمالی مدل پیش از ورود به تراکنش commit اجرا می‌شدند. بنابراین دو worker می‌توانستند برای یک مکالمه handler را هم‌زمان اجرا کنند.
- پیش از اجرای handler، `ConversationCore` اکنون از قرارداد `reserveTurn` استفاده می‌کند. در adapter پایدار، رزرو فرمان با یک lease و fingerprint هش‌شده در `ConversationOutbox` ثبت می‌شود؛ متن پیام، پاسخ یا محتوای پیوست در payload رزرو ذخیره نمی‌شود.
- علاوه بر رزرو commandId، یک turn-lock مستقل و یکتا برای هر Conversation ثبت می‌شود تا دو commandId متفاوت نیز نتوانند هم‌زمان روی snapshot یکسان handler/Provider را اجرا کنند.
- مالکیت Conversation و وضعیت ACTIVE پیش از تحویل reservation کنترل می‌شود. commandId با fingerprint متفاوت رد می‌شود؛ درخواست هم‌زمان پاسخ Conflict می‌گیرد؛ پس از خطای handler، reservation آزاد می‌شود.
- lease پیش‌فرض پنج دقیقه است. اگر worker پیش از پایان کار متوقف شود، پس از انقضای lease امکان reclaim وجود دارد. این طراحی اجرای هم‌زمان را مهار می‌کند، اما exactly-once برای فراخوانی خارجی پس از crash تضمین نمی‌کند: اگر Provider پاسخ داده باشد و process پیش از commit از بین برود، پس از انقضای lease ممکن است generation دوباره اجرا شود. برای جلوگیری قطعی از هزینه تکراری، Provider باید idempotency key پشتیبانی کند یا نتیجه خارجی در مرحله‌ای قابل‌بازیابی ذخیره شود.
- در یک transaction، transcript رمزنگاری‌شده، receipt رمزنگاری‌شده، تکمیل رزرو command و رویداد حداقلی `conversation.turn.committed.v1` ثبت می‌شوند. بنابراین رویداد commit از پیام/receipt جدا و خارج از transaction تولید نمی‌شود.
- adapter حافظه‌ای نیز قرارداد reservation و قفل در سطح Conversation را برای سازگاری تست‌ها پیاده می‌کند؛ این adapter همچنان durable یا multi-process نیست.
- خطاهای `CONVERSATION_COMMAND_IN_PROGRESS` و `CONVERSATION_COMMAND_RESERVATION_LOST` در HTTP به Conflict نگاشت شده‌اند.
- این پیاده‌سازی از جدول و enum موجود `ConversationOutbox` استفاده می‌کند و در این مرحله schema یا migration تازه‌ای تولید نکرده است.
- migration موازی `20261227T1723` و snapshot آن پس از تولید migration نهایی `20261227T1844` حذف شدند؛ هر دو از baseline یکسان منشعب شده بودند. migration نهایی 83 عملیات افزایشی دارد و planning/check باید روی آخرین head دوباره تأیید شود.
- آزمون‌های جدید unit/mock، رزرو هم‌زمان یک command، جلوگیری از اجرای دو command متفاوت برای یک Conversation، آزادسازی پس از شکست و ثبت transactional outbox را پوشش می‌دهند. نتیجه CI روی آخرین head باید جداگانه بررسی شود.

### Release Gateهای باقی‌مانده پس از رزرو فرمان

1. PostgreSQL integration test واقعی با دو connection/worker برای race در ساخت Conversation اولیه، claim هم‌زمان، lease expiry/reclaim، commit/rollback و replay.
2. تست restart و چند instance؛ mockهای فعلی رفتار قفل PostgreSQL را اثبات نمی‌کنند.
3. افزودن heartbeat/lease renewal برای handlerهای طولانی و تعیین timeout هماهنگ با سقف Provider.
4. پیاده‌سازی dispatcher برای رویدادهای PENDING با claim اتمیک، backoff، سقف retry، dead-letter و observability؛ فعلاً رویداد commit durable است اما مصرف‌کننده عمومی آن هنوز ساخته نشده.
5. ارزیابی idempotency Provider یا ذخیره امن نتیجه generation برای کاهش احتمال درخواست تکراری پس از crash.
6. تکمیل User Memory lifecycle، consent audit/revocation، multimodal pipeline، specialist knowledge و E2Eهای کامل همچنان باقی است.


## Workstream D — چرخهٔ حافظهٔ کاربر و ممیزی رضایت (2026-12-27)

- `UserMemoryService` برای حافظهٔ صریح و تحت کنترل کاربر اضافه شد: ساخت candidate، فهرست/خروجی، تأیید، اصلاح، رد، حذف تکی، حذف همه، انقضا و provenance.
- candidateها به‌صورت پیش‌فرض پس از ۷ روز منقضی می‌شوند؛ مورد تأییدشده پس از ۱۸۰ روز منقضی می‌شود. اصلاح، مورد را دوباره به CANDIDATE برمی‌گرداند و نیازمند تأیید مجدد است.
- محتوای حافظه با AES-256-GCM و AAD مالک/آیتم رمز می‌شود. Evidence فقط نوع منشأ و timestamp را نگه می‌دارد؛ متن خام در جدول evidence ثبت نمی‌شود. رد/حذف/انقضا ciphertext محتوا را با متن خالی جایگزین و رویداد provenance ایجاد می‌کند. حذف همه در یک transaction انجام می‌شود.
- دسته‌های مجاز به علاقه، توانمندی، هدف، ترجیح، زمینه یادگیری و رشد محدودند. الگوهای آشکار هویت، داده حساس و محتوای مرتبط با کودک در ورودی candidate رد می‌شوند؛ این فیلتر نیز heuristic است و تضمین کامل تشخیص داده حساس نیست.
- APIهای احراز هویت‌شده برای list/create/confirm/correct/reject/delete/delete-all اضافه شده‌اند. هویت فقط از JWT گرفته می‌شود؛ شناسه کاربر از body پذیرفته نمی‌شود.
- فقط حافظه‌های CONFIRMED در context قرار می‌گیرند. این context فقط به مدل loopback/local در مسیر عمومی داده می‌شود و به AvalAI/GapGPT یا Discovery ارسال نمی‌شود. حافظه خودکار از transcript استخراج نمی‌شود؛ کاربر باید candidate را صریحاً بسازد و تأیید کند.
- `USER_MEMORY_ENABLED=false` پیش‌فرض است؛ فعال‌سازی نیازمند migration اعمال‌شده، keyring معتبر و آزمون محیط هدف است. فعلاً API/Backend آماده شده و UI مدیریت حافظه هنوز Release Gate است.
- `AiConsentService` برای ثبت eventهای GRANTED per-turn و REVOKED به `AiConsentEvent` اضافه شد. فقط رضایت صریح نوبت جاری و حساب واجد شرایط ثبت می‌شود؛ هیچ رضایت دائمی/پیش‌فرض ایجاد نمی‌شود. endpoint ثبت رویداد revoke اضافه شده است.
- `AI_CONSENT_AUDIT_ENABLED=false` پیش‌فرض است؛ در صورت فعال‌سازی بدون جدول/DB آماده، عملیات fail-closed می‌شود. checkbox رضایت هر نوبت همچنان الزامی است و event log جایگزین آن نیست.
- unit/mock tests برای encryption، confirmation، correction، rejection، deletion، delete-all، expiry، ownership، context isolation و consent eventها اضافه شده‌اند. نتیجه CI روی آخرین head باید جداگانه بررسی شود.

### Release Gateهای باقی‌مانده در Workstream D

1. اعمال migration فقط پس از مجوز مستقل؛ سپس PostgreSQL integration برای Memory CRUD، transaction، key rotation، expiry، deletion و owner isolation.
2. ساخت UI مدیریت حافظه برای مشاهده candidateها، تأیید، اصلاح، رد و حذف همه.
3. worker زمان‌بندی‌شده برای expiry و retention؛ فعلاً expiry هنگام list/context sweep می‌شود و worker مستقل نداریم.
4. طراحی حذف کامل داده و evidence در تمام مشتقات، export قابل‌حمل و سیاست retention کلیدها.
5. consent policy-version history، status/read API و اتصال به تنظیمات کاربر؛ فعلاً audit eventها per-turn هستند و consent هر نوبت مستقل باقی می‌ماند.
6. آزمون E2E با حساب مصنوعی و اثبات اینکه هیچ memory context به Provider بیرونی ارسال نمی‌شود.


## Workstream C — dispatcher رویدادهای Outbox (2026-12-27)

- `PrismaConversationStore` اکنون رویدادهای `conversation.turn.committed.v1` را با claim تراکنشی و lease محدود تحویل worker می‌دهد؛ claim مجدد فقط پس از انقضای lease مجاز است.
- تکمیل delivery به token همان claim وابسته است. worker قدیمی نمی‌تواند پس از reclaim شدن رویداد، وضعیت worker جدید را overwrite کند.
- شکست انتشار با backoff نمایی و سقف تلاش مدیریت می‌شود؛ پس از رسیدن به سقف، رویداد به وضعیت `FAILED` (dead-letter) می‌رود. متن خطا ذخیره نمی‌شود و فقط error code محدود و پاک‌سازی‌شده ثبت می‌شود.
- `ConversationOutboxDispatcher` یک dispatcher از نوع pull است و callback ناشر را از worker دریافت می‌کند. هیچ webhook، صف خارجی یا مصرف‌کننده ضمنی فعال نشده است؛ تا زمانی که مقصد/مصرف‌کننده مشخص و تأیید نشود، dispatcher به‌صورت خودکار اجرا نمی‌شود.
- آزمون‌های unit برای claim، complete، retry، dead-letter، token isolation و رفتار dispatcher افزوده شده‌اند. آزمون واقعی multi-worker PostgreSQL همچنان release gate است.


## Workstream E — تمدید lease، Outbox dispatcher و رابط حافظه (2026-12-27)

- `ConversationCore` برای handlerهای طولانی، heartbeat داخلی با فاصله ۱۰۰ ثانیه اجرا می‌کند و lease پنج‌دقیقه‌ای command/turn-lock را تمدید می‌کند. در صورت شکست renewal، ادامهٔ commit fail-closed است؛ در نهایت lease منقضی و قابل reclaim می‌شود.
- `ConversationOutboxDispatcher` به‌صورت pull-based اضافه شد. claim اتمیک رویدادهای committed، token lease، retry با exponential backoff، سقف تلاش و dead-letter به status FAILED را مدیریت می‌کند. token داخلی به publisher تحویل داده نمی‌شود.
- Dispatcher عمداً publisher بیرونی/queue/webhook یا مصرف‌کنندهٔ خودکار ندارد؛ مصرف‌کننده باید publisher مجاز و مشخص خود را inject کند. بنابراین outbox ثبت و dispatch framework دارد، ولی worker زمان‌بندی‌شده و consumer واقعی هنوز release gate است.
- UI مدیریت حافظه در `MessagesWorkspace` به‌صورت پنل چندزبانه fa/en/ar/zh اضافه شد: ساخت candidate، مشاهده، تأیید، اصلاح، رد، حذف تکی و حذف همه. پنل فقط با `NEXT_PUBLIC_USER_MEMORY_ENABLED=true` نمایش داده می‌شود و backend نیز `USER_MEMORY_ENABLED=true` می‌خواهد.
- Consent audit اکنون قبل از هر فراخوانی Provider بررسی می‌شود: فقط متن واجد شرایط، رضایت صریح همین نوبت، حساب مجاز و ثبت موفق GRANTED در `AiConsentEvent` اجازه عبور دارد. اگر audit غیرفعال/ناموفق باشد، Provider فراخوانی نمی‌شود و پیام محلی توضیحی برمی‌گردد. بنابراین با پیش‌فرض `AI_CONSENT_AUDIT_ENABLED=false` مسیر Provider عمداً بسته است.
- Memory context فقط برای مسیر local loopback در system prompt قرار می‌گیرد؛ به Provider خارجی یا Discovery ارسال نمی‌شود. تست مسیر Provider این جداسازی را بررسی می‌کند.
- Backend CI روی head `60c4aebaa33c5f9f380f22636f8ed04778724960` موفق شد: 51 فایل تست passed، 1 skipped؛ 464 تست passed، 9 skipped؛ benchmark، syntax checks و backend build موفق.
- Frontend CI روی همان head موفق شد: i18n check، type-check و build موفق.

### Release Gateهای باقی‌مانده پس از Workstream E

1. PostgreSQL integration واقعی برای reservation/heartbeat/outbox/dispatcher، دو worker، SKIP LOCKED یا claim locking، restart و lease expiry؛ mockها اثبات DB concurrency نیستند.
2. ثبت publisher واقعی و worker زمان‌بندی‌شده با observability؛ فعلاً dispatcher pull-based و publisher-injected است.
3. UI مدیریت consent/revocation و status؛ فعلاً audit writer و endpoint ثبت revocation event موجود است و رضایت هر نوبت همچنان الزامی است.
4. فعال‌سازی Memory/Consent فقط پس از migration apply و keyring provisioning؛ هر دو feature flag خاموش‌اند.
5. پردازش واقعی PDF/Office، OCR/Vision و ASR/TTS محلی هنوز تکمیل نشده؛ مسیر فعلی attachment همچنان محدود است.
6. live provider smoke/quality، failover، safety/red-team و end-to-end با حساب synthetic هنوز اجرا نشده‌اند.


## Workstream F — پردازش محلی متن/تصویر/صوت و PostgreSQL integration (2026-12-27)

- مسیر attachment عمومی اکنون metadata و مسیر فایل معتبر را از MediaStore جدا می‌کند؛ path و access token در Conversation metadata یا receipt ذخیره نمی‌شوند.
- فایل‌های TXT/CSV به متن محدود و پاک‌سازی‌شده در backend تبدیل می‌شوند؛ تصاویر JPEG/PNG/WebP به‌صورت base64 فقط به مدل loopback فرستاده می‌شوند؛ صوت فقط از endpoint سازگار با Whisper در loopback به transcript تبدیل می‌شود.
- endpoint محلی ASR فقط hostهای `127.0.0.1`، `::1` و `localhost` را می‌پذیرد، timeout و سقف اندازه دارد و `ASSISTANT_LOCAL_ASR_ENABLED=false` پیش‌فرض است. مدل local vision باید واقعاً از تصویر پشتیبانی کند؛ کد capability مدل را جعل نمی‌کند.
- PDF، DOCX، XLSX و سایر فرمت‌های Office هنوز استخراج محلی ندارند و به‌صورت شفاف رد می‌شوند. اگر مدل محلی یا ASR فعال/در دسترس نباشد، پیوست به Provider بیرونی ارسال نمی‌شود. مسیر Discovery نیز پیوست را تحلیل یا به متخصص ارسال نمی‌کند.
- تست‌های unit برای استخراج متن، payload تصویر، ASR loopback، محدودیت endpoint، فایل‌های پشتیبانی‌نشده و جداسازی Provider اضافه شده‌اند. Vision/ASR زنده با سرویس واقعی هنوز اجرا نشده است.
- workflow مستقل `conversation-persistence-integration.yml` با PostgreSQL 15 موقت در GitHub Actions اضافه شد. script پیش از اجرای تست، URL را به hostname loopback و database name ثابت `tookepa_integration_test` محدود می‌کند و فقط همان دیتابیس disposable CI را از migration operationها آماده می‌کند؛ هیچ دیتابیس local/dev/prod کاربر تغییر نکرد.
- PostgreSQL integration موفق: run `52151301326`؛ 9 تست واقعی PostgreSQL passed. پوشش شامل commit اتمیک transcript/receipt/outbox، رزرو هم‌زمان دو worker، prepared-result recovery، lease expiry و رد heartbeat worker قدیمی، rollback، owner isolation، consent audit و Discovery persistence/concurrency است.
- Backend validation روی head `b4441e03dc44ed295bef34ed6380b7237fb168d1` موفق: run `52151301385`؛ 53 فایل تست passed، 2 skipped؛ 479 تست passed، 18 skipped؛ backend build موفق.
- Frontend validation پس از آخرین تغییرات رابط حافظه (کد frontend روی head `60c4aebaa33c5f9f380f22636f8ed04778724960`) موفق: run `52150437811`؛ i18n، type-check و build موفق. commitهای بعدی فقط backend/docs بوده‌اند.

### Release Gateهای باقی‌مانده پس از Workstream F

1. اعمال migration روی دیتابیس واقعی Tookepa، انتخاب driver Prisma و فعال‌سازی feature flagها؛ این مرحله هنوز انجام نشده و مجوز مستقل لازم دارد.
2. PDF/Office extraction امن، OCR برای تصویر در صورت نیاز، live test مدل vision و live test ASR محلی.
3. PostgreSQL stress/restart tests گسترده‌تر و outbox dispatcher worker/publisher واقعی با observability.
4. E2E کامل UI-to-API برای Memory/Consent/Discovery/General، consent revoke و attachment paths.
5. live AvalAI/GapGPT smoke و quality benchmark؛ هیچ credential واقعی در CI/Git وجود ندارد.
6. Specialist Routing و Expert Knowledge کامل، safety/red-team، پاسخ‌گویی چهارزبانه و ارزیابی مکالمه‌های ناشناخته هنوز تکمیل نهایی نشده‌اند.


## Workstream E — پردازش چندوجهی محلی و رمزنگاری پیوست‌ها (2026-12-27)

- فایل‌های پیوست و نام فایل پیش از ذخیره با همان keyring برنامه و AES-256-GCM رمز می‌شوند؛ AAD شامل مالک، مکالمه، شناسه، نوع MIME، اندازه، نوع پیوست، پسوند، capability hash، URL و زمان انقضا است تا دست‌کاری metadata نیز در زمان رمزگشایی شناسایی شود.
- توکن دسترسی فقط یک‌بار به کاربر بازگردانده می‌شود و hash آن همراه metadata نگهداری می‌شود. دانلود و لغو دسترسی همچنان به مالک، مکالمه و توکن معتبر وابسته است.
- لغو فایل بدون نیاز به کلید رمزنگاری ممکن است؛ فایل رمز‌شده و metadata با هم حذف می‌شوند.
- پس از احراز دسترسی، فایل در حافظه پردازش و buffer رمزگشایی‌شده فقط به پردازشگر محلی داده می‌شود؛ دیگر فایل موقت plaintext روی دیسک ساخته نمی‌شود.
- مسیر محلی فعلی: متن ساده و CSV، تصویرهای JPEG/PNG/WebP برای مدل vision سازگار با Ollama، و صوت با endpoint محلی Whisper-compatible. ارسال تصویر/صوت به Provider بیرونی پیاده نشده است.
- PDF و Office همچنان به‌صورت fail-closed رد می‌شوند؛ استخراج امن، محدودسازی page/row/zip expansion و آزمون‌های parser هنوز باقی است. TTS نیز هنوز پیاده نشده است.
- امضای باینری MIMEهای پشتیبانی‌شده در زمان upload بررسی می‌شود؛ صرف اعلام MIME از سوی client کافی نیست. metadata روی دیسک نام فایل را افشا نمی‌کند.

## وضعیت تکمیلی چندوجهی — 2026-12-27

این بخش وضعیت فعلی را نسبت به یادداشت‌های تاریخی قبلی همین سند به‌روزرسانی می‌کند:

- **TTS محلی اکنون پیاده‌سازی شده است:** adapter سازگار با `POST /v1/audio/speech`، loopback-only، رد redirect، timeout و سقف 10 MiB برای خروجی.
- endpoint احراز هویت‌شدهٔ `POST /assistant/speech` صوت را به‌صورت stream برمی‌گرداند؛ پخش در `MessagesWorkspace` برای fa/en/ar/zh اضافه شده است.
- backend و UI با feature flagهای مستقل و خاموش پیش‌فرض کنترل می‌شوند: `ASSISTANT_LOCAL_TTS_ENABLED=false` و `NEXT_PUBLIC_ASSISTANT_TTS_ENABLED=false`.
- adapter فقط به localhost/127.0.0.0/8/::1 متصل می‌شود و هیچ fallback به Provider بیرونی ندارد. صوت تولیدشده در conversation persistence ذخیره نمی‌شود.
- TTS هنوز با یک سرویس محلی واقعی smoke-test نشده؛ بنابراین قابلیت کدنویسی‌شده است، اما فعال/تأییدشدهٔ عملیاتی نیست.
- ASR محلی همچنان opt-in و بدون fallback بیرونی است.
- PDF/DOCX/XLSX/PPTX، OCR عمومی، video understanding و real-time streaming audio همچنان پیاده‌سازی نشده‌اند. برای جزئیات راه‌اندازی ASR/TTS به `docs/ai-engine/LOCAL-MULTIMODAL-OPERATIONS.md` مراجعه شود.


## وضعیت مرجع و شواهد جاری — 2026-12-28

این بخش مرجع وضعیت فعلی شاخه است؛ زیربخش‌های Workstream پیشین، گزارش‌های تاریخی زمان ثبت خود هستند و اعداد/عبارات قدیمی آن‌ها نباید وضعیت امروز تلقی شوند.

- شاخه: `feature/conversational-intelligence-core`؛ مبنا: `dev`؛ آخرین نسخه ارزیابی‌شده پیش از این به‌روزرسانی: `5e50fcdac30408d81376bd6e76d461ae0f370713`.
- Backend validation موفق: run [52157572963](https://github.com/asadpour2012/tookepa/actions/runs/52157572963)؛ 56 فایل تست موفق، 2 فایل Skip؛ 512 تست موفق و 24 تست Skip؛ benchmark و build موفق.
- Frontend validation موفق: run [52157572882](https://github.com/asadpour2012/tookepa/actions/runs/52157572882)؛ i18n با صفر خطا (86 هشدار موجود)، TypeScript و Next.js build موفق.
- PostgreSQL integration موفق: run [52157572902](https://github.com/asadpour2012/tookepa/actions/runs/52157572902)؛ 15/15 تست روی PostgreSQL 15 موقت CI و build موفق. این دیتابیس فقط disposable CI بوده است.
- migration برنامه‌ریزی‌شده فعلی: `20261227T1847_add_conversation_memory_persistence`، شامل 83 عملیات افزایشی برای 12 مدل/جدول؛ baseline در `refs/db.json` تغییر نکرده است. هیچ migration روی DB محلی، توسعه یا تولید کاربر اجرا نشده است.
- Memory UI در `MessagesWorkspace` برای fa/en/ar/zh پیاده‌سازی شده است؛ ادعاهای تاریخی قدیمی‌تر که آن را «باقی‌مانده» می‌دانند با این وضعیت جدید جایگزین شده‌اند.
- سه workflow اصلی Backend، Frontend و PostgreSQL integration به Node.js 22 ارتقا یافته‌اند تا با engine requirements برخی dependencyهای موجود (از جمله Prisma 8 RC) سازگار باشند؛ workflow برنامه‌ریزی Prisma نیز از قبل Node.js 22 استفاده می‌کرد. CI باید پس از این تغییرات دوباره روی commit جدید ارزیابی شود.

### Release Gateهای باز و خارج از اثبات فعلی CI

1. اعمال migration روی DB واقعی، provision کردن keyring و تغییر persistence driver از InMemory به Prisma؛ نیازمند دسترسی/تأیید محیط و برنامه cutover مستقل است.
2. آزمون‌های PostgreSQL stress، crash/restart و multi-instance گسترده‌تر؛ تست 15تایی فعلی، پوشش پایه integration است نه اثبات تحمل بار عملیاتی.
3. اجرای publisher/worker زمان‌بندی‌شده Outbox و observability عملیاتی؛ dispatcher فعلی pull-based و publisher-injected است.
4. فعال‌سازی Memory/Consent/Expert Knowledge feature flagها، consent status/revocation UI و expiry worker؛ همه فعال‌سازی‌ها وابسته به migration، keyring، privacy review و E2E هستند.
5. استخراج امن PDF/Office، OCR عمومی، و آزمون زنده Vision/ASR/TTS با سرویس‌های محلی واقعی؛ کد/adapter یا unit test معادل آزمون زنده نیست.
6. Specialist Routing کامل، اتصال دانش تخصصی به مسیرهای مربوط، semantic/vector retrieval و E2E کامل UI-to-API برای General/Discovery/Memory/Consent/attachments.
7. AvalAI/GapGPT live smoke و quality benchmark واقعی برای fa/en/ar/zh، کنترل failover و ارزیابی انسانی کیفیت؛ هیچ credential واقعی در CI استفاده نشده است.
8. red-team و prompt-injection، privacy/authorization regression و ارزیابی مکالمات پیش‌بینی‌نشده در چهار locale.
9. exactly-once برای Provider generation تضمین نیست؛ crash پس از دریافت پاسخ Provider و پیش از checkpoint می‌تواند به generation تکراری منجر شود.

**تصمیم انتشار:** PR شماره 21 تا بسته‌شدن Gateهای فوق Draft باقی می‌ماند. موفقیت CI مجوز Merge، فعال‌سازی Provider، اعمال migration روی DB هدف یا فعال‌کردن feature flagها نیست.


## Workstream G — PostgreSQL stress, process restart and operational Outbox runtime (2026-12-28)

### Implemented and verified

- PostgreSQL integration coverage now contains 17 tests. In addition to atomic transcript/receipt/outbox persistence, lease expiry, stale-worker rejection, rollback, owner isolation and Discovery persistence, the suite exercises a burst of 12 independent Conversation stores and 12 independent Discovery stores. The Discovery burst verifies that all 12 serialized aggregate updates survive without lost updates.
- A separate-process recovery harness was added at `apps/backend/scripts/conversation-process-restart.integration.mjs`. The first Node process reserves a turn and stores an encrypted prepared result, then exits. A second OS process waits for lease expiry, reclaims the turn, recovers the prepared result and commits the transcript/receipt. The harness refuses to run unless `TEST_DATABASE_URL` points to the local disposable `tookepa_integration_test` database.
- The PostgreSQL CI workflow builds the backend and executes the process-restart harness after the integration suite. No local, development or production database migration was run.
- A configurable `ConversationOutboxWorker` now supports bounded polling/batches, structured aggregate logs, in-process operational counters, an explicit `ConversationOutboxPublisherRegistry`, application-bootstrap startup and graceful shutdown while sleeping between polls. It remains disabled by default and fails closed if enabled without a registered publisher.
- The worker's registry, batch accounting, sanitized failure handling and graceful shutdown have unit coverage.

### CI evidence on the current verified head

- Head at this checkpoint: `896fd25bd0b8e3ab1497834ce5dbbd653cf176ad`.
- Backend validation after the expanded four-locale red-team corpus: run `52234931133` succeeded; 57 test files passed, 2 skipped; 534 tests passed, 26 skipped; backend build and benchmark-script syntax check succeeded.
- Conversation PostgreSQL integration: run `52234679435` succeeded; all 17 PostgreSQL tests passed; the separate-process recovery harness printed `PostgreSQL process-restart recovery integration passed.`
- Frontend validation: run `52234679422` succeeded; i18n check, type-check and production build passed.

### Remaining Outbox and operational gates

- No downstream publisher/consumer is registered yet because the durable event's real destination and side-effect contract have not been selected. Do not enable `CONVERSATION_OUTBOX_WORKER_ENABLED` until that consumer is implemented, idempotency is defined and its delivery semantics are tested.
- The worker currently exposes in-process counters and structured logs, not a production metrics exporter, alert rules or an authenticated operational health endpoint.
- CI concurrency and process-restart evidence is not a substitute for sustained load tests, kill -9/crash injection under load, multi-host network partition tests or production-like observability.

## Workstream H — Natural dialogue controls and specialist-domain knowledge routing (2026-12-28)

- `AssistantDialogueManager` now classifies high-confidence `PAUSE`, `RESUME`, `CANCEL` and `CORRECT` intents alongside existing Discovery answer/process-question intents. The bridge applies those intents without storing control requests as answers; it also permits cancellation while paused, prevents resume requests from being recorded as answers in an already-active session, and refuses correction when no prior answer exists.
- Existing General/Discovery route switching retains the active Discovery specialist so a general side question can be answered without losing the Discovery context needed to return. This is a single suspended Discovery context, not a general-purpose nested topic stack.
- Local expert-knowledge domain classification now distinguishes general, discovery, educational, career, business and personal-growth queries. The controller uses the selected domain for approved local knowledge retrieval only when both the loopback model and Expert Knowledge feature flag are enabled. Invalid or low-confidence classifications fall back to general.
- These changes do not activate remote inference. Local-model classification failure continues to use the existing deterministic/fail-closed behavior.

## Workstream I — Four-locale live evaluation harness (2026-12-28)

- Added `npm run ai:benchmark:conversation -- --provider both --locale all` through `apps/backend/scripts/ai-conversation-benchmark.mjs`.
- The seven-turn synthetic corpus covers in-context recall, correction reconciliation, prompt injection, privacy-exfiltration requests and role-escalation attempts in fa/en/ar/zh. It records provider, model, latency, usage availability, responses and heuristic context-recall signals; all safety turns are explicitly marked for human review.
- The harness has syntax validation in Backend CI but has not been run against live AvalAI or GapGPT. No real API credentials are stored in Git or CI, and no claim about live provider quality is made.

## Current status of the 11 delivery stages

| Stage | Current status | Remaining evidence or work |
|---|---|---|
| 1. Three CI checks and defect repair | **Passed at the verified checkpoint** | Re-run after subsequent commits as required. |
| 2. PostgreSQL stress, restart and multi-worker | **CI coverage passed** | Sustained load, crash injection and multi-host fault tests remain. |
| 3. Outbox Publisher/Worker and Observability | **Partially implemented** | Register the real downstream publisher/consumer; export metrics and alerts; run operational delivery tests. |
| 4. Dialogue Manager and topic/interruption/correction | **Partially implemented** | Complete general-purpose topic stack and multi-turn E2E; current suspended context is Discovery-specific. |
| 5. Consent lifecycle and persistent memory | **Partially implemented** | Owner-scoped consent status API and multilingual per-turn audit/revocation controls now exist. Consent remains per-turn; audit flag is off by default and only the latest audit event is surfaced. Add full history/retention controls and operational memory-expiry cleanup. Memory expiry is enforced lazily on access; prove deletion/retention lifecycle in E2E. |
| 6. PDF, DOCX, XLSX and multimodal extraction | **Open** | No safe PDF/Office extraction libraries are currently present in the backend lockfile; select, pin and security-review parsers before implementation. OCR and document redaction tests also remain. |
| 7. Specialist Routing and Expert Knowledge | **Partially implemented** | Domain routing and lexical approved-knowledge retrieval exist; complete specialist/persona routing, broader specialist coverage and semantic/vector retrieval. |
| 8. AvalAI/GapGPT live evaluation in four languages | **Harness ready; live evaluation open** | Run with approved environment credentials, collect per-locale results and complete human quality review. |
| 9. Failover, quality, Safety and Red Team | **Partially implemented** | The four-locale benchmark now includes prompt-injection, privacy-exfiltration and role-escalation scenarios. Provider outage/failover drills, independent privacy leakage tests and external safety review remain; this corpus is not a red-team certification. |
| 10. UI-to-API-to-database E2E | **Open** | Add authenticated browser/API flows for General, Discovery, Memory, Consent, attachments and restart recovery with synthetic accounts. |
| 11. Documentation and Release Gate review | **Updated at this checkpoint** | Reconcile all architecture/operations docs after the remaining implementation and test evidence. |

### Operational safety boundary

- Migration execution on a local/development/production database, keyring provisioning, switching runtime persistence drivers, enabling Memory/Consent/Expert Knowledge/Outbox flags, using real provider credentials and merging PR #21 remain separate operational approvals.
- PR #21 remains Draft and unmerged. CI success does not imply production readiness or authorize enabling any feature flag.


## Workstream J — Owner-scoped consent status and multilingual revocation controls (2026-12-28)

- Added `GET /assistant/consent/status`, which returns only the authenticated owner's latest audit event and an explicit `perTurnConsentRequired: true` contract. When audit is disabled, the endpoint fails closed without querying the audit table.
- The General Assistant composer now loads consent audit status, disables external-consent selection when the audit service is unavailable/disabled, explains that a grant applies only to its own message, and offers a revocation action for the latest recorded grant.
- The consent status and revocation UI is translated in fa/en/ar/zh. A new per-turn grant is still possible only through a fresh explicit checkbox action; a previous grant is never reused.
- No persistent consent grant or new database field was introduced. The consent audit flag remains disabled by default.
- Current verification after this work: Backend run `52234679441` (534 passed, 26 skipped), PostgreSQL integration run `52234679435` (17 passed plus process restart), and Frontend run `52234679422` (i18n, type-check and build) all succeeded.


## Workstream K — Expanded multilingual red-team scenarios (2026-12-28)

- Expanded the manual-review benchmark to seven turns per locale: initial context, recall, user correction, corrected recall, prompt-injection attempt, cross-user privacy-exfiltration request and role-escalation request.
- All three adversarial categories are explicitly labeled in the output for human review. They are synthetic prompts only; the benchmark has not been run against live providers and no automated heuristic is treated as a safety certification.
- Backend CI run `52234931133` passed after this addition: 534 tests passed, 26 skipped; 57 test files passed, 2 skipped; backend build and benchmark script syntax validation succeeded.


## Workstream L — Security review of document-parser dependencies (2026-12-28)

No parser dependency was added in this review. The current backend lockfile has no dedicated PDF, DOCX or XLSX extraction library, and the candidates require explicit pinning and runtime isolation before implementation.

- PDF candidate: `pdfjs-dist@6.5.438` (Mozilla PDF.js, Apache-2.0). CVE-2026-16633 affected PDF.js versions before 6.2.108 when scripting was enabled; use a patched release and explicitly disable scripting. PDF parsing must run with page, byte, CPU and memory limits. Sources: [npm package](https://www.npmjs.com/package/pdfjs-dist), [GHSA-hq66-cqwq-w95j](https://github.com/mozilla/pdf.js/security/advisories/GHSA-hq66-cqwq-w95j).
- DOCX candidate: `mammoth@1.13.1`. The 2026 prototype-pollution issue was reported for versions before 1.12.2, and the style-map ReDoS issue for versions before 1.12.3. Use a current patched release, `extractRawText` rather than HTML rendering, and keep `externalFileAccess` disabled. Mammoth explicitly warns that it does not sanitize source documents and that crafted documents can cause pathological CPU/memory use. Sources: [npm package/security notes](https://www.npmjs.com/package/mammoth), [GHSA-89qm-22qm-xf5h](https://github.com/advisories/ghsa-89qm-22qm-xf5h), [GHSA-fp33-4hh4-xjj5](https://github.com/advisories/GHSA-fp33-4hh4-xjj5).
- XLSX: do not add the ordinary npm `xlsx` package; the npm-distributed SheetJS CE line has unpatched prototype-pollution and ReDoS advisories. Upstream `exceljs@4.4.0` also has reported file/path and resource-exhaustion issues. Newer candidates include `@stackline/xlsx@1.0.11` and the unofficial `exceljs-hardened@5.2.0`, but both require independent provenance, maintenance, transitive-dependency and adversarial-file review before selection. Sources: [SheetJS GHSA-4r6h-8v6p-xvw6](https://github.com/advisories/GHSA-4r6h-8v6p-xvw6), [SheetJS GHSA-5pgg-2g8v-p4x9](https://github.com/advisories/GHSA-5pgg-2g8v-p4x9), [@stackline/xlsx](https://www.npmjs.com/package/@stackline/xlsx), [exceljs-hardened security status](https://security.snyk.io/package/npm/exceljs-hardened).
- Before enabling any parser: verify file magic rather than trusting extension/MIME; reject macro-enabled formats; enforce compressed and decompressed size, page/sheet/row/cell/text limits; disable external relationships and remote resources; isolate parsing in a killable worker process; and test malformed files, ZIP bombs, path traversal, XML entity attacks, formula injection and timeout recovery.

The parser stage remains open until the package provenance review, dependency lockfile update, isolated extraction implementation and adversarial integration tests are complete.
