import {
  isNativeWaitlistOpen,
  nativeWaitlistEnabled,
  nativeProgrammeInterestEnabled,
} from '../../../lib/native-waitlist.server';
import { readJsonBody } from '@luminol/validation/http-body';
import {
  responseHeaders,
  trustedClientAddress,
  validateJsonRequest,
} from '../../../lib/public-request.server';
import { consumePublicRateLimit } from '../../../lib/public-rate-limit.server';
import { getProgrammeEnquiryDefaults } from '../../../lib/programme-enquiry';
import { sanitizeEnquiryAttribution } from '../../../lib/enquiry-attribution';
import {
  readSubmissionId,
  savedPublicSubmission,
  storePublicSubmission,
  shouldCapturePublicEnquiry,
} from '../../../lib/public-form-submission.server';
import { contactSchema, normalizeEnquiryPhone } from '@luminol/validation';
import { after } from 'next/server';

import { dispatchEnquiryCommunications } from '../../../lib/enquiry-communications.server';
import { getPublicProgrammeBySlug } from '../../../lib/programme-detail';
import {
  getReviewedProgrammeOutline,
  shortTermProgramme,
} from '../../../lib/reviewed-programme-outlines';
import {
  isProgrammeWaitlist,
  localizeProgrammePublicCopy,
} from '../../../lib/programme-presentation';
import { sendTelegramEnquiryAlert } from '../../../lib/telegram-notify.server';
import { verifyTurnstileToken } from '../../../lib/turnstile.server';
import { nativeWaitlist } from '../../../lib/native-waitlist';

import { getCurrentPublicEvents } from '../../../lib/public-events';

const MAX_BODY_SIZE = 20_000;
export async function POST(request: Request): Promise<Response> {
  const headers = responseHeaders();
  const jsonResponse = (body: Record<string, unknown>, status: number) =>
    Response.json(body, { status, headers });

  const failure = validateJsonRequest(request);
  if (failure) return jsonResponse({ error: failure.error }, failure.status);

  const payload = await readJsonBody(request, MAX_BODY_SIZE);
  if ('status' in payload)
    return jsonResponse({ error: payload.error }, payload.status);

  const result = contactSchema.safeParse(payload.body);
  if (!result.success) {
    return jsonResponse(
      { error: 'Please review the enquiry details and try again.' },
      400,
    );
  }

  const operation = readSubmissionId(request, 'enquiry', result.data);
  if (operation.invalid)
    return jsonResponse({ error: 'Invalid idempotency key' }, 400);

  const address = trustedClientAddress(request);
  const limit = await consumePublicRateLimit(
    'enquiries',
    address,
    headers.get('X-Request-Id'),
  );
  if (limit && 'unavailable' in limit) {
    return jsonResponse(
      { error: 'Enquiries are temporarily unavailable.' },
      503,
    );
  }
  if (limit) {
    headers.set('Retry-After', String(limit.retryAfter));
    return jsonResponse(
      { error: 'Too many enquiries. Please try again later.' },
      429,
    );
  }

  if (operation.id) {
    try {
      if (await savedPublicSubmission(operation.id)) {
        return jsonResponse({ submitted: true }, 200);
      }
    } catch {
      return jsonResponse(
        { error: 'Could not verify the submission. Please try again.' },
        503,
      );
    }
  }

  const humanCheck = await verifyTurnstileToken(
    request.headers.get('x-turnstile-token'),
    address,
  );
  if (!humanCheck) {
    return jsonResponse(
      { error: 'Please confirm the security check and try again.' },
      400,
    );
  }

  const waitlist = result.data.waitlistSlug ? nativeWaitlist : null;
  if (waitlist) {
    if (!nativeWaitlistEnabled())
      return jsonResponse({ code: 'waitlist_unavailable' }, 503);
    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(2500)]);
    const events = await getCurrentPublicEvents(signal);
    if (events === null) headers.set('Retry-After', '30');
    if (!events?.some(isNativeWaitlistOpen))
      return jsonResponse({ code: 'waitlist_unavailable' }, 503);
  }
  if (result.data.programmeInterest && !nativeProgrammeInterestEnabled())
    return jsonResponse({ code: 'programme_intake_unavailable' }, 503);
  let programme = null;
  // Reviewed historical outlines are information requests only. They are a
  // separate exact allowlist, not a bypass of active CMS programme lookup.
  const outline =
    result.data.programmeInterest === 'reviewed-outline' &&
    result.data.programmeSlug
      ? isProgrammeWaitlist(result.data.programmeSlug)
        ? undefined
        : result.data.programmeSlug === shortTermProgramme.slug
          ? shortTermProgramme
          : getReviewedProgrammeOutline(result.data.programmeSlug)
      : null;
  if (result.data.programmeInterest === 'reviewed-outline' && !outline)
    return jsonResponse({ code: 'programme_retired' }, 410);
  if (result.data.programmeSlug && !outline) {
    try {
      programme = await getPublicProgrammeBySlug(
        result.data.programmeSlug,
        true,
      );
    } catch {
      return jsonResponse({ code: 'programme_unavailable' }, 503);
    }
    if (!programme) return jsonResponse({ code: 'programme_retired' }, 410);
  }
  const school =
    waitlist?.school ??
    (outline
      ? outline.slug === shortTermProgramme.slug
        ? 'TRAINING'
        : 'PSYCHOLOGY'
      : undefined) ??
    (programme
      ? getProgrammeEnquiryDefaults(result.data.locale, programme).school
      : result.data.school);
  const programmeSlug =
    waitlist?.slug ?? outline?.slug ?? programme?.slug.current ?? null;
  const programmeTitle =
    waitlist?.title[result.data.locale] ??
    outline?.title[result.data.locale] ??
    (programme && result.data.programmeInterest
      ? localizeProgrammePublicCopy(result.data.locale, programme).title
      : programme?.title) ??
    null;
  const message = waitlist
    ? `[Waitlist role: ${result.data.waitlistRole}]${result.data.message ? `\n${result.data.message}` : ''}`
    : result.data.message;

  // Normalize only the saved contact number. Keep the validated draft used
  // for idempotent retry lookup identical across the validation upgrade.
  const phone = result.data.phone
    ? normalizeEnquiryPhone(result.data.phone)
    : null;
  // Only persist marketing context, not arbitrary private paths or raw tags. The
  // validated request still supplies the original, stable idempotency key.
  const attribution = sanitizeEnquiryAttribution(result.data);
  let enquiry: { id: string; created: boolean };
  try {
    enquiry = await storePublicSubmission(
      operation.id,
      {
        name: result.data.name,
        email: result.data.email,
        phone,
        city: result.data.city || null,
        preferredContact: result.data.preferredContact,
        deliveryPreference: result.data.deliveryPreference ?? null,
        timingPreference: result.data.timingPreference ?? null,
        school,
        programmeSlug,
        programmeTitleSnapshot: programmeTitle,
        ...(waitlist ? { source: 'website-waitlist' } : {}),
        landingPath: attribution.landingPath ?? null,
        utmSource: attribution.utmSource ?? null,
        utmMedium: attribution.utmMedium ?? null,
        utmCampaign: attribution.utmCampaign ?? null,
        utmContent: attribution.utmContent ?? null,
        message,
        locale: result.data.locale,
        consent: result.data.consent,
      },
      { waitlistRole: result.data.waitlistRole },
    );
  } catch {
    return jsonResponse(
      { error: 'We could not save your enquiry. Please try again.' },
      500,
    );
  }

  if (!enquiry.created) return jsonResponse({ submitted: true }, 200);
  // When the standalone CRM is selected, its outbox owns the staff handoff.
  // Do not generate a competing staff queue or external notification.
  if (shouldCapturePublicEnquiry(waitlist ? 'website-waitlist' : undefined))
    return jsonResponse({ submitted: true }, 201);

  try {
    after(async () => {
      const communication = await dispatchEnquiryCommunications({
        id: enquiry.id,
        name: result.data.name,
        email: result.data.email,
        phone,
        preferredContact: result.data.preferredContact,
        school,
        programmeTitleSnapshot: programmeTitle,
        locale: result.data.locale,
        message,
      });
      const telegram = await sendTelegramEnquiryAlert({
        id: enquiry.id,
        school,
        programmeTitle,
        locale: result.data.locale,
      });
      if (telegram === 'failed') {
        console.error('Enquiry Telegram alert failed', {
          enquiryId: enquiry.id,
        });
      }
      if (communication.failures > 0) {
        console.error('Enquiry communication dispatch incomplete', {
          enquiryId: enquiry.id,
          failures: communication.failures,
        });
      }
    });
  } catch {
    console.error('Enquiry communication scheduling failed', {
      enquiryId: enquiry.id,
    });
  }

  return jsonResponse({ submitted: true }, 201);
}
