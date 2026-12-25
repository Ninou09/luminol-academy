import { SignIn } from '@clerk/nextjs';

import { AuthShell, clerkAppearance } from '../../../components/auth-shell';
import { PortalAccessNotice } from '../../../components/portal-access-notice';
import { isPortalAuthenticationReady } from '../../../lib/portal-access';
import { getPortalRequestLocale } from '../../../lib/request-locale';

export default async function SignInPage() {
  const locale = await getPortalRequestLocale();
  return (
    <AuthShell mode="signIn">
      {isPortalAuthenticationReady() ? (
        <SignIn appearance={clerkAppearance} />
      ) : (
        <PortalAccessNotice locale={locale} />
      )}
    </AuthShell>
  );
}
