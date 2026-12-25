'use client';

import { usePathname } from 'next/navigation';

import { portalLocaleFromPath, portalRecoveryCopy } from '../lib/portal-access';
import { getWebsiteHref } from '../lib/website-url';

export default function PortalError({ reset }: { reset: () => void }) {
  const locale = portalLocaleFromPath(usePathname());
  const text = portalRecoveryCopy[locale];
  return (
    <main
      className="portal-recovery-page"
      dir={locale === 'ar' ? 'rtl' : 'ltr'}
    >
      <section
        className="portal-recovery-card"
        aria-labelledby="portal-recovery-title"
      >
        <h1 id="portal-recovery-title">{text.errorTitle}</h1>
        <p>{text.errorBody}</p>
        <button type="button" onClick={reset}>
          {text.retry}
        </button>
        <a href={getWebsiteHref(locale, '/contact')}>{text.contact}</a>
      </section>
    </main>
  );
}
