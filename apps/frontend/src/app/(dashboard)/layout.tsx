'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { apiFetch, ApiError } from '@/lib/api';
import { isAuthenticated, logout } from '@/lib/auth';
import { LanguageSwitcher } from '@/i18n/LanguageSwitcher';
import { useLocale } from '@/i18n/LocaleProvider';
import { MessagesWorkspace } from '@/components/shared/MessagesWorkspace';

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
      title: 'ارزیابی‌های شناختی',
      commands: [
        { label: 'هوش شناختی IQ', description: 'ارزیابی توانایی‌های شناختی', disabled: true },
        { label: 'هوش هیجانی EQ', description: 'شناخت و مدیریت هیجان‌ها', disabled: true },
      ],
    },
    {
      title: 'شناخت شخصیت و علاقه',
      commands: [
        { label: 'شخصیت‌شناسی', description: 'شناخت ویژگی‌های شخصیتی', disabled: true },
        { label: 'علایق شغلی RIASEC', description: 'شناخت علایق و محیط کاری مناسب', href: '/assessment' },
      ],
    },
    {
      title: 'توانمندی‌ها',
      commands: [
        { label: 'توانایی‌ها و مهارت‌ها', description: 'ارزیابی توانمندی‌های فردی', disabled: true },
        { label: 'ارزش‌های کاری', description: 'شناخت اولویت‌های شغلی', disabled: true },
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
      title: 'برنامه‌ریزی',
      commands: [
        { label: 'نقشه راه ۹۰ روزه', description: 'مسیر پیشنهادی رشد فردی', disabled: true },
        { label: 'برنامه روزانه', description: 'برنامه اقدام روزانه', disabled: true },
      ],
    },
    {
      title: 'پیگیری پیشرفت',
      commands: [
        { label: 'عادت‌ها', description: 'ساخت و پیگیری عادت‌ها', disabled: true },
        { label: 'روند پیشرفت', description: 'بررسی میزان تحقق اهداف', disabled: true },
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

  const label = (value: string) => {
    const developerTranslation =
      DEVELOPER_TEXT[locale]?.[value] ??
      DEVELOPER_DETAIL_TEXT[locale]?.[value];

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
    </div>
  );
}
