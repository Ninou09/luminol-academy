import { describe, expect, it } from 'vitest';

import { getPortalPolicyNavigation } from './portal-policy-navigation';
import { getWebsiteHref } from './website-url';

describe('student policy navigation', () => {
  it.each(['en', 'fr', 'ar'] as const)(
    'links to existing public routes in %s and preserves data request details',
    (locale) => {
      const copy = getPortalPolicyNavigation(locale);
      expect(copy.links.map(({ path }) => path)).toEqual([
        '/privacy',
        '/legal/terms',
        '/legal/refunds',
        '/legal/cookies',
      ]);
      for (const { path, label } of copy.links) {
        expect(label.trim()).not.toBe('');
        expect(new URL(getWebsiteHref(locale, path)).pathname).toBe(
          `/${locale}${path}`,
        );
      }
      expect(copy.heading.trim()).not.toBe('');
      expect(copy.guardian.trim()).not.toBe('');
      expect(copy.dataRequestHref).toBe(
        `mailto:luminolacademy09@gmail.com?subject=${encodeURIComponent(copy.subject)}`,
      );
    },
  );
});
