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
    /تست عمومی/.test(label) ? 'brain' :
    /دانش‌آموزان|دانشجویان/.test(label) ? 'award' :
    /کارمندان|مدیران/.test(label) ? 'users' :
    /کسب‌وکارها|سازمان‌ها/.test(label) ? 'workflow' :
    /تست تخصصی/.test(label) ? 'shield' :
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
  audience?: 'general' | 'students' | 'employees' | 'organizations';
}

type RibbonColumn =
  | { kind: 'large'; command: RibbonCommand }
  | { kind: 'compact'; commands: RibbonCommand[] }
  | { kind: 'inline'; commands: RibbonCommand[] };

interface RibbonGroup {
  title: string;
  commands?: RibbonCommand[];
  columns?: RibbonColumn[];
}

const MAX_COMPACT_COMMANDS_PER_COLUMN = 3;


function createCompactColumns(commands: RibbonCommand[]): RibbonColumn[] {
  const columns: RibbonColumn[] = [];
  for (let index = 0; index < commands.length; index += MAX_COMPACT_COMMANDS_PER_COLUMN) {
    columns.push({
      kind: 'compact',
      commands: commands.slice(index, index + MAX_COMPACT_COMMANDS_PER_COLUMN),
    });
  }
  return columns;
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
      title: 'آزمون‌ها',
      columns: [
        { kind: 'large', command: { label: 'اسکن جامع', description: 'تحلیل نتایج معتبر قبلی، روندها و پیشنهادهای مبتنی بر شواهد', href: '/assessment/scan' } },
        ...createCompactColumns([
          { label: 'گزارش و نمودار اسکن', description: 'مشاهده گزارش جامع و روند نتایج', href: '/assessment/scan' },
          { label: 'سوابق ارزیابی', description: 'مرور آزمون‌های انجام‌شده و وضعیت آن‌ها', href: '/assessment/scan' },
          { label: 'راهنمای گزارش اسکن', description: 'راهنمای تفسیر مسئولانه نتایج و محدودیت‌های گزارش', disabled: true },
          { label: 'تست عمومی', description: 'آزمون‌های عمومی برای شناخت و رشد فردی', audience: 'general' },
          { label: 'دانش‌آموزان و دانشجویان', description: 'آزمون‌های تحصیلی، یادگیری و انتخاب مسیر', audience: 'students' },
          { label: 'کارمندان و مدیران', description: 'آزمون‌های توسعه شغلی و مهارت‌های حرفه‌ای', audience: 'employees' },
          { label: 'کسب‌وکارها و سازمان‌ها', description: 'ارزیابی تیم، همکاری و توسعه سازمانی', audience: 'organizations' },
          { label: 'تست تخصصی', description: 'آزمون‌های تخصصی در حال آماده‌سازی', disabled: true },
        ]),
      ],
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

for (const groups of Object.values(RIBBON_GROUPS)) {
  for (const group of groups) {
    for (const column of group.columns ?? []) {
      if (column.kind === 'compact' && column.commands.length > MAX_COMPACT_COMMANDS_PER_COLUMN) {
        throw new Error(`Ribbon compact column "${group.title}" exceeds the maximum of ${MAX_COMPACT_COMMANDS_PER_COLUMN} commands.`);
      }
    }
  }
}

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

type AssessmentAudience = 'general' | 'students' | 'employees' | 'organizations';

function AssessmentAudienceCards({ audience, locale, direction }: { audience: AssessmentAudience; locale: string; direction: 'rtl' | 'ltr' }) {
  const copy = {
    fa: {
      generalTitle: 'آزمون‌های عمومی', generalIntro: 'برای شناخت بهتر خود، توانایی‌ها، علایق و مسیر رشد فردی.',
      studentsTitle: 'آزمون‌های دانش‌آموزان و دانشجویان', studentsIntro: 'ابزارهایی برای شناخت توانایی‌ها، سبک یادگیری و انتخاب مسیر تحصیلی.',
      employeesTitle: 'آزمون‌های کارمندان و مدیران', employeesIntro: 'برای توسعه مهارت‌های فردی، حرفه‌ای و مدیریتی در محیط کار.',
      organizationsTitle: 'ارزیابی‌های کسب‌وکارها و سازمان‌ها', organizationsIntro: 'برای شناخت ظرفیت تیم‌ها و برنامه‌ریزی توسعه سازمانی.',
      about: 'درباره آزمون', start: 'شروع آزمون', planned: 'در حال آماده‌سازی', available: 'قابل اجرا', close: 'بستن',
      active: 'آزمون فعال', disabled: 'این آزمون هنوز برای اجرا آماده نشده است.',
      general: [
        ['هوش هیجانی (EQ)', 'شناخت و درک هیجان‌ها و نحوه مدیریت آن‌ها.', 'heart', false],
        ['علایق شغلی (RIASEC)', 'شناخت علایق در شش بُعد هالند و مسیرهای شغلی مرتبط.', 'compass', true],
        ['شخصیت و خودشناسی', 'شناخت الگوهای شخصیتی و ترجیحات فردی.', 'user', false],
        ['هوش و توانایی شناختی (IQ)', 'بررسی استدلال و توانایی‌های شناختی با ابزار معتبر.', 'brain', false],
        ['ارتباطات و مهارت‌های اجتماعی', 'شناخت سبک تعامل، همدلی و مهارت ارتباطی.', 'users', false],
        ['تمرکز و توجه', 'بررسی توجه، تمرکز و برخی کارکردهای اجرایی.', 'focus', false],
        ['بهزیستی و مدیریت استرس', 'شناخت وضعیت بهزیستی و شیوه مواجهه با فشار روانی.', 'leaf', false],
      ],
      students: [
        ['استعداد تحصیلی و انتخاب رشته', 'شناخت زمینه‌های توانمندی و علایق تحصیلی.', 'graduation', false],
        ['سبک یادگیری و مهارت مطالعه', 'شناخت ترجیحات یادگیری و عادت‌های مطالعه.', 'book', false],
        ['حافظه و تمرکز تحصیلی', 'بررسی مهارت‌های مرتبط با یادگیری و توجه.', 'brain', false],
        ['مدیریت امتحان و اضطراب تحصیلی', 'شناخت عوامل فشار در موقعیت‌های ارزیابی.', 'heart', false],
        ['توانایی شناختی و استدلال', 'آشنایی با توانایی‌های استدلالی و شناختی.', 'puzzle', false],
        ['علایق شغلی و مسیر آینده', 'کشف علایق شغلی برای برنامه‌ریزی آینده.', 'compass', true],
      ],
      employees: [
        ['شخصیت و سبک کاری', 'شناخت ترجیحات رفتاری و سبک فعالیت حرفه‌ای.', 'user', false],
        ['مدیریت زمان و بهره‌وری', 'شناخت الگوهای مدیریت زمان و انجام کارها.', 'clock', false],
        ['هوش هیجانی در محیط کار', 'شناخت مهارت‌های هیجانی در تعاملات شغلی.', 'heart', false],
        ['رهبری و تصمیم‌گیری', 'بررسی رویکردهای رهبری و تصمیم‌گیری.', 'flag', false],
        ['کار تیمی و حل تعارض', 'شناخت شیوه همکاری و مواجهه با اختلاف‌نظر.', 'users', false],
        ['فرسودگی شغلی و بازیابی', 'شناخت فشارهای شغلی و الگوهای بازیابی انرژی.', 'leaf', false],
      ],
      organizations: [
        ['ظرفیت و توانمندی تیم', 'نمای کلی ظرفیت‌ها و ترکیب توانمندی‌های تیم.', 'users', false],
        ['سبک همکاری کارکنان', 'شناخت ترجیحات همکاری و تعامل در تیم.', 'handshake', false],
        ['رهبری و اثربخشی مدیران', 'بازخورد توسعه‌ای درباره مهارت‌های مدیریتی.', 'flag', false],
        ['فرهنگ و سلامت سازمانی', 'بررسی تجربه همکاری و فضای سازمان.', 'building', false],
        ['نیازسنجی آموزشی', 'شناسایی حوزه‌های اولویت‌دار برای یادگیری.', 'book', false],
        ['شکاف مهارتی سازمان', 'شناسایی فاصله مهارت‌های موجود و موردنیاز.', 'chart', false],
      ],
    },
    en: {
      generalTitle: 'General assessments', generalIntro: 'Explore your strengths, interests, wellbeing and personal growth.',
      studentsTitle: 'Student assessments', studentsIntro: 'Tools for learning, academic strengths and future pathways.',
      employeesTitle: 'Employee and manager assessments', employeesIntro: 'Explore professional, leadership and workplace skills.',
      organizationsTitle: 'Business and organization assessments', organizationsIntro: 'Understand team capabilities and organizational development needs.',
      about: 'About this test', start: 'Start assessment', planned: 'Coming soon', available: 'Available', close: 'Close',
      active: 'Active assessment', disabled: 'This assessment is not ready to take yet.',
      general: [
        ['Emotional intelligence (EQ)', 'Explore emotional awareness and regulation.', 'heart', false],
        ['Career interests (RIASEC)', 'Explore six Holland interest dimensions and career themes.', 'compass', true],
        ['Personality and self-discovery', 'Explore personality patterns and preferences.', 'user', false],
        ['IQ and cognitive ability', 'Explore reasoning and cognitive abilities with a validated tool.', 'brain', false],
        ['Social and communication skills', 'Explore interaction, empathy and communication.', 'users', false],
        ['Attention and focus', 'Explore attention, focus and executive skills.', 'focus', false],
        ['Wellbeing and stress', 'Explore wellbeing and responses to stress.', 'leaf', false],
      ],
      students: [
        ['Academic aptitude and pathways', 'Explore academic strengths and interests.', 'graduation', false],
        ['Learning style and study skills', 'Explore learning preferences and study habits.', 'book', false],
        ['Memory and academic focus', 'Explore learning-related memory and attention.', 'brain', false],
        ['Exam stress and anxiety', 'Explore responses to assessment pressure.', 'heart', false],
        ['Cognitive reasoning', 'Explore reasoning and cognitive abilities.', 'puzzle', false],
        ['Career interests and future pathways', 'Explore career interests for future planning.', 'compass', true],
      ],
      employees: [
        ['Personality and work style', 'Explore professional behavior and work preferences.', 'user', false],
        ['Time management and productivity', 'Explore time-management and work patterns.', 'clock', false],
        ['Emotional intelligence at work', 'Explore emotional skills in workplace interactions.', 'heart', false],
        ['Leadership and decision-making', 'Explore leadership and decision approaches.', 'flag', false],
        ['Teamwork and conflict resolution', 'Explore collaboration and conflict approaches.', 'users', false],
        ['Burnout and recovery', 'Explore workplace strain and recovery patterns.', 'leaf', false],
      ],
      organizations: [
        ['Team capability profile', 'Understand team strengths and capability mix.', 'users', false],
        ['Employee collaboration', 'Explore collaboration and interaction preferences.', 'handshake', false],
        ['Leadership effectiveness', 'Developmental feedback on leadership skills.', 'flag', false],
        ['Organizational culture and wellbeing', 'Explore collaboration climate and organizational experience.', 'building', false],
        ['Learning needs analysis', 'Identify priority areas for learning and development.', 'book', false],
        ['Organizational skills gap', 'Identify gaps between current and required skills.', 'chart', false],
      ],
    },
    ar: {
      generalTitle: 'الاختبارات العامة', generalIntro: 'اكتشف قدراتك واهتماماتك ورفاهك ومسارات نموك.',
      studentsTitle: 'اختبارات الطلاب', studentsIntro: 'أدوات للتعلم والقدرات الدراسية واختيار المسار المستقبلي.',
      employeesTitle: 'اختبارات الموظفين والمديرين', employeesIntro: 'استكشف المهارات المهنية والقيادية ومهارات العمل.',
      organizationsTitle: 'اختبارات الشركات والمؤسسات', organizationsIntro: 'افهم قدرات الفرق واحتياجات التطوير المؤسسي.',
      about: 'حول الاختبار', start: 'ابدأ الاختبار', planned: 'قريباً', available: 'متاح', close: 'إغلاق',
      active: 'اختبار نشط', disabled: 'هذا الاختبار غير جاهز للتنفيذ بعد.',
      general: [
        ['الذكاء العاطفي (EQ)', 'استكشف الوعي بالعواطف وتنظيمها.', 'heart', false],
        ['الميول المهنية (RIASEC)', 'استكشف أبعاد هولاند الستة والميول المهنية.', 'compass', true],
        ['الشخصية واكتشاف الذات', 'استكشف أنماط الشخصية والتفضيلات.', 'user', false],
        ['الذكاء والقدرات المعرفية (IQ)', 'استكشف الاستدلال والقدرات المعرفية بأداة موثوقة.', 'brain', false],
        ['التواصل والمهارات الاجتماعية', 'استكشف التفاعل والتعاطف والتواصل.', 'users', false],
        ['الانتباه والتركيز', 'استكشف الانتباه والتركيز والوظائف التنفيذية.', 'focus', false],
        ['الرفاه وإدارة التوتر', 'استكشف الرفاه وأساليب التعامل مع الضغط.', 'leaf', false],
      ],
      students: [
        ['الاستعداد الأكاديمي والتخصص', 'استكشف القدرات والاهتمامات الدراسية.', 'graduation', false],
        ['أسلوب التعلم ومهارات الدراسة', 'استكشف تفضيلات التعلم وعادات الدراسة.', 'book', false],
        ['الذاكرة والتركيز الدراسي', 'استكشف الذاكرة والانتباه المرتبطين بالتعلم.', 'brain', false],
        ['قلق الاختبارات', 'استكشف الاستجابة لضغوط التقييم.', 'heart', false],
        ['الاستدلال المعرفي', 'استكشف مهارات الاستدلال والقدرات المعرفية.', 'puzzle', false],
        ['الميول المهنية والمسار المستقبلي', 'اكتشف الميول المهنية للتخطيط للمستقبل.', 'compass', true],
      ],
      employees: [
        ['الشخصية وأسلوب العمل', 'استكشف السلوك المهني وتفضيلات العمل.', 'user', false],
        ['إدارة الوقت والإنتاجية', 'استكشف أنماط إدارة الوقت والعمل.', 'clock', false],
        ['الذكاء العاطفي في العمل', 'استكشف المهارات العاطفية في بيئة العمل.', 'heart', false],
        ['القيادة واتخاذ القرار', 'استكشف أساليب القيادة واتخاذ القرار.', 'flag', false],
        ['العمل الجماعي وحل النزاعات', 'استكشف التعاون والتعامل مع الخلاف.', 'users', false],
        ['الاحتراق الوظيفي والتعافي', 'استكشف ضغوط العمل وأنماط استعادة الطاقة.', 'leaf', false],
      ],
      organizations: [
        ['قدرات الفريق', 'افهم نقاط القوة ومزيج قدرات الفريق.', 'users', false],
        ['تعاون الموظفين', 'استكشف تفضيلات التعاون والتفاعل.', 'handshake', false],
        ['فاعلية القيادة', 'تغذية راجعة تطويرية حول مهارات القيادة.', 'flag', false],
        ['الثقافة والرفاه المؤسسي', 'استكشف مناخ التعاون وتجربة العمل.', 'building', false],
        ['تحليل الاحتياجات التدريبية', 'حدد أولويات التعلم والتطوير.', 'book', false],
        ['فجوة المهارات المؤسسية', 'حدد الفجوات بين المهارات الحالية والمطلوبة.', 'chart', false],
      ],
    },
    zh: {
      generalTitle: '通用测评', generalIntro: '了解自身优势、兴趣、幸福感与个人成长方向。',
      studentsTitle: '学生测评', studentsIntro: '探索学习能力、学业优势与未来发展方向。',
      employeesTitle: '员工与管理者测评', employeesIntro: '了解职业能力、领导力与职场技能。',
      organizationsTitle: '企业与组织测评', organizationsIntro: '了解团队能力与组织发展需求。',
      about: '测评介绍', start: '开始测评', planned: '筹备中', available: '可参与', close: '关闭',
      active: '当前可用', disabled: '此测评目前尚未开放。',
      general: [
        ['情绪智力（EQ）', '了解情绪觉察与情绪管理能力。', 'heart', false],
        ['职业兴趣（RIASEC）', '探索霍兰德六种兴趣维度与职业主题。', 'compass', true],
        ['人格与自我探索', '了解人格模式与个人偏好。', 'user', false],
        ['智力与认知能力（IQ）', '通过经过验证的工具探索推理与认知能力。', 'brain', false],
        ['社交与沟通能力', '了解互动、共情与沟通方式。', 'users', false],
        ['注意力与专注力', '了解注意力、专注力与执行能力。', 'focus', false],
        ['幸福感与压力管理', '了解幸福感及应对压力的方式。', 'leaf', false],
      ],
      students: [
        ['学业能力与专业选择', '探索学业优势与兴趣。', 'graduation', false],
        ['学习方式与学习技能', '了解学习偏好与学习习惯。', 'book', false],
        ['记忆与学习专注', '了解与学习相关的记忆和注意力。', 'brain', false],
        ['考试压力与焦虑', '了解面对测评压力时的反应。', 'heart', false],
        ['认知推理能力', '探索推理与认知能力。', 'puzzle', false],
        ['职业兴趣与未来方向', '探索职业兴趣并规划未来。', 'compass', true],
      ],
      employees: [
        ['人格与工作风格', '了解职业行为模式与工作偏好。', 'user', false],
        ['时间管理与效率', '了解时间管理与工作模式。', 'clock', false],
        ['职场情绪智力', '了解职场互动中的情绪技能。', 'heart', false],
        ['领导力与决策', '探索领导方式与决策风格。', 'flag', false],
        ['团队合作与冲突解决', '了解协作与处理分歧的方式。', 'users', false],
        ['职业倦怠与恢复', '了解工作压力与精力恢复模式。', 'leaf', false],
      ],
      organizations: [
        ['团队能力画像', '了解团队优势与能力组合。', 'users', false],
        ['员工协作方式', '了解协作与互动偏好。', 'handshake', false],
        ['领导效能', '提供领导技能方面的发展性反馈。', 'flag', false],
        ['组织文化与福祉', '了解协作氛围与组织体验。', 'building', false],
        ['培训需求分析', '识别学习与发展的优先领域。', 'book', false],
        ['组织技能差距', '识别现有技能与所需技能之间的差距。', 'chart', false],
      ],
    },
  } as const;
  const words = copy[locale as keyof typeof copy] ?? copy.en;
  const title = audience === 'general' ? words.generalTitle : audience === 'students' ? words.studentsTitle : audience === 'employees' ? words.employeesTitle : words.organizationsTitle;
  const intro = audience === 'general' ? words.generalIntro : audience === 'students' ? words.studentsIntro : audience === 'employees' ? words.employeesIntro : words.organizationsIntro;
  const items = words[audience];
  const [selectedTest, setSelectedTest] = useState<{ name: string; description: string; active: boolean } | null>(null);
  const icons: Record<string, string> = { heart: '♡', compass: '⌖', user: '◉', brain: '✧', users: '♧', focus: '◎', leaf: '❋', graduation: '⌂', book: '▤', puzzle: '◇', clock: '◷', flag: '⚑', handshake: '⌘', building: '▦', chart: '▥' };

  return (
    <section dir={direction} aria-labelledby="assessment-audience-title" className="mb-6 rounded-3xl border border-white/10 bg-gradient-to-br from-[#211a3d] via-[#30234e] to-[#452343] p-5 shadow-[0_18px_50px_rgba(20,12,40,0.2)] sm:p-7">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 id="assessment-audience-title" className="mt-2 text-xl font-bold text-white sm:text-2xl">{title}</h1>
          <p className="mt-2 max-w-2xl text-sm leading-7 text-white/65">{intro}</p>
        </div>
        <span className="rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 text-[11px] text-white/55">{items.length} {locale === 'fa' ? 'آزمون' : locale === 'ar' ? 'اختبارات' : locale === 'zh' ? '项测评' : 'assessments'}</span>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {items.map(([name, description, icon, active]) => (
          <article key={name} className={'group flex min-h-48 flex-col rounded-2xl border p-4 transition ' + (active ? 'border-[#a78bfa]/35 bg-white/[0.085] hover:-translate-y-0.5 hover:border-[#c4b5fd]/60' : 'border-white/[0.09] bg-black/10')}>
            <div className="flex items-start justify-between gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#39296a] to-[#83205e] text-xl text-white shadow-sm">{icons[icon]}</span>
              <span className={'rounded-full px-2.5 py-1 text-[10px] font-semibold ' + (active ? 'bg-emerald-300/10 text-emerald-200' : 'bg-white/[0.06] text-white/40')}>{active ? words.available : words.planned}</span>
            </div>
            <h2 className="mt-4 text-sm font-semibold text-white">{name}</h2>
            <p className="mt-2 flex-1 text-xs leading-6 text-white/55">{description}</p>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] pt-3">
              <button type="button" onClick={() => setSelectedTest({ name, description, active })} className="text-xs font-semibold text-white/65 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c4b5fd]">{words.about}</button>
              {active ? (
                <Link href="/assessment" className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#39296a] to-[#83205e] px-4 py-2 text-xs font-semibold text-white transition hover:opacity-90">{words.start}<span aria-hidden="true">{direction === 'rtl' ? '←' : '→'}</span></Link>
              ) : (
                <span className="text-[10px] text-white/35">{words.planned}</span>
              )}
            </div>
          </article>
        ))}
      </div>
      {selectedTest && (
        <div className="fixed inset-0 z-[160] flex items-center justify-center bg-[#100b20]/75 p-4 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedTest(null); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="assessment-test-details-title" className="w-full max-w-lg rounded-2xl border border-white/15 bg-[#211a3d] p-6 text-white shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="text-[10px] font-semibold text-white/45">{words.about}</span>
                <h2 id="assessment-test-details-title" className="mt-2 text-lg font-bold">{selectedTest.name}</h2>
              </div>
              <button type="button" aria-label={words.close} onClick={() => setSelectedTest(null)} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-white/70 transition hover:bg-white/15">×</button>
            </div>
            <p className="mt-4 text-sm leading-7 text-white/65">{selectedTest.description}</p>
            <div className="mt-5 rounded-xl border border-white/10 bg-white/[0.04] p-3 text-xs leading-6 text-white/55">
              {selectedTest.active ? words.active : words.disabled}
            </div>
            <div className="mt-6 flex flex-wrap justify-end gap-2">
              <button type="button" onClick={() => setSelectedTest(null)} className="rounded-full border border-white/15 px-4 py-2 text-xs font-semibold text-white/70 transition hover:bg-white/10">{words.close}</button>
              {selectedTest.active && <Link href="/assessment" onClick={() => setSelectedTest(null)} className="rounded-full bg-gradient-to-r from-[#39296a] to-[#83205e] px-4 py-2 text-xs font-semibold text-white">{words.start}</Link>}
            </div>
          </section>
        </div>
      )}
    </section>
  );
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { locale, direction, t } = useLocale();
  const [activeTab, setActiveTab] = useState<RibbonTab>('profile');
  const [selectedAssessmentAudience, setSelectedAssessmentAudience] = useState<'general' | 'students' | 'employees' | 'organizations' | null>(null);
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
      'اسکن جامع': 'Comprehensive Scan', 'تست‌های عمومی': 'General Assessments',
      'دانش‌آموزان و دانشجویان': 'School & University Students', 'کارمندان و مدیران': 'Employees & Managers',
      'کسب‌وکارها و سازمان‌ها': 'Businesses & Organizations', 'سایر آزمون‌ها': 'Other Assessments',
      'گزارش و نمودار اسکن': 'Scan Report & Charts', 'سوابق ارزیابی': 'Assessment History',
      'راهنمای گزارش اسکن': 'Scan Report Guide',
      'آزمون علایق شغلی توکپا RIASEC': 'Tookepa RIASEC Career Interest Test',
      'شخصیت و خودشناسی': 'Personality & Self-Discovery', 'هوش هیجانی EQ': 'Emotional Intelligence (EQ)',
      'ارتباطات و مهارت‌های اجتماعی': 'Communication & Social Skills', 'تمرکز و توجه': 'Focus & Attention',
      'بهزیستی و مدیریت استرس': 'Wellbeing & Stress Management', 'استعداد تحصیلی و انتخاب رشته': 'Academic Aptitude & Study-Track Choice',
      'سبک یادگیری و مهارت مطالعه': 'Learning Style & Study Skills', 'حافظه و تمرکز تحصیلی': 'Academic Memory & Focus',
      'مدیریت امتحان و اضطراب تحصیلی': 'Exam Management & Academic Anxiety', 'استعداد و مسیر شغلی': 'Aptitude & Career Path',
      'توانایی شناختی و استدلال': 'Cognitive Ability & Reasoning', 'سبک کاری و شخصیت حرفه‌ای': 'Work Style & Professional Profile',
      'مدیریت زمان و بهره‌وری': 'Time Management & Productivity', 'هوش هیجانی در محیط کار': 'Workplace Emotional Intelligence',
      'رهبری و تصمیم‌گیری': 'Leadership & Decision-Making', 'کار تیمی و حل تعارض': 'Teamwork & Conflict Resolution',
      'فرسودگی شغلی و بازیابی': 'Occupational Burnout & Recovery', 'ظرفیت و ترکیب توانمندی تیم': 'Team Capacity & Capability Mix',
      'سبک همکاری کارکنان': 'Employee Collaboration Styles', 'رهبری و اثربخشی مدیران': 'Leadership & Manager Effectiveness',
      'فرهنگ و سلامت سازمانی': 'Organizational Culture & Health', 'نیازسنجی آموزشی': 'Training Needs Analysis',
      'شکاف مهارتی سازمان': 'Organizational Skills Gap', 'هوش و توانایی شناختی': 'Intelligence & Cognitive Ability',
      'هیجان و سلامت روان': 'Emotional Wellbeing & Mental Health', 'غربالگری سلامت روان': 'Mental Health Screening',
      'حافظه و یادگیری': 'Memory & Learning', 'توجه و عملکرد اجرایی': 'Attention & Executive Function',
      'اضطراب و ترس‌ها': 'Anxiety & Fears', 'خواب، انرژی و بازیابی': 'Sleep, Energy & Recovery',
      'استرس و فرسودگی': 'Stress & Burnout', 'روابط و تعامل نزدیک': 'Relationships & Close Interaction',
      'مهارت‌های حرفه‌ای': 'Professional Skills', 'خلاقیت و تفکر': 'Creativity & Thinking',
      'انگیزه و بهره‌وری': 'Motivation & Productivity', 'تفاوت‌های عصب‌شناختی': 'Neurodiversity',
      'غربالگری‌های تخصصی': 'Specialized Screening', 'سبک زندگی و بهزیستی': 'Lifestyle & Wellbeing',
      'ارزش‌ها و علایق شخصی': 'Personal Values & Interests', 'ابزارهای رسمی O*NET': 'Official O*NET Tools',
      'رشد فردی و تاب‌آوری': 'Personal Growth & Resilience',
      'تحلیل نتایج معتبر قبلی، روندها و پیشنهادهای مبتنی بر شواهد': 'Analyze validated previous results, trends and evidence-based next steps',
      'مشاهده گزارش جامع و روند نتایج': 'View the comprehensive report and result trends',
      'مرور آزمون‌های انجام‌شده و وضعیت آن‌ها': 'Review completed assessments and their status',
      'تنها آزمون فعال این نسخه؛ شناخت علایق در شش بُعد هالند': 'The only active assessment in this release; explore interests across Holland’s six dimensions',
      'ابزارهای شخصیت تا تکمیل اعتبارسنجی و مجوز غیرفعال‌اند': 'Personality instruments remain disabled pending validation and licensing',
      'در انتظار انتخاب ابزار معتبر، ترجمه و مدل نمره‌گذاری': 'Pending selection of a validated instrument, translation and scoring model',
      'در انتظار ابزار معتبر و هنجارهای متناسب با گروه هدف': 'Pending a validated instrument and norms for the target population',
      'در انتظار ابزار معتبر و تعیین دامنه سنی': 'Pending a validated instrument and defined age range',
      'غربالگری‌ها تا تأیید مجوز و پروتکل ایمنی غیرفعال‌اند': 'Screeners remain disabled until licensing and safety protocols are approved',
      'ابزار راهنمای تحصیلی؛ طراحی و هنجاریابی هنوز کامل نیست': 'Academic guidance instrument; design and norming are not complete',
      'در انتظار تعریف ابزار معتبر و گزارش توسعه‌ای': 'Pending a validated instrument and developmental report',
      'نیازمند تکلیف معتبر و هنجارهای سنی': 'Requires validated tasks and age norms',
      'نیازمند ابزار معتبر و مسیر پشتیبانی مناسب سن': 'Requires a validated instrument and age-appropriate support pathway',
      'RIASEC فعال در بخش تست‌های عمومی؛ سایر ابزارها غیرفعال‌اند': 'RIASEC is active under General Assessments; other instruments remain disabled',
      'تا انتخاب آزمون معتبر و هنجار مناسب غیرفعال است': 'Disabled until a validated test and appropriate norms are selected',
      'بازخورد توسعه‌ای؛ نیازمند ابزار معتبر و مجاز': 'Developmental feedback; a validated and licensed instrument is required',
      'در انتظار طراحی و اعتبارسنجی ابزار': 'Instrument design and validation pending',
      'در انتظار نسخه معتبر و هنجارهای شغلی': 'Pending a validated form and occupational norms',
      'برای توسعه فردی؛ نه معیار قطعی استخدام یا ارتقا': 'For professional development, not a definitive hiring or promotion criterion',
      'در انتظار ابزار معتبر و شیوه تفسیر مسئولانه': 'Pending a validated instrument and responsible interpretation method',
      'غربالگری تا تأیید مجوز و مسیر ارجاع غیرفعال است': 'Screening remains disabled until licensing and referral pathways are approved',
      'نیازمند مدل ارزیابی تیمی و گزارش تجمیعی': 'Requires a team assessment model and aggregated reporting',
      'نیازمند ابزار معتبر و کنترل دسترسی مبتنی بر رضایت': 'Requires a validated instrument and consent-based access controls',
      'بازخورد توسعه‌ای؛ نه تصمیم خودکار استخدامی': 'Developmental feedback; not an automated hiring decision',
      'نیازمند روش‌شناسی معتبر و گزارش ناشناس/تجمیعی': 'Requires validated methodology and anonymous/aggregated reporting',
      'نیازمند چارچوب شایستگی و اعتبارسنجی': 'Requires a competency framework and validation',
      'نیازمند مدل مهارت، شواهد عملکرد و گزارش تجمیعی': 'Requires a skills model, performance evidence and aggregated reporting',
      'خانواده آزمون در انتظار ابزار، نمره‌گذاری و هنجار معتبر': 'Assessment family pending an instrument, scoring and validated norms',
      'ابزارهای این خانواده هنوز برای اجرا تأیید نشده‌اند': 'Instruments in this family are not yet approved for use',
      'غربالگری تشخیص نیست؛ نیازمند بازبینی بالینی و ایمنی': 'Screening is not diagnosis; clinical and safety review is required',
      'در انتظار طراحی و هنجاریابی': 'Design and norming pending',
      'در انتظار ابزار معتبر و تطبیق سنی': 'Pending a validated instrument and age adaptation',
      'غربالگری تا تکمیل مجوز و مسیر ارجاع غیرفعال است': 'Screening disabled until licensing and referral pathways are complete',
      'در انتظار ابزار معتبر و بررسی مجوز': 'Pending a validated instrument and licensing review',
      'در انتظار انتخاب نسخه و تأیید حقوق استفاده': 'Pending form selection and usage-rights approval',
      'در انتظار ابزار و تفسیر علمی': 'Pending an instrument and scientific interpretation',
      'در انتظار ابزار معتبر و چارچوب شایستگی': 'Pending a validated instrument and competency framework',
      'در انتظار تکلیف و معیار نمره‌گذاری معتبر': 'Pending validated tasks and scoring criteria',
      'در انتظار طراحی و اعتبارسنجی': 'Design and validation pending',
      'غربالگری تخصصی؛ نیازمند نسخه مجاز و مسیر ارجاع': 'Specialized screening; licensed form and referral pathway required',
      'انتشار منوط به پروتکل ایمنی و متخصص مسئول': 'Release requires a safety protocol and responsible specialist',
      'در انتظار تعریف شاخص و ابزار معتبر': 'Pending defined indicators and a validated instrument',
      'در انتظار ابزار معتبر و شیوه گزارش': 'Pending a validated instrument and reporting method',
      'اتصال رسمی و بررسی مجوز هنوز تکمیل نشده است': 'Official integration and licensing review are not complete',
      'در انتظار انتخاب نسخه و اعتبارسنجی': 'Pending form selection and validation',
    },
    ar: {
      'اسکن جامع': 'الفحص الشامل', 'تست‌های عمومی': 'التقييمات العامة',
      'دانش‌آموزان و دانشجویان': 'طلاب المدارس والجامعات', 'کارمندان و مدیران': 'الموظفون والمديرون',
      'کسب‌وکارها و سازمان‌ها': 'الشركات والمؤسسات', 'سایر آزمون‌ها': 'تقييمات أخرى',
      'گزارش و نمودار اسکن': 'تقرير الفحص والرسوم البيانية', 'سوابق ارزیابی': 'سجل التقييمات',
      'راهنمای گزارش اسکن': 'دليل تقرير الفحص',
      'آزمون علایق شغلی توکپا RIASEC': 'اختبار توكبا للاهتمامات المهنية RIASEC',
      'شخصیت و خودشناسی': 'الشخصية واكتشاف الذات', 'هوش هیجانی EQ': 'الذكاء العاطفي EQ',
      'ارتباطات و مهارت‌های اجتماعی': 'التواصل والمهارات الاجتماعية', 'تمرکز و توجه': 'التركيز والانتباه',
      'بهزیستی و مدیریت استرس': 'الرفاه وإدارة التوتر', 'استعداد تحصیلی و انتخاب رشته': 'الاستعداد الأكاديمي واختيار التخصص',
      'سبک یادگیری و مهارت مطالعه': 'أسلوب التعلم ومهارات الدراسة', 'حافظه و تمرکز تحصیلی': 'الذاكرة والتركيز الدراسي',
      'مدیریت امتحان و اضطراب تحصیلی': 'إدارة الامتحانات وقلق الدراسة', 'استعداد و مسیر شغلی': 'الاستعداد والمسار المهني',
      'توانایی شناختی و استدلال': 'القدرات المعرفية والاستدلال', 'سبک کاری و شخصیت حرفه‌ای': 'أسلوب العمل والشخصية المهنية',
      'مدیریت زمان و بهره‌وری': 'إدارة الوقت والإنتاجية', 'هوش هیجانی در محیط کار': 'الذكاء العاطفي في العمل',
      'رهبری و تصمیم‌گیری': 'القيادة واتخاذ القرار', 'کار تیمی و حل تعارض': 'العمل الجماعي وحل النزاعات',
      'فرسودگی شغلی و بازیابی': 'الإنهاك المهني والتعافي', 'ظرفیت و ترکیب توانمندی تیم': 'قدرات الفريق ومزيج المهارات',
      'سبک همکاری کارکنان': 'أنماط تعاون الموظفين', 'رهبری و اثربخشی مدیران': 'القيادة وفعالية المديرين',
      'فرهنگ و سلامت سازمانی': 'الثقافة والصحة التنظيمية', 'نیازسنجی آموزشی': 'تحليل الاحتياجات التدريبية',
      'شکاف مهارتی سازمان': 'فجوة المهارات المؤسسية', 'هوش و توانایی شناختی': 'الذكاء والقدرات المعرفية',
      'هیجان و سلامت روان': 'الرفاه العاطفي والصحة النفسية', 'غربالگری سلامت روان': 'فحص الصحة النفسية',
      'حافظه و یادگیری': 'الذاكرة والتعلم', 'توجه و عملکرد اجرایی': 'الانتباه والوظائف التنفيذية',
      'اضطراب و ترس‌ها': 'القلق والمخاوف', 'خواب، انرژی و بازیابی': 'النوم والطاقة والتعافي',
      'استرس و فرسودگی': 'التوتر والإنهاك', 'روابط و تعامل نزدیک': 'العلاقات والتفاعل الوثيق',
      'مهارت‌های حرفه‌ای': 'المهارات المهنية', 'خلاقیت و تفکر': 'الإبداع والتفكير',
      'انگیزه و بهره‌وری': 'الدافعية والإنتاجية', 'تفاوت‌های عصب‌شناختی': 'التنوع العصبي',
      'غربالگری‌های تخصصی': 'الفحوصات المتخصصة', 'سبک زندگی و بهزیستی': 'نمط الحياة والرفاه',
      'ارزش‌ها و علایق شخصی': 'القيم والاهتمامات الشخصية', 'ابزارهای رسمی O*NET': 'أدوات O*NET الرسمية',
      'رشد فردی و تاب‌آوری': 'النمو الشخصي والمرونة النفسية',
    },
    zh: {
      'اسکن جامع': '综合扫描', 'تست‌های عمومی': '通用测评',
      'دانش‌آموزان و دانشجویان': '中小学生与大学生', 'کارمندان و مدیران': '员工与管理者',
      'کسب‌وکارها و سازمان‌ها': '企业与组织', 'سایر آزمون‌ها': '其他测评',
      'گزارش و نمودار اسکن': '扫描报告与图表', 'سوابق ارزیابی': '测评记录',
      'راهنمای گزارش اسکن': '扫描报告指南',
      'آزمون علایق شغلی توکپا RIASEC': 'Tookepa RIASEC 职业兴趣测评',
      'شخصیت و خودشناسی': '人格与自我认知', 'هوش هیجانی EQ': '情绪智力 EQ',
      'ارتباطات و مهارت‌های اجتماعی': '沟通与社交技能', 'تمرکز و توجه': '专注与注意力',
      'بهزیستی و مدیریت استرس': '身心健康与压力管理', 'استعداد تحصیلی و انتخاب رشته': '学业能力与专业选择',
      'سبک یادگیری و مهارت مطالعه': '学习风格与学习技能', 'حافظه و تمرکز تحصیلی': '学习记忆与专注力',
      'مدیریت امتحان و اضطراب تحصیلی': '考试管理与学业焦虑', 'استعداد و مسیر شغلی': '职业兴趣与发展路径',
      'توانایی شناختی و استدلال': '认知能力与推理', 'سبک کاری و شخصیت حرفه‌ای': '工作风格与职业特征',
      'مدیریت زمان و بهره‌وری': '时间管理与效率', 'هوش هیجانی در محیط کار': '职场情绪智力',
      'رهبری و تصمیم‌گیری': '领导力与决策', 'کار تیمی و حل تعارض': '团队合作与冲突解决',
      'فرسودگی شغلی و بازیابی': '职业倦怠与恢复', 'ظرفیت و ترکیب توانمندی تیم': '团队能力与技能组合',
      'سبک همکاری کارکنان': '员工协作风格', 'رهبری و اثربخشی مدیران': '领导力与管理效能',
      'فرهنگ و سلامت سازمانی': '组织文化与健康', 'نیازسنجی آموزشی': '培训需求分析',
      'شکاف مهارتی سازمان': '组织技能差距', 'هوش و توانایی شناختی': '智力与认知能力',
      'هیجان و سلامت روان': '情绪健康与心理健康', 'غربالگری سلامت روان': '心理健康筛查',
      'حافظه و یادگیری': '记忆与学习', 'توجه و عملکرد اجرایی': '注意力与执行功能',
      'اضطراب و ترس‌ها': '焦虑与恐惧', 'خواب، انرژی و بازیابی': '睡眠、精力与恢复',
      'استرس و فرسودگی': '压力与倦怠', 'روابط و تعامل نزدیک': '关系与亲密互动',
      'مهارت‌های حرفه‌ای': '职业技能', 'خلاقیت و تفکر': '创造力与思维',
      'انگیزه و بهره‌وری': '动机与效率', 'تفاوت‌های عصب‌شناختی': '神经多样性',
      'غربالگری‌های تخصصی': '专项筛查', 'سبک زندگی و بهزیستی': '生活方式与身心健康',
      'ارزش‌ها و علایق شخصی': '个人价值观与兴趣', 'ابزارهای رسمی O*NET': 'O*NET 官方工具',
      'رشد فردی و تاب‌آوری': '个人成长与心理韧性',
    },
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
    const audienceLabels: Record<string, Record<string, string>> = {
      fa: { 'تست عمومی': 'تست عمومی', 'دانش‌آموزان و دانشجویان': 'دانش‌آموزان و دانشجویان', 'کارمندان و مدیران': 'کارمندان و مدیران', 'کسب‌وکارها و سازمان‌ها': 'کسب‌وکارها و سازمان‌ها', 'تست تخصصی': 'تست تخصصی' },
      en: { 'تست عمومی': 'General', 'دانش‌آموزان و دانشجویان': 'Students', 'کارمندان و مدیران': 'Employees & managers', 'کسب‌وکارها و سازمان‌ها': 'Businesses & organizations', 'تست تخصصی': 'Specialized tests' },
      ar: { 'تست عمومی': 'الاختبارات العامة', 'دانش‌آموزان و دانشجویان': 'الطلاب والجامعات', 'کارمندان و مدیران': 'الموظفون والمديرون', 'کسب‌وکارها و سازمان‌ها': 'الشركات والمؤسسات', 'تست تخصصی': 'اختبارات متخصصة' },
      zh: { 'تست عمومی': '通用测评', 'دانش‌آموزان و دانشجویان': '学生测评', 'کارمندان و مدیران': '员工与管理者', 'کسب‌وکارها و سازمان‌ها': '企业与组织', 'تست تخصصی': '专业测评' },
    };
    if (audienceLabels[locale]?.[value]) return audienceLabels[locale][value];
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
              className={`flex min-h-[72px] shrink-0 self-start flex-col px-1 ${
                activeTab === 'developer' && group.title === 'تنظیمات عمومی سایت'
                  ? 'w-fit min-w-0'
                  : activeTab === 'developer'
                    ? 'w-fit min-w-0'
                    : 'w-fit min-w-0'
              } ${
                'tk-ribbon-separator tk-ribbon-separator--group'
              } last:border-0`}
            >
              <div className="flex min-h-[72px] items-stretch gap-1">
                {(group.columns ?? (group.commands ?? []).map((command) => ({
                  kind: 'large' as const,
                  command,
                }))).map((column, columnIndex) => {
                  if (column.kind === 'inline') {
                    return (
                      <div key={`inline-${columnIndex}`} className="flex min-w-max flex-row items-center gap-1 px-1">
                        {column.commands.map((command) => {
                          const isSelected = command.audience
                            ? selectedAssessmentAudience === command.audience
                            : false;
                          const buttonClass = `inline-flex min-h-9 shrink-0 items-center justify-center gap-1.5 rounded-md border px-2.5 py-1 text-center text-[11px] font-semibold leading-4 transition sm:px-3 sm:text-xs ${
                            command.disabled
                              ? 'cursor-not-allowed border-[#d8dce4] bg-[#e5e7ec] text-[#9298a3]'
                              : isSelected
                                ? 'border-[#39296a]/25 bg-white text-[#39296a] shadow-sm'
                                : 'border-transparent bg-transparent text-[#303846] hover:border-[#d8dce4] hover:bg-white hover:text-[#0862d9]'
                          }`;
                          const content = (
                            <>
                              <RibbonCommandIcon label={command.label} />
                              <span>{label(command.label)}</span>
                            </>
                          );
                          if (command.audience) {
                            return (
                              <button
                                key={command.label}
                                type="button"
                                aria-pressed={isSelected}
                                onClick={() => {
                                  setSelectedAssessmentAudience(command.audience ?? null);
                                  setActiveTab('tests');
                                  if (pathname !== '/dashboard') router.push('/dashboard');
                                }}
                                title={label(command.description)}
                                className={buttonClass}
                              >
                                {content}
                              </button>
                            );
                          }
                          return (
                            <button
                              key={command.label}
                              type="button"
                              disabled={command.disabled}
                              title={label(command.description)}
                              className={buttonClass}
                            >
                              {content}
                            </button>
                          );
                        })}
                      </div>
                    );
                  }

                  if (column.kind === 'compact') {
                    const separatesAudienceFromAssessment = activeTab === 'tests' && group.title === 'آزمون‌ها' && columnIndex === 2;
                    return (
                      <div
                        key={`compact-${columnIndex}`}
                        className={`flex w-fit min-w-0 self-stretch flex-col gap-0 ${
                          separatesAudienceFromAssessment
                            ? 'tk-ribbon-separator tk-ribbon-separator--column'
                            : ''
                        }`}
                      >
                        {activeTab === 'tests' && group.title === 'آزمون‌ها' && columnIndex === 1 && (
                          <div className="mb-1 px-2 text-center text-[10px] font-semibold leading-4 text-[#777f8d]">
                            {label('اسکن')}
                          </div>
                        )}
                        {column.commands.map((command, commandIndex) => {
                          const menuKey = `${activeTab}:${group.title}:${command.label}`;
                          const hasOptions = Boolean(command.options?.length);
                          const isMenuOpen = openRibbonMenu === menuKey;
                          const isSelected = command.audience
                            ? selectedAssessmentAudience === command.audience
                            : false;

                          return (
                            <div key={command.label} className="relative flex min-w-0">
                              <button
                                type="button"
                                disabled={Boolean(command.disabled && !hasOptions)}
                                aria-pressed={command.audience ? isSelected : undefined}
                                aria-haspopup={hasOptions ? 'menu' : undefined}
                                aria-expanded={hasOptions ? isMenuOpen : undefined}
                                onClick={
                                  command.audience
                                    ? () => {
                                        setSelectedAssessmentAudience(command.audience ?? null);
                                        setActiveTab('tests');
                                        if (pathname !== '/dashboard') router.push('/dashboard');
                                      }
                                    : hasOptions
                                      ? () => setOpenRibbonMenu(isMenuOpen ? null : menuKey)
                                      : undefined
                                }
                                title={label(command.description)}
                                className={`flex w-full min-w-0 items-center gap-0 rounded-md px-2 py-0 text-start text-[11px] font-semibold leading-4 transition sm:text-[12px] ${
                                  command.disabled && !hasOptions
                                    ? 'cursor-not-allowed text-[#9298a3]'
                                    : isSelected
                                      ? 'bg-white text-[#39296a] shadow-sm'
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

                  if (command.audience) {
                    const audienceLabel = command.label;
                    const isSelected = selectedAssessmentAudience === command.audience;
                    return (
                      <button
                        key={command.label}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => {
                          setSelectedAssessmentAudience(command.audience ?? null);
                          setActiveTab('tests');
                          if (pathname !== '/dashboard') router.push('/dashboard');
                        }}
                        title={label(command.description)}
                        className={className + (isSelected ? ' bg-white text-[#39296a] ring-1 ring-[#39296a]/20' : '')}
                      >
                        {content}
                      </button>
                    );
                  }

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
        {pathname === '/dashboard' && activeTab === 'tests' && selectedAssessmentAudience && (
          <AssessmentAudienceCards audience={selectedAssessmentAudience} locale={locale} direction={direction} />
        )}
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
