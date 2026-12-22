# Tookepa — Database State & Schema Evolution Register

> **نوع سند:** مرجع دائمی وضعیت دیتابیس، مدل‌های داده، روابط، قراردادها و تاریخچه تغییرات
> **مسیر:** `TOOKEPA_DATABASE_STATE.md` در ریشه Repository
> **آخرین ممیزی ثبت‌شده:** 2026-12-22
> **شاخه بررسی‌شده:** `dev`
> **HEAD هنگام ایجاد سند:** `0e729a68ac3c58f3db91164efc84e19a8cc38da1`
> **وضعیت:** مرجع اولیه ایجاد شده؛ تغییرات بعدی باید در همین سند ثبت شوند.

---

## 1. هدف و قانون اصلی نگهداری

این فایل مرجع اصلی و پایدار وضعیت دیتابیس Tookepa است.

هدف آن جلوگیری از:
- بررسی مکرر جداول و روابطی که قبلاً بررسی شده‌اند.
- تکرار ممیزی قراردادها و Migrationها بدون وجود تغییر جدید.
- فراموش‌شدن تصمیمات معماری و یافته‌های قبلی.
- پیشنهاد تغییر Schema بر اساس اطلاعات قدیمی یا ناقص.
- اشتباه‌گرفتن وضعیت فعلی دیتابیس با مدل مفهومی آینده.

### قانون اجباری برای تمام کارهای بعدی

هر زمان یکی از موارد زیر تغییر کرد، همین سند باید در همان کار به‌روزرسانی شود:

1. مدل یا جدول جدید ایجاد شد.
2. جدول، ستون یا فیلدی حذف یا تغییر کرد.
3. نوع داده، nullable بودن، default یا constraint تغییر کرد.
4. رابطه، Foreign Key، Unique یا Index جدید اضافه یا حذف شد.
5. Contract یا Snapshot جدید تولید شد.
6. Migration جدید ایجاد یا اجرا شد.
7. اطلاعات مهمی در ساختار یا داده‌های دیتابیس تغییر کرد.
8. تصمیم معماری مرتبط با مدل داده یا مالکیت اطلاعات تغییر کرد.
9. یک یافته قبلی ممیزی تأیید، اصلاح یا رفع شد.

**به‌روزرسانی این سند بخشی از تکمیل هر تغییر دیتابیسی است، نه یک کار اختیاری برای آینده.**

### پروتکل شروع هر کار مرتبط با دیتابیس

قبل از هر بررسی یا تغییر:

1. ابتدا این سند را بخوان.
2. بخش «آخرین وضعیت» و «تاریخچه تغییرات» را بررسی کن.
3. فقط فایل‌ها یا جداولی را بررسی کن که از آخرین ثبت تغییر کرده‌اند یا برای کار جدید لازم‌اند.
4. در صورت نیاز وضعیت Git و Migrationهای جدید را بررسی کن.
5. از تکرار ممیزی کامل خودداری کن، مگر اینکه:
   - کاربر صریحاً درخواست ممیزی کامل کرده باشد؛
   - شواهدی از ناسازگاری یا خرابی وجود داشته باشد؛
   - سند با وضعیت واقعی تناقض داشته باشد؛
   - تغییر گسترده‌ای انجام شده باشد که اعتبار بخش‌های قبلی را تحت تأثیر قرار دهد.

### قانون تکمیل هر تغییر

هر تغییر دیتابیسی باید حداقل این موارد را در سند ثبت کند:

- تاریخ تغییر
- شناسه یا نام کار
- Migration و مسیر آن
- مدل‌ها و جداول متأثر
- تغییر ستون‌ها و روابط
- تغییر Constraintها و Indexها
- Contract hash مبدأ و مقصد، در صورت وجود
- نتیجه اجرای Migration
- وضعیت تطبیق دیتابیس واقعی با Contract
- وضعیت تست و اعتبارسنجی
- موارد باز یا ریسک‌های باقی‌مانده

اگر تغییر هنوز اجرا نشده است، آن را «پیشنهادی» یا «ایجادشده ولی اجرا‌نشده» ثبت کن؛ هرگز آن را به‌عنوان وضعیت قطعی دیتابیس معرفی نکن.

---

## 2. محیط دیتابیس توسعه

اطلاعات تأییدشده از محیط محلی در تاریخ ممیزی:

| مشخصه | مقدار |
|---|---|
| Database | `tookepa_dev` |
| DBMS | PostgreSQL |
| نسخه مشاهده‌شده | PostgreSQL 15.20 |
| Docker container | `tookepa-postgres` |
| Docker image | `postgres:15-alpine` |
| Host port | `15432` |
| Database user | `tookepa` |
| Current schema | `public` |
| Backend port | `3101` |
| Frontend API | `http://localhost:3101` |

اطلاعات اتصال و رمزها نباید در این سند ثبت شوند. فایل `.env` منبع اطلاعات محرمانه اتصال است.

### Schemaهای PostgreSQL

دو Schema مهم مشاهده شده‌اند:

- `public`: جداول اصلی برنامه
- `prisma`: جداول مدیریتی سیستم اختصاصی قرارداد و Migration

وجود نداشتن جدول `_prisma_migrations` در این پروژه به‌تنهایی نشانه خطا نیست؛ سیستم Migration پروژه از جداول مدیریتی اختصاصی در Schema `prisma` استفاده می‌کند.

---

## 3. معماری Prisma و دسترسی به دیتابیس

پروژه از Prisma ORM 8 استفاده می‌کند.

### فایل‌های مهم

| مسیر | مسئولیت |
|---|---|
| `apps/backend/src/prisma/contract.prisma` | منبع قرارداد مدل‌های دیتابیس |
| `apps/backend/src/prisma/contract.json` | قرارداد JSON مورد استفاده Runtime |
| `apps/backend/src/prisma/contract.d.ts` | نوع TypeScript قرارداد |
| `apps/backend/src/prisma/db.ts` | ساخت Runtime دیتابیس |
| `apps/backend/src/prisma/prisma.service.ts` | Wrapper سرویس برای NestJS |
| `apps/backend/src/prisma/prisma.module.ts` | ماژول NestJS |
| `apps/backend/src/prisma/schema.prisma` | Schema موجود؛ از نظر وضعیت فعلی باید مستقل از Contract بررسی شود |
| `apps/backend/prisma.config.ts` | پیکربندی Prisma |
| `apps/backend/migrations/app` | Migrationهای برنامه |
| `apps/backend/migrations/snapshots` | Snapshotهای قرارداد |

### نحوه دسترسی

فایل `db.ts` از این Runtime استفاده می‌کند:

`@prisma/orm-postgres/runtime`

قرارداد از `contract.json` با `contractFromJson` بارگذاری می‌شود و اتصال با `DATABASE_URL` ساخته می‌شود.

الگوی دسترسی مدل‌ها:

`db.orm.public.User`

`PrismaService` صرفاً Runtime را برای NestJS در دسترس قرار می‌دهد.

**نکته معماری:** در این پروژه نباید بدون بررسی مستندات و قرارداد فعلی، الگوی متداول `new PrismaClient()` را جایگزین معماری موجود کرد. Runtime فعلی مبتنی بر Prisma ORM 8 است.

### نسخه‌های مشاهده‌شده

| پکیج | نسخه |
|---|---|
| `@prisma/orm-family-sql` | `8.0.0-rc.28` |
| `@prisma/orm-framework` | `8.0.0-rc.28` |
| `@prisma/orm-postgres` | `8.0.0-rc.28` |
| `@prisma/orm-target-postgres` | `8.0.0-rc.28` |
| `@prisma/orm-toolchain` | `8.0.0-rc.28` |
| `prisma` CLI | `^8.0.0-rc.43` |
| `@prisma/client` | `^7.10.1` |

**یافته:** نسخه Runtime پکیج‌های ORM و نسخه CLI یکسان نیستند. این اختلاف قبلاً مشاهده شده و باید هنگام ارتقا یا عیب‌یابی ابزار Migration در نظر گرفته شود. در این ممیزی تغییر نسخه‌ای انجام نشده است.

### نکته مربوط به Scriptها

در `apps/backend/package.json`، اسکریپت‌های زیر مشاهده شدند:

- `contract:emit`
- `build`
- `test`
- `lint`

اما اسکریپت‌های `prisma:migrate` و `prisma:generate` در همین فایل مشاهده نشدند.

در `package.json` ریشه، این Scriptها تعریف شده‌اند:

- `db:migrate`: اجرای `npm run prisma:migrate --workspace=apps/backend`
- `db:generate`: اجرای `npm run prisma:generate --workspace=apps/backend`

بنابراین در وضعیت ثبت‌شده، این دو Script ریشه به Scriptهایی اشاره می‌کنند که در `apps/backend/package.json` وجود ندارند. پیش از استفاده باید این ناسازگاری بررسی شود. این مورد به‌تنهایی اثبات نمی‌کند که Migration manager اختصاصی خراب است.

---

## 4. هش‌های Contract و وضعیت فایل‌ها

هش SHA256 خام فایل‌ها در ممیزی:

| فایل | SHA256 |
|---|---|
| `apps/backend/src/prisma/contract.prisma` | `8A88A0D8FFC05AB220D6B4DD2C192399BDBA938AC423C7529481575413D8170D` |
| `apps/backend/src/prisma/schema.prisma` | `31AD9F835D831499273033AB6993708DFEB089050A56541CD74FD8669E6AF8FB` |

این هش‌های خام فایل را نباید مستقیماً با `core_hash` قرارداد مقایسه کرد؛ روش Canonical hashing ممکن است متفاوت باشد.

### Contract hashهای ثبت‌شده در دیتابیس

| Contract core hash | زمان ثبت UTC |
|---|---|
| `de0326a8209b6a1a2663b6c532079b8e86f21dae6728979fa9cb63826a867b5e` | 2026-12-12 17:53:50.823786 |
| `7a07ac7a6f2fc618f73542210f9e80a91979d85b890e9db655bd8ba81e93704a` | 2026-12-12 18:11:04.547434 |
| `02842a4c8c5143e583b6ebcc930ef89e8eb0b2cb6ccb63970ac4aac6aa4961fb` | 2026-12-17 15:45:23.063411 |
| `2bc9d8a16e21e902c68ebe18f918e317d2d548510e603170e1ce7ca8f95c3326` | 2026-12-17 15:45:23.063411 |

**وضعیت آخرین Contract:** هش `2bc9d8...c3326` با مقصد آخرین Migration ثبت‌شده در Ledger و `core_hash` امضای `app` یکسان است.

---

## 5. سیستم Migration اختصاصی

جداول مدیریتی در Schema `prisma`:

| جدول | مسئولیت |
|---|---|
| `config` | تنظیمات و سیاست‌ها |
| `contract` | نسخه‌های قرارداد |
| `ledger` | تاریخچه تغییرات و زنجیره Migration |
| `signatures` | امضا و تأیید قرارداد |

### ساختار مشاهده‌شده

**`prisma.config`**
- `id`
- `policies`

**`prisma.contract`**
- `core_hash`
- `created_at`
- `contract_json`

**`prisma.ledger`**
- `id`
- `created_at`
- `space`
- `migration_name`
- `migration_hash`
- `origin_core_hash`
- `origin_profile_hash`
- `destination_core_hash`
- `destination_profile_hash`
- `operations`

**`prisma.signatures`**
- `space`
- `core_hash`
- `profile_hash`
- `invariants`
- `signed_at`

### شمارش رکوردهای مدیریتی در زمان ممیزی

| جدول | تعداد |
|---|---:|
| `prisma.config` | 0 |
| `prisma.contract` | 4 |
| `prisma.ledger` | 6 |
| `prisma.signatures` | 2 |

---

## 6. تاریخچه Ledger

اطلاعات زیر از `prisma.ledger` خوانده شده است:

| id | space | migration_name | migration_hash | origin_core_hash | destination_core_hash |
|---:|---|---|---|---|---|
| 1 | `_prisma` | `20261126T1200_create_prisma_tables` | `1937b046cea1886ca1b16cbbbcbc1e71006418183c34ee8885d48446576809f7` | empty | `a09d73074364119375be59dce815cc2d47ce9c1789ea2fd977d20c6f51735307` |
| 2 | `app` | `20261212T1753_init` | `c6ca2c2fea11f04610d2ebfde9f0a083dd9e68a7c196b6d3046fc0f342730514` | empty | `de0326a8209b6a1a2663b6c532079b8e86f21dae6728979fa9cb63826a867b5e` |
| 3 | `app` | `20261212T1810_init` | `5572c2f8e5e1bcca466a3e8f14affa4231afca6ba6ee9a50633eee0dad4cacae` | `de0326a8209b6a1a2663b6c532079b8e86f21dae6728979fa9cb63826a867b5e` | `7a07ac7a6f2fc618f73542210f9e80a91979d85b890e9db655bd8ba81e93704a` |
| 4 | `app` | خالی | `7a07ac7a6f2fc618f73542210f9e80a91979d85b890e9db655bd8ba81e93704a` | `7a07ac7a6f2fc618f73542210f9e80a91979d85b890e9db655bd8ba81e93704a` | `7a07ac7a6f2fc618f73542210f9e80a91979d85b890e9db655bd8ba81e93704a` |
| 5 | `app` | `20261215T2038_add_otp_persistence` | `a6416f9b9f84146b41066820be64cc54b06625b6c36ca024c2963bf4623dab26` | `7a07ac7a6f2fc618f73542210f9e80a91979d85b890e9db655bd8ba81e93704a` | `02842a4c8c5143e583b6ebcc930ef89e8eb0b2cb6ccb63970ac4aac6aa4961fb` |
| 6 | `app` | `20261217T1524_add_wallet_foundation` | `0b2e4a3bd6ae4dc198582f0b4b6745ebb8b6591b537b9983ebabf38a3dc25081` | `02842a4c8c5143e583b6ebcc930ef89e8eb0b2cb6ccb63970ac4aac6aa4961fb` | `2bc9d8a16e21e902c68ebe18f918e317d2d548510e603170e1ce7ca8f95c3326` |

### بررسی ویژه Ledger row 4

اطلاعات مستقیم از دیتابیس:

- `id = 4`
- `space = app`
- `migration_name = ''`
- `created_at = 2026-12-12 18:42:44.381837+00`
- `migration_hash = 7a07ac7a6f2fc618f73542210f9e80a91979d85b890e9db655bd8ba81e93704a`
- `origin_core_hash = destination_core_hash`
- `operations = []`
- `operation_count = 0`

نتیجه قطعی قابل ثبت:

این رکورد عملیات تغییردهنده Schema ندارد و مبدأ و مقصد آن یکسان‌اند. بنابراین نباید آن را یک Migration دارای تغییر ساختاری محسوب کرد.

**علت ایجاد رکورد هنوز مشخص نیست.** ممکن است به فرآیند ثبت یا همگام‌سازی قرارداد مربوط باشد، اما تا بررسی منطق داخلی ابزار نباید علت قطعی اعلام شود.

این رکورد به‌تنهایی دلیل خرابی زنجیره نیست.

---

## 7. وضعیت امضاها

دو رکورد در `prisma.signatures` مشاهده شده است:

| space | core_hash | profile_hash | invariants |
|---|---|---|---|
| `_prisma` | `a09d73074364119375be59dce815cc2d47ce9c1789ea2fd977d20c6f51735307` | `9e1fe9908700f7b1d5db6392e0e42a993cfd54ad34843fb7b30a3a5b069d0204` | `{}` |
| `app` | `2bc9d8a16e21e902c68ebe18f918e317d2d548510e603170e1ce7ca8f95c3326` | `acce1918cc027c4643d54a338c3244818bcb05a68c5bf3bee655dc1ed12e8310` | `{}` |

امضای `app` با مقصد آخرین Migration و آخرین Contract hash یکسان است.

---

## 8. فایل‌های Migration برنامه

Migrationهای ثبت‌شده و فایل‌های مشاهده‌شده:

| Migration | مسیر |
|---|---|
| `20261212T1753_init` | `apps/backend/migrations/app/20261212T1753_init` |
| `20261212T1810_init` | `apps/backend/migrations/app/20261212T1810_init` |
| `20261215T2038_add_otp_persistence` | `apps/backend/migrations/app/20261215T2038_add_otp_persistence` |
| `20261217T1524_add_wallet_foundation` | `apps/backend/migrations/app/20261217T1524_add_wallet_foundation` |

Migrationهای برنامه از `Migration` و `MigrationCLI` در پکیج زیر استفاده می‌کنند:

`@prisma/orm-postgres/migration`

در انتهای فایل‌های Migration فراخوانی زیر دیده شده است:

`MigrationCLI.run(import.meta.url, M);`

جست‌وجوی سراسری در فایل‌های TypeScript، JavaScript، MJS، CJS و JSON پروژه (به‌جز node_modules، dist و _work) این نتایج را نشان داد:

- ارجاع‌های `MigrationCLI` در فایل‌های Migration وجود دارند.
- ارجاع مستقیمی به `prisma.ledger`، `migration_hash`، `origin_core_hash` یا `destination_core_hash` در کد TypeScript برنامه پیدا نشد.

بنابراین منطق ثبت Ledger احتمالاً داخل ابزار Migration یا پکیج‌های نصب‌شده ORM پیاده‌سازی شده است. محل دقیق آن هنوز بررسی نشده است.

### Migration کیف پول

فایل‌ها:

- `apps/backend/migrations/app/20261217T1524_add_wallet_foundation/migration.json`
- `apps/backend/migrations/app/20261217T1524_add_wallet_foundation/migration.ts`

مبدأ:

`02842a4c8c5143e583b6ebcc930ef89e8eb0b2cb6ccb63970ac4aac6aa4961fb`

مقصد:

`2bc9d8a16e21e902c68ebe18f918e317d2d548510e603170e1ce7ca8f95c3326`

هش Migration:

`0b2e4a3bd6ae4dc198582f0b4b6745ebb8b6591b537b9983ebabf38a3dc25081`

عملیات ثبت‌شده در Migration:

1. ایجاد جدول `Wallet`
2. ایجاد جدول `WalletTransaction`
3. Unique روی `Wallet.userId`
4. Unique روی `WalletTransaction.idempotencyKey`
5. Index روی `WalletTransaction(walletId, createdAt)`
6. Index روی `WalletTransaction(walletId)`
7. Foreign Key از `Wallet.userId` به `User.id`
8. Foreign Key از `WalletTransaction.walletId` به `Wallet.id`

این Migration در Ledger دیتابیس ثبت شده است و هش مبدأ و مقصد آن با زنجیره قراردادهای ثبت‌شده تطبیق دارد.

---

## 9. جداول موجود در Schema عمومی

در زمان ممیزی ۱۳ جدول در Schema `public` مشاهده شد:

1. `User`
2. `ChildProfile`
3. `Assessment`
4. `Response`
5. `Score`
6. `Report`
7. `Subscription`
8. `Job`
9. `Invite`
10. `OtpChallenge`
11. `OtpRateLimit`
12. `Wallet`
13. `WalletTransaction`

تعداد بالا مربوط به وضعیت دیتابیس توسعه در تاریخ ممیزی است، نه تضمین وضعیت آینده.

---

## 10. مدل‌ها و روابط موجود

این بخش وضعیت واقعی مدل‌ها را ثبت می‌کند، نه مدل مفهومی هدف را.

### 10.1 User

نقش فعلی: حساب کاربری.

فیلدهای شناخته‌شده:
- `id`
- `phone`
- `role`
- فیلدهای زمانی ایجاد و به‌روزرسانی

قیود مشاهده‌شده:
- Primary Key روی `id`
- Unique روی `phone`
- Check constraint برای `role`

نکات:
- `User` فعلی نماینده حساب است و به‌تنهایی مدل هویت شناختی مستقل نیست.
- نقش فعلی از نوع عمومی و محدود است.
- Roleهای مشاهده‌شده در مدل فعلی: `STUDENT`, `PARENT`, `SCHOOL`, `ADMIN`.
- سازوکار تخصیص چند نقش و چند زمینه به یک فرد در این مدل موجود نیست.

### 10.2 ChildProfile

نقش فعلی: پروفایل فرزند وابسته به حساب والد.

فیلدهای شناخته‌شده:
- `id`
- `parentId`
- `name`
- `birthYear`
- `band`
- `consentText`
- `consentAt`

روابط و قیود:
- Primary Key روی `id`
- Foreign Key از `parentId` به `User.id`
- Check constraint روی `band`

نکته:
این مدل در وضعیت فعلی به حساب والد وابسته است؛ مدل مستقل و جامع Profile Subject محسوب نمی‌شود.

### 10.3 Assessment

نقش فعلی: ارزیابی کاربر.

فیلدهای کلیدی شناخته‌شده:
- `id`
- `userId`
- `band`
- `status`

روابط و قیود:
- Primary Key روی `id`
- Foreign Key از `userId` به `User.id`
- Check constraint روی `band` و `status`

نکته:
Assessment فعلی مستقیماً به User متصل است؛ نه به یک Profile مستقل یا Subject مستقل.

### 10.4 Response

نقش فعلی: پاسخ‌های ارزیابی.

فیلدهای کلیدی شناخته‌شده:
- `id`
- `assessmentId`
- `itemId`

روابط و قیود:
- Primary Key روی `id`
- Foreign Key از `assessmentId` به `Assessment.id`
- در ممیزی، Unique ترکیبی روی `(assessmentId, itemId)` مشاهده نشد.

این موضوع یک یافته ممیزی است؛ هنوز تصمیم نهایی درباره الزام این Unique با توجه به امکان پاسخ‌های تکراری، ویرایش یا چندمرحله‌ای بودن پاسخ‌ها گرفته نشده است.

### 10.5 Score

نقش فعلی: امتیازهای ارزیابی.

فیلدهای کلیدی شناخته‌شده:
- `id`
- `assessmentId`
- `dimension`

روابط و قیود:
- Primary Key روی `id`
- Foreign Key از `assessmentId` به `Assessment.id`
- در ممیزی، Unique ترکیبی روی `(assessmentId, dimension)` مشاهده نشد.

این موضوع نیازمند تطبیق با منطق محاسبه امتیازها است؛ فعلاً نباید بدون بررسی منطق برنامه Unique اضافه شود.

### 10.6 Report

نقش فعلی: گزارش ارزیابی.

فیلدهای شناخته‌شده:
- `id`
- `assessmentId`
- `userId`
- `payload`
- فیلدهای نسخه و وضعیت

روابط و قیود:
- Primary Key روی `id`
- Foreign Key از `assessmentId` به `Assessment.id`
- Foreign Key از `userId` به `User.id`
- Unique روی `assessmentId`
- Check constraint روی `status`

### 10.7 Subscription

نقش فعلی: اشتراک حساب کاربری.

روابط:
- Primary Key روی `id`
- Foreign Key از `userId` به `User.id`

### 10.8 Job

نقش فعلی: کاتالوگ شغل‌ها.

فیلد شناخته‌شده:
- `keySkills`

نکته مهم:
`Job.keySkills` مهارت‌های موردنیاز شغل را توصیف می‌کند؛ نباید آن را مهارت‌های اثبات‌شده یا مهارت‌های شخص کاربر تلقی کرد.

### 10.9 Invite

نقش فعلی: دعوت‌نامه.

قیود:
- Primary Key روی `id`
- Check constraint روی `role` و `status`
- در ممیزی Foreign Key به User مشاهده نشد.

### 10.10 OtpChallenge

نقش فعلی: نگهداری چالش‌های OTP.

قیود:
- Primary Key روی `id`
- در ممیزی Foreign Key به User مشاهده نشد.

جریان OTP بر مبنای شماره تلفن طراحی شده است.

### 10.11 OtpRateLimit

نقش فعلی: محدودسازی درخواست OTP.

قیود:
- Primary Key روی `id`
- Unique روی `phone`

### 10.12 Wallet

نقش فعلی: کیف پول حساب کاربری.

فیلدهای ثبت‌شده در Migration:
- `id`
- `userId`
- `balance`
- `createdAt`
- `updatedAt`

قیود:
- Primary Key روی `id`
- Unique روی `userId`
- Foreign Key از `userId` به `User.id`

### 10.13 WalletTransaction

نقش فعلی: تراکنش کیف پول.

فیلدهای ثبت‌شده در Migration:
- `id`
- `walletId`
- `amount`
- `balanceAfter`
- `type`
- `idempotencyKey`
- `description`
- `createdAt`

قیود و Indexها:
- Primary Key روی `id`
- Unique روی `idempotencyKey`
- Check constraint برای `type` با مقادیر `CREDIT` و `DEBIT`
- Foreign Key از `walletId` به `Wallet.id`
- Index روی `(walletId, createdAt)`
- Index روی `walletId`

---

## 11. خلاصه روابط فعلی

روابط تأییدشده از اطلاعات Schema:

| مبدأ | ستون | مقصد | ستون مقصد |
|---|---|---|---|
| ChildProfile | `parentId` | User | `id` |
| Assessment | `userId` | User | `id` |
| Response | `assessmentId` | Assessment | `id` |
| Score | `assessmentId` | Assessment | `id` |
| Report | `assessmentId` | Assessment | `id` |
| Report | `userId` | User | `id` |
| Subscription | `userId` | User | `id` |
| Wallet | `userId` | User | `id` |
| WalletTransaction | `walletId` | Wallet | `id` |

در ممیزی، این موارد Foreign Key نداشتند:

- `Invite` به `User`
- `OtpChallenge` به `User`

این ثبت، وضعیت ساختاری فعلی است؛ درباره الزام یا عدم الزام رابطه‌های اضافی هنوز تصمیم جدیدی گرفته نشده است.

---

## 12. قیود و محدودیت‌های مهم کشف‌شده

### Uniqueهای مشاهده‌شده

| جدول | ستون یا ترکیب ستون |
|---|---|
| User | `phone` |
| OtpRateLimit | `phone` |
| Wallet | `userId` |
| WalletTransaction | `idempotencyKey` |
| Report | `assessmentId` |

### Check constraintهای مشاهده‌شده

| جدول | موضوع |
|---|---|
| User | `role` |
| ChildProfile | `band` |
| Assessment | `band`, `status` |
| Report | `status` |
| Job | آرایه‌ها |
| Invite | `role`, `status` |
| WalletTransaction | `type` |

### دو مورد بدون Unique ترکیبی

- `Response(assessmentId, itemId)`
- `Score(assessmentId, dimension)`

این دو مورد باید هنگام طراحی تغییرات بعدی بررسی شوند، اما وجود نداشتن Unique به‌خودی‌خود اثبات‌کننده خطا نیست.

---

## 13. تعداد داده‌های دیتابیس در زمان ممیزی

شمارش مستقیم جداول `public`:

| جدول | تعداد رکورد |
|---|---:|
| User | 1 |
| Wallet | 1 |
| WalletTransaction | 1 |
| OtpChallenge | 11 |
| OtpRateLimit | 1 |
| ChildProfile | 0 |
| Assessment | 0 |
| Response | 0 |
| Score | 0 |
| Report | 0 |
| Job | 0 |
| Subscription | 0 |
| Invite | 0 |
| **مجموع** | **15** |

این شمارش Snapshot تاریخی است و ممکن است در اجرای بعدی متفاوت باشد.

از آنجا که `User`، `Wallet` و `WalletTransaction` هرکدام یک رکورد داشته‌اند، داده اولیه کیف پول در محیط توسعه وجود داشته است. محتوای محرمانه یا اطلاعات شخصی کاربران نباید در این سند درج شود.

---

## 14. ارتباط مدل فعلی با مدل مفهومی Tookepa

مدل فعلی دیتابیس هنوز تمام معماری مفهومی هدف را پیاده‌سازی نکرده است.

مدل مفهومی در سند زیر ثبت شده است:

`TOOKEPA_PROFILE_CONCEPTUAL_DATA_MODEL.md`

ممیزی تطبیق Prisma در سند زیر ثبت شده است:

`TOOKEPA_PROFILE_PRISMA_ALIGNMENT_AUDIT.md`

این دو سند مکمل این مرجع هستند و نباید اطلاعاتشان بدون نیاز دوباره از صفر استخراج شود.

### تصمیمات معماری تثبیت‌شده

- D1: هویت شناختی مستقل از حساب کاربری است.
- D2: یک فرد می‌تواند چند نقش و چند زمینه داشته باشد.
- D3: پرونده عمومی از حوزه تخصصی جداست.
- D4: منبع اطلاعات، ثبت‌کننده و صاحب پرونده از یکدیگر متمایز هستند.
- D5: دسترسی بر اساس مجوز، هدف و دسته داده تعیین می‌شود.
- D6: رضایت باید بر اساس هدف تفکیک شود.
- D7: معماری باید همه گروه‌های مخاطب را پوشش دهد و عرضه مرحله‌ای باشد.
- D8: تجربه اولیه با اولویت نوجوان و والد طراحی می‌شود.
- D9: اتصال حساب مستقل در آینده نباید باعث ایجاد هویت شناختی تکراری شود.
- D10: طراحی مدل Prisma پس از تکمیل مدل مفهومی، بررسی مدل موجود و تأیید قراردادها انجام می‌شود.

### موجودیت‌های مفهومی هدف

- Account
- Profile Subject
- Profile
- Membership
- Relationship
- Role
- Context
- Claim
- Evidence
- Provenance
- Assessment
- Report
- Insight
- Consent
- Authorization
- Goal
- Growth Plan
- Progress
- Job

این فهرست به معنی وجود تمام این جداول در دیتابیس فعلی نیست.

### تفاوت‌های مهم مدل فعلی و مدل هدف

| حوزه | وضعیت فعلی | جهت معماری هدف |
|---|---|---|
| هویت | User حساب کاربری | هویت شناختی مستقل |
| پروفایل | ChildProfile وابسته به والد | Profile مستقل و چندمنظوره |
| نقش | یک Role عمومی روی User | چند نقش و زمینه |
| مالکیت اطلاعات | روابط مستقیم و محدود | تفکیک صاحب پرونده، منبع و ثبت‌کننده |
| رضایت | اطلاعات محدود در ChildProfile | Consent هدف‌محور |
| دسترسی | هنوز مدل جامع Authorization موجود نیست | مجوز مبتنی بر هدف و دسته داده |
| ارزیابی | اتصال مستقیم به User | اتصال مناسب به Subject/Profile |
| مهارت | مهارت‌های لازم در Job | تفکیک مهارت موردنیاز از مهارت شخص |
| رشد | هنوز مدل جامع Goal/Growth Plan/Progress در جداول فعلی نیست | برنامه رشد و پیگیری پیشرفت |

**قانون:** هیچ‌یک از موجودیت‌های هدف نباید بدون تصمیم معماری و بررسی اثر آن روی داده‌های موجود مستقیماً به Migration تبدیل شود.

---

## 15. یافته‌های امنیتی و وابسته به منطق برنامه

این موارد از بررسی‌های قبلی کد ثبت شده‌اند و باید هنگام بازبینی Backend مدنظر باشند:

- `ChildProfile` در نسخه بررسی‌شده Controller بدون JWT Guard و Service دارای منطق Mock مشاهده شده بود.
- در نسخه بررسی‌شده، کنترل مالکیت در مسیرهای Report به‌صورت آشکار احراز نشده بود.
- Users در بخش‌هایی Mock بوده است.
- Assessment از JWT و کنترل مالکیت استفاده می‌کرد.
- Auth مسیر `/auth/me` را با Guard محافظت می‌کرد.
- Invites در POST عمومی و در GET محافظت‌شده با JWT و Admin مشاهده شده بود.

این‌ها یافته‌های کد در زمان بررسی قبلی هستند، نه تأیید وضعیت قطعی همه فایل‌های فعلی. پیش از هر اصلاح امنیتی باید فایل جاری از Git و وضعیت محلی بررسی شود.

---

## 16. وضعیت Git هنگام ایجاد این سند

| مشخصه | مقدار |
|---|---|
| Branch | `dev` |
| HEAD | `0e729a68ac3c58f3db91164efc84e19a8cc38da1` |
| تغییر محلی گزارش‌شده | `.idea/workspace.xml` |
| وضعیت فایل مرجع پیش از ایجاد | وجود نداشت |

این اطلاعات فقط برای ثبت زمان ایجاد سند است. برای تغییرات بعدی باید HEAD جدید ثبت شود.

---

## 17. موارد باز و نیازمند بررسی

موارد زیر هنوز نباید به‌عنوان اشکال قطعی یا تصمیم نهایی تلقی شوند:

| شناسه | موضوع | وضعیت |
|---|---|---|
| DB-001 | علت ایجاد Ledger row 4 با نام خالی و operations خالی | علت نامشخص؛ نیازمند بررسی منطق Migration CLI |
| DB-002 | محل دقیق پیاده‌سازی ثبت Ledger و Contract در ابزار ORM | در کد TypeScript برنامه پیدا نشد |
| DB-003 | تفاوت نسخه ORM Runtime و CLI | ثبت شده؛ نیازمند تصمیم هنگام ارتقا |
| DB-004 | Scriptهای ریشه `db:migrate` و `db:generate` به Scriptهای تعریف‌نشده Backend اشاره می‌کنند | ناسازگاری Scriptها؛ نیازمند تصمیم |
| DB-005 | نبود Unique ترکیبی در Response | نیازمند بررسی قواعد پاسخ‌دهی |
| DB-006 | نبود Unique ترکیبی در Score | نیازمند بررسی قواعد امتیازدهی |
| DB-007 | تفاوت `schema.prisma` و `contract.prisma` | نیازمند تعیین نقش و وضعیت همگام‌سازی |
| DB-008 | تطبیق کامل مدل‌های فعلی با مدل مفهومی | در سند Alignment ثبت شده؛ تغییر Schema فعلاً متوقف |
| DB-009 | بازبینی امنیت و کنترل مالکیت در ChildProfile و Report | نیازمند بررسی کد جاری |

مواردی که در آینده رفع شدند باید در بخش تاریخچه تغییرات ثبت شوند و وضعیتشان در این جدول به «رفع‌شده» تغییر کند؛ سابقه یافته حذف نشود.

---

## 18. دستورالعمل بررسی تغییرات آینده

### اگر Migration جدید اضافه شد

1. نام و مسیر Migration را ثبت کن.
2. `migration.json` و `migration.ts` را بررسی کن.
3. `from` و `to` و `migrationHash` را ثبت کن.
4. عملیات واقعی Migration را استخراج کن.
5. مدل‌ها و روابط متأثر را در بخش‌های 9 تا 12 اصلاح کن.
6. پس از اجرای موفق، Ledger و Contract مقصد را با Migration تطبیق بده.
7. شمارش داده‌ها را فقط در صورت ارتباط با تغییر به‌روزرسانی کن.
8. تاریخچه تغییرات را اضافه کن.

### اگر فقط Contract تغییر کرد

- هش قبلی و جدید را ثبت کن.
- Snapshot مربوط را مشخص کن.
- مشخص کن تغییر فقط قراردادی بوده یا Migration دیتابیس هم اجرا شده است.
- هرگز تغییر Contract را معادل تغییر موفق دیتابیس فرض نکن.

### اگر تغییر فقط در دیتابیس انجام شد

- تغییر Schema واقعی را استخراج کن.
- آن را با Contract و Migrationهای موجود مقایسه کن.
- وضعیت Drift را ثبت کن.
- بدون تصمیم صریح، تغییر دستی را به‌عنوان تغییر رسمی پروژه نپذیر.

### اگر داده‌ها تغییر کردند

- تعداد رکوردها را فقط در صورت نیاز ثبت کن.
- اطلاعات حساس، شماره تلفن، رمز، Token یا محتوای خصوصی کاربران را وارد سند نکن.
- تغییر داده را با تغییر ساختار جدول اشتباه نگیر.

### اگر Migration ناموفق بود

- وضعیت را «ناموفق» ثبت کن.
- Migration را اجراشده فرض نکن.
- Ledger و Schema واقعی را قبل از هر تلاش مجدد بررسی کن.
- هیچ Migration یا عملیات مخرب را برای پاک‌کردن آثار خطا بدون تأیید اجرا نکن.

---

## 19. قالب ثبت هر تغییر جدید

برای هر تغییر دیتابیسی یک ورودی مشابه زیر به بخش تاریخچه اضافه شود:

```text
### DB-CHANGE-YYYYMMDD-NNN — عنوان تغییر

- Date:
- Work/Patch ID:
- Git HEAD:
- Change type: Contract / Migration / Schema / Data / Constraint / Index
- Migration:
- Source contract hash:
- Destination contract hash:
- Tables affected:
- Columns added/changed/removed:
- Relations changed:
- Constraints and indexes:
- Execution status: Proposed / Created / Applied / Failed
- Contract alignment:
- Database verification:
- Tests:
- Remaining risks:
- Notes:
```

اگر یک تغییر شامل چند Migration باشد، برای هر Migration جزئیات جداگانه ثبت شود.

---

## 20. تاریخچه تغییرات این سند

### 2026-12-22 — DB-BASELINE-001

ایجاد اولین مرجع جامع وضعیت دیتابیس.

مبنای ثبت:
- بررسی محیط PostgreSQL توسعه
- فهرست ۱۳ جدول `public`
- بررسی جداول مدیریتی Schema `prisma`
- بررسی Contract hashها و Signatureها
- بررسی شش رکورد Ledger
- بررسی Migrationهای OTP و Wallet
- استخراج روابط و Constraintهای اصلی
- شمارش ۱۵ رکورد موجود در جداول برنامه
- تطبیق اولیه با مدل مفهومی و ممیزی Prisma

وضعیت:
- سند ایجاد شده؛
- هیچ تغییری در Schema، Contract یا دیتابیس با ایجاد این سند انجام نشده است؛
- موارد باز در بخش 17 ثبت شده‌اند.

---

## 21. مرجع نهایی برای ادامه توسعه

از این تاریخ:

1. `TOOKEPA_DATABASE_STATE.md` مرجع اصلی وضعیت واقعی دیتابیس و تاریخچه تغییرات آن است.
2. `TOOKEPA_PROFILE_CONCEPTUAL_DATA_MODEL.md` مرجع مدل مفهومی هدف است.
3. `TOOKEPA_PROFILE_PRISMA_ALIGNMENT_AUDIT.md` مرجع تحلیل تطبیق مدل Prisma فعلی با مدل مفهومی است.
4. `PROJECT_CONTEXT.md` مرجع کلی زمینه و تصمیمات پروژه است.

این اسناد نقش متفاوت دارند و جایگزین یکدیگر نیستند.

**اصل غیرقابل‌چشم‌پوشی:** هیچ تغییر جدید در مدل‌ها، روابط، Contract یا Migration نباید بدون به‌روزرسانی همین سند به‌عنوان کار تکمیل‌شده تحویل شود.

قبل از هر ممیزی بعدی، ابتدا این فایل را بخوان و از اطلاعات ثبت‌شده استفاده کن. بررسی مجدد اطلاعات موجود بدون دلیل مشخص، دوباره‌کاری محسوب می‌شود.