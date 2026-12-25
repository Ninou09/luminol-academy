import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  eventRegistrationHref,
  nativeWaitlistEnabled,
  nativeWaitlistHref,
  nativeWaitlistPreview,
} from './native-waitlist.server';
import { nativeWaitlistSlug } from './native-waitlist';
const event = {
  id: nativeWaitlistSlug,
  status: 'waitlist',
  registerHref: 'https://tally.so/r/Ek9gVA',
};
const flags = [
  'LUMINOL_NATIVE_WAITLIST_ENABLED',
  'LUMINOL_CRM_INTAKE_CAPTURE_ENABLED',
  'LUMINOL_CRM_INTAKE_DELIVERY_ENABLED',
  'LUMINOL_CRM_WORKER_VERIFIED',
  'LUMINOL_CRM_INTAKE_CONTRACT_VERIFIED',
  'LUMINOL_CRM_WAITLIST_CONTRACT_VERIFIED',
] as const;
afterEach(() => vi.unstubAllEnvs());
describe('native waitlist safe cutover', () => {
  it('previews the modal only on Vercel Preview, never public production', () => {
    vi.stubEnv('LUMINOL_NATIVE_WAITLIST_ENABLED', '0');
    vi.stubEnv('VERCEL_ENV', 'production');
    expect(nativeWaitlistPreview()).toBe(false);
    vi.stubEnv('VERCEL_ENV', 'preview');
    expect(nativeWaitlistPreview()).toBe(true);
    expect(nativeWaitlistEnabled()).toBe(false);
  });
  it('keeps the existing form until every gate is enabled', () => {
    flags.forEach((flag) => vi.stubEnv(flag, '1'));
    vi.stubEnv(
      'LUMINOL_CRM_INTAKE_VERIFIED_ORIGIN',
      'https://crm.example.test',
    );
    vi.stubEnv(
      'LUMINOL_CRM_INTAKE_ENDPOINT',
      'https://crm.example.test/api/integrations/n8n/inquiries',
    );
    vi.stubEnv(
      'LUMINOL_CRM_INTAKE_TOKEN',
      'fixture-token-not-real-000000000000',
    );
    for (const flag of flags) {
      vi.stubEnv(flag, '0');
      expect(nativeWaitlistEnabled()).toBe(false);
      expect(eventRegistrationHref('fr', event)).toBe(event.registerHref);
      vi.stubEnv(flag, '1');
    }
  });
  it.each(['en', 'fr', 'ar'] as const)(
    'uses localized first party form in %s only when enabled',
    (locale) => {
      flags.forEach((flag) => vi.stubEnv(flag, '1'));
      vi.stubEnv(
        'LUMINOL_CRM_INTAKE_VERIFIED_ORIGIN',
        'https://crm.example.test',
      );
      vi.stubEnv(
        'LUMINOL_CRM_INTAKE_ENDPOINT',
        'https://crm.example.test/api/integrations/n8n/inquiries',
      );
      vi.stubEnv(
        'LUMINOL_CRM_INTAKE_TOKEN',
        'fixture-token-not-real-000000000000',
      );
      expect(eventRegistrationHref(locale, event)).toBe(
        nativeWaitlistHref(locale),
      );
      expect(nativeWaitlistHref(locale)).toBe(
        `/${locale}/contact?waitlist=short-term-therapies#contact-form`,
      );
      expect(eventRegistrationHref(locale, { ...event, id: 'another' })).toBe(
        event.registerHref,
      );
      expect(
        eventRegistrationHref(locale, {
          ...event,
          scheduleStatus: 'cancelled',
        }),
      ).toBe(event.registerHref);
      expect(
        eventRegistrationHref(locale, { ...event, status: 'dateTbc' }),
      ).toBe(event.registerHref);
    },
  );
});
