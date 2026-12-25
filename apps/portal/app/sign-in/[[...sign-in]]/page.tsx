import { EmailAuth } from '../../../components/email-auth';

import { AuthShell } from '../../../components/auth-shell';
import { PortalAccessNotice } from '../../../components/portal-access-notice';
import { isPortalAuthenticationReady } from '../../../lib/portal-access';
import { getPortalRequestLocale } from '../../../lib/request-locale';

export default async function SignInPage() {
  const locale = await getPortalRequestLocale();
  return (
    <AuthShell mode="signIn">
      {isPortalAuthenticationReady() ? (
        <EmailAuth locale={locale} mode="signIn" />
      ) : (
        <PortalAccessNotice locale={locale} />
      )}
    </AuthShell>
  );
}
