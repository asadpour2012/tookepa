# P751 — ممیزی و آزمون تاب‌آوری AI Gateway

- تاریخ: 2026-12-26
- مبنا: P749 Gateway و P750 آزمون مستقل زنده Providerها
- دامنه: تست‌های خودکار Gateway با mock و داده synthetic؛ بدون تماس زنده Provider
- وضعیت: در انتظار CI و اجرای محلی پس از همگام‌سازی

## هدف و مرز ایمنی

P751 رفتار مسیر اصلی و failover Gateway را پیش از هرگونه فعال‌سازی محصول بررسی می‌کند. هیچ کلید یا secret در Git قرار نمی‌گیرد؛ هیچ درخواست زنده یا هزینه‌داری به AvalAI/GapGPT ارسال نمی‌شود؛ تنظیمات محیطی و approvalهای Provider تغییر نمی‌کنند. مقدار پیش‌فرض Gateway همچنان خاموش و approval هر دو Provider همچنان false است.

## پوشش آزمون

1. **ترتیب انتخاب:** Router فقط Providerهای دارای credential، approval، task، capability و locale سازگار را به ترتیب Primary سپس Secondary برمی‌گرداند.
2. **Failover مجاز:** خطای موقت شبکه، timeout، HTTP 408، 429 موقت و 5xx می‌توانند به Provider دوم منتقل شوند؛ حداکثر یک فراخوانی برای هر Provider.
3. **Failover ممنوع:** خطای authentication/permission، quota/billing exhausted (از جمله HTTP 402 و کدهای quota)، invalid request/response و unknown به Provider دوم منتقل نمی‌شوند.
4. **عدم تلاش اضافی:** Provider ردشده به علت local rate limit یا circuit-open، تلاش upstream محسوب نمی‌شود؛ probe نیمه‌باز در صورت عدم شروع درخواست آزاد می‌شود.
5. **Circuit breaker:** آستانه شکست موقت، open، یک probe در half-open، بستن پس از موفقیت و بازشدن مجدد پس از probe ناموفق.
6. **Rate limiter:** سقف هم‌زمانی و درخواست در پنجره یک دقیقه، مستقل برای هر Provider و release idempotent.
7. **Timeout و deadline:** Adapter timeout محدودشده به deadline باقی‌مانده را اعمال می‌کند و خطای timeout در taxonomy مجاز به failover است.
8. **Usage و telemetry:** شمارنده‌های token و metadata عملیاتی ثبت می‌شوند؛ prompt و متن پاسخ در log قرار نمی‌گیرند.
9. **Privacy/default-off:** classification حساس پیش از تماس شبکه رد می‌شود و Gateway غیرفعال هیچ Providerی را فراخوانی نمی‌کند.

## اصلاحات رفتاری

- HTTP 402 اکنون به‌عنوان quota/billing exhaustion طبقه‌بندی می‌شود تا failover ناخواسته هزینه/سهمیه را دور نزند.
- شمارش attempts فقط هنگام شروع واقعی فراخوانی Adapter افزایش می‌یابد، نه هنگام skip محلی.
- شکست‌های دائمی/غیرقابل failover دیگر به‌اشتباه به‌عنوان موفقیت Circuit ثبت نمی‌شوند.
- reservation مربوط به half-open در صورت عدم شروع درخواست به علت rate limit/deadline آزاد می‌شود.

## محدودیت‌های باقی‌مانده

- Circuit breaker و rate limiter همچنان process-local هستند؛ این آزمون، هماهنگی چند instance را اثبات نمی‌کند.
- این بسته، latency/availability بلندمدت، کیفیت فارسی، billing نهایی یا کیفیت مدل را اثبات نمی‌کند.
- آزمون‌ها از fetch/provider mock استفاده می‌کنند و جای benchmark مستقل و approval حریم خصوصی/محصول را نمی‌گیرند.
- هیچ اتصال جدیدی به Assistant یا Discovery ایجاد نمی‌شود؛ فقط Report در دامنه قبلی باقی می‌ماند.
- هیچ تغییر Prisma، migration، DB، API عمومی، frontend، dependency یا زیرساختی در دامنه نیست.

## اجرای محلی پس از Sync

```powershell
npm test --workspace=apps/backend -- src/modules/ai-gateway
npm run build --workspace=apps/backend
```

پس از مشاهده نتایج واقعی محلی و CI، این سند باید با تعداد تست‌های موفق/ناموفق و commit نهایی تکمیل شود. تا آن زمان فعال‌سازی Gateway مجاز نیست.


## وضعیت CI

نتیجه CI برای commit نهایی شاخه پس از تکمیل اجرا در Pull Request ثبت خواهد شد.
