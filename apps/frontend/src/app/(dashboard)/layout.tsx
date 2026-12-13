'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

// P141: User dashboard layout — Nexus structure (collapsible sidebar) + MotionSites glass
const NAV_ITEMS = [
  { href: '/dashboard', label: 'داشبورد', icon: '◈' },
  { href: '/dashboard/history', label: 'تاریخچه تست‌ها', icon: '◷' },
  { href: '/dashboard/profile', label: 'تنظیمات پروفایل', icon: '⚙' },
  { href: '/dashboard/children', label: 'زیرمجموعه‌ها', icon: '◇' },
  { href: '/dashboard/finance', label: 'تاریخچه مالی', icon: '◈' },
  { href: '/dashboard/friends', label: 'پیشنهاد دوستی', icon: '◇' },
  { href: '/dashboard/resume', label: 'رزومه', icon: '◷' },
  { href: '/dashboard/routine', label: 'روزینو', icon: '◈' },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="flex min-h-screen bg-black text-white" dir="rtl">
      <aside className="liquid-glass hidden w-64 flex-col p-4 md:flex">
        <Link href="/" className="mb-8 text-xl font-light">tookepa</Link>
        <nav className="space-y-1">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm ${
                pathname === item.href ? 'bg-white/10 text-white' : 'text-white/50 hover:text-white/80'
              }`}
            >
              <span className="text-xs">{item.icon}</span>
              {item.label}
            </Link>
          ))}
        </nav>
      </aside>
      <main className="flex-1 p-6">{children}</main>
    </div>
  );
}