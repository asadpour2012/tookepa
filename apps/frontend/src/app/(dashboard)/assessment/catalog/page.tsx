'use client';

import { useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useLocale } from '@/i18n/LocaleProvider';

type Family = { id: string; title: string; icon: string; intro: string; tests: TestItem[] };
type TestItem = { id: string; title: string; subtitle: string; description: string; purpose: string; audience: string; status: 'ready' | 'preparing'; href?: string };

const families: Family[] = [
  { id: 'cognitive', title: 'هوش و توانایی شناختی', icon: 'brain', intro: 'آشنایی با توانایی‌های استدلال، حل مسئله و پردازش اطلاعات.', tests: [
    { id: 'iq', title: 'آزمون هوش و توانایی شناختی (IQ)', subtitle: 'ارزیابی توانایی‌های شناختی', description: 'این خانواده از آزمون‌ها می‌تواند جنبه‌هایی مانند استدلال، تشخیص الگو و حل مسئله را بررسی کند. نوع آزمون، شیوه اجرا و تفسیر نتیجه باید بر اساس ابزار معتبر و نسخه مجاز تعیین شود.', purpose: 'شناخت عملکرد شناختی در چارچوب ابزار انتخاب‌شده؛ نه برچسب‌گذاری یا قضاوت درباره ارزشمندی فرد.', audience: 'گروه سنی و شرایط اجرا پس از انتخاب ابزار و هنجار معتبر اعلام می‌شود.', status: 'preparing' },
    { id: 'logical-reasoning', title: 'استدلال منطقی', subtitle: 'بررسی الگوها و روابط', description: 'تمرین‌ها و ابزارهای سنجش استدلال منطقی می‌توانند نحوه تحلیل روابط و نتیجه‌گیری را بررسی کنند.', purpose: 'شناخت نقاط قوت و زمینه‌های قابل تمرین در استدلال.', audience: 'پس از تعیین نسخه و دامنه سنی اعلام می‌شود.', status: 'preparing' },
    { id: 'spatial-reasoning', title: 'توانایی دیداری و فضایی', subtitle: 'درک شکل‌ها و روابط فضایی', description: 'این حوزه به درک و چرخش ذهنی شکل‌ها و تشخیص روابط فضایی می‌پردازد.', purpose: 'آشنایی با بخشی از توانایی‌های دیداری ـ فضایی.', audience: 'پس از تعیین ابزار معتبر اعلام می‌شود.', status: 'preparing' }
  ]},
  { id: 'emotional', title: 'هوش هیجانی و بهزیستی', icon: 'heart', intro: 'شناخت آگاهی هیجانی، تنظیم احساسات و جنبه‌های بهزیستی.', tests: [
    { id: 'eq', title: 'هوش هیجانی (EQ)', subtitle: 'شناخت و مدیریت هیجان‌ها', description: 'آشنایی با مؤلفه‌های هوش هیجانی و نحوه درک و مدیریت هیجان‌ها.', purpose: 'بازخورد خودشناسانه و توسعه مهارت‌های هیجانی.', audience: 'متناسب با نسخه و هنجار انتخاب‌شده.', status: 'preparing' },
    { id: 'emotion-regulation', title: 'تنظیم هیجان', subtitle: 'شناخت شیوه مواجهه با احساسات', description: 'بررسی راهبردهای رایج افراد در مواجهه با هیجان‌های روزمره.', purpose: 'افزایش آگاهی و شناسایی مهارت‌های قابل توسعه.', audience: 'پس از انتخاب ابزار مشخص می‌شود.', status: 'preparing' }
  ]},
  { id: 'personality', title: 'شخصیت و خودشناسی', icon: 'personality', intro: 'مرور ویژگی‌های شخصیتی و الگوهای نسبتاً پایدار فردی.', tests: [
    { id: 'big-five', title: 'ویژگی‌های شخصیتی پنج‌گانه', subtitle: 'مدل پنج عامل بزرگ', description: 'آشنایی با پنج بُعد اصلی شخصیت بر اساس نسخه معتبر و مجاز ابزار.', purpose: 'خودشناسی و بازخورد توسعه‌ای؛ نه تعیین سرنوشت یا برچسب قطعی.', audience: 'متناسب با نسخه و هنجار ابزار.', status: 'preparing' },
    { id: 'strengths', title: 'نقاط قوت فردی', subtitle: 'شناخت توانمندی‌های برجسته', description: 'مروری بر الگوهای توانمندی و ظرفیت‌های فردی با استفاده از چارچوب معتبر.', purpose: 'کمک به شناخت ظرفیت‌ها و برنامه‌ریزی رشد.', audience: 'پس از تعیین چارچوب نهایی اعلام می‌شود.', status: 'preparing' }
  ]},
  { id: 'mental-health', title: 'غربالگری سلامت روان', icon: 'shield', intro: 'ابزارهای غربالگری برای افزایش آگاهی؛ این ابزارها تشخیص پزشکی نیستند.', tests: [
    { id: 'wellbeing-screen', title: 'ارزیابی وضعیت بهزیستی', subtitle: 'مرور وضعیت کلی بهزیستی', description: 'ابزارهای این حوزه ممکن است تصویری مقدماتی از وضعیت بهزیستی ارائه دهند.', purpose: 'افزایش آگاهی و کمک به تصمیم برای دریافت راهنمایی تخصصی در صورت نیاز.', audience: 'تنها پس از بازبینی بالینی، نسخه معتبر و پروتکل ایمنی.', status: 'preparing' },
    { id: 'mood-screen', title: 'غربالگری خلق', subtitle: 'مرور نشانه‌های خلقی', description: 'غربالگری استاندارد می‌تواند به شناسایی نیاز احتمالی به ارزیابی تخصصی کمک کند.', purpose: 'غربالگری اولیه؛ نه تشخیص و نه جایگزین ارزیابی متخصص.', audience: 'با رعایت محدودیت سنی و پروتکل ارجاع.', status: 'preparing' }
  ]},
  { id: 'social', title: 'ارتباطات و مهارت‌های اجتماعی', icon: 'users', intro: 'شناخت شیوه تعامل، ارتباط مؤثر و همکاری با دیگران.', tests: [
    { id: 'communication', title: 'مهارت‌های ارتباطی', subtitle: 'شناخت الگوهای ارتباطی', description: 'مرور شیوه بیان، گوش‌دادن و انتقال روشن پیام در تعاملات.', purpose: 'شناسایی مهارت‌های قابل تقویت در ارتباطات روزمره.', audience: 'پس از طراحی و اعتبارسنجی نسخه.', status: 'preparing' },
    { id: 'assertiveness', title: 'جرئت‌مندی و ابراز وجود', subtitle: 'تعادل در بیان نیازها و مرزها', description: 'آشنایی با شیوه بیان محترمانه خواسته‌ها و حفظ مرزهای فردی.', purpose: 'بازخورد آموزشی و توسعه مهارت‌های بین‌فردی.', audience: 'پس از انتخاب ابزار معتبر.', status: 'preparing' }
  ]},
  { id: 'career', title: 'علایق شغلی و مسیر حرفه‌ای', icon: 'target', intro: 'کشف علایق کاری و آشنایی با مسیرهای شغلی متناسب.', tests: [
    { id: 'riasec', title: 'آزمون علایق شغلی توکپا (RIASEC)', subtitle: 'شناخت علایق در شش بُعد هالند', description: 'این ارزیابی علایق شغلی را در شش بُعد واقع‌گرا، جست‌وجوگر، هنری، اجتماعی، متهورانه و قراردادی مرور می‌کند.', purpose: 'کمک به خودشناسی شغلی و اکتشاف مسیرهای حرفه‌ای؛ نتیجه به‌تنهایی انتخاب شغل را تعیین نمی‌کند.', audience: 'نسخه فعلی توکپا؛ جزئیات گروه هدف در صفحه آزمون نمایش داده می‌شود.', status: 'ready', href: '/assessment' },
    { id: 'work-values', title: 'ارزش‌های کاری', subtitle: 'شناخت اولویت‌های محیط کار', description: 'مرور عواملی که در تجربه کاری و انتخاب محیط شغلی برای فرد اهمیت دارند.', purpose: 'شفاف‌سازی اولویت‌ها برای اکتشاف مسیر حرفه‌ای.', audience: 'پس از انتخاب ابزار و چارچوب معتبر.', status: 'preparing' }
  ]},
  { id: 'onet', title: 'ابزارهای رسمی O*NET', icon: 'compass', intro: 'ابزارهای رسمی علایق و توانمندی‌های شغلی؛ مستقل از آزمون RIASEC توکپا.', tests: [
    { id: 'onet-mini', title: 'O*NET Mini-IP (۳۰ گویه)', subtitle: 'نسخه کوتاه رسمی علایق شغلی', description: 'نسخه کوتاه رسمی ابزار علایق شغلی O*NET؛ ارائه آن منوط به تکمیل اتصال و بررسی شرایط استفاده است.', purpose: 'اکتشاف علایق شغلی بر اساس ابزار رسمی.', audience: 'طبق راهنمای رسمی و شرایط مجوز.', status: 'preparing' },
    { id: 'onet-short', title: 'O*NET Short Form (۶۰ گویه)', subtitle: 'نسخه کوتاه رسمی علایق شغلی', description: 'نسخه ۶۰ گویه‌ای ابزار علایق شغلی O*NET؛ با آزمون RIASEC توکپا یکسان نیست.', purpose: 'اکتشاف علایق شغلی با ابزار رسمی.', audience: 'طبق راهنمای رسمی و شرایط مجوز.', status: 'preparing' }
  ]},
  { id: 'resilience', title: 'رشد فردی و تاب‌آوری', icon: 'sprout', intro: 'شناخت ظرفیت‌های سازگاری، خودکارآمدی و رشد فردی.', tests: [
    { id: 'resilience-test', title: 'تاب‌آوری', subtitle: 'شناخت شیوه سازگاری با دشواری‌ها', description: 'مرور منابع و راهبردهای سازگاری در مواجهه با چالش‌ها.', purpose: 'بازخورد توسعه‌ای و شناسایی زمینه‌های تقویت.', audience: 'پس از تعیین ابزار و نسخه معتبر.', status: 'preparing' },
    { id: 'self-efficacy', title: 'خودکارآمدی', subtitle: 'باور به توانایی انجام اقدام‌ها', description: 'بررسی باور فرد درباره توانایی برنامه‌ریزی و انجام اقدام‌های لازم.', purpose: 'کمک به برنامه‌ریزی رشد و هدف‌گذاری واقع‌بینانه.', audience: 'پس از انتخاب نسخه معتبر.', status: 'preparing' }
  ]},
  { id: 'memory', title: 'حافظه و یادگیری', icon: 'memory', intro: 'آشنایی با جنبه‌های مختلف یادگیری، یادآوری و حافظه.', tests: [
    { id: 'working-memory', title: 'حافظه فعال', subtitle: 'نگهداری و پردازش هم‌زمان اطلاعات', description: 'تکالیف حافظه فعال می‌توانند نگهداری کوتاه‌مدت و پردازش اطلاعات را بررسی کنند.', purpose: 'شناخت عملکرد در تکلیف مشخص؛ نتیجه وابسته به ابزار و شرایط اجراست.', audience: 'نیازمند تکلیف معتبر و هنجار متناسب با سن.', status: 'preparing' },
    { id: 'learning-style', title: 'راهبردهای یادگیری', subtitle: 'مرور شیوه‌های مطالعه و یادگیری', description: 'مرور راهبردهای مورد استفاده در مطالعه، تمرین و یادآوری.', purpose: 'کمک به بهبود روش مطالعه؛ نه برچسب‌گذاری سبک ثابت یادگیری.', audience: 'پس از طراحی نسخه آموزشی.', status: 'preparing' }
  ]},
  { id: 'attention', title: 'توجه و عملکرد اجرایی', icon: 'focus', intro: 'مرور توجه، برنامه‌ریزی، بازداری پاسخ و انعطاف‌پذیری شناختی.', tests: [
    { id: 'attention-test', title: 'توجه پایدار و انتخابی', subtitle: 'تمرکز بر اطلاعات مرتبط', description: 'تکالیف توجه می‌توانند جنبه‌هایی از تمرکز و انتخاب محرک مرتبط را بررسی کنند.', purpose: 'شناخت عملکرد در تکلیف مشخص؛ بدون نتیجه‌گیری تشخیصی.', audience: 'نیازمند ابزار معتبر و تطبیق سنی.', status: 'preparing' },
    { id: 'executive-function', title: 'عملکردهای اجرایی', subtitle: 'برنامه‌ریزی و کنترل شناختی', description: 'مرور جنبه‌هایی از برنامه‌ریزی، انعطاف شناختی و کنترل پاسخ.', purpose: 'بازخورد آموزشی و شناخت زمینه‌های قابل تمرین.', audience: 'پس از تعیین ابزار و هنجار.', status: 'preparing' }
  ]},
  { id: 'anxiety', title: 'اضطراب و ترس‌ها', icon: 'cloud', intro: 'ابزارهای غربالگری و خودآگاهی درباره تجربه اضطراب و ترس.', tests: [
    { id: 'social-anxiety', title: 'غربالگری اضطراب اجتماعی', subtitle: 'مرور تجربه در موقعیت‌های اجتماعی', description: 'ابزار استاندارد می‌تواند شدت برخی تجربه‌های مرتبط با اضطراب اجتماعی را غربالگری کند.', purpose: 'غربالگری اولیه و افزایش آگاهی؛ نه تشخیص.', audience: 'پس از بررسی بالینی، مجوز و مسیر ارجاع.', status: 'preparing' },
    { id: 'specific-fears', title: 'شناخت ترس‌های موقعیتی', subtitle: 'مرور واکنش به موقعیت‌های خاص', description: 'آشنایی با تجربه ترس در موقعیت‌های مشخص و تأثیر آن بر زندگی روزمره.', purpose: 'خودآگاهی و در صورت نیاز راهنمایی برای دریافت کمک تخصصی.', audience: 'پس از انتخاب ابزار معتبر.', status: 'preparing' }
  ]},
  { id: 'sleep', title: 'خواب، انرژی و بازیابی', icon: 'moon', intro: 'مرور کیفیت خواب، انرژی روزانه و بازیابی.', tests: [
    { id: 'sleep-quality', title: 'کیفیت خواب', subtitle: 'مرور الگوی خواب', description: 'پرسش‌نامه‌های معتبر می‌توانند برخی ابعاد کیفیت خواب را بررسی کنند.', purpose: 'افزایش آگاهی و تشویق به پیگیری تخصصی در صورت نیاز.', audience: 'طبق نسخه و راهنمای ابزار.', status: 'preparing' },
    { id: 'daytime-energy', title: 'انرژی و خواب‌آلودگی روزانه', subtitle: 'شناخت وضعیت انرژی', description: 'مرور تجربه انرژی و خواب‌آلودگی در طول روز.', purpose: 'شناخت الگوهای روزمره؛ نه تشخیص اختلال خواب.', audience: 'پس از انتخاب ابزار معتبر.', status: 'preparing' }
  ]},
  { id: 'stress', title: 'استرس و فرسودگی', icon: 'activity', intro: 'شناخت فشار ادراک‌شده و نشانه‌های فرسودگی در بافت‌های مختلف.', tests: [
    { id: 'perceived-stress', title: 'استرس ادراک‌شده', subtitle: 'مرور تجربه فشار روزمره', description: 'ابزارهای این حوزه برداشت فرد از فشار و کنترل‌پذیری شرایط را بررسی می‌کنند.', purpose: 'افزایش خودآگاهی و شناسایی نیاز به تغییر یا حمایت.', audience: 'پس از تعیین ابزار و مجوز.', status: 'preparing' },
    { id: 'burnout', title: 'فرسودگی شغلی', subtitle: 'مرور تجربه فرسودگی در کار', description: 'ابزارهای تخصصی فرسودگی شغلی باید با توجه به نسخه و بافت شغلی تفسیر شوند.', purpose: 'بازخورد توسعه‌ای و سازمانی؛ نه تصمیم خودکار استخدامی.', audience: 'متناسب با ابزار و گروه هدف.', status: 'preparing' }
  ]},
  { id: 'relationships', title: 'روابط و تعامل نزدیک', icon: 'link', intro: 'مرور مرزها، اعتماد و شیوه تعامل در روابط نزدیک.', tests: [
    { id: 'attachment', title: 'الگوهای دلبستگی بزرگسال', subtitle: 'شناخت الگوهای رابطه‌ای', description: 'ابزارهای این حوزه جنبه‌هایی از تجربه امنیت و تعامل در روابط نزدیک را بررسی می‌کنند.', purpose: 'خودشناسی و گفت‌وگوی آگاهانه؛ نه برچسب قطعی.', audience: 'پس از انتخاب ابزار و نسخه معتبر.', status: 'preparing' },
    { id: 'boundaries', title: 'مرزهای فردی', subtitle: 'شناخت شیوه تعیین مرزها', description: 'مرور آگاهی و رفتارهای مرتبط با مرزهای فردی در تعاملات.', purpose: 'تقویت مهارت‌های ارتباطی و خودآگاهی.', audience: 'پس از طراحی و اعتبارسنجی.', status: 'preparing' }
  ]},
  { id: 'professional', title: 'مهارت‌های حرفه‌ای', icon: 'briefcase', intro: 'شناخت مهارت‌های مورد استفاده در محیط کار و همکاری حرفه‌ای.', tests: [
    { id: 'leadership', title: 'رهبری و اثرگذاری', subtitle: 'مرور مهارت‌های رهبری', description: 'چارچوب‌های توسعه‌ای می‌توانند رفتارهای مرتبط با هدایت و اثرگذاری را مرور کنند.', purpose: 'توسعه فردی و حرفه‌ای؛ نه معیار قطعی استخدام یا ارتقا.', audience: 'پس از تعیین چارچوب شایستگی.', status: 'preparing' },
    { id: 'teamwork', title: 'کار تیمی و همکاری', subtitle: 'شناخت شیوه همکاری', description: 'مرور مهارت‌های همکاری، هماهنگی و حل مسئله در تیم.', purpose: 'کمک به توسعه همکاری حرفه‌ای.', audience: 'پس از طراحی و اعتبارسنجی.', status: 'preparing' }
  ]},
  { id: 'creativity', title: 'خلاقیت و تفکر', icon: 'lightbulb', intro: 'مرور تفکر خلاق، حل مسئله و ارزیابی اطلاعات.', tests: [
    { id: 'creative-thinking', title: 'تفکر خلاق', subtitle: 'تولید و بسط ایده‌ها', description: 'تکالیف خلاقیت باید با دستورالعمل و شیوه نمره‌گذاری مشخص اجرا شوند.', purpose: 'شناخت عملکرد در تکلیف و ارائه بازخورد توسعه‌ای.', audience: 'پس از تعیین تکلیف و معیار معتبر.', status: 'preparing' },
    { id: 'critical-thinking', title: 'تفکر نقادانه', subtitle: 'ارزیابی استدلال و شواهد', description: 'مرور مهارت تحلیل ادعاها، شواهد و استدلال‌ها.', purpose: 'شناخت مهارت‌های قابل تقویت در تحلیل و تصمیم‌گیری.', audience: 'پس از طراحی نسخه معتبر.', status: 'preparing' }
  ]},
  { id: 'motivation', title: 'انگیزه و بهره‌وری', icon: 'trending', intro: 'شناخت هدف‌گذاری، پشتکار و الگوهای اقدام.', tests: [
    { id: 'motivation', title: 'انگیزه و پشتکار', subtitle: 'مرور عوامل پیش‌برنده اقدام', description: 'آشنایی با عوامل انگیزشی و پایداری در پیگیری هدف‌ها.', purpose: 'کمک به طراحی مسیر رشد و اقدام‌های قابل اجرا.', audience: 'پس از تعیین چارچوب معتبر.', status: 'preparing' },
    { id: 'procrastination', title: 'الگوهای تعویق کارها', subtitle: 'شناخت موانع شروع و تکمیل کار', description: 'مرور موقعیت‌ها و الگوهای مرتبط با به‌تعویق‌انداختن اقدام‌ها.', purpose: 'خودآگاهی و انتخاب راهبردهای عملی.', audience: 'پس از طراحی و اعتبارسنجی.', status: 'preparing' }
  ]},
  { id: 'neurodiversity', title: 'تفاوت‌های عصب‌شناختی', icon: 'network', intro: 'آشنایی با ابزارهای تخصصی؛ هرگونه غربالگری نیازمند بازبینی و مسیر ارجاع است.', tests: [
    { id: 'autism-screen', title: 'ابزارهای غربالگری اوتیسم', subtitle: 'غربالگری تخصصی', description: 'ابزارهای غربالگری تنها برای بررسی احتمال نیاز به ارزیابی تخصصی به کار می‌روند.', purpose: 'غربالگری؛ نه تشخیص و نه تعیین هویت فرد.', audience: 'تنها با نسخه مجاز، بازبینی تخصصی و مسیر ارجاع.', status: 'preparing' },
    { id: 'sensory-profile', title: 'پردازش حسی', subtitle: 'مرور تجربه محرک‌های حسی', description: 'ابزارهای معتبر این حوزه می‌توانند الگوهای تجربه محرک‌های حسی را بررسی کنند.', purpose: 'افزایش آگاهی و کمک به گفت‌وگو با متخصص در صورت نیاز.', audience: 'پس از انتخاب ابزار و گروه هدف.', status: 'preparing' }
  ]},
  { id: 'specialized', title: 'غربالگری‌های تخصصی', icon: 'clipboard', intro: 'ابزارهای تخصصی فقط با مجوز، بازبینی علمی و پروتکل ایمنی عرضه می‌شوند.', tests: [
    { id: 'ocd-screen', title: 'غربالگری نشانه‌های وسواسی', subtitle: 'ابزار تخصصی غربالگری', description: 'ابزارهای معتبر می‌توانند برای غربالگری اولیه برخی نشانه‌ها استفاده شوند.', purpose: 'غربالگری و راهنمایی برای ارزیابی تخصصی؛ نه تشخیص.', audience: 'پس از بازبینی بالینی و تأیید ایمنی.', status: 'preparing' },
    { id: 'trauma-screen', title: 'غربالگری تجربه‌های آسیب‌زا', subtitle: 'ابزار تخصصی با ملاحظات ایمنی', description: 'این حوزه به ملاحظات حساس، رضایت آگاهانه و مسیر حمایت روشن نیاز دارد.', purpose: 'تنها غربالگری مسئولانه در چارچوب تخصصی.', audience: 'فعالسازی منوط به پروتکل ایمنی و متخصص مسئول.', status: 'preparing' }
  ]},
  { id: 'lifestyle', title: 'سبک زندگی و بهزیستی', icon: 'sun', intro: 'مرور عادت‌های روزمره و عوامل مرتبط با رضایت از زندگی.', tests: [
    { id: 'lifestyle', title: 'سبک زندگی', subtitle: 'مرور الگوهای روزمره', description: 'مرور عادت‌ها و انتخاب‌های روزمره مرتبط با سبک زندگی.', purpose: 'خودآگاهی و شناسایی فرصت‌های بهبود تدریجی.', audience: 'پس از تعریف شاخص‌ها و ابزار.', status: 'preparing' },
    { id: 'life-satisfaction', title: 'رضایت از زندگی', subtitle: 'مرور ارزیابی کلی زندگی', description: 'ابزارهای معتبر می‌توانند برداشت فرد از رضایت کلی زندگی را بررسی کنند.', purpose: 'بازخورد خودشناسانه؛ نه قضاوت درباره کیفیت زندگی فرد.', audience: 'طبق نسخه و راهنمای ابزار.', status: 'preparing' }
  ]},
  { id: 'values', title: 'ارزش‌ها و علایق شخصی', icon: 'sparkles', intro: 'شفاف‌سازی اولویت‌ها، ارزش‌ها و عوامل معنادار در انتخاب‌ها.', tests: [
    { id: 'personal-values', title: 'ارزش‌های فردی', subtitle: 'شناخت اولویت‌های بنیادین', description: 'مرور ارزش‌هایی که می‌توانند در تصمیم‌ها و هدف‌های فرد نقش داشته باشند.', purpose: 'کمک به شفاف‌سازی اولویت‌ها و تصمیم‌گیری آگاهانه.', audience: 'پس از طراحی و اعتبارسنجی ابزار.', status: 'preparing' },
    { id: 'interests', title: 'علایق شخصی', subtitle: 'شناخت حوزه‌های مورد علاقه', description: 'مرور حوزه‌هایی که توجه و علاقه فرد را جلب می‌کنند.', purpose: 'کمک به اکتشاف فعالیت‌ها و مسیرهای رشد.', audience: 'پس از تعیین ابزار و چارچوب.', status: 'preparing' }
  ]},
  { id: 'scan', title: 'اسکن جامع و نمای طولی', icon: 'scan', intro: 'نمای یکپارچه نتایج معتبر تکمیل‌شده و روند تغییرات در طول زمان.', tests: [
    { id: 'comprehensive-scan', title: 'اسکن جامع توکپا', subtitle: 'نمای یکپارچه نتایج ارزیابی‌ها', description: 'اسکن جامع نتایج معتبر آزمون‌های تکمیل‌شده را کنار هم نمایش می‌دهد و جایگزین آزمون مستقل یا ابزار تشخیصی نیست.', purpose: 'مرور روندها، شکاف داده‌ها و پیشنهاد گام‌های بعدی بر اساس داده‌های موجود.', audience: 'برای حساب‌هایی که سابقه ارزیابی قابل استفاده دارند.', status: 'ready', href: '/assessment/scan' },
    { id: 'progress-trends', title: 'روند و مقایسه نتایج', subtitle: 'مرور تغییرات در طول زمان', description: 'نمایش روند فقط زمانی معنادار است که نسخه ابزار، مقیاس نمره‌گذاری و شرایط مقایسه سازگار باشند.', purpose: 'مشاهده تغییرات قابل مقایسه بدون ساختن داده یا نتیجه.', audience: 'با وجود نتایج معتبر و قابل مقایسه.', status: 'ready', href: '/assessment/scan' }
  ]}
];

const familyTranslations: Record<string, Record<string, string>> = {
  en: {
    cognitive: 'Intelligence & Cognitive Ability', emotional: 'Emotional Intelligence & Wellbeing', personality: 'Personality & Self-Discovery',
    'mental-health': 'Mental Health Screening', social: 'Communication & Social Skills', career: 'Career Interests & Pathways',
    onet: 'Official O*NET Tools', resilience: 'Personal Growth & Resilience', memory: 'Memory & Learning',
    attention: 'Attention & Executive Function', anxiety: 'Anxiety & Fears', sleep: 'Sleep, Energy & Recovery',
    stress: 'Stress & Burnout', relationships: 'Relationships & Close Interaction', professional: 'Professional Skills',
    creativity: 'Creativity & Thinking', motivation: 'Motivation & Productivity', neurodiversity: 'Neurodiversity',
    specialized: 'Specialized Screening', lifestyle: 'Lifestyle & Wellbeing', values: 'Personal Values & Interests',
    scan: 'Comprehensive Scan & Longitudinal View'
  },
  ar: {
    cognitive: 'الذكاء والقدرات المعرفية', emotional: 'الذكاء العاطفي والرفاه', personality: 'الشخصية واكتشاف الذات',
    'mental-health': 'فحص الصحة النفسية', social: 'التواصل والمهارات الاجتماعية', career: 'الاهتمامات والمسار المهني',
    onet: 'أدوات O*NET الرسمية', resilience: 'النمو الشخصي والمرونة', memory: 'الذاكرة والتعلم',
    attention: 'الانتباه والوظائف التنفيذية', anxiety: 'القلق والمخاوف', sleep: 'النوم والطاقة والتعافي',
    stress: 'التوتر والإنهاك', relationships: 'العلاقات والتفاعل القريب', professional: 'المهارات المهنية',
    creativity: 'الإبداع والتفكير', motivation: 'الدافعية والإنتاجية', neurodiversity: 'التنوع العصبي',
    specialized: 'الفحوصات المتخصصة', lifestyle: 'نمط الحياة والرفاه', values: 'القيم والاهتمامات الشخصية',
    scan: 'الفحص الشامل والمتابعة الزمنية'
  },
  zh: {
    cognitive: '智力与认知能力', emotional: '情绪智力与身心健康', personality: '人格与自我认知',
    'mental-health': '心理健康筛查', social: '沟通与社交技能', career: '职业兴趣与发展路径',
    onet: 'O*NET 官方工具', resilience: '个人成长与心理韧性', memory: '记忆与学习',
    attention: '注意力与执行功能', anxiety: '焦虑与恐惧', sleep: '睡眠、精力与恢复',
    stress: '压力与倦怠', relationships: '关系与亲密互动', professional: '职业技能',
    creativity: '创造力与思维', motivation: '动机与效率', neurodiversity: '神经多样性',
    specialized: '专项筛查', lifestyle: '生活方式与身心健康', values: '个人价值观与兴趣',
    scan: '综合扫描与长期趋势'
  }
};

const copy = {
  fa: { title: 'کتابخانه آزمون‌های توکپا', eyebrow: 'ارزیابی و خودشناسی', intro: 'خانواده موردنظر را انتخاب کنید و پیش از شروع، درباره هر آزمون اطلاعات کافی بخوانید.', families: 'خانواده‌های آزمون', tests: 'آزمون‌های این خانواده', about: 'درباره آزمون', start: 'شروع آزمون', preparing: 'در حال آماده‌سازی', ready: 'قابل مشاهده', duration: 'مدت اجرا', durationValue: 'پس از انتخاب نسخه نهایی اعلام می‌شود', audience: 'گروه هدف', purpose: 'هدف ارزیابی', close: 'بستن', note: 'اطلاعات این بخش در فاز طراحی رابط کاربری است. وضعیت آماده‌بودن هر آزمون به‌معنای تأیید علمی یا فعال‌بودن سرویس اجرایی نیست.', details: 'معرفی و کاربرد', all: 'همه خانواده‌ها' },
  en: { title: 'Tookepa Assessment Library', eyebrow: 'Assessment & self-discovery', intro: 'Choose an assessment family and review each test before deciding to begin.', families: 'Assessment families', tests: 'Assessments in this family', about: 'About this assessment', start: 'Start assessment', preparing: 'In preparation', ready: 'Available to view', duration: 'Duration', durationValue: 'Confirmed after the final form is selected', audience: 'Intended audience', purpose: 'Purpose', close: 'Close', note: 'This screen is part of the UI design phase. A displayed status does not by itself certify an instrument or activate an assessment service.', details: 'Overview & use', all: 'All families' },
  ar: { title: 'مكتبة تقييمات توكبا', eyebrow: 'التقييم واكتشاف الذات', intro: 'اختر عائلة التقييم واقرأ معلومات كل اختبار قبل البدء.', families: 'عائلات التقييم', tests: 'اختبارات هذه العائلة', about: 'حول هذا التقييم', start: 'بدء التقييم', preparing: 'قيد الإعداد', ready: 'متاح للعرض', duration: 'المدة', durationValue: 'تحدد بعد اختيار النسخة النهائية', audience: 'الفئة المستهدفة', purpose: 'الغرض', close: 'إغلاق', note: 'هذه الشاشة ضمن مرحلة تصميم الواجهة. الحالة المعروضة لا تعني اعتماد الأداة علميًا أو تفعيل الخدمة.', details: 'نظرة عامة والاستخدام', all: 'جميع العائلات' },
  zh: { title: 'Tookepa 测评库', eyebrow: '测评与自我认知', intro: '选择测评类别，并在开始前了解每项测评。', families: '测评类别', tests: '此类别中的测评', about: '关于此测评', start: '开始测评', preparing: '准备中', ready: '可查看', duration: '时长', durationValue: '最终版本确定后公布', audience: '适用人群', purpose: '测评目的', close: '关闭', note: '此页面属于界面设计阶段。显示的状态并不代表工具已获科学认证或服务已启用。', details: '介绍与用途', all: '所有类别' }
};

function FamilyIcon({ name, className = 'h-6 w-6' }: { name: string; className?: string }) {
  const paths: Record<string, string> = {
    brain: 'M12 4a4 4 0 0 0-7 2.5A4 4 0 0 0 5 15a4 4 0 0 0 7 3z M12 4a4 4 0 0 1 7 2.5A4 4 0 0 1 19 15a4 4 0 0 1-7 3z M12 4v14',
    heart: 'M20.8 8.8c0 5-8.8 10-8.8 10s-8.8-5-8.8-10A4.8 4.8 0 0 1 12 6.2a4.8 4.8 0 0 1 8.8 2.6Z',
    personality: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z M4 21a8 8 0 0 1 16 0 M18 4l1 2 2 1-2 1-1 2-1-2-2-1 2-1z',
    shield: 'M12 3 20 6v5c0 5-3.5 8-8 10-4.5-2-8-5-8-10V6z M9 12l2 2 4-4',
    users: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z M17 10a3 3 0 1 0 0-6 M2.5 20a6.5 6.5 0 0 1 13 0 M15 15a5 5 0 0 1 6.5 5',
    target: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10Z M12 10v4 M10 12h4',
    compass: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z M15.5 8.5l-2 5-5 2 2-5z',
    sprout: 'M12 21v-9 M12 13C5 13 4 8 4 5c5 0 8 2 8 8 M12 16c0-5 3-8 8-8 0 4-2 8-8 8',
    memory: 'M4 5h16v14H4z M8 9h8 M8 13h5 M8 16h3',
    focus: 'M4 8V5a1 1 0 0 1 1-1h3 M16 4h3a1 1 0 0 1 1 1v3 M20 16v3a1 1 0 0 1-1 1h-3 M8 20H5a1 1 0 0 1-1-1v-3 M8 12h8 M12 8v8',
    cloud: 'M7 18h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 9a4.5 4.5 0 0 0 1 9Z',
    moon: 'M20 15.5A8 8 0 0 1 8.5 4 8 8 0 1 0 20 15.5Z',
    activity: 'M3 12h4l3-7 4 14 3-7h4',
    link: 'M10 13a5 5 0 0 0 7.1 0l2-2A5 5 0 0 0 12 4 M14 11a5 5 0 0 0-7.1 0l-2 2A5 5 0 0 0 12 20',
    briefcase: 'M3 8h18v12H3z M8 8V5h8v3 M3 13h18 M10 13v2h4v-2',
    lightbulb: 'M9 18h6 M10 22h4 M8 14a7 7 0 1 1 8 0c-1 .8-1 2-1 3H9c0-1 0-2.2-1-3Z',
    trending: 'M3 17l6-6 4 3 8-9 M15 5h6v6',
    network: 'M12 12V4 M12 12l7 6 M12 12l-7 6 M9 4h6 M3 18h6 M15 18h6',
    clipboard: 'M8 4h8l1 2h3v15H4V6h3z M9 11h6 M9 15h6',
    sun: 'M12 3v2 M12 19v2 M3 12h2 M19 12h2 M5.6 5.6 7 7 M17 17l1.4 1.4 M18.4 5.6 17 7 M7 17l-1.4 1.4 M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z',
    sparkles: 'M12 3l1.5 5.5L19 10l-5.5 1.5L12 17l-1.5-5.5L5 10l5.5-1.5z M19 16l.7 2.3L22 19l-2.3.7L19 22l-.7-2.3L16 19l2.3-.7z',
    scan: 'M4 8V5a1 1 0 0 1 1-1h3 M16 4h3a1 1 0 0 1 1 1v3 M20 16v3a1 1 0 0 1-1 1h-3 M8 20H5a1 1 0 0 1-1-1v-3 M8 12h8 M12 8v8'
  };
  return <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name] ?? paths.scan} /></svg>;
}

export default function AssessmentCatalogPage() {
  const { locale, direction } = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const text = copy[locale as keyof typeof copy] ?? copy.fa;
  const [activeFamilyId, setActiveFamilyId] = useState('cognitive');
  const [aboutTest, setAboutTest] = useState<TestItem | null>(null);
  const activeFamily = useMemo(() => families.find((family) => family.id === activeFamilyId) ?? families[0], [activeFamilyId]);
  const familyTitle = (family: Family) => familyTranslations[locale]?.[family.id] ?? family.title;

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get('family');
    if (requested && families.some((family) => family.id === requested)) setActiveFamilyId(requested);
  }, []);

  const selectFamily = (id: string) => {
    setActiveFamilyId(id);
    router.push(`${pathname}?family=${encodeURIComponent(id)}`, { scroll: false });
    setAboutTest(null);
  };

  return (
    <div dir={direction} className="mx-auto w-full max-w-[1500px] space-y-6 pb-10 text-[#252b38]">
      <section className="relative overflow-hidden rounded-2xl border border-[#d9d5e6] bg-gradient-to-l from-[#39296a] via-[#493579] to-[#83205e] px-5 py-7 text-white shadow-sm sm:px-8 sm:py-9">
        <div className="pointer-events-none absolute -end-10 -top-16 h-64 w-64 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -end-2 -top-8 h-48 w-48 rounded-full border border-white/10" />
        <div className="relative max-w-3xl">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-semibold text-white/90">
            <FamilyIcon name="scan" className="h-4 w-4" /> {text.eyebrow}
          </div>
          <h1 className="text-2xl font-black tracking-tight sm:text-3xl">{text.title}</h1>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-white/80">{text.intro}</p>
        </div>
      </section>

      <section className="rounded-2xl border border-[#dfe2e9] bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-[#30264f]">{text.families}</h2>
            <p className="mt-1 text-xs text-[#7b8290]">{families.length} {locale === 'fa' ? 'خانواده' : locale === 'ar' ? 'عائلة' : locale === 'zh' ? '个类别' : 'families'}</p>
          </div>
          <span className="rounded-lg bg-[#f1eef8] px-3 py-1.5 text-[11px] font-bold text-[#5c477f]">{text.all}</span>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-2 [scrollbar-width:thin]">
          {families.map((family) => {
            const active = family.id === activeFamilyId;
            return (
              <button key={family.id} type="button" onClick={() => selectFamily(family.id)} aria-pressed={active}
                className={`flex min-w-[142px] max-w-[170px] shrink-0 flex-col items-center gap-2 rounded-xl border px-3 py-3 text-center transition ${active ? 'border-[#6d4ca0] bg-[#f2eff8] text-[#39296a] shadow-sm' : 'border-[#e7e8ed] bg-[#fafbfc] text-[#626b7a] hover:border-[#c9bfdc] hover:bg-[#f7f5fb]'}`}>
                <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${active ? 'bg-[#39296a] text-white' : 'bg-[#eeedf3] text-[#655783]'}`}>
                  <FamilyIcon name={family.icon} />
                </span>
                <span className="text-[11px] font-bold leading-5">{familyTitle(family)}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-[#5c477f]">
              <FamilyIcon name={activeFamily.icon} className="h-5 w-5" />
              <span className="text-[11px] font-bold">{text.families}</span>
            </div>
            <h2 className="mt-1 text-xl font-black text-[#30264f]">{familyTitle(activeFamily)}</h2>
            <p className="mt-1 max-w-3xl text-sm leading-6 text-[#77808f]">{activeFamily.intro}</p>
          </div>
          <span className="self-start rounded-full border border-[#e1dced] bg-[#f8f6fb] px-3 py-1.5 text-[11px] font-semibold text-[#665482]">{activeFamily.tests.length} {locale === 'fa' ? 'آزمون' : locale === 'ar' ? 'اختبارات' : locale === 'zh' ? '项测评' : 'assessments'}</span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {activeFamily.tests.map((test) => (
            <article key={test.id} className="group flex min-h-[290px] flex-col rounded-2xl border border-[#e0e2e9] bg-white p-5 shadow-[0_3px_14px_rgba(35,29,59,0.04)] transition hover:-translate-y-0.5 hover:border-[#c9bfdc] hover:shadow-[0_12px_28px_rgba(57,41,106,0.10)]">
              <div className="flex items-start justify-between gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f0edf6] text-[#59427f] ring-1 ring-[#e4deef]">
                  <FamilyIcon name={activeFamily.icon} className="h-6 w-6" />
                </span>
                <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${test.status === 'ready' ? 'bg-[#e8f4ef] text-[#26734f]' : 'bg-[#f3f0f7] text-[#76658e]'}`}>
                  {test.status === 'ready' ? text.ready : text.preparing}
                </span>
              </div>
              <h3 className="mt-4 text-base font-extrabold leading-7 text-[#30264f]">{test.title}</h3>
              <p className="mt-1 text-xs font-semibold text-[#8a8299]">{test.subtitle}</p>
              <p className="mt-3 flex-1 text-sm leading-7 text-[#697384]">{test.description}</p>
              <div className="mt-5 flex items-center gap-2 border-t border-[#eff0f3] pt-4">
                <button type="button" onClick={() => setAboutTest(test)} className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-xl border border-[#d8d1e5] bg-white px-3 text-xs font-bold text-[#51406f] transition hover:bg-[#f7f4fb]">
                  <FamilyIcon name="clipboard" className="h-4 w-4" /> {text.about}
                </button>
                {test.status === 'ready' && test.href ? (
                  <Link href={test.href} className="inline-flex min-h-10 flex-1 items-center justify-center rounded-xl bg-[#39296a] px-3 text-xs font-bold text-white transition hover:bg-[#4b367e]">{text.start}</Link>
                ) : (
                  <button type="button" disabled className="inline-flex min-h-10 flex-1 cursor-not-allowed items-center justify-center rounded-xl bg-[#ececf0] px-3 text-xs font-bold text-[#9297a2]">{text.preparing}</button>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>

      <p className="rounded-xl border border-[#e4e0eb] bg-[#f7f5fa] px-4 py-3 text-xs leading-6 text-[#71677f]">{text.note}</p>

      {aboutTest && (
        <div className="fixed inset-0 z-[220] flex items-center justify-center bg-[#171322]/55 p-4 backdrop-blur-[3px]" onMouseDown={(event) => { if (event.target === event.currentTarget) setAboutTest(null); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="assessment-about-title" className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#e4dfed] bg-white p-5 shadow-2xl sm:p-7">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#f0edf6] text-[#59427f]"><FamilyIcon name={activeFamily.icon} className="h-6 w-6" /></span>
                <div>
                  <p className="text-[11px] font-bold text-[#806b9c]">{text.about}</p>
                  <h2 id="assessment-about-title" className="mt-1 text-lg font-black leading-7 text-[#30264f]">{aboutTest.title}</h2>
                </div>
              </div>
              <button type="button" onClick={() => setAboutTest(null)} aria-label={text.close} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#f3f2f6] text-lg text-[#6e7180] hover:bg-[#eae7f0]">×</button>
            </div>
            <div className="mt-6 space-y-5">
              <div>
                <h3 className="text-sm font-extrabold text-[#3b3154]">{text.details}</h3>
                <p className="mt-2 text-sm leading-8 text-[#687384]">{aboutTest.description}</p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-[#e7e4ed] bg-[#faf9fc] p-4">
                  <p className="text-[11px] font-bold text-[#87789d]">{text.purpose}</p>
                  <p className="mt-2 text-xs leading-7 text-[#596273]">{aboutTest.purpose}</p>
                </div>
                <div className="rounded-xl border border-[#e7e4ed] bg-[#faf9fc] p-4">
                  <p className="text-[11px] font-bold text-[#87789d]">{text.audience}</p>
                  <p className="mt-2 text-xs leading-7 text-[#596273]">{aboutTest.audience}</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#f4f1f8] px-4 py-3">
                <div>
                  <p className="text-[11px] font-bold text-[#79678f]">{text.duration}</p>
                  <p className="mt-1 text-xs text-[#5f586d]">{text.durationValue}</p>
                </div>
                <span className={`rounded-full px-3 py-1.5 text-[10px] font-bold ${aboutTest.status === 'ready' ? 'bg-[#e2f1e9] text-[#26734f]' : 'bg-white text-[#78688f]'}`}>{aboutTest.status === 'ready' ? text.ready : text.preparing}</span>
              </div>
            </div>
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button type="button" onClick={() => setAboutTest(null)} className="min-h-11 rounded-xl border border-[#dedfe5] px-5 text-xs font-bold text-[#626b7a] hover:bg-[#f7f7f9]">{text.close}</button>
              {aboutTest.status === 'ready' && aboutTest.href ? (
                <Link href={aboutTest.href} className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[#39296a] px-6 text-xs font-bold text-white hover:bg-[#4b367e]">{text.start}</Link>
              ) : (
                <button type="button" disabled className="min-h-11 cursor-not-allowed rounded-xl bg-[#ececf0] px-6 text-xs font-bold text-[#9297a2]">{text.preparing}</button>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
