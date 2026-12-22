'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { apiFetch, ApiError } from '@/lib/api';
import { isAuthenticated, logout } from '@/lib/auth';
import { LanguageSwitcher } from '@/i18n/LanguageSwitcher';
import { useLocale } from '@/i18n/LocaleProvider';

type RibbonTab =
  | 'profile'
  | 'tests'
  | 'reports'
  | 'growth'
  | 'wallet'
  | 'connections';

interface RibbonCommand {
  label: string;
  description: string;
  href?: string;
  disabled?: boolean;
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
];

const RIBBON_GROUPS: Record<RibbonTab, RibbonGroup[]> = {
  profile: [
    {
      title: 'اطلاعات شخصی',
      commands: [
        { label: 'مشخصات فردی', description: 'مشاهده و ویرایش پروفایل', href: '/profile' },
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
};

const EN_TEXT: Record<string, string> = {
  'پروفایل': 'Profile',
  'آزمون‌ها': 'Assessments',
  'گزارش‌ها': 'Reports',
  'برنامه رشد': 'Growth Plan',
  'کیف پول': 'Wallet',
  'ارتباطات': 'Connections',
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
  const { locale, direction } = useLocale();
  const isPersian = locale === 'fa';
  const [activeTab, setActiveTab] = useState<RibbonTab>('profile');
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
        await apiFetch<{ user: { id: string; phone: string; role: string } }>('/auth/me');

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

  const label = (value: string) => isPersian ? value : EN_TEXT[value] ?? value;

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
                {isPersian ? 'در حال بررسی اعتبار ورود...' : 'Verifying your session...'}
              </p>
            </>
          ) : (
            <>
              <p className="text-sm font-semibold">
                {isPersian
                  ? 'بررسی اعتبار ورود انجام نشد.'
                  : 'Unable to verify your session.'}
              </p>
              <p className="mt-2 text-xs leading-6 text-[#687386]">
                {isPersian
                  ? 'لطفاً اتصال اینترنت و سرویس را بررسی و دوباره تلاش کنید.'
                  : 'Check your connection and service, then try again.'}
              </p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="mt-5 rounded-lg bg-[#0862d9] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#0754ba]"
              >
                {isPersian ? 'تلاش دوباره' : 'Try again'}
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div dir={direction} className="min-h-screen bg-[#f5f6f8] text-[#252b38]">
      <header className="sticky top-0 z-40 shadow-sm">
        <div
          dir={direction === 'ltr' ? 'rtl' : 'ltr'}
          className="flex min-h-[58px] items-center justify-between gap-3 bg-[#0862d9] px-3 text-white sm:px-6"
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
                aria-label={isPersian ? 'اعلان‌ها' : 'Notifications'}
                title={isPersian ? 'اعلان‌ها' : 'Notifications'}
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
                        {isPersian ? 'اعلان‌ها' : 'Notifications'}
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
                        {isPersian ? 'پیامی برای نمایش وجود ندارد' : 'No messages to display'}
                      </p>
                      <p dir={direction} className="mt-1 w-full text-center text-[11px] text-[#737d8d]">
                        {isPersian
                          ? 'پیام‌های دریافتی شما در این قسمت نمایش داده می‌شوند.'
                          : 'Your received messages will appear here.'}
                      </p>
                    </div>
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              aria-label={isPersian ? 'خروج از حساب کاربری' : 'Log out'}
              title={isPersian ? 'خروج از حساب کاربری' : 'Log out'}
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
                    {isPersian ? 'تأیید خروج از حساب کاربری' : 'Confirm logout'}
                  </h2>

                  <p
                    id="logout-dialog-description"
                    className="mt-3 text-center text-xs leading-6 text-[#687386]"
                  >
                    {isPersian
                      ? 'آیا از خروج حساب کاربری خود مطمئن هستید؟'
                      : 'Are you sure you want to log out of your account?'}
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
                      {isPersian ? 'بله، خارج شو' : 'Yes, log out'}
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsLogoutConfirmOpen(false)}
                      className="min-w-24 rounded-lg border border-[#d4d8e0] bg-white px-4 py-2.5 text-xs font-semibold text-[#303846] transition hover:bg-[#f3f5f8]"
                    >
                      {isPersian ? 'خیر' : 'No'}
                    </button>
                  </div>
                </section>
              </div>
            )}
          </div>
        </div>

        <nav
          dir={direction}
          aria-label={label('بخش‌های اصلی داشبورد')}
          className="flex items-stretch gap-0 overflow-x-auto bg-[#0862d9] px-2 text-white sm:px-4"
        >
          {RIBBON_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              aria-pressed={activeTab === tab.id}
              className={`relative flex min-h-[30px] shrink-0 items-center gap-2 border-x border-transparent px-3 text-[12px] font-semibold transition sm:px-4 sm:text-sm ${
                activeTab === tab.id
                  ? 'rounded-t-md bg-[#eef0f4] text-[#202633]'
                  : 'text-white/95 hover:bg-white/10'
              }`}
            >

              {label(tab.label)}
            </button>
          ))}
        </nav>

        <div
          dir={direction}
          className="flex min-h-[116px] items-stretch gap-1 overflow-x-auto border-b border-[#d8dce4] bg-[#eef0f4] px-2 py-2 sm:px-4"
        >
          {RIBBON_GROUPS[activeTab].map((group) => (
            <section
              key={group.title}
              className={`flex min-w-[190px] shrink-0 flex-col px-2 ${
                direction === 'rtl' ? 'border-l' : 'border-r'
              } border-[#d4d8e0] last:border-0 sm:min-w-[210px]`}
            >
              <div className="grid flex-1 grid-cols-2 gap-1.5">
                {group.commands.map((command, index) => {
                  const className = `flex min-w-0 flex-col items-center justify-center rounded-md px-2 py-1.5 text-center transition ${
                    command.disabled
                      ? 'cursor-not-allowed text-[#9298a3]'
                      : 'text-[#303846] hover:bg-white hover:shadow-sm'
                  }`;

                  const content = (
                    <>
                      <span className="mb-1 text-[23px] leading-6">
                        {['▣', '◉', '▤', '↗', '◈', '◎'][index % 6]}
                      </span>
                      <span className="text-[10px] font-semibold leading-4 sm:text-[11px]">
                        {label(command.label)}
                      </span>
                    </>
                  );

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
        </div>
      </header>

      <main className="mx-auto min-h-[calc(100vh-223px)] w-full max-w-[1500px] px-4 py-5 sm:px-7 sm:py-7">
        <div className="mb-5 flex items-center justify-between gap-3 border-b border-[#e0e3e9] pb-3">
          <div>
            <p className="text-[10px] font-bold tracking-[0.16em] text-[#8a91a0]">
              TOOKEPA WORKSPACE
            </p>
            <p className="mt-1 text-sm font-bold text-[#39296a]">
              {label(RIBBON_TABS.find((tab) => tab.id === activeTab)?.label ?? '')}
            </p>
          </div>
          <span className="text-xs text-[#777f8d]">
            {label(pathname === '/profile' ? 'پروفایل کاربری' : 'داشبورد')}
          </span>
        </div>
        {children}
      </main>
    </div>
  );
}