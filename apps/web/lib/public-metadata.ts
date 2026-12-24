import {
  buildLanguageAlternates,
  getOpenGraphLocale,
  localizePathname,
  type Locale,
} from '@luminol/localization';
import type { Metadata } from 'next';

import { getSocialPreviewImage } from './social-preview-metadata';

import type { SearchCopy } from './public-seo';
import { resolvePublicSiteOrigin } from './site-url';

export function buildPublicMetadata(
  locale: Locale,
  pathname: string,
  { title, description }: SearchCopy,
  options?: { profileImage?: string; noindex?: boolean },
): Metadata {
  const origin = resolvePublicSiteOrigin();
  const route = new URL(localizePathname(locale, pathname), origin).href;
  const languages = Object.fromEntries(
    Object.entries(buildLanguageAlternates(pathname)).map(
      ([language, href]) => [language, new URL(href, origin).href],
    ),
  );
  const image = options?.profileImage ?? getSocialPreviewImage(locale);
  const socialTitle = `${title} | Luminol Academy`;
  return {
    title: pathname === '/' ? { absolute: socialTitle } : title,
    description,
    alternates: {
      canonical: route,
      languages,
    },
    ...(options?.noindex ||
    process.env.VERCEL_ENV === 'preview' ||
    process.env.LUMINOL_PUBLIC_NOINDEX === '1'
      ? { robots: { index: false, follow: true } }
      : {}),
    openGraph: {
      title: socialTitle,
      description,
      siteName: 'Luminol Academy',
      locale: getOpenGraphLocale(locale),
      type: options?.profileImage ? 'profile' : 'website',
      url: route,
      images: [image],
    },
    twitter: {
      card: 'summary_large_image',
      title: socialTitle,
      description,
      images: [image],
    },
  };
}
