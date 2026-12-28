import { SignIn } from '@clerk/nextjs';

import { AuthShell, clerkAppearance } from '../../../components/auth-shell';
import { PortalPrivacyLinks } from '../../../components/portal-privacy-links';
import { getPortalRequestLocale } from '../../../lib/request-locale';

export default async function SignInPage() {
  const locale = await getPortalRequestLocale();
  return (
    <AuthShell mode="signIn">
      <SignIn appearance={clerkAppearance} />
      <PortalPrivacyLinks locale={locale} />
    </AuthShell>
  );
}
