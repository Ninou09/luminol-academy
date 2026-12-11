import { readJsonBody } from '@luminol/validation/http-body';
import {
  responseHeaders,
  trustedClientAddress,
  validateJsonRequest,
} from '../../../lib/public-request.server';
import { consumePublicRateLimit } from '../../../lib/public-rate-limit.server';
import {
  readSubmissionId,
  savedPublicSubmission,
  storePublicSubmission,
} from '../../../lib/public-form-submission.server';
import { after } from 'next/server';
import { z } from 'zod';

import { sendNewsletterReceipt } from '../../../lib/newsletter.server';
import { sendTelegramEnquiryAlert } from '../../../lib/telegram-notify.server';
import { verifyTurnstileToken } from '../../../lib/turnstile.server';

/**
 * Newsletter sign-ups. They are stored as enquiries with source
 * "newsletter" so the team sees them in the existing enquiry desk without a
 * database migration. Consent to receive news is explicit and required.
 */
const MAX_BODY_SIZE = 4_000;
const newsletterSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(200),
  locale: z.enum(['en', 'fr', 'ar']).default('en'),
  consent: z.literal(true),
  website: z.string().max(0).optional(),
});

export async function POST(request: Request): Promise<Response> {
  const headers = responseHeaders();
  const json = (body: unknown, status: number) =>
    Response.json(body, { status, headers });

  const failure = validateJsonRequest(request);
  if (failure) return json({ error: failure.error }, failure.status);

  const payload = await readJsonBody(request, MAX_BODY_SIZE);
  if ('status' in payload)
    return json({ error: payload.error }, payload.status);

  const result = newsletterSchema.safeParse(payload.body);
  if (!result.success) {
    return json({ error: 'Please check your email and consent.' }, 400);
  }

  const operation = readSubmissionId(request, 'newsletter', result.data);
  if (operation.invalid) return json({ error: 'Invalid idempotency key' }, 400);

  const address = trustedClientAddress(request);
  const limit = await consumePublicRateLimit(
    'newsletter',
    address,
    headers.get('X-Request-Id'),
  );
  if (limit && 'unavailable' in limit) {
    return json(
      { error: 'Newsletter sign-up is temporarily unavailable.' },
      503,
    );
  }
  if (limit) {
    headers.set('Retry-After', String(limit.retryAfter));
    return json({ error: 'Too many requests. Please try again later.' }, 429);
  }

  if (operation.id) {
    try {
      if (await savedPublicSubmission(operation.id)) {
        return json({ subscribed: true }, 200);
      }
    } catch {
      return json(
        { error: 'Could not verify the submission. Please try again.' },
        503,
      );
    }
  }

  const human = await verifyTurnstileToken(
    request.headers.get('x-turnstile-token'),
    address,
  );
  if (!human) return json({ error: 'Please confirm the security check.' }, 400);

  const data = result.data;

  let saved: { id: string; created: boolean };
  try {
    saved = await storePublicSubmission(operation.id, {
      name: 'Newsletter subscriber',
      email: data.email,
      preferredContact: 'EMAIL',
      school: 'GENERAL',
      message: 'Newsletter subscription: news, events and programmes.',
      locale: data.locale,
      consent: true,
      source: 'newsletter',
      landingPath: '/newsletter',
    });
  } catch {
    return json({ error: 'We could not save your subscription.' }, 500);
  }

  if (!saved.created) return json({ subscribed: true }, 200);

  try {
    after(async () => {
      await Promise.allSettled([
        sendTelegramEnquiryAlert({
          id: saved.id,
          school: 'newsletter',
          programmeTitle: null,
          locale: data.locale,
        }),
        sendNewsletterReceipt(saved.id, data.email, data.locale),
      ]);
    });
  } catch {
    console.error(
      JSON.stringify({
        event: 'newsletter_after_unavailable',
        requestId: headers.get('X-Request-Id'),
      }),
    );
  }

  return json({ subscribed: true }, 201);
}
