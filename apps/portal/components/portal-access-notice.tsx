import type { Locale } from '@luminol/localization';

import { portalRecoveryCopy } from '../lib/portal-access';
import { getWebsiteHref } from '../lib/website-url';

export function PortalAccessNotice({ locale }: { locale: Locale }) {
  const text = portalRecoveryCopy[locale];
  return (
    <section
      className="portal-access-notice"
      aria-labelledby="portal-access-title"
    >
      <h2 id="portal-access-title">{text.title}</h2>
      <p>{text.unavailable}</p>
      <a className="auth-help" href={getWebsiteHref(locale, '/account')}>
        {text.account}
      </a>
      <a className="auth-help" href={getWebsiteHref(locale, '/contact')}>
        {text.contact}
      </a>
    </section>
  );
}
