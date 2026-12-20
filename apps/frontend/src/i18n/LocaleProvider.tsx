'use client';

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  defaultLocale,
  getLocaleDirection,
  isLocale,
  type Locale,
} from './config';
import { getMessages, type MessageDictionary } from './messages';
import { formatDigits } from './format';

type LocaleContextValue = {
  locale: Locale;
  direction: 'rtl' | 'ltr';
  messages: MessageDictionary;
  setLocale: (locale: Locale) => void;
  t: (section: keyof MessageDictionary, key: string) => string;
};

const LocaleContext = createContext<LocaleContextValue | null>(null);

export function LocaleProvider({
  children,
  initialLocale = defaultLocale,
}: {
  children: ReactNode;
  initialLocale?: Locale;
}) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  const setLocale = useCallback((nextLocale: Locale) => {
    if (!isLocale(nextLocale)) return;

    setLocaleState(nextLocale);

    const secure = window.location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `tookepa-locale=${nextLocale}; Max-Age=31536000; Path=/; SameSite=Lax${secure}`;
    document.documentElement.lang = nextLocale;
    document.documentElement.dir = getLocaleDirection(nextLocale);
  }, []);

  const messages = useMemo(() => getMessages(locale), [locale]);
  const t = useCallback(
    (section: keyof MessageDictionary, key: string) => {
      const current = (messages[section] as Record<string, string>)[key];
      if (typeof current === 'string') return formatDigits(current, locale);

      const fallback = (getMessages(defaultLocale)[section] as Record<string, string>)[key];
      return typeof fallback === 'string'
        ? formatDigits(fallback, locale)
        : formatDigits(key, locale);
    },
    [messages],
  );

  const value = useMemo(
    () => ({
      locale,
      direction: getLocaleDirection(locale),
      messages,
      setLocale,
      t,
    }),
    [locale, messages, setLocale, t],
  );

  return (
    <LocaleContext.Provider value={value}>
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocale() {
  const context = useContext(LocaleContext);
  if (!context) {
    throw new Error('useLocale must be used within LocaleProvider');
  }
  return context;
}
