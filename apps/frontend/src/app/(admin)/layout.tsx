'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

// P142: Admin layout — Nexus full structure (sidebar, KPI, tables) + MotionSites glass
const NAV_ITEMS = [
  { href: '/admin', label: 'نمای کلی', icon: '◈' },
  { href: '/admin/users', label: 'کاربران', icon: '◇' },
  { href: '/admin/transactions', label: 'تراکنش‌ها', icon: '◷' },
  { href: '/admin/assessments', label: 'تست‌ها', icon: '◈' },
  { href: '/admin/pricing', label: 'قیمت‌گذاری', icon: '◇' },
  { href: '/admin/invites', label: 'دعوت‌ها', icon: '◷' },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="flex min-h-screen bg-black text-white" dir="rtl">
      <aside className="liquid-glass hidden w-64 flex-col p-4 md:flex">
        <Link href="/" className="mb-2 text-xl font-light">tookepa</Link>
        <span className="mb-8 text-xs text-white/30">پنل مدیریت</span>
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