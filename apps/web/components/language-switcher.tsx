'use client';

import {
  LOCALE_DEFINITIONS,
  SUPPORTED_LOCALES,
  localizePathname,
  parseLocalizedPathname,
  type Locale,
} from '@luminol/localization';
import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';

type LanguageSwitcherProps = {
  locale: Locale;
  label: string;
};

export function LanguageSwitcher({ locale, label }: LanguageSwitcherProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [hash, setHash] = useState('');
  const parsed = parseLocalizedPathname(pathname);
  const basePathname = parsed?.pathname ?? pathname;
  const search = searchParams.toString();

  useEffect(() => {
    const syncHash = () => setHash(window.location.hash);
    syncHash();
    window.addEventListener('hashchange', syncHash);
    window.addEventListener('popstate', syncHash);
    return () => {
      window.removeEventListener('hashchange', syncHash);
      window.removeEventListener('popstate', syncHash);
    };
  }, [pathname, search]);

  return (
    <nav className="locale-switcher" aria-label={label}>
      {SUPPORTED_LOCALES.map((target) => {
        const localizedPathname = localizePathname(target, basePathname);
        const localizedHref = `${localizedPathname}${search ? `?${search}` : ''}`;
        const href = `${localizedHref}${hash}`;
        // A fragment is browser-only. State may lag hydration or a history
        // update, so refresh the native link synchronously before activation.
        const syncLinkHash = (link: HTMLAnchorElement) => {
          link.setAttribute('href', `${localizedHref}${window.location.hash}`);
        };
        const definition = LOCALE_DEFINITIONS[target];

        return (
          <a
            href={href}
            onPointerDown={(event) => syncLinkHash(event.currentTarget)}
            onClick={(event) => syncLinkHash(event.currentTarget)}
            onAuxClick={(event) => syncLinkHash(event.currentTarget)}
            onFocus={(event) => syncLinkHash(event.currentTarget)}
            key={target}
            lang={target}
            hrefLang={target}
            dir={definition.direction}
            // Starts from the language name and keeps the visible code in the
            // accessible name, so voice control can follow "FR" (WCAG 2.5.3).
            aria-label={`${definition.nativeLabel} ${target.toUpperCase()}`}
            aria-current={target === locale ? 'page' : undefined}
          >
            {target.toUpperCase()}
          </a>
        );
      })}
    </nav>
  );
}
