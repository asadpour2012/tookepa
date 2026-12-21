'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useLocale } from '@/i18n/LocaleProvider';
import type { MessageDictionary } from '@/i18n/messages';

type FooterIconName =
  | 'sparkles' | 'users' | 'route' | 'message' | 'file'
  | 'compass' | 'briefcase' | 'handshake' | 'user'
  | 'tag' | 'help' | 'mail' | 'shield' | 'file-check'
  | 'instagram' | 'telegram' | 'linkedin' | 'phone';

const footerIconPaths: Record<FooterIconName, string> = {
  sparkles: 'm12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3ZM19 14l1.2 2.8L23 18l-2.8 1.2L19 22l-1.2-2.8L15 18l2.8-1.2L19 14Z',
  users: 'M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
  route: 'M6 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM18 15a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM6 9v3a3 3 0 0 0 3 3h6a3 3 0 0 1 3 3',
  message: 'M21 11.5a8.5 8.5 0 0 1-8.5 8.5 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8A8.5 8.5 0 0 1 12.5 3h.5a8.5 8.5 0 0 1 8 8v.5Z',
  file: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8ZM14 2v6h6M8 13h8M8 17h8',
  compass: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20ZM16.2 7.8l-2.5 5.9-5.9 2.5 2.5-5.9 5.9-2.5Z',
  briefcase: 'M3 7h18v13H3zM8 7V4h8v3M3 12h18M10 12v2h4v-2',
  handshake: 'm11 17 2 2a2 2 0 0 0 3-3l-3-3M8 14l-2 2a2 2 0 0 1-3-3l5-5a3 3 0 0 1 4 0l1 1a3 3 0 0 0 4 0l1-1 3 3-7 7M2 12l4 4M22 12l-3 3',
  user: 'M20 21a8 8 0 0 0-16 0M12 13a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z',
  tag: 'M20.6 13.4 11 3.8A2 2 0 0 0 9.6 3H4a1 1 0 0 0-1 1v5.6a2 2 0 0 0 .6 1.4l9.6 9.6a2 2 0 0 0 2.8 0l4.6-4.6a2 2 0 0 0 0-2.6ZM7.5 7.5h.01',
  help: 'M9.6 9a2.5 2.5 0 1 1 4.3 1.7c-.9.9-1.9 1.3-1.9 2.8M12 17h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z',
  mail: 'M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM22 7l-10 7L2 7',
  phone: 'M22 16.92v3a2 2 0 0 1-2.18 2A19.79 19.79 0 0 1 11.19 18a19.5 19.5 0 0 1-6-6A19.79 19.79 0 0 1 2.09 3.18 2 2 0 0 1 4.08 1h3a2 2 0 0 1 2 1.72c.12.96.36 1.9.7 2.8a2 2 0 0 1-.45 2.11L8.06 8.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.34 1.84.58 2.8.7A2 2 0 0 1 22 16.92Z',
  shield: 'M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11ZM9 12l2 2 4-4',
  'file-check': 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8ZM14 2v6h6M8 15l2 2 5-5',
  instagram: 'M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5ZM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM17.5 6.5h.01',
  telegram: 'm22 2-7 20-4-9-9-4 20-7ZM22 2 11 13',
  linkedin: 'M4 9H2v13h4V9H4ZM4 6a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM10 9h4v2a4 4 0 0 1 7 3v8h-4v-7a2 2 0 0 0-4 0v7h-4V9Z',
};

function FooterIcon({ name }: { name: FooterIconName }) {
  return (
    <svg
      className="h-[17px] w-[17px] shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={footerIconPaths[name]} />
    </svg>
  );
}

type FooterMessageKey = keyof MessageDictionary['footer'];

const footerGroups: Array<{
  title: FooterMessageKey;
  links: Array<{
    label: FooterMessageKey;
    href: string;
    icon: FooterIconName;
  }>;
}> = [
  {
    title: 'ecosystemTitle',
    links: [
      { label: 'future', href: '/#future', icon: 'compass' },
      { label: 'opportunities', href: '/#future', icon: 'briefcase' },
      { label: 'partnerships', href: '/#future', icon: 'handshake' },
      { label: 'specialists', href: '/#future', icon: 'user' },
    ],
  },
  {
    title: 'growthTitle',
    links: [
      { label: 'services', href: '/#features', icon: 'sparkles' },
      { label: 'audiences', href: '/#audiences', icon: 'users' },
      { label: 'usage', href: '/#how-it-works', icon: 'route' },
      { label: 'testimonials', href: '/#testimonials', icon: 'message' },
      { label: 'sampleReport', href: '/sample-report', icon: 'file' },
    ],
  },
  {
    title: 'supportTitle',
    links: [
      { label: 'about', href: '/about', icon: 'users' },
      { label: 'pricing', href: '/pricing', icon: 'tag' },
      { label: 'faq', href: '/faq', icon: 'help' },
      { label: 'contact', href: '/contact', icon: 'phone' },
      { label: 'privacy', href: '/privacy', icon: 'shield' },
      { label: 'terms', href: '/terms', icon: 'file-check' },
    ],
  },
];

export function Footer() {
  const { t, locale, direction } = useLocale();

  return (
    <footer
      dir={direction}
      className="tk-footer relative isolate overflow-hidden border-t border-white/10 bg-[#17102c] py-14 text-white sm:py-16"
    >
      <div
        aria-hidden="true"
        className="tk-footer-glow tk-footer-glow--left pointer-events-none absolute -left-32 top-0 h-80 w-80 rounded-full bg-[#39296a]/30 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="tk-footer-glow tk-footer-glow--right pointer-events-none absolute -right-32 bottom-0 h-80 w-80 rounded-full bg-[#83205e]/30 blur-3xl"
      />

      <div aria-hidden="true" className="tk-footer-decor pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <span className="tk-footer-orb tk-footer-orb--one" />
        <span className="tk-footer-orb tk-footer-orb--two" />
        <span className="tk-footer-orb tk-footer-orb--three" />
        <span className="tk-footer-orb tk-footer-orb--four" />
        <span className="tk-footer-ring tk-footer-ring--one" />
        <span className="tk-footer-ring tk-footer-ring--two" />
        <span className="tk-footer-star tk-footer-star--one">✦</span>
        <span className="tk-footer-star tk-footer-star--two">✧</span>
        <span className="tk-footer-star tk-footer-star--three">✦</span>
        <span className="tk-footer-star tk-footer-star--four">✧</span>
        <span className="tk-footer-star tk-footer-star--five">✦</span>
        <span className="tk-footer-star tk-footer-star--six">✧</span>
      </div>

      <div className="container relative z-10 mx-auto px-4">
        <div className="grid grid-cols-1 gap-12 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex flex-col items-center text-center">
            <Link
              href="/"
              className="inline-flex flex-col items-center gap-2 text-center"
              aria-label={t('navigation', 'homeAriaLabel')}
            >
              <Image
                src="/logo.png"
                alt="توکپا"
                width={300}
                height={300}
                sizes="48px"
                quality={75}
                loading="lazy"
                className="h-12 w-12 shrink-0 object-contain"
              />
              <span className="text-3xl font-black text-white">
                {t('footer', 'brandName')}
              </span>
            </Link>

            <p className="mx-auto mt-5 w-full max-w-xs text-start text-sm leading-8 text-white/65">
              {t('footer', 'brandDescription')}

            </p>

            <p className="mx-auto mt-1 w-full max-w-xs text-start text-xs leading-7 text-white/45">
              {t('footer', 'brandTagline')}
                <Link
                    href="/about"
                    className="ms-2 inline-flex align-baseline rounded-full border border-white/20 px-3 py-1 text-xs font-semibold text-white transition-colors duration-200 hover:border-white/40 hover:bg-white/10"
                >
                    {t('footer', 'more')}...
                </Link>
            </p>


          </div>

          {footerGroups.map((group) => (
            <div key={group.title}>
              <h2 className="tk-footer-heading mb-5 text-sm font-bold text-white">
                {t('footer', group.title)}
              </h2>
              <ul className="space-y-3 text-sm text-white/60">
                {group.links.map((link) => (
                  <li key={`${group.title}-${link.label}`}>
                    <Link
                      href={link.href}
                      className="inline-flex items-center gap-2 transition-colors duration-200 hover:text-[#d9a8c8]"
                    >
                      <FooterIcon name={link.icon} />
                      <span>{t('footer', link.label)}  </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="tk-footer-copy-separator relative mt-14 pt-8">
          <div className="flex flex-col items-center justify-between gap-5 text-center sm:flex-row sm:text-right">
            <p className="text-sm text-white/50">
              © {new Intl.NumberFormat(locale).format(new Date().getFullYear())} توکپا. {t('footer', 'copyright')}
              <span className="mx-2 text-white/25">|</span>
              {t('about', 'companyNote')}{' '}
              <a
                href="https://afacoo.ir"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-white/65 underline decoration-white/25 underline-offset-4 transition hover:text-white"
              >
                Afacoo
              </a>
            </p>

            <div className="flex flex-wrap items-center justify-center gap-5 text-sm text-white/55">
              <a
                href="https://instagram.com/tookepa"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 transition-colors hover:text-white"
              >
                <FooterIcon name="instagram" />
                {t('footer', 'instagram')}
              </a>
              <a
                href="https://t.me/tookepa"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 transition-colors hover:text-white"
              >
                <FooterIcon name="telegram" />
                {t('footer', 'telegram')}
              </a>
              <a
                href="https://linkedin.com/company/tookepa"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 transition-colors hover:text-white"
              >
                <FooterIcon name="linkedin" />
                {t('footer', 'linkedin')}
              </a>
            </div>
          </div>

          <p className="mx-auto mt-6 max-w-4xl text-center text-xs leading-8 text-white/40">
            {t('footer', 'disclaimer')}
          </p>
        </div>
      </div>
    </footer>
  );
}
