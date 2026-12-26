# وضعیت نقشه راه و برنامه ممیزی موتور هوش مصنوعی Tookepa

- شناسه: TKP-AI-STATUS-001
- نسخه: 1.0
- تاریخ: 2026-12-26
- وضعیت: مبنای اجرایی پیشنهادی برای پیگیری؛ ممیزی نهایی جاری هنوز باز است
- مرجع معماری: `TOOKEPA_AI_ARCHITECTURE.md`
- مرجع برنامه اجرایی: `TOOKEPA_AI_EXECUTION_PLAN.md`
- ممیزی قبلی: `TOOKEPA_AI_IMPLEMENTATION_AUDIT.md`
- مرجع هفت ماژول محصول: `TOOKEPA_INTELLIGENCE_ENGINE.md`
- مبنای Git این ثبت: `d023752d0ce576b462e0f9cc493651944ed29f74` (dev پس از P748)

> این سند وضعیت فعلی قابل‌اثبات و ترتیب کار را ثبت می‌کند. این سند جایگزین ممیزی کامل کد و Runtime نیست و به‌تنهایی مجوز تغییر کد، API، قرارداد Prisma، Migration، دیتابیس، نصب SDK یا ایجاد زیرساخت نمی‌دهد.

---

## 1. تصمیم اجرایی

نقشه راه هشت‌مرحله‌ای موتور هوش مصنوعی حفظ می‌شود، اما اجرای آن در دو مسیر هماهنگ تفکیک می‌شود:

### مسیر A — هسته هوش مصنوعی Tookepa (اولویت اصلی)

1. تکمیل ممیزی فنی جاری و مبتنی بر HEAD واقعی.
2. تثبیت Conversation Core، Dialogue Manager، Orchestrator، State Machine و مسیرهای GENERAL/DISCOVERY.
3. تکمیل Context و Memory با persistence، provenance، freshness، consent و authorization.
4. تکمیل Specialist Routing و سپس Capability/Task Routing مستقل، AI Gateway، Provider Adapter و failover کنترل‌شده.
5. تکمیل پردازش چندوجهی واقعی و اتصال آن به Conversation/Context مشترک.
6. ایجاد Expert Knowledge و Retrieval/RAG مجوزمحور.
7. پیاده‌سازی تدریجی هفت ماژول هوشمندی محصول.
8. ارزیابی، پایش، امنیت، پایداری و Pilot.

### مسیر B — زیرساخت پیوست‌ها و آمادگی چندوجهی (موازی و وابسته)

- P747/P748 معماری هدف و تصمیم‌های پیش‌فرض را ثبت کرده‌اند.
- P749 طبق توالی ثبت‌شده در P748، Portها و قراردادهای Attachment را با adapterهای تست/محلی تعریف می‌کند.
- P750 ذخیره‌سازی پایدار metadata و object store را فقط پس از طراحی و تأیید جداگانه Prisma/Migration و انتخاب‌های زیرساختی انجام می‌دهد.
- P751 اعتبارسنجی محتوای واقعی، اسکن، quota، lifecycle worker و observability را تکمیل می‌کند.
- P752 rollout کنترل‌شده، inventory فایل‌های قدیمی، backup/restore و rollback را پوشش می‌دهد.

**وابستگی سخت:** Conversation ownership و history پایدار و مشترک باید پیش از فعال‌سازی production multi-instance برای پیوست‌ها آماده باشد. توسعه Portهای P749 با test/local adapters می‌تواند موازی انجام شود؛ اما این کار به معنی آمادگی production یا چندوجهی واقعی نیست.

---

## 2. وضعیت هشت مرحله در مبنای فعلی

وضعیت‌های این جدول «ارزیابی اولیه بر اساس اسناد موجود، سوابق P742–P748 و نمونه‌برداری read-only از فایل‌های جاری» هستند. درصد تکمیل عمداً اعلام نمی‌شود؛ زیرا پوشش کامل فایل‌ها، اجرای runtime و تست‌های جاری در این ثبت انجام نشده است.

| مرحله | وضعیت فعلی | شواهد قابل اتکا | شکاف اصلی / شرط خروج |
|---|---|---|---|
| 1. ممیزی فنی وضعیت موجود | **در حال تکمیل؛ ممیزی نهایی جاری باز است** | ممیزی ایستای قبلی در `TOOKEPA_AI_IMPLEMENTATION_AUDIT.md` بر مبنای commit قدیمی `bfcecbbc655fe9b662de0b7675478f6ae8029205`؛ بررسی نمونه‌ای Controller، MediaStore و اسناد P742–P748 در مبنای `d023752` | بازبینی کامل HEAD جاری، bootstrap و global guards، runtime واقعی، تمام APIها، Providerها، Context، State Machine، persistence، DB/migrations، CI و اجرای تست/build محلی |
| 2. تثبیت هسته مکالمه و اجرای درخواست | **پایه موجود؛ تکمیل نشده** | Conversation Core و مسیرهای Assistant/Discovery؛ P742 انتقال snapshot مکالمه به turn؛ P743 آزمون انتقال تاریخچه محدود؛ P744 هماهنگی تراکنش درون‌فرایندی Conversation/Discovery | persistence مشترک و durable، idempotency و concurrency پایدار، مسیرهای GENERAL/DISCOVERY با history مشترک، تکمیل error/state contracts و آزمون restart/multi-instance |
| 3. تکمیل Context و حافظه | **محدود به context مکالمه؛ حافظه محصولی تکمیل نشده** | P742/P743 انتقال حداکثر ۱۲ پیام اخیر به Routing و حفظ specialist context برای follow-up | Memory پایدار قابل‌بازیابی/اصلاح/حذف، provenance، freshness، subject/respondent، consent، authorization، contradiction handling و جداسازی fact از hypothesis |
| 4. مسیریابی هوشمند و Provider Abstraction | **Specialist/route پایه موجود؛ Capability/Provider Routing عمومی اثبات نشده** | مسیرهای محدود GENERAL/DISCOVERY/CLARIFY و abstraction مربوط به LLM گزارش در ممیزی قبلی | Capability Registry، انتخاب Task/Model/Provider مستقل از Specialist، adapterهای واقعی، route health، taxonomy خطا، benchmark و failover/failback کنترل‌شده |
| 5. پردازش چندوجهی واقعی | **پذیرش و ذخیره پیوست؛ پردازش واقعی اثبات نشده** | P745 و کد فعلی AssistantMediaStore/Controller: upload، metadata، capability، download و revoke برای فایل/تصویر/صوت | Vision/OCR، document parsing، STT/TTS، source references، quarantine/scanning و pipeline مشترک context؛ attachment upload به‌تنهایی Multimodal نیست |
| 6. دانش تخصصی و Retrieval | **در وضعیت فعلی شواهد کافی از پیاده‌سازی عملیاتی وجود ندارد** | معماری هدف و نیازمندی‌ها در اسناد معماری و برنامه اجرایی | ingestion، نسخه‌بندی، ACL، indexing، retrieval/reranking، source attribution و تزریق کنترل‌شده به Context |
| 7. هفت ماژول هوشمندی محصول | **معماری مفهومی تعریف شده؛ پیاده‌سازی کامل عملیاتی اثبات نشده** | `TOOKEPA_INTELLIGENCE_ENGINE.md` مرزها و قراردادهای مفهومی را تعریف می‌کند | پیاده‌سازی مرحله‌ای User Intelligence، Goal Engine، Planning Engine، Task Manager، Progress Intelligence، Adaptive Coach و Conversation Manager با داده/قواعد/تست واقعی |
| 8. ارزیابی، پایش و Pilot | **تست مهندسی اجزای موجود؛ ارزیابی محصول و Pilot باز است** | تست‌های واحد/یکپارچه و CI در بسته‌های اخیر؛ CI موفق P748 | E2E کامل، benchmark کیفیت per task/modality/language، امنیت و privacy، latency، cost، load، reliability، عملیات و Pilot کنترل‌شده |

### تفسیر مهم

- «موجود» به معنی «کامل، پایدار، production-ready یا دارای کیفیت تأییدشده» نیست.
- «در اسناد معماری تعریف شده» به معنی «در Runtime پیاده‌سازی شده» نیست.
- تست‌های P742–P745 فقط همان قراردادها و اجزای مشخص را پوشش می‌دهند؛ آن‌ها اثبات‌کننده تکمیل کل موتور نیستند.
- P746 مربوط به ممیزی i18n فرانت‌اند است و نباید به‌عنوان پیشرفت مستقیم موتور AI شمرده شود.
- P747 و P748 اسناد معماری پیوست‌ها هستند؛ آن‌ها ذخیره‌سازی پایدار، scanning یا multimodal processing را اجرا نکرده‌اند.

---

## 3. شواهد جاری و ریسک‌های تأییدشده در نمونه‌برداری

نمونه‌برداری از فایل‌های زیر در شاخه `dev` با مبنای `d023752` انجام شده است:

- `apps/backend/src/modules/assistant/assistant.controller.ts`
- `apps/backend/src/modules/assistant/assistant-media.store.ts`
- `apps/backend/src/modules/assistant/assistant.controller.spec.ts`
- `docs/assistant-conversation/P744-transaction-coordination.md`
- `docs/assistant-conversation/P747-durable-attachment-architecture.md`
- `docs/assistant-conversation/P748-attachment-architecture-decisions.md`

یافته‌های زیر در کد جاری قابل مشاهده‌اند و باید در طراحی/پیاده‌سازی بعدی رفع و با تست منفی اثبات شوند:

1. **Upload authorization:** مسیر upload وجود `conversationId` را کنترل می‌کند، اما پیش از ذخیره فایل از ConversationCore/repository مجوز actor برای آن conversation را استعلام نمی‌کند.
2. **Account download/revoke authorization:** مسیرهای download و revoke از `OptionalJwtAuthGuard` استفاده می‌کنند و در صورت نبود JWT مقدار ownerId برابر undefined به MediaStore می‌رسد؛ MediaStore در این حالت مقایسه owner را رد نمی‌کند. بنابراین capability و conversation ID می‌توانند بدون JWT برای رکورد account-owned کافی باشند.
3. **Guest identity:** در مسیرهای فعلی، guest actor از `guest:<conversationId>` ساخته می‌شود؛ این معادل یک guest-session credential مستقل و معتبرشده نیست.
4. **Content validation:** MediaStore به MIME اعلام‌شده و allowlist تکیه دارد؛ در این مسیر بررسی signature واقعی محتوا یا malware scanning دیده نمی‌شود.
5. **Persistence:** MediaStore فایل و metadata را روی filesystem همان Backend می‌نویسد؛ Conversation و Discovery نیز طبق P744 process-local هستند. این وضعیت durable یا multi-instance-safe نیست.

P748 برای این موارد تصمیم‌های معماری پیشنهادی و security invariant ثبت کرده است؛ اما ثبت تصمیم، به معنی رفع runtime gap نیست. رفع این موارد باید در بسته‌های اجرایی مجزا و با acceptance test انجام شود.

---

## 4. برنامه ممیزی جامع مرحله 1

ممیزی جاری باید read-only آغاز شود و خروجی آن یک ماتریس شواهد/شکاف با مسیر فایل، symbol، تست مرتبط، سطح اطمینان و پیامد تغییر باشد.

### 4.1 مخزن و مبنای اجرا

- ثبت commit جاری `dev`، وضعیت working tree و اختلاف با `origin/dev`؛
- شناسایی فایل‌های شخصی/تغییرات محلی و عدم overwrite آن‌ها؛
- خواندن دستورالعمل‌های `AGENTS.md` و اسناد مرجع؛
- inventory کامل Backend modules، entrypoints، providers، controllers، guards، interceptors و tests؛
- inventory کامل GitHub Actions workflows و branch protections در صورت دسترسی.

### 4.2 Runtime و جریان درخواست

- دنبال‌کردن درخواست از HTTP controller تا ConversationCore، Dialogue Manager، Orchestrator، State Machine و پاسخ؛
- تعیین دقیق owner هر state و هر side effect؛
- بررسی GENERAL، DISCOVERY، CLARIFY، specialist switching، resume، cancellation و failure paths؛
- بررسی context assembly، ترتیب پیام‌ها، محدودیت history، truncation و مرز context به مدل؛
- تفکیک پاسخ template/mock از درخواست واقعی LLM؛
- ثبت تمام نقاطی که Runtime به Provider، فایل، DB یا process memory وابسته است.

### 4.3 Context و Memory

- inventory store/repository/service و مدل‌های داده موجود؛
- بررسی durability، retrieval، update/revision، correction، deletion و retention؛
- بررسی provenance، freshness، confidence، subject/respondent و source references؛
- بررسی consent، authorization، parent/representative access و data minimization؛
- آزمون تضاد، stale facts، user correction و عدم تبدیل hypothesis به fact.

### 4.4 Routing و Provider

- تفکیک Specialist Routing از Capability/Task Routing در کد واقعی؛
- inventory Providerها، SDKها، endpointها، credential/config و capability واقعی هر کدام؛
- بررسی health، timeout، retry، circuit breaker، quota و capacity؛
- بررسی error taxonomy و ممنوعیت failover برای auth/policy/quota/invalid input؛
- بررسی idempotency، partial streaming و side effects؛
- تطبیق ادعای پشتیبانی modality با درخواست واقعی end-to-end.

### 4.5 Multimodal و Attachment

- دنبال‌کردن upload تا validation، storage، scan، processing، extraction، context و response؛
- inventory parserها و قابلیت‌های واقعی PDF/DOCX/XLSX/TXT، OCR/vision، STT/TTS؛
- بررسی streaming و memory pressure، async jobs، cancellation، retry و deduplication؛
- بررسی authorization در upload/download/chat/revoke و حذف مشتقات؛
- تطبیق P745 با تصمیم‌های P748 و معماری هدف P747.

### 4.6 Knowledge و Retrieval

- inventory منابع دانش، مالک محتوا، نسخه‌بندی و چرخه ingestion؛
- بررسی chunking/indexing/embedding/retrieval/reranking و ACL filtering؛
- بررسی source attribution، freshness، revoked/stale documents و prompt injection؛
- تفکیک Expert Knowledge از personal Memory.

### 4.7 داده، امنیت و عملیات

- بررسی `contract.prisma`، generator، ORM access، migration history و DB واقعی بدون reset یا تغییر؛
- بررسی global guards، route guards، decorators، auth/session identity و ownership؛
- بررسی secrets، logs، PII redaction، consent، retention و deletion؛
- بررسی Redis/queue فقط بر اساس اتصال واقعی Backend، نه صرفاً وجود در Docker؛
- بررسی metrics/tracing، cost metering، backup/restore، restart و multi-instance behavior.

### 4.8 آزمون و کیفیت

- اجرای تست‌های مرتبط، type-check و build در محیط محلی کاربر پس از sync؛
- بررسی پوشش Unit/Integration/E2E و کیفیت assertionها؛
- طراحی تست‌های contract برای Provider، persistence، authorization و modality؛
- تعیین benchmark dataset نماینده و مجاز برای فارسی و سایر زبان‌های هدف؛
- عدم ثبت نتیجه build/test محلی مگر با خروجی واقعی همان اجرا.

### خروجی الزامی ممیزی

1. ماتریس `IMPLEMENTED / PARTIAL / MISSING / NOT VERIFIED` برای هر قابلیت؛
2. مسیر فایل و symbolهای دقیق برای هر یافته؛
3. تست‌های موجود و تست‌های مفقود؛
4. ریسک‌های امنیتی و data/privacy با شدت و شرط بازتولید؛
5. پیامد احتمالی API/Prisma/Migration، بدون اعمال تغییر؛
6. ترتیب اصلاحات با dependency، acceptance criteria و rollback considerations؛
7. فهرست تصمیم‌های نیازمند تأیید محصول/امنیت/زیرساخت.

---

## 5. ترتیب اجرایی پس از ممیزی

### Gate A — ممیزی و تصمیم طراحی

خروجی ممیزی باید بازبینی و شکاف‌ها اولویت‌بندی شوند. هیچ migration یا provider جدیدی پیش از این gate اجرا نمی‌شود.

### Gate B — Conversation Core و اجرای درخواست

- یک Conversation identity و history مشترک برای Assistant و Discovery؛
- persistence و ownership authoritative؛
- state transition، transaction/idempotency و concurrency روشن؛
- GENERAL/DISCOVERY/CLARIFY و specialist switching/resume؛
- error taxonomy و observability پایه؛
- عدم بازنویسی منطق Discovery سالم بدون دلیل شواهدی.

### Gate C — Context و Memory

- جداسازی conversation history از durable user memory؛
- memory candidate در برابر accepted fact؛
- provenance، freshness، confidence، subject/respondent، consent و access؛
- retrieval، correction/revision، deletion و retention propagation؛
- استفاده از حافظه در پاسخ و تصمیم، با آزمون عدم نشت میان کاربران.

### Gate D — Capability Routing و Provider Gateway

- Specialist Router مستقل؛
- task/capability classification؛
- capability registry و route eligibility؛
- Provider adapters و error normalization؛
- benchmark و quality gate برای primary/secondary؛
- timeout/retry/circuit breaker/failover/failback؛
- policy و privacy gate پیش از ارسال داده.

### Gate E — Multimodal واقعی

- text generation/extraction؛
- image vision/OCR؛
- document parsing و source references؛
- audio STT/TTS؛
- quarantine، content signature validation، scanning و lifecycle؛
- اتصال مشتقات پردازش به Context با provenance و permission.

### Gate F — Expert Knowledge و Retrieval

- ingestion و versioning؛
- ACL و source ownership؛
- indexing/retrieval/reranking؛
- citations/source refs و freshness؛
- دفاع در برابر prompt injection و منابع مخرب.

### Gate G — هفت ماژول محصول

ترتیب دقیق داخل این Gate بر اساس وابستگی و شواهد ممیزی تعیین می‌شود؛ اما مرزهای مالکیت حفظ می‌شوند:
1. User Intelligence
2. Goal Engine
3. Planning Engine
4. Task Manager
5. Progress Intelligence
6. Adaptive Coach
7. Conversation Manager

این‌ها الزاماً هفت microservice یا هفت agent مستقل نیستند؛ در نسخه نخست می‌توانند ماژول‌های منطقی Backend TypeScript باشند.

### Gate H — Release Evaluation و Pilot

- Unit/Integration/E2E و security/privacy tests؛
- benchmark کیفیت per task/modality/language؛
- latency، cost، load، availability و resilience؛
- provider outage، failover، quota exhaustion و graceful degradation؛
- monitoring، incident/rollback و backup/restore؛
- Pilot محدود با consent و feedback؛
- Release 1 فقط پس از پاس‌شدن چهار ستون اجباری برنامه اجرایی: Routing، Multimodal، Context/Memory و Expert Knowledge.

---

## 6. اصول کنترل تغییر

- ممیزی اولیه read-only است؛ کد اجرایی در این work item تغییر نمی‌کند.
- هر تغییر Backend، Frontend، API، dependency، Provider یا زیرساخت باید در PR مستقل با scope محدود انجام شود.
- هر تغییر Prisma contract، schema یا migration نیازمند طراحی داده، بررسی DB/migration history و تأیید صریح جداگانه است.
- از حذف یا بازنویسی State Machine/Discovery موجود بدون شواهد و تست جلوگیری شود.
- P749 attachment ports می‌تواند با test/local adapters پیش برود؛ production multi-instance تا تکمیل Conversation durability ممنوع است.
- فایل‌های محلی شخصی، از جمله تنظیمات IDE و build metadata، نباید در عملیات Git overwrite یا پاک شوند.
- ادعای «تکمیل» فقط بر اساس کد، تست و شواهد عملیاتی قابل بازتولید پذیرفته است.

---

## 7. معیار پذیرش این سند

- وضعیت هشت مرحله با تفکیک implementation از architecture/documentation ثبت شده باشد.
- ممیزی قدیمی با snapshot جاری اشتباه گرفته نشود.
- مسیر A و مسیر B و dependency سخت Conversation durability روشن باشد.
- خروجی و چک‌لیست ممیزی جامع قابل اجرا و قابل ردیابی باشد.
- هیچ تغییر runtime/API/Prisma/Migration/DB یا infrastructure در این سند انجام نشده باشد.
- P749–P752 attachment track با تصمیم‌های ثبت‌شده P747/P748 سازگار بماند.

## 8. تاریخچه

| نسخه | تاریخ | شرح |
|---|---|---|
| 1.0 | 2026-12-26 | ثبت وضعیت اولیه هشت مرحله، تفکیک دو مسیر، شواهد P742–P748 و برنامه ممیزی جامع جاری |

## 9. تصمیم Providerهای اولیه

- Provider اصلی منتخب: AvalAI.
- Provider پشتیبان منتخب: GapGPT.
- مدل اولیه برای آزمون هر دو: `gpt-6.1-terra`؛ پشتیبانی و کیفیت آن هنوز باید در هر حساب/route تأیید شود.
- وضعیت فعلی کد در ممیزی: AvalAI/Mock فقط در Report-specific module؛ Adapter مربوط به GapGPT و Gateway عمومی در snapshot ممیزی‌شده مشاهده نشد.
- Failover عملیاتی تا تکمیل Adapterها، contract tests، آزمون زنده synthetic و quality/policy gate تأییدشده محسوب نمی‌شود.

مرجع جزئیات و مراحل اجرا: `docs/ai-engine/AI-DUAL-PROVIDER-DECISION-2026-12-26.md`.

## 10. وضعیت پس از P749 — Gateway دو Provider

در شاخه `feature/P749-ai-gateway-runtime` نخستین AI Gateway عمومی در Backend پیاده‌سازی شده است: قرارداد Task/Capability، دو Adapter متنی AvalAI/GapGPT، route eligibility، error normalization، timeout/deadline، failover محدود، Provider Registry، rate limiter و circuit breaker process-local، token usage و cost estimate اختیاری. Report به‌صورت opt-in به Gateway متصل شده؛ default خاموش و approval Providerها نیز fail-closed است.

این milestone فقط مسیر `report.generate` / `text.generate` / فارسی را در صورت approval مستقل مجاز می‌کند. Assistant و Discovery هنوز به LLM/Gateway متصل نیستند. multimodal، RAG، حافظه پایدار، health probe زنده، distributed resilience و benchmark کیفیت Provider همچنان جزو کارهای بعدی‌اند. اجرای CI و آزمون محلی پس از sync باید پیش از اعلام تکمیل P749 بررسی شود.

مرجع جزئیات: `docs/ai-engine/P749-AI-GATEWAY-IMPLEMENTATION.md`.
