# ممیزی فنی پیاده‌سازی موتور هوش مصنوعی Tookepa

- شناسه: TKP-AI-AUD-002
- نسخه: 1.0
- تاریخ: 2026-12-26
- مخزن: `asadpour2012/tookepa`
- شاخه مبنا: `dev`
- snapshot مبنا: `097906decddea75b3a36afd36151dc56d2830cf9`
- روش: ممیزی ایستای read-only روی سورس و اسناد GitHub
- وضعیت: **گزارش ایستای مرحله اول؛ آزمون Runtime، DB و Provider زنده هنوز باز است**
- نقشه راه: `docs/ai-engine/AI-ROADMAP-STATUS-2026-12-26.md`
- معماری هدف: `TOOKEPA_AI_ARCHITECTURE.md`
- برنامه اجرایی: `TOOKEPA_AI_EXECUTION_PLAN.md`

> این گزارش وضعیت کد قابل مشاهده در snapshot فوق را از معماری هدف و مستندات تفکیک می‌کند. هیچ build، test، type-check، درخواست زنده به Provider، اتصال به DB یا آزمون روی ماشین توسعه‌دهنده در این ممیزی اجرا نشده است. بنابراین «NOT VERIFIED» به معنی نبود قطعی نیست و باید در مرحله Runtime/Local verification بررسی شود.

---

## 1. خلاصه اجرایی

در HEAD مورد ممیزی، Tookepa دارای سه پایه اجرایی قابل استفاده است:

1. **Assistant Conversation Core** با lock و receipt درون‌فرایندی، تاریخچه پیام و کنترل نسخه؛
2. **Discovery Domain Engine** با State Machine، Dialogue Manager، Orchestrator، Context Manager و مسیرهای بازبینی پاسخ؛
3. **Report-specific LLM Provider** با abstraction محدود و دو پیاده‌سازی AvalAI و Mock.

اما مسیر عمومی Assistant در حال حاضر یک موتور مکالمه مبتنی بر LLM نیست: `AssistantRoutingService` با واژه‌نامه ثابت مسیر را انتخاب می‌کند و پاسخ `controlled-template` تولید می‌کند. `TookepaAiRuntime` در Discovery نیز template-based است. Adapter واقعی AvalAI فقط در دامنه Report استفاده می‌شود و به Assistant/Discovery متصل نیست.

Conversation و Discovery هر دو با storeهای process-local کار می‌کنند. Conversation و Discovery از یک conversation/session identity منطقی در Bridge استفاده می‌کنند، اما دو aggregate و دو receipt مستقل دارند و تراکنش اتمیک مشترک بین آن‌ها وجود ندارد.

پردازش فایل در مسیر Assistant تا ذخیره‌سازی، کنترل capability و دانلود/لغو دسترسی محدود است. مسیر مشاهده‌شده هیچ اتصال عملیاتی به Vision/OCR، document parser، STT یا TTS ندارد.

### وضعیت کلی هشت مرحله

| مرحله | وضعیت بر اساس سورس بررسی‌شده | نتیجه |
|---|---|---|
| 1. ممیزی فنی | **در حال تکمیل** | این گزارش ممیزی ایستای اصلی را مستند می‌کند؛ runtime/DB/provider زنده باز است |
| 2. هسته مکالمه | **PARTIAL** | Conversation Core و Discovery engine موجودند؛ پاسخ عمومی هنوز template و persistence محلی است |
| 3. Context و حافظه | **PARTIAL / MISSING** | تاریخچه محدود مکالمه و پاسخ‌های Discovery موجود؛ User Memory پایدار و retrieval وجودش اثبات نشد |
| 4. Routing و Provider | **PARTIAL** | Specialist keyword routing و Report LLM abstraction؛ Capability/Task Gateway عمومی مشاهده نشد |
| 5. Multimodal | **INGEST ONLY** | upload و ذخیره پیوست؛ پردازش معنایی صوت/تصویر/سند مشاهده نشد |
| 6. Knowledge/Retrieval | **NOT VERIFIED / MISSING IN REVIEWED SCOPE** | ingestion، index، retrieval و RAG عملیاتی در مسیرهای بررسی‌شده پیدا نشد |
| 7. هفت ماژول هوشمندی | **DOMAIN MODEL PARTIAL** | مفاهیم مستند و Discovery/Profile claim candidate؛ هفت ماژول عملیاتی کامل مشاهده نشد |
| 8. Evaluation/Pilot | **ENGINEERING TESTS PARTIAL** | تست‌های واحد/یکپارچه و CI موجود؛ benchmark کیفیت، cost/load و Pilot مشاهده نشد |

---

## 2. دامنه و روش ممیزی

### 2.1 فایل‌ها و لایه‌های بررسی‌شده

**Bootstrap و composition**
- `apps/backend/src/app.module.ts`
- `apps/backend/src/main.ts`

**Assistant و Conversation**
- `apps/backend/src/modules/assistant/assistant.controller.ts`
- `apps/backend/src/modules/assistant/assistant-routing.service.ts`
- `apps/backend/src/modules/assistant/assistant-discovery.bridge.ts`
- `apps/backend/src/modules/assistant/assistant-media.store.ts`
- `apps/backend/src/modules/conversation/conversation.core.ts`
- `apps/backend/src/modules/conversation/conversation.store.ts`
- `apps/backend/src/modules/conversation/conversation.types.ts`
- `apps/backend/src/modules/conversation/in-memory-conversation.store.ts`

**Discovery**
- `apps/backend/src/modules/discovery/discovery.controller.ts`
- `apps/backend/src/modules/discovery/domain/discovery-conversation.engine.ts`
- `apps/backend/src/modules/discovery/domain/discovery-orchestrator.ts`
- `apps/backend/src/modules/discovery/domain/discovery-state-machine.ts`
- `apps/backend/src/modules/discovery/domain/discovery-dialogue-manager.ts`
- `apps/backend/src/modules/discovery/domain/discovery-context-manager.ts`
- `apps/backend/src/modules/discovery/domain/discovery-session.store.ts`
- `apps/backend/src/modules/discovery/domain/discovery-session.repository.ts`
- `apps/backend/src/modules/discovery/domain/discovery-profile-mapper.ts`
- `apps/backend/src/modules/discovery/domain/discovery-attribution.resolver.ts`
- `apps/backend/src/modules/discovery/domain/discovery-access-policy.ts`
- `apps/backend/src/modules/discovery/domain/tookepa-ai.runtime.ts`

**Provider، data و CI**
- `apps/backend/src/modules/report/llm/llm.provider.ts`
- `apps/backend/src/modules/report/llm/avalai-llm.provider.ts`
- `apps/backend/src/modules/report/llm/mock-llm.provider.ts`
- `apps/backend/src/modules/report/llm/llm.module.ts`
- `apps/backend/src/modules/report/report.service.ts`
- `apps/backend/src/prisma/contract.prisma`
- `apps/backend/package.json`
- `.github/workflows/frontend.yml`
- `.github/workflows/backend.yml`

**تست‌ها و Frontend نمونه‌برداری‌شده**
- `apps/backend/src/modules/assistant/assistant.controller.spec.ts`
- `apps/backend/src/modules/assistant/assistant-routing.service.spec.ts`
- `apps/backend/src/modules/assistant/assistant-media.store.spec.ts`
- `apps/frontend/src/components/shared/FloatingAssistantExperience.tsx`
- `apps/frontend/src/components/shared/FloatingAssistant.tsx`

### 2.2 شواهد snapshot

HEAD مبنا `097906d` است. مقایسه P745 merge commit `22b18b9` تا HEAD مبنا نشان می‌دهد تغییرات بعدی شامل P746 فرانت‌اند/i18n و مستندات P747، P748 و roadmap بوده‌اند؛ در آن بازه فایل‌های Backend تغییر نکرده‌اند. بنابراین یافته‌های Backend ثبت‌شده در P745 همچنان با سورس این snapshot قابل بررسی‌اند.

### 2.3 محدودیت‌ها

- این بررسی ایستا و مبتنی بر فایل‌های GitHub است؛ هیچ کدی اجرا نشده است.
- schema فیزیکی PostgreSQL، migrationهای applied، داده‌ها و رفتار DB محلی بررسی نشده‌اند.
- credentialها، سلامت endpointها، region و شرایط قراردادی Providerها آزمایش نشده‌اند.
- رفتار production، reverse proxy، secret manager، شبکه و تنظیمات محیطی قابل اثبات نیست.
- تمام فایل‌های Frontend و تمام مسیرهای مصرف UI بررسی نشده‌اند.
- تعداد تست‌های موفق فعلی از این ممیزی استنتاج نمی‌شود؛ خروجی محلی باید جداگانه ارائه شود.

---

## 3. یافته‌های تفصیلی

### AUD-001 — Assistant پاسخ عمومی را با template تولید می‌کند

- شدت محصولی: **Critical برای ادعای AI مکالمه‌ای؛ نه به‌تنهایی یک آسیب‌پذیری امنیتی**
- وضعیت: **CONFIRMED**
- شواهد:
  - `assistant-routing.service.ts`: خروجی `AssistantTurn` دارای `generationMode: 'controlled-template'` است.
  - route بر اساس واژه‌نامه‌های `DISCOVERY_TERMS` و `GENERAL_TERMS` و فهرست follow-up ثابت انتخاب می‌شود.
  - متن پاسخ از `COPY[locale]` انتخاب می‌شود؛ فراخوانی LLM وجود ندارد.
  - `assistant.controller.ts` فقط `routing.route(...)` را فراخوانی می‌کند و مسیر AI Gateway مشاهده نمی‌شود.
- اثر: پاسخ عمومی قادر به فهم معنایی آزاد، reasoning، تولید محتوای متناسب با پیام یا استفاده از Provider نیست.
- اقدام: حفظ این مسیر به‌عنوان fallback/clarification کنترل‌شده؛ ساخت Orchestrator و AI Gateway در بسته مستقل پس از قرارداد و ارزیابی.

### AUD-002 — Discovery Runtime نیز template-based است

- شدت محصولی: **High**
- وضعیت: **CONFIRMED**
- شواهد:
  - `tookepa-ai.runtime.ts` فقط map ثابت `MESSAGES` را بر اساس `nextAction` برمی‌گرداند.
  - `DiscoveryConversationEngine` نتیجه Orchestrator را به Runtime می‌دهد و خروجی دارای `generationMode: 'controlled-template'` است.
- اثر: Discovery State Machine و جریان پرسش ساختاریافته وجود دارد، اما مکالمه مولد مبتنی بر مدل، تحلیل آزاد پاسخ‌ها یا سؤال تطبیقی مبتنی بر مدل در این Runtime اثبات نشده است.
- اقدام: حفظ State Machine قطعی؛ افزودن LLM به‌عنوان پیشنهاددهنده محدود با schema validation و کنترل نهایی Backend، نه جایگزین State Machine.

### AUD-003 — Specialist Routing واژه‌محور است، Capability Routing وجودش اثبات نشد

- شدت: **High**
- وضعیت: **CONFIRMED / NOT FOUND IN REVIEWED PATH**
- شواهد:
  - `AssistantRoutingService.route` شامل match زیررشته‌های ثابت و انتخاب سه route محدود `GENERAL/DISCOVERY/CLARIFY` است.
  - نوع متخصص به `general`، `discovery-male` و `discovery-female` محدود است.
  - هیچ registry برای task/capability، مدل، provider، language/modality eligibility یا quality gate در این مسیر وجود ندارد.
- اثر: false positive/negative در تشخیص قصد و نبود انتخاب مدل/Provider مستقل از Specialist.
- اقدام: تعریف دو قرارداد مستقل Specialist Router و Capability/Task Router؛ عدم ادغام آن‌ها.

### AUD-004 — Conversation و Discovery persistence محلی و غیر Durable است

- شدت: **High**
- وضعیت: **CONFIRMED**
- شواهد:
  - `ConversationModule`، `InMemoryConversationStore` را به `ConversationStore` bind می‌کند.
  - `ConversationCore` صریحاً process-local بودن lock/store را مستند کرده است.
  - `DiscoveryModule`، `DiscoverySessionRepository` حافظه‌ای را به `DiscoverySessionStore` bind می‌کند.
  - Repository دارای Map و lockهای داخل process است و در comment صریحاً عدم durability و عدم multi-instance support را اعلام می‌کند.
- اثر: restart داده‌های مکالمه/Discovery و receiptها را از بین می‌برد؛ چند instance consistency و idempotency مشترک ندارند.
- اقدام: طراحی persistence مشترک و مالکیت authoritative، سپس migration فقط با بررسی قرارداد Prisma و DB و تأیید جداگانه.

### AUD-005 — دو aggregate مستقل، تراکنش اتمیک Conversation/Discovery ندارند

- شدت: **High**
- وضعیت: **CONFIRMED**
- شواهد:
  - `ConversationCore.executeTurn` handler را اجرا می‌کند و سپس Conversation aggregate و receipt خود را commit می‌کند.
  - `AssistantDiscoveryBridge.execute`، `DiscoverySessionStore.withTransaction` مستقل را اجرا و receipt Discovery را commit می‌کند.
  - دو store متفاوت‌اند و transaction مشترک یا outbox durable در این مسیر وجود ندارد.
  - comment در ConversationCore نیز side effect خارجی و نیاز به outbox برای orchestration durable را گوشزد می‌کند.
- اثر: در شکست/قطع فرایند میان commit دو aggregate، وضعیت Discovery می‌تواند جلو برود در حالی که turn متناظر Conversation ذخیره نشده است یا بالعکس.
- اقدام: پس از persistence design، یک مرز تراکنش authoritative یا الگوی outbox/inbox با recovery و idempotency طراحی شود؛ تراکنش in-memory فعلی معادل تراکنش DB نیست.

### AUD-006 — هویت مهمان از conversationId قابل‌کنترل کلاینت مشتق می‌شود

- شدت امنیتی: **High — نیازمند اصلاح پیش از عرضه عمومی**
- وضعیت: **CONFIRMED**
- شواهد:
  - `AssistantController.chat`: اگر JWT نباشد `actorId = guest:<conversationId>` ساخته می‌شود.
  - `conversationId` در body پذیرفته می‌شود و در صورت نبودن، UUID تولید می‌شود؛ هیچ guest-session credential مستقل یا امضاشده‌ای در این Controller بررسی نمی‌شود.
  - `ConversationCore` مالکیت را فقط با مقایسه actorId ذخیره‌شده و actorId فعلی کنترل می‌کند.
  - `AssistantController.upload` نیز owner مهمان را با همان فرمول تعیین می‌کند.
- اثر: هر فردی که conversationId مهمان را بداند می‌تواند همان actorId قطعی را بسازد و به مسیر chat همان مکالمه وارد شود؛ conversationId به‌تنهایی اثبات هویت یا مالکیت نیست.
- اقدام:
  1. تعریف guest session credential تصادفی/امضاشده با انقضا، rotation و binding به conversation؛
  2. اعتبارسنجی credential در هر chat/upload/download/revoke؛
  3. عدم ساخت هویت امنیتی از شناسه conversation قابل‌ارسال توسط کلاینت؛
  4. تست منفی impersonation و cross-guest access.

### AUD-007 — دانلود و لغو پیوست account-owned بدون JWT نیز ممکن است

- شدت امنیتی: **Medium/High بر اساس سیاست نهایی capability**
- وضعیت: **CONFIRMED**
- شواهد:
  - routeهای download و revoke از `OptionalJwtAuthGuard` استفاده می‌کنند.
  - `OptionalJwtAuthGuard.handleRequest` در صورت نبود user مقدار null می‌دهد.
  - Controller مقدار `request.user?.userId` (یعنی undefined برای درخواست بدون JWT) را به `media.get/revoke` می‌دهد.
  - `AssistantMediaStore.get` شرط owner را فقط وقتی بررسی می‌کند که `ownerId !== undefined` باشد.
  - بنابراین bearer capability به‌علاوه conversationId برای این مسیر کافی است، حتی برای attachment دارای owner حساب.
- اثر: با در دست داشتن capability و conversationId، احراز هویت حساب در زمان download/revoke اجباری نیست.
- تصمیم معماری P748 مقرر کرده account-owned attachment در هر download/revoke به JWT معتبر و تطبیق owner نیاز داشته باشد.
- اقدام: guard و policy تفکیک‌شده account/guest؛ الزام JWT برای account-owned و guest credential مستقل برای guest؛ حفظ capability به‌عنوان عامل تکمیلی نه جایگزین هویت حساب.

### AUD-008 — Upload پیش از ذخیره، مالکیت Conversation را احراز نمی‌کند

- شدت: **Medium**
- وضعیت: **CONFIRMED**
- شواهد:
  - `AssistantController.upload` فقط وجود/طول `conversationId` را اعتبارسنجی و سپس `media.save(file, ownerId, conversationId)` را اجرا می‌کند.
  - در این مسیر فراخوانی ConversationCore یا authorization repository برای اثبات تعلق conversation به actor وجود ندارد.
- اثر: فایل می‌تواند به شناسه مکالمه نامعتبر، متعلق به actor دیگر یا مکالمه‌ای که وجود ندارد bind شود و به orphan تبدیل شود؛ chat بعدی ممکن است آن را نپذیرد.
- اقدام: پیش از خواندن/ذخیره artifact، actor و conversation ownership/guest credential از منبع authoritative بررسی شود.

### AUD-009 — MIME اعلامی جایگزین اعتبارسنجی واقعی محتوا شده است

- شدت: **High برای پذیرش فایل نامطمئن**
- وضعیت: **CONFIRMED**
- شواهد:
  - `AssistantMediaStore.save` فقط `file.mimetype` را در `MIME_EXTENSIONS` جست‌وجو می‌کند.
  - signature/magic bytes، archive expansion limits، malware scan، quarantine یا parser isolation در این مسیر وجود ندارد.
  - فایل کامل به‌صورت Buffer از `FileInterceptor` دریافت می‌شود؛ سقف 12 MiB تعریف شده است.
- اثر: MIME قابل جعل است؛ نوع واقعی فایل و ایمنی محتوای آن اثبات نمی‌شود؛ parser آینده ممکن است در معرض فایل مخرب باشد.
- اقدام: quarantine-first، تشخیص signature، محدودیت parser، scan و fail-closed طبق P747/P748؛ عدم ارسال فایل به Provider پیش از validation و authorization.

### AUD-010 — Guest Discovery از Bridge به Discovery Engine وارد نمی‌شود

- شدت محصولی: **High برای guest discovery**
- وضعیت: **CONFIRMED**
- شواهد:
  - `AssistantController.chat` فقط زمانی `discoveryBridge.execute` را صدا می‌زند که `routed.route === 'DISCOVERY' && request.user?.userId`.
  - برای guest، حتی اگر route برابر DISCOVERY شود، شرط false است و پاسخ template حاصل از `AssistantRoutingService` برگردانده می‌شود.
  - `DiscoveryController` مستقل از JWT guard استفاده می‌کند.
- اثر: کاربر مهمان از مسیر Assistant نمی‌تواند وارد Discovery ساختاریافته شود؛ پاسخ ممکن است شبیه پاسخ متخصص باشد ولی State Machine/Session را اجرا نمی‌کند.
- اقدام: پس از طراحی guest identity امن، policy صریح تعیین کند که guest Discovery مجاز است یا خیر؛ اگر مجاز است actor credential باید به orchestrator منتقل شود. اگر مجاز نیست، UI/API باید محدودیت را شفاف اعلام کند.

### AUD-011 — Context دوازده پیامه فقط به Routing داده می‌شود، نه Model Prompt

- شدت: **High برای پیوستگی هوشمند**
- وضعیت: **CONFIRMED**
- شواهد:
  - Controller از Conversation snapshot فقط `specialistId` و `recentMessages.slice(-12)` را به `AssistantRoutingService.route` می‌دهد.
  - خود RoutingService از history فقط برای تشخیص follow-upهای ثابت استفاده می‌کند.
  - هیچ model client یا prompt assembly در این مسیر وجود ندارد.
- اثر: این history به معنای model context یا حافظه قابل استفاده برای پاسخ‌گویی معنایی نیست.
- اقدام: پس از ایجاد AI Gateway، Context Assembly نسخه‌دار با token budget، provenance، authorization و redaction پیاده‌سازی و آزموده شود.

### AUD-012 — Discovery Profile attribution فعلاً fail-closed و غیرقابل تکمیل از مسیر پیش‌فرض است

- شدت محصولی: **High برای انتقال داده Discovery به User Intelligence**
- وضعیت: **CONFIRMED**
- شواهد:
  - `DiscoveryAttributionResolver.resolve` در implementation پیش‌فرض همیشه null برمی‌گرداند.
  - `DiscoveryAccessPolicy.evaluateThirdParty` نیز null برمی‌گرداند.
  - `DiscoveryContextManager.record` برای سؤال‌های profile-scoped بدون attribution معتبر، `sourceType = UNKNOWN` و contributor null ثبت می‌کند.
  - `DiscoveryProfileMapper` فقط پاسخ‌های دارای binding/attribution معتبر و source مجاز را به claim candidate تبدیل می‌کند.
- اثر: طراحی provenance و fail-closed موجود است، اما در پیکربندی پیش‌فرض، پاسخ‌های S3–S6 به claim قابل‌استفاده Profile تبدیل نمی‌شوند. این یک gate امنیتی عمدی/محافظه‌کارانه است، نه مجوز bypass.
- اقدام: پیاده‌سازی Account-to-Subject resolver و policy adapter مستقل، با تست و تأیید رابطه/رضایت؛ تا آن زمان UNKNOWN باقی بماند.

### AUD-013 — Report Provider موجود است اما عمومی و چندوجهی نیست

- شدت: **High برای معماری AI Gateway**
- وضعیت: **CONFIRMED**
- شواهد:
  - `LlmProvider` فقط `generate(LlmReportInput)` با scores/labels/ageBand را تعریف می‌کند.
  - `LlmModule` بر اساس env بین Mock و AvalAI انتخاب می‌کند؛ پیش‌فرض Mock است.
  - `AvalAiLlmProvider` مستقیماً `fetch` به chat completions می‌زند و برای Report ساخته شده است.
  - `AssistantModule` و `DiscoveryModule` این LlmModule را import نمی‌کنند.
  - timeout/retry/circuit breaker/health/failover/capability registry در این Adapter دیده نمی‌شود.
- اثر: وجود AvalAI در محصول به معنی پاسخ‌گویی واقعی Assistant یا Discovery نیست.
- اقدام: مرز Gateway مستقل از Report تعریف شود؛ Report Adapter می‌تواند بعداً از آن استفاده کند، اما قرارداد Report فعلی نباید بدون تحلیل شکسته شود.

### AUD-014 — Expert Knowledge و Retrieval در مسیرهای بررسی‌شده پیدا نشد

- شدت: **High برای پاسخ‌های دانش‌محور**
- وضعیت: **NOT FOUND IN REVIEWED SCOPE**
- شواهد:
  - در Backend module inventory و Prisma contract بررسی‌شده، ماژول/مدل عملیاتی KnowledgeDocument/Chunk/Embedding/Retrieval دیده نشد.
  - dependencyهای backend بررسی‌شده شامل SDK یا framework شناخته‌شده embedding/vector retrieval نیستند.
- اثر: پاسخ grounded با منبع قابل استناد و ACL filtering در موتور فعلی اثبات نشده است.
- اقدام: ابتدا منابع و use caseها، مجوز، نسخه‌بندی و freshness طراحی شود؛ انتخاب vector store یا افزودن dependency قبل از benchmark انجام نشود.

### AUD-015 — هفت ماژول هوشمندی محصول هنوز در سطح معماری/دامنه جزئی‌اند

- شدت محصولی: **High**
- وضعیت: **PARTIAL / NOT IMPLEMENTED AS A COMPLETE PRODUCT LOOP**
- شواهد:
  - `TOOKEPA_INTELLIGENCE_ENGINE.md` مرز هفت ماژول را تعریف می‌کند.
  - DiscoveryProfileMapper فقط claim candidate تولید می‌کند و repository پایدار Profile Intelligence در این مسیر مشاهده نشد.
  - GapPlan/Task-like ماژول‌های موجود در محصول به‌تنهایی پیاده‌سازی حلقه Goal → Plan → Task → Progress → Coach را ثابت نمی‌کنند.
- اثر: شناخت پایدار، هدف تأییدشده، برنامه ۹۰روزه، اجرای وظیفه، تحلیل پیشرفت و پیشنهاد تطبیقی به‌صورت چرخه یکپارچه اثبات نشده‌اند.
- اقدام: پس از Context/Memory و ممیزی مدل داده، ماژول‌ها به‌ترتیب وابستگی در Backend TypeScript پیاده‌سازی شوند؛ از ساخت هفت microservice/agent بدون دلیل پرهیز شود.

### AUD-016 — Backend CI وجود دارد، اما type-check مستقل در workflow دیده نمی‌شود

- شدت مهندسی: **Medium**
- وضعیت: **CONFIRMED**
- شواهد:
  - `.github/workflows/backend.yml` با path filterهای Backend اجرا می‌شود.
  - job شامل `npm ci`، `npm test --workspace=apps/backend` و `npm run build --workspace=apps/backend` است.
  - `apps/backend/package.json` script مستقلی با نام `type-check` ندارد؛ lint script وجود دارد اما در این workflow اجرا نمی‌شود.
  - Frontend workflow شامل i18n check، type-check و build است.
- اثر: CI Backend تست و build دارد، اما type-check/lint مستقل در workflow ثبت نشده‌اند. build ممکن است بخشی از type checking را انجام دهد، اما این جایگزین gate مستقل و صریح نیست.
- اقدام: ابتدا سازگاری compiler/config بررسی شود؛ سپس در PR مستقل script/check مناسب اضافه شود.

### AUD-017 — Observability package نصب شده، اما AI-level telemetry اثبات نشده

- شدت: **Medium**
- وضعیت: **PARTIAL / NOT VERIFIED**
- شواهد:
  - `AppModule`، `@nestjs/observe` را با `OBSERVE_APP_KEY/SECRET` و fallback placeholder مقداردهی می‌کند.
  - در مسیرهای AI بررسی‌شده event/metric صریح برای capability، provider/model، token usage، cost، prompt/schema version، failover و semantic validation دیده نشد.
- اثر: وجود instrumentation عمومی به معنی observability عملیاتی و هزینه‌سنجی AI نیست.
- اقدام: telemetry کمینه و privacy-aware در AI Gateway طراحی شود؛ وضعیت فعال‌بودن Observe در محیط واقعی جداگانه آزموده شود.

---

## 4. ماتریس شواهد بر اساس هشت مرحله

| قابلیت | وضعیت | شاهد/مسیر | شرط پذیرش |
|---|---|---|---|
| HTTP Assistant endpoint | IMPLEMENTED | AssistantController | contract/E2E و auth coverage |
| Shared Conversation Core | PARTIAL | ConversationCore | durable store و multi-instance |
| Assistant ↔ Discovery bridge | PARTIAL | AssistantDiscoveryBridge | cross-store atomicity/recovery |
| Discovery State Machine | IMPLEMENTED (domain) | DiscoveryStateMachine | transition coverage و domain acceptance |
| Discovery Dialogue Manager | IMPLEMENTED (fixed flow) | DiscoveryDialogueManager | adaptive clarification و usability |
| Discovery Context | PARTIAL | DiscoveryContextManager | attribution واقعی و durable memory |
| Assistant history | PARTIAL | ConversationCore/Controller | model context assembly |
| User long-term memory | NOT FOUND | Prisma contract و module inventory | consent/provenance/retrieval/correction/delete |
| Specialist routing | PARTIAL | AssistantRoutingService | semantic/robust routing tests |
| Capability/task routing | NOT FOUND | module inventory | capability registry و route policy |
| Report LLM provider | IMPLEMENTED (limited) | Report LlmModule | live provider verification |
| General/Discovery LLM response | NOT IMPLEMENTED in reviewed path | routing/runtime source | live adapter + safe prompt orchestration |
| Image understanding/OCR | NOT FOUND | Assistant media path | vision/OCR benchmark |
| Audio STT/TTS | NOT FOUND | media path/UI recording | transcript/audio pipeline E2E |
| Document extraction | NOT FOUND | media path | parser coverage + source refs |
| Attachment upload/storage | IMPLEMENTED (local) | AssistantMediaStore | authorization/content security/durability |
| Attachment durable storage | NOT IMPLEMENTED | P747/P748 are design docs | P750 rollout gates |
| Expert knowledge/RAG | NOT FOUND | reviewed modules/schema | source-grounded retrieval + ACL |
| Seven product intelligence modules | PARTIAL architecture only | TOOKEPA_INTELLIGENCE_ENGINE.md | full product loop + persistence |
| Unit/integration tests | PARTIAL | Assistant/Discovery specs | coverage and mutation/negative tests |
| Backend CI | IMPLEMENTED (test+build) | backend.yml | explicit type/lint/security gates |
| AI quality benchmark | NOT FOUND | provider evaluation says pending | versioned Persian/multilingual benchmark |
| Pilot/production readiness | NOT VERIFIED | no runtime evidence | release gates and pilot evidence |

---

## 5. Discovery domain: what is reusable

موارد زیر پایه‌های ارزشمندند و نباید بدون شواهد و تست بازنویسی شوند:

- State Machine با مراحل S0–S8 و کنترل وضعیت ACTIVE/PAUSED/COMPLETED/CANCELLED؛
- کنترل summary review و جلوگیری از تکمیل قبل از تأیید؛
- ثبت پاسخ‌ها با revision، supersedes و validity؛
- تفکیک respondent، subject و actor؛
- Profile claim candidate به‌جای تبدیل مستقیم داده به fact؛
- fail-closed policy برای attribution و third-party access؛
- command receipt و transaction محلی برای یک session.

این موارد هنوز نیازمند persistence durable، resolver/policy واقعی، پوشش end-to-end و اتصال به Context مشترک هستند.

---

## 6. امنیت و حریم خصوصی: اولویت اصلاح

این بخش صرفاً ثبت یافته‌هاست؛ هیچ موردی در این PR اصلاح نمی‌شود.

| اولویت | یافته | اقدام لازم |
|---|---|---|
| P1 | Guest actor قابل جعل از conversationId | guest credential مستقل و binding امن |
| P1 | account-owned attachment download/revoke با Optional JWT | JWT اجباری و تطبیق مالکیت مطابق P748 |
| P1 | upload بدون احراز مالکیت conversation | authorization قبل از ذخیره |
| P1 | MIME اعلامی بدون signature validation/scanning | quarantine + signature + scan |
| P2 | guest discovery bridge اجرا نمی‌شود | تصمیم policy و پیاده‌سازی امن یا محدودیت صریح |
| P2 | فایل‌ها و receiptها cleanup زمان‌بندی‌شده ندارند | lifecycle worker و retention |
| P2 | media buffer کامل و filesystem محلی | streaming و object storage پس از طراحی |
| P2 | هیچ تست منفی صریحی برای impersonation/unauthenticated account download در spec نمونه‌برداری‌شده دیده نشد | regression/security tests |

P1/P2 در این جدول اولویت پیشنهادی مهندسی‌اند؛ severity نهایی باید با threat model و محیط استقرار تأیید شود.

---

## 7. داده و Persistence

### 7.1 آنچه در Prisma contract دیده شد

مدل‌های User، ChildProfile، Assessment، Response، Score، Report، Job، Subscription، OTP و Wallet وجود دارند.

در `contract.prisma` بررسی‌شده، مدل‌های صریح Conversation، ConversationMessage، DiscoverySession، MemoryFact/MemoryItem، KnowledgeDocument/Chunk، ProcessingJob و AIUsageEvent دیده نشدند.

### 7.2 نتیجه

- Conversation و Discovery فعلاً در Mapهای process-local نگهداری می‌شوند.
- Attachment در filesystem محلی و metadata JSON ذخیره می‌شود.
- Profile claim candidate در mapper ساخته می‌شود، اما مسیر persistence durable برای claimها در محدوده بررسی‌شده اثبات نشد.
- Redis/queue یا object store عملیاتی از این بررسی اثبات نمی‌شود.
- هیچ DB schema یا migration نباید بر اساس این گزارش به‌صورت ضمنی تغییر کند.

### 7.3 پیش از هر Migration

1. بررسی دقیق `contract.prisma`، `schema.prisma`، generator و Prisma config؛
2. خواندن کامل migration history و schema فیزیکی DB توسعه/هدف؛
3. بررسی داده موجود و backup/restore؛
4. طراحی حداقل مدل داده بر اساس ownership، transaction، query و retention؛
5. تأیید جداگانه کاربر برای تغییر Prisma/Migration/DB.

---

## 8. تست‌ها و CI

### 8.1 پوشش مشاهده‌شده

- AssistantController: actor identity، attachment token/scope، headerهای download/revoke، bounded history و validation؛
- AssistantRoutingService: انتخاب متخصص، follow-up محدود، چهار locale و attachment-only turn؛
- AssistantMediaStore: token، owner، conversation scope، expiry و revoke؛
- Discovery: state machine، orchestrator، profile mapping، session repository و HTTP/controller specs در tree موجودند.

### 8.2 شکاف‌های آزمون مهم

- مهمان A و B با conversationId یکسان/شناخته‌شده؛
- account-owned download/revoke بدون JWT؛
- upload به conversation متعلق به actor دیگر یا conversation ناموجود؛
- guest credential missing/expired/replayed؛
- MIME spoofing و signature mismatch؛
- scanner unavailable/timeout/reject؛
- crash بین commit Discovery و Conversation؛
- restart و multi-instance persistence؛
- guest Discovery routing behavior؛
- واقعی‌بودن Provider در برابر Mock/cache/template؛
- cross-user memory/profile retrieval؛
- provenance و stale/conflicting facts؛
- Provider failover policy و quota/auth/refusal behavior؛
- multimodal E2E از upload تا extraction و پاسخ.

### 8.3 CI

Backend workflow در حال حاضر تست و build را اجرا می‌کند. در آن workflow type-check یا lint صریح دیده نمی‌شود. Frontend workflow شامل check:i18n، type-check و build است. این گزارش وضعیت اجرای آخرین workflowها را بررسی نکرده است.

---

## 9. اولویت و ترتیب اصلاحات پیشنهادی

این ترتیب با dependencyهای معماری P747/P748 و نقشه راه هشت‌مرحله‌ای سازگار است.

### Gate 1 — امنیت هویت، تکمیل اطلاعات حساب و مالکیت

این Gate علاوه بر امنیت actor و attachment، شامل الزام سراسری Identity-First Conversation است. تمام دستیارهای فعلی و آینده باید قبل از اجرای هر وظیفه، احراز هویت و کامل‌بودن نام و نام خانوادگی صاحب حساب را بررسی کنند.

1. احراز هویت اجباری برای شروع مکالمه دستیار؛ مهمان ابتدا به sign-in/sign-up هدایت شود.
2. بررسی مرکزی `User.firstName` و `User.lastName` پیش از Specialist Routing و اجرای درخواست.
3. دریافت فقط فیلدهای ناقص در پیام‌های همان چت، نه فرم یا Dialog؛ اعتبارسنجی Backend و ذخیره فوری هر پاسخ در حساب صاحب JWT؛ عدم حدس یا ثبت موقت نام به‌عنوان هویت حساب.
4. جلوگیری از اجرای درخواست اصلی و ابزارها تا تأیید ذخیره موفق.
5. بازگرداندن نام‌ها از API مرجع حساب و همگام‌سازی با ورودی‌های پروفایل.
6. اعمال گیت مشترک برای تمام دستیارها و مسیرهای مکالمه، بدون bypass.
7. تست کاربر جدید، هر حالت ناقص، کاربر کامل، مهمان، درخواست هم‌زمان، cross-user access، چند Specialist و دستیار جدید.
8. guest identity credential؛
9. JWT/guest auth policy برای attachment access؛
10. conversation ownership check قبل از upload؛
11. content signature validation و quarantine/scanning؛
12. regression tests برای همه موارد.

### Gate 2 — Conversation durability و transaction boundary

1. تعریف مالک authoritative Conversation؛
2. طراحی durable Conversation/Discovery persistence؛
3. تعیین transaction/outbox/inbox و idempotency؛
4. بررسی Prisma/DB و اخذ تأیید جداگانه پیش از migration؛
5. restart/multi-instance tests.

### Gate 3 — Context و Memory

1. جداسازی conversation history از user memory؛
2. account-to-subject resolver و policy adapter؛
3. provenance، confidence، freshness، revision، consent و access؛
4. correction/delete/retention؛
5. retrieval و آزمون عدم نشت میان کاربران.

### Gate 4 — AI Orchestrator و Provider Gateway

1. Specialist Router مستقل؛
2. Task/Capability classification؛
3. Capability Registry و AI Gateway؛
4. Provider adapters و error taxonomy؛
5. health/timeout/retry/circuit breaker/failover؛
6. quality benchmark و privacy gate.

### Gate 5 — Multimodal واقعی

1. document parsing؛
2. image vision/OCR؛
3. audio STT/TTS؛
4. source references و provenance؛
5. unified context و asynchronous lifecycle در صورت نیاز.

### Gate 6 — Knowledge/Retrieval

1. منابع و مجوز؛
2. ingestion/versioning؛
3. indexing/retrieval/reranking؛
4. ACL و source attribution؛
5. prompt-injection defenses و freshness.

### Gate 7 — هفت ماژول محصول

پیاده‌سازی تدریجی و درون Backend TypeScript، بر اساس dependency و پس از Context/Memory:
User Intelligence → Goal Engine → Planning Engine → Task Manager → Progress Intelligence → Adaptive Coach → Conversation Manager.

### Gate 8 — Evaluation/Pilot

E2E، امنیت/حریم خصوصی، کیفیت فارسی و زبان‌های هدف، هزینه، latency، load، reliability، monitoring، rollback و Pilot محدود.

---

## 10. موارد نیازمند تأیید یا اجرای محلی

| مورد | وضعیت | دلیل |
|---|---|---|
| Backend unit/integration test روی HEAD | NOT RUN in this audit | اجرای remote source ممکن نیست |
| Backend build/type-check | NOT RUN in this audit | نیازمند اجرای محلی یا CI |
| Frontend type-check/build | NOT RUN in this audit | فقط نمونه‌برداری source |
| DB migration status و schema واقعی | NOT VERIFIED | نیازمند inspect فقط‌خواندنی DB محلی |
| Provider credential/health/region | NOT VERIFIED | نیازمند secret محلی و درخواست کنترل‌شده |
| Redis connectivity/queue | NOT VERIFIED | وجود سرویس به معنی اتصال Backend نیست |
| Runtime auth/global guards/proxy | PARTIAL | bootstrap و route guards نمونه‌برداری شدند؛ deployment config کامل اجرا نشده |
| Frontend component mounting | NOT VERIFIED | فایل‌های UI نمونه‌برداری شدند، مصرف همه importها کامل نشد |
| Performance/load/security test | NOT RUN | نیازمند محیط آزمون کنترل‌شده |

---

## 11. نتیجه ممیزی

**مرحله اول نقشه راه به سطح ممیزی ایستای کد برای هسته Assistant، Conversation، Discovery، Report Provider، persistence، بخشی از Frontend و CI رسیده است؛ اما هنوز ممیزی Runtime/DB/Provider و اجرای محلی نهایی نشده است.**

مهم‌ترین نتیجه فنی: پایه دامنه Discovery و Conversation قابل حفظ است، اما مسیر عمومی Assistant/Discovery هنوز پاسخ template-based دارد. بنابراین قبل از افزودن ماژول‌های هوشمندی محصول باید امنیت هویت/پیوست، durability و مرز تراکنش مکالمه، Context/Memory و سپس Orchestrator/Provider Gateway تکمیل شوند.

هیچ تغییر اجرایی، API، dependency، Prisma contract، schema، migration، database یا infrastructure در این ممیزی انجام نشده است.

## 12. الحاقیه وضعیت هویت حساب پس از Commit b4fa39b

این الحاقیه، وضعیت بعد از snapshot اولیه این ممیزی را ثبت می‌کند و نباید با یافته‌های قدیمی‌تر آن اشتباه گرفته شود:

- در Commit `b4fa39b4bdd05ae68662660663c69015fd2cf8f6` فیلدهای nullable `User.firstName` و `User.lastName` به Contract افزوده و Migration رسمی آن‌ها ثبت شده است.
- طبق خروجی `prisma migration status` ارائه‌شده توسط کاربر در 2026-12-26، Migration `20261226T1801_add_user_name_fields` و تمام Migrationهای قبلی در دیتابیس توسعه `applied` و وضعیت کلی `Up to date` بوده است.
- این تغییر فقط زیرساخت ذخیره دو فیلد را فراهم می‌کند؛ به‌تنهایی Identity Gate، دریافت اطلاعات در Assistant، پاسخ API یا فرم ویرایش پروفایل را پیاده‌سازی نمی‌کند.
- بررسی سورس در همین مبنا نشان داده `GET /auth/me` هنوز نام‌ها را برنمی‌گرداند، مسیر `UsersService.findOne` داده ساختگی دارد و صفحه پروفایل هنوز فرم ویرایش نام و نام خانوادگی ندارد.
- بنابراین Identity-First Conversation در Runtime فعلاً **NOT IMPLEMENTED** است و باید پیش از فعال‌شدن به‌عنوان Gate مرکزی پیاده‌سازی و با تست‌های بخش 6.1 برنامه اجرایی اثبات شود.

## 13. تاریخچه

| نسخه | تاریخ | شرح |
|---|---|---|
| 1.0 | 2026-12-26 | ممیزی ایستای snapshot 097906d؛ ثبت 17 یافته، وضعیت هشت مرحله، شکاف‌های امنیتی و ترتیب اصلاحات |
| 1.1 | 2026-12-26 | ثبت وضعیت واقعی فیلدهای نام حساب پس از b4fa39b و افزودن Identity-First Conversation به Gate 1 |

## 14. الحاقیه Runtime Identity-First — 2026-12-27

وضعیت بخش 12 این ممیزی مربوط به قبل از پیاده‌سازی Runtime است. PR شماره 16 در شاخه `feat/identity-first-assistant-gate` گیت Backend، احراز هویت اجباری، خواندن و ذخیره DB-backed نام‌ها، API پروفایل و استفاده از نام کوچک در پاسخ نخست را اضافه کرد. اما بازبینی تجربه واقعی رابط پس از همگام‌سازی محلی نشان داد onboarding هویت به‌اشتباه در `IdentityFirstDialog` به شکل فرم/Modal سراسری پیاده شده بود؛ این با الزام مکالمه طبیعی در فضای چت مطابقت نداشت. همچنین retry خودکار در API client، جایگزین دریافت پاسخ در خود مکالمه شده بود.

شاخه اصلاحی `fix/identity-first-chat-conversation` این اختلاف را برطرف می‌کند: حذف `IdentityFirstDialog` و سازوکار انتظار/Retry سراسری، حفظ فقط redirect احراز هویت، preflight پروفایل هنگام انتخاب گفت‌وگو، پرسش نوبتی فقط برای فیلد ناقص در قالب پیام دستیار، دریافت پاسخ از composer عادی و ذخیره فوری هر پاسخ از مسیر احراز‌شده `POST /users/me/identity-answer`. فرم `/profile` برای ویرایش داوطلبانه پروفایل حفظ می‌شود و بخشی از onboarding نیست. Guard با 428 همچنان حفاظت Backend در برابر هر مسیر bypass است. آزمون‌های UsersService و UsersController برای ترتیب فیلدها، اعتبارسنجی پاسخ و مالکیت JWT افزوده شده‌اند.

اصلاح در PR شماره 17 با squash merge در Commit `c4b6602f276819fcd421c603f3f80ca08eeaf0fa` وارد `dev` شد. CI مربوط به PR برای Backend و Frontend موفق بود؛ workflowهای پس از merge هنگام ثبت این الحاقیه در حال اجرا هستند. آزمون زنده PostgreSQL و سناریوی کامل مرورگر پس از همگام‌سازی محلی باقی است. وضعیت اصلاح: **CHAT-NATIVE IMPLEMENTATION MERGED / PR CI PASSED / POST-MERGE CI RUNNING / LOCAL E2E PENDING**. سند اجرایی: `IDENTITY-FIRST-RUNTIME-IMPLEMENTATION-2026-12-27.md`.
