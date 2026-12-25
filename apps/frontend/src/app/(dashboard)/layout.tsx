'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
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
      className="block shrink-0 self-center"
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
      {tab === 'developer' && (
        <>
          <path d="m8 8-4 4 4 4M16 8l4 4-4 4M14 5l-4 14" />
          <rect x="2.5" y="2.5" width="19" height="19" rx="4" />
        </>
      )}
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
  kind?: 'large' | 'dropdown';
  options?: RibbonMenuOption[];
}

interface RibbonGroup {
  title: string;
  commands: RibbonCommand[];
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
        { label: 'علایق شغلی RIASEC', description: 'شناخت علایق و محیط کاری مناسب', disabled: true },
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
        { label: 'فرزندان من', description: 'مدیریت پروفایل فرزندان', disabled: true },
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
      commands: [
        {
          label: 'هویت و اطلاعات سایت',
          description: 'مدیریت اطلاعات پایه و هویت توکپا',
          kind: 'large',
          disabled: true,
        },
        {
          label: 'زبان و منطقه',
          description: 'زبان پیش‌فرض و تنظیمات منطقه‌ای',
          kind: 'large',
          disabled: true,
        },
        {
          label: 'برند و لوگو',
          description: 'تنظیمات هویت بصری سایت',
          kind: 'large',
          disabled: true,
        },
        {
          label: 'تنظیمات تاریخ',
          description: 'قالب تاریخ و منطقه زمانی',
          kind: 'large',
          disabled: true,
        },
      ],
    },
    {
      title: 'هوش مصنوعی و ارائه‌دهندگان',
      commands: [
        {
          label: 'ارائه‌دهنده و مدل',
          description: 'مدیریت Provider و مدل فعال',
          kind: 'dropdown',
          disabled: true,
          options: [
            { label: 'سقف مصرف API', disabled: true },
            { label: 'مسیریابی مدل‌ها', disabled: true },
            { label: 'Failover', disabled: true },
          ],
        },
      ],
    },
    {
      title: 'امنیت و دسترسی',
      commands: [
        {
          label: 'سیاست نشست و ورود',
          description: 'مدیریت سیاست‌های احراز هویت',
          kind: 'dropdown',
          disabled: true,
          options: [
            { label: 'نقش‌ها و دسترسی‌ها', disabled: true },
            { label: 'حریم خصوصی', disabled: true },
            { label: 'کلیدهای سرویس', disabled: true },
          ],
        },
      ],
    },
    {
      title: 'عملیات و نگهداری',
      commands: [
        {
          label: 'سلامت سرویس‌ها',
          description: 'وضعیت سرویس‌ها و وابستگی‌ها',
          kind: 'dropdown',
          disabled: true,
          options: [
            { label: 'حالت تعمیر', disabled: true },
            { label: 'قابلیت‌های فعال', disabled: true },
            { label: 'گزارش رویدادها', disabled: true },
            { label: 'پشتیبان‌گیری', disabled: true },
          ],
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
    <div dir={direction} className="tk-dashboard-shell min-h-screen bg-[#e0e3e8] text-[#252b38]">
      <header className="sticky top-0 z-[100] shadow-sm">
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
              <RibbonTabIcon tab={tab.id} />
              <span className="block self-center leading-none">{label(tab.label)}</span>
            </button>
            ))}
        </nav>
        <div
          dir={direction}
          className="tk-ribbon-submenu relative flex min-h-[116px] items-stretch gap-1 overflow-x-auto border-b border-[#d8dce4] bg-[#edeef3] px-2 py-2 pb-8 sm:px-4"
        >
          {RIBBON_GROUPS[activeTab].map((group) => (
            <section
              key={group.title}
              className={`flex h-full shrink-0 flex-col px-1 ${
<<<END>>

===== FILE: apps/frontend/src/app/(dashboard)/layout.tsx =====
<<<FIND>>>
              <div className="mt-auto pt-1 text-center text-[10px] font-medium text-[#777f8d]">
<<<END>>
<<<REPLACE>>>
              <div className="mt-auto pt-1 text-center text-[10px] font-medium text-[#777f8d]">
<<<END>>
                activeTab === 'developer' && group.title === 'تنظیمات عمومی سایت'
                  ? 'min-w-[440px] sm:min-w-[460px]'
                  : activeTab === 'developer'
                    ? 'min-w-[260px] sm:min-w-[280px]'
                    : 'min-w-[190px] sm:min-w-[210px]'
              } ${
                direction === 'rtl' ? 'border-l' : 'border-r'
              } border-[#d4d8e0] last:border-0`}
            >
              <div className={`grid flex-1 gap-1 ${
                activeTab === 'developer' && group.title === 'تنظیمات عمومی سایت'
                  ? 'grid-cols-4'
                  : activeTab === 'developer'
                    ? 'grid-cols-1'
                    : 'grid-cols-2'
              }`}>
                {group.commands.map((command, index) => {
                  const menuKey = `${activeTab}:${group.title}:${command.label}`;
                  const isGeneralDeveloperCommand =
                    activeTab === 'developer' && group.title === 'تنظیمات عمومی سایت';
                  const className = `flex min-w-0 flex-col items-center justify-center rounded-md ${
                    isGeneralDeveloperCommand ? 'px-1 py-1' : 'px-2 py-1.5'
                  } text-center transition ${
                    command.disabled
                      ? 'cursor-not-allowed text-[#9298a3]'
                      : 'text-[#303846] hover:text-[#0862d9]'
                  }`;

                  const content = (
                    <>
                      <span className="mb-1 flex h-6 items-center justify-center text-[23px] leading-6">
                        {command.icon === 'user' ? (
                          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <circle cx="12" cy="8" r="3.5" />
                            <path d="M5 20a7 7 0 0 1 14 0" />
                          </svg>
                        ) : (
                          ['▣', '◉', '▤', '↗', '◈', '◎'][index % 6]
                        )}
                      </span>
                      <span className="text-[10px] font-semibold leading-4 sm:text-[11px]">
                        {label(command.label)}
                      </span>
                    </>
                  );

                  if (command.kind === 'dropdown') {
                    return (
                      <div key={command.label} className="min-w-0">
                        <button
                          type="button"
                          aria-expanded={openRibbonMenu === menuKey}
                          onClick={() => setOpenRibbonMenu(
                            openRibbonMenu === menuKey ? null : menuKey
                          )}
                          className="inline-flex min-h-8 w-fit max-w-full items-center gap-1.5 rounded-md px-2 py-1.5 text-right text-[11px] font-semibold text-[#303846] transition hover:bg-white hover:text-[#0862d9]"
                        >
                          <span className="flex h-5 w-5 shrink-0 items-center justify-center text-base leading-none">
                            {['⚙', '◈', '✳', '▣', '↻'][index % 5]}
                          </span>
                          <span className="min-w-0 whitespace-nowrap text-start">
                            {label(command.label)}
                          </span>
                          <svg
                            viewBox="0 0 12 12"
                            className={`h-3 w-3 shrink-0 transition-transform ${
                              openRibbonMenu === menuKey ? 'rotate-180' : ''
                            }`}
                            fill="currentColor"
                            aria-hidden="true"
                          >
                            <path d="M2 4.25 6 8l4-3.75H2Z" />
                          </svg>
                        </button>

                        {openRibbonMenu === menuKey && (
                          <div className="mt-1 grid grid-flow-col grid-rows-3 grid-cols-2 gap-1 rounded-md border border-[#d4d8e0] bg-white p-1.5 shadow-sm">
                            {command.options?.map((option) => (
                              <button
                                key={option.label}
                                type="button"
                                disabled={option.disabled}
                                className="flex min-h-8 min-w-0 items-center rounded px-2 py-1 text-start text-[10px] leading-4 text-[#9298a3] cursor-not-allowed"
                              >
                                {label(option.label)}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  }

                  return command.href ? (
                    <Link
                      key={command.label}
                      href={command.href}
                      title={label(command.description)}
                      className={className}
                    >
                      {content}
                    </Link>
                  ) : (
                    <button
                      key={command.label}
                      type="button"
                      disabled={command.disabled}
                      title={label(command.description)}
                      className={className}
                    >
                      {content}
                    </button>
                  );
                })}
              </div>
              <div className="pt-1 text-center text-[10px] font-medium text-[#777f8d]">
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