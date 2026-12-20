'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getUser, logout, type AuthUser } from '@/lib/auth';
import { LanguageSwitcher } from '@/i18n/LanguageSwitcher';
import { useLocale } from '@/i18n/LocaleProvider';

type NavIconName =
  | 'compass'
  | 'target'
  | 'users'
  | 'workflow'
  | 'telescope'
  | 'file'
  | 'tag'
  | 'message-circle'
  | 'phone'
  | 'circle-help'
  | 'login'
  | 'dashboard'
  | 'profile'
  | 'logout'
  | 'chevron';

const navItems: { href: string; label: string; icon: NavIconName }[] = [
  { href: '/', label: 'خانه', icon: 'compass' },
  { href: '/#features', label: 'چرا توکپا؟', icon: 'compass' },
  // { href: '/#audiences', label: 'مخاطبان', icon: 'users' },
  // { href: '/#growth-journey', label: 'مسیر رشد فردی', icon: 'target' },
  // { href: '/#future', label: 'چشم‌انداز', icon: 'telescope' },
  // { href: '/#report-preview', label: 'معرفی گزارش', icon: 'file' },
  // { href: '/#how-it-works', label: 'نحوه کار', icon: 'workflow' },
  // { href: '/#testimonials', label: 'نظرات کاربران', icon: 'message-circle' },
  { href: '/pricing', label: 'تعرفه‌ها', icon: 'tag' },
  { href: '/about', label: 'درباره ما', icon: 'users' },
  { href: '/contact', label: 'تماس با ما', icon: 'phone' },
  { href: '/faq', label: 'سوالات متداول', icon: 'circle-help' },
];

const navTranslationKeys: Record<string, string> = {
  '/': 'home',
  '/#features': 'features',
  '/#testimonials': 'testimonials',
  '/pricing': 'pricing',
  '/about': 'about',
  '/contact': 'contact',
  '/faq': 'faq',
};

function NavIcon({ name }: { name: NavIconName }) {
  return (
    <svg
      className="h-[18px] w-[18px] shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {name === 'compass' && (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="m15.5 8.5-2.2 4.8-4.8 2.2 2.2-4.8 4.8-2.2Z" />
        </>
      )}
      {name === 'target' && (
        <>
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="5" />
          <circle cx="12" cy="12" r="1.5" />
        </>
      )}
      {name === 'users' && (
        <>
          <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
          <circle cx="10" cy="7" r="4" />
          <path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
        </>
      )}
      {name === 'workflow' && (
        <>
          <rect x="3" y="3" width="7" height="6" rx="1.5" />
          <rect x="14" y="15" width="7" height="6" rx="1.5" />
          <rect x="3" y="15" width="7" height="6" rx="1.5" />
          <path d="M10 6h2a2 2 0 0 1 2 2v10M10 18h4" />
        </>
      )}
      {name === 'telescope' && (
        <>
          <path d="m3 17 10-10 4 4L7 21l-4-4Z" />
          <path d="m13 7 2-2 4 4-2 2M8 16l-3 3M17 3l1-1M21 7h2M20 2l1-1" />
          <path d="m11 13 3 3" />
        </>
      )}
      {name === 'file' && (
        <>
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
          <path d="M14 2v6h6M8 13h8M8 17h8" />
        </>
      )}
      {name === 'tag' && (
        <>
          <path d="M20.59 13.41 11 3.83A2 2 0 0 0 9.59 3H4a1 1 0 0 0-1 1v5.59a2 2 0 0 0 .59 1.41l9.58 9.59a2 2 0 0 0 2.83 0l3.59-3.59a2 2 0 0 0 0-2.59Z" />
          <circle cx="7.5" cy="7.5" r="1" />
        </>
      )}
      {name === 'message-circle' && (
        <>
          <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8A8.5 8.5 0 0 1 8.7 3.9a8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z" />
        </>
      )}
      {name === 'phone' && (
        <path d="M22 16.92v3a2 2 0 0 1-2.18 2A19.79 19.79 0 0 1 11.19 18a19.5 19.5 0 0 1-6-6A19.79 19.79 0 0 1 2.09 3.18 2 2 0 0 1 4.08 1h3a2 2 0 0 1 2 1.72c.12.96.36 1.9.7 2.8a2 2 0 0 1-.45 2.11L8.06 8.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.34 1.84.58 2.8.7A2 2 0 0 1 22 16.92Z" />
      )}
      {name === 'circle-help' && (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M9.6 9a2.5 2.5 0 1 1 4.3 1.7c-.9.9-1.9 1.3-1.9 2.8" />
          <path d="M12 17h.01" />
        </>
      )}
      {name === 'login' && (
        <>
          <path d="M10 17l5-5-5-5M15 12H3" />
          <path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" />
        </>
      )}
      {name === 'dashboard' && (
        <>
          <rect x="3" y="3" width="8" height="8" rx="1.5" />
          <rect x="13" y="3" width="8" height="5" rx="1.5" />
          <rect x="13" y="10" width="8" height="11" rx="1.5" />
          <rect x="3" y="13" width="8" height="8" rx="1.5" />
        </>
      )}
      {name === 'profile' && (
        <>
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21a8 8 0 0 1 16 0" />
        </>
      )}
      {name === 'logout' && (
        <>
          <path d="M10 17l5-5-5-5M15 12H3" />
          <path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" />
        </>
      )}
      {name === 'chevron' && <path d="m7 10 5 5 5-5" />}
    </svg>
  );
}

function UserAvatar({ user, size = 'normal' }: { user: AuthUser; size?: 'normal' | 'small' }) {
  const sizeClass = size === 'small' ? 'h-9 w-9 text-xs' : 'h-10 w-10 text-sm';

  return (
    <span
      className={`${sizeClass} flex shrink-0 items-center justify-center rounded-full border border-white/20 bg-gradient-to-br from-[#83205e] to-[#39296a] font-bold text-white`}
      aria-hidden="true"
    >
      {user.phone.slice(-2)}
    </span>
  );
}

export function Header() {
  const router = useRouter();
  const { t } = useLocale();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const [isAtTop, setIsAtTop] = useState(true);
  const [user, setUser] = useState<AuthUser | null>(null);
  const previousScrollY = useRef(0);
  const accountMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const syncUser = () => setUser(getUser());

    syncUser();
    window.addEventListener('tookepa-auth-change', syncUser);
    window.addEventListener('storage', syncUser);

    return () => {
      window.removeEventListener('tookepa-auth-change', syncUser);
      window.removeEventListener('storage', syncUser);
    };
  }, []);

  useEffect(() => {
    if (!isAccountMenuOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (
        accountMenuRef.current &&
        !accountMenuRef.current.contains(event.target as Node)
      ) {
        setIsAccountMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsAccountMenuOpen(false);
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isAccountMenuOpen]);

  useEffect(() => {
    previousScrollY.current = window.scrollY;
    setIsAtTop(window.scrollY <= 24);
    setIsVisible(window.scrollY <= 24);

    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      const difference = currentScrollY - previousScrollY.current;
      const atTop = currentScrollY <= 24;

      setIsAtTop(atTop);

      if (atTop || difference < -4) {
        setIsVisible(true);
      } else if (difference > 4 && !isMenuOpen) {
        setIsVisible(false);
      }

      previousScrollY.current = currentScrollY;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => window.removeEventListener('scroll', handleScroll);
  }, [isMenuOpen]);

  const closeMenu = () => {
    setIsMenuOpen(false);
    setIsAccountMenuOpen(false);
  };

  const handleLogout = () => {
    logout();
    setUser(null);
    setIsAccountMenuOpen(false);
    closeMenu();
    router.push('/login');
  };

  const accountLinks = (
    <>
      <Link
        href="/dashboard"
        className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-white/85 transition hover:bg-white/10 hover:text-white"
        onClick={closeMenu}
      >
        <NavIcon name="dashboard" />
        <span>{t('account', 'dashboard')}</span>
      </Link>
      <Link
        href="/profile"
        className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-white/85 transition hover:bg-white/10 hover:text-white"
        onClick={closeMenu}
      >
        <NavIcon name="profile" />
        <span>{t('account', 'profile')}</span>
      </Link>
      <button
        type="button"
        onClick={handleLogout}
        className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-right text-sm text-rose-200 transition hover:bg-rose-500/10 hover:text-rose-100"
      >
        <NavIcon name="logout" />
        <span>{t('account', 'logout')}</span>
      </button>
    </>
  );

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 border-b transition-all duration-300 ease-out motion-reduce:transition-none ${
        !isVisible && !isMenuOpen
          ? '-translate-y-full border-transparent bg-transparent opacity-0 pointer-events-none'
          : isAtTop && !isMenuOpen
            ? 'translate-y-0 border-transparent bg-transparent opacity-100 shadow-none backdrop-blur-none'
            : 'translate-y-0 border-white/10 bg-[#24183f]/95 opacity-100 shadow-lg shadow-black/10 backdrop-blur-xl'
      }`}
    >
      <div className="container mx-auto flex h-16 items-center justify-between px-4 sm:h-[76px]">
        <Link
          href="/"
          className="flex items-center gap-3"
          aria-label={t('navigation', 'homeAriaLabel')}
          onClick={closeMenu}
        >
          <Image
            src="/logo.png"
            alt=""
            width={300}
            height={300}
            sizes="44px"
            quality={75}
            priority
            className="h-10 w-10 shrink-0 object-contain sm:h-11 sm:w-11"
          />
          <span className="hidden text-xs text-white/65 sm:inline">
            {t('navigation', 'brandTagline')}
          </span>
        </Link>

        <nav
          className="hidden items-center gap-4 xl:flex"
          aria-label={t('navigation', 'mainLabel')}
        >
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="inline-flex items-center gap-2 text-sm text-white/75 transition hover:text-white"
            >
              <NavIcon name={item.icon} />
              <span>{t('navigation', navTranslationKeys[item.href])}</span>
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-3 xl:flex">
          <LanguageSwitcher />
          {user ? (
            <div className="relative" ref={accountMenuRef}>
              <button
                type="button"
                onClick={() => setIsAccountMenuOpen((open) => !open)}
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 py-1.5 pl-3 pr-1.5 text-sm text-white transition hover:bg-white/10"
                aria-expanded={isAccountMenuOpen}
                aria-haspopup="menu"
              >
                <UserAvatar user={user} size="small" />
                <span dir="ltr" className="max-w-32 truncate font-medium">
                  {user.phone}
                </span>
                <NavIcon name="chevron" />
              </button>

              {isAccountMenuOpen && (
                <div
                  role="menu"
                  className="absolute left-0 top-full mt-3 w-60 rounded-2xl border border-white/10 bg-[#24183f]/98 p-2 shadow-2xl shadow-black/30 backdrop-blur-xl"
                >
                  <div className="border-b border-white/10 px-3 py-3">
                    <p className="text-xs text-white/50">{t('account', 'title')}</p>
                    <p dir="ltr" className="mt-1 truncate text-sm font-semibold text-white">
                      {user.phone}
                    </p>
                  </div>
                  <div className="pt-2">{accountLinks}</div>
                </div>
              )}
            </div>
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-l from-[#39296a] to-[#83205e] px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-[#39296a]/30 transition hover:-translate-y-0.5 hover:brightness-110"
            >
              <NavIcon name="login" />
              <span>{t('common', 'login')}</span>
            </Link>
          )}
        </div>

        <button
          type="button"
          className="rounded-lg p-2 text-white transition hover:bg-white/10 xl:hidden"
          onClick={() => setIsMenuOpen((open) => !open)}
          aria-label={isMenuOpen ? t('common', 'close') : t('navigation', 'mainLabel')}
          aria-expanded={isMenuOpen}
          aria-controls="mobile-navigation"
        >
          <svg
            className="h-6 w-6"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            {isMenuOpen ? (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            ) : (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 6h16M4 12h16M4 18h16"
              />
            )}
          </svg>
        </button>
      </div>

      {isMenuOpen && (
        <nav
          id="mobile-navigation"
          className="border-t border-white/10 bg-[#24183f]/98 p-5 shadow-xl backdrop-blur-xl xl:hidden"
          aria-label={t('navigation', 'mainLabel')}
        >
          <div className="flex flex-col gap-4">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center gap-3 py-1 text-sm text-white/75 transition hover:text-white"
                onClick={closeMenu}
              >
                <NavIcon name={item.icon} />
                <span>{t('navigation', navTranslationKeys[item.href])}</span>
              </Link>
            ))}

            <div className="my-1 border-t border-white/10" />

            <LanguageSwitcher className="w-full justify-start" />

            <div className="my-1 border-t border-white/10" />

            {user ? (
              <>
                <div className="flex items-center gap-3 py-2">
                  <UserAvatar user={user} />
                  <div className="min-w-0">
                    <p className="text-xs text-white/50">{t('account', 'title')}</p>
                    <p dir="ltr" className="truncate text-sm font-semibold text-white">
                      {user.phone}
                    </p>
                  </div>
                </div>
                <div className="flex flex-col gap-1">{accountLinks}</div>
              </>
            ) : (
              <Link
                href="/login"
                className="flex items-center justify-center gap-2 rounded-full bg-gradient-to-l from-[#39296a] to-[#83205e] px-5 py-3 text-center text-sm font-bold text-white transition hover:brightness-110"
                onClick={closeMenu}
              >
                <NavIcon name="login" />
                <span>ورود / ثبت‌نام</span>
              </Link>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
