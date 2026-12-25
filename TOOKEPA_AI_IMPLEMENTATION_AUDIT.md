# ممیزی فنی پیاده‌سازی هوش مصنوعی Tookepa
## Tookepa AI Implementation Audit

- شناسه: TKP-AI-AUD-001
- نسخه: 1.0
- تاریخ ممیزی: 2026-12-25
- مخزن: `asadpour2012/tookepa`
- شاخه: `dev`
- snapshot مبنا: `bfcecbbc655fe9b662de0b7675478f6ae8029205`
- نوع بررسی: Static code/repository review، فقط خواندنی
- وضعیت: گزارش شواهد و شکاف؛ نیازمند تکمیل با اجرای محلی و آزمون‌های runtime

---

## 1. هدف و نحوه خواندن این سند

این سند واقعیت‌های قابل مشاهده در snapshot مخزن، قابلیت‌های قابل استفاده، موارد نیازمند اصلاح/تکمیل، اجزای ساخته‌نشده یا اثبات‌نشده، فایل‌های درگیر، پیامدهای احتمالی API و داده، و روش آزمون را ثبت می‌کند.

سه طبقه باید از هم جدا بمانند:

1. **مشاهده‌شده:** در فایل یا ساختار مشخص snapshot شواهد مستقیم وجود دارد.
2. **نیازمند اصلاح/تکمیل:** بخشی از قابلیت وجود دارد، اما برای الزام معماری/Release 1 کافی یا یکپارچه نیست.
3. **هنوز اثبات‌نشده/نیازمند ساخت:** در محدوده فایل‌های بررسی‌شده شواهد کافی پیدا نشد. این عبارت ادعای نبود مطلق در تمام مخزن یا محیط اجرا نیست.

این سند مرجع ممیزی فنی است؛ معماری هدف در `TOOKEPA_AI_ARCHITECTURE.md` و برنامه و معیارهای پذیرش در `TOOKEPA_AI_EXECUTION_PLAN.md` باقی می‌مانند.

## 2. دامنه، روش و محدودیت‌ها

### 2.1 دامنه

بررسی شاخه `dev` در snapshot فوق و فایل‌های مرتبط با:
- Assistant API، routing و media storage
- Frontend floating assistant و dashboard integration
- Discovery runtime، orchestration، session/context و persistence
- Report LLM abstraction و AvalAI provider
- Prisma contract/schema/config و migration inventory
- Backend dependencies، app bootstrap، env example و Docker Compose
- GitHub Actions workflow و تست‌های قابل مشاهده در ساختار مخزن

### 2.2 محدودیت‌های صریح

این ممیزی:
- از راه دور و به‌صورت ایستا روی فایل‌های GitHub انجام شد؛ اجرای کد روی ماشین توسعه‌دهنده انجام نشد.
- هیچ build، type-check، unit/integration/e2e test یا load/security test اجرا نکرد.
- به دیتابیس محلی/توسعه متصل نشد؛ وضعیت واقعی migrationهای applied، schema فیزیکی، extensionهای PostgreSQL و داده‌ها را اثبات نمی‌کند.
- همه مسیرهای runtime، global guards، interceptors، middleware، reverse proxy و policyهای استقرار را به‌طور جامع اجرا یا اثبات نکرد.
- اثبات‌کننده رفتار محیط production، اعتبار credentialها، سلامت Providerها، ظرفیت، هزینه یا قراردادهای data processing نیست.

در نتیجه، هر مورد امنیتی یا «یافت نشد» باید پیش از نتیجه قطعی با بررسی runtime و کل مسیرهای مشترک تکمیل شود.

## 3. خلاصه اجرایی

| حوزه | وضعیت مشاهده‌شده | ارزیابی |
|---|---|---|
| Backend foundation | NestJS/TypeScript، PostgreSQL و Prisma در ساختار پروژه | موجود و قابل استفاده |
| Assistant API | endpointهای chat و attachment | موجود؛ پاسخ‌دهی AI واقعی در مسیر بررسی‌شده اثبات نشده |
| Assistant routing | تشخیص واژه‌محور/مسیرهای محدود و controlled-template | نیازمند جایگزینی/تکمیل با Specialist Routing دامنه‌ای و Orchestrator واقعی |
| Discovery domain | State Machine، Dialogue Manager، Orchestrator، Context Manager و policy | منطق دامنه ارزشمند و قابل استفاده مجدد |
| Discovery runtime | `controlled-template` | LLM conversation runtime واقعی در فایل بررسی‌شده اثبات نشده |
| Discovery persistence | repository مبتنی بر Map در حافظه process | نیازمند persistence پایدار برای restart و چندنمونه‌ای |
| Report LLM | abstraction و AvalAI/Mock provider | قابل استفاده در دامنه Report؛ Gateway عمومی نیست |
| Multimodal | upload فایل/تصویر/صوت و ضبط صوت در UI | ingest/UI موجود؛ OCR/vision/document parsing/STT/TTS واقعی اثبات نشده |
| Memory/Knowledge | مدل و سرویس کامل اختصاصی در فایل‌های بررسی‌شده پیدا نشد | نیازمند طراحی و پیاده‌سازی؛ بررسی کامل تمام مخزن لازم است |
| Prisma | Contract و migrationهای پایه، OTP و Wallet | زیرساخت موجود؛ مدل‌های مکالمه/حافظه/دانش در Contract بررسی‌شده مشاهده نشد |
| Redis/Queue | سرویس Redis در Compose | وجود سرویس به معنی اتصال Backend یا Queue عملیاتی نیست |
| CI | workflow فرانت‌اند مشاهده شد | پوشش CI بک‌اند در snapshot بررسی‌شده اثبات نشد |

## 4. قابلیت‌های موجود و قابل استفاده

### 4.1 زیرساخت Backend

- Backend مبتنی بر NestJS و TypeScript است.
- PostgreSQL و لایه Prisma در پروژه وجود دارند.
- ماژول‌بندی Assistant، Discovery و Report از قبل انجام شده است.
- Docker Compose سرویس Redis را تعریف می‌کند؛ اتصال فعال Backend و استفاده از آن به‌عنوان Queue باید جداگانه تأیید شود.

### 4.2 Assistant API و رابط کاربری

فایل‌های اصلی بررسی‌شده:
- `apps/backend/src/modules/assistant/assistant.controller.ts`
- `apps/backend/src/modules/assistant/assistant-routing.service.ts`
- `apps/backend/src/modules/assistant/assistant-media.store.ts`
- `apps/backend/src/modules/assistant/assistant.module.ts`
- `apps/frontend/src/components/shared/FloatingAssistantExperience.tsx`
- `apps/frontend/src/components/shared/FloatingAssistant.tsx`
- `apps/frontend/src/lib/api.ts`
- `apps/frontend/src/app/(dashboard)/layout.tsx`

موارد مشاهده‌شده:
- مسیر ارسال پیام `POST /assistant/chat`.
- مسیر بارگذاری پیوست `POST /assistant/attachments`.
- مسیر دریافت پیوست `GET /assistant/attachments/:id`.
- انتخاب اولیه نقش/کارشناس و مسیرهای محدود routing.
- localeهای fa/en/ar/zh در مسیرهای بررسی‌شده.
- upload فایل با محدودیت حجم و MIME allowlist در storage بررسی‌شده.
- UI انتخاب کارشناس، چت، آپلود فایل و ضبط صوت مبتنی بر MediaRecorder.
- Frontend درخواست‌ها را به API موجود متصل می‌کند.

محدودیت‌ها:
- وجود تأخیر نمایشی UI یا upload موفق، تولید پاسخ با LLM یا پردازش محتوای فایل را ثابت نمی‌کند.
- ضبط صوت و ارسال فایل webm/ogg به‌تنهایی STT، TTS یا مکالمه بلادرنگ نیست.
- باید محل مصرف واقعی هر دو کامپوننت FloatingAssistant و FloatingAssistantExperience بررسی شود تا رابط تکراری یا مسیر بلااستفاده باقی نماند.

### 4.3 Discovery

فایل‌های دامنه بررسی‌شده:
- `apps/backend/src/modules/discovery/discovery.controller.ts`
- `apps/backend/src/modules/discovery/discovery.module.ts`
- `apps/backend/src/modules/discovery/domain/tookepa-ai.runtime.ts`
- `apps/backend/src/modules/discovery/domain/discovery-orchestrator.ts`
- `apps/backend/src/modules/discovery/domain/discovery-conversation.engine.ts`
- `apps/backend/src/modules/discovery/domain/discovery-context-manager.ts`
- `apps/backend/src/modules/discovery/domain/discovery-session.repository.ts`
- `apps/backend/src/modules/discovery/domain/discovery-session.store.ts`
- `apps/backend/src/modules/discovery/domain/discovery-dialogue-manager.ts`
- `apps/backend/src/modules/discovery/domain/discovery-state-machine.ts`
- `apps/backend/src/modules/discovery/domain/discovery-access-policy.ts`
- `apps/backend/src/modules/discovery/domain/discovery-profile-mapper.ts`

موارد قابل استفاده:
- State Machine و جریان مرحله‌ای مکالمه
- Dialogue Manager و Conversation Engine
- Orchestrator و Context Manager
- Access Policy و Profile Mapper
- کنترل‌های دامنه‌ای مانند مالکیت/مجوز نشست، confirmation و idempotency در بخش‌های بررسی‌شده

شکاف‌ها:
- `tookepa-ai.runtime.ts` در snapshot بررسی‌شده `controlled-template` است.
- `discovery-session.repository.ts` از Map در حافظه process استفاده می‌کند؛ برای دوام داده پس از restart یا اجرای چند instance کافی نیست.
- منطق دامنه باید حفظ و به persistence و Conversation Core مشترک متصل شود؛ بازنویسی از صفر توجیه ندارد.

### 4.4 Provider موجود در Report

فایل‌های بررسی‌شده:
- `apps/backend/src/modules/report/llm/llm.provider.ts`
- `apps/backend/src/modules/report/llm/avalai-llm.provider.ts`
- `apps/backend/src/modules/report/llm/mock-llm.provider.ts`
- `apps/backend/src/modules/report/llm/llm.module.ts`
- `apps/backend/src/modules/report/report.service.ts`
- `apps/backend/src/modules/report/report.module.ts`

نتیجه:
- قرارداد LLM و انتخاب Mock/AvalAI برای تولید گزارش وجود دارد.
- این abstraction می‌تواند الگوی اولیه برای قرارداد Provider باشد، اما دامنه‌اش Report است.
- از آن AI Gateway عمومی، capability registry، health management، multimodal adapter یا failover اثبات نمی‌شود.
- اتصال AvalAI بررسی‌شده از fetch استفاده می‌کند؛ انتخاب SDK رسمی برای هر Provider باید بر اساس سازگاری و benchmark انجام شود.

## 5. موارد نیازمند اصلاح یا تکمیل

1. **Assistant routing:** از routing محدود/واژه‌محور به Specialist Routing مستقل و قابل آزمون ارتقا یابد؛ انتخاب متخصص نباید با انتخاب مدل/Provider ادغام شود.
2. **Conversation ownership:** یک Conversation Core مشترک برای Assistant و Discovery تعریف شود؛ تاریخچه یا State موازی و جزیره‌ای ایجاد نشود.
3. **Discovery persistence:** repository حافظه‌ای با persistence مناسب جایگزین شود؛ انتخاب storage و schema پس از بررسی DB.
4. **Context integration:** Context Manager موجود Discovery به context مشترک، provenance، freshness، consent و authorization متصل شود.
5. **Profile mapping:** نگاشت Profile با منبع داده، تأیید کاربر، وضعیت فرضیه و کنترل تضادها یکپارچه شود.
6. **Media pipeline:** upload موجود به pipelineهای مستقل و واقعی OCR/vision، document extraction، STT و TTS متصل شود؛ فایل خام و مشتقات باید access/retention/deletion داشته باشند.
7. **Frontend:** قراردادهای وضعیت پردازش، خطا، async job، پاسخ و source reference را مصرف کند؛ تأخیر نمایشی جایگزین وضعیت واقعی پردازش نباشد.
8. **Security:** احراز هویت، مالکیت Conversation و Attachment، مجوز subject/parent/representative، consent و دسترسی فایل‌ها در تمام مسیرها اثبات و آزموده شوند.
9. **Provider layer:** قرارداد Report-specific از Gateway عمومی جدا بماند؛ Adapterها و route registry با capability/modality و error taxonomy تعریف شوند.
10. **Observability:** telemetry برای task، capability، provider/model route، latency، cost، quota/capacity، validation و failover افزوده شود؛ PII غیرضروری ثبت نشود.
11. **CI:** پوشش Backend شامل install/cache، type-check/build و تست‌های مرتبط به pipeline اضافه شود؛ وضعیت workflowها قبل از تغییر دوباره بررسی شود.

## 6. موارد نیازمند ساخت از صفر یا اثبات وجود

موارد زیر در فایل‌های بررسی‌شده به‌صورت کامل و عملیاتی پیدا نشدند؛ پیش از تصمیم نهایی، جست‌وجوی سراسری و بررسی runtime انجام شود:

- Conversation Core پایدار و مشترک برای همه متخصصان
- AI Orchestrator یکپارچه با تفکیک Specialist Routing و Capability Routing
- AI Gateway عمومی با Provider Adapter registry و route policy
- Capability Registry و Route Registry با benchmark، policy، modality، زبان، ظرفیت و availability
- health management و failover/failback کنترل‌شده
- Memory Service با consent، provenance، freshness، revision، correction و deletion
- Expert Knowledge ingestion/index/retrieval و RAG مجوزمحور با source attribution
- پردازش واقعی چندوجهی شامل vision/OCR، document extraction، STT و TTS
- پردازش async/queue در صورت نیاز workload و معماری تأییدشده
- usage/cost metering و observability یکپارچه برای AI Runtime

این فهرست مجوز ساخت همه اجزا به‌صورت سرویس‌های جداگانه نیست؛ طراحی ماژولار در Backend فعلی مبناست و جداسازی سرویس فقط با توجیه عملیاتی انجام شود.

## 7. امنیت و کنترل دسترسی — یافته‌های نیازمند تأیید

- در `assistant.controller.ts` بررسی‌شده Guard صریح در سطح Controller/route دیده نشد.
- در مسیر دانلود پیوست، کنترل مالکیت/authorization در همان کد بررسی‌شده اثبات نشد.
- این دو مورد **ریسک بررسی** هستند، نه نتیجه قطعی نبود امنیت: global guard، middleware، gateway policy یا لایه دیگری ممکن است وجود داشته باشد.
- باید bootstrap، APP_GUARDها، decorators، interceptors، storage path resolution، attachment lookup و تمام مسیرهای دسترسی را بررسی کرد.
- آزمون منفی باید دسترسی کاربر A به Conversation/Attachment کاربر B، دسترسی والد/نماینده بدون رابطه و دسترسی پس از لغو consent را رد کند.
- MIME allowlist به‌تنهایی malware scanning، file signature validation، archive bomb defense یا ایمن‌بودن parser را اثبات نمی‌کند.

## 8. API، Prisma و Migration — پیامدهای احتمالی

### 8.1 API

APIهای Assistant و Discovery موجودند؛ نباید بدون بررسی contract فعلی endpoint موازی ساخته شود. احتمالاً قراردادهای موجود باید تدریجی تکمیل شوند تا در صورت نیاز بتوانند موارد زیر را پوشش دهند:
- conversation identity و تاریخچه پیام/event
- وضعیت async processing و نتیجه modality pipeline
- attachment metadata و مالکیت/مجوز
- Specialist route و capability route metadata در حد لازم
- source citations و provenance
- خطاهای طبقه‌بندی‌شده و وضعیت degraded/unavailable
- streaming با قواعد partial output و cancellation

شکل نهایی request/response، versioning و سازگاری backward باید در طراحی API مستقل تعیین شود.

### 8.2 Prisma و Migration

در `apps/backend/src/prisma/contract.prisma` مدل‌های صریح Conversation، Message، Memory و Expert Knowledge در بخش بررسی‌شده مشاهده نشدند. اما قبل از هر schema change:
1. `contract.prisma`، `schema.prisma` و `prisma.config.ts` را با generator و workflow واقعی تطبیق دهید.
2. DB محلی و محیط‌های هدف، migration history و schema فیزیکی را inspect کنید.
3. migrationهای موجود و داده‌های فعلی را بدون reset یا حذف حفظ کنید.
4. مدل مفهومی را با حداقل موجودیت‌های لازم طراحی و با use caseها اعتبارسنجی کنید.

موجودیت‌های احتمالی برای بررسی طراحی (نه الزام به ایجاد همه):
- Conversation، ConversationMessage و ConversationEvent
- Attachment و ProcessingJob/Artifact
- MemoryFact یا MemoryItem همراه Revision/Consent/Provenance
- KnowledgeDocument، KnowledgeChunk و Source
- AIUsageEvent یا RouteExecution

ممکن است بعضی از این مفاهیم در مدل‌های موجود ادغام شوند یا در storage غیررابطه‌ای/شیءگرا نگهداری شوند. انتخاب نهایی تابع نیازهای consistency، query، retention، access control و مقیاس است.

**نتیجه:** احتمال نیاز به Prisma schema و Migration جدید برای persistence پایدار مکالمه/حافظه/دانش وجود دارد؛ اما تعداد مدل‌ها، نام‌ها و migrationها هنوز قطعی نیست و تا بررسی DB و تصویب طراحی، هیچ تغییری نباید اعمال شود.

## 9. Redis، Queue و ذخیره رسانه

- وجود Redis در Docker Compose فقط زیرساخت قابل اجرا را نشان می‌دهد؛ اتصال Backend، client، queue worker و retry semantics باید با package/config/runtime اثبات شوند.
- ابتدا مشخص شود آیا عملیات فعلی با درخواست هم‌زمان قابل انجام‌اند یا queue واقعاً لازم است.
- اگر queue لازم شد: idempotency، retry budget، dead-letter، cancellation، job ownership، retention و observability طراحی شوند.
- media storage باید با access control، encryption، retention/deletion و حذف مشتقات هماهنگ باشد.

## 10. CI و آزمون‌ها

### 10.1 وضعیت مشاهده‌شده

- تست‌های Assistant و Discovery در ساختار پروژه موجودند.
- در snapshot بررسی‌شده workflow مربوط به Frontend مشاهده شد.
- workflow مستقل Backend در محدوده بررسی‌شده پیدا نشد؛ وضعیت نهایی باید با فهرست کامل `.github/workflows` در HEAD جاری تأیید شود.
- هیچ ادعایی درباره سبز بودن تست‌ها در این ممیزی مطرح نمی‌شود؛ آزمون‌ها در این بررسی اجرا نشده‌اند.

### 10.2 ماتریس آزمون لازم

| سطح | آزمون‌های کلیدی |
|---|---|
| Unit | routing، capability selection، context assembly، provenance، validation، error classification |
| Persistence integration | create/read/update/delete conversation، event ordering، restart durability، concurrency |
| Authorization | cross-user attachment/conversation، parent/child relationship، consent revoked، unauthorized source retrieval |
| Provider contract | schema، timeout، 429 capacity vs quota، auth failure، unsupported modality، malformed output |
| Failover | primary transient failure، secondary quality gate، bounded retry، circuit breaker، failback، manual disable |
| Multimodal | image vision/OCR، PDF/document parsing، STT، TTS، invalid MIME، corrupt/oversized file، parser timeout |
| Knowledge/RAG | ingestion/versioning، ACL filtering، source traceability، stale/revoked source، prompt injection |
| Memory | provenance، confirmation، contradiction، correction/revision، expiry، deletion propagation |
| E2E | یک conversation شامل متن + پیوست + specialist selection + capability routing + memory + expert knowledge + citations |
| Resilience | queue retry/deduplication، duplicate event، partial stream، side-effect reconciliation، provider outage |
| Quality/operations | benchmark per modality/language، latency، cost، load، privacy leakage و observability |

### 10.3 سناریوی پذیرش ترکیبی

1. کاربر مکالمه را با یک Conversation ID آغاز می‌کند.
2. Backend مجوز و consent را بررسی می‌کند.
3. Specialist Routing کارشناس مناسب را انتخاب می‌کند.
4. Capability Router برای task و modality، route تأییدشده را انتخاب می‌کند.
5. تصویر/سند/صوت واقعاً پردازش و source reference تولید می‌شود.
6. Context و Memory فقط از داده‌های مجاز و با provenance بازیابی می‌شوند.
7. Knowledge retrieval فقط منابع مجاز را وارد context می‌کند.
8. پاسخ پس از schema و semantic validation ذخیره و با ارجاع منبع برگردانده می‌شود.
9. پیام بعدی همان Conversation را ادامه می‌دهد و حافظه/منابع به‌درستی به‌روزرسانی می‌شوند.
10. خطای Provider یا parser باید graceful و قابل مشاهده باشد؛ هیچ پردازش ناموفق به‌عنوان موفق گزارش نشود.

## 11. ترتیب اجرایی پیشنهادی

1. **تکمیل ممیزی محلی:** تطبیق HEAD و working tree، بررسی global guards، اجرای build/test، بررسی DB/migration و inventory کامل workflows.
2. **تثبیت قراردادها:** Conversation/Message/Event، Attachment، Consent/Authorization، Provenance، Context، Memory، Knowledge و Capability.
3. **Persistence مشترک:** طراحی schema و migration فقط پس از baseline DB و approval؛ اتصال Discovery و Assistant به Conversation Core.
4. **Orchestration و Gateway:** Specialist Routing مستقل از Capability/Provider Routing؛ Adapter و error taxonomy.
5. **متن و Provider واقعی:** benchmark، schema/semantic validation و observability.
6. **Memory و Expert Knowledge:** persistence، ACL، provenance، revision، RAG و citations.
7. **Multimodal واقعی:** vision/OCR، document parsing، STT/TTS و async processing در صورت نیاز.
8. **Reliability/security gates:** failover، circuit breaker، retry budget، deletion propagation، red-team و E2E.
9. **Release 1 gate:** فقط پس از پاس‌شدن چهار ستون در یک سناریوی یکپارچه.

این ترتیب مجوز اجرای خودکار مراحل نیست؛ هر تغییر کد/داده باید با طراحی جزئی، بازبینی و مجوز مستقل انجام شود.

## 12. فایل‌های اصلی درگیر

| حوزه | مسیرهای اصلی |
|---|---|
| Assistant backend | `apps/backend/src/modules/assistant/**` |
| Discovery backend | `apps/backend/src/modules/discovery/**` |
| Report Provider | `apps/backend/src/modules/report/llm/**` و `report.service.ts` |
| Backend bootstrap/config | `apps/backend/src/app.module.ts`، `main.ts`، `package.json`، `.env.example` |
| Prisma | `apps/backend/src/prisma/contract.prisma`، `schema.prisma`، `db.ts`، `apps/backend/prisma.config.ts`، `apps/backend/prisma/migrations/**` |
| Frontend Assistant | `apps/frontend/src/components/shared/FloatingAssistantExperience.tsx`، `FloatingAssistant.tsx`، `apps/frontend/src/lib/api.ts` |
| Dashboard | `apps/frontend/src/app/(dashboard)/layout.tsx` و workspaceهای مرتبط |
| Infrastructure | `docker-compose.yml` و configهای deployment |
| CI | `.github/workflows/**` |
| Tests | تست‌های Assistant، Discovery، Report و تست‌های جدید Gateway/Memory/Knowledge/Multimodal |

این فهرست نقطه شروع است، نه فهرست قطعی تمام فایل‌هایی که در implementation تغییر خواهند کرد.

## 13. تصمیم‌ها و اقدامات باز

- بررسی کامل global auth/authorization و ownership فایل‌ها
- اجرای محلی build، type-check و تست‌های موجود
- بررسی DB و migration history واقعی
- تعیین مدل Conversation و attachment با کمترین تغییر سازگار
- تعیین سیاست consent/retention/deletion برای کودکان، والدین و نمایندگان
- تعیین Providerها/SDKها، region و data processing
- تعیین benchmark dataset و thresholdهای عددی
- تصمیم درباره queue و storage با توجه به workload
- تعیین قرارداد API و streaming/async
- تأیید منابع دانش کارشناسان و مسئولیت بازبینی آن‌ها
- بررسی CI کامل و افزودن Backend workflow در صورت تأیید شکاف

## 14. محدودیت مجوز

این ممیزی فقط یافته‌ها و پیشنهادهای فنی را ثبت می‌کند. هیچ‌یک از موارد زیر را مجاز نمی‌کند:
- تغییر کد اجرایی یا frontend/backend behavior
- تغییر API یا قراردادهای عمومی
- تغییر Prisma schema یا ایجاد Migration
- تغییر دیتابیس یا اجرای migration
- افزودن dependency، SDK، Provider یا سرویس خارجی
- ارسال داده کاربر به Provider جدید
- حذف/بازنویسی منطق موجود Assistant یا Discovery

هر مورد نیازمند طراحی و تأیید مستقل است. تصمیم معماری Hybrid و چهار ستون Release 1 حفظ می‌شوند؛ ممیزی صرفاً مبنای برنامه‌ریزی و اعتبارسنجی اجرای آن‌هاست.

## 15. تاریخچه

| نسخه | تاریخ | شرح |
|---|---|---|
| 1.0 | 2026-12-25 | ثبت ممیزی ایستای read-only، شواهد موجود، شکاف‌ها، پیامدهای احتمالی API/Prisma/Migration و برنامه آزمون |
