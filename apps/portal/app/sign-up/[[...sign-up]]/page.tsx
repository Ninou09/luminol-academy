import { SignUp } from '@clerk/nextjs';

import { AuthShell, clerkAppearance } from '../../../components/auth-shell';

import { PortalPrivacyLinks } from '../../../components/portal-privacy-links';
import { getPortalRequestLocale } from '../../../lib/request-locale';

export default async function SignUpPage() {
  const locale = await getPortalRequestLocale();
  return (
    <AuthShell mode="signUp">
      <PortalPrivacyLinks locale={locale} signUp />
      <SignUp appearance={clerkAppearance} />
    </AuthShell>
  );
}
