# P750 — آزمون زنده و کنترل‌شده Providerها

- تاریخ: 2026-12-26
- مبنای پیاده‌سازی: P749، commit `5d1dd164cac23df3c111312394970fef8c98fef4`
- وضعیت: ابزار آزمون آماده؛ اجرای زنده باید در محیط محلی انجام شود.
- ترتیب عملیاتی: AvalAI اصلی، GapGPT پشتیبان.

## هدف

این مرحله فقط دسترسی واقعی هر endpoint و سازگاری اولیه با پاسخ Chat Completions را با داده مصنوعی بررسی می‌کند. اجرای آن، تأیید کیفیت مدل، مناسب‌بودن برای داده واقعی، یا مجوز فعال‌سازی Gateway در محصول نیست.

## اجرا

از ریشه مخزن:

```powershell
npm run ai:smoke --workspace=apps/backend
```

برای اجرای مستقل هر سرویس:

```powershell
npm run ai:smoke --workspace=apps/backend -- --provider avalai
npm run ai:smoke --workspace=apps/backend -- --provider gapgpt
```

اسکریپت به‌طور مستقیم `apps/backend/.env` را می‌خواند. کلیدها نباید در command line، خروجی ترمینال، گفتگو یا Git قرار گیرند.

## رفتار و محدودیت‌های ایمنی

- فقط یک درخواست به هر Provider در هر اجرا ارسال می‌شود.
- اجرای دو Provider ترتیبی است؛ retry خودکار و failover در این ابزار وجود ندارد.
- درخواست فقط شامل یک پیام synthetic و ثابت فارسی است؛ هیچ اطلاعات کاربر، گزارش، شناسه، فایل یا داده پایگاه داده ارسال نمی‌شود.
- مدل از `AVALAI_MODEL` و `GAPGPT_MODEL` خوانده می‌شود و در صورت نبودن، candidate فعلی `gpt-6.1-terra` است.
- Base URL از متغیرهای اختصاصی خوانده می‌شود؛ HTTPS اجباری است و HTTP فقط برای localhost مجاز است.
- timeout از `AI_PROVIDER_REQUEST_TIMEOUT_MS` خوانده می‌شود؛ مقدار پیش‌فرض ۳۰ ثانیه و سقف ۱۲۰ ثانیه است.
- خروجی فقط نام Provider، موفقیت/نوع خطا، مدل، latency و usage را نشان می‌دهد. متن پاسخ، کلید، header، URL و body خطای Provider چاپ یا ذخیره نمی‌شوند.
- در HTTP error فقط status code گزارش می‌شود؛ body پاسخ خطا عمداً خوانده یا log نمی‌شود.
- این اسکریپت Gateway را فعال نمی‌کند و متغیرهای approval را تغییر نمی‌دهد.
- ممکن است هر درخواست هزینه جزئی API داشته باشد؛ پیش از اجرا تعرفه حساب Provider را بررسی کنید.

## تفسیر خروجی

موفقیت یعنی endpoint درخواست را پذیرفته، پاسخ JSON سازگار با Chat Completions داده و محتوای متنی غیرخالی برگشته است. اگر Provider usage را گزارش کند، تعداد tokenها نمایش داده می‌شود؛ نبود usage به معنی شکست پاسخ نیست.

موفقیت smoke test هنوز موارد زیر را ثابت نمی‌کند:
- پشتیبانی پایدار و قراردادی از مدل `gpt-6.1-terra`؛
- کیفیت فارسی، دقت، ایمنی یا suitability برای گزارش محصول؛
- صحت billing نهایی یا قیمت هر token؛
- failover واقعی، رفتار 429/5xx، circuit breaker یا availability در بلندمدت؛
- مجوز ارسال داده حساس یا اتصال Assistant/Discovery.

## مرحله پس از smoke test

1. نتیجه مستقل هر Provider را ثبت و بررسی کنید.
2. مدل و کیفیت فارسی را با benchmark مصنوعی و rubric مستقل ارزیابی کنید.
3. کدهای خطای واقعی را بدون body، کلید یا داده شخصی ثبت و با error taxonomy تطبیق دهید.
4. فقط پس از approval صریح کیفیت/حریم خصوصی، capability approval هر Provider را فعال کنید.
5. سپس آزمون failover Gateway را با ورودی مصنوعی و سقف هزینه/تلاش مشخص انجام دهید.

## عدم تغییرات

این ابزار مستقیماً endpointهای Provider را صدا می‌زند و از Gateway استفاده نمی‌کند. هیچ تغییری در runtime Gateway، Report، Assistant، Discovery، Prisma، migration، دیتابیس، dependency یا زیرساخت ایجاد نمی‌کند. هیچ کلیدی در این سند یا مخزن ثبت نمی‌شود.
