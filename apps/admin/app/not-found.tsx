import { getRecoveryCopy, localizePathname } from '@luminol/localization';
import { RecoveryScreen } from '@luminol/ui';
import { getAdminRequestLocale } from '../lib/request-locale';

export default async function NotFoundPage() {
  const locale = await getAdminRequestLocale();
  const copy = getRecoveryCopy(locale);
  return (
    <RecoveryScreen
      title={copy.notFoundTitle}
      body={copy.notFoundBody}
      homeHref={localizePathname(locale, '/')}
      homeLabel={copy.dashboard}
    />
  );
}
