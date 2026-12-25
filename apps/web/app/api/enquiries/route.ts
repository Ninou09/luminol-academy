import { readJsonBody } from '@luminol/validation/http-body';
import {
  responseHeaders,
  trustedClientAddress,
  validateJsonRequest,
} from '../../../lib/public-request.server';
import { consumePublicRateLimit } from '../../../lib/public-rate-limit.server';
import { getProgrammeEnquiryDefaults } from '../../../lib/programme-enquiry';
import {
  readSubmissionId,
  savedPublicSubmission,
  storePublicSubmission,
} from '../../../lib/public-form-submission.server';
import { contactSchema, normalizeEnquiryPhone } from '@luminol/validation';
import { after } from 'next/server';

import { dispatchEnquiryCommunications } from '../../../lib/enquiry-communications.server';
import { getPublicProgrammeBySlug } from '../../../lib/programme-detail';
import { sendTelegramEnquiryAlert } from '../../../lib/telegram-notify.server';
import { verifyTurnstileToken } from '../../../lib/turnstile.server';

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

  let programme = null;
  if (result.data.programmeSlug) {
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
  const school = programme
    ? getProgrammeEnquiryDefaults(result.data.locale, programme).school
    : result.data.school;

  // Normalize only the saved contact number. Keep the validated draft used
  // for idempotent retry lookup identical across the validation upgrade.
  const phone = result.data.phone
    ? normalizeEnquiryPhone(result.data.phone)
    : null;
  let enquiry: { id: string; created: boolean };
  try {
    enquiry = await storePublicSubmission(operation.id, {
      name: result.data.name,
      email: result.data.email,
      phone,
      city: result.data.city || null,
      preferredContact: result.data.preferredContact,
      deliveryPreference: result.data.deliveryPreference ?? null,
      timingPreference: result.data.timingPreference ?? null,
      school,
      programmeSlug: programme?.slug.current ?? null,
      programmeTitleSnapshot: programme?.title ?? null,
      landingPath: result.data.landingPath ?? null,
      utmSource: result.data.utmSource ?? null,
      utmMedium: result.data.utmMedium ?? null,
      utmCampaign: result.data.utmCampaign ?? null,
      utmContent: result.data.utmContent ?? null,
      message: result.data.message,
      locale: result.data.locale,
      consent: result.data.consent,
    });
  } catch {
    return jsonResponse(
      { error: 'We could not save your enquiry. Please try again.' },
      500,
    );
  }

  if (!enquiry.created) return jsonResponse({ submitted: true }, 200);

  try {
    after(async () => {
      const communication = await dispatchEnquiryCommunications({
        id: enquiry.id,
        name: result.data.name,
        email: result.data.email,
        phone,
        preferredContact: result.data.preferredContact,
        school,
        programmeTitleSnapshot: programme?.title ?? null,
        locale: result.data.locale,
        message: result.data.message,
      });
      const telegram = await sendTelegramEnquiryAlert({
        id: enquiry.id,
        school,
        programmeTitle: programme?.title ?? null,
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
