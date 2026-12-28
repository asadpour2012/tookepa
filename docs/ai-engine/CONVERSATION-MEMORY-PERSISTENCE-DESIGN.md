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

- کاربر در 2026-12-27 افزودن مدل‌های Prisma و ساخت migration افزایشی را تأیید کرد؛ این تأیید شامل اجرای migration روی دیتابیس نیست.
- قرارداد Prisma و دو adapter پایدار برای Conversation و Discovery پیاده‌سازی شده‌اند؛ adapterها در Nest ثبت شده‌اند، اما binding پیش‌فرض runtime همچنان InMemory است.
- هیچ migration روی DB اجرا نشده و هیچ دادهٔ واقعی تغییر نکرده است. `apps/backend/migrations/app/refs/db.json` همچنان روی hash پایه `09f27b256d80d8e031bff3f00081c3462503b8b34cdaaf8af7fb977a61eb8fe4` قرار دارد.
- انتخاب Prisma فقط با تنظیم صریح driver ممکن است؛ default هر دو driver برابر `memory` است. انتخاب `prisma` برای هر دو مسیر، وجود keyring معتبر را در زمان راه‌اندازی بررسی می‌کند.

## 9. قرارداد Prisma و migration نهایی

- 10 مدل افزوده شده‌اند: `Conversation`، `ConversationMessage`، `ConversationTurnReceipt`، `DiscoverySession`، `DiscoveryAnswer`، `DiscoveryCommandReceipt`، `AiConsentEvent`، `UserMemoryItem`، `MemoryEvidence` و `ConversationOutbox`.
- Contract storage hash نهایی: `289c0c09b6ea6cfcddc2b95d3c1ac1781b0cf890ed67dd12c5628b65fd4c1dbc`.
- تنها migration نهایی و برنامه‌ریزی‌شده: `apps/backend/migrations/app/20261227T1847_add_conversation_memory_persistence`.
- Migration از hash پایه `09f27b256d80d8e031bff3f00081c3462503b8b34cdaaf8af7fb977a61eb8fe4` به hash نهایی می‌رود و شامل 67 عملیات افزایشی است: 10 جدول، unique/indexها و foreign keyها.
- migration اولیه `20261227T1723` پس از افزودن Expert Knowledge به‌عنوان یک شاخه موازی از همان baseline حذف شد؛ migration نهایی `20261227T1844` تنها migration برنامه‌ریزی‌شده از baseline است و شامل همه مدل‌های مکالمه، حافظه، رضایت و دانش تخصصی است.
- workflow برنامه‌ریزی Prisma، contract emit و migration check را با موفقیت اجرا کرد؛ check نتیجهٔ `All checks passed` داد. پس از تولید migration، workflow طوری اصلاح شد که اگر migration موجودی دقیقاً به contract hash جاری می‌رسد، migration تکراری نسازد.
- workflow فقط contract emit، migration plan در صورت نیاز و migration check اجرا می‌کند؛ هیچ `db migrate`، `db init` یا `db update` اجرا نشده است.

## 10. رمزنگاری و adapterهای پایدار

- `ConversationEncryptionService` از AES-256-GCM با nonce تصادفی 96-bit، authentication tag و AAD وابسته به مالک/مکالمه/رکورد استفاده می‌کند.
- keyring از `CONVERSATION_ENCRYPTION_KEYS` (JSON نسخه→Base64 با کلید 32 بایتی) و `CONVERSATION_ENCRYPTION_ACTIVE_KEY_VERSION` خوانده می‌شود. نبود کلید، نسخهٔ ناشناخته یا کلید با طول نادرست fail-closed است؛ هیچ secret در Git یا DB ذخیره نمی‌شود.
- کلیدهای قدیمی باید تا پایان re-encryption و retention در secret manager باقی بمانند؛ ciphertext نسخهٔ کلید را حمل می‌کند و decrypt از همان نسخه استفاده می‌کند.
- `PrismaConversationStore` پیام، metadata پیوست و receipt را رمز می‌کند؛ commit هر turn در یک transaction شامل Conversation row، دو پیام و receipt انجام می‌شود. row lock، version check و کنترل actor برای receipt replay اضافه شده‌اند.
- `PrismaDiscoverySessionStore` کل aggregate Discovery را با AAD مالک/جلسه رمز می‌کند؛ answer value و attribution و command receipt نیز ciphertext هستند. اجرای orchestrator داخل transaction و row lock انجام می‌شود تا state و receipt با هم commit یا rollback شوند.
- شناسهٔ ذخیره‌شدهٔ DiscoveryAnswer به‌صورت hash مشتق از sessionId و answerId ساخته می‌شود تا commandId کاربر به‌عنوان primary key سراسری DB استفاده نشود؛ ارجاع supersedes نیز به همان شناسهٔ ذخیره‌شده نگاشت می‌شود.
- driverهای runtime: `CONVERSATION_PERSISTENCE_DRIVER=memory|prisma` و `DISCOVERY_PERSISTENCE_DRIVER=memory|prisma`. default هر دو `memory` است؛ انتخاب `prisma` keyring را بررسی می‌کند، اما migration را اجرا یا وجود جدول‌ها را تضمین نمی‌کند.
- `.env.example` فقط نام متغیرها و مقدارهای خالی/ایمن را مستند می‌کند؛ هیچ کلید واقعی ساخته یا ثبت نشده است.

## 11. شواهد اعتبارسنجی

- Backend validation روی push (run ID `52145730966`) و PR validation (run ID `52145736111`) موفق شدند: 48 فایل تست passed، 1 skipped؛ 424 تست passed، 9 skipped؛ identity benchmark، syntax checks و backend build موفق.
- Frontend validation روی PR (run ID `52145736113`) موفق شد: i18n check، type-check و build موفق.
- Prisma planning workflow #10 (run ID `52144976595`) contract emit و migration check را با موفقیت اجرا کرد؛ migration نهایی همان contract hash فعلی را پوشش می‌دهد.
- آزمون‌های adapter در این مرحله unit/mock هستند؛ هنوز PostgreSQL integration، restart و multi-worker stress tests اجرا نشده‌اند.

## 12. موارد باقی‌مانده پیش از فعال‌سازی

1. اجرای migration نهایی روی محیط هدف فقط پس از مجوز مستقل و بازبینی DDL.
2. اجرای integration tests روی PostgreSQL واقعی، شامل restart، دو backend instance، concurrent turns، rollback و duplicate command.
3. Conversation: رزرو idempotency پیش از اجرای handler/Provider هنوز لازم است؛ row lock و version check جلوی lost update را می‌گیرند، اما exactly-once برای side effect پیش از commit را تضمین نمی‌کنند. outbox/command claim باید این شکاف را ببندد.
4. Discovery: adapter تراکنشی پیاده‌سازی شده، اما تا اجرای PostgreSQL integration و restart tests به‌صورت پیش‌فرض فعال نمی‌شود.
5. User Memory: مدل‌های DB تعریف شده‌اند، ولی repository/service برای candidate، confirmation، correction، expiry، provenance و deletion هنوز تکمیل نشده است.
6. Consent: مدل audit event تعریف شده، ولی writer، policy-version lifecycle، revoke flow و enforcement پایدار هنوز کامل نیست؛ consent فعلی در UI per-turn است.
7. Retention، حذف کامل Conversation و مشتقات، export داده و کلیدگردانی عملیاتی باید طراحی و آزمون شوند.
8. multimodal واقعی، پردازش باینری attachment و اتصال provider هنوز خارج از این workstream هستند؛ این adapterها صرفاً metadata پیوست را رمز می‌کنند.
9. تست واقعی AvalAI/GapGPT و کیفیت پاسخ در چهار locale هنوز انجام نشده؛ provider flags همچنان غیرفعال‌اند.

**نتیجه:** مدل‌ها، migration افزایشی و adapterهای رمزنگاری‌شدهٔ Conversation و Discovery در شاخه Feature موجودند؛ اما runtime عمداً روی InMemory باقی مانده و migration اجرا نشده است. این مرحله را نباید به‌عنوان فعال شدن حافظهٔ پایدار در production معرفی کرد.


## 13. الحاقیه اجرایی: رزرو فرمان، checkpoint نتیجه و Outbox (2026-12-27)

این بخش وضعیت اجرایی جدید را بر بندهای قدیمی‌تر بخش 12 مقدم می‌داند:

- `ConversationCore` پیش از اجرای handler از `ConversationStore.reserveTurn` استفاده می‌کند. در adapter Prisma، رکورد reservation فرمان و یک turn-lock یکتا برای کل Conversation در `ConversationOutbox` نگهداری می‌شوند؛ بنابراین هم command تکراری و هم دو command متفاوت روی یک مکالمه از اجرای هم‌زمان جلوگیری می‌شوند.
- fingerprint درخواست و token رزرو فقط به‌شکل hash در payload ذخیره می‌شوند؛ متن پیام، پیوست یا پاسخ خام در payload رزرو قرار نمی‌گیرد.
- پس از اجرای موفق handler، نتیجه کامل turn قبل از commit نهایی با AES-256-GCM و AAD مالک/Conversation/command در یک رکورد `conversation.turn.prepared.v1` checkpoint می‌شود. در retry پس از توقف process، اگر checkpoint موجود و fingerprint مطابق باشد، handler و فراخوانی مدل دوباره اجرا نمی‌شوند.
- commit نهایی در یک transaction، Conversation version و transcript رمزنگاری‌شده، receipt رمزنگاری‌شده، وضعیت COMPLETED رزرو command و رویداد حداقلی `conversation.turn.committed.v1` را ثبت می‌کند. turn-lock در همان transaction آزاد می‌شود.
- در شکست handler یا commit، reservation آزاد می‌شود اما prepared result باقی می‌ماند تا retry بتواند آن را بازیابی کند. InMemory adapter نیز قرارداد مشابه را برای رفتار تستی پیاده می‌کند، ولی durability آن فقط در همان process است.
- lease پیش‌فرض پنج دقیقه است. در صورت توقف worker، پس از انقضای lease امکان reclaim وجود دارد؛ اما اگر process پس از دریافت پاسخ Provider و پیش از ذخیره prepared checkpoint از بین برود، درخواست مدل ممکن است تکرار شود. بنابراین این سازوکار exactly-once برای فراخوانی خارجی تضمین نمی‌کند؛ heartbeat/lease renewal و پشتیبانی idempotency در Provider یا checkpoint قابل‌بازیابی قبل از این پنجره همچنان نیازمند بررسی‌اند.
- Discovery durable adapter اکنون در ایجاد جلسه، اگر Conversation shell از قبل توسط command reservation ساخته شده باشد، همان رکورد را با کنترل مالکیت به‌روزرسانی می‌کند و رکورد تکراری نمی‌سازد.
- از جدول و enum موجود استفاده شده است؛ هیچ مدل Prisma، contract hash یا migration جدیدی به‌خاطر این تغییر لازم نشد.
- migration موازی `20261227T1723` که از همان baseline با contract قدیمی‌تر ساخته شده بود، به‌همراه snapshot متناظر حذف شد تا گراف migration شاخه‌ای نشود. migration نهایی `20261227T1844` شامل 83 عملیات افزایشی برای 12 جدول است؛ Prisma planning و `migration check` روی این طرح موفق شدند.
- Backend CI روی commit `d264597614e531cf15bac95c4b85d67da91bc6e7` موفق شد: 48 فایل تست passed، 1 skipped؛ 430 تست passed، 9 skipped؛ identity benchmark، syntax checks و backend build موفق. Frontend validation نیز روی head جاری موفق شد.

### وضعیت اصلاح‌شده موارد باقی‌مانده

1. PostgreSQL integration با دو connection/worker، race ساخت Conversation، claim هم‌زمان، lease expiry/reclaim، prepared-result recovery، rollback و replay هنوز اجرا نشده است؛ unit/mock به‌تنهایی اثبات کافی نیست.
2. heartbeat برای handler طولانی، تنظیم lease با timeout Provider و آزمون از دست رفتن worker باقی است.
3. dispatcher عمومی برای رویدادهای PENDING با claim اتمیک، retry/backoff، dead-letter و observability هنوز پیاده‌سازی نشده؛ رویداد commit فعلاً durable ثبت می‌شود.
4. migration روی محیط هدف و cutover از InMemory نیازمند مجوز جداگانه و آزمون PostgreSQL است.
5. User Memory CRUD/lifecycle، consent audit/revocation/enforcement، retention و deletion/export کامل، multimodal واقعی، provider live evaluation و E2E کامل همچنان باز هستند.

**مرز ادعا:** reservation و prepared-result recovery اکنون در کد وجود دارند و unit/mock CI را گذرانده‌اند؛ اما تا قبل از PostgreSQL integration، اجرای واقعی چند worker و live provider evaluation، نمی‌توان آن‌ها را در production اثبات‌شده یا exactly-once معرفی کرد.


## 14. الحاقیه اجرایی: Memory lifecycle و Consent audit (2026-12-27)

- `UserMemoryService` اکنون API lifecycle حافظهٔ رمزنگاری‌شده را پیاده می‌کند: candidate، list/export، confirm، correct، reject، delete تکی، delete-all و expiry.
- هیچ memory از transcript به‌صورت خودکار ساخته یا تأیید نمی‌شود. candidate فقط با درخواست صریح کاربر ایجاد می‌شود؛ پس از تأیید کاربر status برابر CONFIRMED می‌شود. اصلاح، item را به CANDIDATE برمی‌گرداند تا دوباره تأیید شود.
- دسته‌های حافظه محدود به INTEREST، STRENGTH، GOAL، PREFERENCE، LEARNING_CONTEXT و GROWTH_CONTEXT هستند. sensitivity بر اساس دسته LOW/MEDIUM تعیین می‌شود. الگوهای آشکار داده هویتی/حساس/مرتبط با کودک از ایجاد یا اصلاح candidate جلوگیری می‌کنند؛ این کنترل کامل یا تضمین کشف PII نیست.
- محتوا با AES-256-GCM و AAD مالک/آیتم رمز می‌شود. MemoryEvidence منشأ candidate، تأیید، اصلاح، رد، حذف و انقضا را بدون متن خام ثبت می‌کند. رد/حذف/انقضا ciphertext محتوا را با متن خالی جایگزین می‌کند؛ حذف همه آیتم‌های فعال در یک transaction انجام می‌شود.
- candidate retention برابر ۷ روز و confirmed retention برابر ۱۸۰ روز است. sweep انقضا فعلاً هنگام list یا context read اجرا می‌شود؛ worker زمان‌بندی‌شدهٔ مستقل هنوز وجود ندارد.
- endpointهای احراز هویت‌شده در Assistant برای list/create/confirm/correct/reject/delete/delete-all اضافه شده‌اند. actor همیشه از JWT استخراج می‌شود. `USER_MEMORY_ENABLED=false` پیش‌فرض است.
- فقط memoryهای CONFIRMED به context تبدیل می‌شوند؛ این context صرفاً در مسیر local loopback به system prompt افزوده می‌شود و در مسیر Provider بیرونی یا Discovery استفاده نمی‌شود. این جداسازی در unit test پوشش داده شده است.
- `AiConsentService` رویداد GRANTED برای رضایت صریح هر turn و REVOKED برای ثبت درخواست لغو را در `AiConsentEvent` می‌نویسد. این رویدادها هیچ محتوای پیام را ذخیره نمی‌کنند. per-turn checkbox همچنان شرط هر درخواست خارجی است؛ رویداد GRANTED رضایت دائمی ایجاد نمی‌کند.
- `AI_CONSENT_AUDIT_ENABLED=false` پیش‌فرض است؛ اگر روشن شود و جدول persistence آماده نباشد، write خطا می‌دهد و مسیر درخواست fail-closed می‌ماند.
- هیچ تغییر schema یا migration برای این دو سرویس لازم نشد؛ از مدل‌های موجود در contract استفاده می‌کنند. Migration همچنان روی DB اعمال نشده و driverهای Conversation/Discovery و feature flagهای Memory/Consent در حالت امن پیش‌فرض باقی مانده‌اند.

### Release Gateهای باز Memory/Consent

1. PostgreSQL integration برای Memory CRUD، transaction rollback، owner isolation، key rotation، expiry، deletion و audit eventها.
2. UI مدیریت حافظه و صفحه/تنظیمات مشاهده و ثبت revoke؛ فعلاً APIها آماده‌اند.
3. expiry worker، retention/deletion policy برای evidence و ciphertext و حذف کامل داده از تمام مشتقات.
4. consent status/read API و اتصال به settings؛ فعلاً فقط event writer و revoke-event endpoint وجود دارد.
5. E2E با حساب synthetic برای اثبات اینکه حافظه فقط به loopback می‌رود و هر درخواست Provider همچنان consent صریح همان نوبت را لازم دارد.

**مرز ادعا:** backend lifecycle و endpointها در شاخه Feature پیاده شده‌اند؛ تا اعمال migration، فعال‌سازی flagها و PostgreSQL/E2E validation، حافظه یا audit پایدار را نباید در محیط عملیاتی فعال‌شده معرفی کرد.


## 15. الحاقیه اجرایی: heartbeat، dispatcher و consent enforcement (2026-12-27)

- lease فرمان/turn-lock اکنون با heartbeat هر ۱۰۰ ثانیه و lease پیش‌فرض پنج‌دقیقه‌ای تمدید می‌شود. شکست renewal به‌صورت fail-closed مدیریت می‌شود؛ commit بدون مالکیت معتبر مجاز نیست.
- `ConversationOutboxDispatcher` به شکل pull-based ثبت شده است. `PrismaConversationStore` رویدادهای committed را با lease/token claim می‌کند؛ شکست publisher با exponential backoff و سقف retry مدیریت می‌شود و پس از رسیدن به سقف به FAILED/dead-letter می‌رود. token claim از payload عمومی حذف می‌شود.
- Dispatcher به publisher مشخص نیاز دارد و queue/webhook یا worker خودکار به‌صورت ضمنی فعال نشده است. eventها تا زمانی که publisher مجاز inject و dispatch اجرا نکند در Outbox باقی می‌مانند.
- ثبت consent اکنون بخشی از preflight مسیر Provider است: پیام باید non-sensitive/eligible باشد، کاربر همان نوبت checkbox را فعال کرده باشد، نقش حساب مجاز باشد و ثبت موفق GRANTED در AiConsentEvent انجام شود. در صورت خاموش بودن audit یا شکست DB write، Provider اصلاً فراخوانی نمی‌شود. `AI_CONSENT_AUDIT_ENABLED=false` پیش‌فرض است.
- Memory UI در MessagesWorkspace برای fa/en/ar/zh افزوده شده است. UI و API هر دو feature flag مستقل دارند؛ فعال‌سازی فقط پس از migration apply و keyring provisioning مجاز است.
- Backend CI در head `60c4aebaa33c5f9f380f22636f8ed04778724960` موفق شد: 51 test files passed، 1 skipped؛ 464 tests passed، 9 skipped؛ build موفق. Frontend i18n/type-check/build نیز موفق شد.

### Release Gateهای باقی‌مانده

1. PostgreSQL integration چند worker برای lock/heartbeat/outbox/dispatcher و بازیابی restart؛ unit/mock کافی نیست.
2. worker زمان‌بندی‌شده و publisher/consumer واقعی برای committed events.
3. UI مدیریت consent و status، همراه با تست revoke و policy version.
4. فعال‌سازی feature flagهای Memory/Consent و Prisma drivers پس از migration apply و آزمون محیط هدف.
5. پردازش واقعی PDF/Office، OCR/Vision و ASR/TTS محلی.
6. live provider smoke/quality، failover، safety/red-team و E2E کامل.


## 16. الحاقیه اجرایی: multimodal محلی و PostgreSQL integration (2026-12-27)

- attachment path و access token فقط در کنترلر و زمان اجرای درخواست باقی می‌مانند؛ هیچ path/token به Conversation metadata، receipt یا Provider بیرونی منتقل نمی‌شود.
- TXT/CSV به متن محدود، تصویر JPEG/PNG/WebP به payload تصویری مدل loopback، و audio به transcript از endpoint سازگار با Whisper روی loopback تبدیل می‌شود.
- `ASSISTANT_LOCAL_ASR_ENABLED=false` پیش‌فرض است؛ endpoint ASR فقط loopback را می‌پذیرد و timeout/size limit دارد. مدل محلی Vision نیز باید capability تصویر واقعی داشته باشد؛ شکست مدل به Provider بیرونی failover نمی‌کند.
- PDF/DOCX/XLSX فعلاً پشتیبانی نمی‌شوند و به‌صورت واضح رد می‌شوند. Discovery نیز پیوست را تحلیل نمی‌کند. هیچ attachment به Provider بیرونی ارسال نمی‌شود.
- workflow PostgreSQL integration با service container نسخه 15 و database ثابت `tookepa_integration_test` اجرا می‌شود. script guard دارد و به URL غیر-loopback یا database name متفاوت از تست اجازه نمی‌دهد؛ migration operationها فقط روی DB disposable CI اجرا می‌شوند، نه روی دیتابیس توسعه/تولید کاربر.
- Integration run `52151301326` موفق شد: 9 تست واقعی PostgreSQL شامل concurrency، recovery، lease expiry، stale heartbeat، rollback، ownership، consent audit و Discovery store.
- Backend run `52151301385` موفق: 53 test files passed، 2 skipped؛ 479 tests passed، 18 skipped؛ build موفق.
- Frontend run `52150437811` موفق: i18n/type-check/build.

### Release Gateهای باز

1. اعمال migration و cutover در DB هدف با مجوز مستقل؛ feature flags و Prisma drivers فعلاً در وضعیت امن خاموش/default memory هستند.
2. PDF/Office extraction، live local vision و ASR.
3. PostgreSQL stress/restart و worker/publisher واقعی برای outbox.
4. E2E کامل frontend/backend برای Memory، Consent، Discovery و attachment handling.
5. live provider smoke/quality، Specialist Routing/Expert Knowledge و safety/red-team.
