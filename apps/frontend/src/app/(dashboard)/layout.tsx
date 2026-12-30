'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { apiFetch, ApiError } from '@/lib/api';
import { isAuthenticated, logout } from '@/lib/auth';
import { LanguageSwitcher } from '@/i18n/LanguageSwitcher';
import { useLocale } from '@/i18n/LocaleProvider';
import { MessagesWorkspace } from '@/components/shared/MessagesWorkspace';
import { AccountOnboardingWizard } from '@/components/shared/AccountOnboardingWizard';

type RibbonTab =
  | 'profile'
  | 'tests'
  | 'reports'
  | 'growth'
  | 'wallet'
  | 'connections'
  | 'developer';

function RibbonTabIcon({ tab }: { tab: RibbonTab }) {
  const common = {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.7,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };

  return (
    <svg
      viewBox="0 0 24 24"
      width="19"
      height="19"
      aria-hidden="true"
      focusable="false"
      className="relative -top-0.5 block shrink-0 self-center"
      {...common}
    >
      {tab === 'profile' && (
        <>
          <circle cx="12" cy="8" r="3.5" />
          <path d="M5 21v-1.5a7 7 0 0 1 14 0V21" />
        </>
      )}
      {tab === 'tests' && (
        <>
          <rect x="5" y="3" width="14" height="18" rx="2" />
          <path d="M9 3.5h6M9 9h6M9 13h6M9 17h3" />
          <path d="m15 16 1.5 1.5L20 14" />
        </>
      )}
      {tab === 'reports' && (
        <>
          <path d="M4 20V4" />
          <path d="M4 20h17" />
          <rect x="7" y="12" width="3" height="6" rx=".5" />
          <rect x="13" y="8" width="3" height="10" rx=".5" />
          <rect x="19" y="5" width="2" height="13" rx=".5" />
        </>
      )}
      {tab === 'growth' && (
        <>
          <path d="m3 17 6-6 4 3 8-9" />
          <path d="M15 5h6v6" />
        </>
      )}
      {tab === 'wallet' && (
        <>
          <rect x="3" y="5" width="18" height="15" rx="2" />
          <path d="M3 9h18" />
          <path d="M16 14h2" />
          <path d="M7 5V3h10v2" />
        </>
      )}
      {tab === 'connections' && (
        <>
          <circle cx="9" cy="8" r="3" />
          <circle cx="18" cy="10" r="2.5" />
          <path d="M3 20v-1a6 6 0 0 1 12 0v1" />
          <path d="M16 16a4.5 4.5 0 0 1 5 4" />
        </>
      )}
      {tab === 'developer' && (
        <>
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <path d="M8 9 5.5 12 8 15M16 9l2.5 3-2.5 3M14 8l-4 8" />
        </>
      )}
    </svg>
  );
}

function RibbonCommandIcon({ label, size = 'compact' }: { label: string; size?: 'compact' | 'large' }) {
  const icon =
    /مشخصات|حساب کاربری|اطلاعات حساب|پروفایل/.test(label) ? 'user' :
    /رمز|امنیت|نقش‌ها|دسترسی|حریم/.test(label) ? 'shield' :
    /تنظیمات/.test(label) ? 'settings' :
    /اسکن/.test(label) ? 'scan' :
    /هوش شناختی|IQ|توانایی/.test(label) ? 'brain' :
    /هیجانی|EQ|عادت‌ها/.test(label) ? 'heart' :
    /شخصیت|علایق|ارزش‌های کاری/.test(label) ? 'target' :
    /مهارت|توانمندی/.test(label) ? 'award' :
    /گزارش|رویدادها/.test(label) ? 'file' :
    /مقایسه|روند پیشرفت/.test(label) ? 'chart' :
    /PDF/.test(label) ? 'download' :
    /نقشه راه/.test(label) ? 'route' :
    /روزانه|تاریخ|زمان|منطقه/.test(label) ? 'calendar' :
    /کیف پول|موجودی|اعتبار/.test(label) ? 'wallet' :
    /افزایش اعتبار|پرداخت|تراکنش/.test(label) ? 'credit' :
    /فرزندان|والدین|خانواده/.test(label) ? 'family' :
    /مشاور|ارتباط/.test(label) ? 'users' :
    /زبان/.test(label) ? 'globe' :
    /برند|لوگو|هویت/.test(label) ? 'palette' :
    /API|مصرف|سقف/.test(label) ? 'gauge' :
    /مسیریابی|مدل‌ها|Failover/.test(label) ? 'workflow' :
    /کلید/.test(label) ? 'key' :
    /تعمیر|نگهداری|پشتیبان/.test(label) ? 'server' :
    /قابلیت‌های فعال/.test(label) ? 'toggle' :
    /اعلان/.test(label) ? 'bell' :
    'grid';

  const iconClass = size === 'large' ? 'h-7 w-7' : 'h-[18px] w-[18px]';

  return (
    <svg
      viewBox="0 0 24 24"
      className={`${iconClass} shrink-0`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {icon === 'user' && <><circle cx="12" cy="8" r="3.5" /><path d="M5 20a7 7 0 0 1 14 0" /></>}
      {icon === 'shield' && <><path d="M12 3 20 6v5c0 5-3.5 8-8 10-4.5-2-8-5-8-10V6z" /><path d="m9 12 2 2 4-4" /></>}
      {icon === 'settings' && <><circle cx="12" cy="12" r="3" /><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.8 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.8-1l-1.7.7-1.4-2.4 1.4-1.1a7 7 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.7a8 8 0 0 1 1.8-1l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.8 1l1.7-.7 1.4 2.4-1.4 1.1a7 7 0 0 1 0 2Z" /></>}
      {icon === 'brain' && <><path d="M12 5a4 4 0 0 0-7 2.5A4 4 0 0 0 5 15a4 4 0 0 0 7 3z" /><path d="M12 5a4 4 0 0 1 7 2.5A4 4 0 0 1 19 15a4 4 0 0 1-7 3zM12 5v14M8 9h2M14 13h2" /></>}
      {icon === 'heart' && <><path d="M20.8 8.8c0 5-8.8 10-8.8 10s-8.8-5-8.8-10A4.8 4.8 0 0 1 12 6.2a4.8 4.8 0 0 1 8.8 2.6Z" /><path d="M8 12h2l1-2 2 4 1-2h2" /></>}
      {icon === 'target' && <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1" /></>}
      {icon === 'award' && <><circle cx="12" cy="9" r="6" /><path d="m8 14-1 7 5-2 5 2-1-7M9.5 9l1.7 1.7L15 7" /></>}
      {icon === 'file' && <><path d="M6 3h8l5 5v13H6z" /><path d="M14 3v6h5M9 13h7M9 17h7" /></>}
      {icon === 'scan' && <><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3" /><circle cx="12" cy="12" r="4" /><path d="M12 8v8M8 12h8" /></>}
            {icon === 'chart' && <><path d="M4 20V4M4 20h17" /><path d="m7 15 4-4 3 2 6-7" /></>}
      {icon === 'download' && <><path d="M12 3v12m-5-5 5 5 5-5" /><path d="M5 17v4h14v-4" /></>}
      {icon === 'route' && <><circle cx="6" cy="18" r="2" /><circle cx="18" cy="6" r="2" /><path d="M8 18h3a3 3 0 0 0 3-3V9a3 3 0 0 1 3-3" /></>}
      {icon === 'calendar' && <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M7 3v4M17 3v4M3 10h18M8 14h3M8 17h2" /></>}
      {icon === 'wallet' && <><rect x="3" y="5" width="18" height="15" rx="2" /><path d="M3 9h18M16 14h2M7 5V3h10v2" /></>}
      {icon === 'credit' && <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 10h18M7 15h4" /><path d="M17 13v4m-2-2h4" /></>}
      {icon === 'family' && <><circle cx="9" cy="8" r="3" /><circle cx="17" cy="9" r="2.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0M15 15a5 5 0 0 1 6.5 4" /></>}
      {icon === 'users' && <><circle cx="9" cy="8" r="3" /><circle cx="17" cy="8" r="3" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0M15 16a6.5 6.5 0 0 1 6.5 4" /></>}
      {icon === 'globe' && <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" /></>}
      {icon === 'palette' && <><path d="M12 3a9 9 0 1 0 0 18h1.5a2 2 0 0 0 1.4-3.4 1.8 1.8 0 0 1 1.3-3.1H18a3 3 0 0 0 3-3c0-4.7-4-8.5-9-8.5Z" /><circle cx="7.5" cy="11" r="1" /><circle cx="10" cy="7.5" r="1" /><circle cx="15" cy="8" r="1" /></>}
      {icon === 'gauge' && <><path d="M4 18a9 9 0 1 1 16 0" /><path d="m12 13 4-4M7 18h10" /><circle cx="12" cy="13" r="1" /></>}
      {icon === 'workflow' && <><rect x="3" y="4" width="7" height="6" rx="1" /><rect x="14" y="14" width="7" height="6" rx="1" /><path d="M10 7h3a2 2 0 0 1 2 2v5M12 14l3 3 3-3" /></>}
      {icon === 'key' && <><circle cx="8" cy="15" r="4" /><path d="m11 12 9-9M16 7l2 2M13 10l2 2" /></>}
      {icon === 'server' && <><rect x="3" y="4" width="18" height="7" rx="2" /><rect x="3" y="14" width="18" height="7" rx="2" /><path d="M7 7.5h.01M7 17.5h.01M11 7.5h6M11 17.5h6" /></>}
      {icon === 'toggle' && <><rect x="3" y="7" width="18" height="10" rx="5" /><circle cx="15" cy="12" r="3" /></>}
      {icon === 'bell' && <><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" /></>}
      {icon === 'grid' && <><rect x="3" y="3" width="8" height="8" rx="1.5" /><rect x="13" y="3" width="8" height="8" rx="1.5" /><rect x="3" y="13" width="8" height="8" rx="1.5" /><rect x="13" y="13" width="8" height="8" rx="1.5" /></>}
    </svg>
  );
}

interface RibbonMenuOption {
  label: string;
  disabled?: boolean;
}

interface RibbonCommand {
  label: string;
  description: string;
  href?: string;
  disabled?: boolean;
  icon?: 'user';
  options?: RibbonMenuOption[];
}

type RibbonColumn =
  | { kind: 'large'; command: RibbonCommand }
  | { kind: 'compact'; commands: [RibbonCommand, RibbonCommand, RibbonCommand] };

interface RibbonGroup {
  title: string;
  commands?: RibbonCommand[];
  columns?: RibbonColumn[];
}

const RIBBON_TABS: { id: RibbonTab; label: string; icon: string }[] = [
  { id: 'profile', label: 'پروفایل', icon: '◉' },
  { id: 'tests', label: 'آزمون‌ها', icon: '✳' },
  { id: 'reports', label: 'گزارش‌ها', icon: '▤' },
  { id: 'growth', label: 'برنامه رشد', icon: '↗' },
  { id: 'wallet', label: 'کیف پول', icon: '◈' },
  { id: 'connections', label: 'ارتباطات', icon: '◎' },
  { id: 'developer', label: 'توسعه‌دهنده', icon: '</>' },
];

const RIBBON_GROUPS: Record<RibbonTab, RibbonGroup[]> = {
  profile: [
    {
      title: 'اطلاعات شخصی',
      commands: [
        { label: 'مشخصات فردی', description: 'مشاهده و ویرایش پروفایل', href: '/profile', icon: 'user' },
        { label: 'اطلاعات حساب', description: 'مشاهده اطلاعات حساب', href: '/profile' },
      ],
    },
    {
      title: 'امنیت و حریم خصوصی',
      commands: [
        { label: 'تغییر رمز ورود', description: 'مدیریت روش ورود', disabled: true },
        { label: 'حریم خصوصی', description: 'مدیریت اطلاعات و دسترسی‌ها', disabled: true },
      ],
    },
    {
      title: 'تنظیمات',
      commands: [
        { label: 'تنظیمات حساب', description: 'ترجیحات حساب کاربری', disabled: true },
        { label: 'اعلان‌ها', description: 'مدیریت اعلان‌ها', disabled: true },
      ],
    },
  ],
  tests: [
    {
      title: 'ارزیابی',
      columns: [
        { kind: 'large', command: { label: 'اسکن', description: 'تحلیل نتایج آزمون‌های قبلی، نمودار روند و پیشنهادهای بعدی', href: '/assessment/scan' } },
        { kind: 'compact', commands: [
          { label: 'شروع آزمون علایق شغلی RIASEC', description: 'ارزیابی علایق شغلی و شش بُعد هالند', href: '/assessment' },
          { label: 'گزارش و نمودار اسکن', description: 'مشاهده گزارش جامع و روند نتایج', href: '/assessment/scan' },
          { label: 'سوابق ارزیابی', description: 'مرور آزمون‌های انجام‌شده و وضعیت آن‌ها', href: '/assessment/scan' },
        ] },
      ],
    },
    {
      title: 'هوش و توانایی شناختی',
      columns: [{ kind: 'compact', commands: [
        { label: 'هوش شناختی IQ', description: 'ارزیابی استدلال و توانایی شناختی', disabled: true },
        { label: 'حافظه و توجه', description: 'ارزیابی حافظه فعال و تمرکز', disabled: true },
        { label: 'سن ذهنی', description: 'برآورد آموزشی و غیرتشخیصی سن شناختی', disabled: true },
      ] }],
    },
    {
      title: 'هیجان و سلامت روان',
      columns: [{ kind: 'compact', commands: [
        { label: 'هوش هیجانی EQ', description: 'شناخت و مدیریت هیجان‌ها', disabled: true },
        { label: 'ارزیابی استرس', description: 'غربالگری فشار روانی ادراک‌شده', disabled: true },
        { label: 'اضطراب اجتماعی', description: 'غربالگری نشانه‌های اضطراب در موقعیت اجتماعی', disabled: true },
      ] }],
    },
    {
      title: 'غربالگری سلامت روان',
      columns: [{ kind: 'compact', commands: [
        { label: 'غربالگری افسردگی PHQ-9', description: 'غربالگری نشانه‌های افسردگی؛ ابزار تشخیصی نیست', disabled: true },
        { label: 'اضطراب عمومی GAD-7', description: 'غربالگری نشانه‌های اضطراب عمومی؛ ابزار تشخیصی نیست', disabled: true },
        { label: 'کیفیت خواب', description: 'ارزیابی الگوی خواب و کیفیت استراحت', disabled: true },
      ] }],
    },
    {
      title: 'ارتباطات و مهارت‌های اجتماعی',
      columns: [{ kind: 'compact', commands: [
        { label: 'قدرت ارتباط اجتماعی', description: 'ارزیابی مهارت‌های ارتباط بین‌فردی', disabled: true },
        { label: 'همدلی و درک دیگران', description: 'شناخت مهارت درک دیدگاه و احساس دیگران', disabled: true },
        { label: 'جرئت‌مندی', description: 'ارزیابی بیان محترمانه خواسته‌ها و مرزها', disabled: true },
      ] }],
    },
    {
      title: 'شخصیت و خودشناسی',
      columns: [{ kind: 'compact', commands: [
        { label: 'شخصیت پنج‌عاملی', description: 'ارزیابی پنج بُعد اصلی شخصیت', disabled: true },
        { label: 'نقاط قوت فردی', description: 'شناخت توانمندی‌ها و الگوهای برجسته', disabled: true },
        { label: 'انگیزه و ارزش‌های فردی', description: 'شناخت محرک‌ها و اولویت‌های شخصی', disabled: true },
      ] },
      { kind: 'compact', commands: [
        { label: 'تیپ‌شناسی MBTI', description: 'الگوی ترجیحات شخصیتی؛ نیازمند ارزیابی اعتبار و مجوز', disabled: true },
        { label: 'انیاگرام', description: 'چارچوب خودشناسی اکتشافی، نه ابزار تشخیصی', disabled: true },
        { label: 'سبک تصمیم‌گیری', description: 'شناخت ترجیحات فرد در تصمیم‌گیری', disabled: true },
      ] }],
    },
    {
      title: 'استعداد و مسیر شغلی',
      columns: [{ kind: 'compact', commands: [
        { label: 'آزمون علایق شغلی توکپا RIASEC', description: 'پروفایل علایق شغلی در شش بُعد هالند', href: '/assessment' },
        { label: 'ارزش‌های کاری', description: 'شناخت اولویت‌ها و ارزش‌های محیط کار', disabled: true },
        { label: 'جست‌وجوی مشاغل و مسیرها', description: 'اتصال نتایج علایق به اطلاعات مشاغل', disabled: true },
      ] }],
    },
    {
      title: 'ابزارهای رسمی O*NET',
      columns: [
        { kind: 'compact', commands: [
          { label: 'O*NET Mini-IP · ۳۰ سؤال', description: 'نسخه رسمی ۳۰ سؤالی؛ نیازمند بررسی مجوز و اتصال رسمی', disabled: true },
          { label: 'O*NET Short Form · ۶۰ سؤال', description: 'نسخه رسمی ۶۰ سؤالی؛ نیازمند بررسی مجوز و اتصال رسمی', disabled: true },
          { label: 'O*NET Ability Profiler', description: 'ابزار بازنشسته؛ فقط مستندات آرشیوی موجود است', disabled: true },
        ] },
        { kind: 'compact', commands: [
          { label: 'O*NET Work Importance Locator', description: 'ابزار بازنشسته؛ در ۲۰۲۴ بازنشسته شده است', disabled: true },
          { label: 'O*NET Work Importance Profiler', description: 'ابزار بازنشسته؛ نسخه فعال ارائه نمی‌شود', disabled: true },
          { label: 'O*NET Computerized Interest Profiler', description: 'نسخه قدیمی بازنشسته؛ جایگزین فعلی Mini-IP است', disabled: true },
        ] },
      ],
    },
    {
      title: 'رشد فردی و تاب‌آوری',
      columns: [{ kind: 'compact', commands: [
        { label: 'تاب‌آوری روان‌شناختی BRS / CD-RISC', description: 'سنجش ظرفیت بازیابی و سازگاری؛ نیازمند انتخاب نسخه و اعتبارسنجی', disabled: true },
        { label: 'عزت‌نفس و خودپنداره Rosenberg', description: 'بررسی برداشت فرد از ارزشمندی خود؛ نسخه و ترجمه باید تأیید شود', disabled: true },
        { label: 'سبک دلبستگی', description: 'شناخت الگوهای ارتباط نزدیک؛ ابزار و تفسیر نیازمند بررسی علمی', disabled: true },
      ] }],
    },
    {
      title: 'حافظه و یادگیری',
      columns: [{ kind: 'compact', commands: [
        { label: 'حافظه کوتاه‌مدت', description: 'ارزیابی نگهداری کوتاه‌مدت اطلاعات؛ هنوز ابزار معتبر متصل نیست', disabled: true },
        { label: 'حافظه کاری', description: 'ارزیابی نگهداری و پردازش هم‌زمان اطلاعات؛ نیازمند طراحی و هنجاریابی', disabled: true },
        { label: 'یادگیری و یادآوری', description: 'بررسی الگوی یادگیری و بازیابی اطلاعات؛ در انتظار اعتبارسنجی', disabled: true },
      ] }],
    },
    {
      title: 'توجه و عملکرد اجرایی',
      columns: [{ kind: 'compact', commands: [
        { label: 'توجه پایدار و انتخابی', description: 'ارزیابی تمرکز در تکالیف هدفمند؛ ابزار اجرایی هنوز آماده نیست', disabled: true },
        { label: 'غربالگری ADHD · ASRS', description: 'ابزار غربالگری بزرگسالان؛ نیازمند نسخه مجاز، تطبیق سنی و مسیر ارجاع', disabled: true },
        { label: 'عملکرد اجرایی و بازداری', description: 'بررسی برنامه‌ریزی، انعطاف شناختی و کنترل پاسخ؛ در انتظار اعتبارسنجی', disabled: true },
      ] }],
    },
    {
      title: 'اضطراب و ترس‌ها',
      columns: [{ kind: 'compact', commands: [
        { label: 'اضطراب فراگیر GAD-7', description: 'غربالگری نشانه‌ها؛ تشخیص پزشکی نیست و فعلاً غیرفعال است', disabled: true },
        { label: 'اضطراب اجتماعی SPIN', description: 'غربالگری اضطراب اجتماعی؛ نیازمند بررسی مجوز و نسخه فارسی معتبر', disabled: true },
        { label: 'حملات پانیک و فوبیا', description: 'غربالگری تخصصی؛ انتشار منوط به پروتکل ایمنی و ارجاع', disabled: true },
      ] }],
    },
    {
      title: 'خواب، انرژی و بازیابی',
      columns: [{ kind: 'compact', commands: [
        { label: 'کیفیت خواب PSQI', description: 'ارزیابی کیفیت خواب؛ نسخه، مجوز و تناسب سنی باید بررسی شود', disabled: true },
        { label: 'بی‌خوابی ISI', description: 'غربالگری شدت نشانه‌های بی‌خوابی؛ ابزار تشخیصی نیست', disabled: true },
        { label: 'خواب‌آلودگی و خستگی روزانه', description: 'بررسی خواب‌آلودگی و بازیابی؛ در انتظار انتخاب ابزار معتبر', disabled: true },
      ] }],
    },
    {
      title: 'استرس و فرسودگی',
      columns: [{ kind: 'compact', commands: [
        { label: 'استرس ادراک‌شده PSS-10', description: 'سنجش فشار روانی ادراک‌شده؛ نسخه و حقوق استفاده نیازمند بررسی', disabled: true },
        { label: 'فرسودگی شغلی MBI / OLBI', description: 'ارزیابی فرسودگی در بافت شغلی؛ ابزارها دارای شرایط مجوز متفاوت‌اند', disabled: true },
        { label: 'بازیابی و مدیریت فشار', description: 'بررسی راهبردهای بازیابی؛ ابزار اختصاصی تا اعتبارسنجی غیرفعال است', disabled: true },
      ] }],
    },
    {
      title: 'روابط و تعامل نزدیک',
      columns: [{ kind: 'compact', commands: [
        { label: 'الگوهای دلبستگی بزرگسال', description: 'ارزیابی الگوهای رابطه؛ نسخه و هنجار باید با گروه هدف تطبیق یابد', disabled: true },
        { label: 'اعتماد و مرزبندی', description: 'شناخت مرزهای بین‌فردی و اعتماد؛ ابزار اختصاصی نیازمند پایلوت است', disabled: true },
        { label: 'حل تعارض و تنهایی', description: 'بررسی تجربه تعارض و احساس تنهایی؛ در انتظار اعتبارسنجی', disabled: true },
      ] }],
    },
    {
      title: 'مهارت‌های حرفه‌ای',
      columns: [{ kind: 'compact', commands: [
        { label: 'رهبری و نفوذ', description: 'بازخورد توسعه‌ای درباره رهبری؛ نه معیار قطعی استخدام', disabled: true },
        { label: 'کار تیمی و همکاری', description: 'بررسی ترجیحات و رفتارهای همکاری؛ ابزار معتبر هنوز متصل نیست', disabled: true },
        { label: 'تصمیم‌گیری و حل مسئله', description: 'شناخت راهبردهای تصمیم‌گیری و حل مسئله؛ در انتظار طراحی', disabled: true },
      ] }],
    },
    {
      title: 'خلاقیت و تفکر',
      columns: [{ kind: 'compact', commands: [
        { label: 'تفکر واگرا و خلاقیت', description: 'ارزیابی تولید ایده؛ نیازمند تکلیف و معیار نمره‌گذاری معتبر', disabled: true },
        { label: 'تفکر انتقادی', description: 'بررسی تحلیل شواهد و استدلال؛ در انتظار طراحی ابزار', disabled: true },
        { label: 'نوآوری و حل مسئله خلاق', description: 'بازخورد توسعه‌ای؛ ابزار اختصاصی تا پایلوت غیرفعال است', disabled: true },
      ] }],
    },
    {
      title: 'انگیزه و بهره‌وری',
      columns: [{ kind: 'compact', commands: [
        { label: 'اهمال‌کاری و تعلل', description: 'بررسی الگوهای به‌تعویق‌اندازی؛ نسخه معتبر باید انتخاب شود', disabled: true },
        { label: 'هدف‌گذاری و پشتکار', description: 'شناخت الگوی پیگیری هدف؛ نیازمند اعتبارسنجی مستقل', disabled: true },
        { label: 'مدیریت زمان و خودنظم‌دهی', description: 'ارزیابی عادت‌های اجرایی؛ در انتظار ابزار و scoring', disabled: true },
      ] }],
    },
    {
      title: 'تفاوت‌های عصب‌شناختی',
      columns: [{ kind: 'compact', commands: [
        { label: 'ویژگی‌های طیف اوتیسم AQ-10 / AQ-50', description: 'غربالگری، نه تشخیص؛ نیازمند نسخه معتبر و مسیر ارجاع تخصصی', disabled: true },
        { label: 'پنهان‌سازی اجتماعی CAT-Q', description: 'ابزار تخصصی با محدودیت‌های تفسیر و مجوز؛ فعلاً غیرفعال', disabled: true },
        { label: 'پردازش حسی', description: 'شناخت الگوهای حساسیت حسی؛ ابزار و هنجار سنی باید تأیید شود', disabled: true },
      ] }],
    },
    {
      title: 'غربالگری‌های تخصصی',
      columns: [{ kind: 'compact', commands: [
        { label: 'وسواس فکری‌عملی OCI-R', description: 'غربالگری نشانه‌ها؛ تشخیص نیست و نیازمند بررسی مجوز و ارجاع', disabled: true },
        { label: 'تروما و استرس پس از سانحه PCL-5', description: 'غربالگری تخصصی؛ انتشار فقط با پروتکل ایمنی و متخصص مسئول', disabled: true },
        { label: 'الگوی خوردن EAT-26', description: 'غربالگری نشانه‌های اختلال خوردن؛ نیازمند مسیر مراقبت تخصصی', disabled: true },
      ] }],
    },
    {
      title: 'سبک زندگی و بهزیستی',
      columns: [{ kind: 'compact', commands: [
        { label: 'بهزیستی WHO-5', description: 'سنجش بهزیستی ذهنی؛ نسخه و هنجار locale باید تأیید شود', disabled: true },
        { label: 'سلامت و عادت‌های روزانه', description: 'مرور رفتارهای سبک زندگی؛ ابزار اختصاصی تا پایلوت غیرفعال است', disabled: true },
        { label: 'فعالیت بدنی و رضایت از زندگی', description: 'نمای توسعه‌ای غیرتشخیصی؛ نیازمند تعریف شاخص و منبع معتبر', disabled: true },
      ] }],
    },
    {
      title: 'ارزش‌ها و علایق شخصی',
      columns: [{ kind: 'compact', commands: [
        { label: 'ارزش‌های شخصی', description: 'شناخت اولویت‌های زندگی؛ ابزار اختصاصی نیازمند اعتبارسنجی است', disabled: true },
        { label: 'علایق و توانمندی‌های VIA', description: 'بررسی نقاط قوت؛ نسخه، مجوز و شیوه گزارش باید بررسی شود', disabled: true },
        { label: 'انگیزه‌ها و محرک‌های فردی', description: 'شناخت محرک‌های شخصی؛ در انتظار طراحی و پایلوت', disabled: true },
      ] }],
    },
  ],
  reports: [
    {
      title: 'گزارش‌های ارزیابی',
      commands: [
        { label: 'گزارش‌های من', description: 'فهرست گزارش‌های دریافت‌شده', disabled: true },
        { label: 'گزارش جامع', description: 'تحلیل یکپارچه نتایج', disabled: true },
      ],
    },
    {
      title: 'تحلیل و خروجی',
      commands: [
        { label: 'مقایسه نتایج', description: 'بررسی تغییرات ارزیابی‌ها', disabled: true },
        { label: 'دریافت PDF', description: 'خروجی قابل چاپ گزارش', disabled: true },
      ],
    },
  ],
  growth: [
    {
      title: 'نمای امروز',
      commands: [
        { label: 'خلاصه امروز', description: 'مرور کارها، عادت‌ها و رویدادهای امروز', disabled: true },
        { label: 'کارهای زمان‌دار', description: 'مشاهده اقدام‌های دارای زمان مشخص', disabled: true },
        { label: 'کارهای بدون زمان', description: 'مرور کارهایی که زمان مشخص ندارند', disabled: true },
      ],
    },
    {
      title: 'تقویم',
      commands: [
        { label: 'نمای روزانه', description: 'برنامه و رویدادهای روز', disabled: true },
        { label: 'نمای هفتگی', description: 'مرور برنامه هفتگی', disabled: true },
        { label: 'نمای ماهانه', description: 'مرور تقویم ماهانه', disabled: true },
        { label: 'رویدادها و مناسبت‌ها', description: 'مدیریت رویدادهای شخصی و مناسبت‌ها', disabled: true },
      ],
    },
    {
      title: 'کارها',
      commands: [
        { label: 'فهرست کارها', description: 'مدیریت کارهای شخصی', disabled: true },
        { label: 'ایجاد کار جدید', description: 'ثبت یک اقدام تازه', disabled: true },
        { label: 'دسته‌بندی و اولویت', description: 'سامان‌دهی کارها بر اساس دسته و اولویت', disabled: true },
        { label: 'کارهای عقب‌افتاده', description: 'مرور کارهای عبورکرده از موعد', disabled: true },
      ],
    },
    {
      title: 'عادت‌ها',
      commands: [
        { label: 'عادت‌های من', description: 'ساخت و مدیریت عادت‌های شخصی', disabled: true },
        { label: 'ثبت عملکرد روزانه', description: 'ثبت انجام، انجام ناقص یا استراحت', disabled: true },
        { label: 'برنامه تکرار عادت', description: 'تنظیم روزها و دفعات تکرار', disabled: true },
        { label: 'روند پایبندی', description: 'مشاهده روند اجرای عادت‌ها', disabled: true },
      ],
    },
    {
      title: 'اهداف و برنامه‌ها',
      commands: [
        { label: 'اهداف من', description: 'تعریف و پیگیری هدف‌های شخصی', disabled: true },
        { label: 'برنامه هفتگی و ماهانه', description: 'تبدیل هدف‌ها به برنامه‌های بازه‌ای', disabled: true },
        { label: 'نقشه راه ۹۰ روزه', description: 'مسیر پیشنهادی رشد فردی', disabled: true },
      ],
    },
    {
      title: 'آمار و گزارش',
      commands: [
        { label: 'گزارش روزانه', description: 'مرور اقدام‌ها و پیشرفت امروز', disabled: true },
        { label: 'گزارش هفتگی', description: 'بررسی روند هفته', disabled: true },
        { label: 'زمان و بار کاری', description: 'تحلیل زمان برنامه‌ریزی‌شده و ظرفیت', disabled: true },
      ],
    },
    {
      title: 'برنامه‌ریزی هوشمند',
      commands: [
        { label: 'پیشنهاد زمان‌بندی', description: 'پیشنهاد زمان مناسب برای کارها', disabled: true },
        { label: 'اولویت‌بندی هوشمند', description: 'پیشنهاد اولویت بر اساس هدف و موعد', disabled: true },
        { label: 'بازبرنامه‌ریزی پس از تأخیر', description: 'پیشنهاد اصلاح برنامه پس از تغییر شرایط', disabled: true },
      ],
    },
    {
      title: 'خانواده و تیم',
      commands: [
        { label: 'فضای خانواده', description: 'برنامه‌ریزی مشترک با اعضای خانواده', disabled: true },
        { label: 'فضای سازمان و تیم', description: 'مدیریت کارهای مشترک تیمی', disabled: true },
      ],
    },
    {
      title: 'اتصال‌ها و تنظیمات',
      commands: [
        { label: 'تقویم‌های بیرونی', description: 'اتصال کنترل‌شده به تقویم‌های دیگر', disabled: true },
        { label: 'یادآورها و اعلان‌ها', description: 'تنظیم زمان و شیوه یادآوری', disabled: true },
        { label: 'منطقه زمانی و تنظیمات', description: 'مدیریت تقویم، منطقه زمانی و ترجیحات', disabled: true },
      ],
    },
  ],
  wallet: [
    {
      title: 'اعتبار حساب',
      commands: [
        { label: 'موجودی کیف پول', description: 'مشاهده اعتبار حساب', disabled: true },
        { label: 'افزایش اعتبار', description: 'شارژ کیف پول', disabled: true },
      ],
    },
    {
      title: 'سوابق مالی',
      commands: [
        { label: 'تراکنش‌ها', description: 'تاریخچه و جزئیات تراکنش‌ها', disabled: true },
        { label: 'پرداخت‌ها', description: 'سوابق خرید خدمات', disabled: true },
      ],
    },
  ],
  connections: [
    {
      title: 'خانواده',
      commands: [
        { label: 'فرزندان من', description: 'مدیریت پروفایل فرزندان', href: '/children' },
        { label: 'دسترسی والدین', description: 'مدیریت دسترسی‌های خانوادگی', disabled: true },
      ],
    },
    {
      title: 'شبکه ارتباطی',
      commands: [
        { label: 'مشاوران', description: 'ارتباط با متخصصان', disabled: true },
        { label: 'ارتباطات من', description: 'مدیریت ارتباطات', disabled: true },
      ],
    },
  ],
  developer: [
    {
      title: 'تنظیمات عمومی سایت',
      columns: [
        { kind: 'large', command: { label: 'هویت و اطلاعات سایت', description: 'مدیریت اطلاعات پایه و هویت توکپا', disabled: true } },
        { kind: 'large', command: { label: 'زبان و منطقه', description: 'زبان پیش‌فرض و تنظیمات منطقه‌ای', disabled: true } },
        { kind: 'large', command: { label: 'برند و لوگو', description: 'تنظیمات هویت بصری سایت', disabled: true } },
        { kind: 'large', command: { label: 'تنظیمات تاریخ', description: 'قالب تاریخ و منطقه زمانی', disabled: true } },
      ],
    },
    {
      title: 'هوش مصنوعی و ارائه‌دهندگان',
      columns: [
        {
          kind: 'compact',
          commands: [
            { label: 'سقف مصرف API', description: 'کنترل بودجه و محدودیت مصرف', disabled: true },
            { label: 'مسیریابی مدل‌ها', description: 'تنظیم مسیریابی وظیفه‌محور', disabled: true },
            { label: 'Failover', description: 'مدیریت جایگزینی هنگام اختلال', disabled: true },
          ],
        },
      ],
    },
    {
      title: 'امنیت و دسترسی',
      columns: [
        {
          kind: 'compact',
          commands: [
            { label: 'نقش‌ها و دسترسی‌ها', description: 'مدیریت سطح دسترسی کاربران', disabled: true },
            { label: 'حریم خصوصی', description: 'سیاست نگهداری و حذف اطلاعات', disabled: true },
            { label: 'کلیدهای سرویس', description: 'مدیریت امن کلیدهای API در Backend', disabled: true },
          ],
        },
      ],
    },
    {
      title: 'عملیات و نگهداری',
      columns: [
        {
          kind: 'compact',
          commands: [
            { label: 'حالت تعمیر', description: 'مدیریت حالت نگهداری سایت', disabled: true },
            { label: 'قابلیت‌های فعال', description: 'مدیریت Feature Flags', disabled: true },
            { label: 'گزارش رویدادها', description: 'مشاهده رویدادها و خطاهای سیستم', disabled: true },
          ],
        },
        {
          kind: 'large',
          command: { label: 'پشتیبان‌گیری', description: 'وضعیت نسخه‌های پشتیبان', disabled: true },
        },
      ],
    },
  ],
};

const EN_TEXT: Record<string, string> = {
  'پروفایل': 'Profile',
  'آزمون‌ها': 'Assessments',
  'گزارش‌ها': 'Reports',
  'برنامه رشد': 'Growth Plan',
  'کیف پول': 'Wallet',
  'ارتباطات': 'Connections',
  'توسعه‌دهنده': 'Developer',
  'تنظیمات عمومی سایت': 'General Site Settings',
  'هوش مصنوعی و ارائه‌دهندگان': 'AI & Providers',
  'امنیت و دسترسی': 'Security & Access',
  'عملیات و نگهداری': 'Operations & Maintenance',
  'هویت و اطلاعات سایت': 'Site Identity & Information',
  'زبان و منطقه': 'Language & Region',
  'برند و لوگو': 'Brand & Logo',
  'تنظیمات تاریخ': 'Date Settings',
  'ارائه‌دهنده و مدل': 'Provider & Model',
  'سقف مصرف API': 'API Usage Limits',
  'مسیریابی مدل‌ها': 'Model Routing',
  'سیاست نشست و ورود': 'Session & Sign-in Policy',
  'نقش‌ها و دسترسی‌ها': 'Roles & Permissions',
  'کلیدهای سرویس': 'Service Keys',
  'سلامت سرویس‌ها': 'Service Health',
  'حالت تعمیر': 'Maintenance Mode',
  'قابلیت‌های فعال': 'Feature Flags',
  'گزارش رویدادها': 'Event Logs',
  'پشتیبان‌گیری': 'Backups',
  'مدیریت اطلاعات پایه و هویت توکپا': 'Manage Tookepa identity and basic information',
  'زبان پیش‌فرض و تنظیمات منطقه‌ای': 'Default language and regional settings',
  'تنظیمات هویت بصری سایت': 'Manage the visual identity of the site',
  'قالب تاریخ و منطقه زمانی': 'Date format and time zone',
  'مدیریت Provider و مدل فعال': 'Manage the active provider and model',
  'کنترل بودجه و محدودیت مصرف': 'Control API budget and usage limits',
  'تنظیم مسیریابی وظیفه‌محور': 'Configure task-based model routing',
  'مدیریت جایگزینی هنگام اختلال': 'Manage failover during provider outages',
  'مدیریت سیاست‌های احراز هویت': 'Manage authentication policies',
  'مدیریت سطح دسترسی کاربران': 'Manage user access levels',
  'سیاست نگهداری و حذف اطلاعات': 'Data retention and deletion policies',
  'مدیریت امن کلیدهای API در Backend': 'Secure API key management in the backend',
  'وضعیت سرویس‌ها و وابستگی‌ها': 'Service and dependency health',
  'مدیریت حالت نگهداری سایت': 'Manage site maintenance mode',
  'مدیریت Feature Flags': 'Manage feature flags',
  'مشاهده رویدادها و خطاهای سیستم': 'View system events and errors',
  'وضعیت نسخه‌های پشتیبان': 'Backup status',
  'اطلاعات شخصی': 'Personal Information',
  'امنیت و حریم خصوصی': 'Security & Privacy',
  'تنظیمات': 'Settings',
  'ارزیابی‌های شناختی': 'Cognitive Assessments',
  'شناخت شخصیت و علاقه': 'Personality & Interests',
  'توانمندی‌ها': 'Skills & Abilities',
  'گزارش‌های ارزیابی': 'Assessment Reports',
  'تحلیل و خروجی': 'Analysis & Export',
  'برنامه‌ریزی': 'Planning',
  'پیگیری پیشرفت': 'Progress Tracking',
  'اعتبار حساب': 'Account Balance',
  'سوابق مالی': 'Transaction History',
  'خانواده': 'Family',
  'شبکه ارتباطی': 'My Network',
  'مشخصات فردی': 'Personal Details',
  'اطلاعات حساب': 'Account Information',
  'تغییر رمز ورود': 'Change Sign-in Method',
  'حریم خصوصی': 'Privacy',
  'تنظیمات حساب': 'Account Settings',
  'اعلان‌ها': 'Notifications',
  'هوش شناختی IQ': 'Cognitive Ability (IQ)',
  'هوش هیجانی EQ': 'Emotional Intelligence (EQ)',
  'شخصیت‌شناسی': 'Personality Profile',
  'علایق شغلی RIASEC': 'Career Interests (RIASEC)',
  'توانایی‌ها و مهارت‌ها': 'Skills & Abilities',
  'ارزش‌های کاری': 'Work Values',
  'گزارش‌های من': 'My Reports',
  'گزارش جامع': 'Comprehensive Report',
  'مقایسه نتایج': 'Compare Results',
  'دریافت PDF': 'Export PDF',
  'نقشه راه ۹۰ روزه': '90-Day Roadmap',
  'برنامه روزانه': 'Daily Plan',
  'عادت‌ها': 'Habits',
  'روند پیشرفت': 'Progress Overview',
  'موجودی کیف پول': 'Wallet Balance',
  'افزایش اعتبار': 'Add Funds',
  'تراکنش‌ها': 'Transactions',
  'پرداخت‌ها': 'Payments',
  'فرزندان من': 'My Children',
  'دسترسی والدین': 'Parent Access',
  'مشاوران': 'Specialists',
  'ارتباطات من': 'My Connections',
  'گفتگوها': 'Chats',
  'صندوق گفتگوها': 'Message inbox',
  'گفتگوی جدید': 'New conversation',
  'گفتگو با کارشناسان توکپا': 'Chat with Tookepa experts',
  'شروع گفتگو با یک کارشناس': 'Start a conversation with an expert',
  'فضای کاری هوشمند رشد و ارتباط': 'Intelligent Growth & Connection Workspace',
  'حساب کاربری': 'My Account',
  'بخش‌های اصلی داشبورد': 'Main Workspace Sections',
  'پروفایل کاربری': 'My Profile',
  'داشبورد': 'Dashboard',
  'مشاهده و ویرایش پروفایل': 'View and edit your profile',
  'مشاهده اطلاعات حساب': 'View account information',
  'مدیریت روش ورود': 'Manage your sign-in method',
  'مدیریت اطلاعات و دسترسی‌ها': 'Manage information and access',
  'ترجیحات حساب کاربری': 'Account preferences',
  'مدیریت اعلان‌ها': 'Manage notifications',
  'ارزیابی توانایی‌های شناختی': 'Assess cognitive abilities',
  'شناخت و مدیریت هیجان‌ها': 'Understand and manage emotions',
  'شناخت ویژگی‌های شخصیتی': 'Explore personality traits',
  'شناخت علایق و محیط کاری مناسب': 'Explore career interests and work environments',
  'ارزیابی توانمندی‌های فردی': 'Assess personal capabilities',
  'شناخت اولویت‌های شغلی': 'Identify work priorities',
  'فهرست گزارش‌های دریافت‌شده': 'Browse your available reports',
  'تحلیل یکپارچه نتایج': 'Explore your integrated results',
  'بررسی تغییرات ارزیابی‌ها': 'Compare assessment results',
  'خروجی قابل چاپ گزارش': 'Export a printable report',
  'مسیر پیشنهادی رشد فردی': 'Your suggested personal growth path',
  'برنامه اقدام روزانه': 'Plan your daily actions',
  'ساخت و پیگیری عادت‌ها': 'Build and track habits',
  'بررسی میزان تحقق اهداف': 'Review progress toward your goals',
  'مشاهده اعتبار حساب': 'View your account balance',
  'شارژ کیف پول': 'Add funds to your wallet',
  'تاریخچه و جزئیات تراکنش‌ها': 'Review transaction history',
  'سوابق خرید خدمات': 'View service payments',
  'مدیریت پروفایل فرزندان': 'Manage child profiles',
  'مدیریت دسترسی‌های خانوادگی': 'Manage family access',
  'ارتباط با متخصصان': 'Connect with specialists',
  'مدیریت ارتباطات': 'Manage your connections',
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { locale, direction, t } = useLocale();
  const [activeTab, setActiveTab] = useState<RibbonTab>('profile');
  const [hoveredTab, setHoveredTab] = useState<RibbonTab | null>(null);
  const [isSubmenuPinned, setIsSubmenuPinned] = useState(false);
  const [openRibbonMenu, setOpenRibbonMenu] = useState<string | null>(null);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isLogoutConfirmOpen, setIsLogoutConfirmOpen] = useState(false);
  const [authStatus, setAuthStatus] = useState<'checking' | 'authorized' | 'error'>('checking');
  const shellRef = useRef<HTMLDivElement | null>(null);
  const headerRef = useRef<HTMLElement | null>(null);
  const submenuRef = useRef<HTMLDivElement | null>(null);


  useEffect(() => {
    if (authStatus !== 'authorized') return;

    const shell = shellRef.current;
    const header = headerRef.current;
    const submenu = submenuRef.current;

    if (!shell || !header || !submenu) return;

    const topBar = header.querySelector<HTMLElement>(':scope > div');
    const tabBar = header.querySelector<HTMLElement>('.tk-ribbon-workspace > nav');

    if (!topBar || !tabBar) return;

    const updateRibbonOffsets = () => {
      const topBarHeight = Math.ceil(topBar.getBoundingClientRect().height);
      const tabBarHeight = Math.ceil(tabBar.getBoundingClientRect().height);
      const headerHeight = topBarHeight + tabBarHeight;
      const submenuHeight = Math.ceil(submenu.getBoundingClientRect().height);

      shell.style.setProperty('--tk-dashboard-header-height', `${headerHeight}px`);
      shell.style.setProperty('--tk-dashboard-submenu-height', `${submenuHeight}px`);
    };

    updateRibbonOffsets();

    const observer = new ResizeObserver(updateRibbonOffsets);
    observer.observe(topBar);
    observer.observe(tabBar);
    observer.observe(submenu);
    window.addEventListener('resize', updateRibbonOffsets);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateRibbonOffsets);
    };
  }, [authStatus]);

  useEffect(() => {
    let active = true;

    async function verifySession() {
      if (!isAuthenticated()) {
        logout();
        router.replace('/login');
        return;
      }

      try {
        const session = await apiFetch<{ user: { id: string; phone: string; role: string } }>('/auth/me');

        if (active) {
          setAuthStatus('authorized');
        }
      } catch (error) {
        if (!active) return;

        if (error instanceof ApiError && error.status === 401) {
          logout();
          router.replace('/login');
          return;
        }

        setAuthStatus('error');
      }
    }

    void verifySession();

    return () => {
      active = false;
    };
  }, [router]);

  useEffect(() => {
    if (
      pathname.startsWith('/dashboard') ||
      pathname.startsWith('/profile') ||
      pathname.startsWith('/report')
    ) {
      sessionStorage.setItem('tookepa_last_dashboard_path', pathname);
    }

    if (pathname === '/profile' || pathname.startsWith('/profile/')) {
      setActiveTab('profile');
    } else if (pathname.startsWith('/report')) {
      setActiveTab('reports');
    }
  }, [pathname]);

  const DEVELOPER_TEXT: Record<string, Record<string, string>> = {
    fa: {
      'توسعه‌دهنده': 'توسعه‌دهنده',
      'تنظیمات عمومی سایت': 'تنظیمات عمومی سایت',
      'هوش مصنوعی و ارائه‌دهندگان': 'هوش مصنوعی و ارائه‌دهندگان',
      'امنیت و دسترسی': 'امنیت و دسترسی',
      'عملیات و نگهداری': 'عملیات و نگهداری',
    },
    en: {
      'توسعه‌دهنده': 'Developer',
      'تنظیمات عمومی سایت': 'General Site Settings',
      'هوش مصنوعی و ارائه‌دهندگان': 'AI & Providers',
      'امنیت و دسترسی': 'Security & Access',
      'عملیات و نگهداری': 'Operations & Maintenance',
    },
      
    ar: {
      'توسعه‌دهنده': 'المطور',
      'تنظیمات عمومی سایت': 'إعدادات الموقع العامة',
      'هوش مصنوعی و ارائه‌دهندگان': 'الذكاء الاصطناعي ومزودو الخدمة',
      'امنیت و دسترسی': 'الأمان والصلاحيات',
      'عملیات و نگهداری': 'التشغيل والصيانة',
    },
      
    zh: {
      'توسعه‌دهنده': '开发者',
      'تنظیمات عمومی سایت': '网站常规设置',
      'هوش مصنوعی و ارائه‌دهندگان': '人工智能与服务提供商',
      'امنیت و دسترسی': '安全与权限',
      'عملیات و نگهداری': '运维管理',
    },
  };

  const ASSESSMENT_TEXT: Record<string, Record<string, string>> = {
    en: {
      'ارزیابی': 'Assessment', 'اسکن': 'Comprehensive Scan',
      'تحلیل نتایج آزمون‌های قبلی، نمودار روند و پیشنهادهای بعدی': 'Analyze previous test results, trends, and next-step recommendations',
      'شروع آزمون علایق شغلی RIASEC': 'Start RIASEC Career Interest Test', 'گزارش و نمودار اسکن': 'Scan Report & Charts', 'سوابق ارزیابی': 'Assessment History',
      'شناخت و مدیریت هیجان‌ها': 'Understand and manage emotions',
      'اتصال نتایج علایق به اطلاعات مشاغل': 'Link interest results to occupational information',
      'هوش و توانایی شناختی': 'Intelligence & Cognition', 'هوش شناختی IQ': 'Cognitive Ability (IQ)', 'حافظه و توجه': 'Memory & Attention', 'سن ذهنی': 'Mental Age',
      'هیجان و سلامت روان': 'Emotional Wellbeing', 'هوش هیجانی EQ': 'Emotional Intelligence (EQ)', 'ارزیابی استرس': 'Stress Assessment', 'اضطراب اجتماعی': 'Social Anxiety',
      'غربالگری سلامت روان': 'Mental Health Screening',
      'غربالگری افسردگی PHQ-9': 'Depression Screening (PHQ-9)',
      'اضطراب عمومی GAD-7': 'General Anxiety Screening (GAD-7)',
      'کیفیت خواب': 'Sleep Quality',
      'ارتباطات و مهارت‌های اجتماعی': 'Communication & Social Skills', 'قدرت ارتباط اجتماعی': 'Social Communication', 'همدلی و درک دیگران': 'Empathy', 'جرئت‌مندی': 'Assertiveness',
      'تیپ‌شناسی MBTI': 'MBTI Preferences',
      'انیاگرام': 'Enneagram',
      'سبک تصمیم‌گیری': 'Decision-Making Style',
      'شخصیت و خودشناسی': 'Personality & Self-Discovery', 'شخصیت پنج‌عاملی': 'Big Five Personality', 'نقاط قوت فردی': 'Personal Strengths', 'انگیزه و ارزش‌های فردی': 'Motivation & Personal Values',
      'استعداد و مسیر شغلی': 'Career Interests & Exploration',
      'ابزارهای رسمی O*NET': 'Official O*NET Tools',
      'آزمون علایق شغلی توکپا RIASEC': 'Tookepa RIASEC Career Interest Test',
      'ارزش‌های کاری': 'Work Values',
      'جست‌وجوی مشاغل و مسیرها': 'Explore Occupations & Career Paths',
      'O*NET Mini-IP · ۳۰ سؤال': 'O*NET Mini-IP · 30 items',
      'O*NET Short Form · ۶۰ سؤال': 'O*NET Short Form · 60 items',
      'O*NET Ability Profiler': 'O*NET Ability Profiler (retired)',
      'O*NET Work Importance Locator': 'O*NET Work Importance Locator (retired)',
      'O*NET Work Importance Profiler': 'O*NET Work Importance Profiler (retired)',
      'O*NET Computerized Interest Profiler': 'O*NET Computerized Interest Profiler (retired)',
      'رشد فردی و تاب‌آوری': 'Personal Growth & Resilience', 'تاب‌آوری روان‌شناختی': 'Psychological Resilience', 'عزت‌نفس و خودپنداره': 'Self-Esteem & Self-Concept', 'سبک دلبستگی': 'Attachment Style',
      'غربالگری نشانه‌های افسردگی؛ ابزار تشخیصی نیست': 'Screen depressive symptoms; not a diagnostic tool',
      'غربالگری نشانه‌های اضطراب عمومی؛ ابزار تشخیصی نیست': 'Screen general anxiety symptoms; not a diagnostic tool',
      'ارزیابی الگوی خواب و کیفیت استراحت': 'Assess sleep patterns and rest quality',
      'نسخه رسمی ۳۰ سؤالی؛ نیازمند بررسی مجوز و اتصال رسمی': 'Official 30-item form; licensing and official integration review required',
      'نسخه رسمی ۶۰ سؤالی؛ نیازمند بررسی مجوز و اتصال رسمی': 'Official 60-item form; licensing and official integration review required',
      'ابزار بازنشسته؛ فقط مستندات آرشیوی موجود است': 'Retired instrument; archived materials only',
      'ابزار بازنشسته؛ در ۲۰۲۴ بازنشسته شده است': 'Retired instrument; withdrawn in 2024',
      'ابزار بازنشسته؛ نسخه فعال ارائه نمی‌شود': 'Retired instrument; no active version is provided',
      'نسخه قدیمی بازنشسته؛ جایگزین فعلی Mini-IP است': 'Legacy retired form; Mini-IP is the current replacement',
      'الگوی ترجیحات شخصیتی؛ نیازمند ارزیابی اعتبار و مجوز': 'Personality preference framework; validity and licensing review required',
      'چارچوب خودشناسی اکتشافی، نه ابزار تشخیصی': 'Exploratory self-reflection framework, not a diagnostic tool',
      'شناخت ترجیحات فرد در تصمیم‌گیری': 'Explore decision-making preferences',
      'ارزیابی استدلال و توانایی شناختی': 'Assess reasoning and cognitive ability', 'ارزیابی حافظه فعال و تمرکز': 'Assess working memory and attention', 'برآورد آموزشی و غیرتشخیصی سن شناختی': 'A non-diagnostic educational estimate of cognitive age',
      'غربالگری فشار روانی ادراک‌شده': 'Screen perceived psychological stress', 'غربالگری نشانه‌های اضطراب در موقعیت اجتماعی': 'Screen social anxiety symptoms', 'ارزیابی مهارت‌های ارتباط بین‌فردی': 'Assess interpersonal communication skills',
      'شناخت مهارت درک دیدگاه و احساس دیگران': 'Explore perspective-taking and empathy', 'ارزیابی بیان محترمانه خواسته‌ها و مرزها': 'Assess respectful expression of needs and boundaries',
      'ارزیابی پنج بُعد اصلی شخصیت': 'Assess the five major personality dimensions', 'شناخت توانمندی‌ها و الگوهای برجسته': 'Explore strengths and characteristic patterns', 'شناخت محرک‌ها و اولویت‌های شخصی': 'Explore motivations and personal priorities',
      'پروفایل علایق شغلی در شش بُعد هالند': 'Six-dimension Holland career-interest profile', 'شناخت اولویت‌ها و ارزش‌های محیط کار': 'Explore workplace priorities and values', 'بررسی توانایی‌ها و مهارت‌های مرتبط با مشاغل': 'Explore abilities and skills related to occupations',
      'شناخت شیوه مواجهه با دشواری‌ها': 'Explore responses to adversity', 'بررسی برداشت فرد از خود': 'Explore self-perception', 'شناخت الگوهای ارتباط نزدیک': 'Explore patterns in close relationships',
      'ارزیابی علایق شغلی و شش بُعد هالند': 'Assess career interests across the six Holland dimensions', 'مشاهده گزارش جامع و روند نتایج': 'View the combined report and score trends', 'مرور آزمون‌های انجام‌شده و وضعیت آن‌ها': 'Review completed assessments and their status',
    },
      "حافظه و یادگیری": "Memory & Learning",
      "توجه و عملکرد اجرایی": "Attention & Executive Function",
      "اضطراب و ترس‌ها": "Anxiety & Fears",
      "خواب، انرژی و بازیابی": "Sleep, Energy & Recovery",
      "استرس و فرسودگی": "Stress & Burnout",
      "روابط و تعامل نزدیک": "Relationships & Close Interaction",
      "مهارت‌های حرفه‌ای": "Professional Skills",
      "خلاقیت و تفکر": "Creativity & Thinking",
      "انگیزه و بهره‌وری": "Motivation & Productivity",
      "تفاوت‌های عصب‌شناختی": "Neurodiversity",
      "غربالگری‌های تخصصی": "Specialized Screening",
      "سبک زندگی و بهزیستی": "Lifestyle & Wellbeing",
      "ارزش‌ها و علایق شخصی": "Personal Values & Interests",
      "حافظه کوتاه‌مدت": "Short-Term Memory",
      "حافظه کاری": "Working Memory",
      "یادگیری و یادآوری": "Learning & Recall",
      "توجه پایدار و انتخابی": "Sustained & Selective Attention",
      "غربالگری ADHD · ASRS": "ADHD Screening · ASRS",
      "عملکرد اجرایی و بازداری": "Executive Function & Inhibition",
      "اضطراب فراگیر GAD-7": "General Anxiety · GAD-7",
      "اضطراب اجتماعی SPIN": "Social Anxiety · SPIN",
      "حملات پانیک و فوبیا": "Panic & Phobias",
      "کیفیت خواب PSQI": "Sleep Quality · PSQI",
      "بی‌خوابی ISI": "Insomnia · ISI",
      "خواب‌آلودگی و خستگی روزانه": "Daytime Sleepiness & Fatigue",
      "استرس ادراک‌شده PSS-10": "Perceived Stress · PSS-10",
      "فرسودگی شغلی MBI / OLBI": "Occupational Burnout · MBI / OLBI",
      "بازیابی و مدیریت فشار": "Recovery & Stress Management",
      "الگوهای دلبستگی بزرگسال": "Adult Attachment Patterns",
      "اعتماد و مرزبندی": "Trust & Boundaries",
      "حل تعارض و تنهایی": "Conflict Resolution & Loneliness",
      "رهبری و نفوذ": "Leadership & Influence",
      "کار تیمی و همکاری": "Teamwork & Collaboration",
      "تصمیم‌گیری و حل مسئله": "Decision-Making & Problem-Solving",
      "تفکر واگرا و خلاقیت": "Divergent Thinking & Creativity",
      "تفکر انتقادی": "Critical Thinking",
      "نوآوری و حل مسئله خلاق": "Innovation & Creative Problem-Solving",
      "اهمال‌کاری و تعلل": "Procrastination",
      "هدف‌گذاری و پشتکار": "Goal Setting & Persistence",
      "مدیریت زمان و خودنظم‌دهی": "Time Management & Self-Regulation",
      "ویژگی‌های طیف اوتیسم AQ-10 / AQ-50": "Autism Traits · AQ-10 / AQ-50",
      "پنهان‌سازی اجتماعی CAT-Q": "Social Camouflaging · CAT-Q",
      "پردازش حسی": "Sensory Processing",
      "وسواس فکری‌عملی OCI-R": "OCD Screening · OCI-R",
      "تروما و استرس پس از سانحه PCL-5": "Trauma & PTSD · PCL-5",
      "الگوی خوردن EAT-26": "Eating Attitudes · EAT-26",
      "بهزیستی WHO-5": "Wellbeing · WHO-5",
      "سلامت و عادت‌های روزانه": "Health & Daily Habits",
      "فعالیت بدنی و رضایت از زندگی": "Physical Activity & Life Satisfaction",
      "ارزش‌های شخصی": "Personal Values",
      "علایق و توانمندی‌های VIA": "VIA Strengths & Interests",
      "انگیزه‌ها و محرک‌های فردی": "Personal Motivators",
      "حافظه و یادگیری": "الذاكرة والتعلم",
      "توجه و عملکرد اجرایی": "الانتباه والوظائف التنفيذية",
      "اضطراب و ترس‌ها": "القلق والمخاوف",
      "خواب، انرژی و بازیابی": "النوم والطاقة والتعافي",
      "استرس و فرسودگی": "التوتر والإنهاك",
      "روابط و تعامل نزدیک": "العلاقات والتفاعل الوثيق",
      "مهارت‌های حرفه‌ای": "المهارات المهنية",
      "خلاقیت و تفکر": "الإبداع والتفكير",
      "انگیزه و بهره‌وری": "الدافعية والإنتاجية",
      "تفاوت‌های عصب‌شناختی": "التنوع العصبي",
      "غربالگری‌های تخصصی": "الفحوصات المتخصصة",
      "سبک زندگی و بهزیستی": "نمط الحياة والرفاه",
      "ارزش‌ها و علایق شخصی": "القيم والاهتمامات الشخصية",
      "حافظه کوتاه‌مدت": "الذاكرة قصيرة المدى",
      "حافظه کاری": "الذاكرة العاملة",
      "یادگیری و یادآوری": "التعلم والاستدعاء",
      "توجه پایدار و انتخابی": "الانتباه المستمر والانتقائي",
      "غربالگری ADHD · ASRS": "فحص ADHD · ASRS",
      "عملکرد اجرایی و بازداری": "الوظائف التنفيذية والكف",
      "اضطراب فراگیر GAD-7": "القلق العام GAD-7",
      "اضطراب اجتماعی SPIN": "القلق الاجتماعي SPIN",
      "حملات پانیک و فوبیا": "نوبات الهلع والرهاب",
      "کیفیت خواب PSQI": "جودة النوم PSQI",
      "بی‌خوابی ISI": "الأرق ISI",
      "خواب‌آلودگی و خستگی روزانه": "النعاس والإرهاق النهاري",
      "استرس ادراک‌شده PSS-10": "التوتر المدرك PSS-10",
      "فرسودگی شغلی MBI / OLBI": "الإنهاك المهني MBI / OLBI",
      "بازیابی و مدیریت فشار": "التعافي وإدارة الضغط",
      "الگوهای دلبستگی بزرگسال": "أنماط التعلق لدى البالغين",
      "اعتماد و مرزبندی": "الثقة ووضع الحدود",
      "حل تعارض و تنهایی": "حل النزاعات والوحدة",
      "رهبری و نفوذ": "القيادة والتأثير",
      "کار تیمی و همکاری": "العمل الجماعي والتعاون",
      "تصمیم‌گیری و حل مسئله": "اتخاذ القرار وحل المشكلات",
      "تفکر واگرا و خلاقیت": "التفكير التباعدي والإبداع",
      "تفکر انتقادی": "التفكير النقدي",
      "نوآوری و حل مسئله خلاق": "الابتكار وحل المشكلات الإبداعي",
      "اهمال‌کاری و تعلل": "التسويف",
      "هدف‌گذاری و پشتکار": "تحديد الأهداف والمثابرة",
      "مدیریت زمان و خودنظم‌دهی": "إدارة الوقت والتنظيم الذاتي",
      "ویژگی‌های طیف اوتیسم AQ-10 / AQ-50": "سمات طيف التوحد AQ-10 / AQ-50",
      "پنهان‌سازی اجتماعی CAT-Q": "التمويه الاجتماعي CAT-Q",
      "پردازش حسی": "المعالجة الحسية",
      "وسواس فکری‌عملی OCI-R": "فحص الوسواس القهري OCI-R",
      "تروما و استرس پس از سانحه PCL-5": "الصدمة واضطراب ما بعد الصدمة PCL-5",
      "الگوی خوردن EAT-26": "أنماط الأكل EAT-26",
      "بهزیستی WHO-5": "الرفاه WHO-5",
      "سلامت و عادت‌های روزانه": "الصحة والعادات اليومية",
      "فعالیت بدنی و رضایت از زندگی": "النشاط البدني والرضا عن الحياة",
      "ارزش‌های شخصی": "القيم الشخصية",
      "علایق و توانمندی‌های VIA": "نقاط القوة والاهتمامات VIA",
      "انگیزه‌ها و محرک‌های فردی": "الدوافع الشخصية",
      "ارزیابی نگهداری کوتاه‌مدت اطلاعات؛ هنوز ابزار معتبر متصل نیست": "Assesses short-term information retention; no validated instrument is connected yet",
      "ارزیابی نگهداری و پردازش هم‌زمان اطلاعات؛ نیازمند طراحی و هنجاریابی": "Assesses simultaneous information storage and processing; design and norms are pending",
      "بررسی الگوی یادگیری و بازیابی اطلاعات؛ در انتظار اعتبارسنجی": "Explores learning and information recall; validation is pending",
      "ارزیابی تمرکز در تکالیف هدفمند؛ ابزار اجرایی هنوز آماده نیست": "Assesses focus on goal-directed tasks; implementation is not ready",
      "ابزار غربالگری بزرگسالان؛ نیازمند نسخه مجاز، تطبیق سنی و مسیر ارجاع": "Adult screening tool; licensed form, age adaptation and referral pathway required",
      "بررسی برنامه‌ریزی، انعطاف شناختی و کنترل پاسخ؛ در انتظار اعتبارسنجی": "Explores planning, cognitive flexibility and response inhibition; validation pending",
      "غربالگری نشانه‌ها؛ تشخیص پزشکی نیست و فعلاً غیرفعال است": "Symptom screening only, not a diagnosis; currently unavailable",
      "غربالگری اضطراب اجتماعی؛ نیازمند بررسی مجوز و نسخه فارسی معتبر": "Social anxiety screening; licensing and validated Persian form review required",
      "غربالگری تخصصی؛ انتشار منوط به پروتکل ایمنی و ارجاع": "Specialized screening; release requires safety and referral protocols",
      "ارزیابی کیفیت خواب؛ نسخه، مجوز و تناسب سنی باید بررسی شود": "Sleep-quality assessment; form, license and age suitability require review",
      "غربالگری شدت نشانه‌های بی‌خوابی؛ ابزار تشخیصی نیست": "Screens insomnia symptom severity; not a diagnostic tool",
      "بررسی خواب‌آلودگی و بازیابی؛ در انتظار انتخاب ابزار معتبر": "Explores daytime sleepiness and recovery; validated instrument selection pending",
      "سنجش فشار روانی ادراک‌شده؛ نسخه و حقوق استفاده نیازمند بررسی": "Measures perceived stress; form and usage rights require review",
      "ارزیابی فرسودگی در بافت شغلی؛ ابزارها دارای شرایط مجوز متفاوت‌اند": "Assesses occupational burnout; instruments have different licensing terms",
      "بررسی راهبردهای بازیابی؛ ابزار اختصاصی تا اعتبارسنجی غیرفعال است": "Explores recovery strategies; custom instrument remains disabled until validated",
      "ارزیابی الگوهای رابطه؛ نسخه و هنجار باید با گروه هدف تطبیق یابد": "Assesses relationship patterns; form and norms must fit the target population",
      "شناخت مرزهای بین‌فردی و اعتماد؛ ابزار اختصاصی نیازمند پایلوت است": "Explores interpersonal boundaries and trust; custom instrument requires a pilot",
      "بررسی تجربه تعارض و احساس تنهایی؛ در انتظار اعتبارسنجی": "Explores conflict experiences and loneliness; validation pending",
      "بازخورد توسعه‌ای درباره رهبری؛ نه معیار قطعی استخدام": "Developmental feedback on leadership; not a hiring criterion",
      "بررسی ترجیحات و رفتارهای همکاری؛ ابزار معتبر هنوز متصل نیست": "Explores collaboration preferences and behaviors; no validated tool is connected",
      "شناخت راهبردهای تصمیم‌گیری و حل مسئله؛ در انتظار طراحی": "Explores decision and problem-solving strategies; design pending",
      "ارزیابی تولید ایده؛ نیازمند تکلیف و معیار نمره‌گذاری معتبر": "Assesses idea generation; validated tasks and scoring criteria required",
      "بررسی تحلیل شواهد و استدلال؛ در انتظار طراحی ابزار": "Explores evidence analysis and reasoning; instrument design pending",
      "بازخورد توسعه‌ای؛ ابزار اختصاصی تا پایلوت غیرفعال است": "Developmental feedback; custom instrument remains disabled until piloted",
      "بررسی الگوهای به‌تعویق‌اندازی؛ نسخه معتبر باید انتخاب شود": "Explores procrastination patterns; a validated form must be selected",
      "شناخت الگوی پیگیری هدف؛ نیازمند اعتبارسنجی مستقل": "Explores goal pursuit; independent validation required",
      "ارزیابی عادت‌های اجرایی؛ در انتظار ابزار و scoring": "Assesses execution habits; instrument and scoring are pending",
      "غربالگری، نه تشخیص؛ نیازمند نسخه معتبر و مسیر ارجاع تخصصی": "Screening, not diagnosis; validated form and specialist referral required",
      "ابزار تخصصی با محدودیت‌های تفسیر و مجوز؛ فعلاً غیرفعال": "Specialized tool with interpretation and licensing limits; currently unavailable",
      "شناخت الگوهای حساسیت حسی؛ ابزار و هنجار سنی باید تأیید شود": "Explores sensory patterns; instrument and age norms require approval",
      "غربالگری نشانه‌ها؛ تشخیص نیست و نیازمند بررسی مجوز و ارجاع": "Symptom screening, not diagnosis; licensing and referral review required",
      "غربالگری تخصصی؛ انتشار فقط با پروتکل ایمنی و متخصص مسئول": "Specialized screening; release requires a safety protocol and responsible clinician",
      "غربالگری نشانه‌های اختلال خوردن؛ نیازمند مسیر مراقبت تخصصی": "Screens eating-disorder symptoms; specialist care pathway required",
      "سنجش بهزیستی ذهنی؛ نسخه و هنجار locale باید تأیید شود": "Measures subjective wellbeing; form and locale norms require approval",
      "مرور رفتارهای سبک زندگی؛ ابزار اختصاصی تا پایلوت غیرفعال است": "Reviews lifestyle behaviors; custom tool remains disabled until piloted",
      "نمای توسعه‌ای غیرتشخیصی؛ نیازمند تعریف شاخص و منبع معتبر": "Non-diagnostic developmental view; indicators and sources must be defined",
      "شناخت اولویت‌های زندگی؛ ابزار اختصاصی نیازمند اعتبارسنجی است": "Explores life priorities; custom instrument requires validation",
      "بررسی نقاط قوت؛ نسخه، مجوز و شیوه گزارش باید بررسی شود": "Explores strengths; form, license and reporting method require review",
      "شناخت محرک‌های شخصی؛ در انتظار طراحی و پایلوت": "Explores personal motivators; design and pilot pending",
      "ارزیابی نگهداری کوتاه‌مدت اطلاعات؛ هنوز ابزار معتبر متصل نیست": "تقييم الاحتفاظ بالمعلومات قصيرة المدى؛ لا توجد أداة معتمدة متصلة بعد",
      "ارزیابی نگهداری و پردازش هم‌زمان اطلاعات؛ نیازمند طراحی و هنجاریابی": "تقييم حفظ المعلومات ومعالجتها بالتزامن؛ التصميم والمعايير قيد الإعداد",
      "بررسی الگوی یادگیری و بازیابی اطلاعات؛ در انتظار اعتبارسنجی": "استكشاف التعلم واسترجاع المعلومات؛ التحقق من الصلاحية قيد الانتظار",
      "ارزیابی تمرکز در تکالیف هدفمند؛ ابزار اجرایی هنوز آماده نیست": "تقييم التركيز في المهام الموجهة؛ الأداة غير جاهزة للتنفيذ",
      "ابزار غربالگری بزرگسالان؛ نیازمند نسخه مجاز، تطبیق سنی و مسیر ارجاع": "أداة فحص للبالغين؛ تتطلب نسخة مرخصة وملائمة للعمر ومسار إحالة",
      "بررسی برنامه‌ریزی، انعطاف شناختی و کنترل پاسخ؛ در انتظار اعتبارسنجی": "استكشاف التخطيط والمرونة المعرفية وكبح الاستجابة؛ التحقق قيد الانتظار",
      "غربالگری نشانه‌ها؛ تشخیص پزشکی نیست و فعلاً غیرفعال است": "فحص للأعراض وليس تشخيصاً طبياً؛ غير متاح حالياً",
      "غربالگری اضطراب اجتماعی؛ نیازمند بررسی مجوز و نسخه فارسی معتبر": "فحص القلق الاجتماعي؛ يتطلب مراجعة الترخيص والنسخة الفارسية المعتمدة",
      "غربالگری تخصصی؛ انتشار منوط به پروتکل ایمنی و ارجاع": "فحص متخصص؛ النشر مشروط ببروتوكول السلامة والإحالة",
      "ارزیابی کیفیت خواب؛ نسخه، مجوز و تناسب سنی باید بررسی شود": "تقييم جودة النوم؛ يجب مراجعة النسخة والترخيص والملاءمة العمرية",
      "غربالگری شدت نشانه‌های بی‌خوابی؛ ابزار تشخیصی نیست": "فحص شدة أعراض الأرق؛ ليس أداة تشخيصية",
      "بررسی خواب‌آلودگی و بازیابی؛ در انتظار انتخاب ابزار معتبر": "استكشاف النعاس والتعافي؛ اختيار أداة معتمدة قيد الانتظار",
      "سنجش فشار روانی ادراک‌شده؛ نسخه و حقوق استفاده نیازمند بررسی": "قياس الضغط النفسي المدرك؛ تتطلب النسخة وحقوق الاستخدام مراجعة",
      "ارزیابی فرسودگی در بافت شغلی؛ ابزارها دارای شرایط مجوز متفاوت‌اند": "تقييم الإنهاك في سياق العمل؛ تختلف شروط ترخيص الأدوات",
      "بررسی راهبردهای بازیابی؛ ابزار اختصاصی تا اعتبارسنجی غیرفعال است": "استكشاف استراتيجيات التعافي؛ الأداة المخصصة غير متاحة حتى التحقق",
      "ارزیابی الگوهای رابطه؛ نسخه و هنجار باید با گروه هدف تطبیق یابد": "تقييم أنماط العلاقات؛ يجب ملاءمة النسخة والمعايير للفئة المستهدفة",
      "شناخت مرزهای بین‌فردی و اعتماد؛ ابزار اختصاصی نیازمند پایلوت است": "استكشاف الحدود والثقة بين الأشخاص؛ الأداة المخصصة تحتاج إلى تجربة أولية",
      "بررسی تجربه تعارض و احساس تنهایی؛ در انتظار اعتبارسنجی": "استكشاف النزاع والشعور بالوحدة؛ التحقق قيد الانتظار",
      "بازخورد توسعه‌ای درباره رهبری؛ نه معیار قطعی استخدام": "ملاحظات تطويرية حول القيادة؛ ليست معياراً حاسماً للتوظيف",
      "بررسی ترجیحات و رفتارهای همکاری؛ ابزار معتبر هنوز متصل نیست": "استكشاف تفضيلات وسلوكيات التعاون؛ لا توجد أداة معتمدة متصلة",
      "شناخت راهبردهای تصمیم‌گیری و حل مسئله؛ در انتظار طراحی": "استكشاف استراتيجيات اتخاذ القرار وحل المشكلات؛ التصميم قيد الانتظار",
      "ارزیابی تولید ایده؛ نیازمند تکلیف و معیار نمره‌گذاری معتبر": "تقييم توليد الأفكار؛ يتطلب مهام ومعايير تقييم معتمدة",
      "بررسی تحلیل شواهد و استدلال؛ در انتظار طراحی ابزار": "استكشاف تحليل الأدلة والاستدلال؛ تصميم الأداة قيد الانتظار",
      "بازخورد توسعه‌ای؛ ابزار اختصاصی تا پایلوت غیرفعال است": "ملاحظات تطويرية؛ الأداة المخصصة غير متاحة حتى التجربة الأولية",
      "بررسی الگوهای به‌تعویق‌اندازی؛ نسخه معتبر باید انتخاب شود": "استكشاف أنماط التسويف؛ يجب اختيار نسخة معتمدة",
      "شناخت الگوی پیگیری هدف؛ نیازمند اعتبارسنجی مستقل": "استكشاف متابعة الأهداف؛ يتطلب تحققاً مستقلاً",
      "ارزیابی عادت‌های اجرایی؛ در انتظار ابزار و scoring": "تقييم عادات التنفيذ؛ الأداة والتقييم قيد الإعداد",
      "غربالگری، نه تشخیص؛ نیازمند نسخه معتبر و مسیر ارجاع تخصصی": "فحص وليس تشخيصاً؛ يتطلب نسخة معتمدة ومسار إحالة متخصص",
      "ابزار تخصصی با محدودیت‌های تفسیر و مجوز؛ فعلاً غیرفعال": "أداة متخصصة بقيود تفسير وترخيص؛ غير متاحة حالياً",
      "شناخت الگوهای حساسیت حسی؛ ابزار و هنجار سنی باید تأیید شود": "استكشاف أنماط الحساسية الحسية؛ يجب اعتماد الأداة والمعايير العمرية",
      "غربالگری نشانه‌ها؛ تشخیص نیست و نیازمند بررسی مجوز و ارجاع": "فحص للأعراض وليس تشخيصاً؛ يتطلب مراجعة الترخيص والإحالة",
      "غربالگری تخصصی؛ انتشار فقط با پروتکل ایمنی و متخصص مسئول": "فحص متخصص؛ النشر يتطلب بروتوكول سلامة واختصاصياً مسؤولاً",
      "غربالگری نشانه‌های اختلال خوردن؛ نیازمند مسیر مراقبت تخصصی": "فحص أعراض اضطرابات الأكل؛ يتطلب مسار رعاية متخصصاً",
      "سنجش بهزیستی ذهنی؛ نسخه و هنجار locale باید تأیید شود": "قياس الرفاه الذاتي؛ يجب اعتماد النسخة والمعايير اللغوية",
      "مرور رفتارهای سبک زندگی؛ ابزار اختصاصی تا پایلوت غیرفعال است": "مراجعة سلوكيات نمط الحياة؛ الأداة المخصصة غير متاحة حتى التجربة",
      "نمای توسعه‌ای غیرتشخیصی؛ نیازمند تعریف شاخص و منبع معتبر": "عرض تطويري غير تشخيصي؛ يتطلب تحديد المؤشرات والمصادر المعتمدة",
      "شناخت اولویت‌های زندگی؛ ابزار اختصاصی نیازمند اعتبارسنجی است": "استكشاف أولويات الحياة؛ الأداة المخصصة تحتاج إلى تحقق",
      "بررسی نقاط قوت؛ نسخه، مجوز و شیوه گزارش باید بررسی شود": "استكشاف نقاط القوة؛ يجب مراجعة النسخة والترخيص وطريقة التقرير",
      "شناخت محرک‌های شخصی؛ در انتظار طراحی و پایلوت": "استكشاف الدوافع الشخصية؛ التصميم والتجربة الأولية قيد الانتظار",
    ar: {
      'ارزیابی': 'التقييم', 'اسکن': 'الفحص الشامل', 'تحلیل نتایج آزمون‌های قبلی، نمودار روند و پیشنهادهای بعدی': 'تحليل نتائج الاختبارات السابقة واتجاهاتها والتوصيات التالية',
      'شروع آزمون علایق شغلی RIASEC': 'بدء اختبار الاهتمامات المهنية RIASEC', 'گزارش و نمودار اسکن': 'تقرير الفحص والرسوم البيانية', 'سوابق ارزیابی': 'سجل التقييمات',
      'شناخت و مدیریت هیجان‌ها': 'فهم المشاعر وإدارتها',
      'اتصال نتایج علایق به اطلاعات مشاغل': 'ربط نتائج الاهتمامات بالمعلومات المهنية',
      'هوش و توانایی شناختی': 'الذكاء والقدرات المعرفية', 'هوش شناختی IQ': 'القدرة المعرفية IQ', 'حافظه و توجه': 'الذاكرة والانتباه', 'سن ذهنی': 'العمر الذهني',
      'هیجان و سلامت روان': 'الانفعالات والصحة النفسية', 'هوش هیجانی EQ': 'الذكاء العاطفي EQ', 'ارزیابی استرس': 'تقييم التوتر', 'اضطراب اجتماعی': 'القلق الاجتماعي',
      'غربالگری سلامت روان': 'فحص الصحة النفسية',
      'غربالگری افسردگی PHQ-9': 'فحص الاكتئاب PHQ-9',
      'اضطراب عمومی GAD-7': 'القلق العام GAD-7',
      'کیفیت خواب': 'جودة النوم',
      'تیپ‌شناسی MBTI': 'تفضيلات MBTI',
      'انیاگرام': 'الإنياجرام',
      'سبک تصمیم‌گیری': 'أسلوب اتخاذ القرار',
      'استعداد و مسیر شغلی': 'الميول والاستكشاف المهني',
      'ابزارهای رسمی O*NET': 'أدوات O*NET الرسمية',
      'آزمون علایق شغلی توکپا RIASEC': 'اختبار توكبا للاهتمامات المهنية RIASEC',
      'ارزش‌های کاری': 'قيم العمل',
      'جست‌وجوی مشاغل و مسیرها': 'استكشاف المهن والمسارات',
      'O*NET Mini-IP · ۳۰ سؤال': 'O*NET Mini-IP · 30 سؤال',
      'O*NET Short Form · ۶۰ سؤال': 'O*NET Short Form · 60 سؤال',
      'O*NET Ability Profiler': 'O*NET Ability Profiler (متقاعد)',
      'O*NET Work Importance Locator': 'O*NET Work Importance Locator (متقاعد)',
      'O*NET Work Importance Profiler': 'O*NET Work Importance Profiler (متقاعد)',
      'O*NET Computerized Interest Profiler': 'O*NET Computerized Interest Profiler (متقاعد)',
      'غربالگری نشانه‌های افسردگی؛ ابزار تشخیصی نیست': 'فحص مؤشرات الاكتئاب؛ ليس أداة تشخيصية',
      'غربالگری نشانه‌های اضطراب عمومی؛ ابزار تشخیصی نیست': 'فحص مؤشرات القلق العام؛ ليس أداة تشخيصية',
      'ارزیابی الگوی خواب و کیفیت استراحت': 'تقييم نمط النوم وجودة الراحة',
      'نسخه رسمی ۳۰ سؤالی؛ نیازمند بررسی مجوز و اتصال رسمی': 'نسخة رسمية من 30 سؤالاً؛ تتطلب مراجعة الترخيص والتكامل الرسمي',
      'نسخه رسمی ۶۰ سؤالی؛ نیازمند بررسی مجوز و اتصال رسمی': 'نسخة رسمية من 60 سؤالاً؛ تتطلب مراجعة الترخيص والتكامل الرسمي',
      'ابزار بازنشسته؛ فقط مستندات آرشیوی موجود است': 'أداة متقاعدة؛ المواد الأرشيفية فقط متاحة',
      'ابزار بازنشسته؛ در ۲۰۲۴ بازنشسته شده است': 'أداة متقاعدة منذ 2024',
      'ابزار بازنشسته؛ نسخه فعال ارائه نمی‌شود': 'أداة متقاعدة؛ لا توجد نسخة نشطة',
      'نسخه قدیمی بازنشسته؛ جایگزین فعلی Mini-IP است': 'نسخة قديمة متقاعدة؛ Mini-IP هو البديل الحالي',
      'پروفایل علایق شغلی در شش بُعد هالند': 'ملف الاهتمامات المهنية وفق أبعاد هولاند الستة',
      'شناخت اولویت‌ها و ارزش‌های محیط کار': 'استكشاف أولويات وقيم بيئة العمل',
      'الگوی ترجیحات شخصیتی؛ نیازمند ارزیابی اعتبار و مجوز': 'إطار لتفضيلات الشخصية؛ يتطلب مراجعة الصلاحية والترخيص',
      'چارچوب خودشناسی اکتشافی، نه ابزار تشخیصی': 'إطار استكشافي لفهم الذات وليس أداة تشخيصية',
      'شناخت ترجیحات فرد در تصمیم‌گیری': 'استكشاف تفضيلات اتخاذ القرار',
      'ارتباطات و مهارت‌های اجتماعی': 'التواصل والمهارات الاجتماعية', 'قدرت ارتباط اجتماعی': 'مهارات التواصل الاجتماعي', 'همدلی و درک دیگران': 'التعاطف وفهم الآخرين', 'جرئت‌مندی': 'التوكيدية',
      'شخصیت و خودشناسی': 'الشخصية واكتشاف الذات', 'شخصیت پنج‌عاملی': 'الشخصية وفق العوامل الخمسة', 'نقاط قوت فردی': 'نقاط القوة الشخصية', 'انگیزه و ارزش‌های فردی': 'الدوافع والقيم الشخصية',
      'استعداد و مسیر شغلی O*NET': 'استكشاف المسار المهني O*NET', 'علایق شغلی RIASEC': 'الاهتمامات المهنية RIASEC', 'ارزش‌های کاری O*NET': 'قيم العمل O*NET', 'توانایی‌ها و مهارت‌های شغلی': 'القدرات والمهارات المهنية',
      'رشد فردی و تاب‌آوری': 'النمو الشخصي والمرونة النفسية', 'تاب‌آوری روان‌شناختی': 'المرونة النفسية', 'عزت‌نفس و خودپنداره': 'تقدير الذات ومفهوم الذات', 'سبک دلبستگی': 'أنماط التعلق',
      'ارزیابی استدلال و توانایی شناختی': 'تقييم الاستدلال والقدرات المعرفية', 'ارزیابی حافظه فعال و تمرکز': 'تقييم الذاكرة العاملة والتركيز', 'برآورد آموزشی و غیرتشخیصی سن شناختی': 'تقدير معرفي تعليمي غير تشخيصي',
      'غربالگری فشار روانی ادراک‌شده': 'فحص الضغط النفسي المدرك', 'غربالگری نشانه‌های اضطراب در موقعیت اجتماعی': 'فحص مؤشرات القلق الاجتماعي', 'ارزیابی مهارت‌های ارتباط بین‌فردی': 'تقييم مهارات التواصل بين الأشخاص',
      'شناخت مهارت درک دیدگاه و احساس دیگران': 'استكشاف فهم وجهات نظر الآخرين ومشاعرهم', 'ارزیابی بیان محترمانه خواسته‌ها و مرزها': 'تقييم التعبير المحترم عن الاحتياجات والحدود',
      'ارزیابی پنج بُعد اصلی شخصیت': 'تقييم الأبعاد الخمسة الرئيسية للشخصية', 'شناخت توانمندی‌ها و الگوهای برجسته': 'استكشاف نقاط القوة والأنماط المميزة', 'شناخت محرک‌ها و اولویت‌های شخصی': 'استكشاف الدوافع والأولويات الشخصية',
      'شناخت شیوه مواجهه با دشواری‌ها': 'استكشاف طرق مواجهة الصعوبات', 'بررسی برداشت فرد از خود': 'استكشاف مفهوم الذات', 'شناخت الگوهای ارتباط نزدیک': 'استكشاف أنماط العلاقات الوثيقة',
      'ارزیابی علایق شغلی و شش بُعد هالند': 'تقييم الاهتمامات المهنية وفق أبعاد هولاند الستة', 'مشاهده گزارش جامع و روند نتایج': 'عرض التقرير الشامل واتجاهات النتائج', 'مرور آزمون‌های انجام‌شده و وضعیت آن‌ها': 'مراجعة التقييمات المنجزة وحالتها',
    },
    zh: {
      'ارزیابی': '评估', 'اسکن': '综合扫描', 'تحلیل نتایج آزمون‌های قبلی، نمودار روند و پیشنهادهای بعدی': '分析以往测评结果、变化趋势并提供后续建议',
      'شروع آزمون علایق شغلی RIASEC': '开始 RIASEC 职业兴趣测评', 'گزارش و نمودار اسکن': '扫描报告与图表', 'سوابق ارزیابی': '测评记录',
      'شناخت و مدیریت هیجان‌ها': '理解和管理情绪',
      'اتصال نتایج علایق به اطلاعات مشاغل': '将兴趣结果关联到职业信息',
      'هوش و توانایی شناختی': '智力与认知能力', 'هوش شناختی IQ': '认知能力 IQ', 'حافظه و توجه': '记忆与注意力', 'سن ذهنی': '心理年龄',
      'هیجان و سلامت روان': '情绪与心理健康', 'هوش هیجانی EQ': '情绪智力 EQ', 'ارزیابی استرس': '压力测评', 'اضطراب اجتماعی': '社交焦虑',
      'غربالگری سلامت روان': '心理健康筛查',
      'غربالگری افسردگی PHQ-9': '抑郁筛查 PHQ-9',
      'اضطراب عمومی GAD-7': '广泛性焦虑筛查 GAD-7',
      'کیفیت خواب': '睡眠质量',
      'تیپ‌شناسی MBTI': 'MBTI 偏好类型',
      'انیاگرام': '九型人格',
      'سبک تصمیم‌گیری': '决策风格',
      'استعداد و مسیر شغلی': '职业兴趣与探索',
      'ابزارهای رسمی O*NET': 'O*NET 官方工具',
      'آزمون علایق شغلی توکپا RIASEC': 'Tookepa RIASEC 职业兴趣测评',
      'ارزش‌های کاری': '工作价值观',
      'جست‌وجوی مشاغل و مسیرها': '探索职业与发展路径',
      'O*NET Mini-IP · ۳۰ سؤال': 'O*NET Mini-IP · 30 题',
      'O*NET Short Form · ۶۰ سؤال': 'O*NET Short Form · 60 题',
      'O*NET Ability Profiler': 'O*NET Ability Profiler（已停用）',
      'O*NET Work Importance Locator': 'O*NET Work Importance Locator（已停用）',
      'O*NET Work Importance Profiler': 'O*NET Work Importance Profiler（已停用）',
      'O*NET Computerized Interest Profiler': 'O*NET Computerized Interest Profiler（已停用）',
      'غربالگری نشانه‌های افسردگی؛ ابزار تشخیصی نیست': '筛查抑郁表现；非诊断工具',
      'غربالگری نشانه‌های اضطراب عمومی؛ ابزار تشخیصی نیست': '筛查广泛性焦虑表现；非诊断工具',
      'ارزیابی الگوی خواب و کیفیت استراحت': '评估睡眠模式与休息质量',
      'نسخه رسمی ۳۰ سؤالی؛ نیازمند بررسی مجوز و اتصال رسمی': '官方 30 题版本；需审核许可并完成官方集成',
      'نسخه رسمی ۶۰ سؤالی؛ نیازمند بررسی مجوز و اتصال رسمی': '官方 60 题版本；需审核许可并完成官方集成',
      'ابزار بازنشسته؛ فقط مستندات آرشیوی موجود است': '已停用工具；仅保留归档资料',
      'ابزار بازنشسته؛ در ۲۰۲۴ بازنشسته شده است': '已于 2024 年停用',
      'ابزار بازنشسته؛ نسخه فعال ارائه نمی‌شود': '已停用工具；不再提供有效版本',
      'نسخه قدیمی بازنشسته؛ جایگزین فعلی Mini-IP است': '旧版已停用；当前替代版本为 Mini-IP',
      'پروفایل علایق شغلی در شش بُعد هالند': '六维霍兰德职业兴趣画像',
      'شناخت اولویت‌ها و ارزش‌های محیط کار': '探索工作环境中的优先事项与价值观',

      'الگوی ترجیحات شخصیتی؛ نیازمند ارزیابی اعتبار و مجوز': '人格偏好框架；需审核效度与许可',
      'چارچوب خودشناسی اکتشافی، نه ابزار تشخیصی': '探索性自我认知框架，非诊断工具',
      'شناخت ترجیحات فرد در تصمیم‌گیری': '探索决策偏好',
      'ارتباطات و مهارت‌های اجتماعی': '沟通与社交技能', 'قدرت ارتباط اجتماعی': '社会沟通能力', 'همدلی و درک دیگران': '共情与理解他人', 'جرئت‌مندی': '自信表达',
      'شخصیت و خودشناسی': '人格与自我认知', 'شخصیت پنج‌عاملی': '大五人格', 'نقاط قوت فردی': '个人优势', 'انگیزه و ارزش‌های فردی': '动机与个人价值观',
      'استعداد و مسیر شغلی O*NET': 'O*NET 职业探索', 'علایق شغلی RIASEC': 'RIASEC 职业兴趣', 'ارزش‌های کاری O*NET': 'O*NET 工作价值观', 'توانایی‌ها و مهارت‌های شغلی': '职业能力与技能',
      'رشد فردی و تاب‌آوری': '个人成长与心理韧性', 'تاب‌آوری روان‌شناختی': '心理韧性', 'عزت‌نفس و خودپنداره': '自尊与自我概念', 'سبک دلبستگی': '依恋类型',
      'ارزیابی استدلال و توانایی شناختی': '评估推理与认知能力', 'ارزیابی حافظه فعال و تمرکز': '评估工作记忆与注意力', 'برآورد آموزشی و غیرتشخیصی سن شناختی': '非诊断性认知年龄估计',
      'غربالگری فشار روانی ادراک‌شده': '筛查感知压力', 'غربالگری نشانه‌های اضطراب در موقعیت اجتماعی': '筛查社交焦虑表现', 'ارزیابی مهارت‌های ارتباط بین‌فردی': '评估人际沟通能力',
      'شناخت مهارت درک دیدگاه و احساس دیگران': '探索理解他人观点与情绪的能力', 'ارزیابی بیان محترمانه خواسته‌ها و مرزها': '评估尊重地表达需求与界限的能力',
      'ارزیابی پنج بُعد اصلی شخصیت': '评估人格五大维度', 'شناخت توانمندی‌ها و الگوهای برجسته': '探索个人优势与特征模式', 'شناخت محرک‌ها و اولویت‌های شخصی': '探索动机与个人优先事项',
      'شناخت شیوه مواجهه با دشواری‌ها': '探索应对困难的方式', 'بررسی برداشت فرد از خود': '探索自我认知', 'شناخت الگوهای ارتباط نزدیک': '探索亲密关系模式',
      'ارزیابی علایق شغلی و شش بُعد هالند': '评估六维霍兰德职业兴趣', 'مشاهده گزارش جامع و روند نتایج': '查看综合报告与结果趋势', 'مرور آزمون‌های انجام‌شده و وضعیت آن‌ها': '查看已完成测评及其状态',
    },      "حافظه و یادگیری": "记忆与学习",
      "توجه و عملکرد اجرایی": "注意力与执行功能",
      "اضطراب و ترس‌ها": "焦虑与恐惧",
      "خواب، انرژی و بازیابی": "睡眠、精力与恢复",
      "استرس و فرسودگی": "压力与倦怠",
      "روابط و تعامل نزدیک": "关系与亲密互动",
      "مهارت‌های حرفه‌ای": "职业技能",
      "خلاقیت و تفکر": "创造力与思维",
      "انگیزه و بهره‌وری": "动机与效率",
      "تفاوت‌های عصب‌شناختی": "神经多样性",
      "غربالگری‌های تخصصی": "专项筛查",
      "سبک زندگی و بهزیستی": "生活方式与身心健康",
      "ارزش‌ها و علایق شخصی": "个人价值观与兴趣",
      "حافظه کوتاه‌مدت": "短时记忆",
      "حافظه کاری": "工作记忆",
      "یادگیری و یادآوری": "学习与回忆",
      "توجه پایدار و انتخابی": "持续性与选择性注意",
      "غربالگری ADHD · ASRS": "ADHD 筛查 · ASRS",
      "عملکرد اجرایی و بازداری": "执行功能与抑制控制",
      "اضطراب فراگیر GAD-7": "广泛性焦虑 · GAD-7",
      "اضطراب اجتماعی SPIN": "社交焦虑 · SPIN",
      "حملات پانیک و فوبیا": "惊恐发作与恐惧症",
      "کیفیت خواب PSQI": "睡眠质量 · PSQI",
      "بی‌خوابی ISI": "失眠 · ISI",
      "خواب‌آلودگی و خستگی روزانه": "日间嗜睡与疲劳",
      "استرس ادراک‌شده PSS-10": "感知压力量表 · PSS-10",
      "فرسودگی شغلی MBI / OLBI": "职业倦怠 · MBI / OLBI",
      "بازیابی و مدیریت فشار": "恢复与压力管理",
      "الگوهای دلبستگی بزرگسال": "成人依恋模式",
      "اعتماد و مرزبندی": "信任与边界",
      "حل تعارض و تنهایی": "冲突解决与孤独感",
      "رهبری و نفوذ": "领导力与影响力",
      "کار تیمی و همکاری": "团队合作",
      "تصمیم‌گیری و حل مسئله": "决策与问题解决",
      "تفکر واگرا و خلاقیت": "发散思维与创造力",
      "تفکر انتقادی": "批判性思维",
      "نوآوری و حل مسئله خلاق": "创新与创造性问题解决",
      "اهمال‌کاری و تعلل": "拖延行为",
      "هدف‌گذاری و پشتکار": "目标设定与毅力",
      "مدیریت زمان و خودنظم‌دهی": "时间管理与自我调节",
      "ویژگی‌های طیف اوتیسم AQ-10 / AQ-50": "自闭症特征 · AQ-10 / AQ-50",
      "پنهان‌سازی اجتماعی CAT-Q": "社交伪装 · CAT-Q",
      "پردازش حسی": "感觉处理",
      "وسواس فکری‌عملی OCI-R": "强迫症筛查 · OCI-R",
      "تروما و استرس پس از سانحه PCL-5": "创伤与 PTSD · PCL-5",
      "الگوی خوردن EAT-26": "饮食态度 · EAT-26",
      "بهزیستی WHO-5": "身心健康 · WHO-5",
      "سلامت و عادت‌های روزانه": "健康与日常习惯",
      "فعالیت بدنی و رضایت از زندگی": "身体活动与生活满意度",
      "ارزش‌های شخصی": "个人价值观",
      "علایق و توانمندی‌های VIA": "VIA 优势与兴趣",
      "انگیزه‌ها و محرک‌های فردی": "个人动机因素",
      "ارزیابی نگهداری کوتاه‌مدت اطلاعات؛ هنوز ابزار معتبر متصل نیست": "评估短时信息保持能力；尚未接入经过验证的工具",
      "ارزیابی نگهداری و پردازش هم‌زمان اطلاعات؛ نیازمند طراحی و هنجاریابی": "评估信息保持与同步处理；仍需设计与常模研究",
      "بررسی الگوی یادگیری و بازیابی اطلاعات؛ در انتظار اعتبارسنجی": "探索学习与信息提取模式；验证工作尚未完成",
      "ارزیابی تمرکز در تکالیف هدفمند؛ ابزار اجرایی هنوز آماده نیست": "评估目标任务中的专注力；功能尚未准备就绪",
      "ابزار غربالگری بزرگسالان؛ نیازمند نسخه مجاز، تطبیق سنی و مسیر ارجاع": "成人筛查工具；需要授权版本、年龄适配及转介路径",
      "بررسی برنامه‌ریزی، انعطاف شناختی و کنترل پاسخ؛ در انتظار اعتبارسنجی": "探索计划、认知灵活性与反应抑制；验证尚待完成",
      "غربالگری نشانه‌ها؛ تشخیص پزشکی نیست و فعلاً غیرفعال است": "仅筛查症状，并非医学诊断；目前不可用",
      "غربالگری اضطراب اجتماعی؛ نیازمند بررسی مجوز و نسخه فارسی معتبر": "社交焦虑筛查；需审查许可与经验证的波斯语版本",
      "غربالگری تخصصی؛ انتشار منوط به پروتکل ایمنی و ارجاع": "专项筛查；发布前必须建立安全与转介流程",
      "ارزیابی کیفیت خواب؛ نسخه، مجوز و تناسب سنی باید بررسی شود": "评估睡眠质量；需审查版本、许可与年龄适用性",
      "غربالگری شدت نشانه‌های بی‌خوابی؛ ابزار تشخیصی نیست": "筛查失眠症状严重程度；并非诊断工具",
      "بررسی خواب‌آلودگی و بازیابی؛ در انتظار انتخاب ابزار معتبر": "探索日间嗜睡与恢复情况；尚待选择经验证的工具",
      "سنجش فشار روانی ادراک‌شده؛ نسخه و حقوق استفاده نیازمند بررسی": "测量感知压力；需审查版本与使用权",
      "ارزیابی فرسودگی در بافت شغلی؛ ابزارها دارای شرایط مجوز متفاوت‌اند": "评估工作场景中的倦怠；不同工具的许可条件各异",
      "بررسی راهبردهای بازیابی؛ ابزار اختصاصی تا اعتبارسنجی غیرفعال است": "探索恢复策略；自研工具在验证前保持禁用",
      "ارزیابی الگوهای رابطه؛ نسخه و هنجار باید با گروه هدف تطبیق یابد": "评估关系模式；版本与常模须适配目标人群",
      "شناخت مرزهای بین‌فردی و اعتماد؛ ابزار اختصاصی نیازمند پایلوت است": "探索人际边界与信任；自研工具需要试点",
      "بررسی تجربه تعارض و احساس تنهایی؛ در انتظار اعتبارسنجی": "探索冲突经历与孤独感；验证尚待完成",
      "بازخورد توسعه‌ای درباره رهبری؛ نه معیار قطعی استخدام": "提供领导力发展反馈；不作为招聘的决定性标准",
      "بررسی ترجیحات و رفتارهای همکاری؛ ابزار معتبر هنوز متصل نیست": "探索协作偏好与行为；尚未接入经验证的工具",
      "شناخت راهبردهای تصمیم‌گیری و حل مسئله؛ در انتظار طراحی": "探索决策与问题解决策略；设计尚待完成",
      "ارزیابی تولید ایده؛ نیازمند تکلیف و معیار نمره‌گذاری معتبر": "评估创意生成；需要经过验证的任务与评分标准",
      "بررسی تحلیل شواهد و استدلال؛ در انتظار طراحی ابزار": "探索证据分析与推理；工具设计尚待完成",
      "بازخورد توسعه‌ای؛ ابزار اختصاصی تا پایلوت غیرفعال است": "发展性反馈；自研工具在试点前保持禁用",
      "بررسی الگوهای به‌تعویق‌اندازی؛ نسخه معتبر باید انتخاب شود": "探索拖延模式；必须选择经验证的版本",
      "شناخت الگوی پیگیری هدف؛ نیازمند اعتبارسنجی مستقل": "探索目标追踪模式；需要独立验证",
      "ارزیابی عادت‌های اجرایی؛ در انتظار ابزار و scoring": "评估执行习惯；工具与评分方案尚待完成",
      "غربالگری، نه تشخیص؛ نیازمند نسخه معتبر و مسیر ارجاع تخصصی": "筛查而非诊断；需要经验证版本与专业转介路径",
      "ابزار تخصصی با محدودیت‌های تفسیر و مجوز؛ فعلاً غیرفعال": "专业工具，解释与许可受限；目前禁用",
      "شناخت الگوهای حساسیت حسی؛ ابزار و هنجار سنی باید تأیید شود": "探索感觉敏感模式；需确认工具与年龄常模",
      "غربالگری نشانه‌ها؛ تشخیص نیست و نیازمند بررسی مجوز و ارجاع": "症状筛查而非诊断；需审查许可与转介流程",
      "غربالگری تخصصی؛ انتشار فقط با پروتکل ایمنی و متخصص مسئول": "专项筛查；发布需安全流程与负责专业人员",
      "غربالگری نشانه‌های اختلال خوردن؛ نیازمند مسیر مراقبت تخصصی": "筛查进食障碍症状；需要专业照护路径",
      "سنجش بهزیستی ذهنی؛ نسخه و هنجار locale باید تأیید شود": "测量主观幸福感；需确认版本与语言常模",
      "مرور رفتارهای سبک زندگی؛ ابزار اختصاصی تا پایلوت غیرفعال است": "回顾生活方式行为；自研工具在试点前禁用",
      "نمای توسعه‌ای غیرتشخیصی؛ نیازمند تعریف شاخص و منبع معتبر": "非诊断性发展视图；需定义指标与可靠来源",
      "شناخت اولویت‌های زندگی؛ ابزار اختصاصی نیازمند اعتبارسنجی است": "探索生活优先事项；自研工具需要验证",
      "بررسی نقاط قوت؛ نسخه، مجوز و شیوه گزارش باید بررسی شود": "探索优势；需审查版本、许可与报告方式",
      "شناخت محرک‌های شخصی؛ در انتظار طراحی و پایلوت": "探索个人动机因素；设计与试点尚待完成",

  };

  const DEVELOPER_DETAIL_TEXT: Record<string, Record<string, string>> = {
    en: {
      'هویت و اطلاعات سایت': 'Site Identity & Information',
      'زبان و منطقه': 'Language & Region',
      'برند و لوگو': 'Brand & Logo',
      'تنظیمات تاریخ': 'Date Settings',
      'ارائه‌دهنده و مدل': 'Provider & Model',
      'سقف مصرف API': 'API Usage Limits',
      'مسیریابی مدل‌ها': 'Model Routing',
      'Failover': 'Failover',
      'سیاست نشست و ورود': 'Session & Sign-in Policy',
      'نقش‌ها و دسترسی‌ها': 'Roles & Permissions',
      'حریم خصوصی': 'Privacy',
      'کلیدهای سرویس': 'Service Keys',
      'سلامت سرویس‌ها': 'Service Health',
      'حالت تعمیر': 'Maintenance Mode',
      'قابلیت‌های فعال': 'Feature Flags',
      'گزارش رویدادها': 'Event Logs',
      'پشتیبان‌گیری': 'Backups',
    },
    ar: {
      'هویت و اطلاعات سایت': 'هوية الموقع ومعلوماته',
      'زبان و منطقه': 'اللغة والمنطقة',
      'برند و لوگو': 'العلامة التجارية والشعار',
      'تنظیمات تاریخ': 'إعدادات التاريخ',
      'ارائه‌دهنده و مدل': 'مزود الخدمة والنموذج',
      'سقف مصرف API': 'حدود استهلاك API',
      'مسیریابی مدل‌ها': 'توجيه النماذج',
      'Failover': 'التحويل الاحتياطي',
      'سیاست نشست و ورود': 'سياسة الجلسات وتسجيل الدخول',
      'نقش‌ها و دسترسی‌ها': 'الأدوار والصلاحيات',
      'حریم خصوصی': 'الخصوصية',
      'کلیدهای سرویس': 'مفاتيح الخدمة',
      'سلامت سرویس‌ها': 'سلامة الخدمات',
      'حالت تعمیر': 'وضع الصيانة',
      'قابلیت‌های فعال': 'مفاتيح الميزات',
      'گزارش رویدادها': 'سجلات الأحداث',
      'پشتیبان‌گیری': 'النسخ الاحتياطي',
    },
    zh: {
      'هویت و اطلاعات سایت': '网站身份与信息',
      'زبان و منطقه': '语言与地区',
      'برند و لوگو': '品牌与标志',
      'تنظیمات تاریخ': '日期设置',
      'ارائه‌دهنده و مدل': '服务提供商与模型',
      'سقف مصرف API': 'API 使用限额',
      'مسیریابی مدل‌ها': '模型路由',
      'Failover': '故障切换',
      'سیاست نشست و ورود': '会话与登录策略',
      'نقش‌ها و دسترسی‌ها': '角色与权限',
      'حریم خصوصی': '隐私',
      'کلیدهای سرویس': '服务密钥',
      'سلامت سرویس‌ها': '服务健康状态',
      'حالت تعمیر': '维护模式',
      'قابلیت‌های فعال': '功能开关',
      'گزارش رویدادها': '事件日志',
      'پشتیبان‌گیری': '备份',
    },
  };

  const ROUTINE_TEXT: Record<string, Record<string, string>> = {
    en: {
      'روتین': 'Routine',
      'نمای امروز': 'Today',
      'تقویم': 'Calendar',
      'کارها': 'Tasks',
      'عادت‌ها': 'Habits',
      'اهداف و برنامه‌ها': 'Goals & Plans',
      'آمار و گزارش': 'Insights & Reports',
      'برنامه‌ریزی هوشمند': 'Smart Planning',
      'خانواده و تیم': 'Family & Team',
      'اتصال‌ها و تنظیمات': 'Integrations & Settings',
      'خلاصه امروز': 'Today at a Glance',
      'کارهای زمان‌دار': 'Scheduled Tasks',
      'کارهای بدون زمان': 'Unscheduled Tasks',
      'نمای روزانه': 'Day View',
      'نمای هفتگی': 'Week View',
      'نمای ماهانه': 'Month View',
      'رویدادها و مناسبت‌ها': 'Events & Observances',
      'فهرست کارها': 'Task List',
      'ایجاد کار جدید': 'Create a Task',
      'دسته‌بندی و اولویت': 'Categories & Priority',
      'کارهای عقب‌افتاده': 'Overdue Tasks',
      'عادت‌های من': 'My Habits',
      'ثبت عملکرد روزانه': 'Daily Check-in',
      'برنامه تکرار عادت': 'Habit Schedule',
      'روند پایبندی': 'Habit Consistency',
      'اهداف من': 'My Goals',
      'برنامه هفتگی و ماهانه': 'Weekly & Monthly Plans',
      'نقشه راه ۹۰ روزه': '90-Day Roadmap',
      'گزارش روزانه': 'Daily Report',
      'گزارش هفتگی': 'Weekly Report',
      'زمان و بار کاری': 'Time & Workload',
      'پیشنهاد زمان‌بندی': 'Scheduling Suggestions',
      'اولویت‌بندی هوشمند': 'Smart Prioritization',
      'بازبرنامه‌ریزی پس از تأخیر': 'Reschedule After Delays',
      'فضای خانواده': 'Family Space',
      'فضای سازمان و تیم': 'Organization & Team Space',
      'تقویم‌های بیرونی': 'External Calendars',
      'یادآورها و اعلان‌ها': 'Reminders & Notifications',
      'منطقه زمانی و تنظیمات': 'Time Zone & Preferences',
      'مرور کارها، عادت‌ها و رویدادهای امروز': 'Review today’s tasks, habits, and events',
      'مشاهده اقدام‌های دارای زمان مشخص': 'View tasks with a scheduled time',
      'مرور کارهایی که زمان مشخص ندارند': 'Review tasks without a scheduled time',
      'برنامه و رویدادهای روز': 'Daily schedule and events',
      'مرور برنامه هفتگی': 'Review the weekly schedule',
      'مرور تقویم ماهانه': 'Review the monthly calendar',
      'مدیریت رویدادهای شخصی و مناسبت‌ها': 'Manage personal events and observances',
      'مدیریت کارهای شخصی': 'Manage personal tasks',
      'ثبت یک اقدام تازه': 'Add a new action',
      'سامان‌دهی کارها بر اساس دسته و اولویت': 'Organize tasks by category and priority',
      'مرور کارهای عبورکرده از موعد': 'Review tasks past their due date',
      'ساخت و مدیریت عادت‌های شخصی': 'Create and manage personal habits',
      'ثبت انجام، انجام ناقص یا استراحت': 'Log completion, partial completion, or rest',
      'تنظیم روزها و دفعات تکرار': 'Set recurring days and frequency',
      'مشاهده روند اجرای عادت‌ها': 'Review habit consistency over time',
      'تعریف و پیگیری هدف‌های شخصی': 'Define and track personal goals',
      'تبدیل هدف‌ها به برنامه‌های بازه‌ای': 'Turn goals into time-bound plans',
      'مسیر پیشنهادی رشد فردی': 'Your suggested personal growth path',
      'مرور اقدام‌ها و پیشرفت امروز': 'Review today’s actions and progress',
      'بررسی روند هفته': 'Review weekly progress',
      'تحلیل زمان برنامه‌ریزی‌شده و ظرفیت': 'Review planned time and capacity',
      'پیشنهاد زمان مناسب برای کارها': 'Suggest suitable time slots for tasks',
      'پیشنهاد اولویت بر اساس هدف و موعد': 'Suggest priorities based on goals and due dates',
      'پیشنهاد اصلاح برنامه پس از تغییر شرایط': 'Suggest plan adjustments when circumstances change',
      'برنامه‌ریزی مشترک با اعضای خانواده': 'Plan together with family members',
      'مدیریت کارهای مشترک تیمی': 'Manage shared team tasks',
      'اتصال کنترل‌شده به تقویم‌های دیگر': 'Connect to other calendars with permission',
      'تنظیم زمان و شیوه یادآوری': 'Configure reminder timing and channels',
      'مدیریت تقویم، منطقه زمانی و ترجیحات': 'Manage calendar, time zone, and preferences',
    },
    ar: {
      'روتین': 'الروتين',
      'نمای امروز': 'اليوم',
      'تقویم': 'التقويم',
      'کارها': 'المهام',
      'عادت‌ها': 'العادات',
      'اهداف و برنامه‌ها': 'الأهداف والخطط',
      'آمار و گزارش': 'الإحصاءات والتقارير',
      'برنامه‌ریزی هوشمند': 'التخطيط الذكي',
      'خانواده و تیم': 'العائلة والفريق',
      'اتصال‌ها و تنظیمات': 'التكاملات والإعدادات',
      'خلاصه امروز': 'ملخص اليوم',
      'کارهای زمان‌دار': 'المهام المجدولة',
      'کارهای بدون زمان': 'المهام غير المجدولة',
      'نمای روزانه': 'العرض اليومي',
      'نمای هفتگی': 'العرض الأسبوعي',
      'نمای ماهانه': 'العرض الشهري',
      'رویدادها و مناسبت‌ها': 'الأحداث والمناسبات',
      'فهرست کارها': 'قائمة المهام',
      'ایجاد کار جدید': 'إنشاء مهمة',
      'دسته‌بندی و اولویت': 'التصنيفات والأولوية',
      'کارهای عقب‌افتاده': 'المهام المتأخرة',
      'عادت‌های من': 'عاداتي',
      'ثبت عملکرد روزانه': 'التسجيل اليومي',
      'برنامه تکرار عادت': 'جدول تكرار العادة',
      'روند پایبندی': 'اتساق العادات',
      'اهداف من': 'أهدافي',
      'برنامه هفتگی و ماهانه': 'الخطط الأسبوعية والشهرية',
      'نقشه راه ۹۰ روزه': 'خطة ٩٠ يومًا',
      'گزارش روزانه': 'التقرير اليومي',
      'گزارش هفتگی': 'التقرير الأسبوعي',
      'زمان و بار کاری': 'الوقت وعبء العمل',
      'پیشنهاد زمان‌بندی': 'اقتراحات الجدولة',
      'اولویت‌بندی هوشمند': 'تحديد الأولويات الذكي',
      'بازبرنامه‌ریزی پس از تأخیر': 'إعادة التخطيط بعد التأخير',
      'فضای خانواده': 'مساحة العائلة',
      'فضای سازمان و تیم': 'مساحة المؤسسة والفريق',
      'تقویم‌های بیرونی': 'التقويمات الخارجية',
      'یادآورها و اعلان‌ها': 'التذكيرات والإشعارات',
      'منطقه زمانی و تنظیمات': 'المنطقة الزمنية والتفضيلات',
      'مرور کارها، عادت‌ها و رویدادهای امروز': 'مراجعة مهام اليوم وعاداته وأحداثه',
      'مشاهده اقدام‌های دارای زمان مشخص': 'عرض المهام ذات الوقت المحدد',
      'مرور کارهایی که زمان مشخص ندارند': 'مراجعة المهام غير محددة الوقت',
      'برنامه و رویدادهای روز': 'جدول اليوم وأحداثه',
      'مرور برنامه هفتگی': 'مراجعة الجدول الأسبوعي',
      'مرور تقویم ماهانه': 'مراجعة التقويم الشهري',
      'مدیریت رویدادهای شخصی و مناسبت‌ها': 'إدارة الأحداث الشخصية والمناسبات',
      'مدیریت کارهای شخصی': 'إدارة المهام الشخصية',
      'ثبت یک اقدام تازه': 'إضافة إجراء جديد',
      'سامان‌دهی کارها بر اساس دسته و اولویت': 'تنظيم المهام حسب التصنيف والأولوية',
      'مرور کارهای عبورکرده از موعد': 'مراجعة المهام المتجاوزة لموعدها',
      'ساخت و مدیریت عادت‌های شخصی': 'إنشاء العادات الشخصية وإدارتها',
      'ثبت انجام، انجام ناقص یا استراحت': 'تسجيل الإنجاز أو الإنجاز الجزئي أو الراحة',
      'تنظیم روزها و دفعات تکرار': 'تحديد أيام التكرار وعدد مرات التنفيذ',
      'مشاهده روند اجرای عادت‌ها': 'مراجعة انتظام تنفيذ العادات',
      'تعریف و پیگیری هدف‌های شخصی': 'تحديد الأهداف الشخصية ومتابعتها',
      'تبدیل هدف‌ها به برنامه‌های بازه‌ای': 'تحويل الأهداف إلى خطط زمنية',
      'مسیر پیشنهادی رشد فردی': 'مسار النمو الشخصي المقترح',
      'مرور اقدام‌ها و پیشرفت امروز': 'مراجعة إجراءات اليوم والتقدم',
      'بررسی روند هفته': 'مراجعة التقدم الأسبوعي',
      'تحلیل زمان برنامه‌ریزی‌شده و ظرفیت': 'مراجعة الوقت المخطط والقدرة الاستيعابية',
      'پیشنهاد زمان مناسب برای کارها': 'اقتراح أوقات مناسبة للمهام',
      'پیشنهاد اولویت بر اساس هدف و موعد': 'اقتراح الأولويات وفق الأهداف والمواعيد',
      'پیشنهاد اصلاح برنامه پس از تغییر شرایط': 'اقتراح تعديل الخطة عند تغير الظروف',
      'برنامه‌ریزی مشترک با اعضای خانواده': 'التخطيط المشترك مع أفراد العائلة',
      'مدیریت کارهای مشترک تیمی': 'إدارة مهام الفريق المشتركة',
      'اتصال کنترل‌شده به تقویم‌های دیگر': 'الاتصال بتقويمات أخرى بموافقة المستخدم',
      'تنظیم زمان و شیوه یادآوری': 'ضبط توقيت التذكير وطريقته',
      'مدیریت تقویم، منطقه زمانی و ترجیحات': 'إدارة التقويم والمنطقة الزمنية والتفضيلات',
    },
    zh: {
      'روتین': '日常规划',
      'نمای امروز': '今日',
      'تقویم': '日历',
      'کارها': '任务',
      'عادت‌ها': '习惯',
      'اهداف و برنامه‌ها': '目标与计划',
      'آمار و گزارش': '统计与报告',
      'برنامه‌ریزی هوشمند': '智能规划',
      'خانواده و تیم': '家庭与团队',
      'اتصال‌ها و تنظیمات': '连接与设置',
      'خلاصه امروز': '今日概览',
      'کارهای زمان‌دار': '已安排时间的任务',
      'کارهای بدون زمان': '未安排时间的任务',
      'نمای روزانه': '日视图',
      'نمای هفتگی': '周视图',
      'نمای ماهانه': '月视图',
      'رویدادها و مناسبت‌ها': '事件与纪念日',
      'فهرست کارها': '任务列表',
      'ایجاد کار جدید': '创建任务',
      'دسته‌بندی و اولویت': '分类与优先级',
      'کارهای عقب‌افتاده': '逾期任务',
      'عادت‌های من': '我的习惯',
      'ثبت عملکرد روزانه': '每日记录',
      'برنامه تکرار عادت': '习惯重复计划',
      'روند پایبندی': '习惯坚持趋势',
      'اهداف من': '我的目标',
      'برنامه هفتگی و ماهانه': '每周与每月计划',
      'نقشه راه ۹۰ روزه': '90 天路线图',
      'گزارش روزانه': '每日报告',
      'گزارش هفتگی': '每周报告',
      'زمان و بار کاری': '时间与工作量',
      'پیشنهاد زمان‌بندی': '时间安排建议',
      'اولویت‌بندی هوشمند': '智能优先级排序',
      'بازبرنامه‌ریزی پس از تأخیر': '延迟后的重新规划',
      'فضای خانواده': '家庭空间',
      'فضای سازمان و تیم': '组织与团队空间',
      'تقویم‌های بیرونی': '外部日历',
      'یادآورها و اعلان‌ها': '提醒与通知',
      'منطقه زمانی و تنظیمات': '时区与偏好设置',
      'مرور کارها، عادت‌ها و رویدادهای امروز': '查看今日任务、习惯和事件',
      'مشاهده اقدام‌های دارای زمان مشخص': '查看已安排时间的任务',
      'مرور کارهایی که زمان مشخص ندارند': '查看未安排时间的任务',
      'برنامه و رویدادهای روز': '每日安排与事件',
      'مرور برنامه هفتگی': '查看每周安排',
      'مرور تقویم ماهانه': '查看月历',
      'مدیریت رویدادهای شخصی و مناسبت‌ها': '管理个人事件与纪念日',
      'مدیریت کارهای شخصی': '管理个人任务',
      'ثبت یک اقدام تازه': '添加新行动',
      'سامان‌دهی کارها بر اساس دسته و اولویت': '按类别和优先级整理任务',
      'مرور کارهای عبورکرده از موعد': '查看已逾期任务',
      'ساخت و مدیریت عادت‌های شخصی': '创建和管理个人习惯',
      'ثبت انجام، انجام ناقص یا استراحت': '记录完成、部分完成或休息',
      'تنظیم روزها و دفعات تکرار': '设置重复日期与频率',
      'مشاهده روند اجرای عادت‌ها': '查看习惯执行趋势',
      'تعریف و پیگیری هدف‌های شخصی': '设定并跟踪个人目标',
      'تبدیل هدف‌ها به برنامه‌های بازه‌ای': '将目标转化为阶段计划',
      'مسیر پیشنهادی رشد فردی': '个人成长建议路径',
      'مرور اقدام‌ها و پیشرفت امروز': '回顾今日行动与进展',
      'بررسی روند هفته': '查看每周进展',
      'تحلیل زمان برنامه‌ریزی‌شده و ظرفیت': '分析计划时间与工作容量',
      'پیشنهاد زمان مناسب برای کارها': '为任务建议合适时段',
      'پیشنهاد اولویت بر اساس هدف و موعد': '根据目标和截止日期建议优先级',
      'پیشنهاد اصلاح برنامه پس از تغییر شرایط': '情况变化后建议调整计划',
      'برنامه‌ریزی مشترک با اعضای خانواده': '与家庭成员共同规划',
      'مدیریت کارهای مشترک تیمی': '管理团队协作任务',
      'اتصال کنترل‌شده به تقویم‌های دیگر': '经授权连接其他日历',
      'تنظیم زمان و شیوه یادآوری': '设置提醒时间与方式',
      'مدیریت تقویم، منطقه زمانی و ترجیحات': '管理日历、时区与偏好设置',
    },
  };

  const label = (value: string) => {
    const developerTranslation =
      DEVELOPER_TEXT[locale]?.[value] ??
      DEVELOPER_DETAIL_TEXT[locale]?.[value] ??
      ASSESSMENT_TEXT[locale]?.[value];

    if (developerTranslation) return developerTranslation;

    const translated = t('dashboard', value);
    return translated === value && locale === 'en'
      ? EN_TEXT[value] ?? translated
      : translated;      

  };

  const submenuPinLabel = isSubmenuPinned
    ? locale === 'fa' ? 'آزاد کردن زیرمجموعه‌ها'
      : locale === 'ar' ? 'إلغاء تثبيت القوائم الفرعية'
      : locale === 'zh' ? '取消固定子菜单'
      : 'Unpin submenu'
    : locale === 'fa' ? 'ثابت کردن زیرمجموعه‌ها'
      : locale === 'ar' ? 'تثبيت القوائم الفرعية'
      : locale === 'zh' ? '固定子菜单'
      : 'Pin submenu';

  if (authStatus !== 'authorized') {
    return (
      <div
        dir={direction}
        className="flex min-h-screen items-center justify-center bg-[#f5f6f8] px-4 text-[#252b38]"
      >
        <div className="w-full max-w-sm rounded-xl border border-[#d4d8e0] bg-white p-6 text-center shadow-sm">
          {authStatus === 'checking' ? (
            <>
              <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-2 border-[#d4d8e0] border-t-[#0862d9]" />
              <p className="text-sm font-medium">
                {t('dashboard', 'authChecking')}
              </p>
            </>
          ) : (
            <>
              <p className="text-sm font-semibold">
                {t('dashboard', 'authFailed')}
              </p>
              <p className="mt-2 text-xs leading-6 text-[#687386]">
                {t('dashboard', 'authRetryHelp')}
              </p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="mt-5 rounded-lg bg-[#0862d9] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#0754ba]"
              >
                {t('dashboard', 'retry')}
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div ref={shellRef} dir={direction} className="tk-dashboard-shell min-h-screen bg-[#e0e3e8] text-[#252b38]">
      <header ref={headerRef} className="sticky top-0 z-[100] shadow-sm">
        <div
          dir={direction === 'ltr' ? 'rtl' : 'ltr'}
          className="relative z-[110] flex min-h-[58px] items-center justify-between gap-3 bg-[#0862d9] px-3 text-white sm:px-6"
        >
          <Link
            href="/dashboard"
            dir="ltr"
            className="flex shrink-0 items-center gap-2 text-sm font-bold"
          >
            <img
              src="/logo.png"
              alt="Tookepa"
              className="h-9 w-9 rounded-md object-contain"
            />
            <span>Tookepa</span>
          </Link>

          <div
            dir={direction}
            className="flex flex-row shrink-0 items-center gap-0"
          >
            <Link
              href="/profile"
              dir={direction}
              title={label('حساب کاربری')}
              className="flex min-h-10 shrink-0 items-center gap-2 rounded-lg px-2 text-right"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/30 bg-[#83205e] text-sm font-bold">T</span>
              <span className="hidden text-right text-xs sm:block">
                <span className="block text-right font-bold">{label('حساب کاربری')}</span>
                <span className="mt-0.5 block text-right text-[10px] text-white/70">Tookepa</span>
              </span>
            </Link>

            <LanguageSwitcher />

            <div className="relative flex shrink-0 items-center">
              <button
                type="button"
                aria-label={t('dashboard', 'notifications')}
                title={t('dashboard', 'notifications')}
                aria-expanded={isNotificationsOpen}
                aria-haspopup="true"
                onClick={() => setIsNotificationsOpen((open) => !open)}
                className="flex h-7 w-7 items-center justify-center rounded-full text-white transition hover:bg-white/10"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
                  <path d="M10 21h4" />
                </svg>
              </button>

              {isNotificationsOpen && (
                <>
                  <span
                    aria-hidden="true"
                    className="absolute end-3 top-[calc(100%+4px)] z-[61] h-2 w-2 rotate-45 border-l border-t border-[#d4d8e0] bg-[#eef0f4]"
                  />
                  <div
                    dir={direction}
                    role="status"
                    aria-live="polite"
                    className={`absolute ${direction === 'rtl' ? 'right-0' : 'left-0'} top-full z-[60] mt-2 w-72 max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-md border border-[#d4d8e0] bg-[#eef0f4] p-4 text-[#202633] shadow-md sm:w-80`}
                  >
                    <div className="flex items-center gap-2 border-b border-[#d4d8e0] pb-3">
                      <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-[#0862d9]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
                        <path d="M10 21h4" />
                      </svg>
                      <span className="text-xs font-bold">
                        {t('dashboard', 'notifications')}
                      </span>
                    </div>

                    <div className="flex flex-col items-center px-2 py-6 text-center">
                      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#8791a2]">
                        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v13a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 18.5z" />
                          <path d="M8 9h8M8 13h5" />
                          <path d="m15.5 17 1.5 1.5 3-3" />
                        </svg>
                      </div>
                      <p dir={direction} className="w-full text-center text-xs font-semibold">
                        {t('dashboard', 'noNotifications')}
                      </p>
                      <p dir={direction} className="mt-1 w-full text-center text-[11px] text-[#737d8d]">
                        {t('dashboard', 'notificationsHelp')}
                      </p>
                    </div>
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              aria-label={t('dashboard', 'logout')}
              title={t('dashboard', 'logout')}
              onClick={() => setIsLogoutConfirmOpen(true)}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#ff4545] transition hover:bg-white/10"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2v10" />
                <path d="M5.6 5.6a9 9 0 1 0 12.8 0" />
              </svg>
            </button>

            {isLogoutConfirmOpen && (
              <div
                className="fixed inset-0 z-[100] flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm"
                dir={direction}
              >
                <section
                  role="alertdialog"
                  aria-modal="true"
                  aria-labelledby="logout-dialog-title"
                  aria-describedby="logout-dialog-description"
                  className="w-full max-w-sm rounded-xl border border-[#d4d8e0] bg-white p-5 text-[#252b38] shadow-2xl"
                >
                  <div className="mb-4 flex justify-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-[#e04444]">
                      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M12 2v10" />
                        <path d="M5.6 5.6a9 9 0 1 0 12.8 0" />
                      </svg>
                    </div>
                  </div>

                  <h2
                    id="logout-dialog-title"
                    className="text-center text-sm font-bold"
                  >
                    {t('dashboard', 'logoutConfirmTitle')}
                  </h2>

                  <p
                    id="logout-dialog-description"
                    className="mt-3 text-center text-xs leading-6 text-[#687386]"
                  >
                    {t('dashboard', 'logoutConfirmMessage')}
                  </p>

                  <div className="mt-6 flex items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setIsLogoutConfirmOpen(false);
                        logout();
                        router.replace('/login');
                      }}
                      className="min-w-24 rounded-lg bg-[#0862d9] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#0754ba]"
                    >
                      {t('dashboard', 'logoutYes')}
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsLogoutConfirmOpen(false)}
                      className="min-w-24 rounded-lg border border-[#d4d8e0] bg-white px-4 py-2.5 text-xs font-semibold text-[#303846] transition hover:bg-[#f3f5f8]"
                    >
                      {t('dashboard', 'logoutNo')}
                    </button>
                  </div>
                </section>
              </div>
            )}
          </div>
        </div>

        <div className={`tk-ribbon-workspace${isSubmenuPinned ? ' is-pinned' : ''}`}>
        <nav
          dir={direction}
          aria-label={t('dashboard', 'workspaceSections')}
          className="relative z-10 flex items-stretch gap-0 overflow-x-auto bg-[#0862d9] px-2 pt-2 text-white sm:px-4"
        >
          {RIBBON_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                setOpenRibbonMenu(null);
              }}
              onMouseEnter={() => {
                setActiveTab(tab.id);
                setHoveredTab(tab.id);
                setOpenRibbonMenu(null);
              }}
              onMouseLeave={() => setHoveredTab(null)}
              aria-pressed={activeTab === tab.id && isSubmenuPinned}
              className={`relative inline-flex min-h-[30px] shrink-0 items-center justify-center gap-1 leading-none border-x border-transparent px-3 text-[12px] font-semibold transition sm:px-4 sm:text-sm ${
                (isSubmenuPinned && activeTab === tab.id) || hoveredTab === tab.id
                  ? 'rounded-t-md bg-[#edeef3] text-[#202633]'
                  : 'text-white/95'
              }`}
            >
              <span className="inline-flex h-5 flex-row items-center gap-1">
                <RibbonTabIcon tab={tab.id} />
                <span className="inline-flex h-5 items-center leading-5">{label(tab.label)}</span>
              </span>
            </button>
            ))}
        </nav>
        <div
          ref={submenuRef}
          dir={direction}
          className="tk-ribbon-submenu relative flex min-h-0 items-start gap-1 overflow-x-auto border-b border-[#d8dce4] bg-[#edeef3] m-0 px-2 py-1 sm:px-4"
        >
          {RIBBON_GROUPS[activeTab].map((group) => (
            <section
              key={group.title}
              className={`flex shrink-0 self-start flex-col px-1 ${
                activeTab === 'developer' && group.title === 'تنظیمات عمومی سایت'
                  ? 'w-fit min-w-0'
                  : activeTab === 'developer'
                    ? 'w-fit min-w-0'
                    : 'w-fit min-w-0'
              } ${
                direction === 'rtl' ? 'border-l' : 'border-r'
              } border-[#d4d8e0] last:border-0`}
            >
              <div className="flex items-stretch gap-1">
                {(group.columns ?? (group.commands ?? []).map((command) => ({
                  kind: 'large' as const,
                  command,
                }))).map((column, columnIndex) => {
                  if (column.kind === 'compact') {
                    return (
                      <div key={`compact-${columnIndex}`} className="flex w-fit min-w-0 flex-col gap-0">
{column.commands.map((command, commandIndex) => {
                          const menuKey = `${activeTab}:${group.title}:${command.label}`;
                          const hasOptions = Boolean(command.options?.length);
                          const isMenuOpen = openRibbonMenu === menuKey;

                          return (
                            <div key={command.label} className="relative flex min-w-0">
                              <button
                                type="button"
                                disabled={Boolean(command.disabled && !hasOptions)}
                                aria-haspopup={hasOptions ? 'menu' : undefined}
                                aria-expanded={hasOptions ? isMenuOpen : undefined}
                                onClick={hasOptions ? () => setOpenRibbonMenu(isMenuOpen ? null : menuKey) : undefined}
                                title={label(command.description)}
                                className={`flex w-full min-w-0 items-center gap-0 rounded-md px-2 py-0 text-start text-[11px] font-semibold leading-4 transition sm:text-[12px] ${
                                  command.disabled && !hasOptions
                                    ? 'cursor-not-allowed text-[#9298a3]'
                                    : 'text-[#303846] hover:bg-white hover:text-[#0862d9]'
                                }`}
                              >
                                <span className="flex h-6 w-6 shrink-0 items-center justify-center text-[20px]">
                                  {['⚙', '◈', '✳'][commandIndex % 3]}
                                </span>
                                <span className="min-w-0 flex-1 text-start">{label(command.label)}</span>
                                {hasOptions && (
                                  <svg viewBox="0 0 12 12" className={`h-3 w-3 shrink-0 ${isMenuOpen ? 'rotate-180' : ''}`} fill="currentColor" aria-hidden="true">
                                    <path d="M2 4.25 6 8l4-3.75H2Z" />
                                  </svg>
                                )}
                              </button>
                              {hasOptions && isMenuOpen && (
                                <div dir={direction} role="menu" className="absolute start-0 top-full z-30 mt-1 grid grid-flow-col grid-rows-3 grid-cols-2 gap-1 rounded-md border border-[#d4d8e0] bg-white p-1.5 shadow-md">
                                  {command.options?.map((option) => (
                                    <button key={option.label} type="button" role="menuitem" disabled={option.disabled} className="flex min-h-8 min-w-0 items-center rounded px-2 py-1 text-start text-[11px] leading-4 text-[#9298a3] cursor-not-allowed">
                                      {label(option.label)}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    );
                  }

                  const command = column.command;
                  const className = `flex min-h-[72px] min-w-[76px] flex-col items-center justify-center rounded-md px-1 py-1 text-center transition ${
                    command.disabled
                      ? 'cursor-not-allowed text-[#9298a3]'
                      : 'text-[#303846] hover:text-[#0862d9]'
                  }`;

                  const content = (
                    <>
                      <span className="mb-1 flex h-8 items-center justify-center text-[#596579]">
                        <RibbonCommandIcon label={command.label} size="large" />
                      </span>
                      <span className="text-[11px] font-semibold leading-4 sm:text-[12px]">{label(command.label)}</span>
                    </>
                  );

                  return command.href ? (
                    <Link key={command.label} href={command.href} title={label(command.description)} className={className}>
                      {content}
                    </Link>
                  ) : (
                    <button key={command.label} type="button" disabled={command.disabled} title={label(command.description)} className={className}>
                      {content}
                    </button>
                  );
                })}
              </div>
              <div className="pt-1 text-center text-[10px] font-medium leading-4 text-[#777f8d]">
                {label(group.title)}
              </div>
            </section>
          ))}
          <button
            type="button"
            className="tk-ribbon-pin"
            aria-label={submenuPinLabel}
            title={submenuPinLabel}
            aria-pressed={isSubmenuPinned}
            onClick={() => setIsSubmenuPinned((pinned) => !pinned)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M8 3h8l-1.5 5 3 3v2H6.5v-2l3-3L8 3Z" />
              <path d="M12 13v8" />
            </svg>
          </button>
        </div>
        </div>
      </header>

      <main className="mx-auto min-h-[calc(100vh-223px)] w-full max-w-[1800px] px-4 py-5 sm:px-5 sm:py-6">
        <div className="tk-dashboard-workspace">
          <div className="tk-dashboard-page-content">
            {children}
          </div>
          <aside className="tk-persistent-chat-panel">
            <MessagesWorkspace />
          </aside>
        </div>
      </main>
      {authStatus === 'authorized' && <AccountOnboardingWizard />}
    </div>
  );
}
