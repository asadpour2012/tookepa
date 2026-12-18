import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { defaultLocale, isLocale } from './config';
import { getMessages } from './messages';

type PublicPage = 'about' | 'contact' | 'faq' | 'pricing';

export async function getPublicPageMetadata(
  page: PublicPage,
  pathname: string,
): Promise<Metadata> {
  const cookieStore = await cookies();
  const savedLocale = cookieStore.get('tookepa-locale')?.value;
  const locale = savedLocale && isLocale(savedLocale) ? savedLocale : defaultLocale;
  const copy = getMessages(locale)[page] as {
    metaTitle: string;
    metaDescription: string;
    ogTitle: string;
    ogDescription: string;
  };

  return {
    title: copy.metaTitle,
    description: copy.metaDescription,
    alternates: { canonical: pathname },
    openGraph: {
      title: copy.ogTitle,
      description: copy.ogDescription,
      url: `https://tookepa.ir${pathname}`,
      type: 'website',
    },
  };
}
