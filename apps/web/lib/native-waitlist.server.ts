import 'server-only';
import { crmIntakeConfig } from '@luminol/database';
import { localizeHref, type Locale } from '@luminol/localization';
import { nativeWaitlistSlug } from './native-waitlist';
import { safeEventRegistrationHref } from './event-registration-link';

export function nativeWaitlistEnabled() {
  const config = crmIntakeConfig();
  return (
    process.env.LUMINOL_NATIVE_WAITLIST_ENABLED === '1' &&
    process.env.LUMINOL_CRM_WORKER_VERIFIED === '1' &&
    config.enabled &&
    config.waitlistVerified
  );
}

/** Independent gate for programme enquiries, which use the general CRM contract,
 * never the specialised short-term-therapies contract. */
export function nativeProgrammeInterestEnabled() {
  return (
    process.env.LUMINOL_NATIVE_WAITLIST_ENABLED === '1' &&
    process.env.LUMINOL_CRM_WORKER_VERIFIED === '1' &&
    process.env.LUMINOL_CRM_GENERAL_ENQUIRIES_VERIFIED === '1' &&
    crmIntakeConfig().enabled
  );
}

export function nativeWaitlistHref(locale: Locale) {
  return localizeHref(
    locale,
    `/contact?waitlist=${nativeWaitlistSlug}#contact-form`,
  );
}

export function isNativeWaitlistOpen(event: {
  id: string;
  status?: string | undefined;
  scheduleStatus?: string | undefined;
}) {
  return (
    event.id === nativeWaitlistSlug &&
    event.status === 'waitlist' &&
    event.scheduleStatus !== 'cancelled' &&
    event.scheduleStatus !== 'postponed'
  );
}

export function nativeWaitlistPreview() {
  return process.env.VERCEL_ENV === 'preview' && !nativeWaitlistEnabled();
}

export function eventRegistrationHref(
  locale: Locale,
  event: {
    id: string;
    registerHref?: string | undefined;
    status?: string | undefined;
    scheduleStatus?: string | undefined;
  },
) {
  if (
    event.scheduleStatus === 'cancelled' ||
    event.scheduleStatus === 'postponed'
  )
    return undefined;
  return isNativeWaitlistOpen(event) && nativeWaitlistEnabled()
    ? nativeWaitlistHref(locale)
    : safeEventRegistrationHref(event.registerHref);
}
