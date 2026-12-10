import 'server-only';

import { createHmac, timingSafeEqual } from 'node:crypto';
import { createResendEmailProvider } from '@luminol/notifications/resend';
import { localizeHref, type Locale } from '@luminol/localization';
import { z } from 'zod';
import { publicLegal } from './public-legal';
import { resolvePublicSiteUrl } from './site-url';

function signature(id: string) {
  const secret =
    process.env.NEWSLETTER_UNSUBSCRIBE_SECRET || process.env.RESEND_API_KEY;
  if (!secret) return null;
  return createHmac('sha256', secret)
    .update(`luminol-newsletter:v1:${id}`)
    .digest('hex');
}

export function subscriptionFromToken(token: string) {
  const match = /^([a-z0-9]{20,40})\.([0-9a-f]{64})$/.exec(token);
  const id = match?.[1];
  const supplied = match?.[2];
  if (!id || !supplied) return null;
  const expected = signature(id);
  return expected &&
    timingSafeEqual(Buffer.from(expected), Buffer.from(supplied))
    ? id
    : null;
}

export async function sendNewsletterReceipt(
  id: string,
  email: string,
  locale: Locale,
) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = z
    .string()
    .email()
    .safeParse(process.env.NOTIFICATION_FROM_EMAIL);
  const hash = signature(id);
  if (!apiKey?.startsWith('re_') || !from.success || !hash) return;
  const url = new URL(
    localizeHref(locale, '/newsletter/unsubscribe'),
    resolvePublicSiteUrl(),
  );
  url.searchParams.set('token', `${id}.${hash}`);
  const subject = {
    en: 'Luminol Academy newsletter',
    fr: 'Actualités de Luminol Academy',
    ar: 'نشرة أكاديمية لومينول',
  }[locale];
  const label = {
    en: 'Unsubscribe',
    fr: 'Se désinscrire',
    ar: 'إلغاء الاشتراك',
  }[locale];
  await createResendEmailProvider({
    apiKey,
    from: from.data,
    timeoutMs: 8_000,
  }).send({
    to: email,
    subject,
    text: `${subject}\n\n${label}: ${url.href}\n\n${publicLegal[locale].unsubscribe}`,
    idempotencyKey: `newsletter-receipt-${id}`,
  });
}
