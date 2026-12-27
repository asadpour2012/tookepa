# طرح طراحی ذخیره‌سازی پایدار مکالمه، Context و Memory

- شناسه: TKP-AI-PERSIST-001
- نسخه: 0.2
- تاریخ: 2026-12-27
- وضعیت: **طرح مصوب برای افزودن قرارداد و migration افزایشی؛ اجرای migration روی دیتابیس نیازمند مجوز جداگانه است**
- شاخه بررسی: `feature/conversational-intelligence-core`
- مبنای کد: `59f89e6071b6307b2912b4f2b0b2559eb8f12a92`

> این سند مبنای پیاده‌سازی قرارداد و migration افزایشی در شاخه Feature است. تأیید کاربر در 2026-12-27 فقط افزودن مدل‌ها و ساخت migration را مجاز می‌کند؛ اجرای migration روی هر دیتابیس، cutover به adapter پایدار و فعال‌سازی Memory همچنان خارج از این مجوز است.

## 1. یافته‌های ممیزی

| بخش | وضعیت فعلی مشاهده‌شده | پیامد |
|---|---|---|
| Conversation | `ConversationModule`، `ConversationCore` را به `InMemoryConversationStore` متصل می‌کند | پیام‌ها و receiptها با restart از بین می‌روند |
| قفل مکالمه | `ConversationCore` از `Map` و Promise lock در همان process استفاده می‌کند | هماهنگی چند instance وجود ندارد |
| Discovery | `DiscoverySessionRepository` از `Map`، `AsyncLocalStorage` و lock محلی استفاده می‌کند | session، answer و receipt durable نیستند |
| قرارداد Prisma | `User`، `ChildProfile`، `Assessment`، `Report`، `Wallet` و مدل‌های دیگر وجود دارند؛ Conversation/Message/Memory/AI Consent وجود ندارد | adapter پایدار فعلی را نمی‌توان بدون طراحی مدل داده ساخت |
| Consent | رضایت ارسال پیام عمومی به Provider در حال حاضر per-turn است | نسخه سیاست، زمان، scope و revoke به شکل durable/auditable ثبت نمی‌شود |
| Memory | مخزن پایدار و مدل مستقل حافظه کاربر وجود ندارد | transcript نباید به‌اشتباه حافظه بلندمدت تلقی شود |
| Attachments | معماری فایل در اسناد جداگانه P747/P748 تعریف شده است | metadata و lifecycle فایل باید با Conversation مرتبط شوند، نه اینکه باینری در رکورد Message ذخیره شود |

## 2. اصول طراحی غیرقابل‌مذاکره

1. **مالکیت:** هر Conversation فقط یک مالک احراز‌شده دارد؛ تمام queryها باید با `ownerId` و مجوز سمت سرور محدود شوند.
2. **تفکیک داده:** transcript، Discovery state، User Memory، AI Hypothesis، Expert Knowledge و Consent موجودیت‌های جدا هستند.
3. **منبع حقیقت:** پاسخ‌های خام کاربر با provenance و نسخه نگهداری می‌شوند؛ مدل حق تبدیل برداشت احتمالی خود به واقعیت قطعی را ندارد.
4. **کمینه‌سازی:** برای هر درخواست فقط context لازم بازیابی می‌شود؛ ارسال کل transcript ممنوع است.
5. **حریم خصوصی:** داده‌های هویتی/حساس و داده‌های افراد زیر ۱۸ سال به Provider بیرونی ارسال نمی‌شوند. این محدودیت مستقل از consent است.
6. **رضایت قابل پس‌گرفتن:** consent باید به policy version، task، provider، locale و data class متصل و قابل revoke باشد.
7. **اصلاح و حذف:** اصلاح پاسخ، supersede/version ایجاد می‌کند؛ حذف Memory و Conversation باید provenance و مشتقات مربوط را نیز پوشش دهد.
8. **اتمی‌بودن:** پیام، تغییر state، answer و idempotency receipt باید در یک transaction سازگار commit شوند.
9. **مقیاس‌پذیری:** concurrency با optimistic version و unique constraints در دیتابیس کنترل شود، نه lock process-local.
10. **عدم ثبت Secret:** کلید Provider، متن خام prompt در telemetry و credential در DB/log ثبت نمی‌شوند.

## 3. مدل مفهومی پیشنهادی

این نام‌ها و فیلدها **پیشنهاد طراحی** هستند؛ قرارداد نهایی باید با Prisma ORM 8، conventions فعلی Tookepa و snapshot/migrationهای واقعی تطبیق داده شود.

### 3.1 Conversation

- شناسه، `ownerId`، locale، status، specialistId، version، createdAt، updatedAt و archivedAt.
- relation به Message، TurnReceipt و در صورت وجود یک DiscoverySession.
- unique/ownership index برای بازیابی فقط توسط مالک.
- حذف یا archive مکالمه نباید Wallet، Assessment یا داده مالی را تغییر دهد.

### 3.2 ConversationMessage

- شناسه، `conversationId`، sequence، role، content، locale، createdAt و metadata محدود.
- unique روی `(conversationId, sequence)`.
- محتوا در لایه ذخیره‌سازی با رمزنگاری application-level و key version نگهداری شود؛ کلید خارج از Git و خارج از DB در Secret Manager/KMS باشد.
- پیوست‌ها فقط با reference به metadata امن فایل متصل شوند؛ باینری در JSON پیام ذخیره نشود.
- system prompt، provider secret و chain-of-thought در transcript کاربر ذخیره نشوند.

### 3.3 ConversationTurnReceipt

- `conversationId`، `commandId`، requestFingerprint، responseSnapshot، createdAt.
- unique روی `(conversationId, commandId)`.
- fingerprint باید canonical و مستقل از ترتیب propertyها باشد.
- receipt برای replay idempotent است؛ درخواست با commandId یکسان و payload متفاوت باید conflict بدهد.
- responseSnapshot در صورت داشتن محتوای شخصی، همان سطح رمزنگاری Message را رعایت کند.

### 3.4 DiscoverySession و DiscoveryAnswer

- Session: conversationId، respondentId، subjectId، stage، status، summaryReview، version و timestamps.
- Answer: questionId، status، value، sourceType، validity، revision، supersedesId، actorId، respondentId، subjectId و recordedAt.
- unique/idempotency و indexهای session/question/validity برای بازیابی نسخه جاری.
- `subjectId` در جریان عادی از صاحب حساب احراز‌شده تعیین می‌شود؛ مدل نمی‌تواند آن را انتخاب یا تغییر دهد.
- داده پاسخ باید از state ماشین عبور کند؛ متن مدل به‌تنهایی مجاز به mutation نیست.
- authorization شخص ثالث در نسخه فعلی مسیر Discovery فعال نیست؛ اگر در آینده محصول آن را مجاز کرد، مدل مجوز و رضایت مستقل لازم خواهد بود.

### 3.5 AI Consent Event

- userId، scope، task، providerId، locale، dataClass، policyVersion، decision، grantedAt/revokedAt و source.
- رویدادهای consent به‌صورت append-only ثبت شوند؛ revoke با event جدید انجام شود، نه پاک‌کردن تاریخچه.
- consent کلی جایگزین consent آگاهانه برای ارسال هر turn نیست؛ تصمیم نهایی هر turn باید با eligibility/privacy policy دوباره ارزیابی شود.
- role، سن/وضعیت حساب و data classification مستقل از consent بررسی می‌شوند.

### 3.6 UserMemoryItem و MemoryEvidence

- MemoryItem: userId، category، encryptedContent، sensitivity، status، confidence، createdAt، updatedAt، expiresAt، confirmedAt و deletedAt.
- Evidence: memoryItemId، conversationMessageId، provenance و source timestamp.
- فقط اطلاعات پایدار و مفید با منبع مشخص قابل candidate شدن هستند؛ ثبت خودکار برداشت مدل به‌عنوان fact ممنوع است.
- Memory حساس، اطلاعات هویتی، سلامت، مالی، سیاسی/مذهبی و داده مربوط به اشخاص ثالث نباید بدون سیاست مستقل و مجوز معتبر ذخیره شود.
- Memory candidate تا تأیید کاربر fact محسوب نمی‌شود. اصلاح/رد/حذف باید به evidence و مشتقات نیز propagate شود.
- سیاست مخصوص حساب‌های زیر ۱۸ سال و بررسی حقوقی/محصولی پیش از فعال‌سازی الزامی است.

### 3.7 ConversationOutbox (در صورت نیاز به پردازش ناهمگام)

- eventId، conversationId، commandId، eventType، payload محدود، status، attempts، availableAt و createdAt.
- برای کارهای ناهمگام و قابل retry استفاده شود؛ payload حاوی Secret یا prompt کامل نباشد.
- پردازش‌کننده باید idempotent باشد و خطای نهایی را قابل مشاهده کند.

## 4. مرزهای transaction و concurrency

1. transaction کوتاه برای ایجاد/رزرو turn و ثبت وضعیت `PENDING`؛ هیچ درخواست شبکه‌ای Provider داخل transaction باز دیتابیس اجرا نشود.
2. تولید پاسخ خارج از transaction با deadline و idempotency key انجام شود.
3. transaction دوم با optimistic `expectedVersion` پیام‌ها، پاسخ، state و receipt را نهایی کند.
4. اگر version تغییر کرده باشد، نتیجه قدیمی نباید state جدید را overwrite کند؛ turn باید conflict/reconcile شود.
5. ایجاد DiscoveryAnswer و تغییر stage باید atomic باشند.
6. receipt، retry و replay باید پس از restart و روی دو instance هم رفتار یکسان داشته باشند.
7. side effectهای جانبی از outbox استفاده کنند؛ failover فقط به Provider تأییدشده برای همان task/locale/data class مجاز است.

## 5. مهاجرت و rollout پیشنهادی

1. **تأیید طراحی:** بازبینی مدل‌ها، data classification، retention، consent و مالکیت؛ هنوز هیچ تغییری اعمال نشود.
2. **تطبیق قرارداد:** بررسی کامل `contract.prisma`، migrationهای app، snapshotها و وضعیت واقعی DB؛ هیچ migration موجودی بازنویسی نشود.
3. **Migration افزایشی:** فقط پس از تأیید مستقل، مدل‌ها و indexهای جدید اضافه شوند؛ حذف/rename مدل‌های فعلی در scope این کار نیست.
4. **Adapterها:** پیاده‌سازی `PrismaConversationStore` و `PrismaDiscoverySessionStore` با transaction واقعی و optimistic concurrency.
5. **آزمون:** restart، دو instance، duplicate command، conflict، actor mismatch، rollback، deletion، revoke consent و access isolation.
6. **Cutover کنترل‌شده:** تغییر binding از InMemory به Prisma فقط پس از عبور تست‌ها و بررسی migration؛ مخزن in-memory صرفاً برای تست باقی بماند.
7. **فعال‌سازی Memory:** جدا از Conversation persistence و فقط پس از تعریف retention، confirmation UX، provenance و deletion workflow.

## 6. آزمون‌های الزامی پیش از پذیرش

- دوام Conversation/Discovery پس از restart.
- isolation بین دو user و رد actor mismatch.
- atomicity پیام + answer + stage + receipt.
- replay همان command و conflict برای payload متفاوت.
- optimistic concurrency بین دو instance.
- حفظ پاسخ superseded و provenance پاسخ جدید.
- revoke فوری consent و عدم استفاده از consent قدیمی.
- عدم ارسال پیام‌های حساس/نوجوانان حتی با consent.
- حذف Conversation و مشتقات مرتبط بدون آسیب به داده‌های مالی/Assessment.
- Memory فقط با provenance و تأیید؛ correction/deletion کامل.
- عدم ذخیره prompt، Secret یا متن شخصی در telemetry.

## 7. تصمیم‌هایی که قبل از migration باید جداگانه تأیید شوند

- retention دوره‌ای Conversation، فایل‌ها و Memory و مبنای حذف.
- رمزنگاری application-level و KMS/کلیدهای محیط.
- scope دقیق consent و UX revoke.
- سیاست Memory برای نوجوانان و حساب‌های STUDENT.
- مجوز و فرآیند شخص ثالث؛ در نسخه فعلی خارج از scope.
- اینکه Conversation حذف‌شده چه اثری بر Memoryهای مشتق‌شده داشته باشد.
- سیاست export/download داده کاربر.

## 8. وضعیت اجرا

- این سند مبنای معماری مصوب است و در 2026-12-27 کاربر افزودن مدل‌ها و ساخت migration افزایشی را جداگانه تأیید کرده است.
- قرارداد Prisma و migration برنامه‌ریزی‌شده ایجاد شده‌اند؛ هیچ migration روی DB اجرا نشده و هیچ داده واقعی تغییر نکرده است.
- **حافظه پایدار در runtime هنوز تکمیل نیست**: ConversationStore و DiscoverySessionStore همچنان InMemory هستند و adapterهای رمزنگاری‌شده/transactional باید پیش از cutover پیاده‌سازی و آزمون شوند.
## 9. اجرای مصوبه (2026-12-27)
- کاربر افزودن مدل‌های پایدار Prisma و ساخت migration افزایشی را تأیید کرد.
- مدل‌های Conversation، ConversationMessage، ConversationTurnReceipt، DiscoverySession، DiscoveryAnswer، AiConsentEvent، UserMemoryItem، MemoryEvidence و ConversationOutbox به قرارداد apps/backend/src/prisma/contract.prisma افزوده شدند؛ enumهای lifecycle و status نیز تعریف شدند.
- محتوای پیام، snapshot پاسخ و مقدار Discovery و Memory به‌صورت فیلدهای ciphertext همراه با key version طراحی شده‌اند؛ کلید رمزنگاری نباید در DB یا Git نگهداری شود.
- رابطه‌های مالکیت به User و Conversation با foreign keys تعریف شده‌اند؛ unique/indexهای idempotency، sequence، owner، session، status و retention نیز در قرارداد لحاظ شده‌اند.
- contract emit در اولین CI سه default مربوط به Json را با syntax نادرست گزارش کرد. آن‌ها به literalهای typed یعنی json`[]` و json`{}` تغییر یافتند. اجرای دوم برای تأیید syntax و planning در حال انجام است.
- workflow فقط contract emit، migration plan و migration check را اجرا می‌کند. هیچ دستور db migrate، db init، db update یا اتصال واقعی دیتابیس در آن وجود ندارد.
- پس از تولید، باید migration و DDL preview بازبینی شود؛ این مصوبه به معنی مجوز اجرای آن روی دیتابیس توسعه یا production نیست.
- adapterهای durable و cutover از InMemory به Prisma مرحله‌ای جدا هستند و تا تکمیل encryption service، transaction/optimistic concurrency و آزمون‌های isolation/restart فعال نمی‌شوند.
## 10. نتیجه قرارداد و migration افزایشی (2026-12-27)
- Contract hash: 0607cea851062708bf065b54fae6b9b1a84b7a09f8950cf7e3c825a8f9a7d8ab.
- Migration: apps/backend/migrations/app/20261227T1709_add_conversation_memory_persistence.
- زنجیره از contract hash `09f27b256d80d8e031bff3f00081c3462503b8b34cdaaf8af7fb977a61eb8fe4` به contract hash جدید می‌رود.
- Prisma ORM برنامه‌ریزی 62 operation افزایشی شامل 9 جدول، enum/check constraints، unique constraints، indexها و foreign keyها تولید کرد.
- `ConversationMessage` متن و metadata پیوست را در دو فیلد ciphertext نگه می‌دارد؛ مقدار خام پیوست و metadata عمومی در ستون JSON plaintext ذخیره نمی‌شود.
- `ConversationTurnReceipt`، `DiscoveryAnswer` و `UserMemoryItem` نیز برای محتوای حساس ciphertext و key version دارند؛ کلیدها در خارج از DB و Git باقی می‌مانند.
- `npx prisma contract emit` موفق؛ `npx prisma migration plan` موفق؛ `npx prisma migration check` موفق (`All checks passed`).
- workflow برنامه‌ریزی فقط contract emit، migration plan و migration check اجرا کرد و هیچ `db migrate`/`db init`/`db update` انجام نداد. `apps/backend/migrations/app/refs/db.json` دست‌نخورده باقی مانده است.
- این migration صرفاً روی شاخه Feature ثبت شده و برای اجرا روی dev/staging/production نیازمند مجوز جداگانه است.
- Backend validation #554 (run ID: 52142900460) روی head `f82b13b9e8888842d3a5a727ec34da7d8f67bc11` موفق شد: 43 فایل تست passed، 1 skipped؛ 405 تست passed، 9 skipped؛ identity benchmark، syntax checks و backend build موفق.
- Prisma migration planning workflow #5 (run ID: 52142649510) نیز موفق شد؛ 62 operation تولید شد و migration check همه integrity checks را گذراند.
## 11. پیاده‌سازی لایهٔ رمزنگاری و Conversation store (2026-12-27)
- `ConversationEncryptionService` با AES-256-GCM، nonce تصادفی 96-bit، authentication tag و AAD وابسته به owner/conversation/record پیاده‌سازی شد.
- keyring از `CONVERSATION_ENCRYPTION_KEYS` (JSON شامل نسخه→کلید Base64 با طول دقیق 32 بایت) و `CONVERSATION_ENCRYPTION_ACTIVE_KEY_VERSION` خوانده می‌شود. نبود کلید، نسخه ناشناخته یا قالب نامعتبر fail-closed است؛ هیچ کلیدی در کد یا DB قرار ندارد.
- decrypt نسخهٔ ذخیره‌شده را انتخاب می‌کند تا rotation تدریجی ممکن باشد؛ کلیدهای قدیمی تا پایان re-encryption/retention باید در secret manager نگهداری شوند.
- آزمون‌های رمزنگاری، دستکاری ciphertext، AAD/مالک اشتباه، nonce مستقل، key rotation و fail-closed افزوده شدند.
- `PrismaConversationStore` اضافه شد: ذخیرهٔ پیام‌ها، attachment metadata و receipt به‌صورت ciphertext؛ خواندن/رمزگشایی با AAD؛ transaction اتمی برای Conversation row، دو پیام و idempotency receipt؛ row lock و version check.
- خواندن receipt اکنون actorId را نیز کنترل می‌کند تا مسیر replay پیش از بررسی مالکیت نتواند پاسخ مکالمهٔ کاربر دیگر را افشا کند.
- adapter و encryption service در `ConversationModule` ثبت شده‌اند، اما `ConversationStore` همچنان به `InMemoryConversationStore` متصل است. هیچ cutover یا فعال‌سازی runtime رخ نداده است.
- `DiscoverySessionRepository` همچنان synchronous و process-local است؛ durable Discovery adapter نیازمند تبدیل پورت و کل orchestrator/engine به async transaction-aware contract است و در این مرحله هنوز انجام نشده.
- key variables فقط در `.env.example` به‌صورت خالی مستند شده‌اند؛ هیچ secret واقعی ایجاد یا ثبت نشده است.
- `PrismaConversationStore` هنوز به token اصلی bind نشده است؛ در نبود کلید عملیاتی و تست integration با PostgreSQL، فعال کردن آن در runtime ناامن است. provider صرفاً در Nest module ثبت شده و قابل تزریق مستقیم برای آزمون/گام بعد است.
- row lock و version check مانع lost update در commitهای هم‌زمان روی conversation موجود می‌شوند؛ با این حال دو worker ممکن است پیش از commit هر دو handler/LLM را اجرا کنند. exactly-once برای side effectهای قبل از commit هنوز تضمین نشده و به command reservation/outbox یا اجرای handler پس از claim تراکنشی نیاز دارد.
- این سرویس فعلاً فقط ConversationMessage، attachment metadata و ConversationTurnReceipt را رمز می‌کند. رمزنگاری DiscoveryAnswer، MemoryItem، consent/audit و retention/deletion workflows هنوز پیاده‌سازی نشده‌اند.
- `PrismaConversationStore` از transaction API و row lock مطابق الگوی موجود OTP استفاده می‌کند؛ تست‌های unit/mock جایگزین integration test با PostgreSQL و restart/multi-worker test نیستند.
