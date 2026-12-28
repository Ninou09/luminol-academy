import type { Locale } from '@luminol/localization';

import { getPortalPolicyNavigation } from '../lib/portal-policy-navigation';
import { getWebsiteHref } from '../lib/website-url';

export function PortalPrivacyLinks({
  locale,
  signUp = false,
}: {
  locale: Locale;
  signUp?: boolean;
}) {
  const text = getPortalPolicyNavigation(locale);
  return (
    <nav className="portal-privacy" aria-label={text.heading}>
      <strong>{text.heading}</strong>
      {signUp && <p>{text.guardian}</p>}
      <ul>
        {text.links.map(({ path, label }) => (
          <li key={path}>
            <a href={getWebsiteHref(locale, path)}>{label}</a>
          </li>
        ))}
        <li>
          <a href={text.dataRequestHref}>{text.request}</a>
        </li>
      </ul>
    </nav>
  );
}
