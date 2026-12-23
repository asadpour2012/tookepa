# ممیزی تطبیق مدل مفهومی پرونده شناخت با Prisma و داده‌های موجود

- مرحله: P615
- وضعیت: ممیزی فنی Read-only
- تاریخ بررسی: 2026-12-22
- مخزن: `asadpour2012/tookepa`
- شاخه بررسی‌شده: `dev`
- هدف: تطبیق مدل مفهومی پرونده شناخت با قرارداد Prisma، schema، migrationها و پیاده‌سازی API موجود
- محدودیت: این سند پیشنهاد تغییر اجرایی یا migration نیست.

---

## 1. دامنه و اعتبار بررسی

این ممیزی بر اساس فایل‌های قابل مشاهده در شاخه `dev` مخزن GitHub انجام شده است. اسناد معماری P613 و مدل مفهومی P614 بر اساس تصمیم‌های تأییدشده D1 تا D10 و اطلاعات موجود در روند همین پروژه در نظر گرفته شده‌اند.

**محدودیت مهم نسخه‌ها:**

اسناد محلی P613 تا P615 هنوز الزاماً در شاخه GitHub ثبت نشده‌اند. بنابراین این ممیزی ادعا نمی‌کند که محتوای محلی و منتشرنشده با نسخه GitHub یکسان است. قبل از هر طراحی فیزیکی یا migration آینده باید فایل‌های محلی و وضعیت واقعی Git دوباره بررسی شوند.

### فایل‌های فنی بررسی‌شده

- `apps/backend/src/prisma/contract.prisma`
- `apps/backend/src/prisma/schema.prisma`
- `apps/backend/migrations/app/20261212T1753_init/migration.ts`
- `apps/backend/migrations/app/20261212T1810_init/migration.ts`
- `apps/backend/migrations/app/20261215T2038_add_otp_persistence/migration.ts`
- `apps/backend/migrations/app/20261217T1524_add_wallet_foundation/migration.ts`
- `apps/backend/src/modules/assessment/`
- `apps/backend/src/modules/child-profile/`
- `apps/backend/src/modules/report/`
- `apps/backend/src/modules/users/`
- `apps/backend/src/modules/auth/`
- `apps/backend/src/modules/invites/`
- `apps/backend/src/modules/wallet/`

### نسخه‌های مهم قرارداد و migration

| مورد | شناسه / SHA |
|---|---|
| contract.prisma | `d7b84a88ae90cf43a95874903b68a6611404e49e` |
| schema.prisma | `1b7292b3ff9e539fb66764709731d5ea090fd5d5` |
| Snapshot پیش از Wallet | `02842a4c8c5143e583b6ebcc930ef89e8eb0b2cb6ccb63970ac4aac6aa4961fb` |
| Snapshot پس از Wallet | `2bc9d8a16e21e902c68ebe18f918e317d2d548510e603170e1ce7ca8f95c3326` |

این SHAها برای قابلیت بازبینی نسخه منبع ثبت شده‌اند و به معنی تأیید وضعیت دیتابیس عملیاتی نیستند.

---

## 2. جمع‌بندی اجرایی

مدل فعلی برای هسته اولیه حساب، احراز هویت، ارزیابی، محاسبه امتیاز، تولید گزارش، کاتالوگ مشاغل و کیف پول مناسب است؛ اما هنوز مدل داده‌ای لازم برای پرونده شناخت جامع و چندنقشی را ندارد.

مهم‌ترین تفاوت معماری:

- در مدل فعلی، `User` مرکز اتصال بیشتر داده‌های شخصی است.
- در مدل هدف، Account و Profile Subject دو مفهوم مستقل‌اند.
- در مدل فعلی، `ChildProfile` فقط نماینده محدود یک کودک مرتبط با حساب والد است.
- در مدل هدف، هر فرد باید هویت شناختی مستقل داشته باشد؛ حتی اگر هنوز حساب ورود نداشته باشد.
- در مدل فعلی، Assessment و Report به حساب متصل‌اند.
- در مدل هدف، باید صاحب پرونده، آغازکننده ارزیابی، پاسخ‌دهنده، ثبت‌کننده اطلاعات و مشاهده‌کننده مجاز قابل تفکیک باشند.

نتیجه: مدل فعلی را نباید با تغییر نام چند فیلد، معادل مدل مفهومی جدید فرض کرد. گذار باید مرحله‌ای، قابل ردیابی و بدون حذف تاریخچه انجام شود.

---

## 3. وضعیت قرارداد Prisma

### 3.1 موجودیت‌های موجود در contract.prisma

| مدل | نقش فعلی | ارتباط‌های اصلی |
|---|---|---|
| User | حساب کاربری | ChildProfile, Assessment, Report, Subscription, Wallet |
| ChildProfile | اطلاعات پایه کودک زیرمجموعه والد | parent → User |
| Assessment | اجرای ارزیابی | user → User، Response، Score، Report |
| Response | پاسخ هر سؤال | assessment → Assessment |
| Score | امتیاز هر بُعد | assessment → Assessment |
| Report | خروجی ارزیابی | assessment → Assessment، user → User |
| Job | کاتالوگ شغلی | مستقل |
| Subscription | اشتراک حساب | user → User |
| OtpChallenge | وضعیت OTP | مستقل از User |
| OtpRateLimit | محدودیت درخواست OTP | مستقل از User |
| Invite | دعوت‌نامه | مستقل |
| Wallet | کیف پول حساب | user → User |
| WalletTransaction | دفتر تراکنش کیف پول | wallet → Wallet |

### 3.2 Enumهای موجود

- `Role`: STUDENT, PARENT, SCHOOL, ADMIN
- `Band`: BAND_7_10, BAND_11_14, BAND_15_18
- `AssessmentStatus`: IN_PROGRESS, COMPLETED, ABANDONED
- `ReportStatus`: PENDING, GENERATED, PAID, FAILED
- `InviteRole`: PARENT, SCHOOL
- `InviteStatus`: PENDING, APPROVED, REJECTED
- `WalletTransactionType`: CREDIT, DEBIT

Enum نقش فعلی، نقش کلی حساب است؛ مدل چندنقشی و عضویت در زمینه‌های متفاوت را پوشش نمی‌دهد.

---

## 4. اختلاف contract.prisma و schema.prisma

این اختلاف یک یافته مهم فنی است.

`contract.prisma` شامل مدل‌های زیر است که در `schema.prisma` مشاهده‌شده وجود ندارند:

- OtpChallenge
- OtpRateLimit
- Invite
- Wallet
- WalletTransaction

در نتیجه schema.prisma نسخه کامل قرارداد فعلی نیست.

همچنین تفاوت‌های فنی دیگری وجود دارد:

- قرارداد از Prisma 8 و ساختار `@onCreate(cuid(2))` استفاده می‌کند.
- schema.prisma از `@default(cuid())` و generator استاندارد Prisma Client استفاده می‌کند.
- قرارداد از `temporal.UpdatedAt` استفاده می‌کند، درحالی‌که schema از `@updatedAt` استفاده کرده است.
- schema فاقد رابطه Wallet در User است.

### نتیجه

برای تحلیل مدل داده فعلی، `contract.prisma` همراه با Snapshot و migrationهای متناظر مرجع اصلی این ممیزی است.

نباید صرفاً با مشاهده schema.prisma نتیجه گرفت که OTP یا Wallet در دیتابیس و قرارداد وجود ندارند.

پیش از هر تغییر آینده باید مشخص شود کدام فایل در فرآیند تولید، اعتبارسنجی و اجرای ORM مرجع نهایی است و هماهنگی ابزارهای Prisma 8 نیز بررسی شود.

---

## 5. ممیزی تاریخچه Migration

### 5.1 Migration اولیه: 20261212T1753_init

این migration ساختار اولیه آزمایشی شامل `Post` و `User` با فیلدهایی مانند email، name و username را ایجاد کرده است.

این ساختار با مدل فعلی حساب تلفنی و دامنه Tookepa یکسان نیست.

### 5.2 Migration دوم: 20261212T1810_init

این migration ساختار آزمایشی قبلی را کنار گذاشته و موجودیت‌های اصلی اولیه محصول را ایجاد کرده است:

- User
- ChildProfile
- Assessment
- Response
- Score
- Report
- Job
- Subscription

همچنین enumهای مربوط به نقش، بازه سنی، وضعیت ارزیابی و وضعیت گزارش در قالب محدودیت‌های داده‌ای ایجاد شده‌اند.

روابط و ایندکس‌های اصلی نیز ایجاد شده‌اند؛ از جمله:

- Assessment.userId → User.id
- ChildProfile.parentId → User.id
- Report.userId → User.id
- Report.assessmentId → Assessment.id
- Response.assessmentId → Assessment.id
- Score.assessmentId → Assessment.id
- Subscription.userId → User.id

`Report.assessmentId` یکتا است؛ بنابراین هر Assessment حداکثر یک Report متصل دارد.

### 5.3 Migration مربوط به OTP: 20261215T2038_add_otp_persistence

این migration مدل‌های زیر را اضافه کرده است:

- Invite
- OtpChallenge
- OtpRateLimit

برای OTP ایندکس‌های مربوط به phone، createdAt و expiresAt و برای OtpRateLimit یکتایی phone ایجاد شده است.

این مدل‌ها جزو دامنه پرونده شناخت نیستند و باید در مهاجرت‌های آینده مستقل از هویت شناختی باقی بمانند.

### 5.4 Migration مربوط به Wallet: 20261217T1524_add_wallet_foundation

این migration مدل‌های زیر را اضافه کرده است:

- Wallet
- WalletTransaction

قیود مهم:

- هر User حداکثر یک Wallet دارد (`Wallet.userId` unique).
- هر WalletTransaction دارای `idempotencyKey` یکتا است.
- WalletTransaction به Wallet متصل است.
- برای تاریخچه تراکنش‌های کیف پول ایندکس وجود دارد.

این بخش دامنه مالی است و نباید با Profile یا اطلاعات شناختی ادغام شود.

### 5.5 نتیجه تاریخچه

تاریخچه migration نشان می‌دهد مدل فعلی طی چند مرحله توسعه یافته و برخی ساختارهای اولیه آزمایشی حذف شده‌اند.

برای مهاجرت‌های آینده باید:

1. وضعیت واقعی دیتابیس با آخرین Snapshot تطبیق داده شود.
2. شناسه‌ها و روابط موجود حفظ شوند.
3. migrationهای اجراشده بازنویسی نشوند.
4. هیچ داده تاریخی صرفاً برای تطبیق ظاهری با مدل جدید حذف نشود.
5. مسیر تبدیل داده با امکان rollback و کنترل شمارش رکوردها طراحی شود.

این ممیزی به دیتابیس زنده متصل نشده و وضعیت واقعی جدول‌ها، تعداد رکوردها و داده‌های محیط توسعه یا تولید را تأیید نمی‌کند.

---

## 6. ماتریس تطبیق مدل مفهومی با مدل فعلی

وضعیت‌ها:

- **موجود:** مدل یا قابلیت مستقیم وجود دارد.
- **جزئی:** بخشی از مفهوم پوشش داده شده است.
- **غایب:** مدل مستقل یا رابطه لازم وجود ندارد.
- **نامنطبق:** مدل فعلی از نظر معنایی با مفهوم هدف یکسان نیست.

| مفهوم هدف | مدل فعلی | وضعیت | توضیح |
|---|---|---|---|
| Account | User | جزئی | User حساب است، اما مسئولیت‌های دیگری نیز به آن متصل شده‌اند. |
| Profile Subject | ChildProfile / User | نامنطبق | هویت مستقل فرد از حساب وجود ندارد. |
| Profile | ChildProfile | جزئی | فقط اطلاعات پایه کودک؛ پرونده جامع نیست. |
| Membership | User.role | غایب | عضویت فرد در سازمان، خانواده یا زمینه مستقل وجود ندارد. |
| Relationship | ChildProfile.parent | جزئی | فقط رابطه والد و کودک در ساختار محدود فعلی. |
| Role Assignment | User.role | نامنطبق | یک نقش کلی حساب؛ نه نقش‌های متعدد و زمینه‌مند. |
| Context | Band / Role | غایب | بازه سنی یا نقش حساب جایگزین Context نیست. |
| Claim | Score / Report.payload | غایب | خروجی محاسبه، مدل مستقل ادعای شناختی نیست. |
| Evidence | Response | جزئی | پاسخ خام ارزیابی وجود دارد؛ شواهد عمومی و چندمنبعی وجود ندارد. |
| Provenance | algorithmVersion | جزئی | نسخه الگوریتم ثبت می‌شود، اما منبع، ثبت‌کننده و زنجیره منشأ هر داده وجود ندارد. |
| Assessment | Assessment | موجود | ارزیابی وجود دارد، اما به User متصل است نه Profile Subject. |
| Assessment Response | Response | موجود | پاسخ‌ها به Assessment متصل‌اند. |
| Assessment Result | Score | جزئی | امتیاز و نسخه الگوریتم وجود دارد؛ تفسیر و تاریخچه مستقل محدود است. |
| Report | Report | جزئی | گزارش نسخه‌دار و JSON وجود دارد؛ اتصال مستقیم به صاحب پرونده نیست. |
| Insight | Score / Report | جزئی | خروجی قابل نمایش وجود دارد؛ موجودیت مستقل Insight و چرخه عمر آن وجود ندارد. |
| Consent | ChildProfile.consentText / consentAt | نامنطبق | رضایت محدود و بدون تفکیک هدف و دسته داده. |
| Authorization | User.role / JWT | غایب | نقش و احراز هویت جایگزین مجوز هدف‌محور و داده‌محور نیستند. |
| Goal | ندارد | غایب | هدف رشد مستقل وجود ندارد. |
| Growth Plan | ندارد | غایب | برنامه رشد مستقل و نسخه‌دار وجود ندارد. |
| Progress | ندارد | غایب | ثبت پیشرفت در طول زمان وجود ندارد. |
| Job Catalog | Job | موجود | کاتالوگ شغلی وجود دارد، نه مهارت‌های تأییدشده یک فرد. |

### نتیجه ماتریس

وجود Response، Score یا Report به معنی وجود Claim، Evidence و Insight در معنای معماری جدید نیست.

این مفاهیم باید از نظر معنایی مستقل باقی بمانند؛ حتی اگر در فاز اول بخشی از داده‌هایشان از خروجی ارزیابی استخراج شود.

---

## 7. تحلیل Account و Profile Subject

### 7.1 وضعیت فعلی

`User` دارای phone و role است و Assessment و Report مستقیماً به آن متصل‌اند.

`ChildProfile` نیز با `parentId` به User متصل است و شامل name، birthYear، band و رضایت متنی است.

این ساختار برای سناریوی ساده «والد دارای حساب و کودک زیرمجموعه» قابل استفاده است، اما معماری عمومی مورد توافق را پوشش نمی‌دهد.

### 7.2 شکاف اصلی

مدل فعلی نمی‌تواند به‌صورت روشن این حالت‌ها را نمایش دهد:

- فردی که پرونده دارد ولی حساب ورود ندارد.
- فردی که بعداً برای خودش حساب می‌سازد.
- فردی که یک حساب دارد و در چند زمینه نقش متفاوتی می‌گیرد.
- فردی که هم‌زمان دانشجو، کارمند، والد یا مدیر است.
- فردی که چند نفر مجاز در شرایط مختلف در پرونده او مشارکت می‌کنند.
- حسابی که نماینده یک فرد نیست و از طرف سازمان یا شخص دیگری اقدام می‌کند.

### 7.3 مسیر سازگاری پیشنهادی

بدون تعیین نام فیزیکی جدول یا فیلد:

1. مفهوم Account از هویت شناختی مستقل باقی بماند.
2. برای هر فرد، هویت Profile Subject مستقل در نظر گرفته شود.
3. اتصال Account به Profile Subject از طریق رابطه صریح و قابل توسعه انجام شود.
4. اتصال حساب در آینده نباید Profile Subject جدید و تکراری بسازد.
5. ChildProfile فعلی در مرحله گذار به‌عنوان داده تاریخی حفظ شود.
6. هرگونه تبدیل ChildProfile به Profile Subject باید با قواعد تشخیص تکراری و کنترل مالکیت انجام شود.

**ممنوعیت مهم:** صرفاً به دلیل وجود ChildProfile برای یک User، نباید نتیجه گرفت که User همان صاحب پرونده کودک است یا تمام Assessmentهای User درباره کودک هستند.

---

## 8. تحلیل Assessment و مالکیت داده

### 8.1 وضعیت فعلی

در مدل فعلی:

`Assessment.userId → User.id`

بنابراین ارزیابی به حسابی که آن را ایجاد کرده یا مالک فعلی آن در منطق موجود است متصل شده است.

در مدل هدف باید بین این مفاهیم تفکیک شود:

- صاحب پرونده یا Subject
- آغازکننده ارزیابی
- پاسخ‌دهنده
- ثبت‌کننده پاسخ
- مشاهده‌کننده یا استفاده‌کننده مجاز
- حسابی که عملیات را انجام داده است

### 8.2 ریسک داده تاریخی

برای Assessmentهای فعلی نمی‌توان بدون شواهد قطعی تشخیص داد که موضوع ارزیابی User بوده یا ChildProfile مرتبط با او.

به همین دلیل:

- `Assessment.userId` باید در دوره گذار حفظ شود.
- نباید همه Assessmentهای والد به ChildProfile منتقل شوند.
- نباید صرفاً از روی band یا سن، Subject را حدس زد.
- برای موارد مبهم باید وضعیت نامشخص یا نیازمند تعیین تکلیف حفظ شود.
- رابطه جدید Subject باید فقط با قواعد قابل اثبات و ثبت منشأ داده برقرار شود.

### 8.3 Response و Score

Response شواهد خام حاصل از یک ارزیابی است، اما به‌تنهایی حقیقت قطعی درباره فرد نیست.

Score نتیجه پردازش Response با الگوریتم مشخص است.

در مدل هدف:

- پاسخ خام باید از نتیجه استنتاج‌شده جدا باشد.
- نسخه فرم و الگوریتم باید قابل ردیابی باشد.
- تغییر نتیجه الگوریتم نباید تاریخچه قبلی را بی‌دلیل از بین ببرد.
- خروجی ارزیابی نباید بدون سیاست اعتبارسنجی به Claim قطعی تبدیل شود.

### 8.4 محدودیت‌های فعلی

در مدل فعلی:

- برای `(assessmentId, itemId)` قید یکتایی تعریف نشده است؛ تنها ایندکس ترکیبی وجود دارد.
- برای `(assessmentId, dimension)` نیز قید یکتایی مشاهده نمی‌شود.
- Service پاسخ موجود را ابتدا جست‌وجو و سپس ایجاد یا به‌روزرسانی می‌کند؛ در اجرای هم‌زمان، نبود قید یکتایی می‌تواند خطر رکورد تکراری ایجاد کند.
- Scoreها به Assessment متصل‌اند، اما منبع و سطح اطمینان مستقل ندارند.

این موارد یافته ممیزی‌اند و در P615 هیچ تغییری برای رفع آن‌ها اعمال نمی‌شود.

---

## 9. تحلیل Report و Insight

### وضعیت فعلی Report

Report شامل موارد زیر است:

- assessmentId
- userId
- payload
- algorithmVersion
- toneProfileId
- modelVersion
- status
- createdAt

این طراحی برای ذخیره خروجی تولیدشده از ارزیابی مفید است.

اما Report فعلی معادل پرونده شناخت جامع نیست.

### شکاف‌ها

- Report به Assessment و User وصل است، نه مستقیماً به Profile Subject.
- محتوای Report در Json ذخیره می‌شود و قرارداد معنایی مستقل برای اجزای شناختی آن وجود ندارد.
- منبع هر گزاره یا نتیجه در سطح فیلد مشخص نیست.
- اعتماد، تأیید، رد یا منسوخ شدن یک گزاره به‌صورت مستقل مدل نشده است.
- تاریخچه تغییر یک Insight مستقل از نسخه گزارش وجود ندارد.
- امکان جمع‌آوری داده از چند منبع و نمایش تعارض آن‌ها به‌صورت ساختاریافته دیده نمی‌شود.

### تفکیک مفهومی لازم

- Assessment: فرایند گردآوری داده
- Response: پاسخ خام
- Score: خروجی محاسباتی
- Report: سند یا خروجی گزارش
- Insight: برداشت یا نتیجه قابل استفاده در پرونده
- Claim: گزاره‌ای درباره فرد
- Evidence: شاهد پشتیبان یا مخالف یک Claim

این مفاهیم نباید صرفاً به دلیل هم‌پوشانی داده در یک JSON ادغام شوند.

---

## 10. تحلیل Consent و Authorization

### وضعیت فعلی

در ChildProfile دو فیلد وجود دارد:

- consentText
- consentAt

این ساختار صرفاً ثبت متن و زمان رضایت را فراهم می‌کند.

### شکاف‌ها نسبت به تصمیم‌های D5 و D6

مدل فعلی به‌صورت مستقل این موارد را نمایش نمی‌دهد:

- رضایت برای چه هدفی صادر شده است.
- رضایت مربوط به کدام دسته داده است.
- چه کسی رضایت داده است.
- رضایت برای کدام Subject ثبت شده است.
- چه کسی و بر اساس چه اختیاری اقدام کرده است.
- رضایت از چه زمانی معتبر است.
- آیا رضایت لغو یا منقضی شده است.
- آیا مجوز مشاهده با مجوز ویرایش یا ثبت اطلاعات تفاوت دارد.

### اصل معماری

Consent و Authorization دو مفهوم جدا هستند.

رضایت، مبنای مجاز بودن یک هدف یا پردازش است؛ Authorization مشخص می‌کند چه Actor در چه شرایطی چه عملیاتی را می‌تواند انجام دهد.

داشتن JWT یا نقش PARENT به‌تنهایی مجوز دسترسی به تمام اطلاعات کودک یا هر Profile دیگر نیست.

### پیشنهاد دوره گذار

- consentText و consentAt فعلی حذف نشوند.
- به‌عنوان شواهد رضایت تاریخی حفظ شوند.
- از تبدیل خودکار آن‌ها به رضایت‌های گسترده و هدف‌محور خودداری شود.
- رضایت‌های جدید باید با هدف، موضوع، ثبت‌کننده و زمان مشخص قابل ردیابی باشند.

---

## 11. تحلیل Job و مهارت‌ها

`Job` یک کاتالوگ شغلی است و شامل `keySkills`، `tools`، `riasecCode` و اطلاعات شغل است.

این مدل درباره شغل و نیازمندی‌های آن داده نگهداری می‌کند، نه درباره مهارت‌های تأییدشده یک فرد.

بنابراین:

- Job.keySkills نباید به‌عنوان مهارت شخص تلقی شود.
- تطبیق فرد با شغل باید از شواهد و Claimهای مرتبط با فرد استفاده کند.
- مهارت فرد باید منبع، سطح، تاریخ و وضعیت اعتبار داشته باشد.
- علاقه، توانایی، مهارت و تجربه نباید در یک مفهوم واحد ادغام شوند.

در آینده اتصال این داده‌ها به Goal و Growth Plan می‌تواند مسیر تحلیل شکاف را ایجاد کند، اما این موضوع خارج از تغییرات اجرایی P615 است.

---

## 12. بررسی API و مرز امنیتی موجود

این بخش صرفاً مرور کد شاخه dev است و جایگزین تست امنیتی یا بررسی runtime نیست.

| ماژول | وضعیت مشاهده‌شده | نتیجه برای معماری Profile |
|---|---|---|
| Auth | مسیر `/auth/me` دارای JWT Guard است. | هویت حساب قابل استخراج است؛ هویت Subject مستقل نیست. |
| Assessment | Controller دارای JWT Guard است و Service مالکیت Assessment را با userId بررسی می‌کند. | برای حساب فعلی مناسب‌تر است، اما Subject و Actor تفکیک نشده‌اند. |
| ChildProfile | Controller بدون JWT Guard است؛ Service فعلی Mock است و در DB ذخیره نمی‌کند. | فعلاً زیرساخت واقعی پرونده کودک محسوب نمی‌شود. |
| Report | Controller دارای Guard نیست و Service گزارش را بر اساس ID پیدا می‌کند. | ریسک جدی دسترسی به گزارش متعلق به حساب دیگر. |
| Users | Controller دارای Guard نیست و Service داده Mock برمی‌گرداند. | نباید مرجع واقعی Profile یا مالکیت تلقی شود. |
| Invites | POST عمومی و GET محدود به JWT و AdminGuard است. | دامنه دعوت‌نامه از پرونده شناخت مستقل است. |
| Wallet | سرویس اعتبار اولیه در جریان ثبت‌نام/تراکنش از مدل Wallet استفاده می‌کند. | دامنه مالی مستقل باقی بماند. |

### ریسک‌های مهم

1. ChildProfile در وضعیت فعلی persistence واقعی ندارد.
2. ChildProfile endpoint در نسخه بررسی‌شده احراز هویت ندارد.
3. Report endpoint در نسخه بررسی‌شده احراز هویت و کنترل مالکیت آشکار ندارد.
4. Users endpoint در نسخه بررسی‌شده احراز هویت ندارد و داده Mock برمی‌گرداند.
5. احراز هویت به‌تنهایی جایگزین بررسی مجوز دسترسی به Subject نیست.
6. ارتباط User و ChildProfile نباید مجوز ضمنی و نامحدود دسترسی به پرونده ایجاد کند.

این موارد باید پیش از عرضه قابلیت پرونده جامع در یک مرحله مستقل اصلاح و تست شوند؛ اما در P615 هیچ کد یا API تغییر نمی‌کند.

---

## 13. نقشه سازگاری داده‌های موجود

این بخش نقشه مفهومی انتقال است، نه دستور اجرای migration.

| داده موجود | حفظ در دوره گذار | نگاشت مفهومی احتمالی | خطر اصلی |
|---|---|---|---|
| User | کامل | Account | اشتباه گرفتن Account با Subject |
| ChildProfile | کامل | Profile Subject + اطلاعات اولیه Profile | تشخیص نادرست هویت یا تکراری شدن فرد |
| Assessment | کامل | Assessment + Actor + Subject پس از تعیین معتبر | نامشخص بودن صاحب واقعی ارزیابی |
| Response | کامل | Evidence خام مرتبط با Assessment | تلقی پاسخ به‌عنوان حقیقت قطعی |
| Score | کامل | نتیجه محاسباتی / منبع Insight | تبدیل Score به Claim قطعی |
| Report | کامل | Report و خروجی تاریخی | فرض مالکیت مستقیم Subject از روی userId |
| Job | کامل | کاتالوگ شغلی | اشتباه گرفتن نیازمندی شغل با مهارت شخص |
| Subscription | کامل | دامنه مالی حساب | اتصال اشتباه به Profile |
| Wallet | کامل | دامنه مالی Account | ادغام اطلاعات مالی با پرونده شناخت |
| WalletTransaction | کامل | دفتر تراکنش مالی | از بین رفتن idempotency یا تاریخچه |
| OtpChallenge | طبق سیاست امنیتی | احراز هویت | اتصال نامعتبر OTP به Subject |
| OtpRateLimit | طبق سیاست امنیتی | کنترل نرخ درخواست | اختلاط با داده پرونده |
| Invite | کامل طبق نیاز محصول | فرایند دعوت | تبدیل دعوت‌نامه به عضویت معتبر بدون تأیید |

### قواعد قطعی مهاجرت آینده

- شناسه‌های موجود تغییر نکنند مگر با طرح سازگاری روشن.
- هیچ رابطه تاریخی بدون مدرک به Subject جدید متصل نشود.
- نگاشت User به Account نباید به معنای نگاشت User به Profile Subject باشد.
- ChildProfileهای موجود باید قابلیت ردیابی به والد اولیه را حفظ کنند.
- اطلاعات نامشخص نباید با حدس تکمیل شوند.
- داده‌های قدیمی و جدید باید در دوره گذار قابل تفکیک باشند.
- گزارش و پاسخ تاریخی باید قابل بازیابی باقی بمانند.
- تبدیل داده باید قابل کنترل، شمارش‌پذیر و قابل ممیزی باشد.

---

## 14. شکاف‌های فنی اولویت‌بندی‌شده

اولویت‌ها برای برنامه‌ریزی مراحل بعدی‌اند؛ به معنی مجوز تغییر در P615 نیستند.

### P0 — پیش‌نیاز امنیت و صحت داده

- کنترل مالکیت و دسترسی Report
- احراز هویت و مجوز دسترسی ChildProfile
- تفکیک Actor و Subject در قراردادهای API
- تعیین مرجع واقعی schema و contract
- تعیین تکلیف Assessmentهای تاریخی با Subject نامشخص

### P1 — هسته هویت و پرونده

- هویت مستقل Profile Subject
- اتصال Account به Subject بدون ایجاد هویت تکراری
- Profile عمومی مستقل از حوزه تخصصی
- Relationship و Membership
- Role Assignment وابسته به زمینه
- سازوکار دسترسی و Authorization

### P2 — لایه شناخت

- Claim
- Evidence
- Provenance
- Confidence
- وضعیت تأیید، رد و منسوخ شدن
- تاریخچه و نسخه‌بندی داده
- اتصال Assessment و Report به Subject

### P3 — رضایت و رشد

- Consent هدف‌محور و دسته‌داده‌ای
- Goal
- Growth Plan
- Progress
- Insightهای مستمر و چندمنبعی

---

## 15. پیشنهاد ترتیب طراحی فیزیکی آینده

این ترتیب صرفاً پیشنهاد معماری برای مرحله بعد است:

1. نهایی‌سازی معنای Account، Profile Subject و اتصال آن‌ها.
2. نهایی‌سازی Relationship، Membership و Role Assignment.
3. تعیین Actor، Owner، Contributor و Viewer.
4. تعریف مدل Consent و Authorization.
5. تعریف Claim، Evidence و Provenance.
6. تعیین رابطه Assessment، Response، Score و Report با Subject.
7. طراحی سازگاری داده‌های قدیمی.
8. طراحی Goal، Growth Plan و Progress.
9. طراحی migrationهای افزایشی و آزمون سازگاری.
10. بررسی قرارداد API و تست دسترسی‌ها.

پیش از شروع طراحی فیزیکی باید قرارداد داده و تصمیم‌های معماری توسط بنیان‌گذار تأیید شوند.

---

## 16. مواردی که هنوز نیازمند بررسی مستقیم محیط محلی‌اند

این ممیزی به GitHub dev دسترسی داشته و فایل‌های شاخه محلی کاربر را مستقیماً نخوانده است.

موارد زیر باید پیش از طراحی migration یا تغییر Prisma در محیط محلی تأیید شوند:

- خروجی `git status`
- شاخه فعال و وضعیت همگامی با `origin/dev`
- محتوای واقعی فایل محلی `contract.prisma`
- محتوای واقعی `schema.prisma`
- وجود یا عدم وجود migrationهای محلی منتشرنشده
- Snapshot فعلی محلی و تطبیق hash آن
- وضعیت migrationهای اعمال‌شده در دیتابیس توسعه
- تعداد رکوردهای واقعی User، ChildProfile، Assessment و Report
- وجود Assessmentهایی که عملاً برای ChildProfile انجام شده‌اند ولی به User متصل‌اند
- وجود داده‌های تکراری یا ناقص
- وضعیت عملیاتی endpointهای مورد اشاره

تا زمان بررسی این موارد، هیچ طرح انتقالی نباید به‌عنوان برنامه قطعی اجرا تلقی شود.

---

## 17. نتیجه نهایی P615

### نتیجه معماری

مدل فعلی Tookepa پایه‌های لازم برای حساب، ارزیابی و گزارش اولیه را دارد، اما برای معماری جامع پرونده شناخت کافی نیست.

مهم‌ترین مسئله، نبود تفکیک پایدار بین Account و Profile Subject است. سایر شکاف‌ها مانند چندنقشی بودن، Relationship، Membership، Consent، Authorization، Claim، Evidence و Provenance تا حد زیادی به همین تفکیک و مدل‌سازی مستقل وابسته‌اند.

### تصمیم‌های تثبیت‌شده

- User فعلی به‌عنوان Account موجود حفظ می‌شود.
- ChildProfile فعلی نباید معادل کامل Profile Subject تلقی شود.
- Assessment و Report تاریخی بدون از دست رفتن شناسه و ارتباط‌های موجود حفظ می‌شوند.
- داده‌های مبهم به Subject جدید منتسب نمی‌شوند.
- Response، Score، Report، Insight، Claim و Evidence از نظر معنایی مستقل می‌مانند.
- Job صرفاً کاتالوگ شغلی است.
- Consent و Authorization مستقل از نقش و احراز هویت طراحی می‌شوند.
- OTP و Wallet در دامنه‌های مستقل خود باقی می‌مانند.
- هیچ migration یا تغییر Prisma در این مرحله مجاز نیست.

### خروجی P615

این سند وضعیت فعلی، شکاف‌های فنی، ریسک‌های امنیتی و مسیر سازگاری داده را ثبت می‌کند.

**P615 یک ممیزی Read-only است؛ هیچ تغییر اجرایی در دیتابیس، Prisma، migration، API یا کد لازم یا انجام‌شده نیست.**

### مرحله پیشنهادی بعدی

P616 — بررسی محلی و نهایی‌سازی قرارداد نگاشت داده:

- تطبیق نسخه محلی با GitHub dev
- بررسی دیتابیس توسعه و وضعیت migrationهای اعمال‌شده
- تعیین تکلیف داده‌های واقعی ChildProfile و Assessment
- تکمیل ماتریس نگاشت داده قدیم به مفاهیم جدید
- ثبت تصمیم‌های لازم برای طراحی فیزیکی

پس از تأیید P616 می‌توان وارد طراحی فیزیکی مدل Prisma شد؛ نه پیش از آن.

---

## 18. الحاقیه P621 — تطبیق C1 تا C10 با سورس و دیتابیس توسعه

- تاریخ: 2026-12-23
- Commit بررسی‌شده: `d84abbb`
- شاخه: `dev`
- وضعیت Git اعلام‌شده و بررسی‌شده توسط مالک: Working Tree پاک؛ `HEAD` و `origin/dev` برابر؛ `git diff --check` بدون خطا
- نوع بررسی: تطبیق مستندات، سورس Prisma و خروجی Queryهای دیتابیس توسعه
- محدودیت: هیچ Migration، تغییر Prisma، API، کد یا داده‌ای در این مرحله انجام نشده است.

### 18.1. تفکیک منابع شواهد

یافته‌های این الحاقیه از سه منبع با سطح اعتبار متفاوت تشکیل شده‌اند:

1. **سورس و قرارداد کد:** `apps/backend/src/prisma/contract.prisma` مرجع قرارداد مدل‌های فعال در ممیزی است. `schema.prisma` نسخه‌ای متفاوت و قدیمی‌تر است و نباید به‌تنهایی مبنای تشخیص مدل فعال قرار گیرد.
2. **دیتابیس توسعه:** خروجی Queryهای ساختار ستون‌ها، Constraints و Ledger که مالک پروژه از دیتابیس توسعه ارسال کرده است.
3. **اسناد مفهومی:** `TOOKEPA_PROFILE_CONCEPTUAL_DATA_MODEL.md` و تصمیم‌های تصویب‌شده C1 تا C10.

این الحاقیه ادعای اتصال مستقیم یا اجرای Query مستقل توسط ممیز ندارد. تعداد رکوردهای داده‌ای جداول اصلی نیز در این مرحله استخراج نشده است.

### 18.2. وضعیت ساختار واقعی گزارش‌شده در دیتابیس

Schemaهای مشاهده‌شده:

- `public`: جداول دامنه برنامه.
- `prisma`: جداول مدیریتی قرارداد و Migration.

جداول عمومی مشاهده‌شده:

`Assessment`, `ChildProfile`, `Invite`, `Job`, `OtpChallenge`, `OtpRateLimit`, `Report`, `Response`, `Score`, `Subscription`, `User`, `Wallet`, `WalletTransaction`.

فیلدهای مهم گزارش‌شده:

| جدول | فیلدهای مهم مشاهده‌شده |
|---|---|
| User | `id`, `phone`, `role`, `createdAt`, `updatedAt` |
| ChildProfile | `id`, `name`, `birthYear`, `band`, `parentId`, `consentText`, `consentAt`, `createdAt` |
| Assessment | `id`, `userId`, `band`, `formId`, `status`, `startedAt`, `completedAt` |
| Response | `id`, `assessmentId`, `itemId` و فیلدهای پاسخ |
| Score | `id`, `assessmentId` و فیلدهای امتیاز |
| Report | `id`, `assessmentId`, `userId`, `payload`, `status`, `algorithmVersion`, `modelVersion`, `toneProfileId`, `createdAt` |
| Wallet | `id`, `userId`, `balance`, timestamps |
| WalletTransaction | `id`, `walletId`, `type`, `amount`, `balanceAfter`, `idempotencyKey`, `description`, `createdAt` |

این فهرست برای اثبات وجود ساختار و ستون‌های گزارش‌شده است؛ نه اثبات صحت یا کامل بودن تمام داده‌های داخل آن‌ها.

### 18.3. روابط و Constraints گزارش‌شده

روابط مهم:

- `Assessment.userId` به `User.id`
- `ChildProfile.parentId` به `User.id`
- `Report.assessmentId` به `Assessment.id`
- `Report.userId` به `User.id`
- `Response.assessmentId` به `Assessment.id`
- `Score.assessmentId` به `Assessment.id`
- `Subscription.userId` به `User.id`
- `Wallet.userId` به `User.id`
- `WalletTransaction.walletId` به `Wallet.id`

قیود مهم:

- `Report.assessmentId` دارای Unique است.
- `Wallet.userId` دارای Unique است.
- `WalletTransaction.idempotencyKey` دارای Unique است.
- `User.phone` و `OtpRateLimit.phone` دارای Unique هستند.
- برای `Invite` در خروجی بررسی‌شده FK مشاهده نشده است.
- برای `Response.itemId` نیز FK در خروجی ارائه‌شده مشاهده نشده است.
- Check Constraintهای مربوط به Role، Band، Status و نوع تراکنش در خروجی وجود داشتند.

**نتیجه قطعی:** قید Unique روی `Report.assessmentId` در وضعیت گزارش‌شده دیتابیس وجود دارد؛ بنابراین مدل فعلی با کاردینالیتی هدف C7 که چند Report برای یک Assessment را مجاز می‌داند، متفاوت است.

### 18.4. تطبیق C1 تا C10

| کد | مفهوم هدف | وضعیت فعلی | نتیجه |
|---|---|---|---|
| C1 | Profile Subject مستقل از Account و Profile منطقی | `User` و `ChildProfile` موجودند؛ موجودیت مستقل و جامع Profile Subject مشاهده نشده است | شکاف معماری |
| C2 | تفکیک Membership، Relationship و Authorization | رابطه محدود والد/فرزند وجود دارد؛ سه مسئولیت مستقل مدل نشده‌اند | شکاف معماری |
| C3 | Role Assignment وابسته به Context | `User.role` نقش سطح Account است | شکاف معماری |
| C4 | Organization و Group | مدل مستقل Organization یا Group در ساختار بررسی‌شده مشاهده نشده است | شکاف معماری |
| C5 | Provenance سراسری | نسخه الگوریتم و مدل در برخی نتایج وجود دارد؛ منشأ عمومی و یکپارچه داده وجود ندارد | پوشش جزئی |
| C6 | تفکیک Subject و مشارکت‌کنندگان Assessment | Assessment به User متصل است؛ تفکیک کامل نقش‌های Subject، Initiator، Respondent، Recorder و Evaluator مشاهده نشده است | شکاف معماری |
| C7 | چند Report مستقل برای یک Assessment | `Report.assessmentId` در دیتابیس Unique است | تعارض مستقیم با کاردینالیتی هدف |
| C8 | Consent و Processing Legal Basis مستقل | ChildProfile فقط `consentText` و `consentAt` دارد؛ مدل جامع مستقل مشاهده نشده است | پوشش محدود |
| C9 | Access Audit مستقل | مدل مستقل Access Audit در قرارداد بررسی‌شده مشاهده نشده است | شکاف معماری |
| C10 | Transaction Time و Valid Time | مدل دوگانه زمانی در ساختار بررسی‌شده مشاهده نشده است | شکاف معماری |

این جدول تطبیق وضعیت فعلی با مدل هدف است؛ به معنی مجوز تغییر فیزیکی نیست.

### 18.5. تحلیل Ledger و Migration

در خروجی Ledger ارسالی، شش رکورد مشاهده شد:

- ایجاد جداول اولیه Prisma.
- دو Migration اولیه در فضای `app`.
- یک رکورد `app` با نام خالی در خروجی CSV و بدون تغییر `core_hash`.
- Migration مربوط به OTP.
- Migration مربوط به Wallet Foundation.

آخرین `destination_core_hash` گزارش‌شده:

`2bc9d8a16e21e902c68ebe18f918e317d2d548510e603170e1ce7ca8f95c3326`

نکته رکورد چهارم:

- ستون `migration_name` در ساختار گزارش‌شده `NOT NULL` است.
- مقدار خالی CSV را نباید NULL قطعی معرفی کرد؛ محتمل است مقدار رشته خالی باشد.
- `origin_core_hash` و `destination_core_hash` برابر گزارش شده‌اند.
- `operations` برای آن رکورد خالی گزارش شده است.
- بنابراین از نظر تغییر ساختار، رکورد ظاهراً No-op است؛ علت ثبت آن هنوز مشخص نیست و نباید حدس زده شود.

### 18.6. ریسک‌های مرتبط با مالکیت و امنیت

ممیزی سورس قبلی موارد زیر را ثبت کرده است:

- ChildProfile Controller در بررسی قبلی Guard احراز هویت و استخراج امن والد از درخواست را نشان نمی‌داد.
- ChildProfile Service در بررسی قبلی نمونه Hard-coded برمی‌گرداند و TODO مربوط به Persistence داشت.
- Report Controller و Service در بررسی قبلی کنترل کامل احراز هویت و مالکیت را نشان نمی‌دادند.
- Users endpoint در بررسی قبلی داده Hard-coded برمی‌گرداند.

این موارد باید در بازبینی کد اجرایی و تست امنیتی مجدداً بررسی شوند. این سند به‌تنهایی اثبات نمی‌کند که هر مسیر در محیط عملیاتی اکنون قابل سوءاستفاده است.

**قاعده:** تا پیش از رفع و آزمون کنترل مالکیت و Authorization، این Endpointها نباید زیرساخت امن پرونده جامع تلقی شوند.

### 18.7. تصمیم‌های تثبیت‌شده برای طراحی بعدی

- C1 تا C10 در سطح مفهومی تصویب‌شده باقی می‌مانند.
- قرارداد داده تفصیلی باید پیش از طراحی فیزیکی تکمیل و توسط بنیان‌گذار تأیید شود.
- `User` فعلی مبنای Account باقی می‌ماند؛ تبدیل آن به Profile Subject مجاز نیست.
- `ChildProfile` فعلی معادل کامل Profile Subject نیست.
- Assessmentهای تاریخی تا زمان اثبات Subject واقعی به فرد جدید منتسب نمی‌شوند.
- `Report.assessmentId` تا زمان Migration جداگانه و تأییدشده Unique باقی می‌ماند.
- Wallet، WalletTransaction، Subscription و OTP از دامنه Profile جدا باقی می‌مانند.
- هیچ Migration اجراشده‌ای بازنویسی نمی‌شود.
- هیچ داده‌ای برای تطبیق ظاهری با مدل هدف حذف یا با حدس تکمیل نمی‌شود.

### 18.8. موارد لازم پیش از طراحی Migration

موارد زیر همچنان نیازمند بررسی محلی یا تصمیم جداگانه‌اند:

- تعداد واقعی User، ChildProfile، Assessment، Response، Score و Report.
- بررسی داده‌های ChildProfile و امکان تشخیص هویت مستقل هر کودک.
- بررسی اینکه آیا Assessment تاریخی واقعاً برای صاحب حساب انجام شده یا فرد دیگری.
- بررسی ارتباط واقعی Reportها با پرداخت‌کننده و درخواست‌کننده.
- تأیید Hash و Snapshot قرارداد محلی.
- تطبیق کامل Migrationهای محلی با Ledger دیتابیس.
- بررسی رفتار واقعی Endpointها و تست‌های دسترسی.
- تعیین سیاست حقوقی Consent و Processing Legal Basis.
- تأیید قرارداد داده تفصیلی توسط بنیان‌گذار.

### 18.9. نتیجه P621

P621 تطبیق Read-only مدل مفهومی C1 تا C10 را با قرارداد Prisma، ساختار گزارش‌شده دیتابیس و Ledger تکمیل کرد.

**خروجی:** شکاف‌های معماری و تعارض C7 مستند شدند؛ قرارداد داده تفصیلی در سند مستقل تکمیل شده است.

**محدودیت:** هیچ تغییر Prisma، Migration، دیتابیس، API، کد یا داده‌ای انجام نشده است. وضعیت واقعی تعداد و محتوای رکوردها همچنان نیازمند بررسی جداگانه است.

---

## 19. الحاقیه P623 — بررسی زنده دیتابیس، قرارداد Prisma و وضعیت Migration

- تاریخ: 2026-12-23
- مبنای Git گزارش‌شده: `082e2de (HEAD -> dev, origin/dev) 14051002:RoadMap`
- نوع بررسی: Read-only؛ بررسی ساختار دیتابیس توسعه، تعداد رکوردها، قیود، ایندکس‌ها و مدل‌های قرارداد Prisma
- منبع شواهد دیتابیس: خروجی Queryهای اجراشده توسط مالک پروژه و ارائه‌شده در همین مرحله
- محدودیت: ممیز مستقیماً به دیتابیس محلی متصل نشده است؛ نتایج بر اساس خروجی‌های ارائه‌شده ثبت می‌شوند.
- نتیجه اجرایی: هیچ Migration، تغییر Prisma، تغییر دیتابیس، API، کد یا داده‌ای انجام نشده است.

### 19.1. مسیر واقعی Migration — بررسی قبلی و تأیید مجدد

**این موضوع قبلاً در P615 بررسی و مستند شده است و نباید دوباره به‌عنوان کار انجام‌نشده درخواست شود.**

مسیر Migrationهای برنامه:

`apps/backend/migrations/app/`

فایل‌های بررسی‌شده در ممیزی قبلی:

- `apps/backend/migrations/app/20261212T1753_init/migration.ts`
- `apps/backend/migrations/app/20261212T1810_init/migration.ts`
- `apps/backend/migrations/app/20261215T2038_add_otp_persistence/migration.ts`
- `apps/backend/migrations/app/20261217T1524_add_wallet_foundation/migration.ts`

در بررسی امروز، محتویات پوشه زیر نیز مشاهده شد:

`apps/backend/src/prisma/`

فایل‌های موجود در آن:

- `contract.d.ts`
- `contract.json`
- `contract.prisma`
- `db.ts`
- `prisma.module.ts`
- `prisma.service.ts`
- `schema.prisma`

این پوشه محل Migrationها نیست؛ نبود پوشه Migration در `src/prisma` نباید با نامشخص بودن مسیر واقعی Migration اشتباه گرفته شود.

**قاعده جلوگیری از دوباره‌کاری:** پیش از درخواست هر بررسی جدید درباره مسیر Migration، ابتدا بخش 5 این سند و این بخش بررسی شود. مسیر فوق و چهار Migration نام‌برده‌شده قبلاً شناسایی شده‌اند. فقط اگر تغییر جدیدی در ساختار مخزن یا Migrationها گزارش شد، بررسی تکمیلی لازم است.

### 19.2. وضعیت Git و فایل‌های محلی

وضعیت گزارش‌شده در 2026-12-23:

- شاخه: `dev`
- آخرین Commit: `082e2de`
- `HEAD` و `origin/dev` برابر گزارش شده‌اند.
- وضعیت Working Tree:

  - `.idea/workspace.xml` دارای تغییر محلی است.
  - `TOOKEPA_PROFILE_PHYSICAL_DATA_DESIGN.md` فایل جدید و Untracked است.

نکات نگهداری:

- تغییر محلی `.idea/workspace.xml` نباید بازگردانی یا بازنویسی شود.
- فایل `TOOKEPA_PROFILE_PHYSICAL_DATA_DESIGN.md` سند طراحی فیزیکی پیشنهادی P622 است و در وضعیت Git گزارش‌شده هنوز Untracked بوده است.
- Untracked بودن سند به معنی حذف یا نامعتبر بودن محتوای آن نیست.
- این ممیزی نباید بدون درخواست مالک، فایل طراحی فیزیکی را Commit، حذف یا جایگزین کند.

### 19.3. وضعیت تصمیم‌های معماری P621 و P622

- قرارداد منطقی جامع Profile در P621/P622 به تأیید بنیان‌گذار رسیده است.
- این تأیید فقط ناظر بر قرارداد منطقی دامنه است.
- سند `TOOKEPA_PROFILE_PHYSICAL_DATA_DESIGN.md` در P622 ایجاد شده و وضعیت آن Proposed Physical Architecture — Pending Technical Review and Separate Founder Approval است.
- طراحی فیزیکی هنوز مجوز اجرای Migration یا تغییر مدل Prisma محسوب نمی‌شود.
- هیچ‌یک از نتایج پروفایل‌سازی P623 به‌تنهایی مجوز تغییر ساختار فیزیکی نیست.

### 19.4. جداول و تعداد رکوردهای دیتابیس توسعه

جداول عمومی مشاهده‌شده:

`Assessment`, `ChildProfile`, `Invite`, `Job`, `OtpChallenge`, `OtpRateLimit`, `Report`, `Response`, `Score`, `Subscription`, `User`, `Wallet`, `WalletTransaction`

تعداد رکوردهای گزارش‌شده:

| جدول | تعداد |
|---|---:|
| Assessment | 0 |
| ChildProfile | 0 |
| Invite | 0 |
| Job | 0 |
| OtpChallenge | 11 |
| OtpRateLimit | 1 |
| Report | 0 |
| Response | 0 |
| Score | 0 |
| Subscription | 0 |
| User | 1 |
| Wallet | 1 |
| WalletTransaction | 1 |

Role تنها User موجود در خروجی، `STUDENT` گزارش شده است.

**نتیجه مهم:** در دیتابیس توسعه فعلی هیچ رکوردی از ChildProfile، Assessment، Report، Response یا Score وجود ندارد. بنابراین در این محیط امکان اعتبارسنجی نگاشت داده تاریخی، تشخیص مالک واقعی Assessmentها، بررسی داده‌های تکراری یا تعیین Subject واقعی گزارش‌های قدیمی وجود ندارد.

صفر بودن داده در محیط توسعه، دلیل بر نبود نیاز دامنه‌ای یا غیرضروری بودن موجودیت‌های قرارداد هدف نیست.

### 19.5. ساختار ستون‌های مهم گزارش‌شده

| جدول | ستون‌های مشاهده‌شده |
|---|---|
| User | `id`, `phone`, `role`, `createdAt`, `updatedAt` |
| ChildProfile | `id`, `parentId`, `name`, `birthYear`, `band`, `consentText`, `consentAt`, `createdAt` |
| Assessment | `id`, `userId`, `band`, `formId`, `status`, `startedAt`, `completedAt` |
| Response | `id`, `assessmentId`, `itemId`, `valueNum`, `valueText`, `answeredAt` |
| Score | `id`, `assessmentId`, `dimension`, `value`, `algorithmVersion` |
| Report | `id`, `assessmentId`, `userId`, `payload`, `status`, `algorithmVersion`, `modelVersion`, `toneProfileId`, `createdAt` |

سایر ستون‌های Wallet و OTP نیز در بررسی ساختاری قبلی ثبت شده‌اند.

### 19.6. تطبیق Constraints و روابط

روابط خارجی گزارش‌شده:

- `Assessment.userId` → `User.id`
- `ChildProfile.parentId` → `User.id`
- `Report.assessmentId` → `Assessment.id`
- `Report.userId` → `User.id`
- `Response.assessmentId` → `Assessment.id`
- `Score.assessmentId` → `Assessment.id`
- `Subscription.userId` → `User.id`
- `Wallet.userId` → `User.id`
- `WalletTransaction.walletId` → `Wallet.id`

قیود یکتایی گزارش‌شده:

- `User.phone`
- `OtpRateLimit.phone`
- `Report.assessmentId`
- `Wallet.userId`
- `WalletTransaction.idempotencyKey`

برای `Invite` و `Response.itemId` در خروجی بررسی‌شده Foreign Key مشاهده نشده است.

Check Constraintهای گزارش‌شده:

- Role: `STUDENT`, `PARENT`, `SCHOOL`, `ADMIN`
- Band: `BAND_7_10`, `BAND_11_14`, `BAND_15_18`
- Assessment Status: `IN_PROGRESS`, `COMPLETED`, `ABANDONED`
- Report Status: `PENDING`, `GENERATED`, `PAID`, `FAILED`
- Invite Role: `PARENT`, `SCHOOL`
- Invite Status: `PENDING`, `APPROVED`, `REJECTED`
- WalletTransaction Type: `CREDIT`, `DEBIT`

مقادیر NOT NULL که ابزار Query به شکل Constraintهای نام‌گذاری‌شده `2200_..._not_null` نمایش داده است، نباید با Check Constraintهای کسب‌وکاری اشتباه گرفته شوند.

### 19.7. تطبیق ایندکس‌های دیتابیس زنده با contract.prisma

ایندکس‌های گزارش‌شده در دیتابیس:

- Assessment: Primary Key و `Assessment.userId`
- ChildProfile: Primary Key و `ChildProfile.parentId`
- Report: Primary Key، Unique روی `assessmentId` و ایندکس `userId`
- Response: Primary Key، ایندکس `assessmentId` و ایندکس ترکیبی `(assessmentId, itemId)`
- Score: Primary Key و ایندکس `assessmentId`
- Subscription: Primary Key و ایندکس `userId`
- User: Primary Key و Unique روی `phone`
- Wallet: Primary Key و Unique روی `userId`
- WalletTransaction: Primary Key، Unique روی `idempotencyKey` و ایندکس‌های `walletId` و `(walletId, createdAt)`
- OtpChallenge: Primary Key و ایندکس‌های `(phone, createdAt)` و `expiresAt`
- OtpRateLimit: Primary Key و Unique روی `phone`

تطبیق با مدل‌های استخراج‌شده از `contract.prisma`:

ایندکس‌هایی که در قرارداد Prisma مشاهده شده و در دیتابیس نیز گزارش شده‌اند:

- Response: `(assessmentId, itemId)`
- Score: `(assessmentId)`
- OtpChallenge: `(phone, createdAt)` و `(expiresAt)`
- WalletTransaction: `(walletId, createdAt)`

ایندکس‌های اضافی مشاهده‌شده در دیتابیس که در مدل‌های بررسی‌شده قرارداد Prisma تعریف نشده‌اند:

- `Assessment.userId`
- `ChildProfile.parentId`
- `Report.userId`
- `Response.assessmentId`
- `Subscription.userId`
- `WalletTransaction.walletId`

تحلیل اولیه:

- ایندکس `Response.assessmentId` ممکن است به دلیل وجود ایندکس ترکیبی `(assessmentId, itemId)` از نظر پیشوندی تکراری باشد.
- ایندکس `WalletTransaction.walletId` نیز ممکن است با ایندکس `(walletId, createdAt)` هم‌پوشانی داشته باشد.
- این موارد صرفاً کاندیدای بررسی هستند؛ حذف هیچ‌کدام توصیه یا تأیید نشده است.
- منشأ ایندکس‌های اضافی باید با Migrationها، Snapshotها و Queryهای واقعی تطبیق داده شود.
- پیش از هر تصمیم، کاربرد عملیاتی، هزینه نگهداری و برنامه‌های Query باید بررسی شوند.

**قاعده:** صرف مشاهده ایندکس اضافی، مجوز حذف یا بازنویسی Migration نیست.

### 19.8. مدل‌های استخراج‌شده از contract.prisma

مدل‌های مهم و روابط مشاهده‌شده:

- `User`: حساب کاربری، phone یکتا، role، timestamps و ارتباط با ChildProfile، Assessment، Report، Subscription و Wallet.
- `ChildProfile`: متصل به User از طریق `parentId` و شامل اطلاعات پایه و رضایت فعلی.
- `Assessment`: متصل به User و دارای band، formId، status، startedAt و completedAt؛ دارای Responseها، Scoreها و رابطه یک‌به‌یک فعلی با Report.
- `Response`: متصل به Assessment، دارای itemId و مقادیر پاسخ؛ ایندکس ترکیبی `(assessmentId, itemId)`.
- `Score`: متصل به Assessment، دارای dimension، value و algorithmVersion.
- `Report`: متصل به Assessment و User، دارای payload و نسخه‌های الگوریتم/مدل؛ `assessmentId` یکتا.
- `Subscription`: متصل به User.
- `Invite`: در مدل بررسی‌شده رابطه Foreign Key ندارد.
- `Wallet`: متصل به User با یکتایی userId.
- `WalletTransaction`: متصل به Wallet و دارای idempotencyKey یکتا.
- `OtpChallenge`: دارای phone، codeHash، expiresAt، attempts، consumedAt و createdAt.
- `OtpRateLimit`: دارای phone یکتا، windowStartedAt، requestCount، blockedUntil و updatedAt.

این استخراج، قرارداد مدل‌های موجود را توصیف می‌کند و نباید به‌عنوان تأیید مدل فیزیکی آینده تفسیر شود.

### 19.9. یافته‌های معماری و محدودیت نگاشت داده

با توجه به ساختار و شمارش داده‌ها:

1. `User` و `ChildProfile` فعلی جایگزین کامل Account و ProfileSubject نیستند.
2. رابطه `Assessment.userId` فقط اتصال فعلی Assessment به حساب را اثبات می‌کند؛ به‌تنهایی Subject واقعی ارزیابی را اثبات نمی‌کند.
3. `Report.userId` نیز به‌تنهایی پرداخت‌کننده، درخواست‌کننده یا صاحب پرونده را مشخص نمی‌کند.
4. `Report.assessmentId` در مدل فعلی Unique است و با کاردینالیتی هدف چند Report برای یک Assessment تفاوت دارد.
5. `Response` و `Score` به‌تنهایی Claim، Evidence یا Insight در مدل هدف محسوب نمی‌شوند.
6. نبود داده تاریخی در جداول اصلی محیط توسعه، امکان آزمون عملی قواعد نگاشت را فراهم نمی‌کند.
7. نبود Unique Constraint روی `(assessmentId, itemId)` و `(assessmentId, dimension)` در خروجی بررسی‌شده باید در تحلیل هم‌زمانی و Queryهای سرویس لحاظ شود؛ اما در این مرحله هیچ Constraint جدیدی تصویب نشده است.

### 19.10. وضعیت موارد باز و بررسی‌های انجام‌نشده

موارد زیر همچنان باز هستند:

- تعیین منشأ ایندکس‌های اضافی و تطبیق دقیق آن‌ها با تمام Migrationها و Snapshotها.
- بررسی رفتار Queryها و Serviceها برای ارزیابی ضرورت ایندکس‌های هم‌پوشان.
- بررسی معنای دقیق `temporal.UpdatedAt` و نگاشت فیزیکی آن به timestamp در قرارداد فعال.
- بررسی کامل Hash قرارداد محلی و Snapshot جاری در کنار Git.
- بررسی تست‌های عملی و رفتار هم‌زمانی Response و Score.
- تعیین قواعد نگاشت ChildProfile و Assessment فقط در صورت وجود داده تاریخی قابل بررسی.
- تعیین تکلیف مالکیت، درخواست‌کننده و پرداخت‌کننده Report در مدل هدف.
- بررسی جداگانه امنیت و Authorization سرویس‌ها و Endpointها.
- بازبینی فنی طرح فیزیکی P622 و اخذ تأیید جداگانه پیش از هر تغییر اجرایی.

مواردی که قبلاً انجام شده‌اند و نباید دوباره به‌عنوان کار اولیه درخواست شوند:

- شناسایی مسیر Migration در `apps/backend/migrations/app/` در P615.
- شناسایی چهار فایل Migration نام‌برده‌شده در بخش 19.1.
- بررسی ستون‌ها و روابط اصلی دیتابیس توسعه.
- بررسی Constraints و قیود Unique گزارش‌شده.
- استخراج شمارش رکوردهای جداول.
- استخراج مدل‌های اصلی از `contract.prisma`.
- مقایسه اولیه ایندکس‌های قرارداد و دیتابیس.
- بررسی وضعیت Git گزارش‌شده در این الحاقیه.

### 19.11. برنامه ادامه P623

ادامه بررسی باید فقط بر موارد باز متمرکز باشد و نتایج بخش‌های 19.1 تا 19.10 را دوباره تولید نکند.

ترتیب پیشنهادی:

1. بررسی منشأ ایندکس‌های اضافی با رجوع به Migrationهای موجود و Snapshotها.
2. بررسی دقیق نگاشت temporal در قرارداد فعال و پیاده‌سازی ORM.
3. تطبیق Hash و نسخه فایل‌های محلی با Git و Snapshot.
4. بررسی رفتار Serviceها و تست‌های هم‌زمانی، بدون تغییر کد.
5. تکمیل گزارش شواهد و موارد نامشخص برای بازبینی طرح فیزیکی P622.

### 19.12. نتیجه P623

P623 اطلاعات ساختاری و وضعیت داده محیط توسعه را با جزئیات بیشتری ثبت کرد.

نتیجه قطعی این مرحله:

- مسیر Migration از قبل در P615 مشخص شده است.
- ساختار و قیود اصلی جداول توسعه گزارش شده‌اند.
- جداول اصلی Profile و Assessment در دیتابیس توسعه فعلی خالی هستند.
- چند اختلاف در ایندکس‌های قرارداد و دیتابیس مشاهده شده که نیازمند ردیابی منشأ است.
- نگاشت داده تاریخی و تعیین Subject واقعی از دیتابیس خالی قابل اثبات نیست.
- قرارداد منطقی Profile تصویب شده، اما طرح فیزیکی P622 همچنان نیازمند بازبینی فنی و تأیید جداگانه است.

**محدودیت اجرایی:** در P623 هیچ تغییر Prisma، Migration، دیتابیس، API، کد یا داده انجام نشده است.

### 19.13. نتایج تکمیلی ممیزی P623

این بخش ادامه مستقیم بررسی‌های قبلی است و نتایج زیر بر اساس فایل‌های شاخه GitHub `dev` و شواهد ارائه‌شده در همین ممیزی ثبت می‌شود. این بررسی Read-only بوده است.

#### 19.13.1. منشأ ایندکس‌های WalletTransaction

در فایل:

`apps/backend/migrations/app/20261217T1524_add_wallet_foundation/migration.ts`

دو ایندکس زیر تعریف شده‌اند:

- `WalletTransaction_walletId_createdAt_idx_5931d2fb` روی `(walletId, createdAt)`
- `WalletTransaction_walletId_idx_2e003173` روی `(walletId)`

بنابراین منشأ هر دو ایندکس، Migration مستقل Wallet در تاریخ 2026-12-17 است، نه Migration اولیه.

هر دو ایندکس در Snapshot مقصد همین Migration نیز وجود دارند.

نکته حل‌نشده: خروجی قبلی `git grep` محلی، ایندکس مستقل `walletId` را نشان نداده بود؛ درحالی‌که تعریف آن در نسخه GitHub بررسی‌شده وجود دارد. علت اختلاف نسخه محلی و نسخه GitHub بدون بررسی وضعیت دقیق فایل محلی در همان زمان قطعی نیست. از این اختلاف نباید نتیجه‌ای درباره tracked/untracked بودن فایل گرفت.

#### 19.13.2. تطبیق چهار Snapshot

زنجیره Snapshotها بر اساس `migration.json`:

| Migration | Snapshot مقصد |
|---|---|
| `20261212T1753_init` | `de0326a8209b6a1a2663b6c532079b8e86f21dae6728979fa9cb63826a867b5e` |
| `20261212T1810_init` | `7a07ac7a6f2fc618f73542210f9e80a91979d85b890e9db655bd8ba81e93704a` |
| `20261215T2038_add_otp_persistence` | `02842a4c8c5143e583b6ebcc930ef89e8eb0b2cb6ccb63970ac4aac6aa4961fb` |
| `20261217T1524_add_wallet_foundation` | `2bc9d8a16e21e902c68ebe18f918e317d2d548510e603170e1ce7ca8f95c3326` |

نتایج:

- پنج ایندکس Assessment، ChildProfile، Report، Response و Subscription در Snapshot مربوط به Migration اولیه دامنه وجود دارند.
- ایندکس‌های WalletTransaction در Snapshot مقصد Migration کیف پول ظاهر می‌شوند.
- `apps/backend/src/prisma/contract.json` با محتوای Snapshot نهایی `2bc9d8a1...` در مقایسه JSON برابر است.
- `profileHash` چهار Snapshot یکسان است؛ این مقدار به‌تنهایی شناسه نسخه فیزیکی نیست.

نتیجه: Snapshot نهایی کیف پول با قرارداد Storage تولیدشده فعلی تطبیق دارد و اختلاف محتوایی در مقایسه انجام‌شده مشاهده نشد.

#### 19.13.3. معنای temporal.UpdatedAt

در `contract.prisma` فیلدهای زیر از `temporal.UpdatedAt` استفاده می‌کنند:

- `User.updatedAt`
- `OtpRateLimit.updatedAt`
- `Wallet.updatedAt`

در قرارداد تولیدشده `contract.d.ts` برای این فیلدها رفتارهای زیر ثبت شده است:

- `onCreate: timestampNow`
- `onUpdate: timestampNow`

بنابراین `temporal.UpdatedAt` علاوه بر نوع زمانی، رفتار تولید مقدار در زمان ایجاد و به‌روزرسانی Mutationهای ORM را نیز تعریف می‌کند.

Migrationهای بررسی‌شده ستون‌ها را با نوع `timestamptz(3) NOT NULL` ایجاد می‌کنند. در عملیات بررسی‌شده، Trigger دیتابیسی متناظر مشاهده نشده است.

نتیجه: رفتار `onUpdate` را نباید تضمین PostgreSQL برای تغییر مستقیم SQL تلقی کرد؛ این رفتار در قرارداد اجرایی ORM تعریف شده است.

#### 19.13.4. بررسی هم‌زمانی OTP و Wallet

**OTP و درخواست کد**

در `apps/backend/src/modules/auth/auth.service.ts`، مسیر `requestOtp` از Transaction و قفل `forUpdate()` روی رکورد `OtpRateLimit` استفاده می‌کند.

این طراحی برای هماهنگ‌کردن درخواست‌های هم‌زمان یک شماره تلفن در نظر گرفته شده است.

بااین‌حال، تست Integration مستقل برای چند درخواست هم‌زمان `requestOtp` در فایل‌های بررسی‌شده مشاهده نشد.

**OTP و تأیید کد**

در مسیر `verifyOtp`، چالش مصرف‌نشده داخل Transaction با `forUpdate()` قفل می‌شود و بررسی، افزایش attempts و مصرف چالش در همان Transaction انجام می‌شوند.

تست Integration زیر در `apps/backend/src/modules/auth/auth.service.integration.spec.ts` وجود دارد:

`serializes concurrent verification attempts and grants welcome credit only once`

#### 19.13.5. تکمیل شواهد هم‌زمانی OTP و Wallet — 2026-12-23

- **Branch:** `dev`
- **Implementation/source commits:**
  - PR-01 و PR-02: `ee1c0ff16b9d76aed161726bcae058d1faac8246` — منبع تست‌های هم‌زمانی OTP.
  - PR-03: `a2745111a1c1f7f2606529ad03604808281e28e5` — تغییرات سرویس و تست واحد Wallet.
  - PR-04: `e95434d37bb5ff3e83e7a972701a25f48a4c371e` — منبع تست تراکنش‌های مستقل PostgreSQL.
- **Test execution commit:** SHA دقیق کامیتی که خروجی اجرای تست‌ها در آن ثبت شده، در شواهد اجرای موجود مستقلاً ثبت نشده است؛ بنابراین به هیچ‌یک از کامیت‌های منبع یا کامیت مستندسازی نسبت داده نمی‌شود.
- **Method:** اجرای تست‌های واحد و یکپارچه‌سازی PostgreSQL؛ این نتایج صرفاً مبتنی بر بررسی کد نیستند.

**PR-01 — درخواست هم‌زمان OTP**

تست اختصاصی درخواست‌های هم‌زمان OTP به فایل `apps/backend/src/modules/auth/auth.service.integration.spec.ts` اضافه و در پایگاه داده ایزوله `tookepa_otp_test` اجرا شد.

نتیجه ثبت‌شده:
- چهار درخواست هم‌زمان.
- سه درخواست موفق و یک درخواست با HTTP 429.
- تعداد ارسال و تعداد درخواست ثبت‌شده برابر سه.
- وضعیت محدودیت درخواست و Challenge فعال بررسی شد.

وضعیت: `TEST_PASSED`.

**PR-02 — تأیید هم‌زمان OTP**

تست تأیید هم‌زمان OTP اجرا شد. از دو تلاش هم‌زمان، دقیقاً یک تلاش موفق و یک تلاش با خطای Unauthorized خاتمه یافت و اعتبار خوشامدگویی فقط یک بار اعطا شد.

وضعیت: `TEST_PASSED`.

**PR-03 — سخت‌سازی grantWelcomeCredit**

در `apps/backend/src/modules/wallet/wallet.service.ts`، پس از اطمینان از وجود Wallet، ردیف آن با `forUpdate()` قفل می‌شود؛ سپس کلید تکرارپذیری بررسی و در صورت وجود رکورد قبلی از ایجاد اعتبار مجدد جلوگیری می‌شود.

تست‌های واحد برای ترتیب قفل و بررسی کلید، رکورد موجود و نبود ردیف قابل قفل اضافه شدند.

فرمان اجرا:

`npm run test --workspace=apps/backend -- --run src/modules/wallet/wallet.service.spec.ts`

نتیجه: 13 تست موفق. Build بک‌اند نیز موفق بود.

وضعیت: `IMPLEMENTED_AND_TESTED`.

**PR-04 — تراکنش‌های مستقل و هم‌زمان PostgreSQL**

تست یکپارچه‌سازی، هشت تراکنش مستقل را به‌صورت هم‌زمان اجرا کرد که هرکدام `WalletService.grantWelcomeCredit` را برای یک کاربر فراخوانی می‌کردند.

نتایج بررسی‌شده:
- هر هشت تراکنش با موفقیت تکمیل شدند.
- موجودی نهایی Wallet برابر 300000 بود.
- رکورد دارای کلید مورد انتظار `welcome-credit:<userId>:v1` با نوع `CREDIT`، مبلغ 300000 و `balanceAfter` برابر 300000 بررسی شد.

فرمان اجرای تست یکپارچه‌سازی:

`npm run test --workspace=apps/backend -- --run src/modules/auth/auth.service.integration.spec.ts`

نتیجه: هر 9 تست فایل موفق شدند؛ از جمله تست جدید تراکنش‌های مستقل Wallet.

**محدودیت شواهد PR-04:** تست، تعداد رکوردهای دارای کلید یکسان را به‌طور مستقل با Query شمارش نمی‌کند. تضمین حداکثر یک رکورد از Unique Constraint موجود روی `idempotencyKey` ناشی می‌شود. همچنین این نتیجه رفتار عمومی همه عملیات Credit/Debit را اثبات نمی‌کند.

**محدودیت محیط اجرا:** تست‌های Integration مربوط به OTP و Wallet فقط باید با `RUN_OTP_INTEGRATION=true` و اتصال به `tookepa_otp_test` اجرا شوند؛ اجرای آن‌ها روی `tookepa_dev` یا Production مجاز نیست.

**عدم تغییر ساختار داده:** این تکمیل شواهد شامل تغییر Prisma contract، Schema یا Migration نیست.

این تست دو درخواست هم‌زمان تأیید OTP را بررسی می‌کند و انتظار دارد فقط یکی موفق شود و اعتبار خوشامدگویی فقط یک بار ثبت شود.

شرط اجرای تست:

- فعال‌سازی با `RUN_OTP_INTEGRATION=true`
- استفاده از دیتابیس مستقل `tookepa_otp_test`
- عدم اجرا روی دیتابیس توسعه `tookepa_dev`

در این ممیزی، کد تست بررسی شده ولی تست اجرا نشده است.

**Wallet**

فایل `apps/backend/src/modules/wallet/wallet.service.spec.ts` چهار تست مستقیم دارد.

در سرویس Wallet، کلید ثابت زیر برای اعتبار خوشامدگویی استفاده می‌شود:

`welcome-credit:<userId>:v1`

قید Unique روی `idempotencyKey` از ثبت دو تراکنش با یک کلید یکسان جلوگیری می‌کند.

بااین‌حال، تست هم‌زمانی مستقلی برای فراخوانی مستقیم `grantWelcomeCredit` مشاهده نشد. مسیر فعلی OTP از Transaction و قفل‌گذاری استفاده می‌کند، اما رفتار متد Wallet در فراخوانی‌های هم‌زمان مستقل هنوز اثبات نشده است.

موارد باز:

1. تست هم‌زمانی مستقل برای `requestOtp`.
2. تست هم‌زمانی مستقل برای `grantWelcomeCredit`.
3. تعیین رفتار مطلوب Wallet در برخورد Unique و تبدیل آن به نتیجه Idempotent، در صورت نیاز به فراخوانی مستقل.
4. تست عملیات عمومی Debit/Credit پس از طراحی و پیاده‌سازی آن‌ها؛ این عملیات در سرویس فعلی بررسی‌شده وجود ندارند.

#### 19.13.5.1. سابقه ممیزی اولیه — یافته‌های منسوخ‌شده

متن این زیربخش، وضعیت زمان ممیزی اولیه را حفظ می‌کند و نباید به‌عنوان وضعیت فعلی خوانده شود. یافته‌های مربوط به نبود تست هم‌زمانی درخواست OTP و Wallet با نتایج تکمیلی بخش 19.13.5 superseded شده‌اند. این سابقه برای حفظ منشأ و تاریخچه تصمیم‌ها نگه داشته شده است.

#### 19.13.6. جمع‌بندی وضعیت فعلی

| موضوع | نتیجه فعلی |
|---|---|
| منشأ دو ایندکس WalletTransaction | مشخص شد؛ Migration کیف پول |
| زنجیره چهار Snapshot | مشخص و تطبیق شد |
| قرارداد Storage فعلی و Snapshot نهایی | برابر |
| معنای temporal.UpdatedAt | رفتار onCreate و onUpdate در ORM |
| قفل‌گذاری تأیید OTP | در کد وجود دارد |
| تست هم‌زمانی تأیید OTP | اجرا شده؛ یک موفقیت و یک Unauthorized |
| تست هم‌زمانی درخواست OTP | اجرا شده؛ سه موفقیت و یک HTTP 429 از چهار درخواست |
| تست واحد Wallet | 13 تست موفق |
| تست هم‌زمانی مستقل Wallet | هشت تراکنش مستقل PostgreSQL موفق؛ موجودی نهایی 300000 |
| عملیات عمومی Debit/Credit | خارج از دامنه شواهد فعلی؛ صحت و هم‌زمانی آن‌ها اثبات نشده است |

#### 19.13.7. اقدامات باقی‌مانده

- تعیین علت اختلاف خروجی Git محلی با نسخه GitHub درباره ایندکس Wallet؛ این مورد همچنان `NOT_PROVEN` است.
- بررسی Query Plan و بار واقعی پیش از تصمیم درباره حذف ایندکس‌های هم‌پوشان.
- بررسی عملیات عمومی Debit/Credit پس از طراحی و پیاده‌سازی آن‌ها؛ تست‌های فعلی صحت یا هم‌زمانی این عملیات را اثبات نمی‌کنند.
- هرگونه توسعه بیشتر Idempotency باید با سناریوهای واقعی و مستقل از مسیر اعتبار خوشامدگویی ارزیابی شود.

**محدودیت شواهد:** اجرای موفق تست‌های ثبت‌شده فقط مسیرهای مشخص‌شده OTP و اعتبار خوشامدگویی را پوشش می‌دهد. این نتایج صحت همه عملیات Wallet، رفتار Production یا اجرای Migration را اثبات نمی‌کنند.

**محدودیت تغییرات:** این تکمیل مستندات به‌خودی‌خود تغییری در Prisma contract، Schema، Migration یا دیتابیس ایجاد نمی‌کند. تغییرات کد و تست در کامیت‌های منبع ذکرشده ثبت شده‌اند.

---

### 19.14. بررسی تکمیلی PR-05 تا PR-07 — 2026-12-23

**مبنای بررسی:**
- Branch: `dev`
- Review commit: `62018d906de24e6413a4d8eb852dd3e4750e8301`
- وضعیت محلی اعلام‌شده: Working tree پاک و `HEAD` برابر `origin/dev`.
- روش: بررسی مستقیم فایل‌های Git در Commit مشخص، مقایسه قرارداد منطقی و فیزیکی و بازرسی Queryهای فعلی.
- Test execution: انجام نشده؛ این مرحله ممیزی Read-only است.
- Documentation commit SHA: هنوز ثبت نشده؛ این پچ Commit نشده است.

#### 19.14.1. PR-05 — وضعیت فعلی اختلاف تاریخی ایندکس Wallet

فایل زیر در Commit بررسی‌شده موجود است:

`apps/backend/migrations/app/20261217T1524_add_wallet_foundation/migration.ts`

این Migration هر دو ایندکس را تعریف می‌کند:

- `WalletTransaction_walletId_createdAt_idx_5931d2fb` روی `(walletId, createdAt)`
- `WalletTransaction_walletId_idx_2e003173` روی `(walletId)`

نتیجه بررسی نسخه فعلی:

1. هر دو تعریف در فایل Migration نسخه فعلی Git وجود دارند.
2. کاربر تأیید کرده است که Working Tree پاک است و `HEAD` و `origin/dev` هر دو روی `62018d9` قرار دارند.
3. محتوای فایل GitHub نیز در SHA کامل `62018d906de24e6413a4d8eb852dd3e4750e8301` بررسی شد.
4. بنابراین اختلاف قبلی در وضعیت فعلی قابل بازتولید نیست.

**نتیجه:** اختلاف جاری مشاهده نشد، اما علت تاریخی اختلاف خروجی `git grep` محلی با نسخه GitHub همچنان اثبات نشده است؛ زیرا SHA دقیق نسخه محلی در زمان گزارش اختلاف ثبت نشده بود.

**Status: `NOT_PROVEN`**

از این نتیجه نباید درباره حذف فایل، untracked بودن آن یا علت تغییر وضعیت تاریخی حدس زده شود. PR-05 تا زمان دستیابی به شواهد نسخه تاریخی بسته نمی‌شود.

#### 19.14.2. PR-06 — بررسی Queryهای واقعی و کاندیداهای هم‌پوشانی ایندکس

فایل‌های بررسی‌شده:

- `apps/backend/src/modules/assessment/assessment.service.ts`
- `apps/backend/src/modules/wallet/wallet.service.ts`
- `apps/backend/src/modules/report/report.service.ts`
- `apps/backend/migrations/app/20261212T1810_init/migration.ts`
- `apps/backend/migrations/app/20261217T1524_add_wallet_foundation/migration.ts`

**الف) Response**

در `AssessmentService.submitAnswer`:

- جست‌وجوی پاسخ با `assessmentId` و `itemId` انجام می‌شود.
- شمارش پاسخ‌ها با فیلتر `assessmentId` انجام می‌شود.

Migration اولیه هر دو ایندکس زیر را ایجاد می‌کند:

- `Response_assessmentId_idx_1fe05216` روی `(assessmentId)`
- `Response_assessmentId_itemId_idx_97fc7eca` روی `(assessmentId, itemId)`

ایندکس مرکب B-tree با `assessmentId` به‌عنوان ستون ابتدایی، از نظر ساختار قابلیت پشتیبانی از Queryهایی را دارد که فقط `assessmentId` را فیلتر می‌کنند.

بنابراین ایندکس مستقل `assessmentId` یک کاندیدای هم‌پوشانی است؛ اما بدون Query Plan، آمار استفاده و اندازه واقعی ایندکس، حذف آن قابل توصیه نیست.

**نکته صحت داده:** `submitAnswer` ابتدا رکورد موجود را می‌خواند و در صورت نبودن آن `create` انجام می‌دهد. این عملیات در کد مشاهده‌شده به‌صورت یک Upsert اتمیک یا همراه با قید یکتای قطعی روی `(assessmentId, itemId)` اثبات نشده است. درخواست‌های هم‌زمان می‌توانند در این فاصله رقابت کنند. سیاست پاسخ تکراری، تلاش مجدد و یکتایی Response باید پیش از طراحی نهایی قید مشخص شود.

**ب) WalletTransaction**

در `WalletService.grantWelcomeCredit`، جست‌وجوی فعلی بر اساس `idempotencyKey` انجام می‌شود و این فیلد قید Unique مستقل دارد.

در سرویس فعلی، Query مشخصی برای تاریخچه تراکنش‌ها با `walletId` یا مرتب‌سازی تراکنش‌های هر Wallet بر اساس `createdAt` مشاهده نشد.

دو ایندکس زیر در Migration کیف پول تعریف شده‌اند:

- `(walletId, createdAt)`
- `(walletId)`

ایندکس مستقل `walletId` از نظر پیشوند با ایندکس مرکب هم‌پوشانی ساختاری دارد. بااین‌حال، نبود Query تاریخچه در سرویس فعلی، نیازهای آینده یا سایر مسیرهای استفاده از دیتابیس را رد نمی‌کند.

**ج) Score و Assessment**

- `Assessment` هنگام دریافت جزئیات، رابطه `scores` و `responses` را بارگذاری می‌کند.
- Migration اولیه برای `Score.assessmentId` ایندکس مستقل تعریف کرده است.
- `getLatestForUser` در `AssessmentService` بر اساس `userId` فیلتر و بر اساس `startedAt` مرتب می‌کند. ایندکس فعلی `userId` به‌تنهایی لزوماً ترتیب زمانی این Query را بهینه نمی‌کند؛ این موضوع یک کاندیدای مستقل برای بررسی کارایی است، نه مجوز افزودن فوری ایندکس.

**محدودیت Query Plan**

در این مرحله هیچ `EXPLAIN` یا `EXPLAIN ANALYZE` اجرا نشده است. طبق موجودی قبلی، جدول‌های اصلی Profile و Assessment در دیتابیس توسعه هنگام ممیزی خالی بوده‌اند. بنابراین حتی اجرای Plan روی همان دیتابیس بدون داده نماینده، برای تصمیم قطعی درباره بار واقعی کافی نیست.

هیچ ایندکسی در این مرحله حذف یا برای حذف تأیید نشده است.

**Status: `OPEN` — بازرسی Queryهای سورس انجام شده؛ تصمیم نهایی نیازمند Plan و شواهد بار واقعی است.**

#### 19.14.3. PR-07 — بازبینی فنی طرح فیزیکی Profile

سند بررسی‌شده:

`TOOKEPA_PROFILE_PHYSICAL_DATA_DESIGN.md`

قرارداد مرجع:

`TOOKEPA_PROFILE_DATA_CONTRACT.md`

کد جاری نیز در Commit مشخص‌شده بررسی شد.

**نقاط هم‌راستا با قرارداد منطقی:**

- جداسازی Account از ProfileSubject.
- تفکیک Membership، Relationship، Role Assignment و Authorization.
- مستقل نگه‌داشتن Wallet، Subscription و OTP از دامنه Profile.
- حفظ ابهام هویت در داده‌های تاریخی به‌جای ساخت رابطه حدسی.
- حفظ Reportهای قدیمی و موکول‌کردن حذف Unique مربوط به `Report.assessmentId` به Migration مستقل.
- تفکیک Consent، Processing Legal Basis و Authorization.
- استفاده از مهاجرت مرحله‌ای و الزام Data Profiling پیش از اجرای Migration.

**یافته‌های فنی که باید در نسخه بعدی طرح حل شوند:**

1. **ProfileMembership:** ایندکس Unique پیشنهادی `(accountId, subjectId, membershipType, status)` به‌تنهایی از بازه‌های زمانی هم‌پوشان برای Membership فعال جلوگیری نمی‌کند. همچنین سیاست ثبت تاریخچه و فعال‌سازی مجدد را به‌طور کامل مشخص نمی‌کند. باید میان Partial Unique، قید بازه زمانی یا کنترل تراکنشی تصمیم فنی گرفته شود.

2. **AssessmentParticipant:** طرح باید مشخص کند هر Participant دقیقاً با چه ترکیبی از `subjectId` و `accountId` شناخته می‌شود؛ آیا یکی از آن‌ها الزامی است، آیا هر دو می‌توانند هم‌زمان وجود داشته باشند و نقش‌های متعدد چگونه ذخیره می‌شوند. قیدهای لازم برای جلوگیری از Participant نامعتبر یا نقش تکراری نیز باید مشخص شوند.

3. **Response:** رفتار فعلی `submitAnswer` خواندن و سپس ایجاد است. اگر در قرارداد محصول برای هر آیتم فقط یک پاسخ مجاز باشد، باید قید Unique مناسب و عملیات نوشتن اتمیک تعریف شود. اگر چند تلاش یا پاسخ مجاز است، مدل باید مفهوم Attempt یا ترتیب پاسخ‌ها را صریحاً نگه دارد.

4. **Score:** متد `AssessmentService.complete` برای هر Dimension یک رکورد Score ایجاد می‌کند. سیاست اجرای مجدد، محاسبه مجدد با نسخه الگوریتم جدید، یکتایی Score و جلوگیری از ثبت تکراری باید مشخص شود. صرف پیشنهاد Unique روی `(assessmentId, dimension, algorithmVersion)` بدون تعیین چرخه اجرای مجدد کافی نیست.

5. **ProcessingLegalBasis:** قرارداد منطقی علاوه بر Controller، Purpose، Data Categories، Legal Basis، Jurisdiction و Policy Version، Processing Activity، مرجع بررسی حقوقی، Consent مرتبط و وضعیت و سابقه بازبینی را نیز مطرح می‌کند. مدل فیزیکی باید این ابعاد را پوشش دهد یا دلیل مشتق‌سازی آن‌ها را مستند کند.

6. **ProvenanceRecord:** فهرست موجودیت‌ها کافی نیست. ساختار فیزیکی باید نحوه ثبت Actor، Contributor، Source، Method، Context، Recorded At، Observed At، Valid Time، Version، Transformation و Review را مشخص کند. برای روابط داخلی مهم باید Foreign Key واقعی تعریف شود؛ `sourceType + sourceId` به‌تنهایی Referential Integrity ایجاد نمی‌کند.

7. **OrganizationMembership:** متن طرح از عضویت Subject یا Account نام می‌برد، اما مدل و ایندکس پیشنهادی عمدتاً بر `subjectId` متمرکزند. باید روشن شود عضویت سازمانی دقیقاً به Subject متصل می‌شود، به Account، یا به هر دو با semantics جداگانه.

8. **AccessAuditEvent:** Append-only بودن در سطح سیاست برنامه، به‌تنهایی تضمین تغییرناپذیری فنی نیست. نقش‌های دیتابیس، مجوزهای حذف و Update، دسترسی مدیران، نگهداری و حفاظت از سوابق باید در طراحی عملیاتی مشخص شوند.

9. **Temporal History:** `createdAt` و `updatedAt` به‌تنهایی برای بازسازی Transaction Time و Valid Time کافی نیستند. طرح باید مشخص کند اصلاح، جایگزینی، ابطال و ثبت دیرهنگام اطلاعات با چه Revision یا Event ساختاری حفظ می‌شوند.

10. **Index Design:** ایندکس‌های پیشنهادی در سند هنوز Candidate هستند و باید پس از تعیین Queryهای واقعی، cardinality، الگوی دسترسی و Plan نهایی شوند. هیچ ایندکسی صرفاً به دلیل حضور در جدول پیشنهادها نباید خودکار ایجاد شود.

**محدودیت بررسی:** این بازبینی، بررسی فنی ایستا بر اساس سند و سورس فعلی است. اتصال زنده به دیتابیس، اجرای Migration، Data Profiling جدید، تست بار یا بررسی حقوقی انجام نشده است.

**نتیجه PR-07:** طرح از نظر جهت معماری با قرارداد منطقی هم‌راستاست، اما برای تبدیل‌شدن به مشخصات فیزیکی آماده اجرا نیست. موارد بالا باید در نسخه بعدی طراحی حل و سپس برای تأیید مستقل ارائه شوند.

**Status: `OPEN`**

**مرز تغییرات:** در این مرحله هیچ تغییر در کد، Prisma، Schema، Migration یا دیتابیس انجام نشده است.

#### 19.14.4. PR-07 — یافته‌های تکمیلی در تطبیق قیود و چرخه عمر

**مبنای بررسی تکمیلی:**
- Branch: `dev`
- Source commit: `3795887d721ab70138b3cb9de268d034e0fd2cab`
- اسناد: `TOOKEPA_PROFILE_PHYSICAL_DATA_DESIGN.md` و `TOOKEPA_PROFILE_DATA_CONTRACT.md`
- روش: مقایسه ایستای قواعد منطقی با موجودی مدل‌ها، قیود پیشنهادی، ERD و مراحل Migration.
- اتصال زنده به دیتابیس، اجرای تست یا Migration انجام نشده است.

این بخش یافته‌های تکمیلی PR-07 است و جایگزین یافته‌های 19.14.3 نمی‌شود.

**۱. یکتایی و هم‌پوشانی در روابط زمان‌مند**

قرارداد منطقی برای Membership، Relationship و Role Assignment وضعیت، بازه اعتبار و تاریخچه را لازم می‌داند. طرح فیزیکی نیز برای ProfileMembership، SubjectRelationship، SubjectRoleAssignment، OrganizationMembership و GroupMembership زمان معتبر را پیش‌بینی می‌کند؛ اما قواعد جلوگیری از رکوردهای معادل و متداخل را برای همه این دامنه‌ها تعیین نکرده است.

مواردی که باید در طراحی مشخص شوند:
- آیا دو Relationship هم‌نوع و هم‌جهت با بازه‌های زمانی هم‌پوشان مجازند؟
- آیا یک Subject می‌تواند در یک Context، یک RoleDefinition یکسان را با دو انتساب فعال و هم‌پوشان داشته باشد؟
- برای GroupMembership و OrganizationMembership، عضویت مجدد به‌صورت رکورد جدید ثبت می‌شود یا رکورد قبلی دوباره فعال می‌شود؟
- چه ترکیبی از وضعیت، نوع، Context و بازه زمانی هویت یک انتساب معادل را تعیین می‌کند؟

این موارد نباید با یک Unique ساده روی ستون‌های وضعیت حل شوند؛ زیرا قرارداد، چند عضویت و نقش هم‌زمان و نیز سابقه تاریخی را مجاز می‌داند.

**۲. اعتبارسنجی بازه‌های زمانی**

طرح، `validFrom` و `validUntil` را تعریف می‌کند، اما قیود فیزیکی لازم برای معتبر بودن بازه را مشخص نکرده است. برای هر مدل زمان‌مند باید حداقل سیاست زیر تعیین شود:
- `validUntil` در صورت مقداردهی باید بعد از `validFrom` باشد.
- معنای بازه‌های ابتدا/انتها (inclusive یا exclusive) باید یکسان و مستند باشد.
- معنای `null` برای پایان بازه با وضعیت‌های active، expired، revoked و suspended سازگار باشد.
- ثبت دیرهنگام و اصلاح بازه نباید تاریخچه Transaction Time را از بین ببرد.

قید دقیق باید متناسب با semantics هر مدل و قابلیت‌های ORM/دیتابیس انتخاب شود؛ این گزارش DDL یا راهکار اجرایی را از پیش تحمیل نمی‌کند.

**۳. سیاست Referential Integrity و حذف**

ERD فعلی عمداً نوع دقیق رابطه Prisma و رفتار حذف را تعیین نمی‌کند و سند نیز از Cascade مخرب پرهیز می‌دهد. بااین‌حال، پیش از طراحی Migration باید برای هر Foreign Key مهم، رفتارهای `RESTRICT`، `SET NULL`، حذف نرم یا نگهداری مستقل بررسی و انتخاب شوند.

این تصمیم به‌ویژه برای روابط Account/ProfileSubject، Membership، Relationship، AssessmentParticipant، Provenance، Consent، Authorization و AccessAuditEvent اهمیت دارد. سیاست عمومی «عدم حذف مخرب» جایگزین تصمیم صریح برای هر رابطه نیست.

**۴. ادغام هویت و حفظ شناسه‌های قبلی**

طرح الزام می‌کند شناسه‌های قبلی در عملیات ادغام هویت قابل ردیابی بمانند و تصمیم نهایی درباره Subject merge را باز می‌گذارد؛ اما ساختار فیزیکی نگهداری شناسه‌های سابق، Subject جایگزین، زمان و عامل ادغام، دلیل و امکان ردیابی ارجاعات قدیمی هنوز مشخص نشده است.

باید روشن شود:
- ادغام هویت با تغییر مستقیم شناسه‌های Foreign Key انجام می‌شود یا از نگاشت/ارجاع پایدار استفاده می‌کند؟
- درخواست‌ها و ارجاعات قدیمی با شناسه قبلی چگونه resolve می‌شوند؟
- ادغام اشتباه چگونه اصلاح یا معکوس می‌شود، بدون آنکه تاریخچه و Audit از بین برود؟
- چه Actor و چه شواهدی مجوز ادغام را تعیین می‌کنند؟

تا زمان تعیین این سیاست، نباید ادغام خودکار بر اساس نام، تاریخ تولد یا شماره تلفن انجام شود.

**۵. تاریخچه Consent و Authorization**

قرارداد منطقی برای Consent، تصمیم، نسخه متن، دامنه پردازش، اعطا، رد، لغو، انقضا و جایگزینی را تفکیک می‌کند. Authorization نیز باید در زمان درخواست ارزیابی و قابل تعلیق، لغو یا انقضا باشد. طرح فیزیکی جهت کلی را بیان می‌کند، اما هنوز تعیین نکرده است که تغییر وضعیت‌ها با Update رکورد جاری، رکوردهای تصمیم مستقل یا Revision/Event ثبت می‌شوند.

راهکار فیزیکی باید امکان بازسازی تصمیم معتبر در یک زمان گذشته و تشخیص وضعیت جاری را فراهم کند؛ بدون آنکه Consent به‌جای Legal Basis یا Authorization تفسیر شود.

**۶. نتیجه تکمیلی**

این یافته‌ها شکاف‌های مشخصات فیزیکی‌اند، نه اثبات نقص در دیتابیس فعلی؛ زیرا مدل‌های پیشنهادی هنوز پیاده‌سازی نشده‌اند. برخی از آن‌ها ممکن است با قید، برخی با تراکنش یا سرویس دامنه و برخی با Revision/Event حل شوند. انتخاب راهکار نیازمند تصمیم طراحی مستقل است.

**وضعیت PR-07:** `OPEN` — بازبینی ایستا تکمیل‌تر شده، اما طرح فیزیکی هنوز برای پیاده‌سازی آماده نیست.

**مرز تغییرات:** هیچ تغییر در سورس اجرایی، قرارداد Prisma، Schema، Migration، دیتابیس یا داده انجام نشده است.

#### 19.14.5. PR-06 — تطبیق ایندکس‌ها با Metadata مربوط به Foreign Key

**مبنای بررسی:**
- Branch: `dev`
- Source commit: `3795887d721ab70138b3cb9de268d034e0fd2cab`
- فایل‌ها:
  - `apps/backend/src/prisma/contract.prisma`
  - `apps/backend/src/prisma/contract.json`
  - `apps/backend/migrations/app/20261212T1810_init/migration.ts`
  - `apps/backend/migrations/app/20261217T1524_add_wallet_foundation/migration.ts`
  - Snapshot نهایی Migration کیف پول با شناسه `2bc9d8a16e21e902c68ebe18f918e317d2d548510e603170e1ce7ca8f95c3326`
- روش: مقایسه ایستای تعریف ORM، عملیات Migration و Storage Contract.

**۱. WalletTransaction**

در `contract.prisma` ایندکس مرکب زیر صریحاً تعریف شده است:

`@@index([walletId, createdAt])`

ایندکس مستقل `walletId` به‌صورت `@@index` مستقل در متن همین مدل تعریف نشده است.

بااین‌حال، سه منبع فیزیکی آن را ثبت می‌کنند:
- Migration کیف پول عملیات ایجاد ایندکس مستقل `WalletTransaction_walletId_idx_2e003173` را دارد.
- Snapshot نهایی Migration هر دو ایندکس مستقل و مرکب را ثبت می‌کند.
- `apps/backend/src/prisma/contract.json` نیز هر دو ایندکس را دارد و در Metadata مربوط به Foreign Key، مقدار `foreignKeys[].index.name` به `WalletTransaction_walletId_idx_2e003173` اشاره می‌کند.

بنابراین ایندکس مستقل در Storage Contract با Foreign Key مربوط به `walletId` مرتبط شده است. علت دقیق تولید یا الزام آن در لایه ORM باید با رفتار ابزار Migration و قرارداد ORM تأیید شود؛ صرفاً از روی نبود `@@index` مستقل در فایل Prisma نمی‌توان آن را حذف‌شدنی دانست.

**۲. Response**

در `contract.prisma` ایندکس مرکب `(assessmentId, itemId)` تعریف شده است.

در Migration و `contract.json`:
- ایندکس مستقل `(assessmentId)` وجود دارد.
- ایندکس مرکب `(assessmentId, itemId)` نیز وجود دارد.
- Metadata مربوط به Foreign Key جدول Response، ایندکس مستقل `Response_assessmentId_idx_1fe05216` را به‌عنوان ایندکس مرتبط ثبت می‌کند.

پس هم‌پوشانی پیشوندی دو ایندکس از نظر ساختار وجود دارد، اما ایندکس مستقل با Foreign Key نیز مرتبط است و نباید بدون بررسی رفتار ORM و Migration صرفاً redundant تلقی شود.

**۳. Score**

در Metadata مربوط به Foreign Key جدول Score نیز ایندکس `Score_assessmentId_idx_1fe05216` ثبت شده است. ایندکس `assessmentId` در این مورد هم با رابطه Foreign Key مرتبط است.

**۴. نتیجه فنی**

یافته قبلی درباره هم‌پوشانی ساختاری همچنان درست است، اما برای تصمیم حذف کافی نیست.

از این پس باید سه موضوع جداگانه ارزیابی شوند:
1. نیاز Queryهای واقعی به ایندکس.
2. ارتباط ایندکس با Foreign Key و Metadata قرارداد Storage.
3. رفتار Prisma ORM و Migration در صورت حذف یا بازسازی ایندکس.

هیچ ایندکسی در این مرحله برای حذف توصیه یا تأیید نمی‌شود. همچنین این بررسی علت تاریخی اختلاف خروجی `git grep` محلی و GitHub را اثبات نمی‌کند؛ PR-05 همچنان `NOT_PROVEN` باقی می‌ماند.

**وضعیت PR-06:** `OPEN` — تطبیق Source Contract، Migration و Storage Metadata تکمیل‌تر شد؛ اجرای Query Plan، آمار مصرف ایندکس و ارزیابی بار واقعی همچنان باقی است.

**مرز تغییرات:** فقط مستندات بررسی تغییر می‌کنند. هیچ تغییر اجرایی، Prisma، Migration یا دیتابیس انجام نشده است.

---

## 19.15. الحاقیه P637 — تکمیل شواهد زنده دیتابیس، Ledger و زنجیره قرارداد — 2026-12-23

### 19.15.1. مبنای بررسی و قابلیت بازتولید

این الحاقیه نتایج خروجی‌های Read-only ارائه‌شده از محیط توسعه را ثبت می‌کند.

- **Branch فایل‌های مرجع:** `dev`
- **Audit file blob SHA دریافت‌شده از GitHub:** `02453d966bd26ad773abbc51ff7777c74882a1ca`
- **Review Register file blob SHA دریافت‌شده از GitHub:** `d74cd824163588212fc69291d64e88e26dfcd5ed`
- **Database:** `tookepa_dev`
- **Database user:** `tookepa`
- **PostgreSQL:** `15.20`
- **روش:** اجرای Queryهای فقط‌خواندنی روی اطلاعات هویتی دیتابیس، Metadata، Index، Foreign Key، آمار مصرف، Ledger، Contract و Signature.
- **محدودیت نسخه:** SHA کامیت جاری شاخه در زمان دریافت این فایل‌ها مستقلاً ثبت نشده است. SHAهای بالا Blob SHA فایل‌ها هستند، نه Commit SHA.
- **محدودیت دسترسی:** خروجی‌ها توسط کاربر از محیط محلی اجرا و ارائه شده‌اند؛ این ممیزی اتصال مستقیم یا مستقل به دیتابیس محلی ندارد.

این شواهد باید به‌عنوان وضعیت مشاهده‌شده دیتابیس توسعه در تاریخ بررسی تفسیر شوند، نه تضمین وضعیت محیط تولید یا وضعیت فعلی در تاریخ‌های آینده.

### 19.15.2. هویت دیتابیس و Metadata داخلی Prisma

خروجی هویت دیتابیس این موارد را تأیید کرد:

- `current_database() = tookepa_dev`
- `current_user = tookepa`
- PostgreSQL 15.20

ساختار Schema داخلی `prisma` نیز بررسی شد:

| جدول | ستون‌های گزارش‌شده |
|---|---|
| `config` | `id`, `policies` |
| `contract` | `core_hash`, `created_at`, `contract_json` |
| `ledger` | `id`, `created_at`, `space`, `migration_name`, `migration_hash`, `origin_core_hash`, `origin_profile_hash`, `destination_core_hash`, `destination_profile_hash`, `operations` |
| `signatures` | `space`, `core_hash`, `profile_hash`, `invariants`, `signed_at` |

این بخش Metadata داخلی ابزار Migration و قرارداد را از جداول دامنه محصول تفکیک می‌کند. در بررسی‌های بعدی، این چهار جدول باید به‌عنوان منابع مستقل برای بازسازی وضعیت قرارداد و تاریخچه Migration در نظر گرفته شوند.

### 19.15.3. تطبیق مجدد Indexهای واقعی دیتابیس

خروج
