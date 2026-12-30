import { ClerkProvider } from '@clerk/nextjs';
import { arSA, frFR } from '@clerk/localizations';
import {
  getLocaleDirection,
  localizePathname,
  type Locale,
} from '@luminol/localization';
import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { PORTAL_THEME_COOKIE, parsePortalTheme } from '../lib/portal-theme';
import { PortalThemeProvider } from '../components/portal-theme';

import { getPortalCopy } from '../lib/portal-localization';
import { getPortalRequestLocale } from '../lib/request-locale';
import './globals.css';
import './portal-localization.css';
import './portal-theme.css';

/** Clerk's own sign-in texts follow the portal language (English is Clerk's default). */
function clerkLocalization(locale: Locale) {
  if (locale === 'ar') return { localization: arSA };
  if (locale === 'fr') return { localization: frFR };
  return {};
}

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getPortalRequestLocale();
  const copy = getPortalCopy(locale).metadata;

  return {
    title: copy.title,
    description: copy.description,
    robots: { index: false, follow: false },
  };
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [locale, cookieStore] = await Promise.all([
    getPortalRequestLocale(),
    cookies(),
  ]);
  const theme = parsePortalTheme(cookieStore.get(PORTAL_THEME_COOKIE)?.value);

  return (
    <html
      lang={locale}
      dir={getLocaleDirection(locale)}
      data-portal-theme={theme}
    >
      <body>
        <ClerkProvider
          {...clerkLocalization(locale)}
          signInUrl={localizePathname(locale, '/sign-in')}
          signUpUrl={localizePathname(locale, '/sign-up')}
          signInFallbackRedirectUrl={localizePathname(locale, '/')}
          signUpFallbackRedirectUrl={localizePathname(locale, '/')}
        >
          <PortalThemeProvider initialTheme={theme}>
            {children}
          </PortalThemeProvider>
        </ClerkProvider>
      </body>
    </html>
  );
}
