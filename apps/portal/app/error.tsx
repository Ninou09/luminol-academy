'use client';

import {
  getRecoveryCopy,
  localizePathname,
  parseLocalizedPathname,
} from '@luminol/localization';
import { RecoveryScreen } from '@luminol/ui';
import { usePathname } from 'next/navigation';

export default function ErrorPage({ retry }: { retry: () => void }) {
  const locale = parseLocalizedPathname(usePathname())?.locale ?? 'en';
  const copy = getRecoveryCopy(locale);
  return (
    <RecoveryScreen
      title={copy.errorTitle}
      body={copy.errorBody}
      homeHref={localizePathname(locale, '/')}
      homeLabel={copy.dashboard}
      retry={{ label: copy.retry, action: retry }}
    />
  );
}
