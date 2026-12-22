'use client';

import Link from 'next/link';
import { useState } from 'react';
import { usePathname } from 'next/navigation';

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

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [activeTab, setActiveTab] = useState<RibbonTab>('profile');

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-[#f4f3f8] text-[#241d38]"
    >
      <header className="sticky top-0 z-40 border-b border-[#dcd8e7] bg-white/95 shadow-sm backdrop-blur-xl">
        <div className="flex min-h-14 items-center justify-between gap-4 border-b border-[#e9e6ef] px-4 sm:px-7">
          <Link
            href="/dashboard"
            className="flex shrink-0 items-center gap-2 text-lg font-extrabold tracking-tight text-[#39296a]"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#39296a] text-sm text-white">
              T
            </span>
            <span>tookepa</span>
          </Link>

          <div className="hidden text-xs text-[#817b90] sm:block">
            فضای کاری هوشمند رشد و ارتباط
          </div>

          <Link
            href="/profile"
            className="flex shrink-0 items-center gap-2 rounded-lg border border-[#e8e4ef] px-3 py-2 text-xs font-semibold text-[#51466d] transition hover:border-[#83205e]/40 hover:bg-[#83205e]/5"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#39296a] text-white">
              ◉
            </span>
            حساب کاربری
          </Link>
        </div>

        <nav
          aria-label="بخش‌های اصلی داشبورد"
          className="flex items-center gap-1 overflow-x-auto border-b border-[#dcd8e7] px-3 pt-2 sm:px-6"
        >
          {RIBBON_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              aria-current={activeTab === tab.id ? 'page' : undefined}
              className={`flex shrink-0 items-center gap-2 rounded-t-lg border border-b-0 px-4 py-2.5 text-sm font-bold transition ${
                activeTab === tab.id
                  ? 'border-[#dcd8e7] bg-[#f4f3f8] text-[#39296a]'
                  : 'border-transparent text-[#777184] hover:bg-[#f7f5fa] hover:text-[#39296a]'
              }`}
            >
              <span className="text-base">{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </nav>

        <div className="flex min-h-[118px] gap-2 overflow-x-auto bg-[#f4f3f8] px-3 py-2 sm:px-6">
          {RIBBON_GROUPS[activeTab].map((group) => (
            <section
              key={group.title}
              className="flex min-w-[190px] flex-col border-l border-[#ded9e8] px-3 last:border-l-0"
            >
              <div className="grid flex-1 grid-cols-2 gap-2">
                {group.commands.map((command) => {
                  const className = `flex min-w-0 flex-col items-center justify-center rounded-lg border px-2 py-2 text-center transition ${
                    command.disabled
                      ? 'cursor-not-allowed border-transparent text-[#aaa5b3] opacity-70'
                      : 'border-[#e4e0eb] bg-white text-[#51466d] hover:border-[#83205e]/40 hover:bg-[#83205e]/5'
                  }`;

                  return command.href ? (
                    <Link
                      key={command.label}
                      href={command.href}
                      title={command.description}
                      className={className}
                    >
                      <span className="mb-1 text-lg">◇</span>
                      <span className="text-[11px] font-bold">{command.label}</span>
                    </Link>
                  ) : (
                    <button
                      key={command.label}
                      type="button"
                      disabled={command.disabled}
                      title={command.description}
                      className={className}
                    >
                      <span className="mb-1 text-lg">◇</span>
                      <span className="text-[11px] font-bold">{command.label}</span>
                    </button>
                  );
                })}
              </div>
              <div className="pt-1 text-center text-[10px] font-semibold text-[#928b9f]">
                {group.title}
              </div>
            </section>
          ))}
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-7 sm:py-8">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold text-[#928b9f]">
              TOOKEPA WORKSPACE
            </p>
            <p className="mt-1 text-sm font-bold text-[#39296a]">
              {RIBBON_TABS.find((tab) => tab.id === activeTab)?.label}
            </p>
          </div>
          <span className="text-[11px] text-[#928b9f]">
            {pathname === '/profile' ? 'پروفایل کاربری' : 'داشبورد'}
          </span>
        </div>
        {children}
      </main>
    </div>
  );
}