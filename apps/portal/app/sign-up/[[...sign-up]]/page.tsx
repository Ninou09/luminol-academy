import { EmailAuth } from '../../../components/email-auth';

import { AuthShell } from '../../../components/auth-shell';

import { PortalAccessNotice } from '../../../components/portal-access-notice';
import { isPortalAuthenticationReady } from '../../../lib/portal-access';
import { PortalPrivacyLinks } from '../../../components/portal-privacy-links';
import { getPortalRequestLocale } from '../../../lib/request-locale';

export default async function SignUpPage() {
  const locale = await getPortalRequestLocale();
  return (
    <AuthShell mode="signUp">
      <PortalPrivacyLinks locale={locale} signUp />
      {isPortalAuthenticationReady() ? (
        <EmailAuth locale={locale} mode="signUp" />
      ) : (
        <PortalAccessNotice locale={locale} />
      )}
    </AuthShell>
  );
}
