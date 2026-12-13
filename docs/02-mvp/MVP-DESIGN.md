# 🎯 طراحی MVP فاز ۱ — مسیر نوجوان

> **نسخه ۱.۰ — ۲۰۲۶-۱۲-۱۱**
> بر اساس یافته‌های فاز ۰ (۲۵ مصاحبه) و سند مادر نسخه ۶.

---

## ۱. هدف MVP

**یک جمله:** ساخت محصولی که به نوجوان ۱۵–۱۸ سال و والدش کمک کند بفهمد «چه شکاف‌هایی برای رسیدن به شغل رؤیایی دارد» و «۹۰ روز آینده چه کند».

**معیار موفقیت MVP:**
- نرخ تکمیل ارزیابی رایگان > ۶۰٪
- نرخ تبدیل رایگان به پولی > ۵٪
- NPS والد > ۴۰

---

## ۲. دامنه MVP (فاز ۱)

### در دامنه:

| # | ویژگی | توضیح | اولویت |
|---|-------|-------|--------|
| 1 | ارزیابی رایگان | تست کوتاه ۱۰–۱۵ دقیقه‌ای برای باند ۱۵–۱۸ | 🔴 حیاتی |
| 2 | نتیجه رایگان سطحی | تیپ شخصیتی + ۳ شغل نزدیک (بدون جزئیات) | 🔴 حیاتی |
| 3 | گزارش پولی | تحلیل شکاف + نقشه ۹۰ روزه (۱۹۹–۳۴۹ هزار) | 🔴 حیاتی |
| 4 | نمونه گزارش | صفحه نمایش نمونه گزارش قبل از پرداخت | 🔴 حیاتی |
| 5 | پنل والد | مشاهده گزارش فرزند | 🟡 مهم |
| 6 | داشبورد ساده | پیگیری پیشرفت اولیه | 🟡 مهم |
| 7 | باند ۱۱–۱۴ (حداقلی) | نسخه ساده‌شده ارزیابی | 🟢 اختیاری |
| 8 | باند ۷–۱۰ (حداقلی) | نسخه تصویری ساده | 🟢 اختیاری |

### خارج از دامنه (فاز ۲+):

- اشتراک پیگیری ماهانه
- بازآزمون ۶ ماهه
- مارکت‌پلیس مشاور
- پنل مدرسه کامل
- موتور ریسک کسب‌وکار
- اپ React Native

---

## ۳. جریان کاربر (Funnel)

```
ورود به سایت
    ↓
صفحه فرود (نمونه گزارش + دکمه شروع)
    ↓
ثبت‌نام سریع (موبایل + OTP)
    ↓
پرسش شغل‌های رؤیایی (۲–۳ مورد)
    ↓
ارزیابی رایگان (۱۰–۱۵ دقیقه)
    ↓
نتیجه رایگان سطحی (تیپ + ۳ شغل نزدیک)
    ↓
پیشنهاد گزارش کامل (با نمایش نمونه)
    ↓
پرداخت (زرین‌پال)
    ↓
گزارش کامل + نقشه ۹۰ روزه
    ↓
داشبورد پیگیری
```

**قاعده طراحی:** هرگز نتیجه کامل رایگان ندهید، اما نتیجه رایگان باید به‌تنهایی ارزشمند باشد.

---

## ۴. معماری فنی MVP

### ۴-۱. استک فناوری (طبق تصمیمات قفل‌شده)

| لایه | انتخاب | دلیل |
|------|--------|------|
| فرانت‌اند | Next.js (App Router) + TypeScript | سئو، RTL، PWA |
| بک‌اند | NestJS + TypeScript | ماژولار، تایپ مشترک |
| ORM | Prisma | تایپ تولیدشده |
| دیتابیس | PostgreSQL | رابطه‌ای + JSONB |
| کش/صف | Redis | جلسه، Rate limit، صف گزارش |
| ذخیره فایل | S3 داخلی | لوگو، PDF گزارش |
| LLM | AvalAI + لایه انتزاعی | پرداخت ریالی |
| پرداخت | زرین‌پال | راه‌اندازی سریع |
| OTP | کاوه‌نگار | پوشش شماره ایرانی |
| تحلیل رفتار | Umami (self-hosted) | حفظ حریم خصوصی |
| میزبانی | VPS صفر و یک + Docker | کنترل کامل |

### ۴-۲. ماژول‌های بک‌اند

```
app/
├── modules/
│   ├── auth/           # احراز هویت (موبایل + OTP)
│   ├── users/          # مدیریت کاربران
│   ├── child-profile/  # پروفایل کودک (زیرمجموعه والد)
│   ├── assessment/     # ارزیابی و پاسخ‌ها
│   ├── scoring/        # امتیازدهی قاعده‌محور
│   ├── matching/       # موتور تطبیق شغلی
│   ├── report/         # تولید گزارش (LLM + کش)
│   ├── job-bank/       # بانک شغلی
│   ├── gap-plan/       # نقشه ۹۰ روزه
│   ├── payment/        # پرداخت (زرین‌پال)
│   ├── dashboard/      # داشبورد پیشرفت
│   └── admin/          # پنل ادمین
├── common/             # مشترک (guards, interceptors, pipes)
└── config/             # تنظیمات
```

### ۴-۳. ماژول‌های فرانت‌اند

```
app/
├── (public)/
│   ├── page.tsx              # صفحه فرود
│   ├── sample-report/        # نمونه گزارش
│   └── pricing/              # قیمت‌گذاری
├── (auth)/
│   ├── login/                # ورود (موبایل + OTP)
│   └── register/             # ثبت‌نام
├── (assessment)/
│   ├── start/                # شروع ارزیابی
│   ├── questions/            # سؤالات
│   └── result/               # نتیجه رایگان
├── (report)/
│   ├── purchase/             # خرید گزارش
│   └── [id]/                 # مشاهده گزارش
├── (dashboard)/
│   ├── progress/             # داشبورد پیشرفت
│   └── plans/                # نقشه‌های ۹۰ روزه
└── (parent)/
    └── child/                # پنل والد
```

---

## ۵. مدل داده MVP (Prisma Schema)

```prisma
model User {
  id            String    @id @default(cuid())
  phone         String    @unique
  role          Role      @default(STUDENT)
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt
  childProfiles ChildProfile[]
  assessments   Assessment[]
  reports       Report[]
  subscriptions Subscription[]
}

enum Role {
  STUDENT
  PARENT
  SCHOOL
  ADMIN
}

model ChildProfile {
  id            String    @id @default(cuid())
  parentId      String
  parent        User      @relation(fields: [parentId], references: [id])
  name          String
  birthYear     Int
  band          Band
  consentText   String
  consentAt     DateTime
  createdAt     DateTime  @default(now())
}

enum Band {
  BAND_7_10
  BAND_11_14
  BAND_15_18
}

model Assessment {
  id            String    @id @default(cuid())
  userId        String
  user          User      @relation(fields: [userId], references: [id])
  band          Band
  formId        String
  status        AssessmentStatus @default(IN_PROGRESS)
  startedAt     DateTime  @default(now())
  completedAt   DateTime?
  responses     Response[]
  scores        Score[]
  report        Report?
}

enum AssessmentStatus {
  IN_PROGRESS
  COMPLETED
  ABANDONED
}

model Response {
  id            String    @id @default(cuid())
  assessmentId  String
  assessment    Assessment @relation(fields: [assessmentId], references: [id])
  itemId        String
  valueNum      Int?
  valueText     String?
  answeredAt    DateTime  @default(now())
  @@index([assessmentId, itemId])
}

model Score {
  id            String    @id @default(cuid())
  assessmentId  String
  assessment    Assessment @relation(fields: [assessmentId], references: [id])
  dimension     String
  value         Float
  algorithmVersion String
  @@index([assessmentId])
}

model Report {
  id            String    @id @default(cuid())
  assessmentId  String    @unique
  assessment    Assessment @relation(fields: [assessmentId], references: [id])
  userId        String
  user          User      @relation(fields: [userId], references: [id])
  payload       Json
  algorithmVersion String
  toneProfileId String
  modelVersion  String
  status        ReportStatus @default(PENDING)
  createdAt     DateTime  @default(now())
}

enum ReportStatus {
  PENDING
  GENERATED
  PAID
  FAILED
}

model Job {
  id            String    @id @default(cuid())
  titleFa       String
  titleEn       String
  onetCode      String
  cluster       String
  description   String
  riasecCode    String
  keySkills     String[]
  entryPath     String
  salaryRange   Json
  demandStatus  String
  tools         String[]
  restrictions  String?
  createdAt     DateTime  @default(now())
}

model Subscription {
  id            String    @id @default(cuid())
  userId        String
  user          User      @relation(fields: [userId], references: [id])
  plan          String
  status        String
  startDate     DateTime
  endDate       DateTime
  createdAt     DateTime  @default(now())
}
```

---

## ۶. طراحی ارزیابی رایگان (باند ۱۵–۱۸)

### ۶-۱. ساختار

| بخش | تعداد سؤال | زمان تقریبی | ابزار |
|-----|------------|-------------|-------|
| RIASEC (هالند) | ۲۴ سؤال | ۵ دقیقه | اقتباس فارسی |
| پنج‌عاملی (نسخه کوتاه) | ۱۸ سؤال | ۴ دقیقه | اقتباس فارسی |
| استعداد شناختی | ۱۰ سؤال | ۳ دقیقه | تألیف داخلی |
| ارزش‌های کاری | ۵ سؤال | ۲ دقیقه | تألیف داخلی |
| **جمع** | **۵۷ سؤال** | **۱۴ دقیقه** | |

### ۶-۲. نمونه سؤال

**RIASEC (هالند):**
> «دوست دارم با ابزار و ماشین کار کنم.»
> ۱ (کاملاً مخالفم) — ۵ (کاملاً موافقم)

**پنج‌عاملی:**
> «من فردی منظم و برنامه‌ریز هستم.»
> ۱ — ۵

**استعداد شناختی:**
> «کدام عدد بعدی است؟ ۲، ۴، ۸، ۱۶، ...»
> الف) ۲۰  ب) ۲۴  ج) ۳۲  د) ۳۶

**ارزش‌های کاری:**
> «چقدر برای شما مهم است که در کارتان استقلال داشته باشید؟»
> ۱ (کم) — ۵ (زیاد)

---

## ۷. طراحی نتیجه رایگان

### ۷-۱. محتوا

| بخش | محتوا | نمایش |
|-----|-------|-------|
| تیپ شخصیتی | کد RIASEC (مثلاً «جستجوگر-هنری») | نمودار راداری |
| ۳ شغل نزدیک | نام شغل + نمره تطابق (۰–۱۰۰) | کارت شغل |
| ۳ شکاف اصلی | عنوان شکاف (بدون راه‌حل) | لیست شماره‌دار |
| دکمه خرید | «دریافت گزارش کامل + نقشه ۹۰ روزه» | دکمه برجسته |

**قاعده:** نتیجه رایگان باید سه شکاف را **نام ببرد** اما راه‌حل را **پنهان کند**. این نقطه، بالاترین نرخ تبدیل را دارد.

---

## ۸. طراحی گزارش پولی

### ۸-۱. ساختار گزارش

| بخش | محتوا |
|-----|-------|
| ۱. خلاصه اجرایی | تیپ شخصیتی + ۳ شغل نزدیک + ۳ شکاف |
| ۲. تحلیل تفصیلی | نمرات هر بُعد (RIASEC، پنج‌عاملی، شناختی، ارزش‌ها) |
| ۳. تحلیل شکاف | برای هر شغل رؤیایی: ۳ شکاف اصلی + توضیح |
| ۴. نقشه ۹۰ روزه | گام‌به‌گام (هفته ۱–۱۲) برای پر کردن شکاف‌ها |
| ۵. اطلاعات بازار کار | درآمد، تقاضا، مسیر ورود برای هر شغل |
| ۶. منابع یادگیری | کتاب، دوره، وب‌سایت (فارسی) |
| ۷. سلب مسئولیت | متن قانونی |

### ۸-۲. نمونه گزارش

**⚠️ حیاتی:** صفحه نمونه گزارش باید قبل از پرداخت نمایش داده شود. این مهم‌ترین عنصر اعتماد است (طبق یافته‌های فاز ۰).

---

## ۹. طراحی پنل والد

| بخش | محتوا |
|-----|-------|
| پروفایل فرزند | نام، سن، باند |
| گزارش‌ها | لیست گزارش‌های خریداری‌شده |
| نقشه ۹۰ روزه | مشاهده و پیگیری |
| تنظیمات | حریم خصوصی، حذف داده |

---

## ۱۰. طراحی داشبورد پیشرفت

| بخش | محتوا |
|-----|-------|
| نمای کلی | درصد پیشرفت در نقشه ۹۰ روزه |
| گام‌های انجام‌شده | چک‌لیست هفتگی |
| نمودار رشد | تغییر نمرات در طول زمان (فاز ۲) |

---

## ۱۱. مدل درآمد MVP

| جریان | قیمت | سهم هدف ماه ۱ |
|-------|------|---------------|
| گزارش کامل تک‌فروشی | ۱۹۹ هزار تومان | ۴۵٪ |
| گزارش + نقشه ۹۰ روزه | ۳۴۹ هزار تومان | ۴۵٪ |
| B2B مدرسه (پایلوت) | ۸۰–۱۵۰ هزار/دانش‌آموز | ۱۰٪ |

---

## ۱۲. برنامه اجرایی MVP (۸ هفته)

| هفته | خروجی |
|------|-------|
| ۱ | راه‌اندازی پروژه (Next.js + NestJS + PostgreSQL) |
| ۲ | احراز هویت (موبایل + OTP) + پروفایل والد/فرزند |
| ۳ | ارزیابی رایگان (باند ۱۵–۱۸) + ذخیره پاسخ‌ها |
| ۴ | موتور امتیازدهی + نتیجه رایگان سطحی |
| ۵ | موتور تطبیق شغلی + بانک شغلی (۲۰۰ شغل) |
| ۶ | گزارش LLM + لایه اعتبارسنجی + کش |
| ۷ | پرداخت (زرین‌پال) + پنل والد + داشبورد |
| ۸ | تست داخلی + انتشار بتا |

---

## ۱۳. معیارهای موفقیت MVP

| سنجه | آستانه قبولی | اقدام در صورت شکست |
|------|---------------|---------------------|
| تکمیل ارزیابی رایگان | > ۶۰٪ | کوتاه‌کردن تست |
| تبدیل رایگان به پولی | > ۵٪ | بازطراحی ارزش گزارش |
| NPS والد | > ۴۰ | بازبینی زبان گزارش |
| CAC به LTV | < ۱:۳ | تغییر کانال جذب |
| توافق موتور تطبیق با مشاور | > ۷۰٪ در ۳ شغل اول | بازبینی وزن‌ها |

---

## ۱۴. ریسک‌های MVP و پاسخ

| ریسک | پاسخ |
|------|------|
| نبود مسئول فنی | دروازه سخت `PAID_MODE` — فروش پولی تا بازبینی آیتم‌ها ممنوع |
| بانک شغلی ناقص | شروع با ۲۰۰ شغل کامل، نه ۱۰۰۰ شغل ناقص |
| هزینه LLM | کش دائمی + سقف ماهانه + مدل میان‌رده |
| اعتماد پایین | نمونه گزارش + پشتوانه علمی + شفافیت |
| نوجوانان پرداخت نمی‌کنند | والدین پرداخت‌کننده — طراحی UX برای والدین |

---

**پایان سند — نسخه ۱.۰**